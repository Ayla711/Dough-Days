# Codex handoff: opening CG and onboarding renders

2026-12-25 · for Ayla, written by Claude · provisional until checked against v14

Files beside this document: `storyboard.png`, `camera-paths.png`, `onboarding-flow.png`, `ref-game-knead-view.jpg`.

## Summary

The opening CG is the game’s onboarding: a film of about 47 seconds, rendered from the 3D kitchen scene, that shows a new player the kitchen, the tools and every step of a bake, then hands over to the live game (Ayla, 2026-12-25). It has 14 shots in three acts. Codex renders them. The web player that shows them is on branch `claude/project-thread-tc3ebp` of `Ayla711/Dough-Days` and stays off until the files arrive.

It also needs two models that already exist in the scene, the bread knife and the butter knife, as standalone files, so that the player can pick them up to cut and to spread.

**Division of work (Ayla, 2026-12-23).** 3D modelling and rendering belong to Codex only. Claude builds the web page and the onboarding flow and wrote this plan. Claude does not edit, rebuild, commit or push any 3D file.

**Every camera value here is provisional.** The shots were planned from three preview screenshots (a view B frame, the 09/10 bread comparison and the 12/13 jar comparison), not from the verified v14 scene. The local `Dough-Days.glb` of 2026-12-22 21:05 is an old scene and was not used as a source of truth. Where a number and a shot’s “in frame” description disagree in v14, the description wins. Report the camera actually used.

**Order of work for Codex**

1. Verify the workspace before rendering anything (Verify first).
2. Make the new scene states, render the 14 shots and export the two knife models (both required).
3. If time is short, follow the order of priority under Renders needed.
4. Hand back the files with the short report listed under Delivery.

## Verify first

None of the items below has been checked independently. They come from Ayla’s summary of the “bread baking” session, written 2026-12-23, when the cloud workspace could not be opened. Confirm each one before rendering and put the result in the hand-back report.

| # | Check | What the session reported | Record in the report |
| --- | --- | --- | --- |
| 1 | Which scene is really the latest | The last round was version 14: bouquet rebuilt (20 flowers, stems joined to the calyxes, wrap paper re-laid) and butter edge lines added. The workspace (`/workspace`, then `work/kitchen-studio`, with version directories, `build.py`, `audit.py`) became unreachable at the usage limit, and the v14 preview link returned 503. The only local copy is `Dough-Days.glb` dated 2026-12-22 21:05, an older scene. | Path, version and timestamp of the newest scene source (Blender file, GLB, `scene.json`). Never overwrite newer work with the 12-22 GLB. |
| 2 | The failed command | One command in the last batch ended with exit code -1 while the offline rotation preview and the download pack were being verified. Logs named in the session: `tests/offline14.log`, `tests/v14shots.log`. Scripts: `prepare-preview.sh`, `verify-pack.sh`. | Which command failed, why, and its result when run again. Packaging and tests do not count as passed until then. |
| 3 | The offline pack | The v14 offline rotation preview and download pack were never confirmed. Version 13 reported Blender file, GLB and offline pack updated together. | Whether the v14 pack opens offline, what it contains, and that it matches the v14 scene. |
| 4 | The v14 visual points | Bouquet: front end rests on the wood, the tie rests on the gingham cloth, no petals pass through leaves or paper. Butter: top, cut face and base lines drawn, the cut-face line still visible from the other side. Bread and glass jars unchanged. | Pass or fail for each point, checked in the rotating 3D view. |
| 5 | Repository state | The last log shows `../../Dough-Days/dist/kitchen-3d` as a symlink into `/workspace`, and `PLAN.md` as modified. Ayla asked for the finished 3D work to be committed and pushed to their GitHub; that has not happened. | Real path behind the symlink, repo root, branch, `git status`, ignore rules, large files. Commit only verified files that are really inside the repo. This commit is Codex’s; Claude will not commit 3D files. |
| 6 | Cameras and layout, needed to finalise this plan | The preview has five view tabs: 全景 (panorama), 平面 (plan), A 俯视 (top-down), B 斜俯视 (oblique), 光路 (light path). Files named in the session: `studio/Kitchen.html`, `index.html`, `studio.js`, `ink.html`, `scene.json`. | For views A and B: camera position, target, lens or field of view. Scene units and axes. Where window, sink, bowl, jars, butter, bouquet and rolling pin stand on the worktop. Which scene states exist (dough in bowl, bread on board, plated). |

