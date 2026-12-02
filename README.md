# Home Made Plant Disease Scanner

React/Vite frontend for a photo-based plant health demo, with server-side Pl@ntNet disease analysis and Typhoon care recommendations.

## Local development

1. Copy `.env.example` to `.env.local` and add your Pl@ntNet and Typhoon API keys
2. Install dependencies with `npm install`
3. Start the app with `npm run dev`

The browser calls `/api/analyze` for disease candidates and `/api/recommend` for Thai care recommendations. Both API keys are used only by server-side proxies and are never shipped to the client.

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` and `OPENTYPHOON_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` and `api/recommend.js` as Serverless Functions and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
