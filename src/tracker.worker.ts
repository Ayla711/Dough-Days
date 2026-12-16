import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
let tracker: HandLandmarker
onmessage = async ({ data }) => {
  try {
    if (data.root) {
      const vision = await FilesetResolver.forVisionTasks(
        data.root + 'wasm',
        true,
      )
      tracker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: data.root + 'hand_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minTrackingConfidence: 0.52,
      })
      postMessage({ ready: true })
    } else {
      const result = tracker.detectForVideo(data.frame, data.time)
      postMessage({
        hands: result.landmarks,
        sides: result.handedness.map((c) => c[0]?.categoryName),
        time: data.time,
      })
    }
  } catch (error) {
    postMessage({ error: String(error) })
  } finally {
    data.frame?.close()
  }
}
