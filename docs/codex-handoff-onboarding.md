# Codex handoff: opening CG and onboarding renders

2026-12-25, revised 2026-12-27 · for Ayla, written by Claude · checked against kitchen-studio at commit afd0649 (version 15.3.0), which is what main holds since 99d6b92 · cameras played in the scene from branch claude/project-thread-79nn9l (pull request 52)

Files beside this document: `storyboard.png`, `camera-paths.png`, `onboarding-flow.png`, `ref-game-knead-view.jpg`, and the camera preview `previs-frames-1.jpg`, `previs-frames-2.jpg`, `previs.mp4`.

## Summary

The opening CG is the game’s onboarding: a film of about 47 seconds, rendered from the 3D kitchen scene, that shows a new player the kitchen, the tools and every step of a bake, then hands over to the live game (Ayla, 2026-12-25). It has 14 shots in three acts. Codex renders them from the kitchen scene on branch `backup/kitchen-studio-v14`, folder `kitchen-studio`, which Ayla merged into main on 2026-12-27. The web player that shows them is on branch `claude/project-thread-tc3ebp` of `Ayla711/Dough-Days` and stays off until the files arrive.

It also needs two models that already exist in the scene, the bread knife and the butter knife, as standalone files, so that the player can pick them up to cut and to spread.

**What changed in this revision (2026-12-26).** Ayla restored Codex’s work to that branch and asked for the plan to be checked against it. Claude read the whole `kitchen-studio` folder at commit `74c1d5a`, read only, and looked at the 30 rendered views in its kit. The cameras are now given in the scene’s own coordinates and start from its own views. Four of the film’s stages already exist in the scene (knead, rise, slice, serve), so the bare dough is no longer new work. Six stages are still to be modelled, or five if s11 shows the Dutch oven closed, as it stands now. Ayla wants the Dutch oven in the full bake (2026-12-26), so the bake shot is built round the pot. Shot ids, lengths and file names are unchanged.

**Rechecked on 2026-12-27.** Ayla shared the kitchen at commit `afd0649` (version 15.3.0) as the version whose models are fairly settled; some rendering effects will still be tuned. Claude read it again, read only, and played all 14 cameras in it. Nothing the shots stand on has moved: the stages, the five views, the sun, the worktop, the rolling pin, the jars, the side board, both knives and the pot are where they were. What is new is detail and finish, listed at the end of The scene as read. No new stage has been modelled, so the same six are still to do. Three end frames were adjusted to the new models: s12 and s13 leave the caption more room, and s14 is a little wider because the kneaded dough is wider. Ayla merged this version into main the same day (pull request 51, merge commit 99d6b92). The kitchen-studio folder on main is identical to the one at afd0649, so everything here holds for main as it stands.

**Division of work (Ayla, 2026-12-23).** 3D modelling and rendering belong to Codex only. Claude builds the web page and the onboarding flow and wrote this plan. Since 2026-12-26 Claude also builds the film’s camera moves inside the scene, on a branch of its own. Claude does not edit or rebuild any model, material or texture, and pushes nothing to the kitchen branch.

**How firm the numbers are.** Positions and sizes are copied from the scene’s source at `afd0649`. Ayla called them close to final on 2026-12-26 and calls this version’s models fairly settled (2026-12-27). Materials, textures and rendering effects are still being tuned, and the detail of the knives is not final; none of that moves a camera. Every camera in the table has been played in the scene itself: the page in `kitchen-studio/film/` on branch `claude/project-thread-79nn9l` loads the kit’s models and draws them with the kitchen’s own shading and ink. The start and end frames it gives are in `previs-frames-1.jpg` and `previs-frames-2.jpg`, and the whole film at low resolution in `previs.mp4`; all three were made again at this commit. The “in frame” notes agree with those frames. If a frame of the final film looks different from its note, the note’s intent wins. Report the camera actually used.

**Order of work for Codex**

1. Confirm the points under Verify first that the branch cannot answer by itself.
2. Render the nine shots whose stages already exist, and export the two knife models.
3. Model the new stages and render their shots, in the order of priority under Renders needed.
4. Hand back the files with the short report listed under Delivery.

## The scene as read

All of this comes from `kitchen-studio` at commit `afd0649` (package version 15.3.0), the version Ayla shared on 2026-12-27 and merged into main that day; the folder on main is identical. Its kit was packed one commit earlier, at `2183409`; the tip only adds the kit. An earlier revision of this plan was read at `74c1d5a` (version 14.1.0), and what has changed since then is listed at the end of this section. This section is here so that the plan and the scene can be compared line by line.

**Source and outputs.** `build.py` runs in Blender and includes `kitchen.py` (with `range.py`, `casserole.py` and `rail.py`; `cabinetry.py` holds the cabinet fronts), `bouquet.py`, `props.py` (with `coffee.py`), `bread.py` (with `dough.py`, `loaf.py` and `serving.py`) and `export.py`. Modelling is in millimetres, Z up. `pigments.cjs`, `timber.cjs` and `oven.cjs` paint the textures. The build writes `stages.glb` (every stage), `Dough-Days.glb` (rise stage), `Dough-Days-Serve.glb`, `Dough-Days.blend`, `scene.json` and `parts.csv` into `studio/`, which git ignores. The viewer is `index.html` with `studio.js`. Its look is made in the browser by `draw.js` with `finish.js`, `brush.js`, `joinery.js`, `outlines.js`, `pantry.js`, `kitchenFinish.js`, `breakfast.js` and `windowLight.js` (shading, pen lines, window light), `occlusion.js` (bouquet contact shadows), `ink.js` (ink pass, depth blur) and `steam.js` (the coffee’s steam). `bundle.cjs` also writes the viewer as the single offline file `Kitchen.html`, which now carries the four stages’ models inside itself; the kit no longer holds a separate `stages.glb`, and `python3 save.py restore studio` writes one back out and checks it. `capture.cjs` photographs the 36 views named in `views.txt` at 1200 x 800, `verify.cjs` tests the offline viewer, `pack.py` packs everything into `Dough-Days-kit.zip`, which is committed, and `save.py` makes the branch’s checkpoints and backups. `README.md` and `AGENTS.md` hold the branch’s own rules.

