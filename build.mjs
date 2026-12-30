// Production build → dist/
// Source files stay readable and run as-is on any static server (python3 -m http.server).
// The build only optimises delivery:
//   1. CSS: main.css + the page's stylesheet are minified and inlined into <style> (no render-blocking request)
//   2. JS: the classic bundles (bundle.mjs) are rebuilt minified into assets/js/bundle/
//   3. Every other file (images, fonts, standalone CSS for design-system.html) is copied; CSS files are minified
import { transform } from "esbuild";
import { bundleJs } from "./bundle.mjs";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SRC = ".";
const OUT = "dist";
const PAGES = ["index.html", "partner.html", "blog.html", "blog-detail.html", "register.html", "design-system.html"];
const IGNORE = new Set(["dist", "node_modules", ".vercel", ".git", "build.mjs", "bundle.mjs", "package.json", "package-lock.json", "README.md", "vercel.json", ".vercelignore", ".gitignore"]);

const minifyCss = async (code) => (await transform(code, { loader: "css", minify: true })).code.trim();

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

// Copy everything except tooling files
for (const entry of await readdir(SRC, { withFileTypes: true })) {
  if (IGNORE.has(entry.name) || entry.name.startsWith(".env") || entry.name === ".DS_Store") continue;
  await cp(join(SRC, entry.name), join(OUT, entry.name), { recursive: true });
}

// Minify standalone CSS files (still used by design-system.html)
const cssDir = join(OUT, "assets/css");
for (const f of await readdir(cssDir)) {
  if (f.endsWith(".css")) await writeFile(join(cssDir, f), await minifyCss(await readFile(join(cssDir, f), "utf8")));
}

// Bundle JS: same classic bundles the pages load (works on file:// too), minified
await rm(join(OUT, "assets/js"), { recursive: true, force: true });
await bundleJs(join(OUT, "assets/js/bundle"), { minify: true });

// Inline page CSS
const linkRe = /\s*<link rel="stylesheet" href="assets\/css\/([a-z-]+)\.css">/g;
for (const page of PAGES) {
  if (page === "design-system.html") continue; // keeps linked sheets: it reads tokens from main.css at runtime
  const path = join(OUT, page);
  let html = await readFile(path, "utf8");
  const sheets = [...html.matchAll(linkRe)].map((m) => m[1]);
  if (!sheets.length) continue;
  let css = "";
  for (const s of sheets) css += await readFile(join(SRC, "assets/css", `${s}.css`), "utf8");
  // url("../fonts/x") is relative to assets/css — rebase for a <style> in the page root
  css = (await minifyCss(css)).replaceAll("../fonts/", "assets/fonts/").replaceAll("../img/", "assets/img/");
  let first = true;
  html = html.replace(linkRe, () => {
    if (!first) return "";
    first = false;
    return `\n  <style>${css}</style>`;
  });
  await writeFile(path, html);
  console.log(`${page}: inlined ${sheets.join(" + ")} (${(css.length / 1024).toFixed(1)} KB)`);
}
console.log("Build complete → dist/");
