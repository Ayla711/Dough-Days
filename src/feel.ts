import type { Step } from './flow'
import { button, el, toast } from './view'
import { icon } from './art'
export function effects() {
  let audio: AudioContext | undefined,
    sound = false
  let lastTap = 0,
    lastCrackle = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d')!
  sheet.id = 'fx'
  el('studio').append(sheet)
  let dirty = false
  const motes: {
    x: number
    y: number
    vx: number
    vy: number
    r: number
    time: number
    colour: string
  }[] = []
  function resize() {
    sheet.width = innerWidth
    sheet.height = innerHeight
  }
  resize()
  window.addEventListener('resize', resize)
  function note(freq: number, duration: number, volume: number, noise = false) {
    if (!audio || !sound) return
    const time = audio.currentTime
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    gain.connect(audio.destination)
    if (noise) {
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter()
      const buffer = audio.createBuffer(
        1,
        Math.ceil(audio.sampleRate * duration),
        audio.sampleRate,
      )
      const channel = buffer.getChannelData(0)
      for (let i = 0; i < channel.length; i++)
        channel[i] = Math.random() * 2 - 1
      source.buffer = buffer
      filter.type = 'lowpass'
      filter.frequency.value = freq
      source.connect(filter)
      filter.connect(gain)
      source.start()
    } else {
      const osc = audio.createOscillator()
      osc.frequency.value = freq
      if (freq < 250)
        osc.frequency.exponentialRampToValueAtTime(54, time + 0.13)
      osc.connect(gain)
      osc.start()
      osc.stop(time + duration)
    }
  }
  function ding() {
    note(880, 1, 0.065)
    note(1320, 1.4, 0.026)
  }
  button('audio').onclick = async () => {
    try {
      audio ??= new AudioContext()
      sound = !sound
      if (sound) {
        await audio.resume()
        note(660, 0.33, 0.04)
      } else await audio.suspend()
      const b = button('audio')
      b.title = sound ? 'Turn sound off' : 'Turn sound on'
      b.setAttribute('aria-label', b.title)
      b.innerHTML = icon(sound ? 'Volume2' : 'VolumeX', 22)
    } catch {
      toast('Sound unavailable in this browser.')
    }
  }
  // With a colour it is powder sprinkled from above; without, bench flour
  // puffing up from the dough.
  function dust(x: number, y: number, colour?: string) {
    const cinnamon = !!colour
    const t = performance.now()
    if (t - lastTap > 180) {
      if (!cinnamon) note(140, 0.19, 0.088)
      note(cinnamon ? 2400 : 610, 0.31, 0.11, true)
      lastTap = t
    }
    if (reduced.matches || motes.length > 180) return
    for (let j = 0; j < 11; j++) {
      const dx = Math.random() - 0.5
      motes.push({
        x: x * sheet.width + dx * 58,
        y: y * sheet.height + (cinnamon ? -70 : 0),
        vx: dx * 180,
        vy: cinnamon ? 60 : -35 - Math.random() * 90,
        r: 0.7 + Math.random() * 1.9,
        time: 0,
        colour: colour ?? '#fffbee',
      })
    }
  }
  // A cloud of steam let out at once, as when a lid comes off: x, y and
  // its width are fractions of the window.
  const cloud: { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number }[] = []
  function steam(x: number, y: number, width: number) {
    note(900, 0.9, 0.05, true)
    if (reduced.matches) return
    for (let i = 0; i < 36; i++) {
      const side = Math.random() * 2 - 1
      cloud.push({
        x: (x + side * width * 0.7) * sheet.width,
        y: y * sheet.height + (Math.random() - 0.3) * width * 0.3 * sheet.width,
        vx: side * 26,
        vy: -(70 + Math.random() * 130),
        r: width * sheet.width * (0.13 + Math.random() * 0.2),
        age: -Math.random() * 0.5,
        life: 1 + Math.random() * 1.1,
      })
    }
  }
  /** `bake` is where the served bake stands in the window (fractions
   *  across and down) and how many pixels one of its units is. */
  function draw(t: number, dt: number, stage: Step, bake: readonly [number, number, number] = [0.5, 0.574, 0]) {
    if (sound && stage === 'bake' && t > lastCrackle) {
      note(1300 + Math.random() * 2400, 0.08, 0.045, true)
      lastCrackle = t + 80 + Math.random() * 380
    }
    if (!dirty && !motes.length && !cloud.length && stage !== 'photo') return
    ctx.clearRect(0, 0, sheet.width, sheet.height)
    dirty = false
    for (let i = motes.length - 1; i >= 0; i--) {
      const q = motes[i]
      q.time += dt
      if (q.time > 0.54) {
        motes.splice(i, 1)
        continue
      }
      q.vy += 270 * dt
      q.x += q.vx * dt
      q.y += q.vy * dt
      ctx.globalAlpha = (1 - q.time / 0.54) * 0.93
      ctx.fillStyle = q.colour
      ctx.beginPath()
      ctx.arc(q.x, q.y, q.r, 0, 2 * Math.PI)
      ctx.fill()
      dirty = true
    }
    ctx.globalAlpha = 1
    for (let i = cloud.length - 1; i >= 0; i--) {
      const q = cloud[i]
      q.age += dt
      dirty = true
      if (q.age > q.life || stage !== 'bake') {
        cloud.splice(i, 1)
        continue
      }
      if (q.age < 0) continue
      const k = q.age / q.life
      q.x += q.vx * dt
      q.y += q.vy * dt * (1 - 0.6 * k)
      const r = q.r * (0.7 + 1.5 * k)
      const fade = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r)
      fade.addColorStop(0, 'rgba(255,250,240,' + Math.sin(Math.PI * Math.sqrt(k)) * 0.2 + ')')
      fade.addColorStop(1, 'rgba(255,250,240,0)')
      ctx.fillStyle = fade
      ctx.fillRect(q.x - r, q.y - r, 2 * r, 2 * r)
    }
    if (stage !== 'photo' || reduced.matches || document.body.dataset.plated === 'true') return
    const size = bake[2] * (sheet.width / innerWidth) || Math.min(sheet.width * 0.11, sheet.height * 0.177)
    for (let i = 0; i < 5; i++) {
      const age = (t * 0.00037 + i * 0.39) % 1
      const x =
        sheet.width * bake[0] +
        ((i - 2) * 0.33 + Math.sin(t * 0.002 + i * 4) * 0.08) * size
      const y = sheet.height * bake[1] - size * (1.45 + age * 1.28)
      const r = size * (0.095 + age * 0.24)
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(1, 2.05)
      const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      fade.addColorStop(
        0,
        'rgba(255,255,245,' + Math.sin(age * Math.PI) * 0.48 + ')',
      )
      fade.addColorStop(1, 'rgba(255,255,245,0)')
      ctx.fillStyle = fade
      ctx.fillRect(-r, -r, 2 * r, 2 * r)
      ctx.restore()
      dirty = true
    }
  }
  function crunch(x: number, y: number, crumbs = true) {
    if (!crumbs) return note(780, .08, .045, true)
    note(1250, .09, .078, true)
    note(360, .15, .04, true)
    if (reduced.matches) return
    for (let i = 0; i < 10; i++) {
      motes.push({
        x: x * sheet.width, y: y * sheet.height,
        vx: (Math.random() - .5) * 155, vy: -22 - Math.random() * 68,
        r: .9 + Math.random() * 1.5, time: 0, colour: i % 3 ? '#f1c586' : '#9a5527',
      })
    }
  }
  return { draw, dust, ding, steam, sheet, crunch }
}
