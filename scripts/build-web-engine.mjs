// Bundles the question engine, learner model and piece dealer for the static website.
// Run: npm run site:engine   (output: docs/assets/engine.js, committed so GitHub Pages needs no build)
import { build } from "esbuild";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
await build({
  entryPoints: [resolve(root, "lib/web/entry.ts")],
  outfile: resolve(root, "docs/assets/engine.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "BlockSAT",
  target: "es2019",
  alias: { "@": root },
  legalComments: "none",
  banner: { js: "/* BlockSAT engine, built from lib/ by scripts/build-web-engine.mjs. Do not edit by hand. */" },
});
const kb = (statSync(resolve(root, "docs/assets/engine.js")).size / 1024).toFixed(0);
console.log(`docs/assets/engine.js written (${kb} KB)`);
