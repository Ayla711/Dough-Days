import * as T from 'three'

// The Dutch oven is a photo of an enamelled pot and its lid, shot from the
// game camera's height in an oven's light, cut into three pictures
// (public/props/pot-*.webp): the whole pot with its shadow on the tray, the
// front of its wall alone, and the lid. The dough is drawn between the
// first two, so it sits inside. These say where things are in the pot's
// pictures (880 x 570) and the lid's (590 x 360), in pixels.
const size = [880, 570],
  // Middle of the pot's base, which stands on the tray.
  base = [442, 345],
  // Middle of the rim, and half its width.
  rim = [442, 192],
  half = 314,
  lidSize = [590, 360],
  // Middle of the lid's underside, and half its width.
  lidBase = [295, 201],
  lidHalf = 283
// One step up the picture is this much height: the camera looks down at
// the table from where main.ts puts it.
const tilt = 8.57 / Math.hypot(5.15, 8.57)

/** Height of the pot's floor, where the dough rests, for a rim radius of 1. */
export const floor = 12 / half / tilt
/** Radius of that floor. */
export const inside = 0.84
/** How far the handles reach from the middle. */
export const reach = 1.3

/** Height of the rim above the floor. */
export const deep = (base[1] - rim[1]) / half / tilt - floor

/**
 * The pot for dough whose widest radius is `wide` and whose height is
 * `high`: the pot's rim radius `r`, and `fit`, how much smaller the dough
 * is drawn so that it stands clear of the wall and under the lid. The pot
 * is never bigger than `most`, which fills the oven's tray.
 */
export function potSize(wide: number, high: number, most = 2.4, least = 2) {
  const r = Math.min(most, Math.max(least, wide / 0.64))
  return { r, fit: Math.min(1, (0.64 * r) / wide, (1.3 * deep * r) / high) }
}

function picture(file: string, wide: number, high: number, x: number, y: number, ready: () => void) {
  // A flat picture facing the camera, with pixel (x, y) at its origin and
  // sized so `half` pixels are one unit.
  const geo = new T.PlaneGeometry(wide / half, high / half)
  geo.translate((wide / 2 - x) / half, (y - high / 2) / half, 0)
  const map = new T.TextureLoader().load('./props/' + file, ready)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
}

/**
 * The pot at the origin, facing `camera`, which must not move afterwards.
 * `size(r)` sets its rim radius; `lift(k)` raises the lid, 0 on the pot
 * to 1 gone.
 */
export function pot(scene: T.Scene, camera: T.Camera, ready = () => {}) {
  const group = new T.Group()
  const back = picture('pot-back.webp', size[0], size[1], base[0], base[1], ready),
    front = picture('pot-front.webp', size[0], size[1], base[0], base[1], ready),
    lid = picture('pot-lid.webp', lidSize[0], lidSize[1], lidBase[0], lidBase[1], ready)
  // The camera sees the same picture however far along its line of sight
  // a thing is, so the back is put behind the dough and the front and lid
  // before it, and the dough's own depth sorts them.
  const away = new T.Vector3()
  camera.getWorldDirection(away)
  const seat = (rim[1] - base[1]) / half
  const up = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
  const place = (r: number, k: number) => {
    for (const m of [back, front, lid]) {
      m.quaternion.copy(camera.quaternion)
      m.scale.setScalar(r)
    }
    back.position.copy(away).multiplyScalar(7)
    front.position.copy(away).multiplyScalar(-5)
    // The lid is a little narrower than the rim in its photo.
    lid.scale.setScalar((r * (half + 6)) / lidHalf)
    // Lifted, it rises, drifts to the right and thins away.
    const e = k * k * (3 - 2 * k)
    lid.position
      .copy(away)
      .multiplyScalar(-6)
      .addScaledVector(up, -seat * r + e * 3.4)
      .addScaledVector(new T.Vector3(1, 0, 0), e * 0.9)
    lid.rotation.z += -0.16 * e
    ;(lid.material as T.MeshBasicMaterial).opacity = 1 - Math.max(0, (k - 0.55) / 0.45) ** 2
    lid.visible = k < 1
  }
  back.renderOrder = -3
  front.renderOrder = 2
  lid.renderOrder = 3
  group.add(back, front, lid)
  group.visible = false
  scene.add(group)
  place(2, 0)
  return { group, lid, place }
}
