# Codex handoff: opening CG and onboarding renders

2026-12-25 · for Ayla, written by Claude · provisional until checked against v14

Files beside this document: `storyboard.png`, `camera-paths.png`, `onboarding-flow.png`, `ref-game-knead-view.jpg`.

## Summary

Dough Days needs a 14-second opening film rendered from the 3D kitchen scene: four shots that travel from the window light to the worktop and end on the view the game is played in. Codex renders them. The web player that shows them is already built on branch `claude/project-thread-tc3ebp` of `Ayla711/Dough-Days` and stays off until the files arrive.

It also needs two models that already exist in the scene, the bread knife and the butter knife, as standalone files, so that the player can pick them up to cut and to spread.

**Division of work (Ayla, 2026-12-23).** 3D modelling and rendering belong to Codex only. Claude builds the web page and the onboarding flow and wrote this plan. Claude does not edit, rebuild, commit or push any 3D file.

**Every camera value here is provisional.** The shots were planned from three preview screenshots (a view B frame, the 09/10 bread comparison and the 12/13 jar comparison), not from the verified v14 scene. The local `Dough-Days.glb` of 2026-12-22 21:05 is an old scene and was not used as a source of truth. Where a number and a shot’s “in frame” description disagree in v14, the description wins. Report the camera actually used.

**Order of work for Codex**

1. Verify the workspace before rendering anything (Verify first).
2. Render the four shots and export the two knife models (both required).
3. Render the welcome picture (optional).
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

The film follows the morning light from the window down to the dough, then rises to the game’s own view. It has four shots and runs 14 seconds. Only the camera moves: nothing in the scene is animated and the key light stays fixed. Shots dissolve into each other over 0.6 s, and the last one dissolves into the live game at its first step, Knead.

1. **S1 Window light, 0.0 to 3.5 s.** Opens on the upper window, bright and quiet, seen from low over the counter. The camera tilts down to the sill and the sunlit worktop, where the window bars lay bands of shadow across the wood. The game’s name appears over it as web text.
2. **S2 Along the counter, 3.5 to 7.5 s.** A low tracking shot, a hand’s height above the wood, travelling from the window side toward the middle of the counter. The sugar and salt jars and the butter slide past. It ends as the dough comes into frame, with the daisy bouquet on its gingham cloth behind it.
3. **S3 The dough, 7.5 to 10.5 s.** A three-quarter view of the dough on the floured worktop, from the side view B looks from, with a slow push in. A caption appears as web text: “A ball of dough, and a morning to bake it.”
4. **S4 To the worktop, 10.5 to 14.0 s.** The camera swings round to the front of the counter, rises a little and pulls back until it sits where the game’s camera sits: front on, 31° down, dough in the middle. It comes to rest and the live game fades in over it.

![Four shots take the camera from the window to the game view](storyboard.png)

*Four shots take the camera from the window to the game view (storyboard · 4 shots, start and end frames)*

The sketches show framing only, not the look. The dough is drawn in the accent colour, and dashed boxes mark where web text sits over the picture.

**One new scene state.** S3 and S4 need the dough as a bare ball on the floured worktop, in the middle of the counter, without the bowl round it, because that is how Knead starts in the game. This is the only modelling change the plan asks for. If it cannot be made, use the existing dough-in-bowl state for both shots; the bowl then disappears in the last dissolve, which is acceptable.

## Shot and camera table

All values are provisional and must be rechecked against v14. Each camera is given relative to its anchor, not in scene coordinates, because the scene’s axes and units are unverified (check 6).

- **Height** is above the worktop surface. **Distance** is the straight line from camera to anchor.
- **Azimuth** 0° means the camera is straight in front of the anchor and looks at the backsplash, as the game’s camera does. Positive means swung to the viewer’s right, the side view B looks from (view B reads as about +25°, tilted 35° to 40° down).
- **Tilt** is negative when looking down.
- **Lens** is the full-frame equivalent: 35 mm is about 54° across, 50 mm about 40°, 60 mm about 33°, 85 mm about 24°.
- Centimetres assume a bowl rim of about 26 cm and a dough ball of about 24 cm. Scale them to the real scene. The “in frame” column outranks every number.
- **Film length** is the screen time, plus a 0.6 s lead-in for S2 to S4 (played under the dissolve from the shot before), plus a 0.6 s tail for every shot (played under the dissolve to the next shot or to the game). 30 frames a second. Every move eases in and out.

