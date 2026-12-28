# WebGL hero on the grid

One canvas, one triangle, no library. The function measures the page's grid and text and passes both to the shader, so the artwork lines up with the columns and stays quiet behind the headline.

## Markup and CSS

```html
<section class="hero">
  <canvas class="hero-canvas" aria-hidden="true"></canvas>
  <div class="container">
    <div class="grid-12" data-hero-grid>
      <div class="col" style="--span: 7" data-hero-text>
        <h1>Headline</h1><p>Supporting line</p><a class="button" href="#start">Primary action</a>
      </div>
    </div>
  </div>
</section>
```

```css
/* The background is the fallback: shown without WebGL, after context loss, and before the first frame. */
.hero { position: relative; overflow: hidden; background: linear-gradient(100deg, #f3f5f6 55%, #c9d0ea); }
.hero > .container { position: relative; }
.hero-canvas { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }
.hero-canvas[data-ready] { opacity: 1; }
```

## The function

```js
const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }";
const UNIFORMS = ["uResolution", "uDpr", "uOrigin", "uPitch", "uText", "uLight", "uTime", "uScroll"];

/** Draws `fragment` behind a hero, aligned to its grid. Returns a cleanup function. */
export function mountGridShader(canvas, { fragment, grid, text, intro = 3, maxDpr = 1.5 }) {
  const zone = canvas.parentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return () => {};

  let u = null, frame = 0, visible = true, width = 1, height = 1, last = 0;
  const start = performance.now();
  const light = { x: 0, y: 0, toX: 0, toY: 0 }, scroll = { now: 0, to: 0 };

  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error("Hero shader:", gl.getShaderInfoLog(shader));
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));
    return true;
  }

  function draw(now = performance.now()) {
    frame = 0;
    if (!u) return;
    const still = reduced.matches, time = still ? 1e3 : (now - start) / 1000;
    const ease = still ? 1 : 1 - Math.exp(-Math.min(now - last, 50) / 160);
    last = now;
    light.x += (light.toX - light.x) * ease; light.y += (light.toY - light.y) * ease;
    scroll.now += ((still ? 0 : scroll.to) - scroll.now) * ease;
    gl.uniform2f(u.uLight, light.x, light.y); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uScroll, scroll.now);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = "";
    /* Continue only while something still moves. */
    const moving = Math.abs(light.toX - light.x) + Math.abs(light.toY - light.y) > .5 || Math.abs(scroll.to - scroll.now) > .002;
    if (!still && (time < intro || moving)) request();
  }
  const request = () => { if (!frame && visible && u) frame = requestAnimationFrame(draw); };
  const rest = () => { light.toX = width * .78; light.toY = height * .3; };

  function measure() {
    if (!u) return;
    width = zone.clientWidth; height = zone.clientHeight;
    const dpr = Math.min(devicePixelRatio, maxDpr);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const z = zone.getBoundingClientRect(), g = grid.getBoundingClientRect(), t = text.getBoundingClientRect(), css = getComputedStyle(grid);
    const gap = parseFloat(css.columnGap) || 0, columns = css.gridTemplateColumns.split(" ").length;
    gl.uniform2f(u.uResolution, canvas.width, canvas.height); gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uPitch, (g.width + gap) / columns);           /* one cell = one column + gutter */
    gl.uniform2f(u.uOrigin, g.left - z.left - gap / 2, 0);       /* cell edges fall mid-gutter */
    gl.uniform2f(u.uText, t.right - z.left, t.bottom - z.top);   /* the quiet area */
    const first = !light.x; rest();
    if (first) { light.x = light.toX; light.y = light.toY; }
    cancelAnimationFrame(frame);
    draw(); /* same callback as the resize, or the cleared canvas flashes */
  }

  const move = (e) => { if (e.pointerType === "touch" || reduced.matches) return; const z = zone.getBoundingClientRect(); light.toX = e.clientX - z.left; light.toY = e.clientY - z.top; request(); };
  const leave = () => { rest(); request(); };
  const onScroll = () => { if (reduced.matches) return; scroll.to = Math.min(Math.max(-zone.getBoundingClientRect().top / height, 0), 1); request(); };
  const lost = (e) => { e.preventDefault(); u = null; cancelAnimationFrame(frame); frame = 0; delete canvas.dataset.ready; };
  const restored = () => { if (setup()) measure(); };

  if (!setup()) return () => {};
  const resize = new ResizeObserver(measure); resize.observe(zone); resize.observe(text);
  const screen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); else { cancelAnimationFrame(frame); frame = 0; } }); screen.observe(zone);
  const off = new AbortController(), { signal } = off;
  zone.addEventListener("pointermove", move, { signal }); zone.addEventListener("pointerleave", leave, { signal });
  addEventListener("scroll", onScroll, { passive: true, signal }); reduced.addEventListener("change", request, { signal });
  canvas.addEventListener("webglcontextlost", lost, { signal }); canvas.addEventListener("webglcontextrestored", restored, { signal });
  return () => { off.abort(); resize.disconnect(); screen.disconnect(); cancelAnimationFrame(frame); u = null; };
}
```

