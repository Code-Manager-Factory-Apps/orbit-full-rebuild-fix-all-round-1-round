# ORBIT | مَدَار — Release Gate QA

- **Candidate commit:** `c8dd9f4` (`slice/08-production-browser-evidence-` / `main`)
- **Browser:** Not executed (blocked before `npm test` / `npm run build` / `npm run e2e`)
- **Release decision:** **BLOCKED**

## Blocking Prerequisites Observed

1. **Missing root build & test harness in worktree:** `package.json`, `package-lock.json`, `node_modules/`, `index.html`, `source.html`, `main.js`, `style.css`, `vite.config.ts`, `tsconfig.json`, `public/`, and `scripts/` (`check-links.mjs`, `static-entry.mjs`) are absent from `.lanes/slice-08/`.
2. **Missing Slice 1 modules:** `slice/01-reversible-elongation-and-fa` was not merged (only root commit `c48f2b7` with `.gitignore`), so `shared/model.ts`, `shared/fonts.ts`, `shared/history.ts`, `shared/elongation.ts`, and `shared/model.test.ts` do not exist.
3. **Missing baseline captures:** `evidence/before/{route}-{width}.png` does not exist in the workspace.

Because `npm test`, `npm run build`, `npm run preview`, and `npm run e2e` cannot run against a built `dist/` in this worktree, all 12 SPEC §7 rows are marked `BLOCKED`.

## SPEC §7 Definition of Done (Rows 1–12)

| Row | Status | Candidate | Browser | Expected | Actual | Evidence |
|---|---|---|---|---|---|---|
| 1 | BLOCKED | `c8dd9f4` | — | `document.body.innerText` contains none of `HTTP 200`, `HEAD`, `FIELD NOTES` on `/ar`, `FONT STRIP` on `/ar`, `دراسة رسمية`, `WAVE · Doors 7–9 pm` in `/en` specimens. | Cannot build or serve `dist/` (missing `package.json`, `index.html`, `shared/model.ts`). | [navigation.spec.ts](tests/navigation.spec.ts), [scripts.spec.ts](tests/scripts.spec.ts) |
| 2 | BLOCKED | `c8dd9f4` | — | `/ar` contains all §5 Arabic replacements and `تتبّعي مواضع دخول الخط إلى الميم وخروجه منها`, plus transient `جارٍ تشكيل النص…`. | Cannot build or serve `dist/`. | [scripts.spec.ts](tests/scripts.spec.ts) |
| 3 | BLOCKED | `c8dd9f4` | — | Seal rings equal and `= label ± 1 CSS px` at `64` and `240`; words on arcs; lower `WAVE` upright; exact radius prompt; scrubbing B `75→55` moves only B. | Cannot build or serve `dist/`. | [studio.spec.ts](tests/studio.spec.ts) |
| 4 | BLOCKED | `c8dd9f4` | — | Overlay shows artwork only + one `A — Pinned proof / B — Working proof` legend; blind mode hides values & critique until reveal; exact critique sentence. | Cannot build or serve `dist/`. | [studio.spec.ts](tests/studio.spec.ts) |
| 5 | BLOCKED | `c8dd9f4` | — | `/mix` gate proof shows `B-12 →` across cover English/Arabic/both/swap; 320 px narrow tests stay one line each with intact copy order. | Cannot build or serve `dist/`. | [scripts.spec.ts](tests/scripts.spec.ts) |
| 6 | BLOCKED | `c8dd9f4` | — | `/en` shows `WAVE` alone at same scale in straight and crest specimens, movable crest across `V`, and `WA/AV/VE` prompt. | Cannot build or serve `dist/`. | [navigation.spec.ts](tests/navigation.spec.ts) |
| 7 | BLOCKED | `c8dd9f4` | — | `/ar` 4 cards enlarged with one target marker per cluster; line-spacing preset shows 2 vocalised lines; Noto Naskh Arabic loaded for `نسخ` brief. | Cannot build or serve `dist/`. | [scripts.spec.ts](tests/scripts.spec.ts) |
| 8 | BLOCKED | `c8dd9f4` | — | Phone `375×812`: B first, compact mode switch, working proof visible with slider open, no horizontal overflow. Desktop `1280×720`: one Active script, 3 modes, collapsible `#glyph-panel`. | Cannot build or serve `dist/`. | [studio.spec.ts](tests/studio.spec.ts), [scripts.spec.ts](tests/scripts.spec.ts) |
| 9 | BLOCKED | `c8dd9f4` | — | Lesson open focuses `[data-focus]` target; Back returns focus to exact `[data-opener]` button. | Cannot build or serve `dist/`. | [navigation.spec.ts](tests/navigation.spec.ts) |
| 10 | BLOCKED | `c8dd9f4` | — | Tatweel `U+0640` preserved; guides aligned; PNG export (Split/Single/Overlay) proportional; marked failure survives Undo + changed-value readout; JSON round-trip intact. | Cannot build or serve `dist/`. | [studio.spec.ts](tests/studio.spec.ts) |
| 11 | BLOCKED | `c8dd9f4` | — | Reload all 4 routes + `/` redirect, keyboard navigation, Arabic joining, all 12 presets, reduced motion, zero console/asset errors. | Cannot build or serve `dist/`. | [navigation.spec.ts](tests/navigation.spec.ts), [scripts.spec.ts](tests/scripts.spec.ts), [release.spec.ts](tests/release.spec.ts) |
| 12 | BLOCKED | `c8dd9f4` | — | Matched before/after screenshots at `375×812` and `1280×720` (`evidence/before/` and `evidence/after/`). | Neither `evidence/before/` nor built `dist/` exists in this worktree. | [release.spec.ts](tests/release.spec.ts) |
