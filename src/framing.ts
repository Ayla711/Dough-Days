import { bowlScale, bowlY, windowCut, type Kitchen } from './bowl.ts'
import type { Background } from './calendar.ts'

type Context = CanvasRenderingContext2D

// Keep the glass, parchment, crockery and their shadows together. This
// corner shares the oven position and the rear table edge of every season.
export function drawPantry(ctx: Context, corner: HTMLImageElement) {
  ctx.drawImage(corner, 1056, 0, 616, 530)
}

function scenery(ctx: Context, photo: HTMLImageElement, room: Kitchen, corner?: HTMLImageElement) {
  const tile = document.createElement('canvas')
  tile.width = 1672
  tile.height = 941
  const paint = tile.getContext('2d')!
  paint.imageSmoothingQuality = 'high'
  // Soften the overlap between two regions of grain or out-of-focus glass.
  function fade(x: number, y: number, endX: number, endY: number, height = tile.height) {
    const mask = paint.createLinearGradient(x, y, endX, endY)
    mask.addColorStop(0, 'black')
    mask.addColorStop(1, 'transparent')
    paint.globalCompositeOperation = 'destination-out'
    paint.fillStyle = mask
    paint.fillRect(0, 0, tile.width, height)
    paint.globalCompositeOperation = 'source-over'
  }
  function place() {
    ctx.drawImage(tile, 0, 0)
    paint.clearRect(0, 0, tile.width, tile.height)
  }

  // The rising dough and weather masks use these same window coordinates.
  // The third mullion of this group lines up with the next full-size pane.
  const cut = windowCut(room)
  const width = 620
  paint.drawImage(photo, 0, 0, width / bowlScale, cut, 0, 0, width, bowlY(cut))
  paint.drawImage(photo, 0, cut, width / bowlScale, 941 - cut, 0, bowlY(cut), width, bowlScale * (941 - cut))
  fade(width, 0, 494, 0)
  fade(0, bowlY(938), 0, 640)
  place()

  if (!corner) return

  // Clear just the wedge of wood revealed by moving the linen closer
  // to the right edge. Fade into the original grain below the dish.
  paint.drawImage(photo, 530, 379, 412, 479, 800, 379, 872, 562)
  fade(800, 0, 892, 0)
  fade(0, 379, 0, 450)
  place()

  // The seasonal photo supplies the wood under the former spice sticks.
  // Blend across this grain rather than cutting through a patch of light.
  paint.drawImage(photo, 704, 240, 425, 220, 990, 240, 507, 220)
  fade(990, 0, 1134, 0)
  fade(1497, 0, 1398, 0)
  fade(0, 460, 0, 398)
  place()

  // Keep the original wall above the old cork. Continue the defocused
  // background below it until it meets the new oven surround.
  if (room === 'december') {
    paint.drawImage(photo, 1369, 41, 99, 80, 1230, 48, 238, 192)
    fade(1230, 0, 1298, 0)
    fade(0, 82, 0, 127)
  } else if (room === 'summer' || room === 'peach' || room === 'lake') {
    // Carry the same row of tiles underneath the leaves.
    paint.drawImage(photo, 1082, 112, 107, 128, 1272, 112, 196, 128)
    fade(1272, 0, 1300, 0)
    fade(0, 112, 0, 126)
  } else if (room === 'thanksgiving') {
    // Nest the wheat stems in the cream crock from the shared corner.
    paint.drawImage(corner, 324, 182, 402, 346, 1281, 87, 187, 153)
    fade(1281, 0, 1300, 0)
    fade(0, 87, 0, 111)
  } else {
    paint.drawImage(photo, 1270, 112, 198, 13, 1270, 112, 198, 128)
    fade(1270, 0, 1297, 0)
    fade(0, 112, 0, 126)
  }
  place()

  drawPantry(paint, corner)
  fade(1364, 0, 1466, 0, 240)
  fade(1150, 0, 1440, 0)
  fade(0, 530, 0, 425)
  place()

  // The linen stays at the near corner, independent of the butter.
  const linen = 0.73
  paint.drawImage(photo, 560, 474, 1112, 467, 1672 - 1112 * linen, 941 - 467 * linen, 1112 * linen, 467 * linen)
  fade(862, 0, 1095, 0)
  fade(0, 604, 0, 648)
  place()
}

export function frameKitchen(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  corner?: HTMLImageElement,
  room?: Background,
) {
  canvas.width = photo.naturalWidth
  canvas.height = photo.naturalHeight
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(photo, 0, 0)
  if (room && room !== 'oven') scenery(ctx, photo, room, corner)
}
