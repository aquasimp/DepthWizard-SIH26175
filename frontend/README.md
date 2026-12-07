# DepthWizard viewer

The React and Three.js client displays an optical image alongside its estimated surface. Start with the [repository setup](../README.md) so the inference API and model weights are available.

From this directory:

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. The [viewer guide](../docs/05-user-guide.md) covers uploads, camera controls and height probing. Run `npm run test:run` for the frontend suite and `npm run build` for the compiled client.