## Opening film storyboard

The film is the onboarding. It runs 46.5 seconds in three acts: the kitchen, the bake step by step, and the hand-over to the player. Each shot of the second act shows one step of the game, with the dough in that step’s state and the tool the step uses, and carries the step’s name and its move as web text. Only the camera moves: nothing in the scene is animated and the key light stays fixed. Shots dissolve into each other over 0.6 s, and the last one dissolves into the live game at its first step, Knead. The player can skip at any time.

**Act 1, the kitchen (0.0 to 10.5 s)**

1. **s01 Window light, 3.5 s.** Opens on the upper window, bright and quiet, seen from low over the counter. The camera tilts down to the sill and the sunlit worktop, where the window bars lay bands of shadow across the wood. Web text: the title “Dough Days”.
2. **s02 Along the counter, 4.0 s.** A low tracking shot, a hand’s height above the wood, travelling from the window side toward the middle of the counter. The sugar and salt jars and the butter slide past. It ends as the green bowl comes into frame, with the daisy bouquet on its gingham cloth behind it. Web text: “A small kitchen and a slow morning.”
3. **s03 The tools, 3.0 s.** A glide from above over the tools lying on the worktop: the rolling pin, the bread knife and the butter knife. Web text: “Pick up the tools as you go.”

**Act 2, the bake (10.5 to 42.0 s)**

4. **s04 Knead, 3.0 s.** The dough as a bare ball on the floured worktop, three-quarter view from the side view B looks from, slow push in. Web text: “Knead. Press and pull the dough into shape.”
5. **s05 Stretch, 3.0 s.** From straight above: the dough rolled into a sheet, the rolling pin lying across it. Web text: “Stretch. Roll it into a sheet.”
6. **s06 Fill, 3.0 s.** From above and closer: jam spread over the sheet and dried cranberries scattered on it, the jar and spoon at the edge. The cranberries match the ones in the cut loaf of s12. Web text: “Fill. Spread and sprinkle what you like.”
7. **s07 Fold and roll, 3.0 s.** Low, from the end of the roll: the sheet rolled up most of the way, its spiral toward the camera. Web text: “Fold and roll. Fold it like a letter, then roll it up.”
8. **s08 Rise, 3.0 s.** The dough domed in the green bowl, as in view B. Web text: “Rise. Let it rest.”
9. **s09 Shape and proof, 3.0 s.** The tightened round loaf resting seam up in a floured cane basket. Web text: “Shape and proof. Draw it tight, then rest it in the basket.”
10. **s10 Dust and score, 3.0 s.** A steep view of the floured loaf with three cuts across its top. Web text: “Dust and score. Flour it and cut the top.”
11. **s11 Bake, 3.5 s.** A low view of the whole baked loaf, golden, its cuts opened. Web text: “Bake. Watch it rise and brown.”
12. **s12 Slice, 3.5 s.** The loaf cut on the walnut board, cut face toward the camera, the bread knife in front; push in on the crumb. Web text: “Slice. Pick up the bread knife.”
13. **s13 Top and serve, 3.5 s.** Slices on the plate with butter and jam, the butter knife resting on the plate’s edge. Web text: “Top it. Pick up the butter knife.”

**Act 3, your turn (42.0 to 46.5 s)**

14. **s14 Your turn, 4.5 s.** The bare ball of dough again. The camera swings round to the front of the counter, rises a little and pulls back until it sits where the game’s camera sits: front on, 31° down, dough in the middle. It comes to rest and the live game fades in over it. Web text: “Your turn. Use the mouse, or turn on the camera and bake with your hands.”

