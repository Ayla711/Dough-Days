import { accents } from './garnish.ts'
import { fruits, garnishPhoto, type Fruit, type Spread } from './topping.ts'
import { sprinkles, spreads, type Sprinkle } from './fill.ts'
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
  `<button id="${id}" class="round" aria-label="${label}" title="${label}">${icon(name, 22)}</button>`
/** What a switch's buttons say when it isn't their id. */
const said: Record<string, string> = { Roll: 'Rolling pin' }
function choices(...names: ('Bread' | 'Muffin' | 'Dust' | 'Glaze' | 'Score' | 'Sprinkle' | 'Spread' | 'Round' | 'Oval' | 'Roll' | 'Hands' | 'Press' | 'Pull' | 'Smooth')[]) {
  return names.map((n) => `<button id="${n}">${said[n] ?? n}</button>`).join('')
}
function flavourPicker() {
  return (Object.keys(flavours) as Flavour[])
    .map(
      (f) =>
        `<button id="f-${f}" aria-label="${flavours[f].name} dough" title="${flavours[f].name}"><i class="sample" style="background:${flavours[f].swatch}"></i>${flavours[f].name}</button>`,
    )
    .join('')
}
export function mount() {
  el('ui').innerHTML = `
  <header>
    <div class="k-brand paper">
      <div class="brand">
        <svg aria-hidden="true" viewBox="0 0 36 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path d="M3 19C3 11 9 5 18 5s15 6 15 14c0 4-3 6-7 6H10c-4 0-7-2-7-6Z"/>
          <path d="M14 6q-5 3-5 9m12-10q-6 3-6 10m12-7q-5 2-6 7"/>
        </svg><span>Dough Days</span>
      </div>
      <button id="kitchen" aria-haspopup="dialog" aria-controls="kitchenPicker" aria-expanded="false"></button>
    </div>
    <div class="work-tools paper">
      <button id="recipeButton" popovertarget="bakes" title="Bake settings">
        <span id="bakeName"></span><i class="sample"></i><span id="flavourName"></span>${icon('ChevronDown', 15)}
      </button>
      <div id="touchTools" class="switch" role="group" aria-label="What a drag does" hidden>${choices('Press', 'Pull', 'Smooth')}</div>
      <button id="sliceButton" popovertarget="slicePicker" hidden>
        <span></span>${icon('ChevronDown', 15)}
      </button>
      <div id="plateTools" role="group" aria-label="Arrange the plate" hidden>
        <button id="turnLeft" title="Turn left" aria-label="Turn left">${icon('RotateCcw')}</button>
        <button id="turnRight" title="Turn right" aria-label="Turn right">${icon('RotateCw')}</button>
        <button id="arrange" title="Plate layouts" aria-label="Plate layouts" popovertarget="layouts">${icon('LayoutGrid')}</button>
        <button id="garnish" class="toolText">${icon('Leaf',16)}Garnish</button>
        <button id="eat" class="toolText">${icon('Cookie',16)}Eat</button>
      </div>
      <div id="finishTools" role="group" aria-label="Finish your plate" hidden>
        <button id="pickAccent" popovertarget="accents">${icon('Leaf',16)}<span></span>${icon('ChevronDown',14)}</button>
        <span id="biteHint" role="status"></span>
        <button id="finishUndo" class="round">${icon('Undo2',16)}</button>
        <button id="finishDone"></button>
      </div>
      <div id="season" class="switch" hidden>${choices('Dust', 'Glaze', 'Score')}</div>
      <div id="fillTools" class="switch" hidden>${choices('Spread', 'Sprinkle')}</div>
      <div id="shapeTools" class="switch" hidden>${choices('Round', 'Oval')}</div>
      <div id="stretchTools" class="switch" role="group" aria-label="Stretching tools" hidden>${choices('Roll', 'Hands')}</div>
      <button id="ingredient" popovertarget="kinds" hidden></button>
      <div id="cutCount" hidden></div>
    </div>
    <div class="tools paper">
      ${round('undo', 'Undo2', 'Undo last stroke')}
      ${round('audio', 'VolumeX', 'Turn sound on')}
      <button id="more" popovertarget="menu" title="Menu" aria-label="Menu">${icon('Menu')}</button>
    </div>
  </header>
  <div id="bakes" class="paper panel" popover>
    <h2>Bake settings</h2>
    <div id="mode" class="switch" role="group" aria-label="Bake mode">
      <button id="Full" title="Every step from kneading to serving">Full bake</button>
      <button id="Quick" title="A short bake with five steps">Quick bake</button>
    </div>
    <div id="pick" class="switch" role="group" aria-label="Baking shape">${choices('Bread', 'Muffin')}</div>
    <h3>Dough flavour</h3>
    <div id="flavours" class="swatches" role="group" aria-label="Dough flavour">${flavourPicker()}</div>
  </div>
  <div id="kinds" class="paper panel swatches" role="group" aria-label="Ingredients" popover></div>
  <div class="paper panel" id="accents" popover>
    ${Object.entries(accents).map(([k,label]) =>
      `<button id="accent-${k}"><i class="sample"></i>${label}</button>`).join('')}
  </div>
  <div class="paper panel" id="layouts" popover>
    <button id="staggered"><i></i>Offset</button>
    <button id="fan"><i></i>Fan</button>
    <button id="neat"><i></i>Rows</button>
  </div>
  <div id="slicePicker" class="paper panel" role="group" aria-label="Choose a slice" popover>
    <div id="sliceList"></div>
    <button id="cleanSlice" hidden>${icon('RotateCcw', 15)}Clear this slice</button>
  </div>
  <aside class="paper panel" id="menu" popover>
    <button id="shelf">${icon('Store')}My Bakery</button>
    <div id="controls" class="closed">
      <button id="toggle" aria-expanded="false" aria-controls="rows"></button><div id="rows"></div>
    </div>
    <button id="help">${icon('CircleHelp')}How to play</button>
    <section id="cameraArea">
      <button id="cam"></button><small>Video stays on your device</small>
      <small id="phone" hidden>Camera gestures require a computer</small>
    </section>
    <button id="reset">${icon('RotateCcw')}Start over</button>
  </aside>
  <div class="paper" id="preview" hidden>
    <div><video autoplay muted playsinline></video><canvas id="overlay" width="640" height="480"></canvas></div>
    <button id="hideCam" aria-label="Collapse camera preview">${icon('ChevronDown', 17)}</button>
    <span id="camInfo">Raise your hand</span>
  </div>
  <button id="showCam" class="paper" aria-label="Show camera preview" hidden>${icon('Video')}</button>
  <div id="toast" class="paper" role="status" hidden></div>
  <footer class="paper">
    ${round('back', 'ArrowLeft', 'Back one step')}
    <button id="stepButton" popovertarget="steps" title="All baking steps">
      <span class="meter"><span id="stepNumber"></span></span>
      <span class="stepCopy">
        <span class="stepHead"><strong id="stepName"></strong>${icon('ChevronUp', 14)}</span>
        <span id="hint"><span>Drag to knead</span></span>
        <span id="stepNote"></span>
        <span id="progress" hidden><span></span><i></i></span>
      </span>
    </button>
    <div class="actions">
      <button class="round" id="photoButton" aria-label="Photo options" title="Photo options" popovertarget="photoOptions" hidden>${icon('Camera')}</button>
      <button id="cut" hidden></button><button id="slices" hidden></button>
      <button id="sharePlate" hidden>${icon('Share2', 17)}Share</button>
      <button id="next"></button>
    </div>
  </footer>
  <div class="paper panel" id="photoOptions" popover>
    <button id="front">${icon('Camera', 17)}Front view</button>
    <button id="shareBake">${icon('Share2', 17)}Share bake</button>
    <button id="save">${icon('Download', 17)}Save photo</button>
  </div>
  <nav id="steps" popover class="paper panel" aria-label="Baking steps"></nav>
  <dialog id="modal" class="paper"><button id="close" aria-label="Close">${icon('X')}</button><div id="message"></div><div id="options"></div></dialog>`
  // Native popovers handle Escape, light dismissal and focus return.
  for (const id of ['menu', 'bakes', 'kinds', 'slicePicker', 'accents', 'layouts', 'photoOptions']) {
    const panel = el(id)
    panel.addEventListener('click', (e) => {
      const item = (e.target as Element).closest('button')
      if (!item || item.classList.contains('include') || item.id === 'toggle' || item.closest('#mode, #pick')) return
      panel.hidePopover()
    })
  }
}
// The step bar shows every step of the chosen flow; steps are not buttons,
// since Back only moves one step at a time.
export function drawSteps(steps: readonly Step[]) {
  el('steps').dataset.count = String(steps.length)
  el('steps').innerHTML = steps
    .map(
      (s, i) =>
        `<div id="s${i}" class="step"><span>${s in drawing ? art(drawing[s as keyof typeof drawing]) : ''}</span><span class="stepLabel">${label[s]}</span><small>${String(i + 1).padStart(2, '0')}</small></div>`,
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
  el('cutCount').hidden = !!kinds
  el('ingredient').hidden = !kinds
  if (!kinds) {
    row.hidePopover()
    el('cutCount').innerHTML =
      `<span>${cuts ? cuts + ' of ' + most + ' cuts' : 'Drag to cut'}</span>` +
      Array.from({ length: most }, (_, i) => `<b class="${i < cuts ? 'made' : ''}"></b>`).join('')
    return
  }
  const finishing = 'strawberry' in kinds
  function sample(key: string) {
    const colour = kinds![key].swatch
    const source = finishing ? garnishPhoto(key as Fruit | Spread)
      : key in spreads || key in sprinkles ? './fill/' + key + '.webp' : ''
    const cells = fruits[key as Fruit]?.pieces ?? sprinkles[key as Sprinkle]?.cuts.length
    const style = cells
      ? `#fff0d7 url("${source}") left top / ${cells * 100}% ${key in sprinkles ? 200 : 100}%`
      : source ? `${colour} url("${source}") center / cover` : colour
    return `<i class="sample" style='background:${style}'></i>`
  }
  const current = kinds[chosen]
  el('ingredient').innerHTML = sample(chosen) + `<span>${current.name}</span>${icon('ChevronDown', 15)}`
  el('ingredient').title = current.name
  row.innerHTML = Object.entries(kinds).map(([k,v]) => {
    const title = !finishing ? '' : k === 'jam' ? '<h3>Spreads</h3>' : k === 'strawberry' ? '<h3>Fresh fruit</h3>' : ''
    return title + `<button data-kind="${k}" aria-label="${v.name}" title="${v.name}" aria-pressed="${k === chosen}"${off(k) ? ' class="off"' : ''}>${sample(k)}${v.name}</button>`
  }).join('')
  row.querySelectorAll('button').forEach((b) => (b.onclick = () => pick(b.dataset.kind!)))
}
export function markSteps(at: number) {
  const count = Number(el('steps').dataset.count)
  const name = el('s' + at).querySelector('.stepLabel')!.textContent!
  el('stepNumber').textContent = String(at + 1).padStart(2, '0')
  el('stepName').textContent = name
  el('stepButton').style.setProperty('--through', String((at + 1) / count))
  el('stepButton').title = `Step ${at + 1} of ${count} · All baking steps`
  el('stepNote').textContent = `Step ${at + 1} of ${count}`
  el('steps')
    .querySelectorAll('.step')
    .forEach((b, i) => {
      b.setAttribute('aria-current', i === at ? 'step' : 'false')
      b.classList.toggle('done', i < at)
      b.classList.toggle('ahead', i > at)
    })
}
/** Whether the player works with fingers on the screen: there is no Alt,
 *  Shift or right button, so the controls are worded for touch. */
let fingers = false
export function byTouch(is: boolean) {
  fingers = is
}
export function guidance(stage: Step, live: boolean, g2 = false) {
  const collapsed = el('controls').classList.contains('closed')
  button('toggle').innerHTML =
    icon(live ? 'Hand' : 'Mouse', 20) +
    (live ? 'Hand gestures' : 'Controls') +
    icon(collapsed ? 'ChevronDown' : 'ChevronUp', 17)
  button('toggle').setAttribute('aria-expanded', String(!collapsed))
  el('controls').hidden = timed(stage) || document.body.dataset.plated === 'true'
  // Keep the illustrated hand gestures. Mouse controls already name their shortcut.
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
  // On a touch screen a switch at the top says what a drag does.
  if (!live && fingers)
    moves = [
      ['Drag', 'Drag', 'Press'],
      ['Drag', 'Choose Pull, then drag', 'Pull'],
      ['Drag', 'Choose Smooth, then drag', 'Smooth'],
      ['Twist', 'Twist with two fingers', 'Rotate'],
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
        ? fingers
          ? [
              ['Drag', 'Drag any direction', 'Roll the pin'],
              ['Drag', 'Choose Hands', 'Pull an edge or close a thin spot'],
            ]
          : [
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
          fingers ? ['Twist', 'Twist with two fingers', 'Rotate'] : ['Right drag', 'Right-drag', 'Rotate'],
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
  if (document.body.dataset.plated === 'true')
    moves = [
      ['Tap', 'Slice menu', 'Add or remove a slice'],
      ['Drag', 'Drag a slice', 'Move it on the plate'],
      ['Turn', fingers ? 'Arrow buttons' : 'Arrows or Shift-drag', 'Turn the selected slice'],
      ['Layout', 'Layout menu', 'Offset, fan or rows'],
    ]
  if (document.body.dataset.plateTool === 'Garnish')
    moves = [['Tap','Tap an empty spot','Place the selected garnish'], ['Tap','Tap a garnish','Remove it']]
  if (document.body.dataset.plateTool === 'Eat')
    moves = [['Tap','Tap a slice','Take a bite'], ['Undo','Back to plate','Restore your arrangement']]
  el('rows').innerHTML = moves
    .map(([tile, name, effect]) => {
      const gesture = /\p{Extended_Pictographic}/u.test(tile) ? `<i aria-hidden="true">${tile}</i>` : ''
      return `<div>${gesture}<p><b>${name}</b><small>${effect}</small></p></div>`
    })
    .join('')
}
let messageTimer = 0
export function toast(
  text: string,
  delay = 3500,
  /** A button at the end of the message, for something to do about it. */
  action?: { label: string; run: () => void },
) {
  clearTimeout(messageTimer)
  const box = el('toast')
  box.innerText = text
  box.classList.toggle('act', !!action)
  if (action) {
    const b = document.createElement('button')
    b.textContent = action.label
    b.onclick = () => {
      box.hidden = true
      action.run()
    }
    box.append(b)
  }
  box.hidden = false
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
