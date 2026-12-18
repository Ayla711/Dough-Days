import { bowlScale, bowlY, windowCut, type Kitchen } from './bowl.ts'
import type { Background } from './calendar.ts'

// The back edge turns towards the camera behind the spice jar. The small
// exposed strip of oven below the door is common to all eight photographs.
// Fade into the glass above it and stop at the lip of the butter dish.
export function ovenCorner(image: HTMLImageElement) {
  const layer = document.createElement('canvas')
  layer.width = 204
  layer.height = 70
  const ctx = layer.getContext('2d')!
  ctx.translate(-1468, -204)
  ctx.beginPath()
  ctx.moveTo(1468, 204)
  ctx.lineTo(1672, 204)
  ctx.lineTo(1672, 256)
  ctx.quadraticCurveTo(1646, 258, 1621, 268)
  ctx.lineTo(1501, 245)
  ctx.quadraticCurveTo(1485, 242, 1468, 241)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(image, 1300, 0)
  ctx.globalCompositeOperation = 'destination-in'
  const fade = ctx.createLinearGradient(0, 204, 0, 237)
  fade.addColorStop(0, 'transparent')
  fade.addColorStop(1, 'black')
  ctx.fillStyle = fade
  ctx.fillRect(1468, 204, 204, 70)
  const side = ctx.createLinearGradient(1468, 0, 1492, 0)
  side.addColorStop(0, 'transparent')
  side.addColorStop(1, 'black')
  ctx.fillStyle = side
  ctx.fillRect(1468, 204, 204, 70)
  return layer
}

// Bake the bowl, its contents, towel and contact shadow into the room
// once per kitchen change. The short strip above the rim is clear glass.
function bowlGroup(photo: HTMLImageElement, room: Kitchen) {
  const layer = document.createElement('canvas')
  layer.width = 668
  layer.height = 780
  const ctx = layer.getContext('2d')!
  const top = windowCut(room)
  const span = layer.width / bowlScale
  ctx.drawImage(photo, 0, 0, span, top, 0, 0, layer.width, bowlY(top))
  ctx.drawImage(photo, 0, top, span, 941 - top, 0, bowlY(top), layer.width, (941 - top) * bowlScale)

  // Join inside the open pane, then feather more widely across bare wood.
  ctx.globalCompositeOperation = 'destination-out'
  function fade(gradient: CanvasGradient, y: number, height: number) {
    gradient.addColorStop(0, 'transparent')
    gradient.addColorStop(1, 'black')
    ctx.fillStyle = gradient
    ctx.fillRect(0, y, layer.width, height)
  }
  fade(ctx.createLinearGradient(556, 0, 640, 0), 0, 240)
  fade(ctx.createLinearGradient(480, 0, layer.width, 0), 240, layer.height - 240)
  fade(ctx.createLinearGradient(0, 665, 0, layer.height), 0, layer.height)
  return layer
}

// Only the final CSS cover crop varies with the viewport. Keep all the
// geometry in the photograph's own coordinate system.
export function frameKitchen(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  corner?: HTMLCanvasElement,
  room?: Background,
) {
  canvas.width = photo.naturalWidth
  canvas.height = photo.naturalHeight
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(photo, 0, 0)
  if (room && room !== 'oven') {
    ctx.drawImage(bowlGroup(photo, room), 0, 0)
  }
  if (corner) ctx.drawImage(corner, 1468, 204)
}
