// The dough as a sheet: pressing it flat, pulling its edges out, mending it,
// and measuring how thin it has got and how much of the board it covers.
// Pure maths over the dough's points (x, y, z triples in the dough's own
// space), so tests can load it.

import { floor } from './loaf.ts'
import { metre } from './room.ts'

/** The sheet to aim for: a rounded rectangle on the table. Half its width
 *  and depth, and the radius of its corners. It just fits the flour ring. */
export const board = { x: 2.45, z: 1.65, corner: 0.7 }
/** Dough thinner than `sheer` lets the table show through; thinner than
 *  `torn` it has a hole. */
export const sheer = 0.07,
  torn = 0.04
/** Hands press dough down to about this thick; pulling thins it further. */
export const slab = 0.24
/** How much of the board the sheet has to cover before moving on. */
export const enough = 0.8

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Which points lie on the table: the dough's underside. They slide with the
 *  rest but are never lifted. */
export function underside(xyz: Float32Array) {
  const base = new Uint8Array(xyz.length / 3)
  for (let j = 0; j < base.length; j++) base[j] = xyz[j * 3 + 1] <= floor + 1e-5 ? 1 : 0
  return base
}

/** Hands leave dough a little uneven: how much thicker or thinner than
 *  level it is pressed at (x, z), -1 to 1. */
const uneven = (x: number, z: number) =>
  0.6 * Math.sin(1.9 * x + 0.7 * z + 1.3) * Math.sin(1.3 * z - 0.8 * x + 0.4) +
  0.4 * Math.sin(3.7 * x - 1.1 * z) * Math.sin(2.9 * z + 1.7 * x + 2)

const rough = 0.15

/** Pressing alone gets the sheet no thinner than this. */
export const pressed = 0.19

/** How much of the sheet's thickness a point of the dough has, from how
 *  high up the ball it began (`up`, -1 at the bottom to 1 at the top): the
 *  points round the ball's middle end up at the rim of the sheet, where the
 *  dough rolls over and down to the table like the edge of a pillow. */
export const lipAt = (up: number) => Math.sqrt(Math.max(0, 1 - clamp((0.45 - up) / 0.65, 0, 1) ** 2))

/** A flat palm pushed down at (px, pz). While the dough stands higher than
 *  a slab, the palms squash the whole of it: everything near that is higher
 *  than them is levelled, and the dough spreads a little; `by` is how far the palm goes down this
 *  time. Once it is a slab, pressing on squeezes the dough out from under
 *  the palm, so it gets thinner there and the sheet wider. Returns how far
 *  the dough gave; 0 when pressing does no more. `lip` is each point's
 *  share of the thickness (see `lipAt`); without it the slab is flat to its
 *  edge. */
export function press(
  xyz: Float32Array,
  px: number,
  pz: number,
  by: number,
  lip?: Float32Array,
  radius = 2.6,
) {
  const r2 = radius * radius
  let top = floor,
    mx = 0,
    mz = 0
  for (let i = 0; i < xyz.length; i += 3) {
    const d2 = (xyz[i] - px) ** 2 + (xyz[i + 2] - pz) ** 2
    if (d2 < r2 * 0.3 && xyz[i + 1] > top) top = xyz[i + 1]
    mx += (xyz[i] * 3) / xyz.length
    mz += (xyz[i + 2] * 3) / xyz.length
  }
  if (top <= slab * (1 + rough) + 1e-3) return squeeze(xyz, px, pz, by)
  // The marks hands leave only show once the dough is nearly a slab.
  const marks = (at: number) => rough * smooth(slab * 2.5, slab, at)
  const was = top / (1 + marks(top)),
    level = Math.max(slab, was - by),
    sunk = was - level
  // The lower it is already, the more a push spreads it rather than
  // squeezing the air out.
  const spread = 0.05 + 0.09 * smooth(1.3, 0.4, top)
  for (let i = 0; i < xyz.length; i += 3) {
    const dx = xyz[i] - px,
      dz = xyz[i + 2] - pz,
      q = (dx * dx + dz * dz) / r2
    if (q > 6) continue
    // The palm is flat across its middle and rounds off toward its edge.
    // Its rim only rounds over once it is low: a ball has none.
    const edge = lip ? 1 - (1 - lip[i / 3]) * smooth(slab * 4, slab * 1.5, level) : 1
    const over = xyz[i + 1] - floor - (level - floor) * edge * (1 + marks(level) * uneven(xyz[i], xyz[i + 2]))
    if (over > 0) xyz[i + 1] -= over * (1 - smooth(0.45, 1.3, q))
    // It spreads out from its own middle, wherever the palm came down.
    const push = spread * sunk * Math.exp(-1.2 * q)
    xyz[i] += (xyz[i] - mx) * push
    xyz[i + 2] += (xyz[i + 2] - mz) * push
  }
  return sunk
}

