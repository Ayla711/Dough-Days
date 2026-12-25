# Dough Days

An English-language 3D baking studio for the browser. Make bread or a muffin, cover it for a short rise, dust it, brush on a glaze and score it, watch the crust brown, then save a photo. Camera use and sound are optional.

## Run locally

Use Node.js 22.13+ or 24 LTS with npm. From the extracted source directory run the following commands.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Use a recent desktop browser with WebGL 2 enabled. For camera access use localhost or HTTPS. Opening index.html directly from disk will not load modules, the WebAssembly runtime, or the hand model correctly.

## Play

The game opens in the full bake: knead, stretch the dough into a sheet, fill it, fold and roll it, let it rise, shape a round or oval loaf, proof it in a basket, dust and score, bake, finish. Quick bake, in the switch at the top of the first step, is the short one (knead, rise, dust and score, bake, finish) and also offers a muffin; your choice is remembered. The curved arrow reverses the last sculpt or topping stroke, and the circular arrow starts fresh. Use the sound button for kneading sounds, oven crackles and the timer bell. Use the question mark for the quick guide.

| Action | Mouse or trackpad | Camera |
| --- | --- | --- |
| Press | Click or drag | Point with the index finger |
| Pull | Hold Option on Mac or Alt on Windows and drag | Pinch the surface with thumb and index finger, then move |
| Smooth | Hold Shift and drag | Gently rub with a closed fist to knead and smooth |
| Roll out a sheet | At Stretch, pick up the pin at bottom left or choose Rolling pin. Drag in any direction. Choose Hands to put it back. | Select Rolling pin and move a closed fist. |
| Flatten | Press across the dough | Spread all fingers and move the palm toward the camera |
| Stretch | Pull opposite sides in turn | Pinch at two points and move the hands apart |
| Turn | Right-drag, or drag normally after baking | Rotate the line between two open palms |
| Dust & score | Pick Dust, Glaze or Score, choose a powder or glaze, and drag. With Score, each drag across the dough is one cut (up to five) | Pick the tool, then pinch or point over the surface |

Enable the camera and allow video when prompted. Move your hands into the light until their outlines appear. The view is mirrored. Use the colored cursor to find the surface, then point to try a dent. Use the preview chevron to hide the preview. Select Camera on to stop capture. You can use the mouse even with the camera on. Phones support touch dragging for the main flow. Use a computer for hand tracking and modifier keys.

The rise takes about 6.5 seconds and the oven takes about 8.5 seconds. Earlier steps are clickable. Returning to one restores that step and discards subsequent changes. Save photo downloads a PNG of the scene with no controls or camera preview. Shapes live only in the current tab.

In a full bake, each solid filling keeps its own position and size from folding through shaping and both rises. The simulation estimates motion from dough expansion, gravity, drag and contact between pieces. Density and viscosity are tuned for play. Spreads follow the folded sheet. A cut reveals only the fillings it crosses, with the same pattern on the two matching faces.

## First visit

The first time the game opens, a welcome card says what you will make. Choose **Show me how** for tips, or **No tips, thanks** to bake without them.

With tips on, a small card appears the first time you reach each step. It names the step's main move, shows it on a small looping drawing and lists the step's moves: mouse moves, or hand moves when the camera is on. The card goes away once you have made the move, when you press **Got it** or when you leave the step. **No more tips** turns them all off. To bring them back, open the menu, choose **How to play**, then **Show the tips again**.

The first time you enable the camera, a short lesson asks you to show one hand and then, at Knead, to press the dough with it. **Skip** ends the lesson and **Use mouse instead** turns the camera off.

An opening film is prepared but stays off until its pictures are delivered. Add `?intro` to the address to preview it with stand-in pictures. Skip, Escape, Enter or Space ends it. With less motion requested by the system, each shot is shown as a still. Add `?tour=off` to the address to open straight into the game with no card and no tips. What you have seen is stored locally if the browser allows it.

## Slice and spread

At Finish, select **Cut it** and drag across the bake. Repeat for parallel slices, then select **Add toppings**. The fifth cut does this automatically. Tap any piece in the back row or choose its number to bring it forward, cut side up. Drag a spread or fruit across the flat slice. Each slice keeps its own toppings when you switch. Choose **Clear this slice** in the slice menu to start over on just that piece. **Whole again** clears all cuts and toppings.

