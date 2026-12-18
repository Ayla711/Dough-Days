import { art, icon, type glyph } from './art'
import { label, timed, type Step, type Flavour } from './flow'
import { flavours } from './flavour'
type Glyph = keyof typeof glyph
const drawing = {
  knead: 'Knead',
  stretch: 'Stretch',
  fill: 'Fill',
  fold: 'Fold',
  rise: 'Rise',
  shape: 'Shape',
  proof: 'Proof',
  score: 'Dust',
  bake: 'Bake',
  photo: 'Finish',
} as const
export const el = (id: string) => document.getElementById(id)!
export const button = (id: string) => el(id) as HTMLButtonElement
const round = (id: string, name: Glyph, label: string) =>
  `<button id="${id}" class="round paper" aria-label="${label}" title="${label}">${icon(name, 22)}</button>`
/** What a switch's buttons say when it isn't their id. */
const said: Record<string, string> = { Roll: 'Rolling pin' }
function choices(...names: ('Bread' | 'Muffin' | 'Dust' | 'Glaze' | 'Score' | 'Sprinkle' | 'Spread' | 'Round' | 'Oval' | 'Roll' | 'Hands')[]) {
  return names.map((n) => `<button id="${n}">${art(n)}${said[n] ?? n}</button>`).join('')
}
function flavourPicker() {
  return (Object.keys(flavours) as Flavour[])
    .map(
      (f) =>
        `<button id="f-${f}" aria-label="${flavours[f].name} dough" title="${flavours[f].name}"><i style="background:${flavours[f].swatch}"></i></button>`,
    )
    .join('')
}
export function mount() {
  el('ui').innerHTML = `
  <header>
    <div class="k-brand"><div class="brand paper"><img src="./icon.svg" alt=""><span>Dough Days</span></div>
    <button id="kitchen" class="paper" aria-haspopup="dialog" aria-controls="kitchenPicker" aria-expanded="false"></button></div>
    <div id="bakes"><div id="slicePicker" class="paper switch" role="group" aria-label="Choose a slice" hidden></div><div id="mode" class="paper switch" role="group" aria-label="Which bake"><button id="Full" title="Every step: stretch, fill, fold, shape and proof a loaf">Full bake</button><button id="Quick" title="The short bake: knead, rise, dust and score, bake">Quick bake</button></div>
    <div id="pick" class="paper switch">${choices('Bread', 'Muffin')}</div></div>
    <div id="plateTools" class="paper swatches" role="group" aria-label="Arrange the plate" hidden>
      <span>Drag to move</span>
      <button id="turnLeft" title="Turn left" aria-label="Turn left">${icon('RotateCcw', 19)}</button>
      <button id="turnRight" title="Turn right" aria-label="Turn right">${icon('RotateCw', 19)}</button>
      <button id="arrange" title="Reset arrangement" aria-label="Reset arrangement">${icon('LayoutGrid', 18)}</button>
    </div>
    <div id="flavours" class="paper swatches" role="group" aria-label="Dough flavour"><span id="flavourName"></span>${flavourPicker()}</div>
    <div id="season" class="paper switch" hidden>${choices('Dust', 'Glaze', 'Score')}</div>
    <div id="fillTools" class="paper switch" hidden>${choices('Spread', 'Sprinkle')}</div>
    <div id="shapeTools" class="paper switch" hidden>${choices('Round', 'Oval')}</div>
    <div id="stretchTools" class="paper switch" role="group" aria-label="What to stretch the dough with" hidden>${choices('Roll', 'Hands')}</div>
    <div id="kinds" class="paper swatches" role="group" aria-label="What to put on" hidden></div>
    <div class="tools"><button id="shelf" class="round paper" title="My Bakery">${icon('Store', 21)}<span>My Bakery</span></button>${round('undo', 'Undo2', 'Undo last stroke')}${round('reset', 'RotateCcw', 'Start over')}${round('audio', 'VolumeX', 'Turn sound on')}${round('help', 'CircleHelp', 'How to play')}</div>
  </header>
  <div id="hint"><span>Drag to knead</span><svg viewBox="0 0 78 55" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"><path d="M4 15Q45-8 52 13C58 30 30 22 41 13Q55 3 65 46m-10-9 10 10 7-13"/></svg></div>
  <div class="paper" id="progress" hidden><span></span><div><i></i></div></div>
  <aside class="paper" id="controls">
    <button id="toggle" aria-expanded="true" aria-controls="rows"></button><div id="rows"></div>
  </aside>
  <div id="toast" class="paper" role="status" hidden></div>
  <div id="phone" hidden>Use a computer for camera gestures</div>
  <footer>
    <section id="cameraArea">
      <div class="paper" id="preview" hidden>
        <div><video autoplay muted playsinline></video><canvas id="overlay" width="640" height="480"></canvas></div>
        <button id="hideCam" aria-label="Collapse camera preview">${icon('ChevronDown', 17)}</button>
        <span id="camInfo">Raise your hand</span>
      </div>
      <div class="cameraRow"><button class="paper" id="cam"></button><button id="showCam" class="round paper" aria-label="Show camera preview" hidden>${icon('ChevronUp', 18)}</button></div>
      <small>${icon('LockKeyhole', 13)} Video stays on your device</small>
    </section>
    <nav id="steps" class="paper" aria-label="Baking steps"></nav>
    <div class="actions"><button class="paper" id="slices" hidden></button><button class="paper" id="cut" hidden></button><button class="paper" id="front" title="Front view" hidden>${icon('Camera', 18)}Front view</button><button class="paper" id="save" title="Save photo" hidden>${icon('Download', 18)}Save photo</button><div class="go"><button id="back" class="round paper" aria-label="Back one step" title="Back one step">${icon('ArrowLeft', 22)}</button><button id="next"></button></div></div>
  </footer>
  <dialog id="modal" class="paper"><button id="close" aria-label="Close">${icon('X')}</button><div id="message"></div><div id="options"></div></dialog>`
}
// The step bar shows every step of the chosen flow; steps are not buttons,
// since Back only moves one step at a time.
export function drawSteps(steps: readonly Step[]) {
  // the full bake's ten steps need a tighter bar on a narrow screen
  el('steps').classList.toggle('many', steps.length > 6)
  el('steps').innerHTML = steps
    .map(
      (s, i) =>
        `${i ? '<i></i>' : ''}<div id="s${i}" class="step"><span>${s in drawing ? art(drawing[s as keyof typeof drawing]) : ''}</span>${label[s]}</div>`,
    )
    .join('')
}
/** The row under Dust / Glaze / Score: the powders or glazes to choose
 *  from, or how many of the cuts are made. */
