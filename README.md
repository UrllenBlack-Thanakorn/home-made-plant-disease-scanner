# Home Made Plant Disease Scanner

React/Vite frontend for a photo-based plant health demo, with a two-mode disease analyzer and Typhoon care recommendations.

## Local development

1. Copy `.env.example` to `.env.local` and add your Pl@ntNet and Typhoon API keys
2. Install dependencies with `npm install`
3. Start the app with `npm run dev`

## Disease analysis modes

`/api/analyze` tries a local PyTorch `.pth` model first when `PLANT_MODEL_PATH` is set and `PLANT_MODEL_MODE=auto` (or `local`). If loading, inference, Python, or the timeout fails, it automatically falls back to Pl@ntNet using `PLANTNET_API_KEY`. Set `PLANT_MODEL_MODE=api` to skip local inference.

The included `model/infer.py` supports TorchScript `.pth` files and `.pth` files containing a complete `torch.nn.Module`. A checkpoint containing only a `state_dict` cannot be inferred without the original model architecture; in that case the API fallback is used. Install the local runtime separately with `torch`, `torchvision`, and `Pillow`, then set `PLANT_MODEL_LABELS` in the same order as the model's output classes.

The browser calls `/api/analyze` for disease candidates and `/api/recommend` for Thai care recommendations. Both API keys are used only by server-side proxies and are never shipped to the client. The local/API decision is handled server-side and is not shown in the demo UI; internal response metadata is retained to make the integration easy to inspect during review.

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` and `OPENTYPHOON_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` and `api/recommend.js` as Serverless Functions and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