**Axes.** `scene.json` and the GLB files are in metres. X runs to the right as seen from the front of the counter, Y runs toward the back wall, Z is up. The viewer and the GLB use Y up, so a scene point (x, y, z) is (x, z, -y) there. The worktop’s surface is at Z = 0.900. Every stage is laid at the stage centre, (0, -0.102, 0.900). All coordinates below are scene metres.

| Thing | Where it is |
| --- | --- |
| Worktop | X -0.60 to 0.60, Y -0.41 (front edge) to 0.39. Flour is painted on it and scattered left and right of the stage centre |
| Side table | X 0.60 to 1.28, same depth, maple |
| Sink, then hob and oven | To the left: sink X -1.28 to -0.60; hob and oven X -2.01 to -1.29; left wall at X -2.13. The room is a cutaway: it has no wall to the right of the side table and no ceiling, and past the floor’s edge at X 1.26 there is only the sky plane and the page’s cream paper |
| Window | In the back wall behind the right half of the worktop and the side table: X 0.0 to 1.21, Z 1.07 to 2.30. The wall to its left is tiled |
| Sun | One light, direction (0.455, 0.455, 0.766): from the back right, 50° up, through the window. Shadows fall toward the front left |
| Bouquet and cloth | Left of the stage centre: flower heads round (-0.38, 0.04), paper and a linen tea towel behind them to Y 0.35 |
| Rolling pin | On the worktop to the right of the stage centre, on a diagonal from (0.11, 0.21) to (0.38, -0.10), 41 cm long |
| Coffee cup | (0.50, 0.04) |
| Sugar and salt jars, butter dish | On the side table: (0.70, 0.18), (0.84, 0.13), (1.03, 0.20) |
| Butter knife (`Spreader`) | On the side table beside the butter, from (1.13, 0.17) to (1.20, 0.00), 18 cm long. Always there |
| Side board with the bread knife | Walnut board at (0.94, -0.20) on the side table in the knead, rise and serve stages, the bread knife lying on it, 37 cm long |
| Dutch oven | On the hob at (-1.82, 0.15): white enamel, 28 cm across and 11 cm high without its lid, 26 cm across at the rim and 10 cm deep inside, with a bare iron rim and pale enamel within. The viewer’s 揭开锅盖 button takes the lid off |
| Also fixed | Shelf with jars over the sink. Under it on the tiled wall, a rail with a ladle, a spatula, a whisk and two linen towels on hooks, from X -1.07 to -0.20 and Z 1.05 to 1.46 |

**Stages** (the viewer’s 制作阶段 buttons). Everything above is always shown; a stage adds:

| Stage | What it adds at the stage centre |
| --- | --- |
| `knead` | A bare mound of folded dough on the wood, 27 by 24 cm and 9 cm high |
| `rise` | The olive stoneware bowl with the risen dough domed above its rim |
| `slice` | A walnut board with half the loaf (cranberries and walnuts in the crumb, two scored cuts), one slice lying in front of it, and the bread knife on the worktop in front of the board |
| `serve` | A scalloped plate, 31 cm across, with a fig and pistachio tartine on a slice of the same loaf; the rest of the loaf goes to the side board |

**Views.** The viewer’s five tabs, from `export.py`, and its close-ups, from `studio.js`. Azimuth and elevation are explained under Shot and camera table.

| View | Camera |
| --- | --- |
| 全景 `all` | Orthographic, from (1.62, -3.46, 2.46) to (-0.415, 0.03, 1.06), scale 4.14 |
| 平面 `plan` | Orthographic, straight down over (-0.42, -0.01), scale 3.82 |
| A 俯视 | Orthographic, straight down over (0, -0.077), scale 0.726 |
| B 斜俯视 | Perspective, from (0.533, -0.864, 1.380) to (0, -0.102, 0.966): azimuth 35°, elevation 24°, 1.018 m away, lens 45.1 mm (29.8° top to bottom) |
| 光路 `sun` | Orthographic, from (2.848, -2.701, 2.555) to (0.22, 0.12, 1.28), scale 3.72 |
| 餐盘与木板同框 `table` | Orthographic, target (0.526, -0.113, 0.946), azimuth -14°, elevation 35°, 1.64 m wide |
| 近看 close-ups | Orthographic, aimed at the object’s middle. Azimuth and elevation: window 4° and 8°, bowl 20° and 23°, bread 13° and 32°, board 18° and 46°, tartine 13° and 49°, pot 20° and 31°, rolling pin 15° and 48°, butter 6° and 52°, spreader -25° and 55°, towel rail 10° and 6°, sink 5° and 9°, worktop 19° and 6°, side table 21° and 8°, oven 12° and 10°, hob 19° and 40° |

**What changed between `74c1d5a` and `afd0649`.** Compared object by object from the two kits’ `parts.csv` and `scene.json`.