| Shot | Screen time | Film length | Camera at start | Camera at end | Move | In frame |
| --- | --- | --- | --- | --- | --- | --- |
| S1 Window light | 0.0 to 3.5 s | 4.1 s, 123 frames | Anchor: centre of the window glass. Azimuth -20°, height 22 cm, distance 110 cm, tilt +20° (up), 35 mm | Anchor: centre of the sill. Azimuth -20°, height 24 cm, distance 118 cm, tilt -6°, 35 mm | Tilt down 26° with a slight pull back | Start: upper window and wall, glass bright. End: sill on the upper third line, sunlit worktop with bar shadows below it. No hard edges behind the title (see framing rules). |
| S2 Along the counter | 3.5 to 7.5 s | 5.2 s, 156 frames | Anchor: the jars, or whichever small props stand nearest the window. Height 12 cm, 45 cm in front of the props, azimuth 0°, tilt -8°, 50 mm, focus on the props | Same height, tilt, heading and lens, 60 to 70 cm further along the counter toward the dough | Sideways truck parallel to the backsplash, even speed through the middle | Jars and butter dish pass through; low sun across the wood grain. At the end the dough enters at the leading edge of the frame, with the bouquet and gingham cloth behind it. Soft background if depth of field is available. |
| S3 The dough | 7.5 to 10.5 s | 4.2 s, 126 frames | Anchor: dough centre. Azimuth +25°, tilt -35°, distance 105 cm, 60 mm. Dough 38% of the frame’s width | Same angles, distance 88 cm. Dough 45% of the frame’s width, its centre 45% down the frame | Straight push in | Dough on floured wood, flour dust, raking light, bouquet soft at upper left. Bottom 22% of the frame calm for the caption. |
| S4 To the worktop | 10.5 to 14.0 s | 4.7 s, 141 frames | Anchor: dough centre. Azimuth +25°, tilt -35°, distance 126 cm, 85 mm. Dough 45% of the frame’s width | Azimuth 0°, tilt -31°, distance about 177 cm, 85 mm or longer (orthographic is fine). Dough 32% of the frame’s width, its centre 50% across and 48% down; worktop’s back edge 25% from the top | Arc 25° round the dough to the front while rising and pulling back. At rest for the last 1.0 s (30 frames) | End: the game’s view. Dough centred on floured wood, the worktop’s back edge, wall and window above. No prop within the middle 60% of the width at the dough’s height. |

![The camera travels from the window side to the front of the dough](camera-paths.png)

*The camera travels from the window side to the front of the dough (camera paths · plan view, provisional layout)*

Dots are where each shot’s camera starts and arrows show where it goes. S1 stays in place and only tilts; S4 ends on the line the game’s camera looks along.

**The game’s camera, for S4’s last frame.** It is orthographic, at (0, 5.15, 8.57) looking at the origin, in game units where the dough ball is about 3.1 across: 31.0° down, no yaw. At 1920 x 1080 the ball spans 32% of the width and sits at 50% across, 48% down; the worktop’s back edge is 25% from the top. The game’s kitchen is a painted backdrop that changes with the month and is lit from the back left, so the film cannot match it exactly: match the dough’s size and place, and leave the scene’s light as it is. A screenshot of the game at this view comes with this document as `ref-game-knead-view.jpg` (1920 x 1080, December backdrop).

**Framing rules for all shots.** The player shows each shot 16:9 and crops it to cover the screen, so a wide screen loses about a quarter of the height and a 4:3 screen a quarter of the width. Keep what matters inside the middle 60% of the width and 70% of the height. Web text sits over the picture: the title centred 36% from the top in S1, the caption centred near the bottom in S3, a Skip button at the bottom right throughout. Keep those areas free of busy detail.

## Renders needed

Four films and their four posters are required; everything else is optional. The names are fixed, because the web player loads the files by these names from `public/` of `Ayla711/Dough-Days`.

| Priority | File | What it shows | Size and format |
| --- | --- | --- | --- |
| Required | `public/intro/s1.mp4` | S1 Window light | 1920 x 1080, 30 fps, 123 frames, H.264 (yuv420p, faststart), no audio track, under 1.5 MB |
| Required | `public/intro/s2.mp4` | S2 Along the counter | As S1, 156 frames |
| Required | `public/intro/s3.mp4` | S3 The dough | As S1, 126 frames |
| Required | `public/intro/s4.mp4` | S4 To the worktop | As S1, 141 frames |
| Required | `public/intro/s1.webp` to `s4.webp` | Poster of each film: its last frame. Shown in place of the film when the player’s system asks for reduced motion | 1920 x 1080, WebP quality 85 |
| Optional | `public/intro/welcome.webp` | Picture on the welcome card: the finished loaf on the walnut board (the bread-board state seen in version 10), three-quarter view like view B, bread centred | 1320 x 880 (3:2), WebP quality 85 |
| Optional | `public/intro/s1.webm` to `s4.webm` | VP9 copies of the films. The player takes one file per shot and uses the mp4 | Same size and length |
| Optional, low | `public/tour/<step>.webp`, with step one of knead, stretch, fill, fold, rise, shape, proof, score, bake, photo | A small picture beside a step’s tip, in place of a drawn demo. Not worth render time in the first pass | 288 x 288, WebP |

**Rules for every render**

- Render from the verified v14 scene, with the same ink lines and shading as its preview.
- Clean frames only: no view tabs, version badges, compare slider, cursor or text. Title and caption are added by the web page.
- Fixed key light, nothing animated in the scene, full 16:9 frame without letterbox, sRGB.
- Ink lines and wood-grain strokes can flicker when the camera moves. Render at 3840 x 2160 and scale down, or check each film for line crawl another way before delivery.

