// The kitchen scene's own code (kitchen-studio/) is plain JavaScript.
declare module '*/kitchen-studio/draw.js' {
  import type * as T from 'three'
  export function paint(
    gltf: { scene: T.Object3D },
    meta: unknown,
    scene: T.Scene,
    renderer: T.WebGLRenderer,
  ): {
    groups: Record<string, T.Group>
    bounds: Record<string, T.Box3>
    relight(at: T.Vector3, reach: number): void
    sunRay: T.Vector3
    focus: { value: number }
    pixelSize: { value: number }
  }
}
declare module '*/kitchen-studio/ink.js' {
  import type * as T from 'three'
  export function makeInk(
    renderer: T.WebGLRenderer,
    focus: { value: number },
    pixelSize: { value: number },
  ): (scene: T.Scene, camera: T.Camera, aim: T.Vector3, ray: T.Vector3) => void
}
