import { visitor, createPatrons } from './patrons.js?v=4'
import { drawOvercast, precipitation } from './weather.js?v=4'
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const clamp = (n) => Math.min(1, Math.max(0, n))
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x))
const rand = (min, max) => min + Math.random() * (max - min)
const w = 1672,
  h = 941
const $ = (id) => document.getElementById(id)
const c = $('life').getContext('2d')
c.imageSmoothingEnabled = false
const glass = new Path2D(
  'M250 61H1458V404L1439 429L1458 420V479L1430 515L1456 512V637L1412 627L1422 689L1369 696V724H339V699L296 688H250Z M255 204V192L310 138L327 132V119H335V91H348V60H358V91H371V119H378V132L394 139L445 192V206L386 217H311Z M1292 206V193L1337 143L1361 132V117H1365V91H1378V60H1386V92H1398V118H1404V131L1420 143L1478 193V204L1417 217H1348Z',
)
function windowClip(ctx) {
  ctx.beginPath()
  ctx.rect(250, 62, 1208, 662)
  ctx.clip()
  ctx.clip(glass, 'evenodd')
}
const night = $('tint').getContext('2d')
let ready = false,
  animationFrame
let artwork, background
export function startScene(images) {
  artwork = images
  background = images.twilight ? $('twilight') : $('day')
  if (!images.twilight) $('day').style.opacity = 1
  centre()
  night.save()
  try {
    lightWindows()
  } catch (error) {
    // Canvas privacy settings can prevent reading pixels. Keep the other layers running.
    console.warn('Using simple night lighting', error)
    night.clearRect(0, 0, w, h)
    night.fillStyle = '#090c3099'
    night.fillRect(0, 0, w, h)
    artwork.customers = false
    artwork.noMask = true
  } finally {
    night.restore()
  }
  ready = true
  paint(0)
  if (!still) animationFrame = requestAnimationFrame(frame)
}

// Build a night lighting mask once. Leave the gold windows and lamps lit.
function lightWindows() {
  windowClip(night)
  night.drawImage(background, 0, 0, w, h)
  const pixels = night.getImageData(0, 0, w, h)
  const p = pixels.data
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue
    const y = Math.floor(i / 4 / w)
    const glow =
      clamp((y - 240) / 95) *
      clamp((p[i] - 135) / 100) *
      clamp((p[i + 1] - 56) / 70) *
      clamp((p[i] - p[i + 2]) / 75)
    const sky = clamp((350 - y) / 204)
    p[i] = 9
    p[i + 1] = 12
    p[i + 2] = 48
    p[i + 3] = (1 - glow) * Math.round(130 + sky * 86)
  }
  night.putImageData(pixels, 0, 0)
}
let sky = 'Clear',
  dark = 0,
  daylight = 0,
  still = false,
  storm = 0,
  last = 0
