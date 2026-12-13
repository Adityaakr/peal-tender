/**
 * Cloudflare Worker for the hosted dashboard (free plan).
 *
 * Static files come from the Vite build (apps/dashboard/dist) through the assets
 * binding; this script only runs for /api/qore/*, which mirrors vercel.json's
 * rewrites: QoreChain's REST API and CometBFT RPC send no CORS headers, so the app
 * reaches them same-origin. It forwards only to these two public testnet hosts.
 */
/** The same headers cloudflare/_headers sets on static files; _headers does not reach Worker responses. */
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://evm-testnet.qore.host; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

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
        // Set the path on the fixed origin: resolving it as a relative URL would let
        // a path such as "//evil.example/x" change the host.
        const target = new URL(origin);
        target.pathname = rest;
        target.search = url.search;
        const headers = new Headers(request.headers);
        headers.delete("cookie");
        headers.delete("host");
        const hasBody = request.method !== "GET" && request.method !== "HEAD";
        const upstream = await fetch(target, {
          method: request.method,
          headers,
          body: hasBody ? request.body : undefined,
          redirect: "manual",
        });
        const response = new Response(upstream.body, upstream);
        for (const [k, v] of Object.entries(SECURITY_HEADERS)) response.headers.set(k, v);
        return response;
      }
    }
    return env.ASSETS.fetch(request);
  },
};
