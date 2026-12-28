# Motion: reveal, scroll, micro interactions

React examples use [Motion](https://motion.dev) (`motion/react`). The plain versions need no library.

## Global rules

```css
html { scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, ::before, ::after { animation-duration: .01ms !important; animation-delay: 0s !important; transition-duration: .01ms !important; transition-delay: 0s !important; }
}
```

In React, also wrap the page in `<MotionConfig reducedMotion="user">`. It covers `animate` and `whileInView`, but **not** styles driven by `useScroll`: switch those off with `useReducedMotion()`.

## Staggered reveal

### Plain

```css
.js [data-reveal] { opacity: 0; translate: 0 22px; }
.js [data-reveal].is-in { opacity: 1; translate: 0; transition: opacity .55s cubic-bezier(.2,.8,.2,1), translate .55s cubic-bezier(.2,.8,.2,1); transition-delay: calc(var(--i, 0) * 70ms); }
```

```js
/* Put this one line in <head>: without JavaScript nothing is hidden. */
document.documentElement.classList.add("js");

/* Elements that arrive together are staggered together, so it also works when columns stack. */
const seen = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach(({ target }, i) => {
    target.style.setProperty("--i", Math.min(i, 6));
    target.classList.add("is-in");
    seen.unobserve(target); // once
  });
}, { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll("[data-reveal]").forEach((e) => seen.observe(e));
```

Keep the transition on `.is-in` only, and put hover transitions on a child: both would otherwise write to the same `transition` property.

### React

```tsx
"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

const EASE = [.2, .8, .2, 1] as const;
const group = { hidden: {}, shown: { transition: { staggerChildren: .07 } } };
const item = { hidden: { opacity: 0, y: 22 }, shown: { opacity: 1, y: 0, transition: { duration: .55, ease: EASE } } };
type Props = { className?: string; children: ReactNode };

export const Stagger = ({ className, children }: Props) => (
  <motion.div variants={group} initial="hidden" whileInView="shown" viewport={{ once: true, margin: "0px 0px -10% 0px" }} className={className}>{children}</motion.div>
);
export const Item = ({ className, children }: Props) => <motion.div variants={item} className={className}>{children}</motion.div>;
```

`Stagger` can itself be the 12-column grid and `Item` its children. The whole group starts when its top edge enters, so use one group per row of content, not one per section.

### Headline by word

```tsx
export const SplitWords = ({ text }: { text: string }) => (
  <>
    <span className="sr-only">{text}</span>
    <span aria-hidden="true">
      {text.split(" ").map((word, i) => (
        <span key={i}>
          <span className="-mb-[.24em] inline-block overflow-clip pb-[.24em] align-bottom">
            <motion.span className="inline-block" initial={{ y: "125%" }} animate={{ y: 0 }} transition={{ duration: .8, delay: .15 + i * .055, ease: [.16, 1, .3, 1] }}>{word}</motion.span>
          </span>{" "}
        </span>
      ))}
    </span>
  </>
);
```

Use it inside the real heading: `<h1><SplitWords text="..." /></h1>`. Server-rendered Motion writes the hidden state into the HTML, so add a `<noscript>` style that resets it if the page must work without JavaScript.

## Scroll-linked motion

### Sticky steps

The large version needs width, height and permission to move. Everyone else gets the stacked list.

```css
/* Tailwind v4 */
@custom-variant stage (@media (min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference));
```

```tsx
"use client";
import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";

type Step = { title: string; body: string; visual: ReactNode };

export function StickySteps({ heading, steps }: { heading: string; steps: Step[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setActive(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length)))));
  const goTo = (i: number) => {
    const e = ref.current;
    if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY + ((i + .5) / steps.length) * (e.offsetHeight - innerHeight) });
  };
  return (
    <section>
      <div ref={ref} className="hidden stage:block" style={{ height: `${100 + steps.length * 80}vh` }}>
        <div className="sticky top-0 flex h-dvh items-center">
          <div className="container-page grid-12 w-full items-center">
            <div className="col-span-4">
              <h2 className="text-h5">{heading}</h2>
              <div className="relative mt-10">
                <motion.div aria-hidden="true" style={{ scaleY: scrollYProgress }} className="absolute inset-y-0 left-0 w-[3px] origin-top bg-ink" />
                <ol>{steps.map((s, i) => (
                  <li key={s.title} className="pl-7">
                    <button type="button" aria-current={i === active ? "step" : undefined} onClick={() => goTo(i)}
                      className={`block w-full py-3 text-left text-h1 transition-colors duration-300 ${i === active ? "text-ink" : "text-muted"}`}>{s.title}</button>
                    <p className="pb-3 text-muted">{s.body}</p>
                  </li>
                ))}</ol>
              </div>
            </div>
            <div className="relative col-span-7 col-start-6 h-[480px]">
              {steps.map((s, i) => <div key={s.title} inert={i !== active} className={`absolute inset-0 transition-opacity duration-300 ${i === active ? "" : "opacity-0"}`}>{s.visual}</div>)}
            </div>
          </div>
        </div>
      </div>
      <div className="container-page py-20 stage:hidden">
        <h2 className="text-h3">{heading}</h2>
        <ol className="mt-10 space-y-12">
          {steps.map((s) => <li key={s.title}><h3 className="text-h1">{s.title}</h3><p className="mb-5 mt-1 text-muted">{s.body}</p>{s.visual}</li>)}
        </ol>
      </div>
    </section>
  );
}
```

`visual` is rendered twice, so it must not contain ids. `examples/demo.html` shows a version with a single copy of the markup, switched by CSS alone.

### An image that settles into place, and a fill

```tsx
"use client";
import { useRef, type ReactNode } from "react";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "motion/react";

export function Settle({ children }: { children: ReactNode }) {
  const still = useReducedMotion(), { scrollY } = useScroll();
  const rotateX = useTransform(scrollY, [0, 460], [16, 0]), scale = useTransform(scrollY, [0, 460], [.93, 1]);
  return <div className="[perspective:1600px]"><motion.div style={still ? undefined : { rotateX, scale }} className="origin-top">{children}</motion.div></div>;
}

/** Decorative: the same word twice, the second one uncovered by scrolling. */
export function FillWord({ word }: { word: string }) {
  const ref = useRef<HTMLDivElement>(null), still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const hidden = useTransform(scrollYProgress, [.35, 1], [100, 0]), clipPath = useMotionTemplate`inset(0 ${hidden}% 0 0)`;
  return <div ref={ref} aria-hidden="true" className="relative overflow-hidden text-center text-h7"><div className="text-line">{word}</div><motion.div style={still ? undefined : { clipPath }} className="absolute inset-0 text-ink">{word}</motion.div></div>;
}
```

Do not use both beside a WebGL hero and a sticky section. Choose the one that explains something.

## Micro interactions

```css
.button { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding-inline: 24px; transition: background-color .15s, border-color .15s, color .15s, scale .15s; }
.button:active { scale: .97; }
.button-primary { background: var(--accent); color: #fff; }
.button-primary:hover { background: var(--accent-strong); }
.button-secondary { border: 1px solid var(--control); color: var(--ink); }
.button-secondary:hover { border-color: var(--ink); }
.button:disabled { background: var(--line); color: var(--muted); cursor: not-allowed; scale: 1; }
:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }

/* Underline that draws in */
.link { background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size .28s cubic-bezier(.2,.8,.2,1); text-decoration: none; }
.link:hover, .link:focus-visible { background-size: 100% 1px; }

/* Top rule that draws across a card */
.card { position: relative; border-top: 1px solid var(--line); }
.card::before { content: ""; position: absolute; inset: -1px 0 auto; height: 2px; background: var(--ink); scale: 0 1; transform-origin: left; transition: scale .4s cubic-bezier(.2,.8,.2,1); }
.card:hover::before, .card:focus-within::before { scale: 1 1; }

/* <details> that opens smoothly where supported, and opens anyway elsewhere */
.fold summary { list-style: none; cursor: pointer; }
.fold summary::-webkit-details-marker { display: none; }
.fold .plus { transition: rotate .3s cubic-bezier(.2,.8,.2,1); }
.fold[open] .plus { rotate: 45deg; }
@supports (interpolate-size: allow-keywords) {
  .fold { interpolate-size: allow-keywords; }
  .fold::details-content { height: 0; overflow: clip; opacity: 0; transition: height .3s cubic-bezier(.2,.8,.2,1), opacity .2s, content-visibility .3s allow-discrete; }
  .fold[open]::details-content { height: auto; opacity: 1; }
}
```

Focus rings use `ink`, not the accent, so they also show on the primary button. On a dark section, switch the ring to white.

Form errors: set `aria-invalid="true"`, link the message with `aria-describedby`, move focus to the first wrong field, and clear the error when the person corrects it. Do not shake the field.
