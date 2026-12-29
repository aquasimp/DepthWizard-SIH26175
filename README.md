# DepthWizard

DepthWizard turns a single aerial or satellite image into a surface you can explore in 3D. The important distinction is **scale**. An image with suitable terrain anchors can produce heights in metres. An unreferenced image can still produce a useful relative surface.

Built for Smart India Hackathon 2026, problem 26175 (ISRO / Space Applications Centre).

![DepthWizard terrain viewer](docs/assets/hero.png)

[Explore the sample in 3D](https://depthwizardd.vercel.app/) · [Model card](docs/02-model-card.md) · [Calibration](docs/03-calibration-math.md) · [CI results](https://github.com/aquasimp/depthwizard/actions/workflows/ci.yml)

## Try a sample

**In the browser**, explore the bundled terrain. The standalone viewer uses brightness and texture to preview uploaded images. Its displayed heights and sample statistics are illustrative. The trained PyTorch model runs on the backend.

**For model inference**, use the local setup below. The Docker viewer connects to its own API through Nginx. Static builds default to browser processing unless you configure a server in Settings or set `VITE_API_BASE_URL` at build time.

Use Python for the weight downloader and Docker Compose for the application. The default Compose file requests a GPU. On a CPU-only machine, use the [native setup](#native-development) below.

```bash
python models/download_weights.py
docker compose up --build
```

Open the [viewer](http://localhost:8080) and upload the [unreferenced sample](data/samples/sample_plain.png). Then try the [georeferenced sample](data/samples/sample_georeferenced.tif) and inspect the calibration information before comparing heights. The downloader can fall back to V2 foundation weights and copy them to the default checkpoint paths. A file named `best.pt` from this setup **does not reproduce the fine-tuned benchmark**. Check the download log and supply the trained checkpoint separately for that comparison.

## Reading the evaluation

The [saved test results](artifacts/v1.1.0/metrics_v1.1.0.json) cover **20 Washington, DC crops** with 670,820 valid pixels. Lower errors are better.

| Model | Median absolute error | RMSE |
| --- | ---: | ---: |
| Zero-shot base | 8.10 m | 16.56 m |
| `v1_1_0_best` | 2.23 m | 5.88 m |

This run has no valid pixels from New York or Philadelphia. It measures performance on the DC sample only. The larger RMSE shows why the median alone can hide substantial errors.

## Native development

Use Python 3.11, Node.js and the GDAL system libraries. From the repository root, in an activated virtual environment:

```bash
python -m pip install -r backend/requirements-dev.txt
python -m pip install -e .
python models/download_weights.py
python -m uvicorn depthwizard.main:app --app-dir backend --port 8000
```

In a second terminal, run `npm ci` and `npm run dev` inside `frontend/`. Open the URL printed by Vite. Run `python -m pytest tests` from the root and `npm run test:run` inside `frontend/` for the two test suites.

[User guide](docs/05-user-guide.md) · [API](docs/04-api-reference.md) · [Software license](LICENSE) · [Third-party notices](NOTICE) · [Model licenses](models/MODEL_LICENSES.md)
