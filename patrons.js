// Each visit owns a single appearance. Poses change without rerolling the guest.
const pick = (items) => items[Math.floor(Math.random() * items.length)]
const range = (a, b) => a + Math.random() * (b - a)
const ease = (n) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, n)))
const fabrics = [
  ['#194753', '#388783', '#78c1a4'],
  ['#772d3b', '#bb4846', '#f38d5c'],
  ['#3d3157', '#685185', '#bb83a3'],
  ['#874329', '#d08438', '#ffca6a'],
  ['#293453', '#46608b', '#8aa6bd'],
  ['#334632', '#687841', '#abb356'],
  ['#643456', '#a85674', '#f88e86'],
  ['#5d3631', '#996046', '#e4a063'],
]
const skins = [
  ['#ac5541', '#ef9a68', '#ffce8a'],
  ['#7e3c33', '#bf6945', '#f7a55f'],
  ['#592c2e', '#8d4934', '#d28657'],
  ['#bf7056', '#fab184', '#ffda9e'],
]
const ink = '#1c1223'
const detail = '#351b2c'
function rect(p, x, y, w, h, col) {
  p.fillStyle = col
  p.fillRect(Math.round(x), Math.round(y), w, h)
}
function shape(p, colour, ...points) {
  p.fillStyle = colour
  p.beginPath()
  p.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) p.lineTo(points[i], points[i + 1])
  p.closePath()
  p.fill()
}
function oval(p, x, y, rx, ry, col) {
  for (let j = -ry; j <= ry; j++) {
    const n = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.3)) ** 2))
    rect(p, x - n, y + j, n * 2 + 1, 1, col)
  }
}
function chair(p, x, facing) {
  p.save()
  p.translate(x, 0)
  p.scale(facing, 1)
  rect(p, -26, -45, 8, 45, ink)
  rect(p, -24, -42, 4, 42, '#71322b')
  rect(p, -23, -41, 1, 36, '#bb5a32')
  rect(p, -28, -46, 12, 5, ink)
  rect(p, -27, -45, 10, 2, '#b2603a')
  rect(p, -24, -48, 5, 2, ink)
  rect(p, -23, -49, 3, 2, '#cf854b')
  rect(p, -22, -41, 4, 34, '#3a1b23')
  rect(p, -22, -38, 17, 6, ink)
  rect(p, -22, -37, 15, 2, '#7b3b2a')
  rect(p, -22, -20, 16, 5, ink)
  rect(p, -22, -19, 16, 2, '#7b3b2a')
  rect(p, -15, -33, 3, 15, ink)
  rect(p, -14, -33, 1, 15, '#693028')
  rect(p, -19, -7, 40, 7, ink)
  p.restore()
}
function table(p, x, width) {
  const a = x - width / 2
  rect(p, x - 5, -20, 10, 23, ink)
  rect(p, x + 1, -19, 3, 18, '#73322a')
  rect(p, x - 8, -22, 16, 6, ink)
  rect(p, x - 6, -20, 12, 2, '#693130')
  rect(p, a, -28, width, 10, ink)
  rect(p, a + 1, -27, width - 2, 3, '#ca6b39')
  rect(p, a + 1, -24, width - 2, 4, '#743028')
  rect(p, a + 4, -27, width - 8, 1, '#ffb450')
  for (let i = 0; i < 6; i++) {
    rect(p, a + 3 + i * 9, -23, 4, 1, '#99432a')
    rect(p, a + 2 + i * 10, -21, 6, 1, '#54242a')
  }
  rect(p, a + 2, -31, width - 4, 4, detail)
  rect(p, a + 6, -32, width - 12, 5, '#a55231')
  rect(p, a + 9, -31, width - 18, 2, '#e88443')
  rect(p, x - 12, -30, 23, 2, '#ffb863')
  rect(p, a + 8, -27, width - 16, 1, '#ffbf62')
}
function cup(p, x) {
  rect(p, x - 4, -36, 8, 4, ink)
  rect(p, x + 5, -40, 4, 6, detail)
  rect(p, x + 5, -39, 3, 4, '#df9a65')
  rect(p, x + 5, -38, 2, 2, detail)
  rect(p, x - 6, -41, 12, 7, ink)
  rect(p, x - 5, -41, 10, 7, '#b5664c')
  rect(p, x - 3, -40, 7, 7, '#e69e64')
  rect(p, x, -40, 4, 6, '#ffdc9f')
  rect(p, x - 5, -41, 10, 1, '#ffefb6')
  rect(p, x - 4, -40, 8, 1, '#6e372c')
  rect(p, x + 3, -39, 1, 3, '#fff3c3')
}
function book(p, t) {
  p.save()
  p.translate(3, 0)
  p.scale(1.08, 1.08)
  const turn = ease(((t % 17) - 14) * 0.83)
  shape(p, ink, 11, -39, 16, -44, 28, -38, 39, -50, 42, -46, 32, -29, 23, -29)
  shape(p, '#923e35', 13, -39, 25, -34, 40, -47, 31, -30, 23, -30)
  shape(p, '#e0a470', 15, -42, 26, -37, 38, -48, 32, -37, 25, -34)
  shape(p, '#ffe2a0', 26, -36, 38, -48, 35, -42, 27, -35)
  if (turn > 0 && turn < 1)
    shape(p, '#ffeeb5', 24, -35, 37 - turn * 22, -44 - 9 * Math.sin(turn * Math.PI), 29, -36)
  p.restore()
}
// Source anchors for the twelve cells: shoulder centre, eye, mouth,
// collar height above the belt, fabric, and skin palette.
const portraits = [
  [174, 239, 100, 251, 128, 177, 0, 0],
  [534, 585, 109, 597, 138, 159, 1, 0],
  [884, 948, 96, 960, 125, 174, 3, 2],
  [1252, 1305, 109, 1317, 139, 147, 0, 0],
  [166, 234, 455, 244, 482, 184, 7, 0],
  [538, 593, 467, 603, 496, 158, 2, 1],
  [891, 949, 457, 961, 484, 180, 4, 0],
  [1255, 1306, 468, 1320, 496, 164, 1, 0],
  [170, 235, 819, 243, 848, 179, 0, 0],
  [533, 589, 830, 598, 856, 166, 7, 0],
  [887, 948, 812, 956, 841, 183, 4, 0],
  [1253, 1309, 829, 1321, 857, 166, 3, 0],
]
const customers = new Image()
customers.src = './assets/customers.webp'
export const customersReady = customers.decode()
const recent = []
const indoors = new Set()
function customer(street = false, previous) {
  // Avoid doubles on the same street even when the cast cycles around.
  const id = pick(
    portraits.map((_, i) => i).filter((i) => !recent.includes(i) && !indoors.has(i) && i !== previous),
  )
  recent.push(id)
  if (recent.length > 7) recent.shift()
  if (!street) indoors.add(id)
  const [cx, ex, ey, mx, my, collar, coat, skin] = portraits[id]
  const bottom = [345, 705, 1070][Math.floor(id / 4)]
  const v = { width: range(0.94, 1.08), height: range(0.94, 1.04), offset: range(0, 80) }
  const hue = pick(street ? [-42, -30, 0, 25, 50, 85] : [0, 0, -18, 15, 28, -34, 45])
  return {
    ...v,
    id,
    hue,
    skin: skins[skin],
    coat: fabrics[coat],
    cx,
    bottom,
    neck: Math.round(-collar / 4),
    eye: [Math.round((ex - cx) / 4), Math.round((ey - bottom) / 4)],
    mouth: [Math.round((mx - cx) / 4), Math.round((my - bottom) / 4)],
  }
}
export function visitor() {
  const v = customer(true)
  prepare(v)
  return { ...v, accent: pick(fabrics), scarf: Math.random() < 0.66, long: Math.random() < 0.43 }
}
// Cache each guest at the actual pixel scale. The colour shift only affects
// clothing. Hair, skin, facial details and warm highlights retain their colour.
function prepare(v) {
  const canvas = document.createElement('canvas')
  canvas.width = 90
  canvas.height = 86
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(customers, v.cx - 180, v.bottom - 344, 360, 344, 0, 0, 90, 86)
  const y = 86 + v.neck - 5
  const original = ctx.getImageData(0, 0, 90, 86)
  if (v.hue) {
    ctx.save()
    ctx.filter = 'hue-rotate(' + v.hue + 'deg) saturate(.86)'
    ctx.drawImage(canvas, 0, y, 90, 86 - y, 0, y, 90, 86 - y)
    ctx.restore()
  }
  const image = ctx.getImageData(0, 0, 90, 86)
  const p = image.data
  for (let i = 0; i < p.length; i += 4) {
    const X = (i / 4) % 90,
      Y = Math.floor(i / 360)
    if (original.data[i + 3] < 140 || X < 10 || X > 79 || Y === 0) {
      p[i + 3] = 0
      continue
    }
    if (v.hue) {
      let amount = Math.min(1, Math.max(0, (Y - y) / 8))
      if (Y < y + 10 && X > 45) amount *= Math.max(0, 1 - (X - 45) / 4)
      if (v.id === 3 || v.id === 9) amount *= Math.min(1, Math.max(0, (X - 31) / 7))
      for (let n = 0; n < 3; n++)
        p[i + n] = Math.round(p[i + n] * amount + original.data[i + n] * (1 - amount))
    }
    p[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  v.image = canvas
  v.sleeve = v.coat.map((tone, i) => {
    ctx.filter = 'hue-rotate(' + v.hue + 'deg) saturate(.86)'
    ctx.fillStyle = tone
    ctx.fillRect(i, 0, 1, 1)
    const rgb = ctx.getImageData(i, 0, 1, 1).data
    ctx.clearRect(i, 0, 1, 1)
    return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'
  })
}
function portrait(p, v, nod, eyesClosed, speaking) {
  if (!v.image) prepare(v)
  const seam = 86 + v.neck + 4
  p.drawImage(v.image, 0, seam - 4, 90, 90 - seam, -45, v.neck, 90, 90 - seam)
  p.save()
  p.translate(4, v.neck)
  p.rotate(nod)
  p.translate(-4, -v.neck)
  p.drawImage(v.image, 0, 0, 90, seam, -45, -86, 90, seam)
  const [x, y] = v.eye
  if (eyesClosed) {
    rect(p, x - 2, y - 1, 4, 3, v.skin[1])
    rect(p, x - 2, y + 1, 4, 1, detail)
  }
  if (speaking) {
    const [u, w] = v.mouth
    rect(p, u - 2, w - 1, 4, 2, '#712f32')
    rect(p, u, w - 1, 2, 1, '#ffc88d')
  }
  p.restore()
}
// Elbow, cuff, hand, nod. Holds between key poses keep gestures small.
const talkFrames = [
  [5, -19, 25, -27, 31, -31, 0],
  [6, -19, 24, -28, 30, -32, -0.012],
  [7, -20, 23, -31, 29, -35, -0.04],
  [8, -21, 22, -33, 27, -38, -0.055],
  [8, -21, 22, -33, 27, -38, -0.04],
  [7, -20, 24, -31, 30, -34, -0.01],
  [6, -19, 24, -29, 31, -32, 0.018],
  [5, -19, 25, -27, 31, -31, 0.01],
]
const readFrames = [
  [5, -17, 18, -28, 22, -32, 0.085],
  [5, -17, 18, -29, 22, -33, 0.065],
  [6, -17, 19, -30, 24, -34, 0.055],
  [6, -16, 19, -29, 23, -33, 0.074],
]
const strides = [
  [-3, -10, -11, 5, -12, 11, 0],
  [-2, -10, -8, 5, -8, 11, 1],
  [0, -10, 0, 6, 1, 12, 2],
  [2, -11, 8, 4, 10, 10, 1],
  [4, -12, 14, 1, 17, 7, 0],
  [3, -11, 10, 4, 13, 10, 1],
  [1, -10, 1, 6, 3, 12, 2],
  [-1, -10, -6, 6, -6, 12, 1],
]
// Reuse the small number of repeated gesture and stride frames. Sitting down
// and standing up have interpolated poses that are only painted once.
function arm(p, v, pose, cache) {
  if (!cache) return drawArm(p, v, pose)
  v.arms ??= new Map()
  const key = pose.slice(0, 6).join(',')
  if (!v.arms.has(key)) {
    const tile = document.createElement('canvas')
    tile.width = 80
    tile.height = 100
    const pen = tile.getContext('2d')
    pen.translate(30, 75)
    drawArm(pen, v, pose)
    v.arms.set(key, tile)
  }
  p.drawImage(v.arms.get(key), -30, -75)
}
function drawArm(p, v, pose) {
  const [x, y, a, b, u, w] = pose
  const [shade, body, glint] = v.sleeve
  // Tapered sleeve, lit upper folds, knitted cuff and fingers.
  function segment(x1, y1, x2, y2, r1, r2, depth, colour) {
    const length = Math.hypot(x2 - x1, y2 - y1)
    for (let i = 0; i <= length; i += 0.75) {
      const k = i / length
      const cx = Math.round(x1 + k * (x2 - x1)),
        cy = Math.round(y1 + k * (y2 - y1))
      const r = Math.round(r1 + (r2 - r1) * k)
      oval(p, cx, cy - Math.min(depth, 2), r - depth, r - depth, colour)
    }
  }
  for (const [depth, colour] of [
    [0, ink],
    [1, shade],
    [3, body],
  ]) {
    segment(-1, -30, x, y, 8, 7, depth, colour)
    segment(x, y, a, b, 7, 5, depth, colour)
  }
  shape(p, body, x - 6, y - 5, x + 4, y - 6, x + 1, y + 1, x - 6, y + 3)
  rect(p, x - 4, y - 4, 6, 1, shade)
  rect(p, x - 3, y - 6, 3, 1, glint)
  rect(p, -3, -37, 5, 1, glint)
  rect(p, 2, -35, 3, 1, glint)
  rect(p, a - 5, b - 4, 4, 1, glint)
  rect(p, x - 2, y - 7, 3, 1, shade)
  rect(p, x - 4, y - 5, 4, 1, body)
  rect(p, x + 2, y - 5, 3, 1, shade)
  rect(p, x - 4, y + 4, 6, 1, shade)
  p.save()
  p.translate(a, b)
  p.rotate(Math.atan2(w - b, u - a))
  rect(p, -3, -6, 6, 12, ink)
  rect(p, -3, -5, 5, 10, shade)
  rect(p, -2, -5, 4, 6, body)
  rect(p, -3, -5, 5, 1, glint)
  rect(p, 3, -4, 7, 8, ink)
  rect(p, 3, -3, 7, 6, v.skin[0])
  rect(p, 4, -5, 4, 1, v.skin[0])
  rect(p, 10, -2, 2, 4, ink)
  rect(p, 3, -3, 7, 4, v.skin[1])
  rect(p, 4, -4, 4, 1, v.skin[2])
  rect(p, 9, -2, 2, 3, v.skin[0])
  rect(p, 8, 0, 2, 1, v.skin[0])
  rect(p, 6, -3, 3, 1, v.skin[2])
  p.restore()
}
function guest(p, v, t, x, d, seated, pace, read, talk, sip) {
  const frame = Math.floor((8 * pace) / (Math.PI * 2)) % 8
  const stride = strides[frame]
  const reading = readFrames[Math.floor((t % 17) / 4.26)]
  const speaking = talkFrames[Math.min(7, Math.floor(((t - v.offset) % 4) * 2))]
  const resting = [4, -13, 24, -24, 31, -24, 0.018]
  const drink = [7, -20, 17, v.mouth[1] + 13, 20, v.mouth[1] + 9, -0.04]
  const pose = read ? reading : talk ? speaking : resting.map((n, i) => n + (drink[i] - n) * sip)
  const nod = pose[6] + 0.012 * Math.sin(t * 1.45)
  p.save()
  p.translate(Math.round(x), Math.round(4 + (1 - seated) * (-27 + stride[6])))
  p.scale(d * v.width, v.height)
  const step = [9, 6, 1, -6, -9, -6, 1, 6][frame]
  for (const sign of [-1, 1]) {
    const dx = step * sign
    shape(p, ink, -16, -6, 16, -6, dx + 9, 35, dx - 9, 35)
    shape(p, '#36243a', -12, -4, 7, -4, dx + 3, 32, dx - 7, 32)
    rect(p, -14, -3, 31, 4, detail)
  }
  portrait(p, v, seated * nod, t % 6.1 < 0.13, talk && Math.sin(t * 13) > 0.2)
  const tableOffset = Math.round(32 / v.height - 32)
  if (read) {
    p.save()
    p.translate(0, -tableOffset)
    book(p, t)
    p.restore()
  }
  const blended = pose.map((a, i) =>
    Math.round(stride[i] + (a - stride[i] - (i % 2 ? tableOffset + 6 : 0)) * seated),
  )
  arm(p, v, blended, seated === 1 || seated === 0)
  p.restore()
}

// Coordinates use a two-pixel grid. The seats sit just behind the window ledge.
export function createPatrons() {
  const layer = document.createElement('canvas')
  layer.width = 836
  layer.height = 181
  const p = layer.getContext('2d')
  p.imageSmoothingEnabled = false
  const seats = [
    { x: 184, d: 1, exit: -35, leave: 82 },
    { x: 296, d: -1, exit: -35, leave: 89 },
    { x: 650, d: -1, exit: 870, leave: 37 },
  ].map((s) => ({ ...s, guest: customer(), enter: -10 }))
  return (ctx, time) => {
    p.clearRect(0, 0, 836, 181)
    p.save()
    p.translate(0, 181)
    const poses = seats.map((s) => {
      const duration = Math.abs(s.x - s.exit) / 79
      const gone = s.leave + duration + 1
      if (time > gone) {
        s.enter = time + range(17, 43)
        s.leave = s.enter + range(96, 188)
        indoors.delete(s.guest.id)
        s.guest = customer(false, s.guest.id)
      }
      const leaving = time >= s.leave
      const progress = leaving ? time - s.leave : time - s.enter
      const walk = leaving ? Math.max(0, progress - 1) : Math.min(progress, duration)
      const seated = leaving ? 1 - ease(progress) : ease(progress - duration)
      const x = leaving
        ? s.x + ((s.exit - s.x) * walk) / duration
        : s.exit + ((s.x - s.exit) * walk) / duration
      const d = seated > 0.4 ? s.d : Math.sign((s.x - s.exit) * (leaving ? -1 : 1))
      const sipTime = (time + s.guest.offset) % 39
      const sip =
        s.x !== 650 && seated === 1 && progress > duration + 6 && time < s.leave - 5
          ? ease(sipTime / 1.4) * ease((4.6 - sipTime) / 1.65)
          : 0
      return { x, d, progress, seated, pace: walk * 6.5, sip }
    })
    for (const s of seats) chair(p, s.x, s.d)
    const draw = (i) => {
      const { x, d, seated, pace } = poses[i]
      const v = seats[i].guest
      const talking =
        i !== 2 &&
        poses[1 - i].seated === 1 &&
        seated === 1 &&
        Math.floor(time / 4) % 3 === i &&
        !poses[i].sip
      guest(p, v, time + v.offset, x, d, seated, pace, i === 2 && seated === 1, talking, poses[i].sip)
    }
    table(p, 240, 78)
    table(p, 602, 62)
    poses.forEach((v, i) => {
      if (v.seated === 1) draw(i)
    })
    for (const [i, x] of [223, 257, 590].entries()) {
      if (poses[i].seated <= 0.6) continue
      const { sip } = poses[i]
      const { guest: v, x: seat, d } = seats[i]
      oval(p, x, -31, 10, 2, detail)
      rect(p, x - 7, -32, 15, 1, '#ffd78d')
      const lip = seat + d * (v.mouth[0] * v.width + 6)
      p.save()
      p.translate(Math.round(x + (lip - x) * sip), Math.round((44 + v.mouth[1] * v.height) * sip))
      p.scale(-d, 1)
      cup(p, 0)
      p.restore()
    }
    poses.forEach((v, i) => {
      if (v.progress >= 0 && v.seated < 1) draw(i)
    })
    p.restore()
    ctx.save()
    // Keep moving customers behind the mug, books and sleeping cat.
    ctx.clip(
      new Path2D(
        'M0 362H1672V564H1574V608L1525 605L1482 630L1411 627L1420 689L1369 696V724H340V699L294 687H222L188 701V716H154L140 724H0Z',
      ),
    )
    ctx.drawImage(layer, 0, 362, 1672, 362)
    ctx.restore()
  }
}
