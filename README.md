# ui-craft

A [Claude Code](https://claude.com/claude-code) skill for building and polishing web pages and app UI. It combines eight techniques in a fixed order: visual hierarchy, a 12-column grid, a type scale, one accent color, a WebGL hero, staggered reveal, scroll-linked motion and micro interactions.

It gives Claude concrete numbers, copy-ready code (Tailwind v4, plain CSS, vanilla JavaScript, React with Motion) and a script that measures whether the layout really is on the grid.

## Install

```bash
git clone https://github.com/ajabrii/ui-craft.git ~/.claude/skills/ui-craft
```

Start a new Claude Code session afterwards.

## Use

Claude loads the skill by itself for work on landing pages, heroes, marketing sites and app UI. You can also call it:

```
/ui-craft polish the pricing page
```

Your own brief, brand or design system always takes priority over the skill's defaults.

## Contents

| Path | What it is |
|---|---|
| `SKILL.md` | Working order, rules, common mistakes, checklist |
| `references/layout.md` | Grid, type scale and accent tokens |
| `references/webgl-hero.md` | Grid-aligned shader hero without a library |
| `references/motion.md` | Reveal, scroll-linked motion, micro interactions |
| `scripts/check-grid.mjs` | Alignment and overflow test |
| `examples/demo.html` | All eight on one page; open it in a browser |

## Check a page

Requires Node 18.3 or later and `playwright` installed in the folder you run it from.

```bash
node ~/.claude/skills/ui-craft/scripts/check-grid.mjs http://localhost:3000 ".grid-12" \
  --cols 12 --gap 24 --width 1440 --chrome /path/to/chrome
```

Leave out `--chrome` to use Playwright's own browser. Run with `--help` for all options.

## License

MIT
