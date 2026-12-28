# Opening film cameras

The camera moves of the game's opening film (7 shots and 18.5 s as it stands, 12 shots and
28.5 s once every step is modelled), played inside the kitchen scene.
This folder adds cameras only. It loads the scene through the kitchen's own `draw.js` and `ink.js`
and edits no model, material, texture or light. Nothing outside this folder is changed.

- `shots.js`: the shots as data (stage, camera, timing) and the maths that turns a time into a
  camera. Scene metres, as in `scene.json`. No three.js, so any script can read it.
- `film.js`, `film.html`: a page that shows any moment of any shot and plays the film.
- `build.cjs`: bundles the page into `studio/film.html` and `studio/film.js`; with `offline`, also
  into a copy that carries the scene's data in its own scripts, as `Kitchen.html` does.
- `render.cjs`: photographs frames from that page.
- `shots.test.mjs`: checks the timing and the last frame's camera.

## Use

From `kitchen-studio/`, once `studio/` holds `stages.glb` and `scene.json` (`npm run build`, or
`python3 save.py restore studio`):

```sh
node film/build.cjs                 # writes studio/film.html
node film/build.cjs offline         # also studio/film-offline.html, which opens straight from a folder
npm start                           # then open /kitchen-3d/film.html
node film/render.cjs stills         # first and last frame of each shot, 1920 x 1080, in studio/film/stills/
node film/render.cjs frames s06     # every frame of a shot, in studio/film/frames/s06/
node --test film/shots.test.mjs
```

`W`, `FPS` and `OUT` set the width, the frame rate and the folder. `TEXT=1` keeps the chip and the
caption in the pictures; without it the frames are clean. In the page, `?px=1920` draws at that
width whatever the window's size, and `#shot=s06&t=1.5` opens at a moment.

The page calls `paint()` and `makeInk()` as `studio.js` does at kitchen version 15.3, and like it
takes `?shadows=classic` for the earlier shadows. The coffee's steam is the one thing in the scene
that moves by itself, on the page's clock; `render.cjs` sets that clock to the film's time for each
frame, so the steam moves in a render as it would at full speed.

## What the shots mean

The film keeps to one line of sight and moves one way along it. That line is the kitchen's own
view B (35 degrees round to the right, 24 degrees above level), which is also the view the game
opens on.

1. **The kitchen** (`s01`): from the whole room straight in along that line to the dough.
2. **The bake** (`s02` to `s11`): the camera stays on that spot and keeps creeping in while the
   worktop changes under it, one beat of 2 s a step. Bake is the one step elsewhere: the same
   angles and distance, aimed at the Dutch oven on the hob.
3. **Your turn** (`s12`): the dough again, a breath back out, and rest on the game's opening
   picture.

Each shot's film is its screen time, plus a 0.6 s lead-in for every shot after the first and a
0.6 s tail. The dissolve to the next shot takes the last 0.6 s of a shot's screen time, over the
next one's lead-in. Every camera stands still or stands where the next one stands under a
dissolve, so only the scene changes there.

Five steps have no stage yet (`stretch`, `fill`, `roll`, `proof`, `score`). They are in
`shots.js` marked `planned` and are left out of the film: nothing stands in for them. When a stage
exists in `scene.json` under that name, delete the word `planned` from its shot and render the
beats again; the others keep their ids and the one move simply takes longer.

The film's last frame is the view the game opens on at Knead ("From the side" in the game's
`src/shot.ts`): view B, 1.018 m from a point 6.6 cm above the stage centre, through a lens 30
degrees tall. Until that last move the camera aims at the stage centre itself, so that what lies
on the worktop sits clear of the caption. If the game's view changes, change `seat` and `lens` in
`shots.js`.

The chip and caption are the web player's text. They are drawn over the picture here so that a
preview reads like the film; a render for the player carries no text.
