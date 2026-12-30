// Takes the 3D kitchen out of the kit its makers keep in kitchen-studio/
// and puts it where the game can load it: public/kitchen/stages.glb.gz (the
// model, byte for byte, gzipped) and public/kitchen/scene.json. Run before
// `vite` and `vite build` (see package.json), so a newer kit is picked up
// by itself. Nothing in kitchen-studio/ is changed.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, openSync, readSync, closeSync, readFileSync, writeFileSync, fstatSync } from 'node:fs'
import { gzipSync, inflateRawSync } from 'node:zlib'

const kit = new URL('../kitchen-studio/Dough-Days-kit.zip', import.meta.url),
  out = new URL('../public/kitchen/', import.meta.url),
  stamp = new URL('kit.sha256', out)
const sha = (data) => createHash('sha256').update(data).digest('hex')

const wanted = readFileSync(new URL('../kitchen-studio/Dough-Days-kit.zip.sha256', import.meta.url), 'utf8').split(/\s/)[0]
const have = ['stages.glb.gz', 'scene.json'].every((f) => existsSync(new URL(f, out)))
if (have && existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === wanted) process.exit(0)

const file = openSync(kit),
  size = fstatSync(file).size
function bytes(at, length) {
  const b = Buffer.alloc(length)
  readSync(file, b, 0, length, at)
  return b
}
// The zip's list of files is at its end.
const tail = bytes(Math.max(0, size - 65558), Math.min(size, 65558)),
  end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]))
if (end < 0) throw new Error('kitchen-studio/Dough-Days-kit.zip is not a zip file')
const list = bytes(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12)),
  entries = {}
for (let at = 0; at < list.length; ) {
  const name = list.toString('utf8', at + 46, at + 46 + list.readUInt16LE(at + 28))
  entries[name] = { method: list.readUInt16LE(at + 10), packed: list.readUInt32LE(at + 20), from: list.readUInt32LE(at + 42) }
  at += 46 + list.readUInt16LE(at + 28) + list.readUInt16LE(at + 30) + list.readUInt16LE(at + 32)
}
function read(name) {
  const e = entries[name]
  if (!e) throw new Error(`The kitchen kit has no ${name}`)
  const head = bytes(e.from, 30),
    data = bytes(e.from + 30 + head.readUInt16LE(26) + head.readUInt16LE(28), e.packed)
  return e.method ? inflateRawSync(data) : data
}

// The kit keeps the model once, inside its offline page.
const page = read('Kitchen.html'),
  open = Buffer.from('id="stages">'),
  from = page.indexOf(open) + open.length
if (from < open.length) throw new Error("The kit's Kitchen.html holds no model")
const model = Buffer.from(page.toString('latin1', from, page.indexOf('<', from)), 'base64')
const expected = read('stages.glb.sha256').toString().split(/\s/)[0]
if (sha(model) !== expected) throw new Error("The kitchen model does not match the kit's own checksum")
const scene = read('scene.json')
closeSync(file)

mkdirSync(out, { recursive: true })
writeFileSync(new URL('stages.glb.gz', out), gzipSync(model, { level: 9 }))
writeFileSync(new URL('scene.json', out), scene)
writeFileSync(stamp, wanted + '\n')
console.log(`Kitchen ${expected.slice(0, 12)} unpacked from the kit (${(model.length / 1e6).toFixed(1)} MB)`)
