import { writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { deflateSync } from 'zlib'

const __dirname = dirname(fileURLToPath(import.meta.url))
const resources = join(__dirname, '..', 'resources')

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const t = Buffer.from(type)
  const crc = Buffer.alloc(4)
  const both = Buffer.concat([t, data])
  crc.writeUInt32BE(crc32(both))
  return Buffer.concat([len, both, crc])
}

function createSolidPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < size; x++) {
      const i = row + 1 + x * 4
      let r = 11
      let g = 15
      let b = 20
      const cx = size / 2
      const cy = size / 2
      const dx = x - cx
      const dy = y - cy
      const distL = Math.hypot(dx + size * 0.12, dy)
      const distR = Math.hypot(dx - size * 0.12, dy)
      const ring = (d) => Math.abs(d - size * 0.16) < size * 0.035
      if (ring(distL) || ring(distR) || (Math.abs(dy) < size * 0.03 && Math.abs(dx) < size * 0.14)) {
        r = 0
        g = 229
        b = 168
      }
      if (dx > -size * 0.05 && dx < size * 0.18 && Math.abs(dy) < size * 0.14 - dx * 0.4) {
        r = 197
        g = 208
        b = 222
      }
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = 255
    }
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const idat = deflateSync(raw)
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0))
  ])
}

function pngToIco(png) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(1, 4)
  const entry = Buffer.alloc(16)
  entry[0] = 0
  entry[1] = 0
  entry[2] = 0
  entry[3] = 0
  entry.writeUInt16LE(1, 4)
  entry.writeUInt16LE(32, 6)
  entry.writeUInt32LE(png.length, 8)
  entry.writeUInt32LE(22, 12)
  return Buffer.concat([header, entry, png])
}

const png = createSolidPng(256)
writeFileSync(join(resources, 'icon.png'), png)
writeFileSync(join(resources, 'icon.ico'), pngToIco(png))
console.log('icon.png + icon.ico générés')
