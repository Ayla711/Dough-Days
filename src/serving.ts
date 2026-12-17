import { Quaternion, Vector3 } from 'three'
import type { Cut } from './slice.ts'

const up = new Vector3(0, 1, 0)
// A slight angle exposes the crumb between the remaining slices.
const yaw = 0.15
export const cutGap = 0.075
const forward = new Vector3(0, 0, 1)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function ease(t: number) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

// Keep a slot for every slice, including the one being topped. Use the
// bounds of the entire bake along the cut, even for a narrow end crust.
export function serving(
  [nx, nz]: Cut['n'],
  edges: number[],
  along: [number, number],
  bottom: number,
  top: number,
  turn: number,
  originalSize: number,
  gaps: number[] = [],
) {
  const last = edges.length - 1
  const middle = (edges[0] + edges[last]) / 2
  const mid = (along[0] + along[1]) / 2
  const radius = (along[1] - along[0]) / 2
  const height = top - bottom
  const padding = [0]
  for (let i = 1; i < last; i++) padding.push(padding[i - 1] + Math.max(0.15, gaps[i - 1] ?? 0))
  const total = padding[last - 1]
  const halfRow = (edges[last] - edges[0] + total) / 2
  const size = Math.min(originalSize, 2.24 / halfRow, 1.56 / radius, 1.5 / height)
  const depth = radius * size
  const rowFront = 0.12
  const rowZ = rowFront - depth
  const front = rowFront + 0.4
  const angle = Math.atan2(nz, nx) - turn
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
  const slots = edges.slice(1).map((right, i) => {
    const d = (edges[i] + right) / 2
    const offset = i - (last - 1) / 2
    const shift = padding[i] - total / 2
    const x = (d - middle + shift) * size
    const half = (right - edges[i]) / 2
    // Expose the face nearer the middle. The end crust has only one face.
    const side = i === 0 || (i < last - 1 && d < middle) ? 1 : -1
    const pivot = new Vector3(nx * d - nz * mid, bottom + height / 2, nz * d + nx * mid)
    return { x, offset, shift, half, side, pivot }
  })

  // Rotate the whole row as a rigid unit. Moving the origins on straight
  // lines while the slices turn would collapse their gaps halfway through.
  function pose(i: number, align: number, out: number) {
    const slot = slots[i]
    const a = ease(align)
    const s = mix(originalSize, size, a)
    const q = new Quaternion().setFromAxisAngle(up, turn + delta * a)
    const p = new Vector3(nx, 0, nz)
      .multiplyScalar(mix(slot.offset * cutGap, slot.shift, a) - middle * a)
      .addScaledVector(new Vector3(-nz, 0, nx), -mid * a)
      .multiplyScalar(s)
      .applyQuaternion(q)
    p.y = -bottom * s
    p.z += rowZ * a
    const facing = new Quaternion().setFromAxisAngle(up, a * yaw)
    if (out <= 0)
      return {
        p: p.applyQuaternion(facing),
        q: q.premultiply(facing),
        size: s,
      }

    // Pull straight out through the slot first. During the turn even the
    // farthest corner of the slice must clear the front of the entire row.
    // Reverse the very same path to put it back.
    const pull = ease(out / 0.4)
    const roll = ease((out - 0.4) / 0.42)
    const land = ease((out - 0.82) / 0.18)
    const tilt = (roll * Math.PI) / 2
    const clearance =
      rowFront +
      0.14 +
      Math.hypot(radius, height / 2, slot.half + Math.max(gaps[i - 1] ?? 0, gaps[i] ?? 0)) * size
    q.premultiply(new Quaternion().setFromAxisAngle(forward, slot.side * tilt)).premultiply(
      new Quaternion().setFromAxisAngle(up, -slot.side * tilt),
    )
    p.set(
      slot.x * (1 - roll),
      size * ((height / 2) * Math.cos(tilt) + slot.half * Math.sin(tilt)) + 0.14 * Math.sin(Math.PI * out),
      mix(mix(rowZ, clearance, pull), front + (height * size) / 2, land),
    ).sub(slot.pivot.clone().multiplyScalar(size).applyQuaternion(q))
    return { p: p.applyQuaternion(facing), q: q.premultiply(facing), size }
  }

  const backEdge = rowZ - depth - 0.42
  const frontEdge = front + height * size + 0.42
  return {
    slots,
    pose,
    boardWidth: Math.max(2.5, halfRow * size + 0.46),
    boardDepth: (frontEdge - backEdge) / 2,
    boardZ: (frontEdge + backEdge) / 2,
  }
}