The filling menu includes pistachios and golden raisins. Lemon curd, peanut butter, pistachio cream and blueberry jam are available both inside the dough and on a cut slice. Fresh toppings include strawberry, blueberry, banana, fig and kiwi.

**Plate up** starts with the topped pieces, or all slices if none have toppings. Open the slice menu to add or remove pieces. Try Offset, Fan or Rows from the layout menu, drag pieces into place and turn one with the arrows or Shift-drag. **Edit** brings the selected piece back for toppings.

Choose **Garnish** to place mint, blueberries, strawberries or figs in the open spaces on the plate. Tap a garnish to remove it. Fruit in front of the crust stays visible. Drag a slice onto a garnish and the slice rests on it. Select **Done** to return to arranging.

Choose **Eat** and tap either end of a slice to start. Each tap takes a small bite, including the spread and fruit. Tap an exposed garnish to eat it separately. Use the undo arrow to put back the last bite, or **Back to plate** to restore the whole arrangement for a photo or sharing.

**Share** previews a photo without controls or camera input. The same option is available in the camera menu and My Bakery. Choose a destination in the system share sheet, copy the image on supported browsers, or save a PNG. The game does not upload photos.

## Kitchen scene

Select the month and weather button at the top left. Auto follows your device’s calendar. Picking a month turns Auto off. Each month has its own kitchen. February has heart biscuits, May has strawberries under wisteria, July has lakeside blueberries, and August has peaches. January, March, June and September keep the original seasonal scenes. The holiday scenes are fixed to April (Easter), October (Halloween), November (Thanksgiving) and December (Christmas).

The kitchens use the same camera framing across months. Each backdrop is shown at its native proportions with one shared cover crop. A single rolling pin rests at the lower left across seasons.

The weather is independent of the month. Choose Sunny for the original image, Cloudy for diffuse window light, or Rainy or Snowy for precipitation outside. Reduced motion keeps rain and snow still. Choices are stored locally if the browser allows it. The oven still takes over during baking.

## Privacy and fallback

The app requests video only after you choose Enable camera. It never requests microphone access. The worker receives image frames in memory. The app sends no images or landmarks to a server. Model assets and fonts are served from the same site. A denied request, missing camera, worker failure or model timeout returns you to mouse input. If the preview host restricts camera access, use the site in a standalone HTTPS tab or run locally.

## Build and deploy

```sh
npm test
npm run build
npm run preview
```

The build type-checks the source and creates a static dist directory. For the ready-built archive, extract it and serve its contents directly. For example, run the following command from the directory containing the built index.html.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://localhost:4173/. For deployment, publish the contents of dist to an HTTPS static host. Keep all asset paths intact, including wasm, assets, licenses and hand_landmarker.task. Serve .js files as JavaScript and .wasm files as application/wasm. When using a subdirectory, keep its trailing slash. No API keys or backend are required.

## Implementation and validation

- Vite, TypeScript and Three.js render the editable 14,442-vertex surface, shadow layers, rising bowl and cloth. Custom shaders shade the porous dough, seasoning and changing crust. The kitchen and oven use generated background art. The adjustable view turns the bake against the fixed backdrop.
- The sculpting code applies smooth local displacement and a compensating rim, bounded pulling, neighbor averaging, a floor constraint and a damped spring. This is an approximation. Extreme repeated folds can compress the mesh. Use Undo or Shift-drag to smooth them out.
- MediaPipe Hand Landmarker runs on a module worker with one frame in flight. Up to two sets of 21 points use motion-adaptive filtering and debounced poses. Pinching uses separate entry and release thresholds. Both hands follow the surface without requiring a depth camera.
- The test suite checks pose transitions, rotation across the angle boundary, paired pulling, the pressure rim and floor constraints. Browser testing used Chromium and simulated camera sources. Live hand feel, sustained 60 Hz rendering and 30 Hz tracking, and Safari on Mac hardware still need physical-device verification.

## Assets and references

The project includes the MediaPipe [hand landmark model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) and the module WebAssembly files from the locked tasks-vision release. When upgrading, refresh the two vision_wasm_module_internal files in public/wasm from the installed package. The official [Hand Landmarker guide](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) and [Three.js documentation](https://threejs.org/docs/pages/WebGLRenderer.html) cover the APIs. Third-party notices for MediaPipe, Three.js, Lucide, Fraunces, Nunito and Caveat are in public/licenses. See PLAN.md for the implementation sequence.
