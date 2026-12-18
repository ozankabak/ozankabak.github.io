// Relays GoatCounter's script and counts through relay.ozan.page, so ad
// blockers that block goatcounter.com and gc.zgo.at don't drop the visit.
//   /r.js  -> https://gc.zgo.at/count.v5.js   (cached for a day; the page
//             pins it with an SRI hash, so a changed file won't run)
//   /r     -> https://ozankabak.goatcounter.com/count
// GoatCounter takes the visitor's IP from the first of Cf-Connecting-Ip,
// Fly-Client-Ip, X-Azure-Socketip, X-Real-Ip, X-Forwarded-For (zgo.at/zhttp
// mware.RealIP). Cloudflare drops X-Real-Ip and X-Forwarded-For on a Worker's
// requests, so the IP goes in Fly-Client-Ip. Without it every visit would come
// from Cloudflare's address, which GoatCounter can treat as a bot.
const SCRIPT = "https://gc.zgo.at/count.v5.js";
const COUNT = "https://ozankabak.goatcounter.com/count";

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/r.js") {
      let r;
      try {
        r = await fetch(SCRIPT, { cf: { cacheEverything: true, cacheTtl: 86400 } });
      } catch {
        r = null;
      }
      if (!r || !r.ok) return new Response("", { status: 502 });
      return new Response(r.body, {
        headers: {
          "content-type": "text/javascript; charset=utf-8",
          "cache-control": "public, max-age=86400",
          // The page loads the script with crossorigin and integrity, which
          // needs CORS.
          "access-control-allow-origin": "*",
        },
      });
    }

    if (url.pathname === "/r" && (request.method === "GET" || request.method === "POST")) {
      const headers = new Headers();
      for (const name of ["user-agent", "referer", "accept-language"]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
      }
      const ip = request.headers.get("cf-connecting-ip");
      if (ip) headers.set("fly-client-ip", ip);
      let r;
      try {
        r = await fetch(COUNT + url.search, { method: request.method, headers });
      } catch {
        return new Response("", { status: 502, headers: { "cache-control": "no-store" } });
      }
      return new Response(r.body, {
        status: r.status,
        headers: {
          "content-type": r.headers.get("content-type") || "text/plain",
          "cache-control": "no-store",
        },
      });
    }

    return new Response("Not found", { status: 404 });
  },
};
