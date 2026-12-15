# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Dough Days is a static, browser-only 3D baking toy (Vite + TypeScript + Three.js, no backend). The player sculpts bread or muffin dough, lets it rise in a bowl, paints cinnamon/butter, bakes it, and saves a PNG. Input is mouse/touch, or optional webcam hand tracking via MediaPipe running on-device. The UI is English. README.md is the user-facing guide; PLAN.md records the original design decisions and release checks.

## Commands

Node 22.13+ or 24 (CI uses 24).

```sh
npm ci
npm run dev        # Vite dev server; camera needs localhost or HTTPS
npm run build      # tsc --noEmit type-check, then vite build to dist/
npm run preview    # serve the built dist/
npm test           # node:test over tests/*.test.mjs
```

Run one test file or one test by name:

```sh
node --experimental-strip-types --test tests/sculpt.test.mjs
node --experimental-strip-types --test --test-name-pattern="floor" tests/sculpt.test.mjs
```

There is no linter configured. The code is not Prettier-formatted; do not run `prettier --write` over it (it rewrites all of `main.ts`).

Pushes to `main` build and deploy to GitHub Pages via `.github/workflows/deploy.yml` (live at https://ayla711.github.io/Dough-Days/). `vite.config.js` uses `base: './'` so the build works under that subpath.

## Architecture

`src/main.ts` is the orchestrator and holds most app state: the renderer, scene, camera, the render loop (`animate`, which only re-renders when `dirty`), pointer and hand input routing, the stage machine, and undo/snapshot logic. Other modules are mostly factories that `main.ts` wires together:

- `loaf.ts` builds the editable dough mesh (`buildLoaf`, ~14k vertices, noise-perturbed sphere) and its custom shader (porous dough, seasoning, crust that browns via a `bake` uniform). Exports `floor`, the counter height no vertex may drop below.
- `sculpt.ts` is the deformation engine. `sculpt(dough, camera)` raycasts screen points onto the mesh and applies a `Tool` (press with raised rim, pull, smooth, flatten, stretch, rotate, cinnamon, butter) to a target shape, with a damped spring easing the displayed mesh toward it.
- `track.ts` (`cameraInput`) owns the webcam stream, mirrors and filters landmarks, assigns stable hand ids, and draws the overlay. Inference runs in `tracker.worker.ts` (module worker, one frame in flight). Model and WASM are loaded from same-origin `public/hand_landmarker.task` and `public/wasm/`.
- `gesture.ts` turns filtered landmarks into debounced poses (point, pinch with hysteresis, fist, open palm) and maps them to tools; `turn` handles two-palm rotation across the angle wrap.
- `proof.ts` builds the rise bowl and cloth, and has `bowlSurface`/`settle`/`fitInBowl`, which `main.ts`'s `rise(p)` uses to scale, centre and seat the dough inside the bowl so it doesn't clip through.
- `second.ts` is a second, decorative proofing dough cap shown during the rise.
- `view.ts` is the HTML control layer (`mount`, stage list, guidance text, toast, modal). `art.ts` holds Lucide icons and inline drawings. `feel.ts` is flour particles, steam and opt-in synthesized sound.

Steps are ids from `flow.ts` (`Step`): the 2.0 spec's eleven steps are listed in `fullFlow`, `quickFlow` is the short bake, and `built` names the ones that exist so far (knead, rise, score, bake, photo, shown as Knead, Rise, Season, Bake, Finish). `flow()` gives the playable list; `main.ts` keeps `at` (index) and `stage` (the step id). Rise and bake are timed animations (about 6.5 s and 8.5 s) with no input. `go(next)` changes step; moving forward from a hands-on step stores a snapshot, and Back (one step only, never from a baked loaf to before the bake, see `canGoBack`) restores the snapshot `snapshotFor` picks. Undo is a separate per-stroke snapshot stack taken in `begin`. `flow.ts` also holds the `Recipe` record (flavour, shape, toppings) and `recipeName`; `flavour.ts` has the six dough colour sets that `loaf.ts`'s `tint` puts into the shader.

## Tests

Tests are plain `.mjs` files using `node:test` that import the `.ts` sources directly through Node's type stripping. Consequences:

- A source module that tests import (and everything it imports) must use explicit `.ts` extensions in relative imports, e.g. `import { floor } from './loaf.ts'` (`tsconfig` allows this). `main.ts` and the view modules use extensionless imports and can't be loaded by the tests.
- Tests run without a DOM. They stub globals such as `innerWidth`/`innerHeight` that `sculpt` reads.
- Mesh positions are float32, so compare against `Math.fround(floor)` rather than `floor`.
- Rise, bake and stage logic live in `main.ts` alongside DOM code, so they have no unit tests; `proof.ts`'s pure helpers are tested.

## Other folders

`backup-older-version/` is a self-contained snapshot of an earlier version of the game, kept for comparison. It has its own package.json and is not built, tested or deployed. Don't edit it or import from it unless asked.
