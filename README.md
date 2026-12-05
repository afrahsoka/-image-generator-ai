# TutuBerry Learning Studio

An English-only, mobile-first educational learning platform that brings preschool, kindergarten, primary practice resources, teacher guidance, printable workbooks, and a non-living-subject visual generator into one interface. The Image Generator remains an individual tool inside the wider platform.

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
The browser-based Printable Workbook Studio creates original, multi-page activity packs without calling the image model or a paid PDF service. Choose one of six packs: Complete Early Learning, Early Literacy & Phonics, Early Math, Logic & Patterns, Fine Motor Skills, or Plants & Nature Observation. Choose ages 2–3, 4–5, or 6–8 and A4 or US Letter. The selected age group changes the activity type and difficulty; examples include adult-guided matching and oral counting for ages 2–3, letter formation and early addition for ages 4–5, and CVC reading, comprehension, place value and pattern rules for ages 6–8.

Each pack includes a cover, teacher/parent guide, age-adjusted activity pages, and an answer/review key. The document opens in a new browser tab; use the browser print dialog and select **Save as PDF** or print on paper. Fine-motor pages use simple tracing paths and shape practice. Open-ended drawing, tracing and plant-observation tasks are assessed through adult observation rather than fixed answers.

These are original practice templates, not a complete accredited curriculum or standardized assessment. Adult review is recommended before classroom distribution. The browser print-to-PDF workflow has not yet been verified on every mobile browser; pop-up permission may be required.


## Unified platform interface
The home screen now presents four connected learning areas: Preschool & Kindergarten, Primary Learning, Teacher Resources, and Visual Learning Studio. The workbook builder and image generator remain separate tools within one shared navigation and visual system. The learning-area cards currently route to the existing workbook or image studio; dedicated subject libraries and curriculum maps are future development work, not yet implemented.


## Unified TutuBerry Learning Studio experience
- Home navigation groups Preschool & Kindergarten, Primary Learning, Teacher Resources, and the Visual Learning Studio in one responsive interface.
- Subject shortcuts load the matching workbook pack and age level: Literacy & Phonics, Maths, Logic & Patterns, Fine Motor Skills, Plants & Nature, and Complete Learning Pack.
- Workbook age is selected independently from the image generator age setting.
- Printable output supports A4 and US Letter, with Soft Color and Ink-Friendly Black & White styles.
- The printable builder still opens a browser print window. On mobile, users must allow pop-ups and select Save as PDF in the print dialog.
- The current subject library routes to the existing six original practice packs; it is not yet a full curriculum-mapped lesson catalogue.
