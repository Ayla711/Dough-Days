import { art, icon, type glyph } from './art'
type Glyph = keyof typeof glyph
export const stages = ['Knead', 'Rise', 'Season', 'Bake', 'Finish'] as const
export const el = (id: string) => document.getElementById(id)!
export const button = (id: string) => el(id) as HTMLButtonElement
const round = (id: string, name: Glyph, label: string) =>
  `<button id="${id}" class="round paper" aria-label="${label}" title="${label}">${icon(name, 22)}</button>`
function choices(a: 'Bread' | 'Cinnamon', b: 'Muffin' | 'Butter') {
  return [a, b].map((n) => `<button id="${n}">${art(n)}${n}</button>`).join('')
}
export function mount() {
  el('ui').innerHTML = `
  <header>
    <div class="brand paper"><img src="./loaf.svg" alt="">Dough Days</div>
    <div id="pick" class="paper switch">${choices('Bread', 'Muffin')}</div>
    <div id="season" class="paper switch" hidden>${choices('Cinnamon', 'Butter')}</div>
    <div class="tools">${round('undo', 'Undo2', 'Undo last stroke')}${round('reset', 'RotateCcw', 'Start over')}${round('audio', 'VolumeX', 'Turn sound on')}${round('help', 'CircleHelp', 'How to play')}</div>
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
    <nav class="paper" aria-label="Baking steps">
     ${stages.map((s, i) => `${i ? '<i></i>' : ''}<button id="s${i}"><span>${art(s)}</span>${s}</button>`).join('')}
    </nav>
    <div class="actions"><button class="paper" id="save" hidden>${icon('Download', 18)}Save photo</button><button id="next"></button></div>
  </footer>
  <dialog id="modal" class="paper"><button id="close" aria-label="Close">${icon('X')}</button><div id="message"></div><div id="options"></div></dialog>`
}
export function guidance(stage: number, live: boolean) {
  const collapsed = el('controls').classList.contains('closed')
  button('toggle').innerHTML =
    icon(live ? 'Hand' : 'Mouse', 20) +
    (live ? 'Hand gestures' : 'Controls') +
    icon(collapsed ? 'ChevronDown' : 'ChevronUp', 17)
  button('toggle').setAttribute('aria-expanded', String(!collapsed))
  el('controls').hidden = stage === 1 || stage === 3
  el('rows').classList.toggle('gestures', live)
  if (live) {
    // Hand mode: each gesture is shown as an icon tile with what it does
    let moves: [string, string, string][] = [
      ['☝️', 'Point', 'Poke'],
      ['🤏', 'Pinch', 'Pull'],
      ['✊', 'Fist', 'Knead'],
      ['🖐️', 'Palm forward', 'Flatten'],
      ['🖐️🖐️', 'Turn palms', 'Rotate'],
    ]
    if (stage === 2)
      moves = [
        ['🤏', 'Pinch', 'Sprinkle'],
        ['☝️', 'Point', 'Spread'],
        ['🖐️🖐️', 'Turn palms', 'Rotate'],
      ]
    if (stage === 4) moves = [['🖐️🖐️', 'Turn palms', 'Rotate']]
    el('rows').innerHTML = moves
      .map(
        ([glyph, pose, effect]) =>
          `<div><i class="${glyph.length > 3 ? 'pair' : ''}" aria-hidden="true">${glyph}</i><p><b>${pose}</b><small>${effect}</small></p></div>`,
      )
      .join('')
    return
  }
  let tips: string[][] = [
    ['Press', 'Drag'],
    ['Pull', 'Alt', 'Drag'],
    ['Smooth', 'Shift', 'Drag'],
    ['Rotate', 'Right drag'],
  ]
  if (stage === 2)
    tips = [
      ['Apply', 'Drag'],
      ['Rotate', 'Right drag'],
    ]
  if (stage === 4) tips = [['Rotate', 'Drag']]
  if (navigator.platform.startsWith('Mac') && stage === 0)
    tips[1][1] = 'Option'
  el('rows').innerHTML = tips
    .map(
      ([verb, ...keys]) =>
        `<div><span>${verb}</span>${keys.map((k) => '<kbd>' + k + '</kbd>').join('<em>+</em>')}</div>`,
    )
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
