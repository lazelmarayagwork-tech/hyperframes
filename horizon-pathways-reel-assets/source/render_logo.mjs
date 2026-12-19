// Renders the per-layer logo SVGs from gen_logo.py to transparent PNGs, plus a flat PNG per variant.
// Usage: node render_logo.mjs <assetRoot>
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(process.argv[2]);
const jobs = JSON.parse(readFileSync(path.join(root, ".logo_build", "jobs.json"), "utf8"));
const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(svgFile, w, h, out) {
  await page.setViewportSize({ width: w, height: h });
  const svg = readFileSync(svgFile, "utf8").replace(
    /<svg ([^>]*?)width="[^"]*" height="[^"]*"/,
    `<svg $1width="${w}" height="${h}"`,
  );
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await page.screenshot({
    path: out,
    omitBackground: true,
    clip: { x: 0, y: 0, width: w, height: h },
  });
}

for (const j of jobs) {
  for (const l of j.layers) await shot(l.svg, j.w, j.h, l.svg.replace(/\.svg$/, ".png"));
  await shot(j.full, j.w, j.h, path.join(root, "07_logo_final", `${j.name}.png`));
  console.log("rendered", j.name);
}
await browser.close();
