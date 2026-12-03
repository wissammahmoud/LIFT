// Draws the app icon (a coral dumbbell on near-black) as PNG files. Run: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

const BG = [0x11, 0x12, 0x16]
const FG = [0xff, 0x4b, 0x3e]
// x, y, width, height, corner radius on a 512 grid
const SHAPES = [
  [72, 196, 44, 120, 16],
  [124, 148, 62, 216, 22],
  [180, 232, 152, 48, 0],
  [326, 148, 62, 216, 22],
  [396, 196, 44, 120, 16],
]

function inside(px, py, [x, y, w, h, r]) {
  if (px < x || py < y || px > x + w || py > y + h) return false
  const cx = Math.max(x + r, Math.min(px, x + w - r))
  const cy = Math.max(y + r, Math.min(py, y + h - r))
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r || r === 0
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([len, body, crc])
}

for (const size of [180, 192, 512]) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hits = 0
      for (let sy = 0; sy < 3; sy++)
        for (let sx = 0; sx < 3; sx++) {
          const px = ((x + (sx + 0.5) / 3) / size) * 512
          const py = ((y + (sy + 0.5) / 3) / size) * 512
          if (SHAPES.some((s) => inside(px, py, s))) hits++
        }
      const t = hits / 9
      const at = y * (size * 3 + 1) + 1 + x * 3
      for (let c = 0; c < 3; c++) raw[at + c] = Math.round(BG[c] + (FG[c] - BG[c]) * t)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
  writeFileSync(`public/icon-${size}.png`, png)
  console.log('icon', size, png.length, 'bytes')
}
