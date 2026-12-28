# Grid, type scale and accent tokens

Replace the accent and the neutrals with the project's own. Keep the structure.

## Tailwind v4

```css
@import "tailwindcss";

@theme {
  --color-ink: #14171c;
  --color-muted: #56606a;
  --color-line: #d5dade;
  --color-control: #7d8790; /* control borders, 3:1 on white */
  --color-paper: #f3f5f6;
  --color-accent: #2b3f9e;
  --color-accent-strong: #1f2f7c;
  --color-error: #b42318; /* errors only */

  /* Ratio 1.25 */
  --text-note: 0.8125rem;   --text-note--line-height: 1.4;
  --text-small: 0.875rem;   --text-small--line-height: 1.43;
  --text-body: 1rem;        --text-body--line-height: 1.5;
  --text-h1: 1.25rem;       --text-h1--line-height: 1.4;
  --text-h2: 1.5625rem;     --text-h2--line-height: 1.28;
  --text-h3: 1.9375rem;     --text-h3--line-height: 1.2;
  --text-h4: 2.4375rem;     --text-h4--line-height: 1.14;
  --text-h5: 3.0625rem;     --text-h5--line-height: 1.08;
  --text-h6: 3.8125rem;     --text-h6--line-height: 1.04;
  --text-h7: 4.75rem;       --text-h7--line-height: 1;

  --ease-out-soft: cubic-bezier(.2, .8, .2, 1);
}

/* 4 columns on phones, 12 from 1024px. */
@utility grid-12 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: 16px;
  @variant lg {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: 24px;
  }
}
@utility container-page {
  margin-inline: auto;
  max-width: 1240px;
  padding-inline: 20px;
  @variant sm { padding-inline: 32px; }
}
```

Here `h1` to `h7` are steps of the scale, smallest to largest, not HTML heading levels.

```html
<section class="container-page py-20 lg:py-32">
  <div class="grid-12 gap-y-10">
    <h2 class="col-span-full text-h3 tracking-[-.015em] sm:text-h5 lg:col-span-6">Section heading</h2>
    <p class="col-span-full self-end text-h1 text-muted lg:col-span-5 lg:col-start-8">Supporting line.</p>
    <article class="col-span-2 border-t border-line pt-5 lg:col-span-3">Item</article>
  </div>
</section>
```

## Plain CSS

```css
:root {
  --ink: #14171c; --muted: #56606a; --line: #d5dade; --control: #7d8790; --paper: #f3f5f6;
  --accent: #2b3f9e; --accent-strong: #1f2f7c; --error: #b42318;

  --t-note: .8125rem; --t-small: .875rem; --t-body: 1rem; --t-1: 1.25rem; --t-2: 1.5625rem;
  --t-3: 1.9375rem; --t-4: 2.4375rem; --t-5: 3.0625rem; --t-6: 3.8125rem; --t-7: 4.75rem;

  --cols: 4; --gap: 16px;
}
@media (min-width: 1024px) { :root { --cols: 12; --gap: 24px; } }

.container { max-width: 1240px; margin-inline: auto; padding-inline: 20px; }
@media (min-width: 640px) { .container { padding-inline: 32px; } }

.grid-12 { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); column-gap: var(--gap); }

/* <div class="col" style="--start: 6; --span: 7; --span-sm: 4"> */
.col { grid-column: span var(--span-sm, 4); }
@media (min-width: 1024px) { .col { grid-column: var(--start, auto) / span var(--span, 12); } }
```

`max-width` includes the side padding only with `box-sizing: border-box`.

## Placing something on the columns without a grid parent

An absolutely positioned element inside a full-width box can use the same arithmetic. One column pitch is `(100% + gap) / columns`.

```css
/* Starts at column 6, spans 7 */
.panel {
  position: absolute;
  left: calc((100% + var(--gap)) * 5 / 12);
  width: calc((100% + var(--gap)) * 7 / 12 - var(--gap));
}
```

## Grid overlay for development

```css
.grid-debug { position: relative; }
.grid-debug::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 99;
  --pitch: calc((100% + var(--gap)) / var(--cols));
  background: repeating-linear-gradient(90deg,
    rgb(255 0 120 / .1) 0 calc(var(--pitch) - var(--gap)),
    transparent calc(var(--pitch) - var(--gap)) var(--pitch));
}
```

## Accent roles

| Role | Token |
|---|---|
| Primary button, one per view | `accent`, hover `accent-strong`, white text |
| Secondary button | `control` border, `ink` text |
| Links in text | `ink` with an underline |
| Selected state | `ink` border plus a check mark |
| Error | `error` text plus an explanation beside the field |
