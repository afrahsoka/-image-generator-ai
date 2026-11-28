# Image Generator AI

An Arabic, mobile-first, installable PWA for text-to-image generation.

## Stack
- Cloudflare Workers + Workers AI
- FLUX.1 Schnell text-to-image model
- Static PWA frontend (no frontend build step)

## Local development
1. Install Node.js 20+.
2. Run `npm install`.
3. Authenticate Wrangler with your Cloudflare account using `npx wrangler login`.
4. Run `npm run dev`.

The Worker uses the Cloudflare Workers AI binding configured in `wrangler.jsonc`.

## Deploy
Run `npm run deploy` only after connecting the intended Cloudflare account and confirming that the account is on the Free plan. This repository is separate from all previous projects.

## Free usage
Cloudflare documents a free Workers AI allocation of 10,000 Neurons per day. Actual image counts depend on model, image dimensions, and inference usage. The app does not promise 80 images every day and does not enable paid billing.

## Important
- Never put Cloudflare API tokens or secrets in frontend files or this repository.
- The API endpoint validates prompt length and supported style/aspect-ratio values.
- The app requires a Cloudflare Workers AI binding to generate real images; the interface alone does not provide inference.