The web player also shows a small step chip on the Act 2 shots, using the game’s own step numbers: s04 is 01 Knead, s05 is 02 Stretch, s06 is 03 Fill, s07 is 04 Fold & roll, s08 is 05 Rise, s09 is 06 Shape and 07 Proof, s10 is 08 Dust & score, s11 is 09 Bake, and s12 and s13 are 10 Finish. Like the title and the captions it is web text, so no render carries it.

![Fourteen shots: the kitchen, the bake step by step, then your turn](storyboard.png)

*Fourteen shots: the kitchen, the bake step by step, then your turn (storyboard · 14 shots in three acts, end frames)*

The sketches show the end framing of each shot, not the look. Dough and bread are drawn in the accent colour. A dashed frame means the shot needs a scene state that does not exist yet.

**Scene states.** The film needs eleven states of the scene. Four were seen in the previews or reported by the session; seven are new modelling for Codex. If a new state cannot be made in this round, leave its shot out and say so. The web player leaves out a shot whose film is missing, so the film still runs without it.

| State | Used by | Exists | What it shows |
| --- | --- | --- | --- |
| Kitchen at rest | s01, s02, s03 | Seen in view B. The two knives were reported made on 2026-12-25 | Counter, window, jars, butter, bouquet, green bowl with dough; rolling pin, bread knife and butter knife lying on the worktop |
| Dough ball | s04, s14 | New | A bare ball of dough, about 24 cm across, in the middle of the floured worktop, with no bowl round it. This is how Knead starts in the game |
| Sheet | s05 | New | The dough rolled into a rounded sheet of about 40 by 30 cm, the rolling pin lying across one end |
| Filled sheet | s06 | New | The sheet with jam spread to about 2 cm from its edge and dried cranberries scattered on it; jam jar and spoon beside it |
| Roll | s07 | New | The filled sheet rolled up three quarters of the way, the spiral showing at the roll’s end |
| Dough in bowl | s08 | Seen in view B | Risen dough domed above the rim of the green bowl |
| Loaf in basket | s09 | New | A round loaf lying seam up in a floured cane basket |
| Scored loaf | s10 | New | The raw round loaf on the worktop, dusted with flour, three cuts across the top |
| Baked loaf | s11 | New: the cut loaf of version 10 before it was cut | The whole baked round loaf on the walnut board |
| Cut loaf on the board | s12 | Seen in the 09/10 comparison | Half the loaf and a slice on the walnut board, the bread knife in front |
| Plated slices | s13 | Reported by the session, not seen | Slices on the plate, the rest of the loaf on the board at the side; the butter knife added on the plate’s edge |

## Shot and camera table

All values are provisional and must be rechecked against v14. Each camera is given relative to its anchor, not in scene coordinates, because the scene’s axes and units are unverified (check 6).

- **Height** is above the worktop surface. **Distance** is the straight line from camera to anchor.
- **Azimuth** 0° means the camera is straight in front of the anchor and looks at the backsplash, as the game’s camera does. Positive means swung to the viewer’s right, the side view B looks from (view B reads as about +25°, tilted 35° to 40° down).
- **Tilt** is negative when looking down.
- **Lens** is the full-frame equivalent: 35 mm is about 54° across, 50 mm about 40°, 60 mm about 33°, 85 mm about 24°.
- Centimetres assume a bowl rim of about 26 cm and a dough ball of about 24 cm. Scale them to the real scene. The “in frame” column outranks every number.
- **Film length** is the screen time, plus a 0.6 s lead-in for every shot after s01 (played under the dissolve from the shot before), plus a 0.6 s tail for every shot (played under the dissolve to the next shot or to the game). 30 frames a second. Every move eases in and out.

