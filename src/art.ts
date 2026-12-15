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
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths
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
const drawings = {
  Bread: `<path fill="#e7943d" d="M4 26C2 16 11 9 22 9s20 7 18 17q-1 8-18 8T4 26Z"/><path fill="#ffc873" stroke="none" d="M5 24C5 16 13 10 22 10q15 1 17 13-16 9-34 1"/><path d="M12 13q4-1 6 6m1-9q5 0 7 7m1-7q4 1 6 6" fill="none"/><path stroke="#fff1c6" d="m10 20 2-2m11 6 2-1m5-1 1-1"/>`,
  Muffin: `<path fill="#e58a45" d="M8 20h28l-4 16q-9 4-20 0Z"/><path d="m14 24 2 10m5-9 .5 10m7-10-1 9" stroke="#944c29"/><path fill="#f9b955" d="M6 15q-1-6 6-6 6-8 14-3 8-1 10 7 7 4 1 10-5 3-9 0-6 5-11 0-14 5-11-8Z"/><path stroke="#985623" stroke-width="3.5" d="m13 15 1-1m9-4 1 1m5 6 1-1"/>`,
  Knead: `<g transform="rotate(-36 22 22)"><rect fill="#ad6134" x="2" y="19" width="40" height="6" rx="3"/><rect x="9" y="12" width="26" height="20" rx="4" fill="#edaa57"/><path d="M12 28h20" stroke="#c57932" stroke-width="3"/><path d="M14 16h16" stroke="#ffe2a0" stroke-width="3"/></g><path d="M7 8v6m-3-3h6m25 18v9m-4-4h8" stroke="#b86b27" fill="none"/>`,
  Rise: `<path d="M6 23q-1-12 9-11 7-7 14 0 10 0 9 11" fill="#ffdc97"/><path d="M4 21q1 17 18 17t18-17Z" fill="#a4ba8c"/><rect x="3" y="19" width="38" height="5" rx="2.5" fill="#d6dfaa"/><path d="M11 28q2 4 7 5" stroke="#fdf2ce" fill="none"/><path d="M17 6 15 3m7 2V2m6 4 2-3"/>`,
  Season: `<g transform="rotate(32 23 19)"><rect x="14" y="6" width="19" height="6" rx="2" fill="#ce7040"/><path fill="#fff2cb" d="M15 12h17l3 5v17q0 3-3 3H15q-3 0-3-3V17Z"/><path fill="#d99555" d="M12 20h23v12H12Z"/><path d="m21 29 5-6m-6 0 7 6"/></g><path d="M8 8v6m-3-3h6m-7 9h1m7-2h1"/>`,
  Bake: `<rect x="4" y="5" width="36" height="34" rx="6" fill="#f8d197"/><rect x="9" y="17" width="26" height="17" rx="3" fill="#7b4a32"/><circle cx="12" cy="11" r="2" fill="#e08747"/><circle cx="20" cy="11" r="2" fill="#e08747"/><path d="M28 11h6"/><path fill="#ffb147" d="M12 29q2-13 19 0Z" stroke="#ffca6a"/>`,
  Finish: `<path d="M2 30q20 12 40 0l-5 7q-14 7-30 0Z" fill="#b6c4a0"/><path fill="#f4a441" d="M5 29q1-15 17-15t17 15q-17 7-34 0Z"/><path d="M12 17q4 0 4 5m4-8q4 0 4 6m4-5q4 1 4 5M16 10q-4-2 0-6m7 5q-3-3 0-7m7 8q-3-2 0-6" fill="none"/>`,
  Cinnamon: `<g transform="rotate(-32 22 22)"><rect fill="#d6884a" x="5" y="10" width="34" height="11" rx="5"/><rect fill="#d57842" x="4" y="22" width="36" height="11" rx="5"/><path d="M10 14h23M9 26h23" stroke="#f1b174"/><ellipse cx="35" cy="16" rx="4" ry="5" fill="#a4552e"/><ellipse cx="35" cy="28" rx="4" ry="5" fill="#a4552e"/></g>`,
  Butter: `<path fill="#f8ebc9" d="m2 27 12-8 28 5-12 12Z"/><path d="M7 26V15l10-6 19 4v11l-9 7Z" fill="#ffcf4b"/><path d="m7 15 20 4 9-6m-9 6v11" fill="none"/>`,
}
export function art(name: keyof typeof drawings) {
  return `<svg class="art" aria-hidden="true" viewBox="0 0 44 44" stroke="#6a391f" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">${drawings[name]}</svg>`
}
