# Image Generator AI

An English-only, mobile-first, installable educational image studio for creating learning visuals from non-living subjects.

## Educational studios
- Alphabet Studio
- Numbers Studio
- Colors Studio
- Shapes Studio
- Nature & Plants Studio
- Objects & Everyday Life
- Patterns & Art Studio
- Worksheet Studio

## Subject policy
The studio is intended for non-living educational subjects: letters, numbers, geometric shapes, colors, plants, flowers, trees, landscapes, buildings, school and household objects, decorative patterns, and worksheets.

Prompts requesting people, faces, animals, birds, fish, insects, mascots, puppets, dolls, or character-like living figures are rejected by the Worker API. Plants, flowers, and trees are allowed. The frontend Prompt Doctor provides an additional early check.

**Important limitation:** prompt validation and model instructions cannot guarantee that every generated image will follow this policy. The current implementation does not perform visual classification of generated images. Review each output before using it.

## Visual styles
The app offers Premium 3D Objects, Flat 2D Vector, Realistic Photography, Watercolor Nature, Anime-inspired 2D (objects only), and Product Photography. All styles use the same FLUX.1 [schnell] model; style selection changes prompt guidance, not the underlying model.

## Model constraints
The current model accepts a text prompt (up to 2,048 characters) and a steps value (up to 8). It does not accept image-reference inputs, explicit width/height, negative prompts, or separate style adapters. Aspect-ratio choices therefore guide composition; they do not guarantee native output dimensions.

The app keeps generation at 4 steps to avoid increasing inference time and usage without explicit approval. Do not raise this value or replace the model without reviewing the effect on the user's free allowance and getting approval.

## Usage and billing safeguards
- The app does not enable paid billing or promise a fixed number of images.
- Actual usage depends on the Cloudflare account allowance and model inference.
- The API applies a rate limit of 3 generation requests per minute. This is not a daily quota.
- Prompt preparation (`/api/prepare`) does not run the image model; image generation (`/api/generate`) does.
- No additional paid service or external image-classification API is used.

## Local development
1. Install Node.js 20+.
2. Run `npm install`.
3. Authenticate Wrangler with your Cloudflare account using `npx wrangler login`.
4. Run `npm run dev`.

The Worker uses the Workers AI binding configured in `wrangler.jsonc`.

## Deploy
Run `npm run deploy` only after reviewing the changes and confirming the intended Cloudflare account and deployment settings. This repository is separate from all previous projects.

## Security
- Never put Cloudflare API tokens or secrets in frontend files or this repository.
- The Worker validates prompt length, English-only input, supported styles, and forbidden subject requests on both prompt preparation and generation routes.
- Real image generation requires the Cloudflare Workers AI binding named `AI`.
- The app does not store or upload reference images. No character-lock feature is included.


## Printable Workbook Studio
The browser-based Printable Workbook Studio creates original, text-and-shape-based multi-page activity packs without calling the image model. Available packs:
- Complete Early Learning Pack
- Early Literacy & Phonics
- Early Math
- Shapes & Thinking Skills
- Plants & Nature Observation

Each pack includes a cover, teacher/parent guide, relevant practice activities, and an answer key. Choose A4 or US Letter. The generated document opens in a new browser tab; use the browser print dialog and select **Save as PDF** or print on paper. This print-to-PDF workflow uses the browser and does not upload workbook content or require a paid PDF service.

The first version uses original, deterministic activity templates. It is not yet a full curriculum-aligned worksheet authoring engine; review age suitability and answer keys before classroom distribution. The image generator remains separate and can still be used to create non-living visual assets for future workbook editions.
