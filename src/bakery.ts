// My Bakery: every finished bake is kept in this browser, photo and recipe.
// Nothing is uploaded. The first half is plain rules that tests can load;
// the second half is the IndexedDB store.
import { flavourName, toppingName, type Recipe } from './flow.ts'
import { sprinkles, spreads, type Filler } from './fill.ts'

export type Bake = {
  id: number
  at: number
  name: string
  recipe: Recipe
  photo: Blob
  thumb: Blob
}

/** The shelf holds this many bakes; after that the player has to make room. */
export const limit = 100

/** The recipe card: what a bake was made of, as label and value rows. Bakes
 *  kept by earlier versions of the game lack the newer parts of a recipe. */
export function card(r: Recipe): [string, string][] {
  const cuts = r?.cuts || 0,
    fillings = r?.fillings ?? [],
    rows: [string, string][] = [
      ['Dough', flavourName[r?.flavour] || 'Plain'],
      [
        'Shape',
        r?.shape === 'muffin'
          ? 'Muffin'
          : r?.loaf === 'oval'
            ? 'Oval loaf'
            : r?.loaf === 'round'
              ? 'Round loaf'
              : 'Loaf',
      ],
    ]
  if (fillings.length) rows.push(['Filling', fillings.map(fillerName).join(', ')])
  rows.push(
    ['Dusting', (r?.toppings ?? []).map(toppingName).join(', ') || 'None'],
    ['Scoring', cuts ? `${cuts} ${cuts === 1 ? 'cut' : 'cuts'}` : 'None'],
    ['Bake', r?.quick === false ? 'Full bake' : 'Quick bake'],
  )
  return rows
}
// A filling this version doesn't know is shown by its own word.
const fillerName = (f: Filler) =>
  ({ ...sprinkles, ...spreads } as Record<string, { name: string } | undefined>)[f]?.name ?? String(f)

/** A bake's name made different from the names already on the shelf: the
 *  second "Country Loaf" is "Country Loaf 2". */
export function freshName(name: string, taken: readonly string[]) {
  if (!taken.includes(name)) return name
  for (let n = 2; ; n++) if (!taken.includes(`${name} ${n}`)) return `${name} ${n}`
}

/** A typed name tidied up, or the bake's old name if nothing usable is left. */
export function tidyName(typed: string, old: string) {
  return typed.replace(/\s+/g, ' ').trim().slice(0, 40) || old
}

/** "Today, 3:05 PM", "Yesterday, 9:40 AM" or "Dec 3, 2026". */
export function when(at: number, now = Date.now()) {
  const day = (ms: number) => new Date(ms).setHours(0, 0, 0, 0),
    days = Math.round((day(now) - day(at)) / 864e5),
    d = new Date(at)
  if (days === 0 || days === 1)
    return (
      (days ? 'Yesterday, ' : 'Today, ') +
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    )
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** The 4:3 part of a w by h picture that a thumbnail shows, around the middle
 *  where the bake sits. */
export function thumbCrop(w: number, h: number) {
  // On a wide screen the bake takes up the middle of the picture; on an
  // upright phone it reaches nearly from side to side.
  const upright = Math.min(1, Math.max(0, (4 / 3 - w / h) / (4 / 3 - 3 / 4))),
    cw = Math.min(w, (h * 4) / 3) * (0.62 + 0.34 * upright),
    ch = (cw * 3) / 4
  return { x: (w - cw) / 2, y: (h - ch) * 0.56, w: cw, h: ch }
}

/** A file name for a downloaded photo. */
export const fileName = (name: string) =>
  'dough-days-' +
  (name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'bake') +
  '.jpg'

let opening: Promise<IDBDatabase> | undefined
function open() {
  return (opening ??= new Promise((done, fail) => {
    const ask = indexedDB.open('dough-days', 1)
    ask.onupgradeneeded = () =>
      ask.result.createObjectStore('bakes', {
        keyPath: 'id',
        autoIncrement: true,
      })
    ask.onsuccess = () => done(ask.result)
    ask.onerror = () => {
      opening = undefined
      fail(ask.error)
    }
  }))
}
async function run<R>(
  mode: IDBTransactionMode,
  work: (bakes: IDBObjectStore) => IDBRequest<R>,
) {
  const db = await open()
  return new Promise<R>((done, fail) => {
    const tx = db.transaction('bakes', mode),
      ask = work(tx.objectStore('bakes'))
    tx.oncomplete = () => done(ask.result)
    tx.onerror = tx.onabort = () => fail(tx.error)
  })
}

/** Every bake, newest first. */
export const all = async () =>
  (await run<Bake[]>('readonly', (s) => s.getAll())).sort((a, b) => b.at - a.at)
export const count = () => run('readonly', (s) => s.count())
/** Stores a new bake and returns its id, or `undefined` when the shelf is full. */
export async function add(bake: Omit<Bake, 'id'>) {
  if ((await count()) >= limit) return undefined
  return Number(await run('readwrite', (s) => s.add(bake)))
}
export const put = (bake: Bake) => run('readwrite', (s) => s.put(bake))
export const remove = (id: number) => run('readwrite', (s) => s.delete(id))
