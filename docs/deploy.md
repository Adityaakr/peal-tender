# Deploying the dashboard

## Cloudflare Workers (free plan)

Live: **https://peal-tender.08quant.workers.dev**

The Vercel project (`peal-tender.vercel.app`) is paused, so the dashboard also runs
as a Cloudflare Worker named `peal-tender` on the free workers.dev subdomain.
[`vercel.json`](../vercel.json) keeps its build settings but sets
`"git": {"deploymentEnabled": false}`, so pushes no longer build on Vercel. Remove
that line to deploy there again.

| File | What it does |
| --- | --- |
| [`wrangler.jsonc`](../wrangler.jsonc) | Worker config: serves `apps/dashboard/dist` as static assets with single-page-app fallback (so `/judge` works) |
| [`cloudflare/worker.js`](../cloudflare/worker.js) | Runs only for `/api/qore/*` and forwards to `api-testnet.qore.host` (REST) and `rpc-testnet.qore.host` (CometBFT RPC), like `vercel.json`'s rewrites |
| [`cloudflare/_headers`](../cloudflare/_headers) | The same security headers and CSP as `vercel.json` |

To redeploy, run this from the repo root after `npm ci`, logged in with `npx wrangler login`:

```sh
npm run deploy:cf
```

This builds the dashboard, copies `_headers` into the build output, and runs `wrangler deploy`.

The site needs no environment variables or secrets. Contract addresses and
chain endpoints are in `apps/dashboard/src/config.ts`.

Free-plan limits: 100k requests a day and 10 ms of CPU per request. Static files
don't count against the Worker's CPU time, and the proxy only passes requests through.
