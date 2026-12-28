#!/usr/bin/env node
/* Reports grid children that are off the column lines, and horizontal overflow. */
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const HELP = `Usage: check-grid.mjs <url> <grid-selector> [options]

  --cols <n>          Expected column count at --width (default: read from the page)
  --gap <px>          Expected column gap at --width (default: read from the page)
  --width <px>        Viewport for --cols and --gap (default: 1440)
  --widths <list>     All widths to test (default: 360,390,768,1024,1440)
  --height <px>       Viewport height (default: 900)
  --tolerance <px>    Allowed distance from a column line (default: 1)
  --wait <ms>         Time to settle after loading (default: 800)
  --motion            Keep animations on (default: reduced motion)
  --chrome <path>     Browser executable (or set CHROME_PATH)

At widths other than --width, columns and gap are read from the page.
Exit codes: 0 aligned, 1 problems found, 2 could not run.`;

const quit = (message) => { console.error(message); process.exit(2); };

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      cols: { type: "string" }, gap: { type: "string" },
      width: { type: "string", default: "1440" }, widths: { type: "string", default: "360,390,768,1024,1440" },
      height: { type: "string", default: "900" }, tolerance: { type: "string", default: "1" },
      wait: { type: "string", default: "800" }, motion: { type: "boolean", default: false },
      chrome: { type: "string", default: process.env.CHROME_PATH }, help: { type: "boolean", short: "h" },
    },
  });
} catch (error) { quit(`${error.message}\n\n${HELP}`); }

const { values: o, positionals: [url, selector] } = args;
if (o.help) { console.log(HELP); process.exit(0); }
if (!url || !selector) quit(HELP);
const number = (name, raw) => { const n = Number(raw); if (raw === "" || !Number.isFinite(n) || n < 0) quit(`--${name} must be a number of 0 or more, got "${raw}"`); return n; };
const main = number("width", o.width), height = number("height", o.height), tolerance = number("tolerance", o.tolerance), wait = number("wait", o.wait);
const cols = o.cols === undefined ? null : number("cols", o.cols), gap = o.gap === undefined ? null : number("gap", o.gap);
const widths = [...new Set([...o.widths.split(",").map((w) => number("widths", w.trim())), main])].sort((a, b) => a - b);

/* Playwright may be installed next to this script or in the project the command runs from. */
async function loadPlaywright() {
  for (const from of [import.meta.url, pathToFileURL(join(process.cwd(), "noop.js"))]) {
    for (const name of ["playwright", "playwright-core", "@playwright/test"]) {
      try { const m = await import(pathToFileURL(createRequire(from).resolve(name))); return m.chromium ?? m.default.chromium; } catch { /* try the next one */ }
    }
  }
  quit("Playwright not found. Run `npm install playwright` in the current folder.");
}

/* Runs in the page. */
function measure({ selector, cols, gap, tolerance }) {
  const label = (e) => `<${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""}${typeof e.className === "string" && e.className.trim() ? `.${e.className.trim().split(/\s+/).slice(0, 2).join(".")}` : ""}> "${(e.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 32)}"`;
  const offGrid = [];
  let grids = 0, children = 0;
  for (const grid of document.querySelectorAll(selector)) {
    const box = grid.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const cs = getComputedStyle(grid);
    if (!cs.display.includes("grid")) { offGrid.push(`${label(grid)} is not a grid container`); continue; }
    grids++;
    const realCols = cs.gridTemplateColumns.split(" ").filter((t) => parseFloat(t) > 0).length, realGap = parseFloat(cs.columnGap) || 0;
    if (cols !== null && realCols !== cols) offGrid.push(`${label(grid)} has ${realCols} columns, expected ${cols}`);
    if (gap !== null && Math.abs(realGap - gap) > .5) offGrid.push(`${label(grid)} has a ${realGap}px gap, expected ${gap}px`);
    const n = cols ?? realCols, g = gap ?? realGap, px = (v) => parseFloat(v) || 0;
    const left = box.left + px(cs.borderLeftWidth) + px(cs.paddingLeft), right = box.right - px(cs.borderRightWidth) - px(cs.paddingRight);
    const pitch = (right - left + g) / n;
    const items = (parent) => [...parent.children].flatMap((e) => (getComputedStyle(e).display === "contents" ? items(e) : [e]));
    for (const e of items(grid)) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || ["absolute", "fixed"].includes(getComputedStyle(e).position)) continue;
      children++;
      const a = (r.left - left) / pitch, b = (r.right - left + g) / pitch;
      const da = (a - Math.round(a)) * pitch, db = (b - Math.round(b)) * pitch;
      if (Math.abs(da) > tolerance || Math.abs(db) > tolerance) offGrid.push(`${label(e)} left ${da.toFixed(1)}px, right ${db.toFixed(1)}px from the nearest line`);
    }
  }
  /* A clip on the page wrapper hides overflow from scrollWidth, so look at the elements too. */
  const pageWrapper = (e) => e === document.body || e === document.documentElement || !!e.querySelector("main");
  const clipped = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (!pageWrapper(p) && getComputedStyle(p).overflowX !== "visible") return true; return false; };
  const wide = [...document.body.querySelectorAll("*")].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && (r.right > document.documentElement.clientWidth + 1 || r.left < -1) && getComputedStyle(e).visibility !== "hidden" && !clipped(e);
  });
  const overflow = wide.filter((e) => !wide.includes(e.parentElement)).map((e) => { const r = e.getBoundingClientRect(); return `${label(e)} spans ${Math.round(r.left)} to ${Math.round(r.right)}px`; });
  const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (extra > 1) overflow.unshift(`page scrolls sideways by ${extra}px`);
  return { grids, children, offGrid, overflow };
}

const chromium = await loadPlaywright();
let browser, problems = 0, seen = 0;
try {
  browser = await chromium.launch({ executablePath: o.chrome || undefined });
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: o.motion ? "no-preference" : "reduce" });
    await page.goto(url, { waitUntil: "load", timeout: 30000 });
    await page.waitForTimeout(wait);
    const expected = width === main;
    const r = await page.evaluate(measure, { selector, cols: expected ? cols : null, gap: expected ? gap : null, tolerance });
    await page.close();
    seen += r.grids;
    problems += r.offGrid.length + r.overflow.length;
    console.log(`${r.offGrid.length + r.overflow.length ? "FAIL" : "OK  "} ${width}px  ${r.grids} grids, ${r.children} children, ${r.offGrid.length} off grid, ${r.overflow.length} overflowing`);
    for (const x of r.offGrid) console.log(`       off grid: ${x}`);
    for (const x of r.overflow) console.log(`       overflow: ${x}`);
  }
} catch (error) {
  await browser?.close();
  quit(error.message);
}
await browser.close();
if (!seen) quit(`No visible element matches "${selector}".`);
process.exit(problems ? 1 : 0);