| Shot | Screen time | Film length | Camera at start | Camera at end | Move | In frame |
| --- | --- | --- | --- | --- | --- | --- |
| s01 Window light | 0.0 to 3.5 s | 4.1 s, 123 frames | Anchor: centre of the window glass. Azimuth -20°, height 22 cm, distance 110 cm, tilt +20° (up), 35 mm | Anchor: centre of the sill. Azimuth -20°, height 24 cm, distance 118 cm, tilt -6°, 35 mm | Tilt down 26° with a slight pull back | Start: upper window and wall, glass bright. End: sill on the upper third line, sunlit worktop with bar shadows below it. No hard edges behind the title |
| s02 Along the counter | 3.5 to 7.5 s | 5.2 s, 156 frames | Anchor: the jars, or whichever small props stand nearest the window. Height 12 cm, 45 cm in front of the props, azimuth 0°, tilt -8°, 50 mm, focus on the props | Same height, tilt, heading and lens, 60 to 70 cm further along the counter toward the bowl | Sideways truck parallel to the backsplash, even speed through the middle | Jars and butter dish pass through; low sun across the wood grain. At the end the green bowl enters at the leading edge of the frame, with the bouquet and gingham cloth behind it |
| s03 The tools | 7.5 to 10.5 s | 4.2 s, 126 frames | Anchor: the middle of the three tools. Azimuth +10°, tilt -70°, distance 80 cm, 50 mm | Same angles and distance, 25 cm further along the tools | Glide along the tools | Rolling pin, bread knife and butter knife on the wood with their shadows, each whole in frame at some moment. If the knives lie far from the pin in v14, lay them beside it for this shot |
| s04 Knead | 10.5 to 13.5 s | 4.2 s, 126 frames | Anchor: dough centre. Azimuth +25°, tilt -35°, distance 105 cm, 60 mm. Dough 38% of the frame’s width | Same angles, distance 88 cm. Dough 45% of the frame’s width, its centre 45% down the frame | Straight push in | The bare dough ball on floured wood, flour dust, raking light |
| s05 Stretch | 13.5 to 16.5 s | 4.2 s, 126 frames | Anchor: centre of the sheet. Straight down (tilt -90°), distance 120 cm, 50 mm, the rolling pin on a diagonal of the frame | Same, turned 8° about the vertical and 10% closer | Slow turn and push in | The sheet about 60% of the frame’s width, the rolling pin across it, flour on the wood round it |
| s06 Fill | 16.5 to 19.5 s | 4.2 s, 126 frames | Anchor: centre of the filled sheet. Azimuth 0°, tilt -75°, distance 80 cm, 60 mm, framed on the sheet’s left half | Same angles and distance, 20 cm to the right | Drift across the filling | Jam, cranberries, the clean margin at the sheet’s edge, jar and spoon at the frame’s edge |
| s07 Fold and roll | 19.5 to 22.5 s | 4.2 s, 126 frames | Anchor: the spiral end of the roll. Azimuth +60°, height 14 cm, distance 60 cm, tilt -12°, 60 mm | Azimuth +45°, same height, distance and tilt | Arc of 15° toward the front | The spiral sharp in the foreground, the roll running away from the camera, the unrolled part of the sheet in front of it |
| s08 Rise | 22.5 to 25.5 s | 4.2 s, 126 frames | Anchor: bowl centre. Azimuth +25°, tilt -38°, distance 110 cm, 50 mm | Azimuth +25°, tilt -42°, distance 100 cm | Slight rise and push in | The view B frame: bowl about 45% of the frame’s width, dough domed above its rim, bouquet behind |
| s09 Shape and proof | 25.5 to 28.5 s | 4.2 s, 126 frames | Anchor: basket centre. Azimuth -20°, tilt -40°, distance 95 cm, 60 mm | Azimuth -5°, same tilt and distance | Arc of 15° | Basket about 45% of the frame’s width, loaf seam up, cane rings and flour |
| s10 Dust and score | 28.5 to 31.5 s | 4.2 s, 126 frames | Anchor: loaf centre. Azimuth +15°, tilt -55°, distance 100 cm, 60 mm | Same angles, distance 85 cm | Straight push in | The floured top of the loaf with its three cuts, a ring of flour on the wood |
| s11 Bake | 31.5 to 35.0 s | 4.7 s, 141 frames | Anchor: baked loaf centre. Azimuth -30°, height 16 cm, distance 75 cm, tilt -10°, 60 mm | Azimuth -15°, same height, distance and tilt | Low arc of 15° | The loaf’s height, its crust and opened cuts, window light on its far side |
| s12 Slice | 35.0 to 38.5 s | 4.7 s, 141 frames | Anchor: centre of the cut face. Azimuth +20°, tilt -22°, distance 95 cm, 60 mm | Same angles, distance 70 cm | Push in on the crumb | The cut loaf on the walnut board, cut face to the camera, bread knife in front, as in the 09/10 comparison frame |
| s13 Top and serve | 38.5 to 42.0 s | 4.7 s, 141 frames | Anchor: plate centre. Azimuth +10°, tilt -40°, distance 100 cm, 60 mm | Same angles and distance, 15 cm to the left | Sideways slide | The plate with spread slices, the butter knife on its rim, the rest of the loaf on the board at the frame’s edge |
| s14 Your turn | 42.0 to 46.5 s | 5.7 s, 171 frames | Anchor: dough centre. Azimuth +25°, tilt -35°, distance 126 cm, 85 mm. Dough 45% of the frame’s width | Azimuth 0°, tilt -31°, distance about 177 cm, 85 mm or longer (orthographic is fine). Dough 32% of the frame’s width, its centre 50% across and 48% down; worktop’s back edge 25% from the top | Arc 25° round the dough to the front while rising and pulling back. At rest for the last 1.0 s (30 frames) | End: the game’s view. The bare dough ball centred on floured wood, the worktop’s back edge, wall and window above. No prop within the middle 60% of the width at the dough’s height |

