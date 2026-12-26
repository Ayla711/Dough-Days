// Run from kitchen-studio/ after `npm run build` (or `python3 save.py restore studio`):
//   node film/build.cjs
// Writes studio/film.html and studio/film.js beside the scene's own stages.glb and scene.json.
// It adds two files to the generated folder and changes nothing that the kitchen build made.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild')
const here = __dirname, out = path.join(here, '..', 'studio')
for (const need of ['stages.glb', 'scene.json']) {
  if (!fs.existsSync(path.join(out, need))) throw new Error('studio/' + need + ' is missing: build or restore the kitchen first')
}
esbuild.buildSync({ entryPoints: [path.join(here, 'film.js')], bundle: true, format: 'iife', minify: true, target: 'es2022', outfile: path.join(out, 'film.js') })
fs.copyFileSync(path.join(here, 'film.html'), path.join(out, 'film.html'))
console.log('studio/film.html')
