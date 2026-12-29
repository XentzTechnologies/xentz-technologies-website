import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { files, pages, previewFiles } from "./files.js";
import worker from "./worker.js";

test("all contact forms block missing, blank and expired hCaptcha responses", async () => {
  const script = await readFile("dist/assets/contact-captcha.js", "utf8");
  let formCount = 0;
  for (const page of pages) {
    const html = await readFile("dist/" + page, "utf8");
    if (!html.includes("<form")) continue;
    formCount++;
    assert.match(html, /data-expired-callback="onContactCaptchaExpired"/, page);
    assert.match(html, /<script src="\/assets\/contact-captcha\.js"><\/script>/, page);
    assert.match(html, /action="https:\/\/api\.web3forms\.com\/submit"/, page);

    let token;
    let submit;
    const form = {
      querySelector: () => token,
      addEventListener(event, handler) {
        assert.equal(event, "submit");
        submit = handler;
      }
    };
    const window = {};
    runInNewContext(script, { window, document: { querySelector: () => form }, alert() {} });
    function blocked() {
      let prevented = false;
      submit({ preventDefault() { prevented = true; } });
      return prevented;
    }
    assert.ok(blocked(), page);
    for (const value of ["", " \t\n"]) {
      token = { value };
      assert.ok(blocked(), page);
    }
    token.value = "test-response";
    assert.equal(blocked(), false, page);
    window.onContactCaptchaExpired();
    assert.equal(token.value, "", page);
    assert.ok(blocked(), page);
    token.value = "fresh-response";
    assert.equal(blocked(), false, page);
  }
  assert.equal(formCount, 7);
});

for (const preview of [false, true]) {
  const directory = preview ? "preview-dist" : "dist";
  const expected = preview ? previewFiles : files;
  const host = (preview ? "preview." : "") + "xentztechnologies.com";
  const env = {
    PREVIEW: String(preview),
    ASSETS: {
      async fetch(request) {
        return new Response(await readFile(directory + new URL(request.url).pathname));
      }
    }
  };

  async function request(path, method = "GET") {
    const response = await worker.fetch(new Request("https://" + host + path, { method }), env);
    const headers = response.headers;
    assert.equal(headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("strict-transport-security"), "max-age=31556952");
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.ok(headers.has("permissions-policy"));
    const csp = headers.get("content-security-policy");
    assert.match(csp, /object-src 'none'/);
    if (preview) {
      assert.equal(headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
      assert.equal(headers.get("cache-control"), "private, no-store");
      assert.match(csp, /form-action 'none'/);
      assert.match(csp, /connect-src 'none'/);
      assert.doesNotMatch(csp, /google-analytics|web3forms|googletagmanager/);
    } else {
      assert.equal(headers.get("x-robots-tag"), null);
      assert.match(csp, /form-action 'self' https:\/\/api.web3forms.com/);
      assert.match(csp, /https:\/\/\*\.hcaptcha.com/);
    }
    return response;
  }

  test(directory + " contains only expected public files", async () => {
    const entries = await readdir(directory, { recursive: true, withFileTypes: true });
    const names = entries.filter(entry => !entry.isDirectory())
      .map(entry => entry.parentPath.slice(directory.length + 1) + "/" + entry.name)
      .map(name => name.replace(/^\//, ""));
    assert.deepEqual(names.sort(), [...expected].sort());
    for (const file of expected) {
      const response = await request("/" + file);
      assert.equal(response.status, 200);
      const body = Buffer.from(await response.arrayBuffer());
      if (!preview) assert.deepEqual(body, await readFile(file));
      if (preview && pages.includes(file)) {
        const source = await readFile(file, "utf8");
        const manifests = source.match(/<link\b[^>]*rel="manifest"[^>]*>/g) ?? [];
        const previewManifests = body.toString().match(/<link\b[^>]*rel="manifest"[^>]*>/g) ?? [];
        assert.deepEqual(previewManifests, manifests.map(tag =>
          tag.replace(/\/?>$/, ' crossorigin="use-credentials"$&')), file);
        assert.doesNotMatch(body.toString(), /<form\b|web3forms|googletagmanager|gtag\(|dataLayer|G-CBYN44WXGQ|<a\b[^>]*href="https:\/\/xentztechnologies.com/i);
      }
    }
  });

  test(directory + " preserves page paths, aliases and query strings", async () => {
    for (const page of pages) {
      const alias = await request("/" + page.slice(0, -5));
      assert.equal(alias.status, 200);
      assert.equal(await alias.text(), await readFile(directory + "/" + page, "utf8"));
      const path = "/" + page.replace(/index\.html$/, "");
      const response = await request(path);
      assert.equal(response.status, 200);
      const html = await response.text();
      if (path === "/thank-you.html") {
        assert.match(html, /noindex, nofollow/);
        assert.equal(await (await request("/thank-you")).text(), html);
        const icons = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)];
        assert.equal(icons.length, 4);
        for (const [, icon] of icons) {
          assert.equal((await request(icon)).status, 200, icon);
        }
      } else {
        assert.ok(html.includes("https://xentztechnologies.com" + path));
        if (path !== "/") {
          const redirect = await request(path.slice(0, -1) + "?ref=1");
          assert.equal(redirect.status, 301);
          assert.equal(redirect.headers.get("location"), "https://" + host + path + "?ref=1");
        }
      }
    }
    assert.equal(await (await request("/", "HEAD")).text(), "");
    assert.equal(await (await request("/sitemap")).text(), await readFile("sitemap.xml", "utf8"));
    assert.equal((await request("/assets")).headers.get("location"), "https://" + host + "/assets/");
    assert.equal((await request("/assets/")).status, 404);
    assert.equal((await request("/", "POST")).status, 405);
    assert.match(await (await request("/robots.txt")).text(), preview ? /Disallow: \// : /Allow: \//);
    for (const path of ["/.git/config", "/.DS_Store", "/assets/.DS_Store", "/README.md",
      "/CNAME", "/package.json", "/wrangler.jsonc", "/migration/worker.js",
      "/assets/%2e%2e/.env", "/thank-you/", "/about.html", "/missing"]) {
      assert.equal((await request(path)).status, 404, path);
    }
    if (preview) assert.equal((await request("/assets/analytics.js")).status, 404);
  });
}