![The camera travels from the window side to the front of the dough](camera-paths.png)

*The camera travels from the window side to the front of the dough (camera paths · plan view, provisional layout)*

Dots are where a shot’s camera starts and arrows show where it goes. s01 stays in place and only tilts. The ten step shots, s04 to s13, all work close round the middle of the worktop, where each scene state is laid. s14 ends on the line the game’s camera looks along.

**The game’s camera, for the last frame of s14.** It is orthographic, at (0, 5.15, 8.57) looking at the origin, in game units where the dough ball is about 3.1 across: 31.0° down, no yaw. At 1920 x 1080 the ball spans 32% of the width and sits at 50% across, 48% down; the worktop’s back edge is 25% from the top. The game’s kitchen is a painted backdrop that changes with the month and is lit from the back left, so the film cannot match it exactly: match the dough’s size and place, and leave the scene’s light as it is. A screenshot of the game at this view comes with this document as `ref-game-knead-view.jpg` (1920 x 1080, December backdrop).

**Framing rules for all shots.** The player shows each shot 16:9 and crops it to cover the screen, so a wide screen loses about a quarter of the height and a 4:3 screen a quarter of the width. Keep what matters inside the middle 60% of the width and 70% of the height. Web text sits over the picture: the title centred 36% from the top in s01, a caption centred near the bottom of every shot, a small step label above the caption in s04 to s13, and a Skip button at the bottom right throughout. Keep the bottom 22% of every frame calm. Keep those areas free of busy detail.

## Renders needed

Fourteen films and their posters are required. The names are fixed, because the web player loads the files by these names from `public/intro/` of `Ayla711/Dough-Days`. All fourteen films together should stay under about 8 MB, so that the opening never holds up the game.

| Priority | File | What it shows | Size and format |
| --- | --- | --- | --- |
| Required | `public/intro/s01.mp4` to `s14.mp4` | One film per shot, with the frame count given in the shot table | 1920 x 1080, 30 fps, H.264 (yuv420p, faststart), no audio track. About 550 KB a shot on average, 8 MB for all fourteen |
| Required | `public/intro/s01.webp` to `s14.webp` | Poster of each film: its last frame. Shown while a film is still loading, and in place of the film when the player’s system asks for reduced motion | 1920 x 1080, WebP quality 80 |

**Order of work if time or credits run short**

1. s01, s02 and s14, with the dough ball state. They open and close the film.
2. The shots whose scene states already exist: s03, s08, s12 and s13. Add s04, which needs only the dough ball from step 1.
3. The remaining step shots, in this order: s11, s10, s05, s06, s07, s09.

