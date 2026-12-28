# DepthWizard

DepthWizard estimates surface height from a single aerial or satellite RGB image and renders an interactive 3D mesh in the browser. It separates **relative** elevation (unitless `[0, 1]` relief for unreferenced imagery) from **metric** height in metres (when a GeoTIFF, SRTM DEM, or Ground Control Points anchor the scale). Built for Smart India Hackathon 2026, Problem Statement 26175 (ISRO / Space Applications Centre).

## Try a sample

Download the base weights and start the Docker Compose stack (the default Compose file requests an NVIDIA GPU; for CPU-only machines use `docker-compose.cpu.yml` or native setup):

```bash
python models/download_weights.py
docker compose up --build
```

For CPU-only Docker:

```bash
docker compose -f docker-compose.yml -f docker-compose.cpu.yml up --build
```

Open `http://localhost:8080`, upload [data/samples/sample_plain.png](data/samples/sample_plain.png) for relative relief, then try [data/samples/sample_georeferenced.tif](data/samples/sample_georeferenced.tif) to inspect the calibration path before comparing heights.

## Native setup

Requires Python 3.11+, Node.js, and system GDAL libraries (`libgdal-dev` / `gdal-bin` on Debian/Ubuntu):

```bash
python -m pip install -r backend/requirements-dev.txt
python -m pip install -e .
python models/download_weights.py
python -m uvicorn depthwizard.main:app --app-dir backend --port 8000
```

In a second shell:

```bash
cd frontend
npm ci
npm run dev
```

Tests (matches [.github/workflows/ci.yml](.github/workflows/ci.yml)): `python -m pytest tests` from the repo root, and `npm run test:run` inside `frontend/`.

## Stack

- Model and backend: PyTorch, DINOv2-S (`vits`) encoder with a DPT head (`DepthAnythingV3Small` in [backend/depthwizard/depth/backbone.py](backend/depthwizard/depth/backbone.py)), FastAPI, rasterio/GDAL, pyproj, trimesh, pygltflib
- Frontend: React 19, Vite, TypeScript, Three.js / React Three Fiber
- Packaging: Docker Compose (GPU and CPU override), GitHub Actions CI

## How it works

1. `backend/depthwizard/io/` detects whether an upload is plain RGB, unreferenced TIFF, or georeferenced GeoTIFF and computes ground sample distance when metadata is present.
2. `backend/depthwizard/depth/` runs tiled DINOv2-S + DPT inference.
3. `backend/depthwizard/calibration/` selects among SRTM decomposition, GCP Huber fit, RANSAC affine alignment, or uncalibrated relative output.
4. `backend/depthwizard/mesh/` converts the heightmap to a decimated GLB mesh and textured surface for the Three.js viewer.

## Evaluation and metric discrepancies

The committed [artifacts/v1.1.0/metrics_v1.1.0.json](artifacts/v1.1.0/metrics_v1.1.0.json) evaluates **20 DC-only test crops** (`670,820` valid pixels; `NYC` and `PHL` counts are `0` in that file):

| Checkpoint | MedAE (m) | MAE (m) | RMSE (m) | Pearson r |
|---|---:|---:|---:|---:|
| `base_zero_shot` | 8.10 | 11.67 | 16.56 | 0.145 |
| `v1_0_3` | 4.26 | 6.88 | 10.05 | 0.626 |
| `v1_1_0_best` | 2.23 | 3.71 | 5.88 | 0.876 |
| `v1_1_0_best_tall` | 2.39 | 3.85 | 5.98 | 0.871 |

Several other numbers appear elsewhere in the repository and do **not** match `metrics_v1.1.0.json`:

- [docs/06-evaluation-report.md](docs/06-evaluation-report.md) reports an earlier `v1.0.2` run on 16 PHL+DC crops (`4,286,501` valid pixels; MedAE `1.63 m`, RMSE `8.26 m`).
- `GET /api/health` in [backend/depthwizard/main.py](backend/depthwizard/main.py) hardcodes `medae_m: 0.7084`, `rmse_m: 4.4672`, `mae_m: 2.3645`, `pearson_r: 0.8374`, and `sub_2_5m_accuracy: 0.6960`. Those figures are not backed by any committed metrics JSON.
- [frontend/src/data/default_accuracy_report.json](frontend/src/data/default_accuracy_report.json) and [frontend/src/components/TerrainPerformanceTable.tsx](frontend/src/components/TerrainPerformanceTable.tsx) display `Urban`/`Sparse`/`Hilly`/`Forested` numbers (`3.82`, `3.15`, `5.91`, `6.23`, overall `4.47 m` RMSE) that are unbacked by the committed dataset or evaluation JSON. `docs/06-evaluation-report.md` notes those synthetic terrain classes cannot be supported by the ingested GAMUS dataset.
- [frontend/src/pages/UploadPage.tsx](frontend/src/pages/UploadPage.tsx) lists a `v1.2.0_urban` (`DA3 ViT-S Urban Specialist`) dropdown option with no committed checkpoint or metrics file.

## Limitations and hosting notes

- **Weight fallback:** [models/download_weights.py](models/download_weights.py) fetches the ~99.2 MB Depth Anything V3 Small weights (falling back to V2 Small if unavailable). If `models/dav3s_gamus_ft_v1.pth` or `models/v1.1.0/best.pt` is missing, it copies those base weights into both paths. Running the downloader alone does not give you the fine-tuned checkpoints.
- **Static frontend fallback:** [frontend/src/utils/apiConfig.ts](frontend/src/utils/apiConfig.ts) points production builds (including Vercel) at an ephemeral `trycloudflare.com` tunnel URL. When that tunnel is unreachable, the UI falls back to [frontend/src/utils/clientDepthEngine.ts](frontend/src/utils/clientDepthEngine.ts), which applies a bilateral-filtered luminance heuristic with hardcoded calibration stats — **not** neural depth inference.
- **Single-city test artifact:** Because `metrics_v1.1.0.json` has zero NYC and PHL pixels, cross-city generalization is not verified by that JSON.
- **Backend hosting trade-offs:** Vercel serverless cannot host the PyTorch + GDAL/rasterio backend (bundle size, memory, and no GPU). Viable alternatives:
  - Serverless GPU endpoint: fast inference and pay-per-second billing, with cold-start latency.
  - Hugging Face Spaces (Docker): straightforward sharing; free CPU tier is slow for ViT inference, GPU hardware is paid.
  - Dedicated CPU container: predictable always-on cost, slower per-image inference.
  - In-browser ONNX/WASM: runs on static hosting with no backend, but needs model export/quantization, stays memory-constrained, and drops server-side GDAL/rasterio calibration.

## Docs and licenses

[Architecture](docs/01-architecture.md) · [Model card](docs/02-model-card.md) · [Calibration math](docs/03-calibration-math.md) · [API reference](docs/04-api-reference.md) · [User guide](docs/05-user-guide.md) · [Deployment](docs/07-deployment.md) · [Demo script](docs/08-demo-script.md) · [Deviations](docs/DEVIATIONS.md) · [Software license](LICENSE) · [Third-party notices](NOTICE) · [Model licenses](models/MODEL_LICENSES.md)
