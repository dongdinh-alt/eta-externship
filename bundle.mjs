// Classic-script bundles so pages also work when opened straight from disk (file://),
// where browsers block ES modules. Source stays in assets/js/*.js (ES modules).
//
//   assets/js/bundle/main.js      ← main.js            (index, partner, blog, blog-detail)
//   assets/js/bundle/register.js  ← main.js + register.js in ONE bundle (register.html),
//                                   so shared modules (modal state…) exist only once
//
// Run after editing anything in assets/js:   npm run bundle
// build.mjs calls the same function for the minified production copy in dist/.
import { build } from "esbuild";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function bundleJs(outdir, { minify = false } = {}) {
  const common = { bundle: true, format: "iife", target: "es2020", minify, logLevel: "warning" };
  await build({ ...common, entryPoints: ["assets/js/main.js"], outfile: join(outdir, "main.js") });
  await build({
    ...common,
    stdin: { contents: 'import "./main.js";\nimport "./register.js";\n', resolveDir: "assets/js", sourcefile: "register-page.js" },
    outfile: join(outdir, "register.js"),
  });
}

// `node bundle.mjs` → refresh the bundles used by the source pages
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await bundleJs("assets/js/bundle");
  console.log("Bundled → assets/js/bundle/");
}