- **The same:** the four stages and their names, the five views, the sun, the stage centre, the worktop and side table, the window, the rolling pin, the sugar and salt jars, the butter knife, the walnut boards and all four bread knives, the bouquet, the shelf, and the Dutch oven’s place and outer size.
- **Rebuilt in place, same footprint:** the hob and oven (white enamel, burners, grates, an oven door), the sink’s cabinet, the cabinet fronts under the worktop (framed doors, drawers, brass pulls), and the Dutch oven (cast handles, ribs on the lid, a bare iron rim and pale enamel inside when the lid is off).
- **New on the wall:** a rail with hooks, utensils and two towels under the shelf, in place of the single hanging towel.
- **Gone:** the rosemary pot on the window sill.
- **Changed size or shape:** the butter block is smaller, 9 by 6 by 4 cm, on a dish of 19 by 14 cm at the same place. The kneaded dough is a folded mound of 27 by 24 cm and 9 cm high, where it was 25 cm round and 7 cm high. The half loaf is 23 cm across and 11 cm high (it was 12.7 cm high), ends 3 cm nearer the front, and its crumb has cranberries and walnuts. The plate is scalloped and 31 cm across (it was 29 cm). The tartine is now a slice of that loaf, 23 by 14 cm. The tea is coffee, with steam that the viewer animates.
- **Views:** six new close-ups (towel rail, sink, worktop, side table, hob, oven), and the tartine’s close-up is now 13° and 49°.
- **Viewer code:** `paint()` in `draw.js` now also returns `focus` and `pixelSize`, which `makeInk()` takes; shadows use a new window-light pass unless the address has `?shadows=classic`. The film page follows both.

## Verify first

The branch answers most of what the first version of this list asked. What it cannot answer is in the last column.

| # | Check | What the branch shows at `afd0649` | Still to record in the report |
| --- | --- | --- | --- |
| 1 | Which scene is the latest | `kitchen-studio` on `backup/kitchen-studio-v14`, version 15.3.0, which Ayla names as the version to work from and merged into main on 2026-12-27 (pull request 51). Its README says it was rebuilt from the pictures, sizes and shapes kept in the session: the old project files and the version 13 screenshots were not recovered, and some geometry, wood grain, materials and ink lines were made again. It supersedes the local `Dough-Days.glb` of 2026-12-22 | The commit rendered from |
| 2 | The failed command | The scripts and logs of the old session are gone. The branch has `npm run build`, `npm run views`, `npm run verify` (an offline test of the viewer) and `npm run backup`, which reads the pushed kit back and checks it. The tip is named “Archive verified kitchen kit for 2183409” | The result of `npm run verify` after the new stages are added |
| 3 | The offline pack | `Dough-Days-kit.zip` (102 MB) is committed with its checksum, and the checksum matches. It holds the offline `Kitchen.html` with the four stages’ models inside it, the picture gallery `ink.html`, the Blender file, two GLB files, `scene.json`, `parts.csv`, 36 rendered views and the source. It was packed at `2183409`, one commit before the tip | Nothing for the film. Claude took the models out of `Kitchen.html` the way `save.py` does, and they match `stages.glb.sha256` |
| 4 | The v14 visual points | In code: `bouquet.py` asserts that the lowest leaf, petal and paper rest within 1 mm of the wood (the README gives 0.17, 0.47 and 0.36 mm) and that every stem joins its calyx; `draw.js` draws the butter’s lines where its visible faces meet; `occlusion.js` gives the bouquet its contact shadow. The kit’s views show all three as built | Ayla’s eye on the look. That is not this plan’s to judge |
| 5 | Repository state | Merged into main on 2026-12-27; the kitchen-studio folder there is identical to this commit. Before the merge the branch differed from `main` only inside `kitchen-studio/`. No symlink into the game, no change to `PLAN.md`. `AGENTS.md` forbids force pushes, merging to `main` and deploying as part of a kitchen backup | Nothing. Keep rendered films and frames off `main` until the delivery (see Delivery) |
| 6 | Cameras and layout | Answered above, under The scene as read | Only what has changed since `afd0649` |

## Opening film storyboard

The film is the onboarding. It runs 46.5 seconds in three acts: the kitchen, one whole bake step by step, and the hand-over to the player. Nothing moves in the scene; every shot is a camera move over a still stage, joined by 0.6 s dissolves. No hands are modelled. The title, the captions and the step labels are web text laid over the picture, so no render carries any text.

**Act 1, the kitchen (0.0 to 10.5 s)**

1. **s01 Window light, 3.5 s.** Opens close on the window, bright and quiet, its glass and wooden posts filling the frame. The camera pulls back and tilts down until the sunlit counter lies below: dough, rolling pin, jars, butter, the board with the bread knife, the bouquet. Web text: the title “Dough Days”.
2. **s02 Along the counter, 4.0 s.** A low tracking shot, a hand’s height above the wood, from the side table to the dough. The butter and the butter knife, the salt and sugar jars and the bread knife slide past. It ends on the dough with the bouquet behind it. Web text: “A small kitchen and a slow morning.”
3. **s03 The tools, 3.0 s.** The right half of the counter from above, closing in slowly: the rolling pin, the bread knife on its walnut board, the butter knife beside the butter. Web text: “Pick up the tools as you go.”

**Act 2, the bake (10.5 to 42.0 s)**

