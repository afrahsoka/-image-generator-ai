# FLUX.2 Klein 4B isolated test

This test configuration is separate from the production Worker.

- Worker name: `image-generator-ai-klein-test`
- Test model: `@cf/black-forest-labs/flux-2-klein-4b`
- Production model remains `@cf/black-forest-labs/flux-1-schnell`.
- Output is fixed to 512x512 for a controlled, lower-resolution comparison.
- The test route is disabled by default.
- The test route requires both `MODEL_TEST_ENABLED=true` and a secret named `MODEL_TEST_KEY`.
- It shares the existing 3-requests-per-minute rate-limit namespace.
- No model inference occurs during deployment or health checks.

## Deploy the isolated test Worker

Run these commands from this branch only:

1. `npx wrangler deploy --config wrangler.model-test.jsonc`
2. `npx wrangler secret put MODEL_TEST_KEY --config wrangler.model-test.jsonc`

Then change `MODEL_TEST_ENABLED` from `false` to `true` in `wrangler.model-test.jsonc` and deploy again:

`npx wrangler deploy --config wrangler.model-test.jsonc`

Do not deploy with the production `wrangler.jsonc` for this test.

## Make one test request

Send a POST request to:

`https://image-generator-ai-klein-test.<your-workers-subdomain>.workers.dev/api/test/klein-4b`

Headers:

- `content-type: application/json`
- `x-model-test-key: <your MODEL_TEST_KEY>`

Body example:

```json
{
  "prompt": "A tiny orange baby fox sitting beside a red mushroom in a peaceful green forest, full body, clear subject, soft natural light",
  "style": "2d"
}
```

Supported styles: `2d`, `3d`, `realistic`, `watercolor`, `anime`, `product`.

Each successful request runs one image inference and consumes Workers AI Neurons. The endpoint does not run unless the enable flag and secret are both configured. Keep the secret private.

## Important

This branch is a test harness, not a production model switch. Do not merge it into `main` until the results have been reviewed and the user explicitly approves any production change.
