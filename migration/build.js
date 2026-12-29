import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { files, pages, previewFiles } from "./files.js";
import { hashes } from "./policy.js";

function previewHtml(html) {
  const result = html
    // Cloudflare Access requires the session cookie even for a same-origin manifest.
    .replace(/(<link (?:rel="manifest" href="\/site\.webmanifest"|href="\/site\.webmanifest" rel="manifest"))(\/?>)/g,
      '$1 crossorigin="use-credentials"$2')
    .replace(/(<a\b[^>]*\bhref=")https:\/\/xentztechnologies\.com\//gi, "$1/")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, script =>
      script.startsWith('<script src="/assets/site-navigation.js">') ||
      script.startsWith('<script type="application/ld+json">') ? script : "")
    .replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi,
      "<p>Contact submissions are disabled in preview.</p>");
  if (/<form\b|web3forms|google-analytics|googletagmanager|gtag\s*\(|dataLayer|G-CBYN44WXGQ/i.test(result)) {
    throw new Error("Live integration found in preview HTML");
  }
  return result;
}

const sources = new Map();
for (const file of files) {
  if (dirname(file) !== "." && !(await lstat(dirname(file))).isDirectory()) {
    throw new Error("Invalid source directory " + file);
  }
  if (!(await lstat(file)).isFile()) throw new Error("Invalid source " + file);
  const data = await readFile(file);
  if (pages.includes(file)) {
    const html = data.toString().replace(/\r\n?/g, "\n");
    for (const [tag, script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      if (!script.trim() || tag.startsWith('<script type="application/ld+json">')) continue;
      const hash = createHash("sha256").update(script).digest("base64");
      if (!hashes.includes(hash)) throw new Error("Review CSP hash for " + file);
    }
  }
  sources.set(file, data);
}

for (const directory of ["dist", "preview-dist"]) {
  const preview = directory === "preview-dist";
  await rm(directory, { recursive: true, force: true });
  for (const file of preview ? previewFiles : files) {
    const target = directory + "/" + file;
    await mkdir(dirname(target), { recursive: true });
    const data = sources.get(file);
    await writeFile(target, preview && pages.includes(file) ? previewHtml(data.toString()) : data);
  }
}