```
ffmpeg -framerate 30 -i frames/s1/%04d.png -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart -an public/intro/s1.mp4
cwebp -q 85 frames/s1/0123.png -o public/intro/s1.webp
```

**If not every shot can be a film.** Any shot may be delivered as one still instead: 3840 x 2160, WebP quality 85, under about 900 KB, under the same name (`s1.webp` and so on). The web player then pans and zooms it in 2D. S1 and S3 survive this best, since a tilt and a push in need little parallax. S2 and S4 depend on parallax, so keep those two as films if only two can be.

| Shot as a still | Camera for the still | 2D move the player makes |
| --- | --- | --- |
| S1 | S1’s end position, lens widened to 24 mm and tilted to +6°, so the upper window and the sunlit worktop are both in the picture | From the top of the picture to the bottom, zooming out slightly |
| S2 | Midpoint of the truck, 35 mm, so the whole row of props is in the picture | Pan along the props toward the dough |
| S3 | S3’s start camera | Push in on the dough |
| S4 | S4’s end camera, exactly | Starts 1.5 times closer on the dough and pulls back to the full picture |

The web side sets the exact pan and zoom values once it has the stills.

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

Only the opening film needs 3D renders. The rest of the onboarding is the live game with web cards and drawn 2D demos, and has two optional picture slots.

![Only the opening film needs 3D renders](onboarding-flow.png)

*Only the opening film needs 3D renders (onboarding flow · three lanes, renders marked)*

The film plays once, before the welcome card, and again only when asked for from the menu. The table gives the details of each moment.

| Moment | When it shows | What the player sees | 3D render |
| --- | --- | --- | --- |
| Opening film | First visit, before anything else. Skip, Esc, Enter or Space ends it. “Watch the opening” under Menu > How to play replays it | The four shots, then a dissolve into the game at Knead | Required: `s1` to `s4` |
| Welcome card | First visit, after the film | “Welcome to Dough Days”, the ten steps, and the choice “Show me how” or “No tips, thanks” | Optional: `welcome.webp` |
| Step tips | First arrival at each step: Knead, Stretch, Fill, Fold & roll, Rise, Shape, Proof, Dust & score, Bake, Finish (the quick bake has five of them) | A small card with one sentence, a looping drawn demo and the step’s mouse moves, or hand moves when the webcam is on. It leaves once the move is made | Optional, low: `tour/<step>.webp` |
| First webcam lesson | First time the webcam is turned on, at any step | “Show me one hand”, then “Press the dough”, then “Nice!” with one line on hover versus touch | None |
| Replay | Menu > How to play, any time | “Watch the opening” and “Show the tips again” | None |

## Delivery

Codex delivers picture and model files only; no game code has to change on its side.

- **Where the files go.** A pull request to `Ayla711/Dough-Days` that adds only the files under `public/intro/` (and `public/tour/`, if any) and the two knife models under `public/props/`, for Ayla to merge. If pushing is not possible, a zip with the same folder layout works as well.
- **What switches them on.** The web side names the files in `src/renders.ts` and sets `ready = true`. Until then the files sit unused. The player itself is on branch `claude/project-thread-tc3ebp`, not yet merged on 2026-12-25.
- **How to preview.** On that branch, set `file: './intro/s1.mp4'` and `poster: './intro/s1.webp'` for each entry of `shots` in `src/renders.ts`, run `npm ci` and `npm run dev`, and open the page with `?intro` in the address.
- **What stays in the Codex workspace.** The frame sequences, the camera paths and all scene sources. They do not go into the game repository with this delivery.

**Hand-back report**

1. The result of checks 1 to 6.
2. For each shot: film or still, the camera actually used at start and end (position, target, lens, in scene units), and any departure from the “in frame” column.
3. The scene state used for S3 and S4: bare dough or dough in the bowl.
4. The list of files with their sizes.
5. Anything not done.

## Open questions

**For Codex**

- Can the studio preview render a camera path frame by frame, or only single views? This decides films or stills.
- Does depth of field work with the ink look? The 09/10 bread comparison shows a soft background; S2 and S3 would use it.
- Is the bare dough ball on the worktop feasible as a scene state within this round?
- Where do the sugar and salt jars and the butter really stand? S2’s path was laid out on the guess that they are under the window, to the right of the bowl. If they are elsewhere, keep the idea (a low truck past the small props, ending on the dough) and report the path.

**For Ayla**

- The film ends in the ink-style 3D kitchen, with its window on the right, and the game begins in the painted kitchen of the month, with its window across the back. The plan matches only the dough across that dissolve. If the change of kitchen reads as a jump, the web side can pass through a short warm-white bloom between the two; that needs no 3D work.
- The rolling pin lies on the right in the 3D scene and at the lower left in the game. The plan leaves it where the scene has it.
- The title “Dough Days” and the caption are web text and can be reworded at any time without new renders.

* The rolling pin is drawn in the game with realistic wood and the game’s own light, not with ink lines. The two knives will be drawn the same way unless their ink lines are painted into the textures.
