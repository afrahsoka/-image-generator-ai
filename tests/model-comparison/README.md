# Isolated image model comparison plan

Status: preparation only. No model invocation, Cloudflare request, deployment, or quota use is performed by these files.

## Scope

Compare the existing production model and the candidate model using the same five visual-style prompts:

- Production baseline: `@cf/black-forest-labs/flux-1-schnell`
- Candidate: `@cf/black-forest-labs/flux-2-klein-4b`

This folder contains test specifications and a blank scorecard only. It does not contain executable generation code and must not be wired into the production UI.

## Isolation and safety rules

1. Keep all test work on `model-test/flux2-klein-4b`.
2. Do not edit the production branch or production Worker.
3. Do not deploy a Worker as part of this preparation.
4. Do not call either model until the user separately approves an actual generation test.
5. Before any future run, verify the current Cloudflare model pages, request schemas, output formats, model availability, and account pricing/allowance. Do not assume both models use the same request payload.
6. Use a dedicated test Worker and test-only credentials if a future deployment is explicitly approved. Never put secrets in source files or browser code.
7. Do not enable paid billing or silently exceed free allowances. Estimate and disclose expected usage before running.
8. Keep the same prompt text, output dimensions where both APIs support them, and seed where supported. Record unsupported controls rather than silently changing the protocol.

## Prompt set

The canonical prompts are in `prompts.json`. Each prompt has one shared subject description and one style-specific instruction. The exact same final prompt string must be sent to both models for each style.

The five styles are 2D Flat Vector, 3D Cartoon, Realistic, Watercolor, and Anime. The subject remains the same small orange fox beside a red-and-white spotted mushroom in a peaceful forest.

## Test matrix

The planned matrix contains 10 outputs:

- 5 styles × 1 output from FLUX.1 Schnell
- 5 styles × 1 output from FLUX.2 Klein 4B

This is the minimum comparison set, not a statistically conclusive benchmark. If a later approved test allows more outputs, repeat each cell with multiple seeds and report the sample count.

## Fair-comparison procedure

1. Confirm both model identifiers are currently available to the user's Cloudflare account.
2. Read the current model-specific input schemas and pricing immediately before testing.
3. Choose a common output size supported by both models. If no common size exists, record the mismatch and do not claim a perfectly controlled comparison.
4. Fix and record one seed per style if both models support seed control. If seed semantics differ or are unsupported, record that limitation.
5. Send the exact canonical prompt for a style to each model. Do not rewrite one model's prompt independently.
6. Save outputs with filenames `<model-short-name>-<style>-<run-id>`.
7. Record model ID, prompt ID, dimensions, seed, elapsed time, output format, and actual billed/allowance usage when available.
8. Score outputs independently before looking at model names where practical.

## Scoring rubric

Score each category from 1 (poor) to 10 (excellent):

| Criterion | Weight | What to inspect |
|---|---:|---|
| Style fidelity | 30% | Does the image clearly match the selected medium/style? |
| Detail quality | 20% | Useful detail, coherent textures, clean rendering |
| Prompt adherence | 20% | Fox, mushroom, forest, pose, and requested attributes |
| Color and lighting | 15% | Appropriate palette, readable lighting, balanced contrast |
| Artifact control | 15% | Anatomy, edges, duplication, unwanted text, watermark, distortions |

Weighted score = sum(category score × weight) / 100. Keep written notes; do not rely on the numeric score alone.

## Results and decision rule

Use `scorecard.csv` to record results. Leave scores blank until images have actually been generated and reviewed.

Do not switch the production model based on one attractive sample. Recommend a model change only after:
- all five styles have been compared;
- model-specific cost and allowance impact has been reviewed;
- any material differences in dimensions, latency, or output format are documented; and
- the user explicitly approves the production change.

## Current status

- [x] Test protocol prepared
- [x] Shared prompt set prepared
- [x] Blank scorecard prepared
- [ ] Model availability and current API schemas re-verified at test time
- [ ] User approval for actual model calls
- [ ] Image generation and scoring
- [ ] User approval for any production change
