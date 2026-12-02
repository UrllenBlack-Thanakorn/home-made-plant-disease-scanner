# Home Made Plant Disease Scanner

React/Vite frontend for a photo-based plant health demo, with a server-side Pl@ntNet disease API proxy.

## Local development

1. Copy `.env.example` to `.env.local` and add your Pl@ntNet API key
2. Install dependencies with `npm install`
3. Start the app with `npm run dev`

The browser calls `/api/analyze`; the API key is used only by the server-side proxy and is never shipped to the client.

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` as a Serverless Function and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
