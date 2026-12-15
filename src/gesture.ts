import { length, type Hand } from './track.ts'
import type { Tool } from './sculpt.ts'
type Pose = 'open' | 'fist' | 'pinch' | 'point' | 'rest'
export class Gesture {
  current: Pose = 'rest'
  pending: Pose = 'rest'
  frames = 0
  base = 0
  pushing = false
  read(h: Hand) {
    const size = Math.max(0.01, (length(h[0], h[9]) + length(h[5], h[17])) / 2)
    const extended = [8, 12, 16, 20].map(
      (i) => length(h[i], h[0]) > length(h[i - 2], h[0]) * 1.14,
    )
    const fingers = extended.filter(Boolean).length
    const pinch =
      length(h[4], h[8]) / size < (this.current === 'pinch' ? 0.48 : 0.31)
    const next: Pose =
      fingers === 0 && length(h[8], h[0]) < size * 1.18
        ? 'fist'
        : pinch
          ? 'pinch'
          : fingers === 4 && length(h[4], h[17]) > size * 1.1
            ? 'open'
            : fingers === 1 && extended[0]
              ? 'point'
              : 'rest'
    if (this.pending !== next) {
      this.pending = next
      this.frames = 0
    }
    if (++this.frames >= 2 && this.current !== next) {
      this.current = next
      this.base = size
      this.pushing = false
    }
    if (this.current === 'open') {
      if (size < this.base) this.base = size
      this.pushing = size > this.base * (this.pushing ? 1.08 : 1.19)
    }
    const [a, b] =
      this.current === 'pinch'
        ? [4, 8]
        : this.current === 'point'
          ? [8, 8]
          : [0, 9]
    const x = (h[a].x + h[b].x) / 2,
      y = (h[a].y + h[b].y) / 2
    const tool: Tool | undefined =
      this.current === 'point'
        ? 'poke'
        : this.current === 'fist'
          ? 'knead'
          : this.current === 'pinch'
            ? 'pull'
            : this.pushing
              ? 'flatten'
              : undefined
    return { x, y, tool, pose: this.current }
  }
}
export function turn(previous: number, next: number) {
  const d = next - previous
  return Math.max(-0.24, Math.min(0.24, Math.atan2(Math.sin(d), Math.cos(d))))
}