4. **s04 Knead, 3.0 s.** View B, pushing in on the bare dough. Web text: “Knead. Press and pull the dough into shape.”
5. **s05 Stretch, 3.0 s.** From steeply above: the dough rolled into a sheet, the rolling pin lying across it. Web text: “Stretch. Roll it into a sheet.”
6. **s06 Fill, 3.0 s.** From above and closer: butter spread over the sheet and dried cranberries and walnut pieces scattered on it, the same as in the cut loaf. Web text: “Fill. Spread and sprinkle what you like.”
7. **s07 Fold and roll, 3.0 s.** Low, from the end of the roll: the sheet rolled up most of the way, its spiral toward the camera. Web text: “Fold and roll. Fold it like a letter, then roll it up.”
8. **s08 Rise, 3.0 s.** The dough domed in the olive bowl, in the viewer’s own close-up of the bowl. Web text: “Rise. Let it rest.”
9. **s09 Shape and proof, 3.0 s.** The tightened round loaf resting seam up in a floured cane basket. Web text: “Shape and proof. Draw it tight, then rest it in the basket.”
10. **s10 Dust and score, 3.0 s.** A steep view of the floured loaf with its cuts. Web text: “Dust and score. Flour it and cut the top.”
11. **s11 Bake, 3.5 s.** The Dutch oven on the hob with its lid off and the baked loaf inside. The camera rises to look down into the pot. If the loaf cannot be made in time, the pot stands closed. Web text: “Bake. Watch it rise and brown.”
12. **s12 Slice, 3.5 s.** From the whole walnut board, with the loaf, the slice and the bread knife, in to the cut face and its crumb. Web text: “Slice. Pick up the bread knife.”
13. **s13 Top and serve, 3.5 s.** From the wide view of plate, side board, butter and butter knife, in to the fig tartine on its plate. Web text: “Top it. Pick up the butter knife.”

**Act 3, your turn (42.0 to 46.5 s)**

14. **s14 Your turn, 4.5 s.** The bare dough again. The camera swings round from view B’s side to the front of the counter, rises a little and pulls back until it looks where the game’s camera looks: front on, 31° down, dough in the middle. It comes to rest and the live game fades in over it. Web text: “Your turn. Use the mouse, or turn on the camera and bake with your hands.”

The web player also shows a small step chip on the Act 2 shots, using the game’s own step numbers: s04 is 01 Knead, s05 is 02 Stretch, s06 is 03 Fill, s07 is 04 Fold & roll, s08 is 05 Rise, s09 is 06 Shape and 07 Proof, s10 is 08 Dust & score, s11 is 09 Bake, and s12 and s13 are 10 Finish.

![Fourteen shots: the kitchen, the bake step by step, then your turn](storyboard.png)

*Fourteen shots: the kitchen, the bake step by step, then your turn (storyboard · 14 shots in three acts, end frames)*

The sketches show the end framing of each shot, not the look. Dough and bread are drawn in the accent colour. A dashed frame means the shot needs a stage that does not exist yet.

**Stages the film needs.** Eleven in all. The kitchen and four stages exist. Six are new modelling for Codex, written here as the scene’s own stage pattern would have them (`group(key, title, anchor, stage)` and a key in `stageKey`). If a new stage cannot be made in this round, leave its shot out and say so: the web player leaves out a shot whose film is missing, and the film still runs.

| Stage | Used by | Exists | What it shows |
| --- | --- | --- | --- |
| The kitchen | every shot | Yes | Everything listed under The scene as read |
| `knead` | s01 to s04, s14 | Yes | The bare dough mound |
| `stretch` | s05 | New | The dough as a sheet of about 36 by 26 cm, under 1 cm thick, rounded corners, long side along X, centred on the stage centre. The rolling pin lies across it on a diagonal, so the fixed `Pin` is hidden in this stage |
| `fill` | s06 | New | The same sheet with a thin butter-coloured spread to about 2 cm from its edge and dried cranberries and walnut pieces scattered on it. No jar or spoon is needed |
| `roll` | s07 | New | The sheet rolled up along X into a log of about 26 by 8 cm, the last 8 cm still lying flat toward the front, the spiral showing at the +X end |
| `rise` | s08 | Yes | Bowl and risen dough |
| `proof` | s09 | New, with a new prop | A round cane basket of about 23 cm across and 8.5 cm high, floured, a round loaf lying seam up inside it |
| `score` | s10 | New | The raw round loaf on the wood, about 23 cm across and 9 cm high, dusted with flour, with the same two cuts as the baked loaf. They are no longer a mesh of their own: the old `Scoring` is now part of the loaf’s own surface |
| `bake` | s11 | New. Until it exists, s11 shows the pot closed | The Dutch oven on the hob with its lid off and the whole baked loaf inside it: the `Half loaf` of `bread.py` made whole, 23 cm across and 11 cm high, sitting on the pot’s floor so that its crown stands about 1 cm above the rim. The lid lies on the hob to the pot’s right, knob up |
| `slice` | s12 | Yes | Board, half loaf, slice, bread knife |
| `serve` | s13 | Yes | Plate and tartine; loaf and bread knife on the side board |

## Shot and camera table

Each camera is given the way `studio.js` gives its close-ups: a target, two angles, and a distance or a width.

