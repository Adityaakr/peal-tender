/**
 * Cloudflare Worker for the hosted dashboard (free plan).
 *
 * Static files come from the Vite build (apps/dashboard/dist) through the assets
 * binding; this script only runs for /api/qore/*, which mirrors vercel.json's
 * rewrites: QoreChain's REST API and CometBFT RPC send no CORS headers, so the app
 * reaches them same-origin. It forwards only to these two public testnet hosts.
 */
const UPSTREAMS = [
  ["/api/qore/rest", "https://api-testnet.qore.host"],
  ["/api/qore/rpc", "https://rpc-testnet.qore.host"],
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    for (const [prefix, origin] of UPSTREAMS) {
      if (url.pathname === prefix || url.pathname.startsWith(prefix + "/")) {
        const rest = url.pathname.slice(prefix.length) || "/";
        const target = new URL(rest + url.search, origin);
        const headers = new Headers(request.headers);
        headers.delete("cookie");
        headers.delete("host");
        const hasBody = request.method !== "GET" && request.method !== "HEAD";
        return fetch(target, {
          method: request.method,
          headers,
          body: hasBody ? request.body : undefined,
          redirect: "follow",
        });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