/** The slab under a palm at (px, pz) is squeezed outward: thinner under the
 *  palm, and pushed out all round it. */
function squeeze(xyz: Float32Array, px: number, pz: number, by: number, radius = 1.05) {
  const r2 = radius * radius,
    k = 1.2
  let thick = 0
  for (let i = 0; i < xyz.length; i += 3)
    if ((xyz[i] - px) ** 2 + (xyz[i + 2] - pz) ** 2 < r2 * 0.1) thick = Math.max(thick, xyz[i + 1] - floor)
  // It gives less and less as it nears the thinnest a palm can press it.
  const give = Math.min(by, 0.05) * 1.6 * smooth(pressed, pressed + 0.06, thick)
  if (give <= 1e-4) return 0
  for (let i = 0; i < xyz.length; i += 3) {
    const dx = xyz[i] - px,
      dz = xyz[i + 2] - pz,
      q = (dx * dx + dz * dz) / r2
    if (q > 5) continue
    const w = give * Math.exp(-k * q),
      widen = w * (2 - 2 * k * q)
    xyz[i] += dx * w
    xyz[i + 2] += dz * w
    const was = xyz[i + 1] - floor
    if (was <= 0) continue
    const next = was / clamp(1 + widen, 0.7, 1.4)
    // Dough that is already thin isn't pressed thinner still.
    xyz[i + 1] =
      floor +
      was +
      (next - was) *
        (next > was ? smooth(slab * 1.1, slab * 0.6, was) : smooth(pressed * 0.8, pressed + 0.05, was))
  }
  return give
}

/** The dough around (px, pz) is dragged by (dx, dz) across the table. What
 *  lies ahead of the hand goes along with it; what lies behind is drawn out
 *  after it and gets thinner, by as much as it is spread. Keep each step
 *  small (see `tug`). */
function drag(xyz: Float32Array, px: number, pz: number, dx: number, dz: number, radius: number) {
  const r2 = radius * radius,
    k = 1.5,
    far = Math.hypot(dx, dz)
  if (far < 1e-9) return
  for (let i = 0; i < xyz.length; i += 3) {
    const ox = xyz[i] - px,
      oz = xyz[i + 2] - pz,
      ahead = (ox * dx + oz * dz) / far
    // Ahead of the hand only the distance to its side counts.
    const q = (ox * ox + oz * oz - (ahead > 0 ? ahead * ahead : 0)) / r2
    if (q > 5) continue
    const w = Math.exp(-k * q)
    xyz[i] += w * dx
    xyz[i + 2] += w * dz
    const thick = xyz[i + 1] - floor
    if (thick <= 0 || ahead >= 0) continue
    xyz[i + 1] = floor + thick / Math.min(1.6, 1 - ((2 * k) / r2) * w * ahead * far)
  }
}

/** Pulls the dough held at (px, pz) by (dx, dz), in small steps so a long
 *  pull thins the sheet evenly. Returns where the held spot ends up. */
export function tug(xyz: Float32Array, px: number, pz: number, dx: number, dz: number, radius = 1.25) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.06))
  for (let s = 0; s < steps; s++) {
    drag(xyz, px, pz, dx / steps, dz / steps, radius)
    px += dx / steps
    pz += dz / steps
  }
  return [px, pz] as [number, number]
}