export function drawKinds(
  kinds: Record<string, { name: string; swatch: string }> | null,
  chosen: string,
  cuts: number,
  most: number,
  pick: (kind: string) => void,
  /** Kinds that can't be used just now. */
  off: (kind: string) => boolean = () => false,
) {
  const row = el('kinds')
  if (!kinds) {
    row.innerHTML =
      `<span>${cuts ? cuts + ' of ' + most + ' cuts' : 'Drag to cut'}</span>` +
      Array.from({ length: most }, (_, i) => `<b class="${i < cuts ? 'made' : ''}"></b>`).join('')
    return
  }
  row.innerHTML =
    `<span>${kinds[chosen].name}</span>` +
    Object.entries(kinds)
      .map(
        ([k, v]) =>
          `<button data-kind="${k}" aria-label="${v.name}" title="${v.name}" aria-pressed="${k === chosen}"${off(k) ? ' class="off"' : ''}><i style="background:${v.swatch}"></i></button>`,
      )
      .join('')
  row.querySelectorAll('button').forEach((b) => (b.onclick = () => pick(b.dataset.kind!)))
}
export function markSteps(at: number) {
  el('steps')
    .querySelectorAll('.step')
    .forEach((b, i) => {
      b.setAttribute('aria-current', i === at ? 'step' : 'false')
      b.classList.toggle('done', i < at)
      b.classList.toggle('ahead', i > at)
    })
}
export function guidance(stage: Step, live: boolean, g2 = false) {
  const collapsed = el('controls').classList.contains('closed')
  button('toggle').innerHTML =
    icon(live ? 'Hand' : 'Mouse', 20) +
    (live ? 'Hand gestures' : 'Controls') +
    icon(collapsed ? 'ChevronDown' : 'ChevronUp', 17)
  button('toggle').setAttribute('aria-expanded', String(!collapsed))
  el('controls').hidden = timed(stage) || document.body.dataset.plated === 'true'
  // Each row is an icon tile (a hand pose, or the mouse/key move), its name and what it does
  const mac = navigator.platform.startsWith('Mac')
  let moves: [string, string, string][] = live
    ? [
        ['☝️', 'Point', 'Poke'],
        ['🤏', 'Pinch', 'Pull'],
        ['✊', 'Fist', 'Knead'],
        ['🖐️', 'Palm forward', 'Flatten'],
        ['🤏🤏', 'Two pinches', 'Pull apart to stretch'],
        ['🖐️🖐️', 'Turn palms', 'Rotate'],
      ]
    : [
        ['Drag', 'Drag', 'Press'],
        [mac ? '⌥ Drag' : 'Alt Drag', mac ? 'Option + drag' : 'Alt + drag', 'Pull'],
        ['⇧ Drag', 'Shift + drag', 'Smooth'],
        ['Right drag', 'Right-drag', 'Rotate'],
      ]
  // Gesture 2.0 (?g2): a hand hovers until it comes down on the dough.
  if (live && g2)
    moves = [
      ['🖐️', 'Open hand', 'Only moves the cursor'],
      ['🫳', 'Palm down, push down', 'Flatten'],
      ['☝️', 'Point, tap down', 'Poke'],
      ['🤏', 'Pinch and lift', 'Pull'],
      ['✊', 'Fist, punch down', 'Punch a dent'],
      ['🤏🤏', 'Two pinches', 'Pull apart to stretch'],
      ['🖐️🖐️', 'Turn open palms', 'Rotate'],
    ]
  // At Stretch the rolling pin or the hands work the dough (main.ts's `inHand`).
  const pin = document.body.dataset.pin === 'true'
  if (stage === 'stretch')
    moves = live
      ? pin
        ? [
            ['✊', 'Fist, any direction', 'Roll the pin'],
            ['🤏', 'Pinch the edge', 'Pull it out'],
          ]
        : [
            ['✊', 'Fist', 'Press flat'],
            ['🤏', 'Pinch the edge', 'Pull it out'],
            ['🤏', 'Pinch a thin spot', 'Close it up'],
          ]
      : pin
        ? [
            ['Drag', 'Drag any direction', 'Roll the pin'],
            [mac ? '⌥ Drag' : 'Alt Drag', mac ? 'Option + drag an edge' : 'Alt + drag an edge', 'Pull it out'],
            ['⇧ Drag', 'Shift + drag a thin spot', 'Close it up'],
          ]
        : [
            ['Drag', 'Pin at bottom left', 'Pick up and roll'],
            ['Drag', 'Drag the middle', 'Press flat'],
            ['Drag', 'Drag from the edge', 'Pull it out'],
            ['Drag', 'Drag a thin spot', 'Close it up'],
          ]
  if (stage === 'fill')
    moves = live
      ? [
          ['🤏', 'Pinch over the dough', 'Spread or sprinkle'],
          ['☝️', 'Point', 'Spread or sprinkle'],
        ]
      : [
          ['Drag', 'Drag', 'Spread a paste'],
          ['Drag', 'Hold and move', 'Sprinkle'],
        ]
  if (stage === 'fold')
    moves = live
      ? [
          ['🤏', 'Pinch a side, move across', 'Fold it over'],
          ['✊', 'Fist on the dough', 'Press it down'],
          ['🤏', 'Pinch, move toward you', 'Roll it up'],
        ]
      : [
          ['Drag', 'Drag a side across', 'Fold it over'],
          ['Drag', 'Hold on the dough', 'Press it down'],
          ['Drag', 'Drag toward you', 'Roll it up'],
        ]
  if (stage === 'shape')
    moves = live
      ? [
          ['🤏', 'Pinch, move toward you', 'Draw it tight'],
          ['✊', 'Fist, move toward you', 'Draw it tight'],
        ]
      : [['Drag', 'Drag toward you', 'Draw it tight']]
  if (stage === 'score')
    moves = live
      ? [
          ['🤏', 'Pinch', 'Dust, glaze or cut'],
          ['☝️', 'Point', 'Dust, glaze or cut'],
          ['🖐️🖐️', 'Turn palms', 'Rotate'],
        ]
      : [
          ['Drag', 'Drag', 'Dust, glaze or cut'],
          ['Right drag', 'Right-drag', 'Rotate'],
        ]
  if (stage === 'photo')
    moves =
      document.body.dataset.topping === 'true'
        ? [['Tap', 'Tap', 'Lay a slice flat'], ['Drag', 'Drag', 'Spread or add fruit on the flat slice']]
        : live
          ? [['🖐️🖐️', 'Turn palms', 'Rotate']]
          : [['Drag', 'Drag', 'Rotate']]
  // Gestures 2.0 (?g2): each step after Knead has hand moves of its own.
  const spreading = document.body.dataset.topping === 'true'
  const hands: Partial<Record<Step, [string, string, string][]>> = {
    stretch: pin
      ? [
          ['🖐️', 'Open hand', 'Only moves the cursor'],
          ['✊', 'Fist, any direction', 'Roll the pin'],
          ['✊✊', 'Both fists', 'Hold the pin by both handles'],
          ['🤏', 'Pinch the edge, pull out', 'Pull it out'],
        ]
      : [
          ['🖐️', 'Open hand', 'Only moves the cursor'],
          ['🫳', 'Palm down, push down', 'Press flat'],
          ['🫳🫳', 'Both hands', 'Press faster'],
          ['🤏', 'Pinch the edge, pull out', 'Pull it out'],
          ['🤏', 'Pinch a thin spot', 'Close it up'],
        ],
    fill: [
      ['☝️', 'One or two straight fingers', 'Spread the paste'],
      ['🤌', 'Pinched fingertips', 'Sprinkle'],
    ],
    fold: [
      ['🤏', 'Pinch a side, carry it across', 'Fold it over'],
      ['🫳', 'Palm down, push down', 'Press it down'],
      ['🫳', 'Push down, draw toward you', 'Roll it up'],
    ],
    shape: [['🫳', 'Push down behind the dough, draw toward you', 'Draw it tight']],
    score: [
      ['🤌', 'Pinched fingertips', 'Dust or glaze'],
      ['🫱', 'Hand on its edge, quick swipe', 'Score a cut'],
      ['🖐️🖐️', 'Turn palms', 'Rotate'],
    ],
    photo: spreading
      ? [['☝️', 'One or two straight fingers', 'Spread on the cut bread']]
      : [
          ['🫱', 'Hand on its edge, quick swipe', 'Cut the bake'],
          ['🖐️🖐️', 'Turn palms', 'Rotate'],
        ],
  }
  if (live && g2) moves = hands[stage] ?? moves
  el('rows').innerHTML = moves
    .map(([tile, name, effect]) => {
      const kind = !/\p{Extended_Pictographic}/u.test(tile) ? 'key' : tile.length > 3 ? 'pair' : ''
      return `<div><i class="${kind}" aria-hidden="true">${tile}</i><p><b>${name}</b><small>${effect}</small></p></div>`
    })
    .join('')
}
let messageTimer = 0
export function toast(text: string, delay = 3500) {
  clearTimeout(messageTimer)
  el('toast').innerText = text
  el('toast').hidden = false
  messageTimer = window.setTimeout(() => (el('toast').hidden = true), delay)
}
export function modal(
  title: string,
  copy: string,
  action: string,
  ok: () => void,
  cancel = '',
) {
  const m = el('modal') as HTMLDialogElement
  el('message').innerHTML = '<h1>' + title + '</h1>' + copy
  el('options').innerHTML =
    (cancel ? '<button id="cancel">' + cancel + '</button>' : '') +
    '<button id="ok">' +
    action +
    '</button>'
  button('close').onclick = () => m.close()
  if (cancel) button('cancel').onclick = () => m.close()
  button('ok').onclick = () => {
    m.close()
    ok()
  }
  m.showModal()
}
