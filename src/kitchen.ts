import { icon } from './art'
import { button, el } from './view'
import { months, settings, skies, theme, type Sky } from './calendar.ts'
import './kitchen.css'

const key = 'dough-days-kitchen'
const signs = { Sunny: 'Sun', Cloudy: 'Cloud', Rainy: 'CloudRain', Snowy: 'Snowflake' } as const

function sceneName(month: number) {
  const scene = theme(month)
  const names: Partial<Record<ReturnType<typeof theme>, string>> = {
    valentine: 'Valentine’s morning', wisteria: 'Wisteria garden',
    lake: 'By the lake', peach: 'Peach harvest', december: 'Christmas',
  }
  return names[scene] ?? scene[0].toUpperCase() + scene.slice(1)
}

function sign(sky: Sky, size: number) {
  return `<i data-sky="${sky}">${icon(signs[sky], size)}</i>`
}

export function kitchenPicker(change: () => void, pause: (open: boolean) => void) {
  let raw = null
  try { raw = localStorage.getItem(key) } catch { /* Storage is optional. */ }
  const choice = settings(raw)
  const today = () => new Date().getMonth() + 1
  let current = today()
  const month = () => choice.month ?? current
  const trigger = button('kitchen')
  const panel = document.createElement('dialog')
  panel.id = 'kitchenPicker'
  panel.className = 'paper'
  panel.setAttribute('aria-labelledby', 'kitchenTitle')
  panel.innerHTML = `
    <div class="k-title"><h1 id="kitchenTitle">Kitchen scene</h1>
      <button id="dismissKitchen" aria-label="Close kitchen settings">${icon('X', 19)}</button>
    </div>
    <canvas id="kView" width="740" height="182" aria-hidden="true"></canvas>
    <div class="k-line"><h2 id="kMonth" aria-live="polite">Month</h2>
      <button id="followMonth" role="switch" title="Follow your device’s calendar">Auto <i></i></button>
    </div>
    <div id="kMonths" role="group" aria-labelledby="kMonth">
      ${months.map((name, i) => `<button title="${sceneName(i + 1)}" aria-label="${name}">${name.slice(0, 3)}</button>`).join('')}
    </div>
    <h2 id="kWeather">Weather</h2>
    <div id="kSkies" role="group" aria-labelledby="kWeather">
      ${skies.map(sky => `<button>${sign(sky, 25)}${sky}</button>`).join('')}
    </div>`
  el('ui').append(panel)
  const auto = button('followMonth')
  const dates = el('kMonths').querySelectorAll('button')
  const weather = el('kSkies').querySelectorAll('button')

  function show() {
    const name = months[month() - 1]
    el('kMonth').textContent = 'Month · ' + sceneName(month())
    trigger.title = `Change kitchen scene · ${name}, ${choice.sky}`
    trigger.setAttribute('aria-label', trigger.title)
    trigger.innerHTML = `${sign(choice.sky, 21)}<span>${name.slice(0, 3)}<b>${name.slice(3)}</b></span>${icon('ChevronDown', 16)}`
    auto.setAttribute('aria-checked', String(choice.month === null))
    auto.setAttribute('aria-label', 'Automatic month, currently ' + months[current - 1])
    dates.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === month())))
    weather.forEach((b, i) => b.setAttribute('aria-pressed', String(skies[i] === choice.sky)))
  }
  function apply() {
    show()
    change()
    try { localStorage.setItem(key, JSON.stringify(choice)) } catch { /* Keep this session. */ }
  }
  dates.forEach((b, i) => b.onclick = () => {
    choice.month = i + 1
    apply()
  })
  weather.forEach((b, i) => b.onclick = () => {
    choice.sky = skies[i]
    apply()
  })
  auto.onclick = () => {
    choice.month = choice.month === null ? current : null
    apply()
  }
  function checkCalendar() {
    if (current === today()) return
    current = today()
    show()
    if (choice.month === null) change()
  }
  window.setInterval(checkCalendar, 60000)
  document.addEventListener('visibilitychange', checkCalendar)
  trigger.onclick = () => {
    checkCalendar()
    panel.showModal()
    change()
    trigger.setAttribute('aria-expanded', 'true')
    pause(true)
  }
  button('dismissKitchen').onclick = () => panel.close()
  panel.onclick = e => {
    if (e.target !== panel) return
    const r = panel.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      panel.close()
  }
  panel.onclose = () => {
    trigger.setAttribute('aria-expanded', 'false')
    pause(false)
  }
  show()
  return { month, sky: () => choice.sky, open: () => panel.open }
}
