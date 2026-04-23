# Calyx Command — React / TypeScript source

This folder is **the source of truth for the React port**, structured for a
Next.js 15 App Router project. Copy it into a repo, run `pnpm install`, and
`pnpm dev`.

```
react-src/
├── package.json            Next 15 + React 18 + TS 5
├── tsconfig.json           strict, bundler moduleResolution, @/* paths
├── app/
│   ├── layout.tsx          RootLayout — loads fonts, wraps with TweaksProvider
│   ├── page.tsx            Renders Intro → CommandDeck → TweaksPanel
│   ├── tokens.css          CSS custom properties (--hue, --ink, --accent, ...)
│   └── globals.css         Shared keyframes only
├── lib/
│   ├── types.ts            Tweaks, NavView, NAV_ITEMS (all typed)
│   └── TweaksContext.tsx   Context + provider, syncs CSS vars via useEffect
├── components/
│   ├── intro/              Intro overlay + canvas hyperspace
│   ├── nav/                TopNav + Substrip
│   ├── deck/               CommandDeck shell
│   ├── viewport/           Forward window — Starfield, HorizonGrid, Reticle, HudChip
│   ├── rail/               RightRail + sections
│   └── tweaks/             TweaksPanel
└── public/
    └── calyx-logo.svg      Brand mark (drop in before build)
```

## Key patterns

- **`'use client'` directive** on every component that uses `useState`,
  `useEffect`, `useRef`, or Context. Everything else can stay server-rendered.
- **Canvas components** (`HyperspaceCanvas`, `StarfieldCanvas`) own their
  `requestAnimationFrame` loops inside `useEffect` and cancel on unmount.
- **Typed state** everywhere: `Tweaks`, `NavView`, `Tone`, `ReticleMode`.
- **CSS Modules** for component styles; **CSS custom properties** for design
  tokens. No Tailwind, no CSS-in-JS runtime. Swap to Tailwind if your team
  prefers — the tokens pattern translates directly.
- **Fonts** via `next/font/google` — no render-blocking `<link>` tags, no CLS.
- **Replay intro** is a `useState` counter on the provider; bumping it forces
  Intro to remount via `key={introKey}`.

## Before first run

1. Drop `calyx-logo.svg` into `public/`.
2. `pnpm install`
3. `pnpm dev` → http://localhost:3000

## Deploying

- Push to GitHub.
- Import in Vercel — zero config, Next is first-class.
- Environment variables: none required for the shell.

## Next modules to add

Each nav destination (`ORDERS`, `CARGO HOLD`, etc.) should become its own
route under `app/(command)/[view]/page.tsx`, rendered **inside** the viewport
slot. Hoist the viewport content into a layout if you want the chrome to
persist across routes (it should).