- **Target** is the point the camera looks at, in scene metres (X, Y, Z).
- **Azimuth** 0° puts the camera straight in front of the target, looking at the back wall, as the game’s camera does. Positive swings it to the right: view B is 35°. **Elevation** is how far the camera is above level: view B is 24°, straight down is 90°. The camera stands at target + distance × (sin az · cos el, -cos az · cos el, sin el).
- **Perspective** shots use the viewer’s perspective camera as view B has it: 29.8° top to bottom, placed by its distance from the target. Only these get the depth blur of `ink.js`.
- **Orthographic** shots use the viewer’s orthographic camera and give the frame’s width in metres at 16:9; the height is the width ÷ 1.778. The viewer’s close-ups are listed for a 3:2 frame, so at 16:9 they come out wider at the sides.
- **Film length** is the screen time, plus a 0.6 s lead-in for every shot after s01 (played under the dissolve from the shot before), plus a 0.6 s tail for every shot. 30 frames a second. Every move eases in and out, and the numbers change smoothly from start to end.
- Places in the frame are written as “across / down” in per cent from the left and from the top.

| Shot | Stage | Screen time, film length | Camera at start | Camera at end | In frame |
| --- | --- | --- | --- | --- | --- |
| s01 Window light | `knead` | 0.0 to 3.5 s; 4.1 s, 123 frames | Perspective. Target (0.56, 0.36, 1.74), azimuth 3°, elevation 6°, distance 1.55 | Target (0.30, -0.02, 0.95), azimuth 3°, elevation 24°, distance 2.0 | Start: the window, with a strip of wall and the shelf’s end at the far left, its two inner posts at 30 and 76 across and its right post at the frame’s edge. End: dough at 33 / 54, bouquet at 16 / 46, rolling pin and coffee cup in the middle, jars and butter at the upper right, the board with the bread knife at 87 / 61, the window’s sill along the top. The worktop’s front edge lies about 74 down, with plain drawer fronts under it for the caption. Both frames stay inside the room, which has no wall to the right of X 1.30 |
| s02 Along the counter | `knead` | 3.5 to 7.5 s; 5.2 s, 156 frames | Perspective. Camera at (1.20, -0.60, 1.06) looking at (0.90, 0.12, 0.97) | Camera at (0.42, -0.66, 1.08) looking at (-0.02, -0.02, 0.96) | The camera travels 0.8 m to the left, 16 to 18 cm above the wood and a little in front of the counter’s edge. Start: butter dish at 69 / 56, butter knife to its right, sugar and salt to its left, the bread knife along the bottom, the window blurred behind, the room’s right end at 96 across. End: dough at 46 / 59, bouquet behind it at 23 / 43, the rolling pin’s far end at the right |
| s03 The tools | `knead` | 7.5 to 10.5 s; 4.2 s, 126 frames | Orthographic. The `table` view: target (0.526, -0.113, 0.946), azimuth -14°, elevation 35°, width 1.64 | Target (0.66, -0.07, 0.94), same angles, width 1.36 | All three tools whole from start to end. End: rolling pin from 6 / 41 to 31 / 58, bread knife on its board from 59 / 54 to 86 / 51, butter at 72 / 24 with the butter knife from 80 / 27 to 87 / 38. The dough leaves at the left edge |
| s04 Knead | `knead` | 10.5 to 13.5 s; 4.2 s, 126 frames | Perspective. View B as it is: target (0, -0.102, 0.966), azimuth 35°, elevation 24°, distance 1.018 | Same, distance 0.80 | The dough in the middle, a third of the width at the end. Bouquet behind it to the left, the rolling pin’s far end to the right |
| s05 Stretch | `stretch`, new | 13.5 to 16.5 s; 4.2 s, 126 frames | Orthographic. Target (0, -0.102, 0.91), azimuth 0°, elevation 68°, width 0.80 | Azimuth 8°, same elevation, width 0.70 | The sheet about half the width of the frame, the rolling pin across it, floured wood round it |
| s06 Fill | `fill`, new | 16.5 to 19.5 s; 4.2 s, 126 frames | Orthographic. Target (-0.05, -0.102, 0.91), azimuth 12°, elevation 50°, width 0.56 | Target (0.05, -0.102, 0.91), same angles and width | A drift across the filling: spread, cranberries and walnuts, the clean margin at the sheet’s edge |
| s07 Fold and roll | `roll`, new | 19.5 to 22.5 s; 4.2 s, 126 frames | Perspective. Target (0, -0.102, 0.94), azimuth 62°, elevation 14°, distance 0.75 | Azimuth 47°, same elevation and distance | The spiral end sharp in front, the roll running away to the left, the bouquet soft behind it. The rolling pin crosses the right edge of the frame |
| s08 Rise | `rise` | 22.5 to 25.5 s; 4.2 s, 126 frames | Orthographic. The bowl’s close-up, wider: target (0, -0.102, 0.95), azimuth 20°, elevation 23°, width 0.66 | Same, width 0.53 | End: the bowl’s rim from 25 to 75 across, the top of the dough at 18 down, the bowl’s foot at 72 down |
| s09 Shape and proof | `proof`, new | 25.5 to 28.5 s; 4.2 s, 126 frames | Orthographic. Target (0, -0.102, 0.94), azimuth -18°, elevation 38°, width 0.60 | Azimuth -5°, same elevation, width 0.54 | The basket a little under half the width, loaf seam up, cane rings and flour |
| s10 Dust and score | `score`, new | 28.5 to 31.5 s; 4.2 s, 126 frames | Orthographic. Target (0, -0.102, 0.95), azimuth 8°, elevation 58°, width 0.58 | Same angles, width 0.50 | The floured top of the loaf with its cuts, flour on the wood round it |
| s11 Bake | `bake`, new | 31.5 to 35.0 s; 4.7 s, 141 frames | Orthographic. The pot’s close-up, wider: target (-1.824, 0.147, 1.00), azimuth 20°, elevation 31°, width 0.86 | Target (-1.80, 0.13, 1.02), azimuth 12°, elevation 44°, width 0.68 | Start: the pot in the middle, a third of the frame wide, the loaf’s crown above its rim, the lid at the lower right. End: the camera has risen to look into the pot, whose rim runs from 27 to 67 across and 14 to 65 down, with the crust and its opened cuts in the middle and the lid leaving the frame. Without the `bake` stage: the same start in any stage with the lid on, closing to width 0.72 without a change of angle |
| s12 Slice | `slice` | 35.0 to 38.5 s; 4.7 s, 141 frames | Orthographic. The board’s close-up, moved 4 cm toward the front: target (-0.04, -0.14, 0.91), azimuth 18°, elevation 46°, width 1.05 | The bread’s close-up, wider and aimed lower so that the caption lies on the board: target (0, -0.104, 0.95), azimuth 13°, elevation 32°, width 0.56 | Start: the whole board with its grip, loaf, slice, and the bread knife from 33 / 63 to 65 / 83. End: the cut face at 50 / 39, the loaf’s top at 17 down, the slice lying in front of it with its near edge at 77 down |
| s13 Top and serve | `serve` | 38.5 to 42.0 s; 4.7 s, 141 frames | Orthographic. The `table` view: target (0.526, -0.113, 0.946), azimuth -14°, elevation 35°, width 1.64 | The tartine’s close-up, wider: target (0, -0.12, 0.91), azimuth 13°, elevation 49°, width 0.62 | Start: plate at the left (10 to 27 across), the rest of the loaf on the side board at 75 / 45, butter at 75 / 24, butter knife from 82 / 27 to 88 / 36. End: the plate from 27 to 75 across and 12 to 77 down, the tartine in the middle |
| s14 Your turn | `knead` | 42.0 to 46.5 s; 5.7 s, 171 frames | Orthographic. Target (0, -0.102, 0.94), azimuth 35°, elevation 24°, width 0.62 | Target (0, -0.102, 0.933), azimuth 0°, elevation 31°, width 0.83. At rest for the last 1.0 s (30 frames) | End: the game’s view. The dough spans 34 to 66 across and 35 to 67 down. The rolling pin runs from 96 / 50 to 62 / 16; the bouquet and the linen towel fill the upper left corner. The rest is wood and flour, with the worktop’s front edge along the very bottom |

