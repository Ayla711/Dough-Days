import { Box3, Vector3 } from 'three'
import type { Strip } from './fold.ts'
import { carry, rollRadius, stackHeight } from './fold.ts'
import type { Filling, Piece } from './fill.ts'
import { sprinkles } from './fill.ts'
import { floor } from './loaf.ts'
import { nest, type Shaped } from './shape.ts'

// Approximate effective densities in kg/m³. A porous nut and a solid
// chocolate chip slip differently through the same expanding dough.
// These are game parameters, not measurements of a particular recipe.
const density = { pistachios: 810, raisins: 1190, walnuts: 760, cranberries: 1160, chips: 1290, olives: 1040, petals: 540 }
const ticks = 48
const metre = 0.086
const viscosity = 48000

// Bind each folded inclusion to a material point between the centre and a
// surface vertex. The mesh keeps the same vertex indices through shaping.
// For the inverted basket we sample nest at the mirrored material direction.
function bind(strip: Strip, piece: Piece, unit: Float32Array) {
  const [x, y, z] = carry(
    strip,
    { left: 1, right: 1, press: 1, roll: 1 },
    piece.x,
    floor + strip.thick,
    piece.z,
  )
  const r = rollRadius(strip.z1 - strip.z0, stackHeight(strip, 1))
  const half = (strip.xb - strip.xa) * 0.535 + r * 0.25
  const along = Math.min(0.99, Math.abs(x - (strip.xa + strip.xb) / 2) / half)
  const ux = Math.sign(x - (strip.xa + strip.xb) / 2) * (1 - (1 - along) ** (1 / 1.7))
  const ring = Math.sqrt((1 - ux * ux) / (1 - along ** 3.2))
  const material = new Vector3(ux, ((y - floor - r) / r) * ring, (z / r) * ring)
  const fraction = Math.min(0.91, material.length())
  const axis = material.normalize()
  let vertex = 0,
    best = -Infinity
  for (let i = 0; i < unit.length; i += 3) {
    const dot = unit[i] * axis.x + unit[i + 1] * axis.y + unit[i + 2] * axis.z
    if (dot > best) {
      best = dot
      vertex = i
    }
  }
  const radius = sprinkles[piece.kind].wide * piece.size * 0.56
  return {
    piece,
    radius,
    fraction,
    vertex,
    axis,
    inverseMass: 1 / (density[piece.kind] * radius ** 3),
    position: new Vector3(),
    anchor: new Vector3(),
    slip: new Vector3(),
    afterRise: new Vector3(),
  }
}

export function fermentation(strip: Strip, fill: Filling, unit: Float32Array) {
  const particles = fill.pieces.map((p) => bind(strip, p, unit))
  const basket = new Float32Array(3 * (particles.length + 6))
  particles.forEach(({ axis }, i) => basket.set([axis.x, -axis.y, -axis.z], i * 3))
  basket.set([0, 1, 0, 0, -1, 0, 1, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, -1], particles.length * 3)
  const surface = new Float32Array(basket.length)
  const centre = new Vector3(),
    half = new Vector3(),
    delta = new Vector3()
  const box = new Box3()
  let risen = 0,
    proofed = 0
  // Slip is stored in dough coordinates, so a change in shape advects
  // the accumulated displacement too. Gravity always points down in room space.
  function solve(
    xyz: Float32Array,
    scale: Vector3,
    inverted: boolean,
    seconds: number,
    rho: number,
    low: number,
  ) {
    box.setFromArray(xyz)
    box.min.y = Math.max(box.min.y, low)
    box.getCenter(centre).multiply(scale)
    box.getSize(half).multiply(scale).multiplyScalar(0.5)
    const sign = inverted ? -1 : 1
    for (const [i, p] of particles.entries()) {
      p.anchor
        .fromArray(xyz, inverted ? 3 * i : p.vertex)
        .multiply(scale)
        .lerp(centre, 1 - p.fraction)
      // Overdamped settling. The surrounding network resists relative
      // motion; gas expansion reduces the density of its continuous phase.
      const speed =
        (2 * 9.81 * (density[p.piece.kind] - rho) * (p.radius * metre) ** 2) / (9 * viscosity * metre)
      p.slip.multiplyScalar(Math.exp(-seconds / 5200))
      p.slip.y -= (sign * seconds * speed) / half.y
      p.position
        .set(p.slip.x, sign * p.slip.y, sign * p.slip.z)
        .multiply(half)
        .add(p.anchor)
    }
    // Position-based contacts. Push the lighter piece farther. The inset
    // ellipsoid conservatively keeps the bodies inside the skin.
    for (let pass = 0; pass < (seconds ? 5 : 12); pass++) {
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]
        for (let j = 0; j < i; j++) {
          const b = particles[j]
          const min = a.radius + b.radius,
            sq = a.position.distanceToSquared(b.position)
          if (sq >= min * min) continue
          delta.subVectors(a.position, b.position)
          if (sq < 1e-14) delta.set(1, 0, 0)
          delta.setLength((min - Math.sqrt(sq)) / (a.inverseMass + b.inverseMass))
          a.position.addScaledVector(delta, a.inverseMass)
          b.position.addScaledVector(delta, -b.inverseMass)
        }
      }
      for (const p of particles) {
        const margin = p.radius + 0.044
        delta.subVectors(p.position, centre)
        const norm = Math.hypot(
          delta.x / Math.max(0.01, half.x - margin),
          delta.y / Math.max(0.01, half.y - margin),
          delta.z / Math.max(0.01, half.z - margin),
        )
        if (norm > 1) p.position.copy(centre).addScaledVector(delta, 1 / norm)
      }
    }
    for (const p of particles) {
      p.slip.subVectors(p.position, p.anchor).divide(half)
      p.slip.y *= sign
      p.slip.z *= sign
    }
  }

  const one = new Vector3(1, 1, 1),
    scale = new Vector3()
  // Fixed substeps also run when an animation jumps to its last frame.
  function rise(p: number, xyz: Float32Array, fit: number, start: readonly number[], end: readonly number[]) {
    if (!particles.length) return
    const last = Math.round(p * ticks)
    while (risen <= last) {
      const t = risen / ticks
      const sx = fit * (start[0] + (end[0] - start[0]) * t),
        sy = fit * (start[1] + (end[1] - start[1]) * t)
      const rho = (1050 * fit ** 3 * start[0] ** 2 * start[1]) / (sx * sx * sy)
      solve(xyz, scale.set(sx, sy, sx), false, risen === 0 ? 0 : 3600 / ticks, rho, 0)
      risen++
    }
    if (last === ticks) for (const a of particles) a.afterRise.copy(a.slip)
  }
  function shape(xyz: Float32Array) {
    if (!particles.length) return
    for (const a of particles) a.slip.copy(a.afterRise)
    solve(xyz, one, false, 0, 0, 0)
    proofed = 0
  }
  function proof(p: number, s: Shaped) {
    if (!particles.length) return
    while (proofed <= Math.round(p * ticks)) {
      const t = proofed / ticks
      nest(basket, surface, s.kind, s.tight, t)
      solve(surface, one, true, proofed === 0 ? 0 : 1800 / ticks, 550 / (1 + 0.48 * t), 0)
      proofed++
    }
  }
  function finish(xyz: Float32Array, low: number) {
    if (!particles.length) return []
    solve(xyz, one, false, 0, 0, low)
    return particles.map(({ piece, radius, position: { x, y, z } }) => ({ piece, radius, x, y, z }))
  }
  return { rise, shape, proof, finish, particles }
}
