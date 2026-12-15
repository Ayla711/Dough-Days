import * as T from 'three'
// Canvas-painted textures for the 3D kitchen. Everything is drawn at start-up,
// so the kitchen needs no image downloads.

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void
export function paint(w: number, h: number, draw: Draw, color = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new T.CanvasTexture(c)
  if (color) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}

// Small seeded random so the kitchen looks the same on every visit.
export function seeded(seed = 7) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// Cream subway tiles with soft grout, as a colour map and a matching bump map.
export function tiles(bump = false) {
  const r = seeded(3)
  return paint(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = bump ? '#202020' : '#d9c8a8'
      g.fillRect(0, 0, w, h)
      const tw = 128,
        th = 64
      for (let row = 0; row < h / th; row++)
        for (let col = -1; col < w / tw + 1; col++) {
          const x = col * tw + (row % 2) * (tw / 2),
            y = row * th
          const shade = r()
          if (bump) {
            const grad = g.createLinearGradient(0, y, 0, y + th)
            grad.addColorStop(0, '#d8d8d8')
            grad.addColorStop(0.5, '#f0f0f0')
            grad.addColorStop(1, '#c8c8c8')
            g.fillStyle = grad
          } else {
            const l = 89 + shade * 4
            g.fillStyle = `hsl(${38 + shade * 6} ${48 + shade * 10}% ${l}%)`
          }
          roundRect(g, x + 3, y + 3, tw - 6, th - 6, 9)
          g.fill()
          if (!bump) {
            const sheen = g.createLinearGradient(x, y, x + tw, y + th)
            sheen.addColorStop(0, '#ffffff30')
            sheen.addColorStop(0.6, '#ffffff00')
            sheen.addColorStop(1, '#a0784010')
            g.fillStyle = sheen
            roundRect(g, x + 3, y + 3, tw - 6, th - 6, 9)
            g.fill()
          }
        }
    },
    !bump,
  )
}

// Woven cotton: two stripe sets plus fine thread noise.
export function weave(
  base: string,
  stripe: string,
  check: boolean,
  seed = 5,
) {
  const r = seeded(seed)
  return paint(512, 512, (g, w, h) => {
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    g.globalAlpha = check ? 0.55 : 0.92
    g.fillStyle = stripe
    if (check) {
      for (let i = 0; i < 8; i++) {
        g.fillRect(i * 64, 0, 32, h)
        g.fillRect(0, i * 64, w, 32)
      }
    } else {
      for (const [x, wd] of [
        [40, 34],
        [92, 10],
        [114, 10],
        [296, 34],
        [348, 10],
        [370, 10],
      ])
        g.fillRect(x, 0, wd, h)
    }
    g.globalAlpha = 1
    // threads
    for (let i = 0; i < 9000; i++) {
      const x = r() * w,
        y = r() * h,
        l = r() > 0.5
      g.fillStyle = l ? '#ffffff14' : '#5a301012'
      if (r() > 0.5) g.fillRect(x, y, 6, 1)
      else g.fillRect(x, y, 1, 6)
    }
  })
}

// Long-grain light wood for the rolling pin and spoons, with a flour haze.
export function woodGrain(flour = 0, seed = 11) {
  const r = seeded(seed)
  return paint(256, 1024, (g, w, h) => {
    g.fillStyle = '#d29a5c'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 140; i++) {
      const x = r() * w,
        wave = 2 + r() * 10,
        dark = r()
      g.strokeStyle =
        dark > 0.6 ? '#a0643066' : dark > 0.3 ? '#b8783e55' : '#f0c08a40'
      g.lineWidth = 0.6 + r() * 2.4
      g.beginPath()
      for (let y = 0; y <= h; y += 16)
        g.lineTo(x + Math.sin(y * 0.01 + i) * wave, y)
      g.stroke()
    }
    for (let i = 0; i < flour * 900; i++) {
      const x = r() * w,
        y = r() * h,
        s = r() * 5 + 1
      g.fillStyle = `rgba(255,250,240,${0.15 + r() * 0.35})`
      g.beginPath()
      g.ellipse(x, y, s, s * 0.6, 0, 0, Math.PI * 2)
      g.fill()
    }
  })
}

