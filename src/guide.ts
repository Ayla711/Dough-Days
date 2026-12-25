// The first visit, drawn: the opening film, the welcome card, a tip at each
// step and the first lesson with the camera on. tour.ts has the words and
// the rules, renders.ts the pictures; main.ts tells this what the player is
// doing (`step`, `acted`, `camera`, `hands`).
import './guide.css'
import { art, icon } from './art'
import type { Step } from './flow'
import { el } from './view'
import { advance, again, due, fresh, key, lesson, opening, parse, patience, tips, told, type Lesson, type Seen } from './tour.ts'
import { at, dissolve, film, hold, length, look, pictures, ready, shots, transform, welcome, type Shot } from './renders.ts'

type Options = {
  g2: boolean
  /** tour=off in the address: no film, no card, no tips. */
  quiet: boolean
  /** ?intro: play the film even while it is made of stand-ins. */
  preview: boolean
  /** A picture of the kitchen as it is on screen, for the stand-ins. */
  kitchen: () => Promise<string>
  cameraOff: () => void
}
const drawn = ['Knead', 'Stretch', 'Fill', 'Fold', 'Rise', 'Shape', 'Proof', 'Dust', 'Bake', 'Finish'] as const

export function guide(o: Options) {
  let seen: Seen = fresh()
  try {
    seen = parse(localStorage.getItem(key))
  } catch {
    // No storage: the tour is given again next visit.
  }
  function keep(next: Seen) {
    seen = next
    try {
      localStorage.setItem(key, JSON.stringify(seen))
    } catch {
      // Private windows may refuse; it then lasts for this visit.
    }
  }
  const ui = el('ui')
  ui.insertAdjacentHTML(
    'beforeend',
    `<aside id="coach" class="paper" role="status" aria-live="polite" hidden>
      <div class="demo" aria-hidden="true"></div>
      <div class="said"><h2></h2><p></p><p class="stuck" hidden></p></div>
      <div class="moves"></div>
      <div class="choice"><button id="coachOff"></button><button id="coachOk"></button></div>
    </aside>
    <dialog id="welcome" class="paper" aria-labelledby="welcomeTitle">
      <img alt="" hidden>
      <h1 id="welcomeTitle">Welcome to Dough Days</h1>
      <p>Bake a loaf from a ball of dough: knead it, roll it out, fill it, shape it, bake it and serve it.</p>
      <ol>${drawn.map((d) => `<li>${art(d)}</li>`).join('')}</ol>
      <p>A short tip shows up the first time you reach each step. You can bring them back from <b>How to play</b> in the menu.</p>
      <form method="dialog"><button value="off">No tips, thanks</button><button id="tourGo" value="on">Show me how${icon('ArrowRight', 18)}</button></form>
    </dialog>`,
  )
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="intro" role="dialog" aria-label="Opening film" hidden>
      <div class="reel"></div><div class="veil"></div>
      <h1></h1><p class="caption"></p>
      <span class="standIn" hidden>Stand-in pictures · renders to come</span>
      <button id="skipIntro">Skip${icon('ChevronsRight', 18)}</button>
    </div>`,
  )
  const coach = el('coach'),
    card = el('welcome') as HTMLDialogElement,
    intro = el('intro')
  let stage: Step = 'knead',
    live = false,
    /** The step whose tip is up. */
    showing: Step | undefined,
    /** The part of the camera lesson that is up. */
    teaching: Lesson | undefined,
    timer = 0,
    rows = ''
  const busy = () => !intro.hidden || card.open

  // The tips ------------------------------------------------------------
  function write(title: string, say: string, demo: string, picture = '') {
    coach.querySelector('h2')!.textContent = title
    coach.querySelector('p')!.textContent = say
    const stuck = coach.querySelector<HTMLElement>('.stuck')!
    stuck.hidden = true
    const box = coach.querySelector<HTMLElement>('.demo')!
    box.dataset.demo = demo
    box.innerHTML = picture
      ? `<img src="${picture}" alt="">`
      : `<i class="dough"></i><i class="trace"></i><i class="hand">${icon(live ? 'Hand' : 'Pointer', 22)}</i>`
    coach.hidden = false
  }
  /** The step's moves, as the Controls panel lists them. */
  function moves() {
    const list = el('controls').hidden ? '' : el('rows').innerHTML
    if (list === rows) return
    rows = list
    coach.querySelector('.moves')!.innerHTML = list
  }
  function hide() {
    clearTimeout(timer)
    coach.hidden = true
    coach.classList.remove('done')
    showing = undefined
  }
  function tip(s: Step) {
    clearTimeout(timer)
    showing = s
    const t = tips[s]
    coach.classList.remove('done', 'lesson')
    write(t.title, (live && t.hand) || t.say, t.demo, pictures[s])
    el('coachOk').textContent = 'Got it'
    el('coachOff').textContent = 'No more tips'
    rows = '\0'
    moves()
  }
  /** Puts the tip away for good. */
  function dismiss() {
    if (showing) keep(told(seen, showing))
    hide()
  }
  function step(now: Step, camera: boolean) {
    stage = now
    live = camera
    if (teaching) return moves()
    if (showing && showing !== now) dismiss()
    if (!showing && !busy() && due(seen, now)) tip(now)
    if (showing) {
      // The tip is worded for what is in use: the mouse, or a hand.
      const hand = coach.querySelector('.hand'),
        t = tips[showing]
      if (hand) hand.innerHTML = icon(live ? 'Hand' : 'Pointer', 22)
      if (!coach.classList.contains('done')) coach.querySelector('p')!.textContent = (live && t.hand) || t.say
      moves()
    }
  }
  /** The player has done something to the dough. */
  function acted(byHand: boolean) {
    if (teaching === 'try' && byHand) return teach(advance(teaching, 'stroke', stage === 'knead'))
    if (teaching || !showing || coach.classList.contains('done')) return
    const t = tips[showing]
    // Steps of several moves keep their tip until the player puts it away.
    if (showing === 'fold' || showing === 'photo') return
    coach.classList.add('done')
    if (t.nice) coach.querySelector('p')!.textContent = t.nice
    clearTimeout(timer)
    timer = window.setTimeout(dismiss, t.nice ? 3200 : 1400)
  }

  // The first lesson with the camera on --------------------------------
  const words = lesson(o.g2)
  function teach(part: Lesson | undefined) {
    clearTimeout(timer)
    const before = teaching
    teaching = part
    if (!part) {
      hide()
      coach.classList.remove('lesson')
      return step(stage, live)
    }
    showing = undefined
    coach.classList.remove('done')
    coach.classList.add('lesson')
    write(words[part].title, words[part].say, part === 'check' ? 'show' : part === 'try' ? 'push' : 'nice')
    el('coachOk').textContent = part === 'nice' ? 'Got it' : 'Skip'
    el('coachOff').textContent = 'Use mouse instead'
    rows = '\0'
    moves()
    if (part === 'try')
      timer = window.setTimeout(() => {
        const stuck = coach.querySelector<HTMLElement>('.stuck')!
        stuck.textContent = words.stuck
        stuck.hidden = false
      }, patience * 1000)
    if (part === 'nice') {
      // Pressing the dough by hand is the step's move made, too.
      keep(before === 'try' ? told({ ...seen, hands: true }, stage) : { ...seen, hands: true })
      timer = window.setTimeout(() => teach(undefined), 9000)
    }
  }
  function camera(on: boolean) {
    live = on
    if (on && !seen.hands && !o.quiet && !busy()) {
      // The step's tip is only put aside: it is due again after the lesson.
      if (showing) hide()
      teach('check')
    } else if (!on && teaching) teach(undefined)
    // A tip that is up lists the moves of what is now in use.
    else if (!teaching) step(stage, on)
  }
  function hands(count: number) {
    if (teaching === 'check' && count) teach(advance(teaching, 'hand', stage === 'knead'))
  }
  el('coachOk').onclick = () => {
    if (!teaching) return dismiss()
    keep({ ...seen, hands: true })
    teach(undefined)
  }
  el('coachOff').onclick = () => {
    if (teaching) {
      // Turning the camera off ends the lesson (`camera`), and the step's
      // tip comes back with the mouse's moves.
      o.cameraOff()
      if (teaching) teach(undefined)
      return
    }
    keep({ ...seen, off: true })
    hide()
  }

  // The welcome card -----------------------------------------------------
  function greet() {
    const picture = card.querySelector('img')!
    if (welcome) {
      picture.src = welcome
      picture.hidden = false
    }
    card.returnValue = 'on'
    card.showModal()
    el('tourGo').focus()
  }
  card.addEventListener('close', () => {
    keep({ ...seen, welcome: true, off: card.returnValue === 'off' })
    step(stage, live)
  })

  // The opening film -----------------------------------------------------
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let playing = 0
  function play(after: () => void) {
    const reel = intro.querySelector<HTMLElement>('.reel')!,
      title = intro.querySelector('h1')!,
      caption = intro.querySelector<HTMLElement>('.caption')!
    // With less motion each shot is its last frame, held and dissolved.
    const list: Shot[] = calm.matches
      ? shots.map((s) => ({ ...s, file: film(s.file) ? (s.poster ?? '') : s.file, seconds: Math.min(s.seconds, hold), from: s.to }))
      : shots
    const total = length(list),
      run = ++playing
    let over = false
    function finish(fade = 600, watched = true) {
      if (over || run !== playing) return
      over = true
      removeEventListener('keydown', keys, true)
      intro.style.transitionDuration = fade + 'ms'
      intro.classList.remove('on')
      window.setTimeout(() => {
        if (run !== playing) return
        intro.hidden = true
        for (const v of reel.querySelectorAll('video')) v.pause()
        reel.innerHTML = ''
        if (watched) keep({ ...seen, intro: true })
        after()
      }, fade)
    }
    function keys(e: KeyboardEvent) {
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      e.stopPropagation()
      finish(250)
    }
    el('skipIntro').onclick = () => finish(250)
    intro.querySelector<HTMLElement>('.standIn')!.hidden = !list.some((s) => !s.file)
    title.textContent = caption.textContent = ''
    reel.innerHTML = list.map((s) => (film(s.file) ? `<video muted playsinline preload="auto" src="${s.file}"></video>` : '<img alt="">')).join('')
    const frames = [...reel.children] as (HTMLImageElement | HTMLVideoElement)[]
    const loaded = o.kitchen().then((standIn) =>
      Promise.all(
        frames.map((f, i) => {
          if (f instanceof HTMLVideoElement)
            return new Promise<void>((ok, no) => {
              f.oncanplay = () => ok()
              f.onerror = () => no(new Error(list[i].file))
            })
          f.src = list[i].file || standIn
          return f.decode()
        }),
      ),
    )
    const patient = new Promise<never>((_, no) => window.setTimeout(() => no(new Error('slow')), 6000))
    intro.hidden = false
    intro.classList.add('loading')
    addEventListener('keydown', keys, true)
    el('skipIntro').focus()
    Promise.race([loaded, patient]).then(
      () => {
        if (over || run !== playing) return
        intro.classList.remove('loading')
        intro.classList.add('on')
        const began = performance.now()
        const frame = (now: number) => {
          if (over || run !== playing) return
          const time = (now - began) / 1000
          if (time >= total) return finish()
          let start = 0
          for (const [i, s] of list.entries()) {
            // A shot comes in over the end of the one before it.
            const since = time - (i ? start - dissolve : 0),
              f = frames[i],
              shown = since >= 0 && time < start + s.seconds + dissolve
            f.style.opacity = !shown ? '0' : String(i ? Math.min(1, since / dissolve) : 1)
            if (shown && f instanceof HTMLVideoElement) {
              if (f.paused && !f.ended) void f.play().catch(() => {})
            } else if (shown && f instanceof HTMLImageElement) {
              const k = Math.max(innerWidth / f.naturalWidth, innerHeight / f.naturalHeight)
              f.style.width = f.naturalWidth * k + 'px'
              f.style.height = f.naturalHeight * k + 'px'
              const through = since / (s.seconds + (i ? dissolve : 0))
              f.style.transform =
                'translate(-50%, -50%) ' +
                transform(look(s, through, [innerWidth / (f.naturalWidth * k), innerHeight / (f.naturalHeight * k)]))
            }
            start += s.seconds
          }
          const cur = at(time, list)!
          // Words come in after the cut and leave before the next.
          const edge = Math.min(cur.through * cur.shot.seconds, (1 - cur.through) * cur.shot.seconds)
          if (title.textContent !== (cur.shot.title ?? '')) title.textContent = cur.shot.title ?? ''
          if (caption.textContent !== (cur.shot.caption ?? '')) caption.textContent = cur.shot.caption ?? ''
          title.style.opacity = caption.style.opacity = String(Math.min(1, Math.max(0, (edge - 0.3) / 0.7)))
          requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      },
      // A picture that won't load is no reason to keep anyone from baking.
      () => finish(0, false),
    )
  }
  /** Whether there is a film to show: the renders are in, or it was asked
   *  for by address. */
  const filmable = ready || o.preview

  /** What the first visit opens with. */
  function open() {
    const first = opening(seen, filmable, o.quiet && !o.preview)
    if (first === 'intro' || o.preview) play(() => (opening(seen, false, o.quiet) === 'welcome' ? greet() : step(stage, live)))
    else if (first === 'welcome') greet()
  }
  return {
    open,
    step,
    acted,
    camera,
    hands,
    filmable,
    /** True while the camera lesson is up, which says what a toast would. */
    teaching: () => !!teaching,
    /** The tips from the start again, beginning with this step's. */
    replay() {
      teach(undefined)
      keep(again(seen))
      hide()
      if (live) teach('check')
      else tip(stage)
    },
    film: () => play(() => step(stage, live)),
  }
}
