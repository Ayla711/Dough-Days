import { icon } from './art'
import { fileName } from './bakery.ts'

// Prepare the file before the final tap. Both navigator.share and clipboard
// writes may require a fresh user activation, especially on mobile Safari.
export function sharePhoto(photo: HTMLCanvasElement, title: string) {
  const dialog = document.createElement('dialog')
  dialog.className = 'paper'
  dialog.id = 'shareDialog'
  dialog.setAttribute('aria-labelledby', 'shareTitle')
  dialog.innerHTML = `
    <button class="round" aria-label="Close">${icon('X', 18)}</button>
    <h1 id="shareTitle">Share your bake</h1>
    <div class="print"></div>
    <p role="status">Preparing photo…</p>
    <div class="exports">
      <button id="downloadPhoto" disabled>${icon('Download', 17)}Save PNG</button>
      <button id="sendPhoto" hidden></button>
    </div>`
  const status = dialog.querySelector('p')!
  const save = dialog.querySelector<HTMLButtonElement>('#downloadPhoto')!
  const send = dialog.querySelector<HTMLButtonElement>('#sendPhoto')!
  photo.setAttribute('aria-label', title)
  dialog.querySelector('.print')!.append(photo)
  document.body.append(dialog)
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  dialog.showModal()

  const name = fileName(title).replace(/\.jpg$/, '.png')
  photo.toBlob(blob => {
    if (!dialog.open) return
    if (!blob) {
      status.textContent = 'Could not prepare the photo. Close and try again.'
      return
    }
    const file = new File([blob], name, { type: 'image/png' })
    const files = [file]
    const native = !!navigator.share && !!navigator.canShare?.({ files })
    const copy = !!navigator.clipboard?.write && typeof ClipboardItem !== 'undefined'
    status.textContent = native || copy ? '' : 'Save the photo to share it from your device.'
    save.disabled = false
    save.onclick = () => {
      const a = document.createElement('a')
      a.download = name
      a.href = URL.createObjectURL(file)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    }
    if (!native && !copy) return
    send.hidden = false
    send.innerHTML = native ? icon('Share2', 17) + 'Share' : icon('Copy', 17) + 'Copy image'
    send.onclick = async () => {
      send.disabled = true
      status.textContent = ''
      try {
        if (native) await navigator.share({ title, files })
        else {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          status.textContent = 'Image copied.'
        }
      } catch (e) {
        if (!(e instanceof DOMException && e.name === 'AbortError'))
          status.textContent = 'This browser blocked sharing. Use Save PNG instead.'
      } finally {
        send.disabled = false
      }
    }
  }, 'image/png')
}