/** Pinches thin dough around (px, pz) back together: holes close and sheer
 *  patches thicken a little. `base` marks the underside (see `underside`). */
export function mend(xyz: Float32Array, base: Uint8Array, px: number, pz: number, radius = 0.55) {
  const r2 = radius * radius,
    to = sheer * 1.6
  let mended = false
  for (let j = 0; j < base.length; j++) {
    if (base[j]) continue
    const i = j * 3,
      q = ((xyz[i] - px) ** 2 + (xyz[i + 2] - pz) ** 2) / r2,
      thick = xyz[i + 1] - floor
    if (q >= 1 || thick >= to) continue
    xyz[i + 1] += (to - thick) * 0.5 * (1 - q)
    mended = true
  }
  return mended
}

/** A map of the table, seen from above, of how high the dough stands. */
export const grid = { cell: 0.1, x: 3.4, z: 2.6 }
const across = Math.round((grid.x * 2) / grid.cell),
  deep = Math.round((grid.z * 2) / grid.cell)

/** Is the table point (x, z) on the board? */
export function onBoard(x: number, z: number) {
  const ax = Math.abs(x) - (board.x - board.corner),
    az = Math.abs(z) - (board.z - board.corner)
  if (ax > board.corner || az > board.corner) return false
  return ax <= 0 || az <= 0 || ax * ax + az * az <= board.corner * board.corner
}

export type Survey = {
  /** Height of the dough's top over each cell of the table; 0 for bare table. */
  high: Float32Array
  /** How much of the board is under dough that isn't torn, 0 to 1. */
  cover: number
  /** The highest point of the dough. */
  tall: number
  /** Cells of sheer dough and of holes. */
  sheer: number
  holes: number
}

/** Looks at the dough from above: `index` lists its triangles, `turn` is how
 *  far it has been rotated on the table. */
export function survey(xyz: Float32Array, index: ArrayLike<number>, turn = 0): Survey {
  const high = new Float32Array(across * deep),
    cos = Math.cos(turn),
    sin = Math.sin(turn),
    { cell } = grid
  let tall = 0
  // Table x and z of a point, in cells.
  const cx = (i: number) => (xyz[i] * cos + xyz[i + 2] * sin + grid.x) / cell,
    cz = (i: number) => (-xyz[i] * sin + xyz[i + 2] * cos + grid.z) / cell
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3,
      b = index[t + 1] * 3,
      c = index[t + 2] * 3
    const ax = cx(a),
      az = cz(a),
      bx = cx(b),
      bz = cz(b),
      ux = cx(c),
      uz = cz(c)
    tall = Math.max(tall, xyz[a + 1])
    // Cell centres are at whole numbers plus a half.
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, ux) - 0.5)),
      x1 = Math.min(across - 1, Math.floor(Math.max(ax, bx, ux) - 0.5)),
      z0 = Math.max(0, Math.ceil(Math.min(az, bz, uz) - 0.5)),
      z1 = Math.min(deep - 1, Math.floor(Math.max(az, bz, uz) - 0.5))
    if (x1 < x0 || z1 < z0) continue
    const area = (bx - ax) * (uz - az) - (ux - ax) * (bz - az)
    if (Math.abs(area) < 1e-9) continue
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const qx = x + 0.5,
          qz = z + 0.5
        const wb = ((qx - ax) * (uz - az) - (ux - ax) * (qz - az)) / area,
          wc = ((bx - ax) * (qz - az) - (qx - ax) * (bz - az)) / area
        if (wb < 0 || wc < 0 || wb + wc > 1) continue
        const y = xyz[a + 1] + wb * (xyz[b + 1] - xyz[a + 1]) + wc * (xyz[c + 1] - xyz[a + 1])
        if (y > high[z * across + x]) high[z * across + x] = y
      }
  }
  let on = 0,
    covered = 0,
    thin = 0,
    holes = 0
  // The rim of the dough tapers to nothing, which is no hole: thin places
  // only count away from bare table.
  const rim = (x: number, z: number) => {
    for (let dz = -4; dz <= 4; dz++)
      for (let dx = -4; dx <= 4; dx++) {
        const qx = x + dx,
          qz = z + dz
        if (qx < 0 || qz < 0 || qx >= across || qz >= deep || high[qz * across + qx] === 0) return true
      }
    return false
  }
  for (let z = 0; z < deep; z++)
    for (let x = 0; x < across; x++) {
      const h = high[z * across + x] - floor,
        inside = onBoard((x + 0.5) * cell - grid.x, (z + 0.5) * cell - grid.z)
      if (inside) on++
      if (high[z * across + x] === 0) continue
      // Sheer shows little by little; it counts once it is plain to see.
      if (h >= (sheer + torn) / 2) {
        if (inside) covered++
      } else if (rim(x, z)) {
        if (inside && h >= torn) covered++
      } else if (h < torn) holes++
      else {
        thin++
        if (inside) covered++
      }
    }
  return { high, cover: covered / on, tall, sheer: thin, holes }
}

