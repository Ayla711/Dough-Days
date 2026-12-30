// Run from kitchen-studio/ after `npm run build` (or `python3 save.py restore studio`):
//   node film/build.cjs            writes studio/film.html and studio/film.js, to open through a server
//   node film/build.cjs offline    also writes studio/film-offline.html with film-offline.js and
//                                  film-stages-1.js, -2.js, which open straight from a folder: the
//                                  scene's data is inside them, as Kitchen.html carries its own
// It adds files to the generated folder and changes nothing that the kitchen build made.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild')
const here = __dirname, out = path.join(here, '..', 'studio')
for (const need of ['stages.glb', 'scene.json']) {
  if (!fs.existsSync(path.join(out, need))) throw new Error('studio/' + need + ' is missing: build or restore the kitchen first')
}
const options = { bundle: true, format: 'iife', minify: true, target: 'es2022' }
esbuild.buildSync({ ...options, entryPoints: [path.join(here, 'film.js')], outfile: path.join(out, 'film.js') })
const page = fs.readFileSync(path.join(here, 'film.html'), 'utf8')
fs.writeFileSync(path.join(out, 'film.html'), page)
console.log('studio/film.html')
if (process.argv[2] === 'offline') {
  const swap = (text, from, to) => { if (!text.includes(from)) throw new Error('film.js no longer has: ' + from); return text.replace(from, () => to) }
  let code = fs.readFileSync(path.join(here, 'film.js'), 'utf8')
  code = swap(code, "fetch('scene.json').then(r => r.json())", fs.readFileSync(path.join(out, 'scene.json'), 'utf8'))
  code = swap(code, "new GLTFLoader().loadAsync('stages.glb')", "new GLTFLoader().parseAsync(Uint8Array.from(atob(window.filmStages), c => c.charCodeAt(0)).buffer, '')")
  esbuild.buildSync({ ...options, stdin: { contents: code, resolveDir: here }, outfile: path.join(out, 'film-offline.js') })
  // The models go in as text, in files of 24 MB at most: some hosts refuse a larger file.
  const data = fs.readFileSync(path.join(out, 'stages.glb')).toString('base64'), part = 24 * 1024 * 1024
  let tags = ''
  for (let i = 0; i * part < data.length; i++) {
    const name = 'film-stages-' + (i + 1) + '.js'
    fs.writeFileSync(path.join(out, name), 'window.filmStages' + (i ? '+' : '') + '="' + data.slice(i * part, (i + 1) * part) + '"')
    tags += '<script src="' + name + '"></script>'
  }
  fs.writeFileSync(path.join(out, 'film-offline.html'), swap(page, '<script src="film.js"></script>', tags + '<script src="film-offline.js"></script>'))
  console.log('studio/film-offline.html')
}
