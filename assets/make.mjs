#!/usr/bin/env node
/* Draws the README's pixel art. Needs ffmpeg and a checkout of https://github.com/patch-gg/pixelfx (MIT).
   Usage: node make.mjs <pixelfx folder> [hero|hierarchy|grid|...]   (no name: all of them) */
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [root, only] = process.argv.slice(2);
if (!root) { console.error("Usage: node make.mjs <pixelfx folder> [name]"); process.exit(2); }
const load = (f) => import(pathToFileURL(resolve(root, f)).href);
const { createFrame, clearFrame, composite, createAct, painterFor, hex, mix, clamp, ease, smooth, Rng, sparkle } = await load("src/core/index.js");
const { FONTS } = await load("src/core/font.js");
const smash = await load("src/fx/melee/hammer-smash.js");
const OUT = dirname(fileURLToPath(import.meta.url));

// One accent. Everything else is ink and paper; the loud colors only exist in the "before".
const INK = hex("#15171c"), PAPER = hex("#f4f4f1"), GREY = hex("#a9abb0"), PALE = hex("#d9dadb"), MID = hex("#62656d"), WHITE = hex("#ffffff");
const ACCENT = hex("#2b45b8"), LIT = hex("#5b7bff"), NIGHT = hex("#0e1016"), WALL = hex("#141722");
const SLOP = ["#ff4fa3", "#ffb02e", "#22d3ee", "#a3e635", "#fb7185", "#c084fc", "#fde047"].map(hex);
const HAZE = ["#4c1d95", "#6d28d9", "#8b2fd6", "#b13fce", "#d653b4"].map(hex);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

/** A solid shape in its own pixels: w x h and at(u, v), which returns a truthy cell or a color. */
const box = (w, h) => ({ w, h, at: () => 1 });
const glyph = (ch, s) => { const g = FONTS.big.glyphs[ch]; return { w: g.w * s, h: 7 * s, at: (u, v) => g.rows[Math.floor(v / s)]?.[Math.floor(u / s)] }; };
/** Stamps a shape, centered, scaled and turned, without smoothing. */
function stamp(f, s, cx, cy, a, k, color, clip) {
  const c = Math.cos(a), n = Math.sin(a), r = Math.ceil(Math.hypot(s.w, s.h) * k / 2) + 1;
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (x < 0 || y < 0 || x >= f.w || y >= f.h || (clip && !clip(x, y))) continue;
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * n) / k + s.w / 2, v = (dy * c - dx * n) / k + s.h / 2;
    if (u < 0 || v < 0 || u >= s.w || v >= s.h) continue;
    const hit = s.at(u, v);
    if (hit) f.color[y * f.w + x] = typeof hit === "number" && hit !== 1 ? hit : color;
  }
}
const fill = (f, x, y, w, h, c) => { for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) if (i >= 0 && j >= 0 && i < f.w && j < f.h) f.color[j * f.w + i] = c; };
const put = (f, s, x, y, c) => stamp(f, s, x + s.w / 2, y + s.h / 2, 0, 1, c);

