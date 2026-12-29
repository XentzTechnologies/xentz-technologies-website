# Xentz Technologies Workers Static Assets

The migration uses a Worker route over the existing proxied apex record. Keep GitHub Pages, its custom domain, and the existing DNS records available. The GitHub origin certificate renewal is unresolved. Treat Pages as an unverified fallback until the direct TLS checks below pass.

## Local release checks

Use Node.js 22 or later. Run `npm ci`, `npm run build`, and `npm test` from the repository root. The build creates `dist/` with 30 public files and `preview-dist/` with 28. The Worker supplies robots.txt. Review [the file list](files.js) before adding public assets. The build rejects symlinked inputs and verifies inline script hashes against [the enforced policy](policy.js). Review new scripts and update hashes deliberately.

Use `npx wrangler dev --local --ip 127.0.0.1 --port 8791` and `npx wrangler dev --local --env preview --ip 127.0.0.1 --port 8792 --inspector-port 9232 --persist-to .wrangler/preview` in separate terminals. Use the local preview for navigation checks. It removes live forms and analytics, keeps canonical metadata, and rewrites links to the production site as local paths.

Include the 10 HTML files, sitemap.xml, and assets/analytics.js, assets/contact-captcha.js and assets/site-navigation.js in the release. The three scripts were absent on the live site during baseline checks. Include package.json, package-lock.json, wrangler.jsonc, .gitignore and migration/. Exclude both .DS_Store files and generated outputs. Record the release SHA, prior Pages SHA, Pages publishing source, custom domain, DNS record values and proxy status, SSL mode, redirect rules, response header rules, and any existing Worker routes.

## Cloudflare dashboard

Create the Workers named below with public endpoints disabled. Configure Access before attaching the preview domain. Keep the production route detached until validation passes. Connect Workers Builds to the production Worker only.

| Workers & Pages setting | Value |
| --- | --- |
| Worker | `xentz-site` |
| Git repository | `XentzTechnologies/xentz-technologies-website` |
| Production branch | `main` |
| Root directory | `/` |
| Build command | `npm ci && npm run build && npm test` |
| Deploy command | `npx wrangler deploy` |
| Preview builds | Enabled |
| Preview command | `if [ "$WORKERS_CI_BRANCH" = "seo/content-optimization" ]; then npx wrangler deploy --env preview; else echo "Preview skipped"; fi` |
| Build variable | `NODE_VERSION=22` |
| Build watch paths | All paths |
| Build token | Workers Builds token with permission to deploy both Workers |
| Compatibility date | `2026-12-28` |
| workers.dev and version URLs | Disabled for both Workers |
| Production route at cutover | Zone `xentztechnologies.com`, route `xentztechnologies.com/*`, Worker `xentz-site` |
| Preview Worker | `xentz-site-preview`, runtime variable `PREVIEW=true` |
| Preview custom domain | `preview.xentztechnologies.com` |
| Preview Access application | Self-hosted, hostname `preview.xentztechnologies.com`, all paths, session duration 1 hour |
| Access policy | Allow only approved reviewer identities or an approved reviewer group. Default deny, no bypass. |
| Preview cache | Bypass cache for hostname `preview.xentztechnologies.com` |

The preview command updates one shared Worker. Restrict writes to the release branch and protect main. Verify the branch name in the build log. Leave the preview hostname detached until the Access application is active. The custom domain creates a DNS record when attached. Check for an existing record before that step.

Preserve the existing www to apex 301 redirect with path and query string, HTTPS enforcement, and Cloudflare managed robots.txt settings. Verify that the apex record is proxied and that the route has no more-specific conflicts. Keep the existing production security policy effective. Scope any production-only header transforms to the apex so they cannot replace preview CSP or indexing headers. Disable automatic script injection, including Rocket Loader and analytics tags, on preview. Verify that edge optimizations preserve the production inline script hashes.

## Release and cutover

1. Build the reviewed release branch. Verify anonymous preview requests to the root, assets, sitemap and robots.txt require Access. Confirm an approved reviewer can load pages and that the preview sends no GA4 or Web3Forms requests. Verify noindex, nofollow, noarchive and private, no-store on successful responses, redirects and 404s. Verify robots.txt disallows crawling. Check that all public alternate Worker endpoints are disabled.
2. Verify the Pages fallback directly against each recorded GitHub Pages origin address using `curl --resolve xentztechnologies.com:443:ORIGIN_IP -fsSI https://xentztechnologies.com/` with the actual IP substituted. Check the hostname, certificate chain, expiration and renewal status. Repeat for the intended rollback release and its dependencies. A successful proxied request only verifies Cloudflare's edge certificate. Keep Full (strict) TLS and certificate validation enabled.
3. If renewal remains unresolved, defer cutover until a tested fallback exists. An alternative is a separately reviewed and verified known-good Worker version containing a complete working site. Record its version ID and verify it on a protected test hostname before relying on it. A first deployment alone provides no earlier Worker version to restore.
4. Merge the reviewed release into main only after accounting for any GitHub Pages auto-publish trigger. Verify the production build SHA and record the deployed version ID. Attach the apex route only after the fallback checks pass. Keep the existing apex DNS and www redirect. Purge stale site responses as needed.
5. Check all nine sitemap URLs, direct index.html paths, extensionless aliases, slash redirects with query strings, /thank-you.html, /thank-you, /sitemap, /robots.txt, the verification file and all assets. Confirm /thank-you/ and missing paths return 404. Verify the thank-you page retains its noindex directive and the nine canonical URLs point to the apex. Compare the enforced CSP, HSTS, permissions, framing, referrer and MIME protections with the baseline.
6. Inspect browser console and network requests for blocked scripts, fonts or frames. Confirm one GA4 page view per load for G-CBYN44WXGQ. Verify missing and expired hCaptcha tokens block submission. With authorization for a real test message, check successful Web3Forms delivery and the redirect to /thank-you.html. Check the production sitemap and managed robots.txt for search access.

## Rollback

Pause automatic production builds before reverting. For later releases, open Workers & Pages → xentz-site → Deployments and roll back to the verified version ID. Confirm the active version and repeat the smoke checks. Worker rollback leaves dashboard routes, DNS, Access and zone rules under separate control.

For a first cutover, remove only the apex Worker route after confirming the Pages origin passes direct TLS and serves the recorded working release. Restore the matching Pages release through its publishing workflow if necessary. Restore any changed zone settings from the recorded baseline and purge stale responses. If the origin certificate still fails, keep traffic on a proven Worker version. Never bypass certificate validation or switch to Flexible TLS. Verify HTTPS, redirects, notices, security headers and the contact flow before resuming automatic builds.
