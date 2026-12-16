# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Dough Days is a static, browser-only 3D baking toy (Vite + TypeScript + Three.js, no backend). The player sculpts bread or muffin dough, lets it rise in a bowl, dusts, glazes and scores it, bakes it, can cut the bake into halves or slices to see the crumb and spread things on them, and saves a PNG. Input is mouse/touch, or optional webcam hand tracking via MediaPipe running on-device. The UI is English. README.md is the user-facing guide; PLAN.md records the original design decisions and release checks.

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

- `loaf.ts` builds the editable dough mesh (`buildLoaf`, ~14k vertices, noise-perturbed sphere) and its custom shader (porous dough, powder and glaze, scored cuts, crust that browns via a `bake` uniform). Exports `floor`, the counter height no vertex may drop below.
- `sculpt.ts` is the deformation engine. `sculpt(dough, camera)` raycasts screen points onto the mesh and applies a `Tool` (press with raised rim, pull, smooth, flatten, stretch, rotate, dust, glaze) to a target shape, with a damped spring easing the displayed mesh toward it.
- `track.ts` (`cameraInput`) owns the webcam stream, mirrors and filters landmarks, assigns stable hand ids, and draws the overlay. Inference runs in `tracker.worker.ts` (module worker, one frame in flight). Model and WASM are loaded from same-origin `public/hand_landmarker.task` and `public/wasm/`.
- `gesture.ts` turns filtered landmarks into debounced poses (point, pinch with hysteresis, fist, open palm) and maps them to tools; `turn` handles two-palm rotation across the angle wrap.
- `proof.ts` builds the rise bowl and cloth, and has `bowlSurface`/`settle`/`fitInBowl`, which `main.ts`'s `rise(p)` uses to scale, centre and seat the dough inside the bowl so it doesn't clip through.
- `plate.ts` puts the Finish step's plate under the bake: a photo with its own shadow (`public/plate.webp`) on a quad lying flat on the table, stretched so the fixed camera sees it undistorted; `plateSize` picks its radius. `seat` says how far the bake is lowered into the plate so its rounded underside doesn't look like a gap; the loaf shader's `under` uniform hides what would be below the plate, and `main.ts` sizes blob shadows from the bake's footprint (contact line, shade under the overhang, soft cast shadow to the front right) and two more under the plate, on the table.
- `pot.ts` is the Dutch oven bread can bake in. It is put away for now: `usePot` in `main.ts` is false, so bread and muffin both bake straight on the tray in one timed pass and the lid code and the lid-off close-up card don't run. With it on (a muffin still goes straight on the tray): three photo layers facing the fixed camera (`public/props/pot-*.webp`: whole pot with its shadow, the front of its wall, the lid), with the dough drawn between back and front so it sits inside. `potSize` picks the pot's size and how much smaller the dough is drawn to fit. `main.ts` runs the bake in two halves (`potted`, `lifted`, `setLid`, `liftLid`): lid on while the dough springs and its cuts open (`sprung` uniform) but stays pale, then the player lifts the lid (drag it up or press the button) and it browns (`bake` uniform). The loaf's `sunk` uniform shades its sides down in the pot.
- `card.ts` is the close-up card: a pop-up showing the dough from the front, near the table's height, without moving the kitchen camera. It is a low-angle photo (`public/props/pot-side.webp`, `plate-side.webp`), the dough drawn over it by a second renderer whose camera sees only layer 1 (the dough and its plate shadows), and for the pot the front of its wall on top. `main.ts` opens it when the lid comes off (the bake pauses meanwhile, see `pause`), when the bake is served (one slow turn, `spin`), and from the Finish step's Front view button, where it stays, can be dragged to turn the bake, and saves its own picture.
- `slice.ts` is the maths of cutting the served bake (pure, tested): `cutAlong` turns a drag into the knife's upright plane where the drag was (later cuts are kept alongside the first, so the pieces are slices; up to `mostCuts`), `room` keeps a cut clear of the ends and of other cuts, `outline` finds the top of a cut face, `lay` says where a standing piece goes on the board and `fan` how the slices lean on it, each resting on the one before so none passes through another. `main.ts` does the rest (`slice`, `part`, `layOut`, `mend`, the Finish step's Cut it / Lay it out / Whole again buttons and the knife drag): every piece is one more drawing of the same dough (`parts`: `loaf` and five more meshes sharing one material); just before each is drawn its `onBeforeRender` sets the two planes it lies between (`nigh`, the one whose face looks at the camera, and `away`) and where the camera is. The loaf shader discards what is beyond the planes and, on back faces, steps back along the line of sight to the `nigh` plane and paints the crumb there (`public/crumb.webp`, the flavour's `crumb` colour, a rind following `rim`), writing that point's depth; a leaning slice's flat underside is drawn the same way from the front faces below `under`. After each cut the pieces part where they stand; Lay it out (or the fifth cut) puts them on the board: one cut gives two halves, more give the bigger end standing, the slices leaning on it and the other end behind. `board.ts` is the walnut board (`public/props/board.webp`, a photo lying flat like the plate) that takes the plate's place, laid a little deeper for slices; the close-up card has a `board` shot for the cut bake.
- `daub.ts` is what is spread on one cut face: a canvas the shape of the face, painted with photos of the real spreads (`public/spreads/*.webp`; `spreads` in `topping.ts`, picked in the swatch row) as a drag passes over any cut face of the laid-out pieces (`onFace`/`spreadAt` in `main.ts`). The loaf shader lays it over the crumb (`spread`, `spreadOn`, `sheet` uniforms) and lights its edge as a soft relief.
- `second.ts` is a second, decorative proofing dough cap shown during the rise.
- `sheet.ts`, `stretch.ts` and `ground.ts` are the Stretch step (see below): the pure maths of a dough sheet, the step's input and feedback, and a ground shadow computed from the dough's real outline.
- `fill.ts` and `filling.ts` are the Fill step (see below): the fillings' data and rules, and how they are drawn and put on with the pointer or hand.
- `view.ts` is the HTML control layer (`mount`, stage list, guidance text, toast, modal). `art.ts` holds Lucide icons and inline drawings. `feel.ts` is flour particles, steam and opt-in synthesized sound.

Steps are ids from `flow.ts` (`Step`): the 2.0 spec's eleven steps are listed in `fullFlow`, `quickFlow` is the short bake, and `built` names the ones that exist so far (knead, stretch, fill, rise, score, bake, photo, shown as Knead, Stretch, Fill, Rise, Dust & score, Bake, Finish). `flow(quick)` gives the playable list: the live game plays the quick one, and adding `?full` to the address (`full` in `main.ts`) plays the built steps of the full flow, which is how the pre-rise 2.0 steps are tried while they are being built; `main.ts` keeps `at` (index) and `stage` (the step id). Rise and bake are timed animations (about 6.5 s and 8.5 s) with no input. `go(next)` changes step; moving forward from a hands-on step stores a snapshot, and Back (one step only, never from a baked loaf to before the bake, see `canGoBack`) restores the snapshot `snapshotFor` picks. Undo is a separate per-stroke snapshot stack taken in `begin`. `flow.ts` also holds the `Recipe` record (flavour, shape, toppings) and `recipeName`; `flavour.ts` has the six dough colour sets that `loaf.ts`'s `tint` puts into the shader.

Dust & score has three tools (`mode` in `main.ts`): dust and glaze are `sculpt` paint tools writing the per-vertex `seasoning` (x powder amount, y glaze amount) and `tone` (powder colour) attributes; a cut is a drag stored as `cutPoints` points in the dough's own space and drawn entirely in the loaf's fragment shader from the `cuts`/`cutOn` uniforms (thin slit when raw, opening with `bake`). `topping.ts` holds the powders, glazes and cut rules (max five, minimum length). `finish` in `main.ts` records what was used and is part of every snapshot. One glaze kind per loaf (it is a uniform).

Stretch (only with `?full`) turns the kneaded ball into a sheet on the same mesh. `sheet.ts` works on the bare position array: `press` levels the dough under a broad palm and spreads it from its centre, then squeezes it thinner; `tug` drags an edge outward, thinning the dough behind the hand and keeping its volume; `mend` thickens a thin spot; `survey` rasterises the mesh into a height map and reports how much of the target `board` is covered and where the dough is sheer (thinner than `sheer`) or torn (thinner than `torn`). `stretch.ts` (`stretching`) decides what a drag does from where it starts (press until the dough is flat, pull from near the edge, mend on a thin spot), stops a pull after `reach` or at the table's bounds, draws the dashed target, and calls `report` in `main.ts`, which words the progress pill and unlocks Next at full cover. The loaf shader's `wear` uniform (torn, sheer; zero outside this step) makes thin dough translucent and draws a hole as clear table (drawn, not discarded: the shadow patch under the dough would fill a discarded hole with dark shade), the `home` attribute carries the material coordinates frozen when the dough went flat so its texture stretches with it, `lip` rounds the sheet's rim, and `band` is how high the table's shade climbs. `ground.ts` replaces the ball's blob shadows with a shadow accumulated from the dough's silhouette under jittered lights as the dough flattens.
Fill (only with `?full`) puts fillings on the sheet as Stretch left it (`sheet.show(true, fresh, false)` keeps the sheet's look without the outline). `fill.ts` is pure: the five sprinkles and four pastes, the limits (one paste, `maxSprinkles` kinds of sprinkles, `maxPieces` pieces), `land` (where a sprinkle let go over a point comes to lie, clear of the edge and of other pieces), `fence` (how far inside the sheet's edge each survey cell is, so paste keeps a `margin` clear), and the `Filling` record (paste kind, the spoon's strokes, the pieces) that is part of every snapshot and goes into `Recipe.fillings`. `filling.ts` (`filling`) draws it. Sprinkles are cut-out photos (`public/fill/<kind>.webp`: a row of cells, pieces on top and below them the shadow each threw when photographed), all copied into one canvas texture and drawn as camera-facing quads in one mesh, shadows first, then pieces far to near, with no depth test; a new piece falls from above (petals drift, the rest drop). Paste is dabbed into a canvas picture of the table from above (`smear` uniform); the loaf shader lays a photo of the paste (`smearArt`) over the sheet where the picture is filled and the `fenceMap` allows, with a lit and a shaded edge from the picture's slope, and `fenceShow` draws the margin as faint dashes while the spoon is in hand. `scoop` in `main.ts` is which of the two tools is in hand. The source photos and the scripts that cut them (`cut.py`, `pack.py`) are kept outside the repo.

Until Fold & roll exists, `go` gathers the sheet back into the kneaded ball when Rise starts, and the filling is left behind.

## Tests

Tests are plain `.mjs` files using `node:test` that import the `.ts` sources directly through Node's type stripping. Consequences:

- A source module that tests import (and everything it imports) must use explicit `.ts` extensions in relative imports, e.g. `import { floor } from './loaf.ts'` (`tsconfig` allows this). `main.ts` and the view modules use extensionless imports and can't be loaded by the tests.
- Tests run without a DOM. They stub globals such as `innerWidth`/`innerHeight` that `sculpt` reads.
- Mesh positions are float32, so compare against `Math.fround(floor)` rather than `floor`.
- Rise, bake and stage logic live in `main.ts` alongside DOM code, so they have no unit tests; `proof.ts`'s pure helpers, `sheet.ts` and `fill.ts` are tested.

## Other folders

`backup-older-version/` is a self-contained snapshot of an earlier version of the game, kept for comparison. It has its own package.json and is not built, tested or deployed. Don't edit it or import from it unless asked.
