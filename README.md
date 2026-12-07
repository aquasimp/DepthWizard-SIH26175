# DepthWizard

DepthWizard turns a single aerial or satellite image into a surface you can explore in 3D. The important distinction is **scale**. An image with suitable terrain anchors can produce heights in metres. An unreferenced image can still produce a useful relative surface.

Built for Smart India Hackathon 2026, problem 26175 (ISRO / Space Applications Centre).

## Try a sample

Use Python for the weight downloader and Docker Compose for the application. The default Compose file requests a GPU. On a CPU-only machine, use the [native setup](#native-development) below.

```bash
python models/download_weights.py
docker compose up --build
```

Open the [viewer](http://localhost:8080) and upload the [unreferenced sample](data/samples/sample_plain.png). Then try the [georeferenced sample](data/samples/sample_georeferenced.tif) and inspect the calibration information before comparing heights. The downloader supports a fallback checkpoint, so record which weights it actually loaded when reporting a result.

## Reading the evaluation

Always name the checkpoint, split and unit. For example, the committed [v1.1.0 evaluation JSON](artifacts/v1.1.0/metrics_v1.1.0.json) identifies a **20-crop test run**. Across its 670,820 valid pixels, `v1_1_0_best` records a median absolute error of **2.23 m** and an RMSE of **5.88 m**. Those values apply to that particular artifact. [Model card](docs/02-model-card.md) · [Calibration methods](docs/03-calibration-math.md)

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
