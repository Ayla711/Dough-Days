import { sharePhoto } from './share'
// The My Bakery window: a wall of every bake kept in this browser, and one
// bake up close with its recipe card.
import { all, put, remove, card, tidyName, when, fileName, limit, type Bake } from './bakery.ts'
import { flavourName, type Recipe } from './flow'
import { icon } from './art'

export function shelf(on: {
  /** Start a new bake from this recipe; `close` shuts the window once the
   *  player has agreed to leave what is on the counter. */
  again: (r: Recipe, close: () => void) => void
  /** The window opened or closed; the kitchen waits while it is open. */
  open: (is: boolean) => void
}) {
  const box = document.createElement('dialog')
  box.id = 'bakery'
  box.className = 'paper'
  box.innerHTML = `
  <button id="shut" class="round" aria-label="Close My Bakery">${icon('X')}</button>
  <div id="wall">
    <h1>My Bakery</h1>
    <p class="note"><b id="tally"></b> Kept in this browser only. Clearing your browser data removes them.</p>
    <p id="full" hidden>Your bakery is full. Delete a bake to make room for new ones.</p>
    <div id="grid"></div>
    <p id="none" hidden>Nothing baked yet. Your first loaf will show up here.</p>
  </div>
  <div id="one" hidden>
    <button id="toWall">${icon('ArrowLeft', 18)}All bakes</button>
    <div class="pair">
      <img id="big" alt="">
      <div class="side">
        <label id="naming" title="Rename this bake"><input id="title" maxlength="40" aria-label="Name of this bake" spellcheck="false">${icon('Pencil', 16)}</label>
        <small id="date"></small>
        <dl id="recipe"></dl>
        <button id="again">Bake this again${icon('ArrowRight', 19)}</button>
        <small id="againNote"></small>
        <div class="row"><button id="shareSaved">${icon('Share2', 17)}Share</button><button id="get">${icon('Download', 17)}Download</button><button id="bin">${icon('Trash2', 17)}Delete</button></div>
        <div id="sure" class="row" hidden><span>Delete this bake for good?</span><button id="keep">Keep</button><button id="gone">Delete</button></div>
      </div>
    </div>
  </div>`
  document.getElementById('ui')!.append(box)
  const $ = <E extends HTMLElement>(id: string) => box.querySelector<E>('#' + id)!
  let bakes: Bake[] = [],
    shown: Bake | undefined,
    links: string[] = []
  const link = (b: Blob) => {
    const u = URL.createObjectURL(b)
    links.push(u)
    return u
  }
  function wall() {
    for (const u of links) URL.revokeObjectURL(u)
    links = []
    shown = undefined
    $('one').hidden = true
    $('wall').hidden = false
    $('tally').textContent = bakes.length
      ? `${bakes.length} of ${limit} ${bakes.length === 1 ? 'bake' : 'bakes'}.`
      : ''
    $('full').hidden = bakes.length < limit
    $('none').hidden = bakes.length > 0
    $('grid').replaceChildren(
      ...bakes.map((b) => {
        const tile = document.createElement('button'),
          img = document.createElement('img'),
          name = document.createElement('b'),
          date = document.createElement('small')
        tile.className = 'bake'
        img.src = link(b.thumb)
        img.alt = ''
        name.textContent = b.name
        date.textContent = when(b.at)
        tile.append(img, name, date)
        tile.onclick = () => one(b)
        return tile
      }),
    )
  }
  function one(b: Bake) {
    shown = b
    $('wall').hidden = true
    $('one').hidden = false
    $('sure').hidden = true
    $<HTMLImageElement>('big').src = link(b.photo ?? b.thumb)
    $<HTMLInputElement>('title').value = b.name
    $('date').textContent = when(b.at)
    const r = b.recipe
    $('againNote').textContent =
      `Starts a new ${r?.shape === 'muffin' ? 'quick muffin' : r?.quick === false ? 'full bake' : 'quick bread'} with ${(flavourName[r?.flavour] || 'plain').toLowerCase()} dough. Toppings start fresh.`
    $('recipe').replaceChildren(
      ...card(b.recipe).flatMap(([k, v]) => {
        const dt = document.createElement('dt'),
          dd = document.createElement('dd')
        dt.textContent = k
        dd.textContent = v
        return [dt, dd]
      }),
    )
  }
  const title = $<HTMLInputElement>('title')
  title.onchange = () => {
    if (!shown) return
    title.value = shown.name = tidyName(title.value, shown.name)
    put(shown)
  }
  title.onkeydown = (e) => {
    if (e.key === 'Enter') title.blur()
  }
  $('toWall').onclick = wall
  $('shareSaved').onclick = async () => {
    const photo = $<HTMLImageElement>('big')
    const bake = shown
    if (!bake) return
    try { await photo.decode() } catch { return }
    if (shown !== bake || !box.open) return
    const picture = document.createElement('canvas')
    picture.width = photo.naturalWidth
    picture.height = photo.naturalHeight
    picture.getContext('2d')!.drawImage(photo, 0, 0)
    sharePhoto(picture, bake.name)
  }
  $('get').onclick = () => {
    if (!shown) return
    const a = document.createElement('a')
    a.download = fileName(shown.name)
    a.href = link(shown.photo)
    a.click()
  }
  $('bin').onclick = () => {
    $('sure').hidden = false
    // On a small screen the question would open below the window's edge.
    $('sure').scrollIntoView({ block: 'nearest' })
  }
  $('keep').onclick = () => ($('sure').hidden = true)
  $('gone').onclick = async () => {
    if (!shown) return
    const id = shown.id
    await remove(id)
    bakes = bakes.filter((b) => b.id !== id)
    wall()
  }
  $('again').onclick = () => {
    if (!shown) return
    on.again(shown.recipe, () => box.close())
  }
  $('shut').onclick = () => box.close()
  box.onclose = () => {
    wall()
    on.open(false)
  }
  return async () => {
    on.open(true)
    bakes = await all().catch(() => [])
    wall()
    box.showModal()
  }
}