**The lean cut.** Steps 1 and 2 alone give a film of eight shots and 28 seconds: s01, s02, s03, s04, s08, s12, s13, s14. It still shows the kitchen, the tools, the dough, both knives and the hand-over. If even the dough ball is out of reach, s04 is dropped and s14 uses the dough-in-bowl state; the bowl then disappears in the last dissolve, which is acceptable.

**Rules for every render**

- Render from the verified v14 scene, with the same ink lines and shading as its preview.
- Clean frames only: no view tabs, version badges, compare slider, cursor or text. Title and caption are added by the web page.
- Fixed key light, nothing animated in the scene, full 16:9 frame without letterbox, sRGB.
- Ink lines and wood-grain strokes can flicker when the camera moves. Render at 3840 x 2160 and scale down, or check each film for line crawl another way before delivery.

```
ffmpeg -framerate 30 -i frames/s01/%04d.png -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart -an public/intro/s01.mp4
cwebp -q 80 frames/s01/0123.png -o public/intro/s01.webp
```

Raise or lower `-crf` until the fourteen films fit the 8 MB. If the ink lines break up at that size, say so in the report instead of shrinking the picture.

**If not every shot can be a film.** A shot can be delivered as one still instead: 3840 x 2160, WebP quality 80, under about 700 KB, under the name of its poster (`s05.webp` and so on) and with no `.mp4`, rendered at the shot’s end camera with the lens widened by a quarter. Name the stills in the report. The player leaves out a shot that has no film, so a still does not appear until the web side adds a 2D pan and zoom for it, which it does once the report names the stills. Films are preferred for that reason. The step shots s03 to s13 suit a still best, because their moves are small. s02 and s14 depend on parallax, so keep those two as films.

## Models needed: bread knife and spreading knife

The game needs the bread knife and the butter knife from the 3D scene as two standalone model files. Ayla wants cutting the bake and spreading on the slices done with a tool the player picks up, the way the rolling pin already works at the Stretch step (Ayla, 2026-12-25). Codex has modelled both knives; the web side builds the picking up, cutting and spreading once the files arrive.

**The pattern they follow.** The rolling pin is `public/props/rolling-pin.glb`: 0.89 MB, one mesh of 9,343 vertices, one material whose base colour, metallic-roughness and normal textures are embedded as WebP. It is in metres at real size (45 cm long, 6.4 cm thick), lies along X and rests on Y = 0. The game loads it with three.js, draws it in real time with the game’s own window light and makes its shadow from the model’s outline.

| Item | What the web side needs |
| --- | --- |
| Files | `public/props/bread-knife.glb` and `public/props/spreading-knife.glb`, one knife per file |
| Format | glTF 2.0 binary with textures embedded (WebP with `EXT_texture_webp`, PNG or JPEG). No cameras, lights or animation. No Draco or meshopt compression: the game’s loader has no decoder set up |
| Units and size | Metres, at the size modelled in the scene |
| Pose | Lying flat on its side, as it rests on a table. Y up, lowest point at Y = 0. Long axis along X with the handle toward -X and the tip toward +X. Cutting edge toward +Z. Origin at the middle of its length and width |
| Geometry | Blade and handle may be one mesh or separate meshes. Under about 15,000 vertices per knife |
| Material | Metallic-roughness PBR with base colour, metallic-roughness and normal maps, up to 1024 px. No lighting, shadows or reflections baked into the textures |
| Spreading knife | A clean blade: the game draws the chosen spread. Optional: a small separate mesh named `spread` lying on the end of the blade, which the game shows and tints to the spread in use |
| Shadow | None. The game makes it from the model’s outline |
| File size | Under 1 MB each |

**Tell the web side in the report, for each knife:** overall length, the X where the blade starts and the X of the tip, which way the cutting edge faces, vertex count, texture sizes and file size. Say also whether the preview’s ink lines come from a shader or are painted into the textures. A shader’s lines do not travel with a GLB file, so the knives would appear in the game without them, lit like the rolling pin.

## Onboarding flow and where 3D is needed

