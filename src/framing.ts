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

// Only the final CSS cover crop varies with the viewport. Keep all the
// geometry in the photograph's own coordinate system.
export function frameKitchen(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  corner?: HTMLCanvasElement,
) {
  canvas.width = photo.naturalWidth
  canvas.height = photo.naturalHeight
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(photo, 0, 0)
  if (corner) ctx.drawImage(corner, 1468, 204)
}