const stars = Array.from({ length: 58 }, () => [rand(676, 1140), rand(65, 168), rand(0, 9)])
function box(x, y, a, b, col) {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), a, b)
}
function limb(x, y, X, Y, width, col) {
  const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
  for (let i = 0; i <= n; i++) box(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, width, width, col)
}
// Draw each pose on a small pixel grid before stamping it on the street.
const sprite = document.createElement('canvas')
sprite.width = 100
sprite.height = 130
const pen = sprite.getContext('2d')
function pixel(x, y, w, h, colour) {
  pen.fillStyle = colour
  pen.fillRect(Math.round(x), Math.round(y), w, h)
}
function stroke(x, y, X, Y, width, col) {
  const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
  for (let i = 0; i <= n; i++) pixel(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, width, width, col)
}
function walk(person, elapsed) {
  const {
    direction: d,
    speed,
    size,
    sleeve: [coat, light, rim],
    accent: [umbrella, shade, scarf],
    skin: [, skin],
    bag,
  } = person
  const paused = elapsed >= person.pauseAt && elapsed < person.pauseAt + person.wait
  if (person.wait) elapsed -= Math.min(person.wait, Math.max(0, elapsed - person.pauseAt))
  const x = d > 0 ? 190 + elapsed * speed : 1520 - elapsed * speed
  if (x > 1530 || x < 180) return false
  const phase = (Math.floor(elapsed * 12) * speed) / 12 / size / 4.2
  const stride = Math.floor((phase * 4) / Math.PI) % 8
  const swing = paused ? 0.15 : [0, 0.62, 1, 0.64, 0, -0.62, -1, -0.64][stride]
  const rise = paused ? 0 : [1, 0.5, 0, 0.5, 1, 0.5, 0, 0.5][stride]
  const ink = '#211a30',
    shoe = '#241824',
    leg = '#34304b'
  pen.setTransform(1, 0, 0, 1, 0, 0)
  pen.clearRect(0, 0, 100, 120)
  pen.translate(50, 120)
  const hip = -30 - Math.round(rise * 2)
  // Opposing planted and lifted feet. Knees bend on the return swing.
  for (const side of [-1, 1]) {
    const lift = paused ? 0 : Math.max(0, Math.cos(phase) * side)
    const foot = swing * side * 12 - 2,
      knee = foot * 0.52 + lift * 6
    const ankle = -7 - 6 * lift
    stroke(-4, hip, knee - 3, -19 - lift, 7, ink)
    stroke(knee - 3, -19 - lift, foot - 1, ankle, 6, ink)
    if (side === 1) {
      stroke(-2, hip, knee - 1, -18 - lift, 5, leg)
      stroke(knee - 2, -16 - lift, foot, ankle, 4, leg)
      stroke(knee + 2, -16 - lift, foot + 3, ankle + 2, 1, '#61526a')
    }
    pixel(foot - 1, ankle + 3, 7, 4, shoe)
    pixel(foot + 4, ankle + 4, 5, 3, shoe)
    pixel(foot + 5, ankle + 4, 3, 1, '#b47a58')
    pixel(foot, ankle + 2, 5, 1, '#8c5649')
  }
  pen.translate(0, hip)
  const rain = sky === 'Rain'
  if (rain) {
    pen.save()
    pen.translate(0, -8)
    pixel(12, -48, 2, 47, ink)
    pixel(12, -41, 1, 37, '#bc8c75')
    pixel(-25, -33, 68, 2, ink)
    for (let i = 0; i < 14; i++) {
      const inset = Math.round(25 * (1 - Math.sqrt(1 - (i / 14) ** 2)))
      pixel(-25 + inset, -34 - i, 68 - inset * 2, 1, ink)
      pixel(-23 + inset, -34 - i, 64 - inset * 2, 1, umbrella)
      pixel(-10 + inset * 0.5, -34 - i, 23 - inset * 0.6, 1, shade)
      pixel(34 - inset, -34 - i, 5, 1, shade)
    }
    pixel(8, -49, 3, 3, ink)
    pixel(-24, -34, 65, 1, scarf)
    pixel(-6, -46, 13, 1, scarf)
    pixel(-11, -45, 5, 1, scarf)
    pen.restore()
  }
  const hem = person.long ? 11 : 4
  stroke(2, -20, 4 + 9 * swing, -7, 6, ink)
  pixel(6 + 9 * swing, -5, 4, 4, skin)
  // Use the same portrait, coat palette and lighting as the indoor guests.
  pixel(-9, -11, 18, 12 + hem, ink)
  pixel(-8, -11, 16, 11 + hem, coat)
  pixel(2, -11, 6, 11 + hem, light)
  pixel(7, -9, 1, 9 + hem, rim)
  pixel(-8, hem - 1, 16, 1, light)
  pixel(1, -4, 5, 1, ink)
  pixel(2, -3, 3, 1, light)
  for (let i = -10; i < 1; i += 5) pixel(5, i, 1, 1, '#ffc573')
  pen.drawImage(person.image, -21, -43, 42, 36)
  if (person.scarf) {
    pixel(-7, -26, 16, 4, ink)
    pixel(-8, -26, 16, 3, shade)
    pixel(-6, -26, 12, 1, scarf)
    pixel(6, -24, 4, 8, shade)
    pixel(7, -24, 2, 7, scarf)
  }
  if (bag) {
    pixel(-14, -16, 8, 17, ink)
    pixel(-13, -18, 7, 17, '#844333')
    pixel(-12, -17, 5, 1, '#e69961')
    pixel(-14, -11, 7, 1, ink)
    pixel(-13, -9, 5, 7, '#aa5a39')
    pixel(-12, -11, 2, 3, '#e59953')
    stroke(-11, -17, -4, -22, 2, '#69352c')
  }
  const wrist = rain ? 10 : Math.round(-swing * 10),
    elbow = rain ? 0 : wrist * 0.53 - 2
  const height = rain ? -14 : -6
  stroke(-7, -20, elbow - 3, -12, 7, ink)
  stroke(elbow - 3, -12, wrist - 3, height, 7, ink)
  stroke(-6, -20, elbow - 2, -12, 6, coat)
  stroke(-5, -21, elbow + 1, -14, 3, light)
  stroke(elbow - 2, -12, wrist - 2, height, 5, coat)
  stroke(elbow + 1, -12, wrist + 1, height, 2, light)
  pixel(-4, -21, 4, 1, rim)
  pixel(elbow - 1, -11, 3, 1, rim)
  pixel(wrist - 2, height + 4, 6, 2, light)
  pixel(wrist, height + 6, 4, 3, skin)
  pixel(wrist + 1, height + 9, 2, 1, '#874235')
  c.save()
  c.translate(Math.round(x), Math.round(person.y))
  c.scale(d, 1)
  box(-12 * size, 0, 22 * size, 3, '#28172d80')
  box(-6 * size, 2, 12 * size, 2, '#29192d66')
  c.globalAlpha = 0.93
  const draw = () => c.drawImage(sprite, -25 * size, -60 * size, 50 * size, 65 * size)
  draw()
  if (daylight < 0.8 || rain) {
    c.globalAlpha = 0.16
    c.scale(1, -0.48)
    draw()
  }
  c.restore()
  return true
}
function spawn(t) {
  const look = visitor()
  return {
    ...look,
    start: t,
    direction: pick([1, -1]),
    size: rand(2.8, 3.25),
    speed: rand(72, 96),
    y: rand(664, 680),

    bag: Math.random() < 0.55,
  }
}
function steam(x, y, t, alpha, height) {
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < height; i += 3) {
      const wave = (i / height - t * 0.31 + j / 3 + 100000) % 1
      c.globalAlpha = alpha * Math.sin((i / height) * Math.PI) * Math.pow(Math.sin(wave * Math.PI), 4)
      box(
        x + Math.sin(i * 0.085 - t * 1.9 + j) * 6 + Math.cos(i * 0.032 + t + j) * 4 + j * 12,
        y - i,
        6,
        4,
        '#fff2d1',
      )
    }
  }
  c.globalAlpha = 1
}
function makeCoffee(u, task) {
  if (u < 0 || u > 8) return
  const reach = ease(u / 0.98) * ease((8 - u) / 1.1)
  const action = ease((u - 1) / 1.25) * ease((6.9 - u) / 1.25)
  const wipe = task === 2,
    pour = task === 0
  const x = 129 + reach * (wipe ? -21 + Math.cos(u * 3) * 16 : 14) + (pour || wipe ? 0 : action * 20)
  const y = 546 + reach * (wipe ? 51 : 8) - action * (wipe ? 0 : pour ? 52 : 22)
  // Restore the small area of machine behind the moving wrist.
  box(101, 536, 44, 24, '#281726')
  box(105, 541, 37, 19, '#38202c')
  box(111, 536, 19, 3, '#150e19')
  box(113, 542, 3, 17, '#543039')
  box(117, 543, 2, 17, '#754136')
  box(120, 539, 9, 20, '#472632')
  box(128, 536, 5, 20, '#211525')
  box(132, 537, 2, 12, '#8d5844')
  box(129, 553, 3, 3, '#ffb65e')
  box(136, 537, 7, 21, '#49283a')
  box(139, 544, 2, 15, '#59303a')
  box(101, 559, 34, 2, '#150e19')
  box(107, 561, 22, 1, '#f6af6e')
  if (!wipe) {
    box(82, 544, 20, 13, '#48252a')
    box(85, 556, 19, 4, '#593032')
    box(86, 559, 16, 2, '#2e1820')
  }
  if (!wipe) {
    const cupX = pour ? 161 : x + 10,
      cupY = pour ? 547 : y - 9
    c.globalAlpha = clamp(reach * 3)
    if (pour && u > 2.1 && u < 6) box(164, 518, 2, 32, '#b7632c')
    box(cupX - 10, cupY, 20, 12, '#ffe1b4')
    box(cupX - 7, cupY + 12, 15, 3, '#bd8270')
    box(cupX - 10, cupY, 4, 11, '#c98d77')
    box(cupX + 9, cupY + 2, 5, 7, '#ffe7bd')
    c.globalAlpha = 1
    if (u > 2.5) steam(cupX - 13, cupY, u, 0.34 * action, 54)
  } else {
    c.globalAlpha = reach
    box(x - 12, y + 1, 26, 5, '#efd1a9')
    box(x - 11, y + 4, 24, 2, '#ba7765')
    c.globalAlpha = 1
  }
  const elbow = 95 + reach * 4 + action * 7
  const ey = 545 + (wipe ? reach * 13 : -action * 13)
  const fx = elbow + (x - elbow) * 0.42,
    fy = ey + (y - ey) * 0.42
  limb(elbow - 7, ey - 5, x - 5, y - 6, 13, '#6b3533')
  limb(elbow - 6, ey - 7, x - 4, y - 6, 11, '#ed9260')
  limb(elbow - 5, ey - 6, x - 2, y - 6, 7, '#ffc687')
  box(x - 3, y - 6, 12, 11, '#ef9a67')
  box(x, y - 7, 9, 6, '#ffca88')
  limb(85, 520, elbow - 12, ey - 10, 23, '#86494a')
  limb(83, 521, elbow - 11, ey - 11, 21, '#dfa287')
  limb(83, 520, elbow - 10, ey - 10, 17, '#ebb89d')
  limb(87, 519, elbow + 1, ey - 8, 11, '#f9ceb0')
  limb(elbow - 10, ey - 11, fx - 9, fy - 10, 19, '#ffe1bb')
  limb(elbow - 7, ey - 10, fx - 6, fy - 11, 8, '#f8d5b6')
  limb(elbow - 8, ey - 3, fx - 7, fy + 1, 8, '#f1b89e')
  limb(fx - 6, fy + 6, fx + 5, fy - 6, 3, '#ce887a')
  limb(fx - 8, fy + 5, fx + 4, fy - 7, 3, '#ffe1bd')
  limb(elbow - 11, ey - 3, elbow + 3, ey - 10, 3, '#e6ac91')
  limb(elbow - 5, ey - 8, elbow + 3, ey - 12, 2, '#fff1cd')
  limb(elbow - 8, ey - 4, elbow + 1, ey - 7, 2, '#f4c5a4')
  box(x - 3, y - 6, 10, 8, '#f7a36d')
  box(x + 1, y - 5, 8, 5, '#ffba81')
  box(x + 2, y - 7, 7, 2, '#ffe0a4')
  box(x + 6, y + 1, 3, 2, '#bb6a52')
  limb(elbow - 10, ey + 2, fx - 10, fy + 4, 6, '#d18d7a')
  // A slight nod when checking the pour, with the neck as the pivot.
  const nod = reach * (wipe ? 0.074 : 0.047) + action * 0.033
  c.save()
  c.translate(68, 448)
  c.rotate(nod)
  c.translate(-68, -448)
  c.clip(new Path2D('M42 401L59 387H104L120 418V436L103 441L97 456L76 457L45 439Z'))
  c.drawImage(background, 0, 0, w, h)
  c.restore()
}
// Espresso station. Hide the original figure behind the empty counter and
// articulate the head, apron and sleeve independently while walking.
const counter = $('counter')
const outline = new Path2D('M0 386H122V439L107 463L106 520L147 534V564H99V606H0Z')
const apron = new Path2D(
  'M0 517L8 486L13 468L43 453L49 446L62 440L75 452L84 463L94 473L92 518L80 554L89 605H13L17 556L0 546Z',
)
const profile = new Path2D(
  'M50 410L62 398L74 391H94L108 399L117 424L111 435L103 439L97 449L89 456H77L70 451L57 444Z',
)
const sleeve = new Path2D(
  'M74 477L85 466L96 470L101 485L104 515L111 527L114 538L128 540L132 536L140 538L143 546L137 556L107 553L101 559L84 555L78 531L73 508Z',
)
function barista(t) {
  // A shift between visits to the machine, with a pause in the back room.
  const phase = t % 112
  const visit = phase < 18 ? 0 : phase < 34 ? 1 : phase < 61 ? 2 : phase < 80 ? 3 : 4
  if (visit % 2 === 0) {
    const job = visit / 2
    makeCoffee(phase - [4, 41, 89][job], job)
    return
  }
  if (!artwork.counter) return
  const start = visit === 1 ? 18 : 61,
    end = visit === 1 ? 34 : 80
  const exit = phase < start + 3
  const travel = exit ? phase - start : end - phase
  const step = ease(travel / 2.1)
  c.save()
  c.clip(outline)
  c.drawImage(counter, 0, 380)
  c.restore()
  if (step >= 1) return
  const pace = [0, 0.55, 1, 0.5, 0, -0.65, -1, -0.55]
  const bounce = pace[Math.floor(step * 16) % 8]
  c.save()
  c.beginPath()
  c.rect(0, 374, 211, 231)
  c.clip()
  c.translate(Math.round(-157 * step), Math.round(3 * Math.abs(bounce)))
  const draw = (path) => {
    c.save()
    c.clip(path)
    c.drawImage(background, 0, 0, w, h)
    c.restore()
  }
  // Turn towards the side room and swing the near arm from the shoulder.
  if (exit && step > 0.09) {
    c.translate(111, 0)
    c.scale(-1, 1)
  }
  draw(apron)
  c.save()
  c.translate(68, 448)
  c.rotate(-0.09 * Math.min(1, step * 6) + bounce * 0.035)
  c.translate(-68, -448)
  draw(profile)
  c.restore()
  c.translate(83, 482)
  c.rotate((0.44 + 0.23 * bounce) * Math.min(1, step * 6))
  c.translate(-83, -482)
  draw(sleeve)
  c.restore()
}

