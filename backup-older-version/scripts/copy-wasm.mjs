// Copies the MediaPipe WASM runtime into public/ so the site is self-hosted.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const dst = resolve(root, 'public/mediapipe/wasm');
if (existsSync(src)) {
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
  console.log('[copy-wasm] MediaPipe wasm copied to public/mediapipe/wasm');
} else {
  console.warn('[copy-wasm] @mediapipe/tasks-vision not installed yet, skipped');
}
