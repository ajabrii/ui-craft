---
name: ui-craft
description: Builds and polishes web interfaces with eight combined techniques - visual hierarchy, a 12-column grid, a type scale, one accent color, a WebGL hero, staggered reveal, scroll-linked motion and micro interactions - with concrete numbers, copy-ready code and a grid-alignment test. Use when building, redesigning or polishing a landing page, hero section, marketing site, product page or app UI, or when the user says a page looks flat, generic, misaligned or lifeless, or asks for a shader hero, scroll animation, reveal animation or hover states. Not for backend work, copy-only edits or charts.
---

# UI craft

Eight techniques that only work as a set. Layout comes first and motion last: animation on a weak layout makes the weakness move.

**The user's brief always wins.** Everything below is a default. If the user, their brand or the existing design system gives a color, font, grid, tone or motion level, use theirs and apply only the parts that remain open.

## Pick the scope first

| Surface | Use | Leave out |
|---|---|---|
| Landing page, marketing site | All eight | - |
| Content or docs page | Hierarchy, grid, type, accent, micro interactions | WebGL, sticky scroll |
| App UI, dashboard, forms | Hierarchy, grid, type, accent, micro interactions under 200 ms | WebGL, scroll motion, reveal on every visit |

In an existing codebase, read its tokens, components and motion library before adding any. Extend them; do not install a second system beside them.

## Working order

1. Hierarchy, in gray, with real copy
2. Grid
3. Type scale
4. One accent
5. Hero
6. Reveal
7. Scroll motion
8. Micro interactions
9. Verify in a real browser

Steps 1-4: [references/layout.md](references/layout.md). Step 5: [references/webgl-hero.md](references/webgl-hero.md). Steps 6-8: [references/motion.md](references/motion.md). Read each one when you reach it. A complete page is in [examples/demo.html](examples/demo.html).

### 1. Visual hierarchy

- Write down the one thing each screen must say, and the one thing it must make people do. Those two get the most size and contrast. Everything else gets quieter.
- Three levels per section: heading, supporting line, detail. Neighbors differ by at least two steps of the type scale, or by size and color together.
- Use size, weight, space and position before color. The page must still read in grayscale.
- Space inside a group is less than half the space between groups. Section padding: 80 px on phones, 128 px on desktop.
- One primary button per view. Secondary actions are outlined or plain links.

### 2. 12-column grid

- 12 columns with a 24 px gutter from 1024 px; 4 columns with a 16 px gutter below. Container 1240 px including side padding of 32 px (20 px on phones).
- Every section uses the same grid, so left edges repeat down the page. Useful splits: 7+5, 4+7 with one empty column, 3+3+3+3, 4+4+4.
- Text and media start and end on column lines. Center only what is truly alone.
- Limit line length on the paragraph (`max-width: 60ch`), not by moving the block off the grid.
- `minmax(0, 1fr)`, never plain `1fr`, or long content widens a column.

### 3. Type scale

- One ratio, 1.25, from 16 px: 13, 14, 16, 20, 25, 31, 39, 49, 61, 76. No sizes in between.
- Line height falls as size grows: 1.5 at 16 px, 1.2 at 31 px, 1.0 at 76 px. Letter spacing: 0 for body, about -0.02em from 39 px up.
- Use four or five sizes on a page. Headline: 61-76 px on desktop, 39-49 px on phones.
- One or two families. `tabular-nums` for figures that align or change.

### 4. One accent color

- Neutrals carry the page. The accent marks the one primary action, and very little else.
- **Red is only for errors.** If the brand color is red, make errors distinct with an icon and text.
- Never use color as the only signal: pair it with text, shape or an icon.
- Contrast: 4.5:1 for text, 3:1 for large text and control borders. Check the accent both as text and as a button background.
- Hero artwork may share the accent hue. It must not introduce a second one.

### 5. WebGL hero

- **Exactly one spectacular moment per page.** If the hero is it, everything below is calm.
- Draw something that belongs to the subject: its material, its process, its data. Generic blobs, particles and gradient noise say nothing.
- **Tie the shader's cell to the grid's column pitch**, `(gridWidth + gutter) / columns`, with its origin at `gridLeft - gutter / 2`. The artwork is then on the same grid as the text.
- **Mask the shader behind text** using the measured text box, then check contrast against the worst pixel, not the average.
- Raw WebGL and one full-screen triangle are enough. No 3D library for a flat pattern.
- **Render only when something changes**: intro, pointer, scroll, resize. Then stop the loop. Pause off-screen.
- Cap device pixel ratio at 1.5. Fragment cost grows with its square.
- Handle context loss and restore, compile failure and missing WebGL: hide the canvas and show a CSS background underneath.
- `prefers-reduced-motion`: draw one finished, static frame.
- The canvas is decoration: `aria-hidden="true"`, and no content exists only inside it.

