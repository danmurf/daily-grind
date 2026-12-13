// Identify sky pixels in both paintings so cloud cover follows the roof tiles,
// tree branches and chimneys all the way to the edges of the window.
const mask = document.createElement('canvas')
mask.width = 1208
mask.height = 248
const skyLayer = mask.cloneNode()
const layer = skyLayer.getContext('2d')
layer.imageSmoothingEnabled = false
let cached = ''
function maskSky() {
  const m = mask.getContext('2d', { willReadFrequently: true })
  const read = (id) => {
    m.drawImage(document.getElementById(id), -250, -62)
    return m.getImageData(0, 0, 1208, 248)
  }
  const day = read('day').data
  const twilight = read('twilight')
  const p = twilight.data
  for (let i = 0; i < p.length; i += 4) {
    const x = ((i / 4) % 1208) + 250,
      y = Math.floor(i / 4 / 1208) + 62
    const skyBlue = p[i + 2] > 152 && p[i + 2] - p[i + 1] > 26 && day[i + 2] > 185 && day[i + 1] > 120
    const horizon = p[i] > 178 && p[i + 2] > 143 && p[i + 1] > 89 && day[i + 1] > 199
    const topLeft = x < 647 ? 150 + 0.08 * (x - 515) : 166 + (x - 647) * 1.6
    const topRight = x < 1256 ? 210 + (1256 - x) * 1.3 : x < 1320 ? 148 : 177
    const hills =
      x < 955 ? 278 + (950 - x) * 0.2 : x < 1060 ? 276 + (x - 950) * 0.25 : 303 - (x - 1060) * 0.23
    const roof = (x < 728 && y > topLeft) || (x > 1190 && y > topRight)
    const cloudGaps = x > 684 && x < 1120 && y < 206 && day[i + 2] > 182 && p[i + 2] > 160
    const tower = x > 1006 && x < 1049 && y > 228 && p[i + 2] < 151
    p[i + 3] =
      !roof && !tower && (skyBlue || horizon || cloudGaps) && y < hills
        ? Math.min(255, (hills - y) * 19)
        : 0
  }
  m.putImageData(twilight, 0, 0)
}
const wrap = (x, n) => ((x % n) + n) % n
const noise = Float32Array.from({ length: 128 * 128 }, Math.random)
function field(x, y, period = 128) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const a = x - i,
    b = y - j
  const at = (u, v) => noise[(u & (period - 1)) + 128 * (v & 127)]
  return (
    (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  )
}
const clouds = document.createElement('canvas')
clouds.width = 1024
clouds.height = 84
const pen = clouds.getContext('2d')
function cloudBank() {
  for (let y = 0; y < 84; y++)
    for (let x = 0; x < 1024; x++) {
      const depth =
        0.49 * field(x / 32, y / 19, 16) +
        0.28 * field(x / 16, y / 8, 32) +
        0.16 * field(x / 8, y / 4, 64) +
        0.07 * field(x / 4, y / 2)
      const level = Math.floor((depth + y / 190) * 14)
      const light = Math.min(245, 32 + level * 15)
      pen.fillStyle = 'rgb(' + light + ',' + (light + 9) + ',' + (light + 24) + ')'
      pen.fillRect(x, y, 1, 1)
    }
}
cloudBank()

