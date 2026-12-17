import type { Background, Sky } from './calendar.ts'

// Window panes in the source photos. The weather canvas uses the same
// cover crop as the room, including in the exported bake photo.
const panes = {
  // The seasonal photos share the two right panes. The left panes
  // stop short of the fruit, leaves and decorations in each photo.
  // They are measured on the photos as shipped: enlarged 1.122 times and
  // moved so the table's back edge is where the March kitchen has it.
  winter: [[0, 0, 91, 48], [129, 0, 335, 34]],
  easter: [[0, 0, 91, 48], [133, 0, 332, 45]],
  summer: [[0, 7, 89, 56], [125, 0, 330, 14]],
  autumn: [[0, 0, 30, 50], [189, 0, 332, 32]],
  halloween: [[0, 0, 88, 54], [125, 0, 330, 52]],
  thanksgiving: [[0, 0, 90, 45], [125, 0, 328, 46]],
  december: [[0, 0, 91, 47], [125, 0, 332, 47]],
  kitchen: [[8, 0, 114, 84], [147, 0, 287, 84], [313, 0, 433, 80], [463, 0, 488, 78]],
  portrait: [[0, 30, 47, 140], [66, 30, 175, 184], [194, 30, 285, 180], [320, 30, 423, 79]],
}

export function windowWeather() {
  const layer = document.createElement('canvas')
  layer.id = 'weather'
  layer.setAttribute('aria-hidden', 'true')
  document.getElementById('glow')!.before(layer)
  const ctx = layer.getContext('2d')!
  const preview = document.querySelector<HTMLCanvasElement>('#kView')!
  const view = preview.getContext('2d')!
  const photo = document.querySelector<HTMLImageElement>('#room')!
  const panel = document.querySelector<HTMLDialogElement>('#kitchenPicker')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const drops = Array.from({ length: 210 }, () => ({
    x: Math.random(), y: Math.random(), depth: Math.random(),
  }))
  let sky: Sky = 'Sunny'
  let room: Background = 'oven'
  let last = -Infinity
  let animated = false
  let glass = new Path2D()
  const mist = document.createElement('canvas')
  const tint = mist.getContext('2d')!
  let width = 0, height = 0

  // A closer view of the window is useful when the HUD covers the panes.
  function sample() {
    if (!panel.open || !photo.complete || !photo.naturalWidth) return
    const span = room === 'kitchen' ? 590 : room === 'portrait' ? 675 : 1500
    const height = span * preview.height / preview.width
    view.drawImage(photo, 0, 0, span, height, 0, 0, preview.width, preview.height)
    if (!layer.hidden)
      view.drawImage(layer, 0, 0, span, height, 0, 0, preview.width, preview.height)
  }
  photo.addEventListener('load', sample)

  function draw(t: number, force = false) {
    if (layer.hidden || (!force && (!animated || t - last < 32))) return
    last = t
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.clip(glass)
    const rain = sky === 'Rainy'
    const haze = ctx.createLinearGradient(0, 0, 0, height)
    ctx.drawImage(mist, 0, 0)
    if (sky !== 'Cloudy') {
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = '#edf7ff'
      ctx.lineCap = 'round'
      const count = Math.min(drops.length, Math.round(width * height / 850))
      for (let i = 0; i < count; i++) {
        const { x, y, depth } = drops[i]
        const speed = (rain ? 0.49 : 0.032) * (0.6 + depth)
        const py = (y * height + t * speed) % height
        const px = x * width + (rain ? -0.2 * py : 10 * Math.sin(t / 1100 + 25 * x))
        ctx.globalAlpha = 0.35 + depth * 0.6
        ctx.beginPath()
        if (rain) {
          const length = 9 + depth * 15
          ctx.lineWidth = 0.8 + depth
          ctx.moveTo(px, py)
          ctx.lineTo(px + length * 0.2, py - length)
          ctx.stroke()
        } else {
          ctx.arc(px, py, 1.1 + depth * 2.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.restore()
    sample()
  }
  function show(next: Background, condition: Sky) {
    room = next
    sky = condition
    animated = !reduced.matches && (sky === 'Rainy' || sky === 'Snowy')
    layer.hidden = room === 'oven' || sky === 'Sunny'
    if (room === 'oven' || layer.hidden) return sample()
    layer.width = room === 'portrait' ? 911 : 1672
    layer.height = room === 'portrait' ? 1726 : 941
    mist.width = layer.width
    mist.height = layer.height
    glass = new Path2D()
    width = height = 0
    const windows = [...panes[room]]
    if (room !== 'portrait' && room !== 'kitchen')
      windows.push([377, 0, 574, 108], [613, 0, 961, 111])
    for (const [x, y, right, bottom] of windows) {
      glass.rect(x, y, right - x, bottom - y)
      // Each pane ends at a different height behind the bowl or the sill.
      // Cache the soft fades so only the precipitation changes each frame.
      const haze = tint.createLinearGradient(0, y, 0, bottom)
      if (y > 0) haze.addColorStop(0, '#cbd9ec00')
      haze.addColorStop(y > 0 ? 0.25 : 0, sky === 'Rainy' ? '#20385199' : '#8093a67a')
      haze.addColorStop(0.55, sky === 'Rainy' ? '#54788a72' : '#c8d9ed70')
      haze.addColorStop(1, '#cbd9ec00')
      tint.fillStyle = haze
      tint.fillRect(x, y, right - x, bottom - y)
      width = Math.max(width, right)
      height = Math.max(height, bottom)
    }
    draw(performance.now(), true)
  }
  reduced.addEventListener('change', () => show(room, sky))
  return { show, draw, layer }
}