/** The dough's height over the table point (x, z); 0 for bare table. */
export function heightAt(s: Survey, x: number, z: number) {
  const ix = Math.floor((x + grid.x) / grid.cell),
    iz = Math.floor((z + grid.z) / grid.cell)
  if (ix < 0 || iz < 0 || ix >= across || iz >= deep) return 0
  return s.high[iz * across + ix]
}

/** Is the table point (x, z) within `reach` of bare table? */
export function nearEdge(s: Survey, x: number, z: number, reach = 0.5) {
  for (let a = 0; a < 12; a++) {
    const qx = x + Math.cos((a * Math.PI) / 6) * reach,
      qz = z + Math.sin((a * Math.PI) / 6) * reach
    if (heightAt(s, qx, qz) === 0) return true
  }
  return false
}

/** The rolling pin, the kitchen's own: half the length of its barrel
 *  (25 cm long), its radius (3 cm), and the thinnest it rolls dough. */
export const pin = { half: 0.125 / metre, radius: 0.03 / metre, thin: 0.13 }
// Pressure falls off beyond the ends of the barrel. Use the same falloff
// for the moving skin and for the lasting indentation in the dough.
export const pinPressure = (s: number) => 1 - smooth(pin.half, pin.half + 0.55, Math.abs(s))

/** How far past the outline rolled dough can spread. */
const spill = 0.15
/** How much of the dough a pass squeezes out goes to making it wider. */
const yieldTo = 0.22
/** A pass only counts as a new one after this much rolling. */
const stride = 0.6

/** A pin lying across the dough: where the middle of its barrel is on the
 *  table, which way its axis runs, how high its underside is above the
 *  table, and the level this pass presses the dough to. */
export type Roller = {
  x: number
  z: number
  ax: number
  az: number
  level: number
  pass: number
  /** Which way it was last rolled, and how far since the pass began. */
  way: number
  run: number
  /** How much of the dough ahead had no room left to go. */
  held: number
}
export const roller = (x = 0, z = 0): Roller => ({
  x,
  z,
  ax: 1,
  az: 0,
  level: 0,
  pass: 0,
  way: 0,
  run: 0,
  held: 0,
})

// Resist the outward component gradually. A tangential stroke can still
// move along the rim, and rolling back never catches on a corner.
function flow(x: number, push: number, extent: number) {
  return x * push <= 0 ? push : push * smooth(extent + spill, extent - 0.36, Math.abs(x))
}

/** How high above the table the pin's underside is when it lies on the
 *  dough without pressing it; 0 on bare table. Points are in table space
 *  (see `rollTo`). */
