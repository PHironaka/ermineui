# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Ermine UI: copy-in Vue 3 components styled with plain CSS variables, in the spirit of shadcn/ui. Users run the `ermineui` CLI, which copies component source into their project. The only runtime dependency is Vue 3.5+. No Tailwind, no CSS-in-JS.

The project was called **Sable** until 7 October 2026 and everything was renamed together (the CSS prefix went from `sb-` to `er-`). The local folder is still `sable-ui` and the GitHub repo is `sableui`. New code uses `ermine`/`er-` everywhere.

## Commands

```sh
npm run dev             # playground with every component, http://localhost:5173
npm run build           # build the playground
npm test                # typecheck → check:registry → test:unit → test:e2e
npm run typecheck       # vue-tsc, strict (covers registry/ and playground/src)
npm run registry        # regenerate cli/registry.json from registry/
npm run check:registry  # regenerate, then install each component/block alone into a temp folder and verify imports resolve
npm run test:unit       # node --test on tests/unit/*.test.ts (Node runs the .ts directly)
npm run test:e2e        # Playwright against the built playground
npm run ermine -- add button --cwd /some/app   # run the local CLI
```

- One unit test file: `node --test tests/unit/dates.test.ts`
- Part of the e2e suite: `npx playwright test menus --project=webkit` (projects: `chromium`, `firefox`, `webkit`, `phone`; `phone` only runs files matching `/phone/`)
- First-time browser install: `npx playwright install chromium firefox webkit`
- Website (`site/`, Astro): `cd site && npm run dev`. Its `build` first builds the playground into `site/public/playground`. Netlify deploys `site/` (see `netlify.toml`).

## Architecture

```
registry/styles/ermine.css   theme tokens (CSS variables), base styles, shared floating styles
registry/lib/*.ts            behavior helpers, copied into user projects (primitive, floating, layer, collection, scroll-lock, context)
registry/ui/<name>/          one folder per component, with an index.ts
registry/blocks/<name>/      page sections built from components; import them as ../../ui/<name>
registry/themes/style|base|accent/ styles and colour themes, each a :root block of --er-* variables (packed into registry.json as `themes`)
cli/bin/ermine.mjs           the CLI (no dependencies); reads only cli/registry.json. `ermine mcp` is a hand-written MCP stdio server in the same file
scripts/build-registry.mjs   packs registry/ into cli/registry.json
playground/                  Vite app rendering every component, which the e2e tests drive
site/                        Astro website; imports cli/registry.json, README.md and playground/src/App.vue as raw data. Also serves /llms.txt and /components/<name>.md (site/src/data/llms.ts)
site/netlify/functions/mcp.mjs  remote MCP server at /mcp (read-only tools, Streamable HTTP, no sessions); imports helpers exported from cli/bin/ermine.mjs
```

**The registry pipeline.** `registry/` is the source of truth. `cli/registry.json` is generated from it and committed, so run `npm run registry` after any change under `registry/`. Otherwise the CLI and the website serve stale code. There is no dependency manifest: `build-registry.mjs` works out dependencies from import statements with regexes. That means imports must follow these exact shapes:
- helpers: `from '../../lib/<helper>'` (the CLI rewrites this path for each user project)
- other components: `from '../<name>'` or `from '../<name>/<file>'`
- within lib: `from './<helper>'`

The description `ermine list` shows comes from the first `/** ... */` comment in each component's `index.ts`.

**Constraints enforced by `check:registry`:** every component and block must install cleanly on its own, no two components or blocks may share a `.vue` file name (Nuxt auto-imports by file name), and no component may share a name with a block.

**Styling conventions:** component styles go in the SFC's `<style>` block, wrapped in `@layer components { ... }`, with classes prefixed `er-`. Variants and state are data attributes (`data-variant`, `data-size`, `data-state`, `data-side`), not modifier classes. Gaps, paddings and margins use the space scale (`var(--er-space-N)`, N in 1–6, 8, 10, 12, 16, 20, 24; off-scale values as `calc(var(--er-space-unit) * N)`; only hairlines of 2px or less stay fixed, which `tests/unit/layout.test.ts` checks for blocks). Colours, radii, shadows and durations are `--er-*` variables in `ermine.css`, which use `light-dark()`/`oklch()`. Dark mode follows the OS or a `dark`/`light` class or `data-theme` on any ancestor. The user's theme file is never overwritten by the CLI. When a component needs new variables, `add` appends only the missing ones, so new tokens must go in `ermine.css`.

**The CLI's commands return text instead of printing it** (`setUp`, `install`, `catalog`), because the MCP server's stdout carries protocol messages. Keep new command logic free of `console.log` so the MCP tools can reuse it. `ermine.mjs` only runs `main()` when started directly, and exports its pure helpers (`mcpResponder`, `catalog`, `componentDetails`, `withThemes`…) for the remote server, so keep those free of file-system writes.

**Themes:** a style sets type, weights, shape, control-height and density (`--er-space-unit`) tokens (never colours, never `--er-duration`, which would undo reduced motion) and may start with `@import` lines for its fonts, which `ermine theme` moves into a `/* ermine theme fonts */` block at the top of the stylesheet. A base sets the grey tokens plus primary/ring; an accent sets only `primary`, `primary-foreground` and `ring`, so it must come after the base. Components read sizes and weights through these tokens (`--er-control-*`, `--er-radius-control`, `--er-weight-*`, `--er-font-display`/`-prose`, `--er-space-*`), so new components should too. `ermine theme` writes each kind into the project stylesheet between `/* ermine theme <kind>: <name>` and `/* end ermine theme <kind> */` markers and replaces only that block. `tests/unit/themes.test.ts` checks every base × accent pairing for contrast (4.5:1 text, 3:1 ring) in light and dark, that colours are within sRGB, and that `neutral` equals the defaults in `ermine.css`, so a change to a default grey needs the same change in `themes/base/neutral.css`. The playground's top bar and the site's /themes/ page load the same files.

**Adding a component:** create `registry/ui/<name>/` with the `.vue` files and an `index.ts` (starting with the description comment), run `npm run registry`, then add a demo to the playground (`playground/src/App.vue`, or the files in `playground/src/demos/`). Give it a `<Demo name="<name>">` of its own, or list it in another demo's `also="..."`: the website embeds that demo on the component's page (`/playground/?embed=<demo name>` draws only that demo, takes the site's colour theme by `postMessage`, and reports its height to the frame).

## Testing notes

- E2e tests run against a **production build** of the playground (`vite preview` on port 4173) with `reducedMotion: 'reduce'`. They query by role and accessible name, so a missing label fails a test. Any console error on the page also fails it. Workers are capped at 2 to avoid memory swapping.
- `accessibility.spec.ts` (axe, light and dark) and `screen-reader.spec.ts` (simulated screen reader via `@guidepup/virtual-screen-reader`) run in Chromium only, as do the clipboard tests.
- `tests/unit` covers the pure logic (dates, chart scales, colour, validation, floating positioning, sound, QR, the CLI run in throwaway folders). Tests import straight from `registry/ui/**`.
- The README sections "What has been checked" and "Known limits" record verified test counts and gaps. Update them when that changes; the website renders the README.
