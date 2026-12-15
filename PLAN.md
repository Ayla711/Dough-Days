# Dough Days · Development plan

Build a quiet, English-language baking studio where a first-time visitor can put a dent in soft dough immediately. A visitor can complete every stage with a mouse, including after declining the camera. The primary measure of success is how closely the surface follows a finger and settles after release.

## Architecture and decisions

- Use a static Vite and TypeScript app with Three.js, a small HTML control layer, and no server-side processing. Bundle fonts, the hand model and WebAssembly locally. Target current desktop Chrome and Safari on recent MacBooks.
- Use a painted kitchen environment with a fixed perspective. Layer a real, editable mesh, soft shadows, animated props and particles over it. Orbit the dough within this composition. This keeps the working area stable and reduces GPU cost.
- Keep the first visit playable. Explain camera privacy before requesting permission, start only on an explicit click, and offer immediate mouse guidance. On a phone, offer touch controls and explain that hand tracking needs a desktop.
- Prefer a surface raycast over inferred absolute hand depth. Use relative palm size only for a deliberate push. Run inference on a worker with a single frame in flight. If tracking fails, drop the camera stream and preserve the current dough.
- Save stage snapshots in memory so stepping back reverses proofing, seasoning or baking without losing earlier shaping. Save the final picture locally without controls or camera imagery.

## Milestones and browser checks

1. **Kitchen and mesh.** Set the camera, warm light, flour, contact shadow and a flattened, subtly irregular 10–20k vertex sphere. Check the work area in a desktop browser with both starting shapes.
2. **Sculpting.** Separate the target shape from the displayed spring response. Implement pressure with a raised rim, anchored pulling, local Laplacian smoothing, and wide flattening. Constrain the floor and limit stretching. Check drags, modifiers, rotation and release before adding camera input.
3. **Tracking.** Mirror the video and map up to two sets of 21 filtered landmarks to the scene. Overlay skeletons and render fingertip cursors. Verify local model startup, stream teardown and camera denial.
4. **Gestures.** Add pinch hysteresis and debounced poses. Map point, pinch, fist, approaching open palm, paired pinch and paired open-hand rotation. Exercise transitions using repeatable landmark sequences. Reserve final threshold tuning for a physical camera.
5. **Recipe.** Connect kneading, a short covered rise, cinnamon and butter painting, a glowing oven, a steaming result, screenshot and restart. Test the whole journey with the camera disabled and check backtracking.
6. **Atmosphere and guidance.** Add airborne flour, changing light, steam, opt-in synthesized sound, contextual controls and collapsible help. Check focus, readability, reduced motion and small screens.
7. **Release.** Type-check and build the static bundle, repeat interaction tests on the build, document deployment and note any hardware checks still needed.

## Release checks

Aim for 60 Hz rendering and up to 30 Hz tracking independently. Verify frame pacing and perceived lag on a recent MacBook in both browsers with one hand, two hands and low light. Check that no mesh point drops through the counter, the baked color changes progressively, and a saved picture contains only the kitchen and the finished bake. Full soft-body physics, cutting, joining, accounts, multiplayer, cloud storage and model export are outside this release.