![The camera comes in from the front right and ends front on to the dough](camera-paths.png)

*The camera comes in from the front right and ends front on to the dough (camera paths · plan view to scale)*

Dots are where a perspective shot’s camera starts and arrows show where it goes. The ten step shots, s04 to s13, all work close round the stage centre, where each stage is laid. s14 ends on the line the game’s camera looks along.

**The game’s camera, for the last frame of s14.** It is orthographic, at (0, 5.15, 8.57) looking at the origin in game units: 31.0° down, no yaw. At 1920 x 1080 the game’s dough spans 32% of the width and sits at 50% across, 48% down, which is what the end of s14 copies. Two things cannot match. The game’s worktop ends 25% from the top with the painted kitchen above it, but this scene’s worktop is 80 cm deep, so at that size the frame holds only wood. And the game’s kitchen is lit from the back left, this one from the back right. Match the dough’s size and place and leave the rest as the scene has it. A screenshot of the game at this view comes with this document as `ref-game-knead-view.jpg` (1920 x 1080, December backdrop).

**Framing rules for all shots.** The player shows each shot 16:9 and crops it to cover the screen, so a wide screen loses about a quarter of the height and a 4:3 screen a quarter of the width. Keep what matters inside the middle 60% of the width and 70% of the height. Web text sits over the picture: the title centred 36% from the top in s01, a caption centred near the bottom of every shot, a small step label above the caption in s04 to s13, and a Skip button at the bottom right throughout. Keep the bottom 22% of every frame calm.

## Renders needed

Fourteen films and their posters. The names are fixed, because the web player loads the files by these names from `public/intro/` of `Ayla711/Dough-Days`. All fourteen films together should stay under about 8 MB, so that the opening never holds up the game.

| Priority | File | What it shows | Size and format |
| --- | --- | --- | --- |
| Required | `public/intro/s01.mp4` to `s14.mp4` | One film per shot, with the frame count given in the shot table | 1920 x 1080, 30 fps, H.264 (yuv420p, faststart), no audio track. About 550 KB a shot on average, 8 MB for all fourteen |
| Required | `public/intro/s01.webp` to `s14.webp` | Poster of each film: its last frame. Shown while a film is still loading, and in place of the film when the player’s system asks for reduced motion | 1920 x 1080, WebP quality 80 |

**Order of work**

1. The nine shots whose stages exist: s01, s02, s03, s04, s08, s12, s13 and s14, and s11 with the pot closed. Together they are a complete film of 31.5 seconds: the kitchen, the tools, the dough, the bowl, the oven, both knives and the hand-over.
2. The new stages, cheapest first: `bake` (the half loaf made whole and set in the open pot; it then replaces the closed pot in s11), `score` (the same loaf raw), `stretch`, `roll`, `fill`, and last `proof`, which needs a new prop.

