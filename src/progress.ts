// A bake in the making, kept in this browser so that a reloaded page, or a
// tab a phone put away to save memory, can pick it up where it was left.
// Nothing is uploaded. The first half is plain rules that tests can load;
// the second half is the IndexedDB store (its own database, apart from My
// Bakery's).
import { flow, label, timed, flavourName, type Recipe, type Step } from './flow.ts'

/** What is kept. `D` is the dough as `main.ts` snapshots it. */
export type Progress<D> = {
  v: 1
  when: number
  quick: boolean
  muffin: boolean
  recipe: Recipe
  /** The step the player was at. */
  step: Step
  /** The dough as each hands-on step before it was left. */
  left: Partial<Record<Step, D>>
  /** The dough as it is at `step`, when that is a hands-on step. */
  live?: D
  /** The dough's material coordinates (the `home` attribute). */
  home?: Float32Array
}

/** A bake left longer than this is not offered again. */
export const keepFor = 14 * 864e5

/** Whether what was kept can be picked up by this version of the game:
 *  `points` is the length of the dough's position array. A bake that
 *  reached Finish is in My Bakery, and is not picked up again. */
export function usable(
  p: Progress<{ xyz: ArrayLike<number> }> | undefined,
  points: number,
  now = Date.now(),
) {
  if (!p || p.v !== 1 || !p.recipe || !p.left) return false
  if (!(now - p.when < keepFor)) return false
  if (p.muffin && !p.quick) return false
  const steps = flow(p.quick),
    at = steps.indexOf(p.step)
  if (at < 0 || p.step === 'photo') return false
  const whole = (d?: { xyz: ArrayLike<number> }) => d?.xyz?.length === points
  // Untouched dough at the first step is nothing to come back to.
  if (at === 0 && !p.live) return false
  if (p.live && !whole(p.live)) return false
  return steps.slice(0, at).every((s) => timed(s) || whole(p.left[s]))
}

/** "Your matcha dough is waiting at Fold & roll." */
export function reminder(p: Pick<Progress<unknown>, 'recipe' | 'muffin' | 'step'>) {
  const dough = flavourName[p.recipe.flavour]?.toLowerCase()
  return `Your ${dough ? dough + ' ' : ''}${p.muffin ? 'muffin' : 'dough'} is waiting at ${label[p.step]}.`
}

let opening: Promise<IDBDatabase> | undefined
function open() {
  return (opening ??= new Promise((done, fail) => {
    const ask = indexedDB.open('dough-days-progress', 1)
    ask.onupgradeneeded = () => ask.result.createObjectStore('bake')
    ask.onsuccess = () => done(ask.result)
    ask.onerror = () => {
      opening = undefined
      fail(ask.error)
    }
  }))
}
function run<R>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => R) {
  return open().then(
    (db) =>
      new Promise<R>((done, fail) => {
        const tx = db.transaction('bake', mode),
          got = work(tx.objectStore('bake'))
        tx.oncomplete = () => done(got)
        tx.onerror = tx.onabort = () => fail(tx.error)
      }),
  )
}
// A browser that won't keep it (a private window, a full disk) plays on
// without: every one of these fails quietly.
/** Keeps the bake in the making, in place of the one kept before. The dough
 *  each earlier step was left with only changes with the step, so a save
 *  made in the middle of one (`whole` false) leaves it as it is. */
export const store = (p: Progress<unknown>, whole = true) =>
  run('readwrite', (s) => {
    s.put({ ...p, left: {} }, 'now')
    if (whole) s.put(p.left, 'left')
  }).then(() => true, () => false)
/** The bake that was kept, if any. */
export const stored = <D>() =>
  run('readonly', (s) => [s.get('now'), s.get('left')] as const)
    .then(([now, left]): Progress<D> | undefined =>
      now.result && { ...now.result, left: left.result ?? {} },
    )
    .catch(() => undefined)
export const forget = () =>
  run('readwrite', (s) => void s.clear()).then(() => true, () => false)
