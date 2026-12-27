# Opening film cameras

The camera moves of the game's opening film (14 shots, 46.5 s), played inside the kitchen scene.
This folder adds cameras only. It loads the scene through the kitchen's own `draw.js` and `ink.js`
and edits no model, material, texture or light. Nothing outside this folder is changed.

- `shots.js`: the 14 shots as data (stage, start and end camera, timing) and the maths that turns a
  time into a camera. Scene metres, as in `scene.json`. No three.js, so any script can read it.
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
node film/render.cjs frames s04     # every frame of a shot, in studio/film/frames/s04/
node --test film/shots.test.mjs
```

`W`, `FPS` and `OUT` set the width, the frame rate and the folder. `TEXT=1` keeps the chip, the
caption and the stand-in note in the pictures; without it the frames are clean. In the page,
`?px=1920` draws at that width whatever the window's size, and `#shot=s08&t=1.5` opens at a moment.

The page calls `paint()` and `makeInk()` as `studio.js` does at kitchen version 15.3, and like it
takes `?shadows=classic` for the earlier shadows. The coffee's steam is the one thing in the scene
that moves by itself, on the page's clock; `render.cjs` sets that clock to the film's time for each
frame, so the steam moves in a render as it would at full speed.

## What the shots mean

Each shot's film is its screen time, plus a 0.6 s lead-in for every shot after the first and a
0.6 s tail, which run under the dissolves. A camera eases in and out from `from` to `to` over that
whole length; s14 stands still for its last second, on the view the game itself opens with.

Six shots are of stages that are not modelled yet (`stretch`, `fill`, `roll`, `proof`, `score`,
`bake`). Until they are, the page shows the nearest existing stage in their place and says so.
When a stage exists, add it to `scene.json` under its name and delete the shot's `standIn`.
For `bake` the stand-in is the Dutch oven with its lid off, as the viewer's own lid switch shows it.

The chip and caption are the web player's text. They are drawn over the picture here so that a
preview reads like the film; a render for the player carries no text.