export function seat(xyz: Float32Array, r: Roller, turn = 0) {
  const cos = Math.cos(turn),
    sin = Math.sin(turn),
    r2 = pin.radius * pin.radius
  let top = 0
  for (let i = 0; i < xyz.length; i += 3) {
    const x = xyz[i] * cos + xyz[i + 2] * sin - r.x,
      z = -xyz[i] * sin + xyz[i + 2] * cos - r.z,
      s = x * r.ax + z * r.az
    if (Math.abs(s) > pin.half) continue
    const t = z * r.ax - x * r.az
    if (t * t >= r2) continue
    const h = xyz[i + 1] - floor - (pin.radius - Math.sqrt(r2 - t * t))
    if (h > top) top = h
  }
  return top
}

/** The level a pass of the pin presses dough to that stands `high`. */
export const bite = (high: number) =>
  Math.min(high, Math.max(pin.thin, high - 0.45 * (high - pin.thin) - 0.02))

/** Lays the pin on the dough where it is: it rests on top, and the next
 *  roll is a fresh pass. */
export function settle(xyz: Float32Array, r: Roller, turn = 0) {
  r.level = seat(xyz, r, turn)
  r.pass = bite(r.level)
  r.way = r.run = r.held = 0
}

/** Rolls the pin to the table point (x, z). What it rolls over is pressed
 *  down to the pass's level, a share of it each pass and never thinner than
 *  `pin.thin`; the dough squeezed out goes ahead of the pin while there is
 *  room inside the outline, and out along the pin where there isn't.
 *  Sliding the pin along its own axis only levels. `lip` is each point's
 *  share of the thickness (see `lipAt`), `turn` how far the dough has been
 *  rotated on the table. Returns how much the dough gave. */