// Bright, out-of-focus garden seen through the window.
export function garden() {
  const r = seeded(19)
  return paint(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#fff8de')
    sky.addColorStop(0.3, '#fbe9b6')
    sky.addColorStop(0.6, '#d8d39a')
    sky.addColorStop(1, '#a9b878')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    g.filter = 'blur(14px)'
    for (let i = 0; i < 70; i++) {
      const x = r() * w,
        y = h * (0.25 + r() * 0.8),
        s = 30 + r() * 90
      g.fillStyle = `hsla(${62 + r() * 34} ${22 + r() * 20}% ${58 + r() * 20}% / ${0.3 + r() * 0.35})`
      g.beginPath()
      g.ellipse(x, y, s, s * 0.7, 0, 0, Math.PI * 2)
      g.fill()
    }
    g.filter = 'blur(3px)'
    for (let i = 0; i < 70; i++) {
      const x = r() * w,
        y = h * (0.3 + r() * 0.65),
        s = 4 + r() * 7
      g.fillStyle = `rgba(255,255,246,${0.6 + r() * 0.4})`
      g.beginPath()
      g.arc(x, y, s, 0, Math.PI * 2)
      g.fill()
    }
    g.filter = 'blur(40px)'
    const sun = g.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.3, h * 0.2, w * 0.5)
    sun.addColorStop(0, '#fffdf0f0')
    sun.addColorStop(1, '#fffdf000')
    g.fillStyle = sun
    g.fillRect(0, 0, w, h)
    g.filter = 'none'
  })
}

// Glazed crock with a hand-painted green sprig.
export function sprig() {
  return paint(1024, 256, (g, w, h) => {
    g.fillStyle = '#f2e6cc'
    g.fillRect(0, 0, w, h)
    for (const cx of [128, 384, 640, 896]) {
      g.strokeStyle = '#6f8a55'
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(cx - 50, 190)
      g.quadraticCurveTo(cx, 120, cx + 40, 70)
      g.stroke()
      for (let i = 0; i < 6; i++) {
        const t = i / 6,
          x = cx - 50 + 90 * t,
          y = 190 - 120 * t,
          side = i % 2 ? 1 : -1
        g.fillStyle = i % 3 ? '#7f9a62' : '#93ab74'
        g.beginPath()
        g.ellipse(x + side * 18, y - 6, 22, 9, side * 0.7 - 0.3, 0, Math.PI * 2)
        g.fill()
      }
    }
  })
}

// Oven window: dark glass with a warm glow and the two heating elements.
export function ovenGlow() {
  return paint(512, 256, (g, w, h) => {
    g.fillStyle = '#1a0c06'
    g.fillRect(0, 0, w, h)
    const glow = g.createRadialGradient(w * 0.62, h * 0.5, 4, w * 0.6, h * 0.55, w * 0.55)
    glow.addColorStop(0, '#ffd27a')
    glow.addColorStop(0.18, '#ff9a32')
    glow.addColorStop(0.5, '#a8420f')
    glow.addColorStop(1, '#2a1006')
    g.fillStyle = glow
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffb45a'
    g.lineWidth = 6
    g.filter = 'blur(2px)'
    for (const y of [26, 230]) {
      g.beginPath()
      g.moveTo(30, y)
      g.lineTo(w - 30, y)
      g.stroke()
    }
    g.filter = 'none'
    g.strokeStyle = '#3a1a0a'
    g.lineWidth = 4
    for (let x = 40; x < w - 30; x += 28) {
      g.beginPath()
      g.moveTo(x, 150)
      g.lineTo(x + 10, 200)
      g.stroke()
    }
  })
}

// Cinnamon bark: rough, dark-to-warm brown along the stick.
export function bark() {
  const r = seeded(23)
  return paint(128, 512, (g, w, h) => {
    g.fillStyle = '#8a4321'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 400; i++) {
      g.fillStyle = r() > 0.5 ? '#a8582c70' : '#5e2a1270'
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 6 + r() * 30)
    }
  })
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
