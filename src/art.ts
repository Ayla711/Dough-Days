import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Camera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Mouse,
  Hand,
  CircleHelp,
  LockKeyhole,
  Download,
  X,
  Check,
  Undo2,
  ArrowLeft,
  Move,
  HandMetal,
  Pointer,
  Grab,
  Rotate3D,
  Expand,
  LoaderCircle,
  type IconNode,
} from 'lucide'
export const glyph = {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Camera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Mouse,
  Hand,
  CircleHelp,
  LockKeyhole,
  Download,
  X,
  Check,
  Undo2,
  ArrowLeft,
  Move,
  HandMetal,
  Pointer,
  Grab,
  Rotate3D,
  Expand,
  LoaderCircle,
}
export function icon(name: keyof typeof glyph, size = 21) {
  const paths: IconNode = glyph[name]
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${paths
    .map(
      ([k, attrs]) =>
        '<' +
        k +
        ' ' +
        Object.entries(attrs)
          .map(([a, v]) => a + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')}</svg>`
}
// Drawn like the favicon: flat golden shapes with a few round-capped brown strokes, no outlines.
const drawings = {
  Bread: `<ellipse cx="22" cy="26" rx="18" ry="12.5" fill="#e3a44c" stroke="none"/><path d="M12.4 22q2.8-5.5 5.6 0m2.7-1.3q2.8-5.5 5.6 0m2.7 1.3q2.8-5.5 5.6 0"/>`,
  Muffin: `<path d="M10 22h24l-3 13q-9 3.5-18 0Z" fill="#f3cf8b" stroke="none"/><path d="M7 21q-1-7 6-8 2-6 9-6t9 6q7 1 6 8-1 3-4 3H11q-3 0-4-3Z" fill="#e3a44c" stroke="none"/><path d="m17 28 1 5m4-5v5.500m5-5.5-1 5"/>`,
  Knead: `<g transform="rotate(-35 22 22)"><rect x="9" y="14.5" width="26" height="15" rx="7.5" fill="#e3a44c" stroke="none"/><path d="M2.5 22H9m26 0h6.5"/></g>`,
  Rise: `<path d="M9 22q0-11 13-11t13 11Z" fill="#f3cf8b" stroke="none"/><path d="M5 22h34q-1 15-17 15T5 22Z" fill="#e3a44c" stroke="none"/><path d="M5 22h34M22 7.500V3m-3 2.5 3-3 3 3"/>`,
  Season: `<path d="M15 18q0-9 7-9t7 9Z" fill="#f3cf8b" stroke="none"/><path d="M14 18h16l2 17q0 3-3 3H15q-3 0-3-3Z" fill="#e3a44c" stroke="none"/><path d="M14 18h16m-11-4.500h.01M22 12h.01m2.990 1.500h.01"/>`,
  Bake: `<rect x="6" y="7" width="32" height="31" rx="7" fill="#e3a44c" stroke="none"/><rect x="11" y="18" width="22" height="14.5" rx="4" fill="#fff3d6" stroke="none"/><path d="M12.5 12.500h.01m5.490 0h.01m7.990 0h6M16 28q6-7 12 0"/>`,
  Finish: `<ellipse cx="22" cy="31.5" rx="19" ry="6.5" fill="#f3cf8b" stroke="none"/><path d="M8 29q0-13 14-13t14 13q-14 5-28 0Z" fill="#e3a44c" stroke="none"/><path d="M15 24q2.5-5 5 0m4 0q2.5-5 5 0M17 11q-2-3 0-6m10 6q-2-3 0-6"/>`,
  Cinnamon: `<g transform="rotate(-30 22 22)"><rect x="5" y="11.5" width="34" height="9.5" rx="4.75" fill="#e3a44c" stroke="none"/><rect x="5" y="23.5" width="34" height="9.5" rx="4.75" fill="#e3a44c" stroke="none"/><path d="M11 16.25h13m9 0h.01M11 28.25h13m9 0h.01"/></g>`,
  Butter: `<path d="m6 20 10-7 22 4v12l-10 7-22-4Z" fill="#f3cf8b" stroke="none"/><path d="m6 20 22 4v12L6 32Z" fill="#e3a44c" stroke="none"/><path d="m7 20.2 21 3.8 9-6.300M28 24v11"/>`,
}
export function art(name: keyof typeof drawings) {
  return `<svg class="art" aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="#8a4a1b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${drawings[name]}</svg>`
}
