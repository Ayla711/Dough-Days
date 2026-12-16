export type Point = { x: number; y: number; z: number }
/** The 21 landmarks of one hand, and which hand the tracker takes it for. */
export type Hand = Point[] & { side?: 'left' | 'right' }
export const length = (a: Point, b: Point) =>
  Math.hypot(((a.x - b.x) * 4) / 3, a.y - b.y)
const bones = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [17, 0],
]
// Motion-adaptive low-pass filter with time-based cutoffs, one state per landmark.
class Filter {
  p: Point = { x: 0, y: 0, z: 0 }
  speed = 0
  update(raw: Point, dt: number, initial: boolean) {
    const q = { x: 1 - raw.x, y: raw.y, z: raw.z }
    if (initial) {
      this.p = q
      this.speed = 0
      return q
    }
    const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt))
    this.speed += alpha(1.5) * (length(q, this.p) / dt - this.speed)
    const a = alpha(1.6 + this.speed * 5)
    for (const k of ['x', 'y', 'z'] as const)
      this.p[k] += a * (q[k] - this.p[k])
    return { ...this.p }
  }
}
export function cameraInput(
  video: HTMLVideoElement,
  overlay: HTMLCanvasElement,
  status: (state: string, reason?: string) => void,
  onHands: (h: Map<number, Hand>, time: number) => void,
  /** How long (ms) a hand that drops out of sight keeps its id, so that it
   *  comes back as the same hand. */
  hold = 0,
) {
  let worker: Worker | undefined,
    stream: MediaStream | undefined,
    token = 0,
    timer = 0,
    timeout = 0
  const ctx = overlay.getContext('2d')!
  const filters = [0, 1].map(() =>
    Array.from({ length: 21 }, () => new Filter()),
  )
  const previous = new Map<number, Hand>(),
    seen = [0, 0]
  let time = 0
  function process(raw: Hand[], t: number, sides: (string | undefined)[] = []) {
    const next = new Map<number, Hand>()
    const dt = Math.max(0.008, (t - time) / 1000)
    for (const [n, landmarks] of raw.entries()) {
      const p = { ...landmarks[0], x: 1 - landmarks[0].x }
      const ids = [0, 1].filter((i) => !next.has(i))
      const distance = (i: number) =>
        previous.has(i) ? length(previous.get(i)![0], p) : 0.6
      const id = ids.sort((a, b) => distance(a) - distance(b))[0]
      const hand: Hand = landmarks.map((q, k) =>
        filters[id][k].update(q, dt, dt > 0.3 || distance(id) > 0.35),
      )
      // The frames go to the tracker unmirrored, so it names the player's
      // own hand.
      const side = sides[n]?.toLowerCase()
      if (side === 'left' || side === 'right') hand.side = side
      next.set(id, hand)
    }
    for (const id of [0, 1]) if (t - seen[id] > hold) previous.delete(id)
    time = t
    const { width: w, height: h } = overlay
    ctx.clearRect(0, 0, w, h)
    next.forEach((hand, id) => {
      previous.set(id, hand)
      seen[id] = t
      ctx.strokeStyle = '#ffe2a6'
      ctx.lineWidth = 4
      for (const line of bones) {
        ctx.beginPath()
        for (const i of line) ctx.lineTo(hand[i].x * w, hand[i].y * h)
        ctx.stroke()
      }
      for (const p of hand) {
        ctx.beginPath()
        ctx.arc(p.x * w, p.y * h, 6, 0, Math.PI * 2)
        ctx.fillStyle = '#fff9ed'
        ctx.fill()
      }
    })
    onHands(next, t)
  }
  function stop(reason?: string) {
    ++token
    clearTimeout(timer)
    clearTimeout(timeout)
    stream?.getTracks().forEach((t) => t.stop())
    stream = undefined
    video.srcObject = null
    worker?.terminate()
    worker = undefined
    process([], performance.now())
    status('off', reason)
  }
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      stop(
        'Camera unavailable. Try HTTPS or localhost. Mouse controls are ready.',
      )
      return
    }
    const session = ++token
    status('asking')
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      })
      if (session !== token) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      stream = media
      video.srcObject = stream
      stream.getVideoTracks()[0].onended = () =>
        stop('Camera disconnected. Continue with the mouse.')
      await video.play()
      if (session !== token) return
      status('loading')
      const w = (worker = new Worker(
        new URL('./tracker.worker.ts', import.meta.url),
        { type: 'module' },
      ))
      const fail = (msg: string) => {
        if (session !== token) return
        console.warn(msg)
        stop('Hand tracking could not load. Mouse controls are ready.')
      }
      timeout = window.setTimeout(() => fail('Model timeout'), 25000)
      w.onerror = (e) => fail(e.message)
      async function sample() {
        if (session !== token) return
        if (document.hidden) {
          timer = window.setTimeout(sample, 250)
          return
        }
        try {
          const frame = await createImageBitmap(video)
          if (session !== token) {
            frame.close()
            return
          }
          w.postMessage({ frame, time: performance.now() }, [frame])
        } catch (e) {
          fail(String(e))
        }
      }
      w.onmessage = ({ data }) => {
        if (session !== token) return
        if (data.error) {
          fail(data.error)
          return
        }
        if (data.ready) {
          clearTimeout(timeout)
          status('on')
          sample()
          return
        }
        process(data.hands, data.time, data.sides)
        timer = window.setTimeout(
          sample,
          Math.max(0, 33 - (performance.now() - data.time)),
        )
      }
      w.postMessage({ root: new URL('./', document.baseURI).href })
    } catch (e) {
      if (session === token)
        stop(
          (e instanceof DOMException && e.name === 'NotAllowedError'
            ? 'Camera access denied.'
            : 'Camera unavailable.') + ' You can still play with the mouse.',
        )
    }
  }
  window.addEventListener('pagehide', () => stop())
  return { start, stop }
}