The opening CG is the whole onboarding, and every one of its 14 shots is a 3D render. It plays on the first visit, shows the steps and the tools, and hands over to the live game.

![The opening CG is the onboarding, and all of it is 3D renders](onboarding-flow.png)

*The opening CG is the onboarding, and all of it is 3D renders (onboarding flow · the film, then the game)*

The film can be skipped at any moment and watched again from the menu. The welcome card, step tips and webcam lesson of the earlier plan are being taken out of the web side (Ayla, 2026-12-25); nothing here depends on them.

| Moment | When it shows | What the player sees | 3D render |
| --- | --- | --- | --- |
| Opening CG | First visit, before anything else. Skip, Esc, Enter or Space ends it | Act 1 the kitchen, act 2 the bake step by step, act 3 the hand-over. Title, step labels and captions are web text over the picture, with a thin progress line | Required: `s01` to `s14` |
| Hand-over | The end of s14 | A 0.6 s dissolve from the film’s last frame into the live game at Knead | None. It relies on s14 ending on the game’s view |
| Replay | Menu > How to play > “Watch the opening”, any time | The whole film again | The same files |

## Delivery

Codex delivers picture and model files only; no game code has to change on its side.

- **Where the files go.** A pull request to `Ayla711/Dough-Days` that adds only the files under `public/intro/` and the two knife models under `public/props/`, for Ayla to merge. If pushing is not possible, a zip with the same folder layout works as well.
- **What switches them on.** One line: set `ready = true` in `src/renders.ts`. The player finds the files by their names (`s01.mp4` to `s14.mp4` and `s01.webp` to `s14.webp` in `public/intro/`), so the `shots` list is not edited. Before it plays, the player asks for each film and leaves out any shot whose `.mp4` is missing, so a partial delivery such as the lean cut plays as it is. The player is on branch `claude/project-thread-tc3ebp`, not yet merged on 2026-12-25.
- **How to preview.** On that branch, put the files in `public/intro/`, set `ready = true`, run `npm ci` and `npm run dev`, and open the page. After the first viewing, `?intro` in the address plays the film again.
- **What stays in the Codex workspace.** The frame sequences, the camera paths and all scene sources. They do not go into the game repository with this delivery.

**Hand-back report**

1. The result of checks 1 to 6.
2. For each shot: film or still, the camera actually used at start and end (position, target, lens, in scene units), and any departure from the “in frame” column.
3. Which new scene states were made, and which shots were left out.
4. The list of files with their sizes.
5. Anything not done.

## Open questions

**For Codex**

- Can the studio preview render a camera path frame by frame, or only single views? This decides films or stills.
- Does depth of field work with the ink look? The 09/10 bread comparison shows a soft background; s02 and the step shots would use it.
- Which of the seven new scene states are feasible within this round?
- Where do the sugar and salt jars and the butter really stand? The path of s02 was laid out on the guess that they are under the window, to the right of the bowl. If they are elsewhere, keep the idea (a low truck past the small props, ending on the dough) and report the path.

**For Ayla**

- The film ends in the ink-style 3D kitchen, with its window on the right, and the game begins in the painted kitchen of the month, with its window across the back. The plan matches only the dough across that dissolve. If the change of kitchen reads as a jump, the web side can pass through a short warm-white bloom between the two; that needs no 3D work.
- The rolling pin lies on the right in the 3D scene and at the lower left in the game. The plan leaves it where the scene has it.
- The title “Dough Days” and the caption are web text and can be reworded at any time without new renders.

* The rolling pin is drawn in the game with realistic wood and the game’s own light, not with ink lines. The two knives will be drawn the same way unless their ink lines are painted into the textures.

- The film runs 46.5 seconds, which is long for an opening. Skip is always on screen, and the lean cut of 28 seconds is the fallback.
- The Bake shot shows the baked loaf on the board, not the enamel pot, because the game now bakes on the oven tray. The pot stays out of the film unless Ayla wants it in.
- The filling shown is jam with dried cranberries, chosen to match the cranberries in the scene’s cut loaf.
