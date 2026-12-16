import * as T from 'three'
import { el } from './view'

// A close-up card shows the dough from the front, almost at the table's
// height, without moving the kitchen's own camera: a photo taken from
// that low angle (public/props/*-side.webp), the dough drawn over it by a
// second renderer, and, for the pot, the front of its wall over the dough.
// These say where things are in each 1536 x 1024 photo: `at` is the pixel
// the dough's anchor point lands on, `half` how many pixels one unit of
// `size` is (the pot's or plate's radius), `tilt` the camera's angle
// above the table.
const size = [1536, 1024]
const shots = {
  pot: { file: 'pot-side', front: true, at: [763, 492], half: 445, tilt: 0.054 },
  plate: { file: 'plate-side', front: false, at: [764, 716], half: 456, tilt: 0.136 },
} as const
export type Shot = keyof typeof shots

/**
 * The card. `layer` is the layer of the scene that it draws: the dough and
 * its shadows. `show` opens it on world point `anchor`, with the pot or
 * plate `radius` units wide; with `stay` it remains until closed,
 * otherwise it closes itself after `ms`. `turn` is called with how far a
 * drag has turned the dough.
 */
export function closeUp(
  scene: T.Scene,
  layer: number,
  turn: (by: number) => void,
  save: (picture: HTMLCanvasElement) => void,
) {
  const box = document.createElement('div')
  box.id = 'card'
  box.hidden = true
  box.innerHTML =
    '<figure><img class="back" alt=""><canvas></canvas><img class="front" alt=""><div class="mist"><i></i><i></i><i></i><i></i></div><figcaption></figcaption><div class="tools"><button class="paper" data-do="save">Save photo</button><button class="paper" data-do="close">Top view</button></div></figure>'
  el('studio').append(box)
  const figure = box.querySelector('figure')!,
    back = box.querySelector('.back') as HTMLImageElement,
    front = box.querySelector('.front') as HTMLImageElement,
    canvas = box.querySelector('canvas')!,
    mist = box.querySelector('.mist') as HTMLElement
  let renderer: T.WebGLRenderer | undefined
  const camera = new T.OrthographicCamera()
  camera.layers.set(layer)
  let open = false,
    timer = 0,
    closed = () => {},
    frame = 0
  function draw() {
    if (!open) return
    renderer!.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }
  function show(
    shot: Shot,
    anchor: T.Vector3,
    radius: number,
    caption: string,
    o: { stay?: boolean; ms?: number; steam?: boolean; done?: () => void } = {},
  ) {
    const s = shots[shot]
    renderer ??= new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(1)
    renderer.setSize(size[0], size[1], false)
    back.src = './props/' + s.file + '.webp'
    front.hidden = !s.front
    if (s.front) front.src = './props/' + s.file + '-front.webp'
    // One unit is half / radius pixels; the anchor lands on pixel `at`.
    const unit = s.half / radius
    camera.left = -s.at[0] / unit
    camera.right = (size[0] - s.at[0]) / unit
    camera.top = s.at[1] / unit
    camera.bottom = -(size[1] - s.at[1]) / unit
    camera.near = 0.01
    camera.far = 100
    camera.position.set(0, Math.sin(s.tilt) * 20, Math.cos(s.tilt) * 20).add(anchor)
    camera.lookAt(anchor)
    camera.updateProjectionMatrix()
    box.querySelector('figcaption')!.textContent = caption
    mist.hidden = !o.steam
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
    ctx.drawImage(back, 0, 0, size[0], size[1])
    renderer!.render(scene, camera)
    ctx.drawImage(canvas, 0, 0)
    if (!front.hidden) ctx.drawImage(front, 0, 0, size[0], size[1])
    return out
  }
  return { show, close, picture, isOpen: () => open }
}
