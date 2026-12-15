# Gesture Baking Studio

A small, calm browser toy: knead a soft lump of 3D dough with your hands in front of a webcam, let it rise,
dust it with cinnamon, rub on butter and bake it golden. No backend — everything runs in the page.

- **Stack:** Vite 8 · TypeScript · three.js 0.187 · MediaPipe Hand Landmarker (`@mediapipe/tasks-vision` 1.4)
- **Privacy:** camera frames are processed on your computer and never uploaded.
- **Language:** English by default; the `中文` chip in the top-right switches to Chinese (remembered per browser).

## Run locally

```bash
npm install
npm run dev
```

Open the printed `http://localhost:5173` address. Cameras only work on `https://` or `localhost`.
Requires Node 20.19+ (or 22.12+).

## Build and deploy

```bash
npm run build
```

The static site is written to `dist/`. Upload that folder to any static host (GitHub Pages, Netlify, Vercel,
Cloudflare Pages, S3 …). Asset paths are relative, so it also works from a sub-path. The host **must serve HTTPS**,
otherwise the browser refuses camera access and the site stays in mouse mode.

`npm run preview` serves the built site locally to check it.

What is loaded from where:

| Asset | Source |
|---|---|
| MediaPipe WASM runtime | copied from `node_modules` into `public/mediapipe/wasm` on `npm install` (self-hosted) |
| Hand model (`hand_landmarker.task`, ~7.8 MB) | Google's model CDN, fetched once when hands are turned on |

To be fully self-hosted, download the model, put it in `public/models/`, and change `MODEL_URL` in `src/hands.ts`.

## How to play

Knead → Proof → Season → Bake → Enjoy. `Back` (or a finished step dot) returns to an earlier step and restores
the dough as it was then.

### Hand gestures

Your hand slides over the dough surface (a webcam has no real depth); the gesture is what "touches".

| Gesture | How it is detected | Effect |
|---|---|---|
| ☝️ Point | only the index finger is straight | pokes a small dimple |
| 🤏 Pinch | thumb tip meets index tip | grabs the dough and pulls it out; it springs back a little on release |
| 🖐️ Open palm pushed toward the camera | four fingers straight **and** the hand gets bigger than its recent size | presses wide and flattens |
| ✊ Fist | four fingers curled | kneads: light press + smoothing, rounds the shape |
| 🤏🤏 Two pinches moving apart | both hands pinching | stretches the dough along the line between them |
| 🖐️🖐️ Two open hands turning | angle of the line between the hands | rotates the dough |
| Season step: 🤏 pinch over the dough | | sprinkles cinnamon |
| Season step: ☝️ point / ✊ fist | | rubs on butter |

### Mouse / trackpad (always available)

| Input | Effect |
|---|---|
| Drag | press |
| Option (Alt) + drag | pull |
| Shift + drag | smooth |
| Right-drag (or drag off the dough) | orbit the view |
| Scroll | brush size |
| Season step: drag | apply the selected topping (Cinnamon / Butter chips) |

If the camera is missing, declined, or the model fails to load, the site says why and carries on in mouse mode.
Touch screens work like the mouse; phones show a note that gestures need a computer.

## How it works

- `src/dough.ts` — a watertight icosphere (10 242 vertices). Brushes edit a *target* shape; the drawn vertices
  follow it through an under-damped spring, which gives the soft lag and wobble. After every edit the mesh volume is
  measured and nudged back to its rest volume, so pressing makes the dough spread, and proofing/baking simply raise
  the rest volume. A weak global Laplacian pass and a floor clamp keep the mesh free of spikes and above the counter.
- `src/hands.ts` — camera, MediaPipe, One Euro filtering of all landmarks, gesture classification with per-finger
  hysteresis and a 3-frame debounce, and the translucent 3D hand cursor.
- `src/gestures.ts` — ray-casts each hand onto the dough and turns gestures into brush strokes.
- `src/scene.ts` — kitchen, props, oven with noise-driven fire light, camera rig.
- `src/main.ts` — stage flow, mouse input, frame loop. `src/ui.ts` — DOM and both languages.
- `src/particles.ts`, `src/audio.ts` — flour dust / cinnamon / steam, and synthesised sound (off by default).

## Known limits

- **Palm push** relies on the hand's apparent size, the weakest signal a webcam gives. It adapts to a slow baseline,
  so push in a clear motion; holding still for several seconds fades the press. A fist also flattens gradually.
- Hand detection runs on the main thread (GPU delegate, once per camera frame, ~30 Hz). On recent MacBooks it costs
  a few milliseconds; on slow machines the render loop can dip while hands are on.
- Pulling very far makes long thin triangles; the pull distance is capped to keep the surface intact.
- Not in this version: real soft-body physics, cutting or merging dough, accounts, 3D export.

See `PLAN.md` for the development plan.
