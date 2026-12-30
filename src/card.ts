import * as T from 'three'
import { el } from './view'

// A close-up card shows the dough from the front, almost at the table's
// height, without moving the game's own camera: the kitchen drawn from
// that low angle (see kitchen.ts's `picture`), and over it, by a second
// renderer, the dough with the plate or board it is on. These say where
// things are in each 1536 x 1024 picture: `at` is the pixel the dough's
// anchor point lands on, `half` how many pixels one unit of `size` is (the
// plate's radius), `tilt` the camera's angle above the table.
const size = [1536, 1024]
const shots = {
  plate: { at: [764, 722], half: 456, tilt: 0.136 },
  board: { at: [768, 650], half: 552, tilt: 0.125 },
} as const
export type Shot = keyof typeof shots

/**
 * The card. `layer` is the layer of the scene that it draws: the dough and
 * its shadows. `show` opens it on world point `anchor`, with the plate
 * `radius` units wide; with `stay` it remains until closed,
 * otherwise it closes itself after `ms`. `turn` is called with how far a
 * drag has turned the dough.
 */
export function closeUp(
  scene: T.Scene,
  layer: number,
  turn: (by: number) => void,
  save: (picture: HTMLCanvasElement) => void,
  room: (from: T.OrthographicCamera | T.PerspectiveCamera, w: number, h: number, into: HTMLCanvasElement) => boolean,
) {
  const box = document.createElement('div')
  box.id = 'card'
  box.hidden = true
  box.innerHTML =
    '<figure><canvas class="room"></canvas><canvas></canvas><div class="mist"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><figcaption></figcaption><div class="tools"><button class="paper" data-do="save">Save photo</button><button class="paper" data-do="close">Top view</button></div></figure>'
  el('studio').append(box)
  const figure = box.querySelector('figure')!,
    kitchen = box.querySelector('.room') as HTMLCanvasElement,
    canvas = box.querySelector('canvas:not(.room)') as HTMLCanvasElement,
    mist = box.querySelector('.mist') as HTMLElement
  let renderer: T.WebGLRenderer | undefined
  const flat = new T.OrthographicCamera()
  const perspective = new T.PerspectiveCamera()
  let camera: T.Camera = flat
  let open = false,
    timer = 0,
    closed = () => {},
    frame = 0
  let light: ((on: boolean) => void) | undefined
  function paint() {
    light?.(true)
    renderer!.render(scene, camera)
    light?.(false)
  }
  function draw() {
    if (!open) return
    paint()
    frame = requestAnimationFrame(draw)
  }
  function show(
    shot: Shot,
    anchor: T.Vector3,
    radius: number,
    caption: string,
    o: {
      stay?: boolean
      ms?: number
      steam?: boolean
      done?: () => void
      // Called with true before the card draws the dough and false after,
      // to light it for the card's photo alone.
      light?: (on: boolean) => void
    } = {},
  ) {
    const s = shots[shot]
    renderer ??= new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(1)
    renderer.setSize(size[0], size[1], false)
    // One unit is half / radius pixels; the anchor lands on pixel `at`.
    const unit = s.half / radius
    let distance = 20
    if (shot === 'board') {
      // Match the low-angle kitchen photo. The back of the board is
      // about 85% as wide as its front, with the loaf on the same lens.
      distance = 12.5 * radius
      perspective.fov = T.MathUtils.radToDeg(2 * Math.atan(size[1] / (2 * unit * distance)))
      perspective.setViewOffset(size[0], size[1], size[0] / 2 - s.at[0], size[1] / 2 - s.at[1], size[0], size[1])
      camera = perspective
    } else {
      flat.left = -s.at[0] / unit
      flat.right = (size[0] - s.at[0]) / unit
      flat.top = s.at[1] / unit
      flat.bottom = -(size[1] - s.at[1]) / unit
      flat.near = 0.01
      flat.far = 100
      flat.updateProjectionMatrix()
      camera = flat
    }
    // The dough stands in the kitchen, seen from the card's camera, with
    // the plate or board the game draws.
    camera.layers.set(layer)
    camera.layers.enable(0)
    camera.position.set(0, Math.sin(s.tilt) * distance, Math.cos(s.tilt) * distance).add(anchor)
    camera.lookAt(anchor)
    if (camera === perspective) {
      perspective.aspect = size[0] / size[1]
      perspective.near = 0.25
      perspective.far = distance + 60
    }
    ;(camera as T.OrthographicCamera).updateProjectionMatrix()
    room(camera as T.OrthographicCamera, size[0], size[1], kitchen)
    box.querySelector('figcaption')!.textContent = caption
    mist.hidden = !o.steam
    mist.dataset.shot = shot
    light = o.light
    box.classList.toggle('stay', !!o.stay)
    box.hidden = false
    closed = o.done ?? (() => {})
    clearTimeout(timer)
    if (!o.stay) timer = window.setTimeout(close, o.ms ?? 3600)
    if (!open) {
      open = true
      draw()
    }
  }
  function close() {
    if (!open) return
    open = false
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    box.hidden = true
    const done = closed
    closed = () => {}
    done()
  }
  // A drag turns the dough; a plain click outside a card that stays, or
  // anywhere on one that doesn't, closes it.
  let drag: { id: number; x: number; moved: boolean } | undefined
  box.onpointerdown = (e) => {
    const b = (e.target as HTMLElement).closest('button')
    if (b) {
      if (b.dataset.do === 'save') save(picture())
      else close()
      return
    }
    box.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, moved: false }
  }
  box.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const by = e.clientX - drag.x
    if (Math.abs(by) > 3) drag.moved = true
    if (drag.moved) {
      turn(by * 0.008)
      drag.x = e.clientX
    }
  }
  box.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    const moved = drag.moved
    drag = undefined
    if (!moved && (!box.classList.contains('stay') || !figure.contains(e.target as Node))) close()
  }
  /** The card as one picture, for saving. */
  function picture() {
    const out = document.createElement('canvas')
    out.width = size[0]
    out.height = size[1]
    const ctx = out.getContext('2d')!
    ctx.drawImage(kitchen, 0, 0, size[0], size[1])
    paint()
    ctx.drawImage(canvas, 0, 0)
    return out
  }
  return { show, close, picture, isOpen: () => open }
}
