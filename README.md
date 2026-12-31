<p align="center">
  <img src="assets/hero.gif" width="100%" alt="Pixel art: a cluttered purple page falls apart, a small figure slams a hammer on the floor, and every block snaps onto a 12-column grid. The headline reads UI-CRAFT.">
</p>

<h3 align="center">Claude can build your page. This makes it look designed.</h3>

<p align="center">
  A <a href="https://claude.com/claude-code">Claude Code</a> skill: eight design techniques, exact numbers,<br>
  copy-ready code, and a test that measures whether the layout is really on the grid.
</p>

<p align="center">
  <a href="#install">Install</a> &nbsp;&nbsp;
  <a href="#the-eight-techniques">Techniques</a> &nbsp;&nbsp;
  <a href="#it-measures-the-result">Grid test</a> &nbsp;&nbsp;
  <a href="#made-with-it">Demo</a> &nbsp;&nbsp;
  <a href="#questions">Questions</a>
</p>

## Install

```bash
git clone https://github.com/ajabrii/ui-craft.git ~/.claude/skills/ui-craft
```

Start a new Claude Code session, then ask for what you want:

```
/ui-craft build a landing page for a bakery that delivers before 7 am
```

```
/ui-craft polish the pricing page
```

You can also skip the command. Claude picks the skill up by itself when you work on a landing page, a hero or app UI.

## The eight techniques

They only work as a set, so the skill applies them in this order. Layout comes first and motion last, because animating a weak layout only makes the weakness move.

<table>
  <tr>
    <td width="25%" valign="top"><img src="assets/hierarchy.gif" width="100%" alt="Three equal bars become a large, a medium and a small one"><br><b>1. Visual hierarchy</b><br>One message and one action per screen. Everything else gets quieter.</td>
    <td width="25%" valign="top"><img src="assets/grid.gif" width="100%" alt="Crooked blocks snap onto twelve columns"><br><b>2. 12-column grid</b><br>Every left edge repeats down the page. 24 px gutter, 1240 px container.</td>
    <td width="25%" valign="top"><img src="assets/type.gif" width="100%" alt="The letter A grows in five steps"><br><b>3. Type scale</b><br>One ratio, 1.25, from 16 px. No sizes in between.</td>
    <td width="25%" valign="top"><img src="assets/accent.gif" width="100%" alt="Six loud colors turn gray, except one blue button"><br><b>4. One accent color</b><br>It marks the primary action. Red is only for errors.</td>
  </tr>
  <tr>
    <td width="25%" valign="top"><img src="assets/webgl.gif" width="100%" alt="A woven pattern moves beside a headline without touching it"><br><b>5. WebGL hero</b><br>Drawn from the subject, locked to the columns, masked behind the text.</td>
    <td width="25%" valign="top"><img src="assets/reveal.gif" width="100%" alt="Four cards rise into place one after another"><br><b>6. Staggered reveal</b><br>22 px up, 70 ms apart. It plays once and never again.</td>
    <td width="25%" valign="top"><img src="assets/scroll.gif" width="100%" alt="Four scattered parts assemble as the page scrolls"><br><b>7. Scroll-linked motion</b><br>Only when it explains something: a process, a part taking its place.</td>
    <td width="25%" valign="top"><img src="assets/micro.gif" width="100%" alt="A pointer presses a button, which confirms with a check mark"><br><b>8. Micro interactions</b><br>Hover in 150 to 200 ms, press to 97%. Motion confirms what you did.</td>
  </tr>
</table>

Not every page gets all eight. A dashboard gets no shader and no scroll effects:

| You are building | Claude uses |
|---|---|
| Landing page, marketing site | All eight |
| Content or docs page | 1 to 4, and 8 |
| App UI, dashboard, forms | 1 to 4, and 8 under 200 ms |

## It measures the result

"Looks aligned" is not a check. The skill comes with a script that opens your page in a real browser, measures every grid child against the column lines at five widths, and fails if anything is off or overflows.

```console
$ node ~/.claude/skills/ui-craft/scripts/check-grid.mjs http://localhost:3000 ".grid-12" --cols 12 --gap 24

OK   360px  4 grids, 11 children, 0 off grid, 0 overflowing
OK   390px  4 grids, 11 children, 0 off grid, 0 overflowing
OK   768px  4 grids, 11 children, 0 off grid, 0 overflowing
OK   1024px  4 grids, 11 children, 0 off grid, 0 overflowing
OK   1440px  4 grids, 11 children, 0 off grid, 0 overflowing
```

That is the output for the demo page below. The script exits with 1 when it finds a problem, so it also works in CI.

It needs Node 18.3 or later and `playwright` installed in the folder you run it from. Add `--chrome /path/to/chrome` to use a browser you already have, or `--help` for all options.

## Made with it

<a href="examples/demo.html"><img src="assets/demo.png" width="100%" alt="Landing page for a made-up blanket weaver. The headline sits on the left; on the right, a blue and white weave drawn by a shader."></a>

A landing page for a made-up blanket weaver, in one HTML file with no libraries. The weave is a shader, and its threads line up with the page's columns. To see it move, open [`examples/demo.html`](examples/demo.html) in a browser.

## What's inside

```
ui-craft/
├── SKILL.md                    working order, rules, common mistakes, final checklist
├── references/
│   ├── layout.md               grid, type scale and accent tokens
│   ├── webgl-hero.md           shader hero without a 3D library
│   └── motion.md               reveal, scroll-linked motion, micro interactions
├── scripts/check-grid.mjs      alignment and overflow test
└── examples/demo.html          all eight on one page
```

The code comes in Tailwind v4, plain CSS, vanilla JavaScript and React with Motion. Claude reads each reference only when it reaches that step.

## Questions

<details>
<summary><b>Will it override my brand or design system?</b></summary>
<br>

No. Your brief always wins. If you give it a color, a font or a grid, it uses yours and only fills in what you left open. In an existing codebase it reads your tokens and components first and extends them.
</details>

<details>
<summary><b>What about accessibility?</b></summary>
<br>

It is part of the rules: 4.5:1 text contrast measured against the hero's worst pixel, visible keyboard focus, complete still content under reduced motion, and a page that still works without JavaScript or WebGL.
</details>

<details>
<summary><b>Will the shader drain batteries?</b></summary>
<br>

The skill tells Claude to draw a frame only when something changes, stop when idle or off-screen, and cap the pixel ratio at 1.5.
</details>

<details>
<summary><b>When should I not use it?</b></summary>
<br>

For backend work, copy-only edits and charts.
</details>

## Contributing

Found a page it gets wrong? Open an issue with your prompt and a screenshot. That helps more than anything else.

The pixel art is code too. To change it, edit [`assets/make.mjs`](assets/make.mjs) and run it with ffmpeg and a [pixelfx](https://github.com/patch-gg/pixelfx) checkout:

```bash
node assets/make.mjs ../pixelfx hero
```

## License

[MIT](LICENSE). The character, hammer and impact in the banner come from [pixelfx](https://github.com/patch-gg/pixelfx), MIT, © 2026 Patch and Hugo Duprez.
