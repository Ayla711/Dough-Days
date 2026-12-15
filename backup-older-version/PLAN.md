# Gesture Baking Studio — Development Plan

Refined from `baking-studio-spec.md`. The one success criterion: **move a hand, the dough gives softly.**
Looks come second, feature count last.

## Stack (verified 2026-12-15)

| Piece | Version | Notes |
|---|---|---|
| Vite | 8.4 | static build, `base: './'` so it deploys to any sub-path |
| TypeScript | 7.0 | strict |
| three | 0.187 | `PCFSoftShadowMap` was removed in this line → use `PCFShadowMap` |
| @mediapipe/tasks-vision | 1.4.0 | `HandLandmarker`, `runningMode: 'VIDEO'`, `numHands: 2`, result field `handedness` (`handednesses` is deprecated) |

UI is plain HTML/CSS. Interface language: **English by default**, 中文 toggle.
No web fonts, no analytics — the only network request at runtime is the hand model file.

## Architecture

```
src/
  main.ts       app loop, stage flow, mouse input, wiring
  scene.ts      renderer, camera rig, lights, counter, props, oven, bowl/cloth
  dough.ts      icosphere mesh, brushes, spring dynamics, volume keeping, colours
  hands.ts      camera, MediaPipe, One Euro filter, gesture classifier, 3D hand cursor
  gestures.ts   maps hand state → dough brushes (per stage)
  particles.ts  flour dust, cinnamon, steam
  audio.ts      synthesised sounds (off by default)
  ui.ts         DOM, i18n, onboarding, hint card
```

## Key design decisions

### Dough (spec §3.1)
- Own icosphere builder (10 242 shared vertices, 20 480 triangles) — guarantees a watertight indexed mesh, which
  Laplacian smoothing needs. Bottom is clamped to the counter (`y ≥ 0`).
- **Two position buffers.** Brushes edit a *target* shape; the *drawn* vertices chase it through a per-vertex
  under-damped spring. That one mechanism supplies the delay, the wobble and the rebound.
- Brushes: press (push along the surface normal + ring bulge that returns ~85 % of displaced volume),
  pull (grab a falloff region, drag it, relax 18 % on release), smooth (Laplacian), flatten (squash Y, widen XZ),
  stretch (two-hand, along an axis).
- **Global volume keeping**: after every edit the mesh volume is measured and the dough is rescaled about its base
  toward the rest volume. Pressing therefore makes the dough spread, and proofing/baking are just
  "raise the rest volume".
- Safety: front-facing-only brush weights, a weak global smooth on every edit, floor clamp, capped pull distance.

### Hands (spec §3.2)
- No depth from the webcam, so the hand **slides on the dough surface**: the control point of the hand is
  ray-cast into the scene and the gesture is the "pen down" switch.
- One Euro filter on all 21 landmarks (image + world), finger-curl from world landmarks, per-finger and per-pinch
  hysteresis, plus a 3-frame debounce before a gesture switches.
- "Palm pushes toward the camera" is measured against a slowly adapting baseline of the hand's apparent size.
- Tracking runs on the video-frame callback (~30 Hz, GPU delegate), decoupled from the 60 fps render loop.
- Mouse fallback is a first-class path: drag = press, ⌥ = pull, ⇧ = smooth, right-drag = orbit, wheel = brush size.

### Flow (spec §4)
Knead → Proof → Season → Bake → Enjoy. A snapshot of the dough is stored on entering each stage, so
"Back" always restores what you had.

## Phases (each one is run in the browser before the next starts)

1. **Scene** — counter, wall + window, props, oven with flickering glow, dough at rest.
2. **Mouse sculpting** — three brushes, spring feel, volume keeping, brush ring.
3. **Hand tracking** — camera preview with skeleton, filtering, 3D hand cursor, failure → mouse mode with reason.
4. **Gesture sculpting** — gesture table, thresholds, two-hand stretch / rotate.
5. **Flow** — proof (bowl + cloth), season (cinnamon, butter), bake (oven camera, colour ramp), finish (steam, screenshot).
6. **Atmosphere** — flour dust, steam, onboarding, hint card, sound.
7. **Polish** — resize, mobile notice, README.

## Known risks → fallbacks

| Risk | Handling |
|---|---|
| Palm-press depends on apparent hand size, the weakest signal | adaptive baseline + hysteresis; a fist also presses, so the dough can always be flattened another way |
| Fist vs pinch confusion (thumb rests near the index) | fist is tested first and requires the index finger to be clearly curled |
| MediaPipe blocks the main thread while detecting | GPU delegate, one detection per video frame; the render loop never waits on it |
| Model CDN unreachable / camera denied | automatic mouse mode with the reason shown |

## Not in v1
Real soft-body or fluid physics, accounts/cloud saves, cutting or merging dough, 3D export.