const back = new Path2D(
  'M1480 630L1495 620L1512 611L1523 606L1542 605L1567 610L1588 622L1604 636L1614 651L1618 670L1613 679L1597 688L1555 690L1511 680L1505 653L1505 627Z',
)
// Back, shoulder and flank offsets for a slow inhale and a longer exhale.
// Hold the sleeping cat's head and curled tail still against the books.
const breaths = [
  [0, 0, 0],
  [1, 0, 0],
  [2, 1, 0],
  [3, 2, 1],
  [4, 2, 1],
  [5, 3, 2],
  [5, 3, 2],
  [4, 3, 2],
  [4, 2, 1],
  [3, 2, 1],
  [2, 1, 1],
  [1, 1, 0],
  [1, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
]
const shoulder = new Path2D('M1480 630L1515 609L1527 607L1527 674L1508 680L1503 640L1503 626Z')
const flank = new Path2D('M1541 632L1580 620L1605 637L1615 657L1618 675L1603 683L1578 687L1553 679Z')
function breathing(t) {
  const [rise, chest, side] = breaths[Math.floor(t * 3.4) % breaths.length]
  if (!rise) return
  function pose(area, x, y) {
    c.save()
    c.translate(x, -y)
    c.clip(area)
    c.drawImage(background, 0, 0, w, h)
    if (artwork.day && daylight > 0.01) {
      c.globalAlpha = daylight
      c.drawImage($('day'), 0, 0, w, h)
    }
    c.restore()
  }
  pose(back, 0, rise)
  pose(shoulder, 0, chest)
  pose(flank, side, side)
}

const patrons = createPatrons()
let visitors = [],
  next = 0
function street(t) {
  if (t >= next && visitors.length < 3) {
    const first = next === 0
    const stop = first || Math.random() < 0.44
    const person = spawn(t)
    if (stop) {
      const shop = pick([470, 690, 845, 1110, 1370].filter((x) => !visitors.some((v) => v.shop === x)))
      person.shop = shop
      person.pauseAt = (person.direction > 0 ? shop - 190 : 1520 - shop) / person.speed
      person.wait = rand(12, 34)
      person.y = 650
      person.size *= 0.91
      if (first) person.start -= person.pauseAt + 1
    }
    visitors.push(person)
    visitors.sort((a, b) => a.y - b.y)
    next = t + (first ? 2 : rand(13, 25))
  }
  visitors = visitors.filter((v) => walk(v, t - v.start))
}
function paint(t) {
  c.clearRect(0, 0, w, h)
  c.save()
  windowClip(c)
  if (artwork.day && artwork.twilight && !artwork.noMask) drawOvercast(c, t, storm, dark, sky === 'Rain')
  if (dark > 0.05 && sky === 'Clear') {
    for (const [x, y, p] of stars) {
      c.globalAlpha = dark * (0.48 + 0.31 * Math.sin(p + t * 0.75))
      box(x, y, 2, 2, '#fff7d7')
    }
  }
  c.globalAlpha = 1
  if (artwork.customers) street(t)
  precipitation(c, t, sky)
  c.restore()
  steam(247, 706, t, 0.46, 108)
  barista(t)
  breathing(t)
  if (artwork.customers) patrons(c, t)
}
function frame(ms) {
  if (still) return
  animationFrame = requestAnimationFrame(frame)
  if (!ready || ms - last < 62) return
  const dt = Math.min(140, ms - last)
  last = ms
  const target = sky === 'Clear' ? 0 : 1
  storm += Math.sign(target - storm) * Math.min(dt / 1400, Math.abs(target - storm))
  paint(ms / 1000)
}

export function updateScene(hour, weather, reduce) {
  sky = weather
  daylight = ease((hour - 5.75) / 2.45) * ease((18.45 - hour) / 2.35)
  dark = Math.max(ease((5.85 - hour) / 1.8), ease((hour - 18.5) / 2.2))
  $('day').style.opacity = artwork && !artwork.twilight ? 1 : daylight
  $('tint').style.opacity = dark
  if (reduce || still) {
    still = reduce
    cancelAnimationFrame(animationFrame)
    if (ready && !still) animationFrame = requestAnimationFrame(frame)
    else {
      storm = sky === 'Clear' ? 0 : 1
      if (ready) paint(last / 1000)
    }
  }
}
const pan = document.querySelector('.pan')
function centre() {
  pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2
}
window.addEventListener('resize', centre)
