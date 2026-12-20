import type { Background } from './calendar.ts'

// Photograph coordinates. Pin the group to the rear edge of the worktop.
export const bowlScale = 0.68
export const bowlX = (x: number) => x * bowlScale
export const bowlY = (y: number) => 240 + (y - 240) * bowlScale
export const sourceY = (y: number) => 240 + (y - 240) / bowlScale

// Keep the upper cut clear of cherry stems and the pumpkins at the left edge.
export type Kitchen = Exclude<Background, 'oven'>
export function windowCut(room: Kitchen) {
  if (['summer', 'peach', 'wisteria'].includes(room)) return 110
  if (room === 'thanksgiving' || room === 'halloween') return 75
  return 140
}

export function windowY(room: Kitchen, y: number) {
  const cut = windowCut(room)
  return y < cut ? (y * bowlY(cut)) / cut : bowlY(y)
}
