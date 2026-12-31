---
paths:
  - 'src/**'
  - '__tests__/**'
---

# Where a file goes in src/

The detail and the why are in tech-dna §1, §1b and §1c. `__tests__/structure/srcLayout.test.js` (if installed) fails CI when a file lands in the wrong place.

- **Layered folders hold only area folders.** `hooks/`, `utils/`, `mappers/`, `schemas/` and `mocks/` have `shared/` plus one folder per feature area. `services/` is grouped by job (`boundary device app api analytics`). Nothing sits at their root but `index.ts`.
- **A file lives in the area that owns it.** Another area may borrow it, and it stays put. It moves to `shared/` only when `components/core`, `services/` or another shared file needs it, or no one area owns it. Decide from real `import` statements, never from a word search.
- **Flat on purpose:** `constants/`, `store/` and `types/` (one file per feature). Components: `components/core/<name>/` when 2+ screens use it, else `components/<area>/`. A screen folder holds only `<Name>Screen.tsx` + `index.ts`.
- **One endpoint is one hook file** — fetcher, query options and hook in `hooks/<area>/use<X>.ts`. A helper two files need is written once, never copied.
- **Every folder with code has an `index.ts`**; `@/hooks`, `@/utils` and the rest re-export their subfolders. Mock folders export nothing (`export {};`) — fixtures are only `require`d inside the `USE_MOCK` branch. Core components, and any file inside a layer, import by leaf path, never their own barrel.
- **Tests mirror the source path:** `src/hooks/cart/useCart.ts` → `__tests__/hooks/cart/useCart.test.tsx`. Every hook and util has one.

## A new feature area (example: cart)

1. Add the area to `AREAS` in `__tests__/structure/srcLayout.test.js` — on purpose; the test refuses an unknown folder.
2. Create only the folders it needs: `screens/Cart/`, `components/cart/`, `hooks/cart/`, `schemas/cart/`, `mappers/cart/`, `mocks/cart/`, `types/cart.ts`, `constants/cart.ts` — each subfolder with its `index.ts`, re-exported by its parent barrel.
3. Mirror every hook and util test under `__tests__/`; put the new paths in the feature's `build.md` and the CLAUDE.md subsystem map.

<!-- Add each structural decision or exception as one bullet as it's hit. -->
