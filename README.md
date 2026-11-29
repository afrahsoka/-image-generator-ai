# Image Generator AI

An English-only, mobile-first, installable PWA for AI image generation.

## Stack
- Cloudflare Workers and Workers AI
- FLUX.1 [schnell] text-to-image model
- Static PWA frontend (no frontend build step)

## Visual styles
The app offers 3D, 2D, realistic photography, watercolor, anime, and product photography prompt profiles. All styles currently use the same FLUX.1 [schnell] model; style selection changes the prompt guidance, not the underlying image model.

## Model constraints
The current model accepts a text prompt (up to 2,048 characters) and a steps value (up to 8). It does not accept image-reference inputs, explicit width/height, negative prompts, or separate style adapters. Aspect-ratio choices therefore guide composition in the prompt; they do not guarantee a native output dimension.

The app keeps generation at 4 steps to avoid increasing inference time and usage without explicit approval. Do not raise this value or replace the model without reviewing the effect on the user's free allowance and getting approval.

## Local development
1. Install Node.js 20+.
2. Run `npm install`.
3. Authenticate Wrangler with your Cloudflare account using `npx wrangler login`.
4. Run `npm run dev`.

The Worker uses the Workers AI binding configured in `wrangler.jsonc`.

## Deploy
Run `npm run deploy` only after confirming the intended Cloudflare account and deployment settings. This repository is separate from all previous projects.

## Usage and billing safeguards
- The app does not enable paid billing or promise a fixed number of images.
- Actual usage depends on the Cloudflare account allowance and model inference.
- The API applies a rate limit of 3 generation requests per minute.
- Prompt preparation (`/api/prepare`) does not run the image model; image generation (`/api/generate`) does.

## Important
- Never put Cloudflare API tokens or secrets in frontend files or this repository.
- The API validates prompt length, English-only input, and supported image styles.
- Real image generation requires the Cloudflare Workers AI binding named `AI`; the interface alone does not provide inference.
- Character Lock currently stores the uploaded image on the device and adds consistency guidance to the prompt. The current text-only model does not receive that image as a visual reference, so identical character reproduction is not guaranteed.
