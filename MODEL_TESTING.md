# FLUX.2 Klein 4B isolated test

This test configuration is separate from the production Worker.

- Worker name: `image-generator-ai-klein-test`
- Test model: `@cf/black-forest-labs/flux-2-klein-4b`
- Production model remains `@cf/black-forest-labs/flux-1-schnell`.
- Output size is selectable: Standard uses a 1024 px long edge; High uses a 1536 px long edge.
- Supported aspect ratios: 1:1, 9:16, 16:9, and 3:4. Dimensions are derived from the selected ratio and stay within the model limit.
- The test route is disabled by default.
- The test route requires both `MODEL_TEST_ENABLED=true` and a secret named `MODEL_TEST_KEY`.
- It uses a separate 3-requests-per-minute rate-limit namespace, isolated from production.
- No model inference occurs during deployment or health checks.

## Deploy the isolated test Worker

Run these commands from this branch only:

1. In GitHub repository Settings → Secrets and variables → Actions, add `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `MODEL_TEST_KEY` as repository secrets. Keep the values private.
2. On the default branch, open Actions → Deploy isolated Klein 4B test Worker → Run workflow. This deploys the separate Worker with generation disabled and installs the test key.
3. Only when ready to spend Workers AI Neurons, change `MODEL_TEST_ENABLED` from `false` to `true` in `wrangler.model-test.jsonc` on the test branch, then run the workflow again. This enables the test UI endpoint; it does not change the production Worker.

The workflow lives on `main` only so GitHub can expose the manual Run workflow control. It checks out and deploys the isolated test branch using the separate Worker name; it does not deploy the production Worker.

Do not deploy with the production `wrangler.jsonc` for this test.

## Use the isolated test studio

After the test Worker is deployed and `MODEL_TEST_ENABLED=true`, open its `workers.dev` URL. Enter the same private `MODEL_TEST_KEY` value in the app’s Private test access key field. The key is sent in an HTTP header and is never stored by the page. Select Standard first; High uses more AI Neurons.

## Make one direct test request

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

Each successful request runs one image inference and consumes Workers AI Neurons. High resolution uses more output tiles than Standard. Start with Standard and use High only when needed. The endpoint does not run unless the enable flag and secret are both configured, and the request header must match the secret. Keep the secret private.

## Important

This branch is a test harness, not a production model switch. Do not merge it into `main` until the results have been reviewed and the user explicitly approves any production change.
