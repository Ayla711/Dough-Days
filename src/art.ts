import {
  Menu,
  ChevronsRight,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Camera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  LayoutGrid,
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
  Store,
  Trash2,
  Slice,
  Utensils,
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
  type IconNode,
} from 'lucide'
export const glyph = {
  Menu,
  ChevronsRight,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Camera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  LayoutGrid,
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
  Store,
  Trash2,
  Slice,
  Utensils,
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
}
export function icon(name: keyof typeof glyph, size = 21) {
  const paths: IconNode = glyph[name]
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths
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
  Bread: `<ellipse cx="22" cy="25.5" rx="18" ry="12.5" fill="#e3a44c" stroke="none"/><path d="M12.4 21.5q2.8-5.5 5.6 0m2.7-1.3q2.8-5.5 5.6 0m2.7 1.3q2.8-5.5 5.6 0"/>`,
  Muffin: `<path d="M11.5 24h21l-2.3 10.6c-.4 1.7-1.7 2.9-3.5 2.9h-9.4c-1.8 0-3.1-1.2-3.5-2.9Z" fill="#f6d79b" stroke="none"/><path d="M8 24.5c-2.6-1-3.4-4.6-1.5-7 1.2-1.5 3-2.2 4.7-2 .8-4.7 5.3-8 10.8-8s10 3.3 10.8 8c1.7-.2 3.5.5 4.7 2 1.9 2.4 1.1 6-1.5 7-1 .4-27 .4-28 0Z" fill="#e3a44c" stroke="none"/><path d="m17.5 29 .7 5m3.8-5v5m4.5-5-.7 5"/>`,
  Knead: `<g transform="rotate(-38 22 22)"><rect x="8.5" y="15.5" width="27" height="13" rx="6.5" fill="#e3a44c" stroke="none"/><path d="M12.5 19.7h11" stroke="#f6d79b"/><path d="M1.5 22h4.5m32 0h4.5"/></g>`,
  Stretch: `<rect x="10" y="14.5" width="24" height="15" rx="5.5" fill="#e3a44c" stroke="none"/><path d="M15 19.5h9" stroke="#f6d79b"/><path d="M7 22H2m3-3-3 3 3 3M37 22h5m-3-3 3 3-3 3"/>`,
  Fill: `<rect x="5" y="17" width="34" height="19" rx="6.5" fill="#e3a44c" stroke="none"/><path d="M12 24.5c3-3 6-3 9 0s6 3 9 0" stroke="#f6d79b"/><path d="M14 31h.01M22 30h.01M30 31.5h.01M16 9.5h.01M23 6h.01M29 11h.01"/>`,
  Fold: `<rect x="5" y="19" width="34" height="17" rx="6" fill="#e3a44c" stroke="none"/><path d="M16 19v17" stroke="#f6d79b"/><path d="M8 13C10 5 22 5 24 12.5m-4.5-1.5 4.5 2 2-4.5"/>`,
  Shape: `<ellipse cx="22" cy="24" rx="15" ry="11.5" fill="#e3a44c" stroke="none"/><path d="M14.5 21.5c1.5-3.5 4.5-5.5 8-5.5" stroke="#f6d79b"/><path d="M22 3.5v6.5m-3-3 3 3 3-3M5.5 39.5h33"/>`,
  Proof: `<path d="M9.5 21c0-6 5.2-10 12.5-10s12.500 4 12.500 10Z" fill="#f6d79b" stroke="none"/><path d="M5 21h34l-2.800 11.500c-.7 2.700-2.800 4.500-5.600 4.500H13.400c-2.800 0-4.900-1.800-5.600-4.500Z" fill="#e3a44c" stroke="none"/><path d="M4.500 21h35M8.500 26.500h27M10 32h24"/>`,
  Roll: `<g transform="rotate(-38 22 22)"><rect x="8.5" y="15.5" width="27" height="13" rx="6.5" fill="#e3a44c" stroke="none"/><path d="M12.5 19.7h11" stroke="#f6d79b"/><path d="M1.5 22h4.5m32 0h4.5"/></g>`,
  Hands: `<rect x="10" y="14.5" width="24" height="15" rx="5.5" fill="#e3a44c" stroke="none"/><path d="M15 19.5h9" stroke="#f6d79b"/><path d="M7 22H2m3-3-3 3 3 3M37 22h5m-3-3 3 3-3 3"/>`,
  Round: `<circle cx="22" cy="24" r="14.5" fill="#e3a44c" stroke="none"/><path d="M14 20.500c1.800-3.600 4.800-5.500 8.500-5.500" stroke="#f6d79b"/>`,
  Oval: `<ellipse cx="22" cy="24" rx="19" ry="10.500" fill="#e3a44c" stroke="none"/><path d="M10.500 21c2.500-3 6-4.500 10.500-4.500" stroke="#f6d79b"/>`,
  Sprinkle: `<path d="M9 5.5h17c2.5 0 4.5 2 4.5 4.5s-2 4.5-4.5 4.5H9Z" fill="#e3a44c" stroke="none"/><path d="M13 22.5h.01M21 21h.01M28 24h.01M10 31h.01M18 29.5h.01M25 32.5h.01M33 30h.01M15 38h.01M30 38.5h.01"/>`,
  Spread: `<g transform="rotate(-40 22 22)"><ellipse cx="22" cy="11" rx="6.5" ry="8.5" fill="#e3a44c" stroke="none"/><path d="M22 20.5V40"/></g><path d="M5 37.5c5-3.5 9-3.5 13 0"/>`,
  Rise: `<path d="M10.5 21.5c0-5.5 4.7-9 11.5-9s11.5 3.5 11.5 9Z" fill="#f6d79b" stroke="none"/><path d="M6 21.5h32c0 8.7-6.8 15-16 15s-16-6.3-16-15Z" fill="#e3a44c" stroke="none"/><path d="M5 21.5h34M17.5 37.5h9M22 8.5V3.5m-2.5 2L22 3l2.5 2.5"/>`,
  Dust: `<path d="M15.5 16.5c0-4.7 2.7-8 6.5-8s6.5 3.3 6.5 8Z" fill="#f6d79b" stroke="none"/><path d="M14.5 16.5h15l2 17.2c.2 2.1-1.2 3.8-3.3 3.8H15.8c-2.1 0-3.5-1.7-3.3-3.8Z" fill="#e3a44c" stroke="none"/><path d="M14 16.5h16M19.2 13h.01M22 11.2h.01M24.8 13h.01M17 26.5h10"/>`,
  Bake: `<rect x="6" y="6.5" width="32" height="31.5" rx="7" fill="#e3a44c" stroke="none"/><rect x="10.5" y="17" width="23" height="16" rx="4.5" fill="#fff3d6" stroke="none"/><path d="M15 30c0-4 3-6.5 7-6.5s7 2.5 7 6.5Z" fill="#e3a44c" stroke="none"/><path d="M12 12h.01M17 12h.01M25 12h7"/>`,
  Finish: `<ellipse cx="22" cy="31" rx="19" ry="6" fill="#f6d79b" stroke="none"/><ellipse cx="22" cy="25" rx="13.5" ry="9" fill="#e3a44c" stroke="none"/><path d="M14.8 22.2q2.1-4.1 4.2 0m2-1q2.1-4.1 4.2 0m2 1q2.1-4.1 4.2 0"/><path d="M36 3Q36 8 41 8 36 8 36 13 36 8 31 8 36 8 36 3Z" fill="#8a4a1b" stroke-width="1"/><path d="M8.5 8.0Q8.5 11.5 12.0 11.5 8.5 11.5 8.5 15.0 8.5 11.5 5.0 11.5 8.5 11.5 8.5 8.0Z" fill="#8a4a1b" stroke-width="1"/>`,
  Cinnamon: `<g transform="rotate(-32 22 22)"><rect x="4" y="11" width="33" height="9.5" rx="4.75" fill="#e3a44c" stroke="none"/><rect x="7" y="23.5" width="33" height="9.5" rx="4.75" fill="#e3a44c" stroke="none"/><circle cx="32.3" cy="15.75" r="4.75" fill="#f6d79b" stroke="none"/><circle cx="35.3" cy="28.25" r="4.75" fill="#f6d79b" stroke="none"/><path d="M32.3 13.9a1.85 1.85 0 1 0 1.85 1.85M35.3 26.4a1.85 1.85 0 1 0 1.85 1.85" stroke-width="1.7"/><path d="M17.5 12.5v19"/></g>`,
  Glaze: `<g transform="rotate(38 22 22)"><path d="M15 23h14v10.5c0 2.2-1.6 4-3.6 4h-6.8c-2 0-3.6-1.8-3.6-4Z" fill="#e3a44c" stroke="none"/><rect x="15" y="18.5" width="14" height="5.5" rx="1.5" fill="#f6d79b" stroke="none"/><path d="M22 17.5V4.5M19.5 29v5m5-5v5"/></g>`,
  Score: `<g transform="rotate(-42 22 22)"><rect x="14" y="4" width="16" height="15" rx="3" fill="#e3a44c" stroke="none"/><path d="M18.5 11.5h7" stroke="#f6d79b"/><path d="M22 20.5V40"/></g>`,
  Butter: `<g stroke-linejoin="round" stroke-width="1.6"><path d="M7.5 19.5 16.5 13h20l-9 6.5Z" fill="#f6d79b" stroke="#f6d79b"/><path d="M7.5 19.5h20V31h-20Z" fill="#e3a44c" stroke="#e3a44c"/><path d="M27.5 19.5 36.5 13v11.5l-9 6.5Z" fill="#cf8f3b" stroke="#cf8f3b"/></g><path d="M3.5 35h37"/>`,
}
export function art(name: keyof typeof drawings) {
  return `<svg class="art" aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="#8a4a1b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${drawings[name]}</svg>`
}
