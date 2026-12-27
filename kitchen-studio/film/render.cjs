// Photographs the film's cameras from studio/film.html. Run from kitchen-studio/ after
// `node film/build.cjs`:
//   node film/render.cjs stills            first and last frame of every shot
//   node film/render.cjs frames s04 s08    every frame of the shots named (all 14 when none is)
// W is the width in pixels (1920), FPS the frames a second (30), OUT the folder (studio/film/).
// TEXT=1 keeps the web player's chip and caption and the stand-in note in the picture; without
// it the frames are clean, as a render for the player must be.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
;(async () => {
  const studio = path.join(__dirname, '..', 'studio')
  const W = +process.env.W || 1920, H = Math.round(W * 9 / 16), rate = +process.env.FPS || 30
  const out = process.env.OUT || path.join(studio, 'film')
  const [mode = 'stills', ...only] = process.argv.slice(2)
  const b = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  try {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
    const errs = []
    p.on('pageerror', e => { console.log(e); errs.push(e) })
    p.on('console', m => { if (m.type() === 'error') { console.log(m.text().slice(0, 600)); errs.push(m.text()) } })
    // The coffee's steam is the one thing in the scene that moves, and it runs on the page's clock.
    // Frames are photographed more slowly than they play, so each is drawn at its own time in the film.
    await p.addInitScript(() => {
      const real = performance.now.bind(performance), next = requestAnimationFrame.bind(window)
      window.filmClock = null
      performance.now = () => window.filmClock ?? real()
      window.requestAnimationFrame = f => next(() => f(performance.now()))
    })
    const base = 'http://127.0.0.1:31415/'
    await p.route(base + '**', r => r.fulfill({ path: path.join(studio, new URL(r.request().url()).pathname.slice(1)) }))
    await p.goto(base + 'film.html?fill' + (process.env.TEXT ? '' : '&bare&clean'))
    await p.waitForFunction(() => window.film, null, { timeout: 180000 })
    const shots = await p.evaluate(() => film.shots.map(s => ({ id: s.id, length: film.length(s) })))
    const snap = async (id, t, file) => {
      await p.evaluate(([id, t]) => {
        window.filmClock = 1000 * (film.begins(film.shots.find(s => s.id === id)) + t)
        return film.show(id, t)
      }, [id, t])
      fs.mkdirSync(path.dirname(file), { recursive: true })
      await p.screenshot({ type: 'jpeg', quality: 93, path: file, timeout: 120000 })
      if (errs.length) throw errs[0]
    }
    for (const s of shots) {
      if (only.length && !only.includes(s.id)) continue
      if (mode === 'stills') {
        await snap(s.id, 0, path.join(out, 'stills', s.id + '-a.jpg'))
        await snap(s.id, s.length, path.join(out, 'stills', s.id + '-b.jpg'))
      } else {
        const n = Math.round(s.length * rate)
        for (let i = 0; i < n; i++) await snap(s.id, i / rate, path.join(out, 'frames', s.id, String(i + 1).padStart(4, '0') + '.jpg'))
      }
      console.log(s.id)
    }
  } finally { await b.close() }
})().catch(e => { console.error(e); process.exitCode = 1 })
