// Renders every asset in assets.html to PNG (static frame) and, for animated ones, MP4 / MOV.
// Usage: node render.mjs <outDir> [assetName ...]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] || path.join(here, ".."));
const only = process.argv.slice(3);
const FPS = 30;
const url = pathToFileURL(path.join(here, "assets.html")).href;

const folder = (n) =>
  n.startsWith("logo")
    ? "01_brand"
    : n.startsWith("bg_")
      ? "02_backgrounds"
      : n.startsWith("caption")
        ? "03_captions"
        : n.startsWith("card_")
          ? "05_full_frame_cards"
          : n.startsWith("safe")
            ? "06_guides"
            : "04_graphics";

const browser = await chromium.launch();
const probe = await browser.newPage();
await probe.goto(url);
const assets = await probe.evaluate(() => window.ASSETS);
await probe.close();

const ff = (args) =>
  new Promise((res, rej) => {
    const p = spawn("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
    p.on("exit", (c) => (c ? rej(new Error("ffmpeg " + c)) : res()));
  });

async function renderOne(name) {
  const a = assets[name];
  const dir = path.join(out, folder(name));
  mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: a.w, height: a.h },
    deviceScaleFactor: 1,
  });
  await page.goto(`${url}?asset=${name}`);
  await page.evaluate(() => document.fonts.ready);
  const shot = (file) =>
    page.screenshot({
      path: file,
      omitBackground: a.alpha,
      clip: { x: 0, y: 0, width: a.w, height: a.h },
    });
  await shot(path.join(dir, `${name}.png`));
  // Photoshop layers: each top-level element of the stage becomes one transparent layer (bottom → top).
  const ldir = path.join(out, ".layers", folder(name), name);
  mkdirSync(ldir, { recursive: true });
  const labels = await page.evaluate(() => {
    const NAMES = {
      "bg-navy": "Background gradient",
      sun: "Sun glow",
      "horizon-line": "Horizon line",
      ground: "Ground shade",
      cap: "Caption",
      card: "Card",
    };
    return [...document.querySelector("#stage").children].map((el, i) => {
      const cls = [...el.classList].find((c) => NAMES[c]);
      const txt = (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 40);
      return el.id === "globeLines"
        ? "Globe lines"
        : cls
          ? NAMES[cls] + (txt ? ` – ${txt}` : "")
          : txt || (el.querySelector("svg") ? "Logo" : `Layer ${i + 1}`);
    });
  });
  for (let i = 0; i < labels.length; i++) {
    await page.evaluate(
      (k) =>
        [...document.querySelector("#stage").children].forEach(
          (el, j) => (el.style.visibility = j === k ? "visible" : "hidden"),
        ),
      i,
    );
    await page.screenshot({
      path: path.join(ldir, `${String(i).padStart(2, "0")}.png`),
      omitBackground: true,
      clip: { x: 0, y: 0, width: a.w, height: a.h },
    });
  }
  await page.evaluate(() =>
    [...document.querySelector("#stage").children].forEach((el) => (el.style.visibility = "")),
  );
  writeFileSync(
    path.join(ldir, "layers.json"),
    JSON.stringify({ w: a.w, h: a.h, alpha: a.alpha, labels }),
  );
  if (a.dur) {
    const tmp = path.join(out, ".frames", name);
    mkdirSync(tmp, { recursive: true });
    const n = Math.round(a.dur * FPS);
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.seek(t), i / FPS);
      await shot(path.join(tmp, `f${String(i).padStart(4, "0")}.png`));
    }
    const input = ["-framerate", String(FPS), "-i", path.join(tmp, "f%04d.png")];
    if (a.alpha) {
      await ff([
        ...input,
        "-c:v",
        "prores_ks",
        "-profile:v",
        "4444",
        "-pix_fmt",
        "yuva444p10le",
        path.join(dir, `${name}_anim_alpha.mov`),
      ]);
    } else {
      await ff([
        ...input,
        "-c:v",
        "libx264",
        "-crf",
        "16",
        "-preset",
        "slow",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        path.join(dir, `${name}.mp4`),
      ]);
    }
    rmSync(tmp, { recursive: true, force: true });
  }
  await page.close();
  console.log("done", name);
}

const names = only.length ? only : Object.keys(assets);
const queue = [...names];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await renderOne(queue.shift());
  }),
);
rmSync(path.join(out, ".frames"), { recursive: true, force: true });
await browser.close();