**The cameras as code.** Ayla has made this scene the base for the film’s camera work and asked Claude to build the moves in it without touching models or materials (2026-12-26). All 14 are in `kitchen-studio/film/` on branch `claude/project-thread-79nn9l`, open as pull request 52 against main. The branch is main at 99d6b92, whose kitchen is the one at `afd0649`, plus that one folder. `shots.js` is the shot table as data. `node film/build.cjs` writes `studio/film.html`, a page that plays any shot in the scene, and `node film/render.cjs frames s04` photographs every frame of a shot at 1920 x 1080 without text. The folder adds cameras only: it changes no model, material, light or existing file. Codex may use it as it is, change it, or render another way; it is there so that nobody has to retype the table. When a new stage exists, delete that shot’s `standIn` in `shots.js`.

**Rendering from the viewer.** These are notes from reading the code and from running that page, for Codex to weigh; how the frames are made is Codex’s choice. The branch’s own rules (`AGENTS.md`) ask for a checkpoint before a long render and a verified backup before a hand-over, and a film render is both.

- `capture.cjs` photographs a view chosen by the page’s address, at 3:2. A film needs a 1920 x 1080 canvas and a camera set for every frame from the table above. The film page is that entry point.
- `studio.js` caps the canvas at 2.56 million pixels, so 1920 x 1080 draws at full size.
- `ink.js` now sizes its pen from the size of a pixel in the scene, so the weight of the lines depends less on the picture’s resolution than it did at 14.1. Still compare one still at 1920 x 1080 with the kit’s 1200 pixel views before rendering everything.
- The renderer’s background is transparent and the page’s cream gradient shows through where nothing is drawn. Films need every pixel filled: put the same cream behind the frame.
- The sun’s shadow is drawn only inside a square round the target (`relight(aim, r)`), and only when `relight` is called. The film page calls it once a shot, round the middle of what the shot looks at, so that shadows do not shift during a move, with `r` large enough to reach the window’s bars in s01 and s02.
- The ink’s hand wobble is tied to places in the scene, so it should hold still on still things. Check each film for crawling lines all the same.
- The coffee’s steam (`steam.js`, new at 15.2) is the one thing in the scene that moves by itself. It runs on the page’s own clock and shows in s01, s02, s03 and the start of s13. Frames photographed more slowly than they play would make it race, so `film/render.cjs` sets the page’s clock to the film’s time for each frame. If it should stand still instead, the viewer already freezes it when the system asks for reduced motion.

**Rules for every render**

- Clean frames only: no tabs, labels, buttons, cursor or text. Title and caption are added by the web page.
- Fixed light, nothing animated in the scene except the coffee’s steam, full 16:9 frame without letterbox, sRGB.
- Same ink lines and shading as the viewer shows.

```
ffmpeg -framerate 30 -i frames/s01/%04d.png -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart -an public/intro/s01.mp4
cwebp -q 80 frames/s01/0123.png -o public/intro/s01.webp
```

Raise or lower `-crf` until the fourteen films fit the 8 MB. If the ink lines break up at that size, say so in the report instead of shrinking the picture.

**If not every shot can be a film.** A shot can be delivered as one still instead: 3840 x 2160, WebP quality 80, under about 700 KB, under the name of its poster (`s05.webp` and so on) and with no `.mp4`, rendered at the shot’s end camera with the frame a quarter wider. Name the stills in the report. The player leaves out a shot that has no film, so a still does not appear until the web side adds a 2D pan and zoom for it, which it does once the report names the stills. Films are preferred for that reason. s02 depends on parallax and s14 on its swing, so keep those two as films.

## Models needed: bread knife and butter knife

The game needs the bread knife and the butter knife from the 3D scene as two standalone model files. Ayla wants cutting the bake and spreading on the slices done with a tool the player picks up, the way the rolling pin already works at the Stretch step (Ayla, 2026-12-25). The web side has built the picking up, cutting and spreading with grey stand-in blocks (PR 50, not yet merged) and swaps in the real models when the files arrive. That pull request’s description is the reference for what the game expects of a file; if it and this section ever differ, it wins.

**What the scene has.** Both knives come from `knife()` in `props.py`. The bread knife (锯齿面包刀) has a serrated blade of 22.9 cm and a handle of 14.3 cm with dark wooden scales, a bolster and three brass rivets; `stages.glb` holds one per stage, as `KnifeKnead`, `BreadKnife`, `KnifeSlice` and `KnifeServe`. The butter knife (圆头抹刀, `Spreader`) has a round-tipped blade of 9.3 cm and a handle of 8.6 cm with lighter scales. Each is built lying flat with its rivets up, the heel of the blade at the origin, the blade toward -X, the handle toward +X and the bread knife’s teeth toward -Y (which is +Z in a GLB), and only then moved and turned into place. The branch has no separate knife files: the knives are groups inside the whole-scene exports. Their materials are plain colours without textures. The ink lines are drawn by the viewer (`ink.js`), not stored in the model, so in the game the knives appear without them, lit like the rolling pin. The knives’ modelling is not final (Ayla, 2026-12-26): export them once it is, and report their sizes if they change.

**The pattern they follow.** The rolling pin is `public/props/rolling-pin.glb`: 0.89 MB, one mesh of 9,343 vertices. It is in metres at real size, lies along X and rests on Y = 0. The game loads it with three.js, draws it in real time with the game’s own window light and makes its shadow from the model’s outline.