### 6. Staggered reveal

- 22 px upward plus fade, 550 ms, `cubic-bezier(.2,.8,.2,1)`, 70 ms between siblings. Keep a group's total delay under 500 ms.
- **Reveal once.** Never replay when scrolling back.
- Headline by word: 55 ms apart, 800 ms, sliding from behind a clip. **Give screen readers the whole sentence** and hide the split words from them.
- Content must be visible if JavaScript fails: hide it only under a class that the script adds.
- Trigger as soon as an element's edge enters. A "20% visible" threshold can never fire on a group taller than five screens and fires late on phones.

### 7. Scroll-linked motion

- Motion must explain something: a process moving forward, a part taking its place. Otherwise leave it out.
- One sticky section per page at most, 3-5 steps, 70-90 vh of scroll per step.
- **Use a plain stacked version** when the screen is under 1024 px wide or 700 px high, and for reduced motion. A sticky panel taller than the screen hides its own content.
- Animate `transform`, `opacity` and `clip-path` only. Never take over the scroll speed.
- `overflow: hidden` on any ancestor breaks `position: sticky`. Use `overflow-x: clip`.

### 8. Micro interactions

- Every control has hover, active, focus-visible and disabled states. Add loading and error where they apply.
- Hover 150-200 ms, press `scale(.97)`, panel open 200-300 ms. Leaving is faster than entering.
- Motion confirms what the person did: an underline draws in, a plus turns into a cross, a count updates.
- Hover never carries information that touch users cannot reach.
- Nothing loops while idle.

### 9. Verify

Look at the page; reading the code is not enough.

```bash
node <this-skill-folder>/scripts/check-grid.mjs http://localhost:3000 ".grid-12" --cols 12 --gap 24 --width 1440
```

Run it from a folder where `playwright` is installed. Add `--chrome /path/to/chrome` to use an installed browser. It exits with 1 when something is off the grid or overflows.

Then take screenshots at 1440x900 and 390x844, at the top and in every section, and open them. Repeat with reduced motion, and read the console.

## Common mistakes

| Mistake | Fix |
|---|---|
| Shader cells ignore the columns, so the hero looks pasted on | Set cell size and origin from the measured grid |
| Headline loses contrast where the artwork is brightest | Mask by the text box and measure the worst pixel |
| `requestAnimationFrame` runs forever | Stop when values settle; restart on input |
| Resized canvas flashes black | Draw in the same callback that sets its size |
| Accent on links, icons, badges and borders | Keep it for the primary action |
| Every section animates in a different way | One reveal for all; one spectacular moment |
| Sticky section cut off on a short laptop | Add the height condition to the media query |
| Split headline is read word by word, or twice | Full sentence for screen readers, `aria-hidden` on the words |
| Clipped words lose the tails of g, p, y | Pad the clip box by .24em and cancel it with a negative margin |
| Page-level `overflow-x` hides an overflow bug | Fix the element; `check-grid.mjs` still reports it |
| Reduced motion hides content or leaves it mid-animation | Show the final state at once |

## Final checklist

- [ ] The message and the primary action of each screen are clear in grayscale
- [ ] `check-grid.mjs` passes at 1440, and nothing overflows from 360 px up
- [ ] All font sizes come from the scale
- [ ] One accent, on the primary action; red only on errors
- [ ] Hero artwork comes from the subject and lines up with the columns
- [ ] Text over the hero is at least 4.5:1 against its worst pixel
- [ ] The render loop stops when idle and off-screen; the page works without WebGL
- [ ] Reveals play once; all content is visible without JavaScript
- [ ] Sticky section is stacked on small and short screens
- [ ] Every control works by keyboard, with a visible focus
- [ ] Reduced motion shows complete, still content
- [ ] No console errors; screenshots opened and looked at
- [ ] Exactly one spectacular moment
- [ ] Nothing contradicts the user's brief