const beads = Array.from({ length: 210 }, () => [
  250 + Math.random() * 1208,
  62 + Math.random() * 662,
  Math.random() * 10,
])
const streams = Array.from({ length: 36 }, (_, i) => ({
  x: 260 + (i + Math.random()) * 33,
  start: 60 + Math.random() * 400,
  size: Math.random() * 2 + 3,
  speed: 0.06 + Math.random() * 0.12,
  phase: Math.random(),
}))
function water(c, t) {
  const pixel = (x, y, w, h, col) => {
    c.fillStyle = col
    c.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function bead(x, y, r) {
    pixel(x - r, y - r + 1, r * 2, 2 * r - 2, '#14233f8f')
    pixel(x - r + 1, y - r, 2 * r - 2, 2 * r, '#1828499c')
    if (r > 2) pixel(x - 1, y - r - 3, 2, 4, '#d5edff59')
    pixel(x - r + 1, y - r, 2 * r - 2, 2 * r - 1, '#91bfee70')
    pixel(x - r + 1, y - r, Math.max(1, r - 1), 2, '#e4f4ffdc')
    pixel(x, y + r - 2, r, 1, '#c7e5ffbd')
  }
  for (const [x, y, offset] of beads) {
    const r = Math.round(1.1 + Math.sin(t * 0.67 + offset))
    if (r) bead(x, y, r)
  }
  for (const drop of streams) {
    const age = t * drop.speed + drop.phase
    const cycle = Math.floor(age),
      fraction = age - cycle
    const x = 250 + wrap(drop.x + cycle * 197, 1208)
    const top = 62 + wrap(drop.start + cycle * 113, 420)
    // Surface tension makes each bead hesitate before it releases.
    const distance = Math.max(0, (fraction - 0.17) / 0.83)
    const y = top + distance * distance * 720 + Math.sin(distance * 31) * distance * 9
    const drift = (Y) => x + Math.round(4 * field(Y / 29, x) + 6 * field(Y / 75, x + 1))
    const tail = Math.min(y - top, 70 + drop.size * 26)
    for (let i = 0; i < tail; i += 3) {
      const X = drift(y - i)
      c.globalAlpha = 0.87 * (1 - i / tail)
      pixel(X - 1, y - i, 4, 3, '#1f345881')
      pixel(X - 1, y - i, 2, 3, '#c8e7ffad')
    }
    c.globalAlpha = 1
    bead(drift(y), y, Math.round(drop.size))
  }
}
const flakes = Array.from({ length: 300 }, () => [
  Math.random() * 1208,
  Math.random() * 662,
  0.55 + Math.random() * 0.75,
])
export function drawOvercast(c, t, shade, night, rain) {
  if (shade < 0.01) return
  c.save()
  c.globalAlpha = shade * (rain ? 0.34 : 0.25)
  c.fillStyle = '#263753'
  c.fillRect(250, 62, 1208, 662)
  if (!cached) maskSky()
  const shift = Math.floor(t * 0.95) % 512
  const state = [shift, night, rain].join('-')
  if (cached !== state) {
    cached = state
    layer.globalCompositeOperation = 'source-over'
    layer.globalAlpha = 1
    layer.drawImage(clouds, -shift * 3, 0, 3072, 252)
    layer.globalAlpha = 0.14 + night * 0.6 + (rain ? 0.14 : 0)
    layer.fillStyle = '#19254f'
    layer.fillRect(0, 0, 1208, 248)
    layer.globalCompositeOperation = 'destination-in'
    layer.globalAlpha = 1
    layer.drawImage(mask, 0, 0)
  }
  c.globalAlpha = shade * 0.97
  c.drawImage(skyLayer, 250, 62)
  c.restore()
}
export function precipitation(c, t, sky) {
  if (sky !== 'Snow' && sky !== 'Rain') return
  const rain = sky === 'Rain'
  c.save()
  c.globalAlpha = rain ? 0.38 : 0.82
  c.fillStyle = rain ? '#cfe6ff' : '#fff9ec'
  for (const [x, y, k] of flakes) {
    const Y = Math.round(62 + ((y + t * (rain ? 490 : 43) * k) % 662))
    const X = Math.round(250 + wrap(x + (rain ? -Y * 0.22 : Math.sin(t * 0.65 + k * 20) * 21), 1208))
    if (rain) for (let i = 0; i < 3; i++) c.fillRect(X - i, Y + i * 4, 1, 4)
    else c.fillRect(X, Y, k > 1 ? 4 : 2, k > 1 ? 4 : 2)
  }
  c.globalAlpha = 1
  if (rain) water(c, t)
  c.restore()
}