| Item | What the web side needs |
| --- | --- |
| Files | `public/props/bread-knife.glb` and `public/props/spreading-knife.glb`, one knife per file |
| Format | glTF 2.0 binary. No cameras, lights or animation. No Draco or meshopt compression: the game’s loader has no decoder set up |
| Units and size | Metres, at the size modelled in the scene |
| Pose | Exactly as the scene builds it before moving or turning it, so exporting needs no re-posing: Y up in the GLB, lying flat with its rivets up, the heel of the blade at the origin, blade toward -X, handle toward +X, cutting edge toward +Z. The game turns the file round by itself on load |
| Geometry | Blade and handle may be one mesh or separate meshes. Under about 15,000 vertices per knife |
| Material | The scene’s plain colours are enough. If textures are added, embed them, 1024 px at most, with no lighting baked in |
| Butter knife | A clean blade: the game draws the chosen spread. Optional: a small separate mesh named `spread` lying on the end of the blade, which the game shows and tints to the spread in use |
| Shadow | None. The game makes it from the model’s outline |
| File size | Under 1 MB each |

**Tell the web side in the report, for each knife:** overall length, vertex count and file size, and anything that differs from the pose above (where the heel of the blade is, how high the blade lies, which way the cutting edge faces).

## Onboarding flow and where 3D is needed

The opening CG is the whole onboarding, and every one of its 14 shots is a 3D render. It plays on the first visit, shows the steps and the tools, and hands over to the live game.

![The opening CG is the onboarding, and all of it is 3D renders](onboarding-flow.png)

*The opening CG is the onboarding, and all of it is 3D renders (onboarding flow · the film, then the game)*

The film can be skipped at any moment and watched again from the menu. There is no welcome card, step tip or webcam lesson (Ayla, 2026-12-25).

| Moment | When it shows | What the player sees | 3D render |
| --- | --- | --- | --- |
| Opening CG | First visit, before anything else. Skip, Esc, Enter or Space ends it | Act 1 the kitchen, act 2 the bake step by step, act 3 the hand-over. Title, step labels and captions are web text over the picture, with a thin progress line | Required: `s01` to `s14` |
| Hand-over | The end of s14 | A 0.6 s dissolve from the film’s last frame into the live game at Knead | None. It relies on s14 ending on the game’s view |
| Replay | Menu > How to play > “Watch the opening”, any time | The whole film again | The same files |

## Delivery

Codex delivers picture and model files only; no game code has to change on its side.

- **Where the files go.** A pull request to `Ayla711/Dough-Days`, from a branch cut from `main`, that adds only the files under `public/intro/` and the two knife models under `public/props/`, for Ayla to merge. If pushing is not possible, a zip with the same folder layout works as well.
- **What stays on Codex’s branch.** The scene sources, the new stages, whatever script renders the frames, the frame sequences and the camera paths stay in `kitchen-studio` on `backup/kitchen-studio-v14` or in the Codex workspace. They do not go to `main` with this delivery, whose pull request adds only the pictures and the two models. The kitchen folder itself has been on main since 2026-12-27; how its later changes reach main is for Ayla and Codex to settle.
- **What switches the films on.** One line: set `ready = true` in `src/renders.ts`. The player finds the files by their names, so the `shots` list is not edited. Before it plays, the player asks for each film and leaves out any shot whose `.mp4` is missing, so a partial delivery plays as it is. The player is on branch `claude/project-thread-tc3ebp`, not yet merged on 2026-12-26.
- **How to preview.** On that branch, put the files in `public/intro/`, set `ready = true`, run `npm ci` and `npm run dev`, and open the page. After the first viewing, `?intro` in the address plays the film again.

**Hand-back report**

1. What is still open under Verify first, and the commit rendered.
2. For each shot: film or still, the camera actually used at start and end, and any departure from the “in frame” column.
3. Which new stages were made, and which shots were left out.
4. The list of files with their sizes.
5. Anything not done.

## Open questions

**For Codex**

- How heavy do the ink lines look at 1920 x 1080 beside the kit’s 1200 pixel views?
- Which of the six new stages are feasible within this round?
- Has the layout changed since `afd0649`? The shot table depends on where the rolling pin, the side board, the butter and the butter knife lie. None of them moved between `74c1d5a` and `afd0649`.

**For Ayla**

- The film ends in the ink-style 3D kitchen, lit from the back right, and the game begins in the painted kitchen of the month, lit from the back left. The plan matches only the dough across that dissolve. If the change of kitchen reads as a jump, the web side can pass through a short warm-white bloom between the two; that needs no 3D work.
- The 3D room is a cutaway: it has no wall to the right of the side table and no ceiling, and stands on cream paper. s01 and s02 are framed to stay inside it. s03 and the start of s13 show a strip of that paper past the side table’s end, exactly as the viewer’s plate-and-board view does.
- The plate in the scene is a fig and pistachio tartine, and the loaf has cranberries and walnuts. The game offers other toppings (jam, chocolate, black sesame, cream cheese, strawberry, blueberry, kiwi). The plan keeps the scene’s plate as it is, as a picture of the mood and not of the menu.
- Ayla wants the Dutch oven used in the full bake (2026-12-26), so s11 is built round the pot: lid off, the loaf inside. The game’s own Dutch oven is switched off at present. Once it is back on, the caption of s11 can become “Bake. Lift the lid and watch it brown.”
- The rolling pin lies to the right of the dough in the 3D scene and at the lower left in the game. The plan leaves it where the scene has it, so it is in the last frame of the film and gone in the game.
- The film runs 46.5 seconds, which is long for an opening. Skip is always on screen, and the nine shots that need no new modelling already make a complete film of 31.5 seconds.
- The title “Dough Days” and the captions are web text and can be reworded at any time without new renders.