## Uniforms

All lengths are CSS pixels from the hero's top left, except `uResolution`.

| Uniform | Meaning |
|---|---|
| `uResolution`, `uDpr` | Canvas size in device pixels, and the capped ratio |
| `uPitch`, `uOrigin` | Cell size and origin that match the columns |
| `uText` | Right and bottom edges of the text box |
| `uLight` | Eased pointer position, with a resting place |
| `uTime` | Seconds; 1000 for reduced motion, meaning "finished" |
| `uScroll` | 0 to 1 as the hero leaves the screen |

## Starter fragment

Louvres, one per column. **Replace the pattern with something from the subject**; keep the `f` and `cell` lines at the top and the `paper`, `show` and `gl_FragColor` lines at the end.

```glsl
precision highp float;
uniform vec2 uResolution, uOrigin, uText, uLight;
uniform float uDpr, uPitch, uTime, uScroll;

void main() {
  vec2 f = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uDpr;
  vec2 cell = (f - uOrigin) / uPitch, id = floor(cell), q = fract(cell);
  float open = smoothstep(0., 1., uTime * .9 - id.x * .08);

  float edge = smoothstep(0., .02, q.x) * smoothstep(1., .98, q.x);
  float near = exp(-dot(f - uLight, f - uLight) / 180000.);
  float shade = mix(1., .35 + .65 * q.x, open * (1. - uScroll * .6)) * mix(.8, 1., edge) + near * .12;

  vec3 paper = vec3(.953, .961, .965), color = mix(vec3(.17, .25, .62), paper, shade);
  float show = max(smoothstep(uText.x, uText.x + uPitch, f.x), smoothstep(uText.y, uText.y + uPitch, f.y));
  gl_FragColor = vec4(mix(mix(paper, color, .08), color, show), 1.);
}
```

The intro must finish within `intro` seconds, for the last column too, because the loop stops then. Everything must end at a state that looks complete at `uTime = 1000`.

A soft fade can look like a floating box. Where the subject allows it, let the pattern itself stop at the text: in `examples/demo.html` each row of yarn starts just past the text box, at its own length.

On a dark hero, mix toward the dark background instead of `paper`. The rule is the same: behind text, keep a small part of the pattern's contrast, 8-15%.

## React

```tsx
"use client";
import { useEffect, useRef } from "react";
import { mountGridShader } from "./grid-shader";

export function HeroCanvas({ fragment }: { fragment: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, hero = canvas?.parentElement;
    const grid = hero?.querySelector("[data-hero-grid]"), text = hero?.querySelector("[data-hero-text]");
    if (!canvas || !grid || !text) return;
    return mountGridShader(canvas, { fragment, grid, text });
  }, [fragment]);
  return <canvas ref={ref} aria-hidden="true" className="hero-canvas" />;
}
```

The cleanup does not call `loseContext()`: in development React mounts twice on the same canvas, and a lost context would stay lost.

## Measure contrast on the real pixels

Hide the text, take a screenshot of its box and compare the text color with the worst pixel.

```js
await page.addStyleTag({ content: "[data-hero-text] * { color: transparent !important; background: none !important; border-color: transparent !important }" });
const { x, y, width, height } = await page.locator("[data-hero-text]").boundingBox();
const png = await page.screenshot({ clip: { x, y, width, height } });
const worst = await page.evaluate(async ({ src, ink }) => {
  const image = new Image(); image.src = src; await image.decode();
  const c = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
  c.drawImage(image, 0, 0);
  const lum = (r, g, b) => [r, g, b].reduce((sum, v, i) => { v /= 255; return sum + (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i]; }, 0);
  const d = c.getImageData(0, 0, image.width, image.height).data, text = lum(...ink);
  let min = 21;
  for (let i = 0; i < d.length; i += 4) { const l = lum(d[i], d[i + 1], d[i + 2]); min = Math.min(min, (Math.max(l, text) + .05) / (Math.min(l, text) + .05)); }
  return min;
}, { src: `data:image/png;base64,${png.toString("base64")}`, ink: [20, 23, 28] });
```

Run it with the pointer over the text, for every text color used there. Test the lost context too: `gl.getExtension("WEBGL_lose_context").loseContext()`.
