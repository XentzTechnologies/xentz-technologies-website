import { files, previewFiles } from "./files.js";
import { productionPolicy, previewPolicy } from "./policy.js";

const domain = "xentztechnologies.com";
const publicPaths = new Set(files.map(file => "/" + file));
const previewPaths = new Set(previewFiles.map(file => "/" + file));

function serve(request, env, preview) {
  const url = new URL(request.url);
  const host = preview ? "preview." + domain : domain;
  if (![host, "localhost", "127.0.0.1"].includes(url.hostname)) {
    return new Response("Not found", { status: 404 });
  }
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const paths = preview ? previewPaths : publicPaths;
  let path = url.pathname;
  if (path === "/robots.txt") {
    const rules = preview ? "Disallow: /" : "Allow: /\nSitemap: https://" + domain + "/sitemap.xml";
    return new Response("User-agent: *\n" + rules + "\n");
  }
  if (path.endsWith("/")) {
    path += "index.html";
  } else if (path === "/assets" || paths.has(path + "/index.html")) {
    url.pathname += "/";
    return Response.redirect(url.href, 301);
  } else if (paths.has(path + ".html")) {
    path += ".html";
  } else if (path === "/sitemap") {
    path += ".xml";
  }

  if (!paths.has(path)) return new Response("Not found", { status: 404 });
  url.pathname = path;
  return env.ASSETS.fetch(new Request(url, request));
}

export default {
  async fetch(request, env) {
    const preview = env.PREVIEW === "true";
    let response;
    try {
      response = await serve(request, env, preview);
    } catch {
      response = new Response("Service unavailable", { status: 503 });
    }
    const headers = new Headers(response.headers);
    headers.set("Content-Security-Policy", preview ? previewPolicy : productionPolicy);
    headers.set("Strict-Transport-Security", "max-age=31556952");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    headers.set("X-Content-Type-Options", "nosniff");
    if (preview) {
      headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      headers.set("Cache-Control", "private, no-store");
      headers.delete("Access-Control-Allow-Origin");
    } else {
      headers.set("Access-Control-Allow-Origin", "*");
    }
    return new Response(request.method === "HEAD" ? null : response.body, {
      status: response.status, headers
    });
  }
};
