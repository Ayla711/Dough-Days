// Plays the opening film's camera moves in the kitchen scene. It loads the scene exactly as
// studio.js does (same models, materials, light and ink pass, through draw.js and ink.js) and only
// adds cameras from shots.js. Nothing here edits a model or a material.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { paint } from '../draw.js'
import { makeInk } from '../ink.js'
import { shots, fps, tail, total, length, begins, frames, pose, lit } from './shots.js'

const $ = q => document.querySelector(q)
const world = ([x, y, z]) => new T.Vector3(x, z, -y)
const query = new URLSearchParams(location.search)
const ratio = 16 / 9

async function start() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = query.get('shadows') === 'classic' ? T.PCFShadowMap : T.BasicShadowMap
  const canvas = renderer.domElement
  const stage = $('#stage')
  stage.prepend(canvas)
  const [meta, gltf] = await Promise.all([
    fetch('scene.json').then(r => r.json()),
    new GLTFLoader().loadAsync('stages.glb'),
  ])
  const scene = new T.Scene()
  const { groups, relight, sunRay, focus, pixelSize } = paint(gltf, meta, scene, renderer)
  const ink = makeInk(renderer, focus, pixelSize)
  // The viewer's two cameras: its orthographic one and view B's lens.
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 40)
  const lens = new T.PerspectiveCamera(29.8, ratio, 0.01, 40)
  lens.fov = 2 * Math.atan(Math.tan(14.9 * Math.PI / 180) * Math.max(1, 1.28 / ratio)) * 180 / Math.PI
  lens.updateProjectionMatrix()

  // ?px=1920 draws at exactly that many pixels across whatever the window's size, for stills.
  const px = +query.get('px') || 0
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight
    if (px) {
      renderer.setPixelRatio(1)
      renderer.setSize(px, Math.round(px / ratio), false)
    } else {
      renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2560000 / (w * h))))
      renderer.setSize(w, h, false)
    }
    draw()
  }

  let shot = shots[0], time = 0, lighted = null, playing = false, clock = 0, whole = false
  function draw() {
    const stand = shot.standIn || shot.stage
    for (const [key, part] of Object.entries(meta.parts)) {
      groups[key].visible = (part.stage === 'fixed' || part.stage === stand) && !(key === 'PotLid' && shot.lidOff)
    }
    if (lighted !== shot) {
      const { aim, reach } = lit(shot)
      relight(world(aim), reach)
      lighted = shot
    }
    const at = pose(shot, time)
    const cam = at.persp ? lens : flat
    if (!at.persp) {
      const half = at.width / 2
      Object.assign(flat, { left: -half, right: half, top: half / ratio, bottom: -half / ratio })
      flat.updateProjectionMatrix()
    }
    const aim = world(at.target)
    cam.position.copy(world(at.eye))
    cam.up.set(0, 1, 0)
    cam.lookAt(aim)
    cam.updateMatrixWorld()
    ink(scene, cam, aim, sunRay)
    canvas.dataset.ready = shot.id + '@' + time.toFixed(3)
    $('#chip').textContent = shot.chip || ''
    $('#chip').hidden = !shot.chip
    $('#caption').textContent = shot.caption
    $('#caption').className = shot === shots[0] ? 'title' : ''
    $('#standin').hidden = !shot.standIn
    $('#standin').textContent = shot.standIn ? 'Stand-in: the “' + shot.stage + '” stage is not modelled yet' : ''
    $('#scrub').value = time / length(shot)
    $('#clock').textContent = shot.id + ' ' + shot.name + ' · ' + time.toFixed(2) + ' / ' + length(shot).toFixed(1) + ' s · frame ' +
      Math.min(frames(shot), Math.floor(time * fps) + 1) + ' of ' + frames(shot) + ' · ' + (at.persp ? 'perspective' : 'orthographic, ' + at.width.toFixed(2) + ' m wide')
    for (const b of document.querySelectorAll('#shots button')) b.setAttribute('aria-pressed', b.dataset.id === shot.id)
  }

  function show(id, t = 0) {
    shot = shots.find(s => s.id === id) || shots[0]
    time = Math.min(length(shot), Math.max(0, t))
    draw()
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  }

  // Playing: each shot's film runs until the next one's begins, a lead-in before its screen time,
  // and the next starts under a dissolve from the last frame drawn (the real player dissolves
  // between two running films).
  function dissolve() {
    const veil = $('#veil')
    veil.src = canvas.toDataURL('image/jpeg', 0.9)
    veil.style.transition = 'none'
    veil.style.opacity = 1
    requestAnimationFrame(() => requestAnimationFrame(() => {
      veil.style.transition = 'opacity ' + tail + 's linear'
      veil.style.opacity = 0
    }))
  }
  function tick(now) {
    if (!playing) return
    time += Math.min(0.1, (now - clock) / 1000)
    clock = now
    const next = whole && shots[shots.indexOf(shot) + 1]
    if (time >= (next ? begins(next) - begins(shot) : length(shot))) {
      if (next) {
        dissolve()
        shot = next
        time = 0
      } else {
        time = length(shot)
        playing = false
      }
    }
    draw()
    $('#play').textContent = playing ? 'Pause' : 'Play shot'
    if (playing) requestAnimationFrame(tick)
  }
  function play(all) {
    whole = all
    if (all) { shot = shots[0]; time = 0 } else if (time >= length(shot)) time = 0
    playing = true
    clock = performance.now()
    requestAnimationFrame(tick)
  }

  for (const s of shots) {
    const b = document.createElement('button')
    b.dataset.id = s.id
    b.textContent = s.id.slice(1) + ' ' + s.name
    b.title = s.at.toFixed(1) + ' to ' + (s.at + s.screen).toFixed(1) + ' s' + (s.standIn ? ' · stand-in stage' : '')
    if (s.standIn) b.className = 'standin'
    b.onclick = () => { playing = false; show(s.id, 0) }
    $('#shots').append(b)
  }
  $('#play').onclick = () => { if (playing) { playing = false; $('#play').textContent = 'Play shot' } else play(false) }
  $('#all').onclick = () => play(true)
  $('#scrub').oninput = e => { playing = false; show(shot.id, e.target.value * length(shot)) }
  $('#text').onchange = e => { stage.classList.toggle('bare', !e.target.checked) }
  if (query.has('bare')) { stage.classList.add('bare'); $('#text').checked = false }
  // ?fill makes the picture fill the window and ?clean also hides the stand-in note, for frames.
  if (query.has('clean')) stage.classList.add('clean')
  if (query.has('fill')) document.body.classList.add('fill')
  $('#sum').textContent = shots.length + ' shots, ' + total + ' s'
  $('#status').hidden = true
  new ResizeObserver(resize).observe(stage)
  const hash = new URLSearchParams(location.hash.slice(1))
  await show(hash.get('shot') || 's01', +hash.get('t') || 0)
  // For render scripts: film.show('s04', 1.2) draws that moment and resolves once it is on screen.
  window.film = { shots, fps, length, begins, frames, show, canvas }
}
start().catch(e => { $('#status').textContent = 'The scene did not load: ' + e.message; console.error(e) })
