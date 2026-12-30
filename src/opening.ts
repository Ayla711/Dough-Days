// The opening film, which is how a new player is shown the game: it plays
// on the first visit, over everything, and ends on the Knead step. Its
// shots and their words are in renders.ts; this plays them.
import './opening.css'
import { icon } from './art'
import { flow, label } from './flow'
import { el } from './view'
import { at, dissolve, film, hold, length, look, opens, ready, shots, stepsOf, transform, type Shot } from './renders.ts'

type Options = {
  /** ?intro: play the film even while it is made of stand-ins. */
  preview: boolean
  /** ?intro=off: never play it by itself. */
  quiet: boolean
  /** A picture of the kitchen as it is on screen, for the stand-ins. */
  kitchen: () => Promise<string>
}
const key = 'dough-days-opening'
/** How many shots are fetched ahead of the one showing. */
const ahead = 2
/** Whether a file is there to be played. (A server that answers every
 *  address with the page itself is not taken at its word.) */
const there = (url: string) =>
  fetch(url, { method: 'HEAD' }).then(
    (r) => r.ok && !/^text\/html/.test(r.headers.get('content-type') ?? ''),
    () => false,
  )

export function opening(o: Options) {
  let seen = false
  try {
    seen = localStorage.getItem(key) === 'seen'
  } catch {
    // No storage: the film plays again next visit.
  }
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="intro" role="dialog" aria-label="Opening film" hidden>
      <div class="reel"></div><div class="veil"></div>
      <h1></h1>
      <p class="words"><span class="chip"></span><span class="caption"></span></p>
      <span class="standIn" hidden>Stand-in pictures · renders to come</span>
      <button id="skipIntro">Skip${icon('ChevronsRight', 18)}</button>
      <i class="through"></i>
    </div>`,
  )
  const intro = el('intro'),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    steps = flow(false)
  let playing = 0
  function play(after = () => {}) {
    const reel = intro.querySelector<HTMLElement>('.reel')!,
      title = intro.querySelector('h1')!,
      words = intro.querySelector<HTMLElement>('.words')!,
      chip = intro.querySelector<HTMLElement>('.chip')!,
      caption = intro.querySelector<HTMLElement>('.caption')!,
      through = intro.querySelector<HTMLElement>('.through')!
    // With less motion each shot is its last frame, held and dissolved.
    const whole: Shot[] = calm.matches
      ? shots.map((s) => ({ ...s, file: film(s.file) ? (s.poster ?? '') : s.file, poster: undefined, seconds: Math.min(s.seconds, hold), from: s.to }))
      : shots
    const run = ++playing
    // The shots there are files for: a shorter cut of the film leaves some out.
    let list: Shot[] = [],
      total = 0,
      frames: HTMLElement[] = [],
      over = false
    function finish(fade = 600, watched = true) {
      if (over || run !== playing) return
      over = true
      removeEventListener('keydown', keys, true)
      intro.style.transitionDuration = fade + 'ms'
      intro.classList.remove('on', 'loading')
      window.setTimeout(() => {
        if (run !== playing) return
        intro.hidden = true
        for (const v of reel.querySelectorAll('video')) {
          v.pause()
          v.removeAttribute('src')
          v.load()
        }
        reel.innerHTML = ''
        if (watched) {
          seen = true
          try {
            localStorage.setItem(key, 'seen')
          } catch {
            // Private windows may refuse; it then plays again next visit.
          }
        }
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
    intro.querySelector<HTMLElement>('.standIn')!.hidden = true
    title.textContent = chip.textContent = caption.textContent = ''
    through.style.transform = 'scaleX(0)'
    reel.innerHTML = ''
    const fetched: (Promise<unknown> | undefined)[] = []
    let standIn: Promise<string> | undefined
    /** Starts a shot loading; the promise settles when it can be shown. */
    function bring(i: number) {
      if (i >= list.length || fetched[i]) return fetched[i]
      const s = list[i],
        picture = frames[i].querySelector('img'),
        movie = frames[i].querySelector('video'),
        parts: Promise<unknown>[] = []
      if (picture) {
        const source = film(s.file) ? Promise.resolve(s.poster!) : s.file ? Promise.resolve(s.file) : (standIn ??= o.kitchen())
        parts.push(
          source.then((url) => {
            picture.src = url
            return picture.decode()
          }),
        )
      }
      if (movie) {
        const can = new Promise<void>((ok, no) => {
          movie.oncanplay = () => ok()
          movie.onerror = () => no(new Error(s.file))
        })
        movie.src = s.file
        movie.load()
        // A film with a poster can be shown before the film itself is in.
        if (!picture) parts.push(can)
        else can.catch(() => movie.remove())
      }
      return (fetched[i] = Promise.all(parts))
    }
    const patient = new Promise<never>((_, no) => window.setTimeout(() => no(new Error('slow')), 6000))
    intro.hidden = false
    intro.classList.add('loading')
    addEventListener('keydown', keys, true)
    el('skipIntro').focus()
    Promise.race([Promise.all(whole.map((s) => !s.file || there(s.file))), patient])
      .then((have) => {
        list = whole.filter((_, i) => have[i])
        if (!list.length) throw new Error('no film')
        total = length(list)
        intro.querySelector<HTMLElement>('.standIn')!.hidden = !list.some((s) => !s.file)
        // Each shot is a picture (a still, or a film's poster) with its film,
        // if it has one, over it: the picture shows until the film can play.
        reel.innerHTML = list
          .map((s) => `<div>${film(s.file) && !s.poster ? '' : '<img alt="">'}${film(s.file) ? '<video muted playsinline preload="none"></video>' : ''}</div>`)
          .join('')
        frames = [...reel.children] as HTMLElement[]
        for (let i = 1; i <= ahead; i++) bring(i)?.catch(() => {})
        return Promise.race([bring(0), patient])
      })
      .then(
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
                box = frames[i],
                shown = since >= 0 && time < start + s.seconds + dissolve
              box.style.opacity = !shown ? '0' : String(i ? Math.min(1, since / dissolve) : 1)
              if (shown) {
                bring(i + ahead)?.catch(() => {})
                const movie = box.querySelector('video'),
                  picture = box.querySelector('img')
                if (movie && movie.readyState >= 2 && movie.paused && !movie.ended) {
                  // A film that came in late joins where the shot has got to.
                  if (since > 0.4 && movie.currentTime < 0.1) movie.currentTime = Math.min(since, movie.duration || since)
                  movie.style.opacity = '1'
                  void movie.play().catch(() => {})
                }
                if (picture?.naturalWidth) {
                  const k = Math.max(innerWidth / picture.naturalWidth, innerHeight / picture.naturalHeight)
                  picture.style.width = picture.naturalWidth * k + 'px'
                  picture.style.height = picture.naturalHeight * k + 'px'
                  // A poster stands still; a still is moved through its shot.
                  const still = !film(s.file),
                    part = still ? since / (s.seconds + (i ? dissolve : 0)) : 1
                  picture.style.transform =
                    'translate(-50%, -50%) ' +
                    transform(
                      look(still ? s : { ...s, from: [0.5, 0.5, 1], to: [0.5, 0.5, 1] }, part, [
                        innerWidth / (picture.naturalWidth * k),
                        innerHeight / (picture.naturalHeight * k),
                      ]),
                    )
                }
              }
              start += s.seconds
            }
            const cur = at(time, list)!,
              tag = stepsOf(cur.shot)
                .map((step) => String(steps.indexOf(step) + 1).padStart(2, '0') + ' ' + label[step])
                .join(' · ')
            // Words come in after the cut and leave before the next.
            const edge = Math.min(cur.through * cur.shot.seconds, (1 - cur.through) * cur.shot.seconds),
              clear = String(Math.min(1, Math.max(0, (edge - 0.25) / 0.6)))
            if (title.textContent !== (cur.shot.title ?? '')) title.textContent = cur.shot.title ?? ''
            if (chip.textContent !== tag) chip.textContent = tag
            if (caption.textContent !== (cur.shot.caption ?? '')) caption.textContent = cur.shot.caption ?? ''
            title.style.opacity = words.style.opacity = clear
            through.style.transform = `scaleX(${(time / total).toFixed(4)})`
            requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        },
        // A picture that won't load is no reason to keep anyone from baking.
        () => finish(0, false),
      )
  }
  return {
    /** Plays the film if this visit should open with it. */
    open() {
      if (opens(seen, ready, o.preview, o.quiet)) play()
    },
    play,
    /** Whether there is a film to show: the renders are in, or it was
     *  asked for by address. */
    filmable: ready || o.preview,
  }
}