/** Runs draw(frame, t) over the loop and writes a gif, scaled up with hard pixels. */
function gif(name, { w, h, T, fps, zoom, colors = 64 }, draw) {
  const n = Math.round(T * fps), f = createFrame(w, h), frames = [], still = process.env.STILLS;
  for (let i = 0; i < n; i++) {
    clearFrame(f);
    const bg = draw(f, i / fps, 1 / fps) ?? NIGHT, px = Buffer.alloc(w * h * 4);
    composite(f, px, bg);
    frames.push(px);
  }
  const vf = `scale=${w * zoom}:${h * zoom}:flags=neighbor,split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
  const input = ["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-r", String(fps), "-i", "-"];
  const run = (args) => { const r = spawnSync("ffmpeg", args, { input: Buffer.concat(frames) }); if (r.status) throw new Error(String(r.stderr)); };
  run([...input, "-filter_complex", vf, "-loop", "0", join(OUT, name + ".gif")]);
  if (still) run([...input, "-vf", `select=not(mod(n\\,${Math.ceil(n / 20)})),scale=iw*2:-1:flags=neighbor,tile=4x5:padding=4`, "-frames:v", "1", join(still, name + ".png")]);
  console.log(name);
}

// ---------------------------------------------------------------- the banner
function hero() {
  const W = 420, H = 184, FLOOR = 164, HX = 50, T = 6.5, fps = 20, HIT = 3.5;
  const COL = 18, GAP = 5, X0 = 124, col = (n) => X0 + (n - 1) * (COL + GAP), span = (n) => n * COL + (n - 1) * GAP;
  const V = { x: 114, y: 8, w: 291, h: 156 };
  const R = new Rng(7), pieces = [];
  const add = (s, x, y, color, o = {}) => pieces.push({ s, x: x + s.w / 2, y: y + s.h / 2, color, order: (x - X0) / 271, slop: SLOP[pieces.length % SLOP.length],
    mx: R.range(-15, 15), my: R.range(-9, 11), ma: R.range(0.12, 0.55) * R.sign(), mk: R.range(0.72, 1.3), ...o });
  // the page: mark and links, a headline on all twelve columns, copy beside a picture, three equal cards
  add(box(7, 7), col(1), 26, INK);
  for (const c of [9, 10]) add(box(COL, 3), col(c), 28, GREY);
  add(box(span(2), 9), col(11), 25, INK);
  let gx = X0;
  for (const ch of "UI-CRAFT") { const g = glyph(ch, 6); add(g, gx, 43, INK, { ma: R.range(0.15, 0.5) * R.sign(), my: R.range(-8, 14) }); gx += g.w + 7; }
  add(box(span(5), 3), col(1), 93, MID); add(box(span(4), 3), col(1), 99, MID);
  const button = pieces.length; add(box(span(3), 13), col(1), 108, ACCENT, { late: 0.52 });
  add({ w: span(6), h: 28, at: (u, v) => ((Math.floor(u / 4.79) + Math.floor(v / 4)) % 4 < 2 ? INK : PALE) }, col(7), 93, INK, { ma: 0.16, mk: 0.9 });
  for (const c of [1, 5, 9]) add(box(span(4), 25), col(c), 130, PALE);
  const act = createAct(smash, { x: HX, y: FLOOR, palette: ["#0c1238", "#16226a", "#2b45b8", "#4766ea", "#7f9bff", "#b9c8ff", "#e8edff", "#ffffff"], stone: "#3a4260" });
  act.targets.length = 0;
  const inside = (x, y) => x >= V.x + 1 && x < V.x + V.w - 1 && y >= V.y + 10 && y < V.y + V.h - 1;
  const bg = new Uint32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = y < FLOOR ? (x % 23 === 9 && y % 23 === 3 ? hex("#232839") : NIGHT) : WALL;
    if (y === FLOOR) c = hex("#39415c");
    else if (y > FLOOR && ((y - FLOOR) % 8 === 0 || (x + ((y - FLOOR) >> 3) * 11) % 23 === 0)) c = NIGHT;
    bg[y * W + x] = c;
  }
  const START = HIT - 0.87, SNAP = HIT + 0.42;
  gif("hero", { w: W, h: H, T, fps, zoom: 3, colors: 96 }, (f, t, dt) => {
    if (t >= START) act.update(dt);
    const rot = clamp((t - 1.6) / 0.9), clean = clamp((t - HIT - 0.12) / 0.55);
    // window
    fill(f, V.x, V.y, V.w, V.h, hex("#3a4058")); fill(f, V.x + 1, V.y + 1, V.w - 2, 8, hex("#20242f"));
    for (const i of [0, 1, 2]) fill(f, V.x + 5 + i * 6, V.y + 3, 3, 3, hex("#4b5268"));
    const messy = (x, y) => {
      if (t < HIT) return rot * 1.25 > (V.x + V.w - x) / V.w + bayer(x, y) * 0.22;
      return Math.hypot(x - 83, y - FLOOR) + bayer(x, y) * 26 > ease.outCubic(clean) * 400;
    };
    for (let y = V.y + 10; y < V.y + V.h - 1; y++) for (let x = V.x + 1; x < V.x + V.w - 1; x++) {
      const g = ((x - V.x) / V.w + (y - V.y) / V.h) * 2.2 + bayer(x, y) * 0.8;
      f.color[y * W + x] = messy(x, y) ? HAZE[Math.min(4, Math.floor(g))] : PAPER;
    }
    // twelve columns light up, left to right, then get out of the way
    for (let c = 1; c <= 12; c++) {
      const k = smooth(0, 0.12, t - SNAP + 0.1 - c * 0.035) * (1 - smooth(0.85, 1.35, t - SNAP - c * 0.02));
      if (k > 0) for (let y = V.y + 10; y < V.y + V.h - 1; y++) for (let x = col(c); x < col(c) + COL; x++) f.color[y * W + x] = mix(f.color[y * W + x], LIT, 0.34 * k);
    }
    for (const [i, p] of pieces.entries()) {
      const fall = clamp((t - 1.7 - (1 - p.order) * 0.45) / 0.55), s0 = SNAP + (p.late ?? p.order * 0.42), back = clamp((t - s0) / 0.3);
      let m = t < HIT ? ease.outCubic(fall) : 1 - ease.outCubic(back);
      const over = t >= s0 ? Math.sin(back * Math.PI) * -0.12 : 0, hop = t > HIT + 0.2 && t < s0 ? -7 * ease.outCubic(clamp((t - HIT - 0.2) / 0.18)) : t >= s0 ? -7 * (1 - ease.outCubic(back)) : 0;
      m += over;
      const x = p.x + p.mx * m, y = p.y + p.my * m + hop, dirty = t < HIT ? fall > 0.05 : back < 0.45;
      const bright = i === button && back >= 1 && t < s0 + 0.4;
      const s = dirty && p.s.at(1, 1) !== 1 && p.s.w === span(6) ? box(p.s.w, p.s.h) : p.s;
      stamp(f, s, Math.round(x * 2) / 2, Math.round(y * 2) / 2, p.ma * m, 1 + (p.mk - 1) * m, dirty ? p.slop : bright ? LIT : p.color, inside);
      if (i === button && back >= 1 || i === button && fall === 0) fill(f, p.x - 13, p.y - 1, 26, 2, WHITE);
    }
    act.draw(f);
    const p = painterFor(f), bt = t - SNAP - 0.525 - 0.3; p.place?.(0, 0, false);
    if (bt > 0 && bt < 0.55) sparkle(p, col(1) + span(3) - 1, 108, 11 * Math.sin((bt / 0.55) * Math.PI), LIT, LIT, 0.5);
    // the slam shakes everything
    const [sx, sy] = act.shake;
    if (sx || sy) { for (const k of ["color", "light"]) { const src = f[k].slice(); f[k].fill(0); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x - sx, v = y - sy; if (u >= 0 && v >= 0 && u < W && v < H) f[k][y * W + x] = src[v * W + u]; } } }
    return bg;
  });
}

// ---------------------------------------------------------------- one loop per technique
const w = 112, h = 70, tile = (name, T, draw) => () => gif(name, { w, h, T, fps: 20, zoom: 4, colors: 32 }, (f, t) => { draw(f, (t + 1.4) % T); return PAPER; });   // starts on the finished state, so a still frame makes sense
/** 0 to 1 and back: goes at `a`, returns at `b`. */
const swing = (t, a, b, d = 0.4) => ease.outCubic(clamp((t - a) / d)) * (1 - ease.outCubic(clamp((t - b) / d)));
const l = (a, b, k) => a + (b - a) * k;
const POINTER = ["#......", "##.....", "#o#....", "#oo#...", "#ooo#..", "#oooo#.", "#ooooo#", "#oo####", "#o#....", "##....."];

const tiles = {
  hierarchy: tile("hierarchy", 3, (f, t) => {
    const k = swing(t, 0.5, 2.5);
    fill(f, 12, l(14, 11, k), l(70, 88, k), l(9, 20, k), k > 0.3 ? INK : GREY);
    fill(f, 12, l(30, 38, k), l(70, 58, k), l(9, 5, k), k > 0.3 ? MID : GREY);
    fill(f, 12, l(46, 50, k), l(70, 34, k), l(9, 3, k), k > 0.3 ? PALE : GREY);
  }),
  grid: tile("grid", 3, (f, t) => {
    const C = 5, G = 3, X = 9, sp = (n) => n * C + (n - 1) * G, cx = (n) => X + (n - 1) * (C + G), k = swing(t, 0.6, 2.5, 0.3);
    for (let i = 1; i <= 12; i++) { const a = swing(t, 0.3 + i * 0.03, 2.3, 0.2); if (a > 0) fill(f, cx(i), 0, C, h, mix(PAPER, LIT, 0.32 * a)); }
    for (const [c, n, y, hh, dx, dy, a] of [[1, 7, 12, 14, 6, -3, 0.1], [8, 5, 12, 14, -5, 5, -0.16], [1, 4, 32, 26, -4, 4, -0.12], [5, 4, 32, 26, 4, -2, 0.2], [9, 4, 32, 26, 1, 5, -0.09]])
      stamp(f, box(sp(n), hh), cx(c) + sp(n) / 2 + dx * (1 - k), y + hh / 2 + dy * (1 - k), a * (1 - k), 1, n === 7 ? INK : GREY);
  }),
  type: tile("type", 3, (f, t) => {
    let x = 9;
    for (let s = 1; s <= 5; s++) {
      const a = swing(t, 0.15 + s * 0.14, 2.6, 0.22);
      if (a > 0) stamp(f, glyph("A", s), x + s * 2.5, 58 - (s * 7 * a) / 2, 0, Math.max(0.2, a), s === 5 ? INK : MID);
      x += s * 5 + 5;
    }
    fill(f, 9, 60, 94, 1, PALE);
  }),
  accent: tile("accent", 3, (f, t) => {
    for (let i = 0; i < 6; i++) {
      const x = 10 + (i % 3) * 32, y = 12 + Math.floor(i / 3) * 25, k = swing(t, 0.6 + i * 0.09, 2.6, 0.05) > 0.5, one = i === 4;
      fill(f, x, y, 28, 20, k ? (one ? ACCENT : PALE) : SLOP[i]);
      if (one && k) fill(f, x + 8, y + 9, 12, 2, WHITE);
    }
  }),
  webgl: tile("webgl", 3, (f, t) => {
    const ph = (t / 3) * Math.PI * 2;
    // whole cells on the column pitch, like the shader in references/webgl-hero.md
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) {
      const v = Math.sin(x * 0.55 + ph) + Math.sin(y * 0.8 - ph) + Math.sin((x + y) * 0.42 + ph * 2);
      const mask = clamp((x - 6) / 3), over = (x + y * 3 + 40) % 4 < 2;
      if (mask > 0 && mask * 3 - 1.2 + v > 0.2) fill(f, x * 7, y * 7, over ? 7 : 5, over ? 5 : 7, over ? (v > 0.9 ? LIT : ACCENT) : v > 0.4 ? INK : MID);
    }
    fill(f, 8, 20, 34, 6, INK); fill(f, 8, 29, 26, 6, INK); fill(f, 8, 41, 20, 2, MID); fill(f, 8, 48, 16, 7, ACCENT);
  }),
  reveal: tile("reveal", 3, (f, t) => {
    for (let i = 0; i < 4; i++) {
      const k = swing(t, 0.3 + i * 0.16, 2.6, 0.5), x = 10 + i * 24, y = 14 + (1 - k) * 16;
      if (k > 0.02) { fill(f, x, y, 20, 26, mix(PAPER, i ? PALE : INK, k)); fill(f, x, y + 30, 16, 3, mix(PAPER, MID, k)); fill(f, x, y + 36, 11, 2, mix(PAPER, GREY, k)); }
    }
  }),
  scroll: tile("scroll", 4, (f, t) => {
    const k = smooth(0.4, 1.8, t) * (1 - smooth(2.6, 3.8, t));
    fill(f, 104, 8, 3, 54, PALE); fill(f, 104, 8 + k * 38, 3, 16, MID);
    // four parts take their place as the page moves
    const parts = [[20, 13, -16, -14], [54, 13, 20, -12], [20, 36, -18, 16], [54, 36, 18, 18]];
    parts.forEach(([x, y, dx, dy], i) => { const a = 1 - ease.outCubic(clamp(k * 2.2 - i * 0.4)); stamp(f, box(32, 21), x + 16 + dx * a, y + 10.5 + dy * a, a * (i % 2 ? 0.7 : -0.7), 1, i === 3 ? ACCENT : i ? PALE : INK, (x) => x < 100); });
  }),
  micro: tile("micro", 3, (f, t) => {
    const go = smooth(0.2, 0.8, t) * (1 - smooth(2.3, 2.9, t)), down = t > 1 && t < 1.2, done = t >= 1.2 && t < 2.4, s = down ? 0.92 : 1, hover = go > 0.85;
    stamp(f, box(64, 22), 56, 35, 0, s, done || hover ? ACCENT : INK);
    if (done) { const u = clamp((t - 1.2) / 0.2) * 14; for (let i = 0; i < u; i++) { const x = 49 + i, y = i < 5 ? 34 + i : 43 - i; fill(f, x, y, 2, 2, WHITE); } } else fill(f, 42, 34, 28, 3, WHITE);
    const p = painterFor(f); p.place(0, 0, false);
    p.sprite(POINTER, { "#": INK, o: WHITE }, Math.round(l(96, 74, go)), Math.round(l(56, 38, go)) + (down ? 1 : 0), {});
    if (t > 1.2 && t < 1.7) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, r = 1 + ease.outCubic((t - 1.2) * 2) * 0.35; fill(f, 56 + Math.cos(a) * 36 * r, 35 + Math.sin(a) * 16 * r, 2, 2, ACCENT); }
  }),
};
const all = { hero, ...tiles };
if (only && !all[only]) { console.error("Unknown name. One of: " + Object.keys(all).join(", ")); process.exit(2); }
for (const [name, make] of Object.entries(all)) if (!only || only === name) make();