export function rollTo(xyz: Float32Array, r: Roller, x: number, z: number, lip?: Float32Array, turn = 0) {
  const cos = Math.cos(turn),
    sin = Math.sin(turn)
  // Into table space, where the outline is square to the axes.
  if (turn)
    for (let i = 0; i < xyz.length; i += 3) {
      const px = xyz[i],
        pz = xyz[i + 2]
      xyz[i] = px * cos + pz * sin
      xyz[i + 2] = -px * sin + pz * cos
    }
  const far = Math.hypot(x - r.x, z - r.z),
    steps = Math.max(1, Math.ceil(far / 0.06)),
    r2 = pin.radius * pin.radius
  let gave = 0
  for (let n = 0; n < steps && far > 1e-6; n++) {
    const mx = (x - r.x) / (steps - n),
      mz = (z - r.z) / (steps - n)
    r.x += mx
    r.z += mz
    // Rolling is what it travels across its axis.
    const d = mz * r.ax - mx * r.az,
      way = Math.sign(d) || r.way || 1,
      high = seat(xyz, r)
    if (way !== r.way && r.way && r.run >= stride) {
      r.pass = bite(Math.min(high, r.level))
      r.run = 0
    }
    r.way = way
    r.run += Math.abs(d)
    // It takes a bite out of what it rides up on, and drops onto anything
    // lower than this pass's level. It climbs and sinks as it goes, never
    // in a step: that would leave a ridge across the dough.
    const want = Math.min(high, Math.max(r.pass, bite(high))),
      slope = 0.3 * Math.hypot(mx, mz) + 1e-3
    r.level = Math.min(high, r.level + clamp(want - r.level, -slope, slope))
    // How thick the dough just ahead of the barrel still is.
    let fresh = 0
    for (let i = 0; i < xyz.length; i += 3) {
      const ox = xyz[i] - r.x,
        oz = xyz[i + 2] - r.z,
        t = (oz * r.ax - ox * r.az) * way
      if (t < 0 || t > pin.radius || Math.abs(ox * r.ax + oz * r.az) > pin.half) continue
      if (xyz[i + 1] - floor > fresh) fresh = xyz[i + 1] - floor
    }
    // Even dough rolled thin gives a little more each time.
    const squeezed = fresh > 1e-4 ? Math.max(1 - r.level / fresh, 0.2) : 0,
      out = Math.abs(d) * squeezed * yieldTo,
      ex = -r.az * way,
      ez = r.ax * way
    // The dough's middle and reach along the pin, for spreading sideways.
    let xx = 0,
      zz = 0,
      lo = 1e9,
      hi = -1e9
    for (let i = 0; i < xyz.length; i += 3) {
      xx += xyz[i] ** 2
      zz += xyz[i + 2] ** 2
      const s = (xyz[i] - r.x) * r.ax + (xyz[i + 2] - r.z) * r.az
      if (s < lo) lo = s
      if (s > hi) hi = s
    }
    // Once the material has spread over the work area, subsequent passes
    // level it without draining the centre into a stationary wall of dough.
    // Track both axes so a long, narrow sheet still has room to widen.
    const count = xyz.length / 3,
      spreadX = Math.sqrt(xx / count) / board.x,
      spreadZ = Math.sqrt(zz / count) / board.z,
      giveX = smooth(0.7, 0.6, spreadX),
      giveZ = smooth(0.76, 0.63, spreadZ),
      mid = (lo + hi) / 2,
      reach = Math.max(0.5, (hi - lo) / 2),
      side = out * (0.35 + 0.65 * r.held) * 1.6
    let blocked = 0,
      ahead = 0
    for (let i = 0; i < xyz.length; i += 3) {
      const ox = xyz[i] - r.x,
        oz = xyz[i + 2] - r.z,
        s = ox * r.ax + oz * r.az,
        t = oz * r.ax - ox * r.az,
        along = 1 - smooth(pin.half - 0.1, pin.half + 0.5, Math.abs(s))
      // Under the barrel nothing stands higher than the barrel.
      if (t * t < r2) {
        const edge = lip ? 1 - (1 - lip[i / 3]) * smooth(slab * 4, slab * 1.5, r.level) : 1,
          cap = r.level * edge + pin.radius - Math.sqrt(r2 - t * t),
          over = xyz[i + 1] - floor - cap
        if (over > 0) {
          const w = pinPressure(s)
          xyz[i + 1] -= over * w
          gave += over * w
        }
      }
      if (out <= 0) continue
      const w = along * smooth(-0.3, 0.3, t * way)
      const q = clamp((s - mid) / reach, -1, 1)
      // Round off the corners as they approach the edge of the flour.
      const radius2 = (xyz[i] / 3.15) ** 2 + (xyz[i + 2] / 2.6) ** 2
      const corner = smooth(1, 0.83, radius2)
      const dx = flow(xyz[i], ex * out * w, board.x) * giveX
      const dz = flow(xyz[i + 2], ez * out * w, board.z) * giveZ
      blocked += out * w - dx * ex - dz * ez
      ahead += out * w
      const vx = dx + flow(xyz[i], r.ax * side * q, board.x) * giveX
      const vz = dz + flow(xyz[i + 2], r.az * side * q, board.z) * giveZ
      xyz[i] += xyz[i] * vx > 0 ? vx * corner : vx
      xyz[i + 2] += xyz[i + 2] * vz > 0 ? vz * corner : vz
    }
    r.held = ahead > 0 ? blocked / ahead : 0
  }
  if (turn)
    for (let i = 0; i < xyz.length; i += 3) {
      const px = xyz[i],
        pz = xyz[i + 2]
      xyz[i] = px * cos - pz * sin
      xyz[i + 2] = px * sin + pz * cos
    }
  return gave
}

// The barrel is an unoriented line. Choose the nearer perpendicular so
// reversing the stroke reverses spin without flipping the handles.
export function steer(r: Roller, dx: number, dz: number) {
  const distance = Math.hypot(dx, dz)
  if (distance < 0.0001) return
  const sign = dz * r.ax - dx * r.az < 0 ? -1 : 1
  const ax = (sign * dz) / distance,
    az = (-sign * dx) / distance
  const angle = Math.atan2(r.ax * az - r.az * ax, r.ax * ax + r.az * az)
  const next = Math.atan2(r.az, r.ax) + angle * (1 - Math.exp(-distance / 0.18))
  r.ax = Math.cos(next)
  r.az = Math.sin(next)
}
