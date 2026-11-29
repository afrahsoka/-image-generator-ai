# Isolated FLUX model comparison

Status: implementation prepared; generation remains disabled by default. No model invocation, Cloudflare deployment, or quota use is performed by committing these files.

## Scope

Compare these Workers AI models from the isolated test Worker only:

- FLUX.1 Schnell: `@cf/black-forest-labs/flux-1-schnell`
- FLUX.2 Klein 4B: `@cf/black-forest-labs/flux-2-klein-4b`

The production branch and production Worker are not part of this test.

## Current implementation

- The test UI has a model selector for Schnell and Klein 4B.
- Five canonical prompts load from `public/model-comparison-prompts.json`; each button applies the matching prompt and style ID.
- Successful test runs append metadata to this browser profile and can be exported as a CSV. Image scores remain blank until a person reviews the images.
- The API accepts only the two listed model IDs.
- The route remains protected by both `MODEL_TEST_ENABLED=true` and the private `MODEL_TEST_KEY`.
- `wrangler.model-test.jsonc` keeps `MODEL_TEST_ENABLED=false` by default.
- The existing per-client rate limiter remains in place.
- The browser sends the private key only to this Worker; it is not stored in source code or local storage.
- The UI labels the selected model and the model's actual dimension-control limitations.

## Model-specific request schemas

Do not send one model's payload to the other:

- **FLUX.1 Schnell** uses the Workers AI binding with `{ prompt, steps: 4 }`. Its Workers AI model page documents prompt and steps; width, height, and seed are not supported as generation controls. The model returns a base64 image.
- **FLUX.2 Klein 4B** uses multipart form data containing prompt, width, and height. The model supports seed and guidance in its documented schema; this UI currently sets width and height only.

Official documentation:
- https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/
- https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/
- https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/

Because Schnell does not accept requested width/height, the two models cannot be guaranteed to produce identical pixel dimensions. The UI explicitly reports this. Keep comparison conclusions limited accordingly.

## Prompt set

The canonical prompts are in `prompts.json`. Both models receive the exact same prompt text for each test. The style IDs in the JSON now match the Worker API:

- `2d`
- `3d`
- `realistic`
- `watercolor`
- `anime`

The subject is a small orange fox beside a red-and-white spotted mushroom in a peaceful forest.

## Test matrix

The planned matrix is 5 styles × 2 models = 10 outputs. Generate one image per model/style cell only after reviewing the expected allowance and explicitly authorizing the run. The scorecard remains blank until images have actually been generated and inspected.

## Fair-comparison procedure

1. Confirm current model availability and pricing for the account.
2. Use the same exact prompt string for each model/style pair.
3. Record the selected model, prompt ID, actual dimensions, output format, elapsed time, and usage when available.
4. Record Schnell's dimension and seed limitations as unsupported rather than assuming parity.
5. Score images using the rubric below. Avoid claiming a statistically conclusive result from one image per cell.

## Scoring rubric

Score each category from 1 (poor) to 10 (excellent):

| Criterion | Weight | What to inspect |
|---|---:|---|
| Style fidelity | 30% | Does the image clearly match the selected medium/style? |
| Detail quality | 20% | Useful detail, coherent textures, clean rendering |
| Prompt adherence | 20% | Fox, mushroom, forest, pose, and requested attributes |
| Color and lighting | 15% | Appropriate palette, readable lighting, balanced contrast |
| Artifact control | 15% | Anatomy, edges, duplication, unwanted text, watermark, distortions |

Weighted score = sum(category score × weight) / 100.

## Safety and isolation rules

1. Keep all test work on `model-test/flux2-klein-4b`.
2. Never edit `main` or the production Worker as part of this comparison.
3. Do not deploy the test Worker or call either model without explicit approval for that action.
4. Do not enable paid billing or silently exceed free allowances.
5. Never put Cloudflare tokens or the private test key in source files, commits, browser storage, or chat messages.
6. Review actual account usage and pricing before running the 10-output matrix.

## Current status

- [x] Isolated test branch exists
- [x] Canonical prompt set prepared and style IDs aligned
- [x] Blank scorecard prepared
- [x] Test UI model selector added
- [x] Separate Schnell JSON and Klein multipart request paths added
- [x] Model-specific output-control warnings added
- [x] Test route remains disabled by default
- [x] Manual GitHub Actions deployment workflow added; it deploys only when manually dispatched
- [x] No-inference CI validation workflow added for JavaScript syntax and JSON configuration
- [x] CSV export captures model, prompt ID, timing, format, and reported dimensions
- [ ] Configure GitHub repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; add `MODEL_TEST_KEY` only when enabling generation
- [ ] Manually deploy isolated test Worker (generation disabled unless explicitly selected in the workflow)
- [ ] Verify health endpoint and secrets without invoking a model
- [ ] Obtain explicit approval and run the 10 image tests
- [ ] Review images and complete scorecard
- [ ] Obtain separate approval before any production model change
