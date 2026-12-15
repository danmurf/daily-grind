import { stations } from './stations.js?v=4'

const choose = (a) => a[Math.floor(Math.random() * a.length)]
const vary = (span = 0.09) => 1 + (Math.random() * 2 - 1) * span
const nearest = (options, target) =>
  options.reduce((best, n) => (Math.abs(target - n) < Math.abs(target - best) ? n : best))
const fold = (note, low) => low + ((((note - low) % 12) + 12) % 12)

// Chord symbols are relative to a major tonic. Bass supplies the root under
// ninths, thirteenths, borrowed minor chords and secondary dominants.
const chords = {
  I: [0, 4, 7, 11, 14],
  I6: [0, 4, 7, 9, 14],
  ii: [2, 3, 7, 10, 14],
  iii: [4, 0, 3, 7, 10],
  IV: [5, 4, 7, 11, 14],
  iv: [5, 0, 3, 7, 9],
  V: [7, 4, 9, 10, 14],
  sus: [7, 0, 5, 7, 10],
  vi: [9, 3, 7, 10, 14],
  III7: [4, 4, 7, 10, 13],
  VI7: [9, 4, 9, 10, 14],
  II7: [2, 4, 9, 10, 14],
  flatVII: [10, 4, 7, 11, 14],
  flatVI: [8, 0, 4, 7, 11],
  // More open intervals for layered synths
  a: [9, 0, 3, 7, 14],
  f: [5, 0, 4, 7, 14],
  c: [0, 0, 4, 7, 14],
  g: [7, 0, 4, 7, 14],
  d: [2, 0, 3, 7, 14],
  e: [4, 0, 3, 7, 10],
  fog: [9, 0, 7, 10, 14],
  shade: [10, 0, 4, 7, 14],
}
// Each pair describes an eight-bar section. Letters recall a theme and
// its harmony, numbers guide dynamics, orchestration and how much space to leave.
const forms = [
  'A1 A2 B2 A3 C1 C0 B1 B2 C3 B2 A2 A0',
  'A1 B1 A2 A2 B3 B2 C0 C1 A2 B3 C2 C1 A1 A0',
  'A1 A2 B1 B2 A3 B3 C1 C0 B2 C2 C3 B2 A2 A1 B1 A0',
  'A1 A1 A2 B3 B2 C2 C1 A0 B1 C3 B2 A2 B1 A0',
]
function draw(pool, avoid) {
  const options = avoid === undefined || pool.length === 1 ? pool : pool.filter((item) => item !== avoid)
  const item = choose(options)
  pool.splice(pool.indexOf(item), 1)
  return item
}

// Four-bar rhythms in sixteenths. Split the rhythm from the melodic contour
// so the same tune can return with different phrasing, or with a new ending.
const rhythms = [
  [0, 6, 10, 15, 22, 28, 36, 42, 48],
  [3, 7, 10, 18, 22, 31, 34, 40, 47],
  [6, 12, 16, 19, 26, 32, 38, 44, 50],
  [0, 7, 14, 20, 24, 34, 37, 42, 52],
  [2, 6, 8, 14, 21, 28, 35, 38, 46, 51],
  [0, 5, 11, 14, 18, 26, 30, 38, 44],
  [4, 10, 16, 26, 30, 32, 43, 48, 54],
  [0, 12, 19, 24, 32, 44, 51],
  [2, 8, 12, 14, 22, 34, 40, 44, 46, 54],
  [0, 8, 14, 16, 26, 28, 40, 46, 48],
  [6, 10, 19, 22, 24, 38, 42, 51, 54, 56],
  [0, 3, 6, 12, 18, 32, 35, 38, 44, 52],
]
const contours = [
  [0, 3, 7, 5, 3, 0, -2, 0, -4, -2],
  [4, 0, -3, 0, 2, 7, 5, 2, 0, -3],
  [0, 2, 5, 7, 4, 0, 4, 2, 0, 2],
  [7, 4, 0, -2, 0, 3, 5, 2, 0, -2],
  [0, 4, 7, 9, 7, 4, 0, 2, 4, -2],
  [0, -3, 0, 4, 2, -3, 0, -3, -5, -3],
  [-4, -2, 0, 5, 7, 5, 4, 5, 0, -2],
  [5, 7, 5, 2, -2, 0, -2, 2, -3, 0],
]
const arpOrders = [
  [0, 2, 1, 3, 1, 2, 0, 1],
  [0, 1, 3, 2, 0, 3, 1, 2],
  [2, 1, 0, 2, 3, 1, 2, 0],
]

function harmony(key, symbol, previous) {
  const [interval, ...tones] = chords[symbol]
  const root = key + interval
  const bass = fold(root, 31)
  const notes = tones.map((t) => fold(root + t, 52)).sort((a, b) => a - b)
  // Audition inversions for small movements of each voice. Prefer space below
  // the third and keep crunchy intervals out of the lower midrange.
  let best = Infinity,
    voicing
  for (let i = 0; i < 4; i++) {
    const cost =
      notes.reduce((n, p, j) => n + Math.abs(p - previous[j]) + 0.55 * Math.abs(p - (55 + 4 * j)), 0) +
      (notes[1] - notes[0] < 3 ? 5 : 0) +
      (notes[0] < 53 ? 4 : 0)
    if (cost < best) {
      best = cost
      voicing = notes.slice()
    }
    notes.push(notes.shift() + 12)
  }
  const melody = []
  for (const n of [0, ...tones]) {
    const pitch = fold(root + n, 61)
    melody.push(pitch)
    if (pitch < 70) melody.push(pitch + 12)
  }
  return { bass, voicing, melody, third: tones.find((n) => n === 3 || n === 4) ?? 5 }
}

export class Score {
  constructor(index, notify) {
    this.notify = notify
    this.brightness = 1
    this.history = stations.map(() => ({}))
    this.start(index)
  }
  setMix(indices) {
    this.mix = indices
    this.remaining = indices.filter((i) => i !== this.index)
  }
  nextStation() {
    if (!this.mix?.length) return this.index
    if (!this.remaining.length) this.remaining = this.mix.slice()
    return draw(this.remaining, this.index)
  }
  start(index) {
    this.index = index
    const style = stations[index]
    this.style = style
    const history = this.history[index]
    this.bar = -1
    this.division = style.subdivision ?? 4
    this.steps = this.division * 4
    this.step = this.steps - 1
    // Related keys at the joins let the last chord ring into the next piece.
    this.key =
      this.key === undefined ? choose([48, 50, 51, 53, 55, 56, 58]) : fold(this.key + choose([5, 7]), 48)
    this.beat = 60 / (style.bpm + choose([-5, -3, -1, 0, 2, 4, 6]))
    this.form = choose(forms.filter((form) => form !== this.form))
    this.sections = this.form.split(' ')
    this.bars = this.sections.length * 8
    this.previous = [55, 59, 63, 67]
    // Keep a little history per genre even when My Mix visits other stations.
    if (!history.duets?.length) history.duets = style.duets.slice()
    this.duet = draw(history.duets, history.lastDuet)
    history.lastDuet = this.duet
    const [lead, solo] = this.duet
    this.lead = lead
    this.solo = solo
    this.layer = choose(['air', 'strings'])
    this.arp = choose(['arp', 'arp', 'marimba', 'kalimba'])
    this.swing = style.swing * vary(0.24)
    this.fill = choose(style.kicks)
    const charts = style.charts.slice(),
      times = rhythms.slice(),
      shapes = contours.slice()
    const hooks = style.hooks.slice()
    const patterns = arpOrders.slice(),
      lines = style.lines.slice(),
      kicks = style.kicks.slice()
    this.themes = {}
    for (const name of 'ABC') {
      const chart = draw(charts, name === 'A' ? history.opening : undefined)
      if (name === 'A') history.opening = chart
      this.themes[name] = {
        chart: chart.split(' '),
        centre: choose([66, 68, 69, 71, 72]),
        pattern: draw(patterns),
        line: lines.length ? draw(lines) : choose(style.lines),
        kick: kicks.length ? draw(kicks) : choose(style.kicks),
        call: draw(hooks),
        answer: draw(times),
        shape: draw(shapes),
        reply: draw(shapes),
        visits: 0,
      }
    }
    this.notify?.(index)
  }
  arrange() {
    const [name, energy] = this.sections[this.section]
    const theme = this.themes[name]
    this.theme = theme
    const visit = theme.visits++
    this.intensity = Number(energy)
    this.pattern = theme.pattern
    this.line = theme.line
    this.kick = theme.kick
    // Develop one feature at a time, then recall the theme near the close.
    const variation = visit % 4
    const call = variation === 2 ? choose(rhythms) : theme.call
    const answer = variation === 1 ? theme.call : theme.answer
    const reply = variation === 2 ? theme.shape.map((p) => -p) : theme.reply
    const phrase = (times, pitches, shift, voice) => ({
      times: times.map((t) => Math.round((t * this.division) / 4)),
      pitches,
      shift,
      voice,
    })
    this.phrases = [
      phrase(call, theme.shape, variation === 3 ? 3 : 0, variation === 2 ? this.solo : this.lead),
      phrase(answer, reply, choose([-4, -2, 2]), variation === 2 ? this.lead : this.solo),
    ]
    this.rest = this.intensity === 1 && this.section ? choose([0, 1]) : -1
    this.accent = choose([3, 7, 11, 15])
    this.upbeat = choose([6, 10, 14])
    this.airGap = choose([3, 5, 7])
    if (this.index === 6)
      this.strokes = choose([
        [
          [0, 6, 10],
          [2, 6, 12],
        ],
        [
          [0, 6, 12],
          [2, 8, 14],
        ],
        [
          [0, 6, 10, 14],
          [4, 10],
        ],
      ])
    this.brightness = choose([0.76, 0.84, 0.93]) + this.intensity * 0.075
  }
  beginBar() {
    if (++this.bar === this.bars) {
      this.start(this.nextStation())
      this.bar = this.step = 0
    }
    const b = this.bar
    this.section = b >> 3
    if (b % 8 === 0) this.arrange()
    const chart = this.theme.chart
    const last = b === this.bars - 1
    const symbol = last ? this.themes.A.chart[0] : chart[b % 8]
    this.change = b % 8 === 0 || symbol !== chart[(b % 8) - 1]
    this.h = harmony(this.key, symbol, this.previous)
    this.previous = this.h.voicing
    this.hold = symbol === chart[(b % 8) + 1] && b < this.bars - 2 ? 8 : 4
    const nextTheme = this.sections[this.section + 1]?.[0] ?? 'A'
    const next = chart[(b % 8) + 1] ?? this.themes[nextTheme].chart[0]
    this.nextBass = fold(this.key + chords[next][0], 31)
  }
  tick(synth) {
    if (++this.step === this.steps) {
      this.step = 0
      this.beginBar()
    }
    const { step: s, bar: b, index: i, beat } = this
    if (b === this.bars - 1) {
      if (!s) {
        for (const [j, pitch] of this.h.voicing.entries())
          synth.note(
            this.style.keys,
            pitch,
            this.style.mix.keys * 0.73,
            beat * 3.5,
            j * 0.031,
            j * 0.24 - 0.36,
          )
        synth.note(this.solo, this.h.voicing[2] + 12, 0.062, beat * 2, 0.03, 0.22)
      }
      return beat / this.division
    }
    this.comping(synth)
    if (b < this.bars - 2) {
      this.bass(synth)
      this.drums(synth)
      this.melody(synth)
    }
    const swing = i === 3 ? (s % 4 < 2 ? 1 : -1) : s % 2 === 0 ? 1 : -1
    return (beat / this.division) * (1 + swing * this.swing)
  }
  comping(synth) {
    const {
      index: i,
      step: s,
      bar: b,
      intensity: e,
      h: { voicing: chord },
      style,
      beat,
    } = this
    const play = (type, notes, vol, length, roll = 0.01, pan = 0) => {
      notes.forEach((n, j) =>
        synth.note(
          type,
          n,
          vol * vary(),
          length * beat * vary(0.04),
          j * roll + 0.006 * Math.random(),
          pan + (j - (notes.length - 1) * 0.5) * 0.16,
        ),
      )
    }
    if (i === 6) {
      // Two-bar bossa syncopation, with a thumb note below the upstrokes.
      if (s === 0 || s === 8) play('clean', [this.h.bass + 12 + (s ? 7 : 0)], 0.059, 1.25)
      const strokes = this.strokes[b % 2]
      if (strokes.includes(s) && (e || s < 8))
        play('clean', chord.slice(1), style.mix.keys, s === 6 ? 0.42 : 0.89, 0.008, -0.18)
      if (!s && e >= 2 && this.change) play('piano', chord, 0.044, 2.1, 0.017, 0.26)
      return
    }
    if (i === 8) {
      // Four groups of three. The thumb alternates root and fifth while the
      // fingers reverse direction on the second half of the bar.
      const thumb = s % 6 === 0
      const string = this.pattern[((s < 6 ? s : 11 - s) + (b % 2) * 3) % 8]
      const pitch = thumb ? this.h.bass + 12 + (s ? 7 : 0) : chord[string]
      if (thumb || (e && s % 6 !== 5) || e === 3 || (!e && s % 3 === 2))
        play('steel', [pitch], style.mix.keys * (thumb ? 1.14 : s % 3 ? 0.72 : 0.91), 1.46, 0, -0.22)
      if (s === 3 && e >= 2 && b % 2 === 0) play('steel', chord.slice(1), 0.044, 1.9, 0.028, 0.44)
      if (!s && e >= 2 && this.change) play(this.layer, chord.slice(0, 2), 0.032, this.hold)
      return
    }
    if (i === 7) {
      if (!s && e >= 2 && this.change) play('organ', chord.slice(1), 0.038, 1.78, 0.014, 0.23)
      if (!s || (e && s === (b % 2 ? 10 : 7)))
        play('tine', s ? chord.slice(1) : chord, style.mix.keys * (s ? 0.78 : 1), s ? 0.79 : 1.35, 0.018)
      if (e >= 2 && (s === 3 || (b % 2 && s === 14))) play('clean', chord.slice(1), 0.063, 0.28, 0.008, -0.35)
      return
    }
    if (i === 9 && e && [2, 10].includes(s) && b % 4 < 2)
      play('piano', chord.slice(1), 0.059, 0.8, 0.009, -0.22)
    if (!s && this.change) {
      play(
        style.keys,
        chord,
        style.mix.keys,
        this.hold * (i === 3 ? 0.62 : i === 0 ? 0.76 : 0.94),
        i === 5 ? 0.11 : 0.011,
      )
      if (i === 0) play('piano', chord.slice(1), 0.041, 2.6, 0.019, -0.15)
      if (i === 5 || i === 4 || e >= 2) {
        play(
          i === 5 && this.layer === 'air' ? 'pad' : this.layer,
          [chord[0], chord[2] + 12],
          i === 5 ? 0.046 : 0.037,
          this.hold * 0.88,
          0.18,
          -0.23,
        )
      }
    }
    if (i === 0 && ((s === this.upbeat && b % 2 === 1) || (e > 1 && s === 7 && b % 4 === 2)))
      play('tine', chord.slice(1), 0.059, 1.08, 0.016, -0.12)
    if (
      i === 3 &&
      ((s === 6 && b % 2 === 0) || (s === 10 && b % 2 === 1) || (s === 14 && b % 4 === 2 && e >= 2))
    ) {
      play(b % 4 === 1 ? 'tine' : 'piano', chord.slice(1), 0.074, 0.68, 0.009, -0.24)
    }
    if (i === 1 && e >= 2 && [2, 8, 14].includes(s) && b % 4 !== 3) {
      play('chorus', chord.slice(0, 3), 0.032, 0.54, 0.013, -0.23)
    }
    if (i === 2 && e && ([3, 10].includes(s) || (s === 14 && b % 2 === 1))) {
      play('clean', chord.slice(1), 0.051, s === 10 ? 0.45 : 0.23, 0.013, -0.4)
    }
    if ((i === 1 || i === 2) && e && s % 2 === 0 && b % 8 !== this.airGap && (e >= 2 || b % 4 < 2)) {
      const k = this.pattern[s / 2]
      synth.note(
        this.arp,
        chord[k] + (k < 2 ? 12 : 0),
        (s % 4 ? 0.072 : 0.045) * vary(),
        beat * 0.37,
        0.003,
        s % 4 ? 0.4 : -0.34,
      )
    }
    if (i === 4 && [0, this.accent, 6, 10, 14].includes(s) && e && b % 8 !== this.airGap) {
      synth.note(
        this.arp,
        chord[this.pattern[s >> 1]] - (s === 0 ? 12 : 0),
        0.073 * vary(),
        beat * 0.36,
        0.01,
        -0.42,
      )
    }
    if ((i === 5 || i === 4) && b % 4 === 2 && s % 4 === 0) {
      synth.note(
        i === 5 ? 'steel' : 'pluck',
        chord[this.pattern[s >> 1]] + 12,
        0.045 * vary(),
        beat * 1.65,
        0.005,
        s % 8 ? 0.48 : -0.48,
      )
    }
  }
  bass(synth) {
    const { index: i, step: s, bar: b, style, intensity: e, h, beat } = this
    const walk = i === 3 && e >= 2
    if (!(walk ? s % 4 === 0 : e === 0 ? s === 0 : this.line.includes(s))) return
    const root = h.bass
    let note = root
    if (walk) {
      const approach = this.nextBass + (this.nextBass < root ? 1 : -1)
      note = [root, root + h.third, root + 7, Math.max(30, approach)][s / 4]
    } else if ((i === 6 && s === 8) || (i === 8 && s === 6)) note += 7
    else if (i === 7 && s && s === this.line[1]) note += b % 2 ? h.third : 7
    else if (s >= 12 && b % 4 === 3 && i !== 1)
      note = nearest(
        [this.nextBass - 1, this.nextBass + 1, root + 7].filter((n) => n >= 30),
        root + 3,
      )
    else if (i === 2 && s % 2 === 1) note += 12
    else if (s && (s + b) % 5 === 0) note += 7
    const length = e === 0 ? 3.6 : walk ? 0.92 : style.bassLength
    synth.note(style.bass, note, style.mix.bass * vary(), beat * length, s === 0 ? 0 : Math.random() * 0.007)
  }
  drums(synth) {
    const { index: i, step: s, bar: b, intensity: e } = this
    if (i === 8) {
      if (e >= 2 && s % 3 === 2) synth.drum('shaker', s === 5 ? 0.24 : 0.14)
      if (e === 3 && (s === 3 || s === 9)) synth.drum('brush', 0.19, 0.014)
      return
    }
    if (i === 5 || (!e && b % 8 < 6)) return
    // Pull the rhythm section back before a change, then let the next downbeat land.
    if (b % 8 === this.airGap && s >= 12 && e < 3) return
    const hits = b % 4 === 3 ? this.fill : this.kick
    const late = (i === 0 ? 0.016 : i === 3 ? 0.009 : 0.003) + Math.random() * 0.005
    if (hits.includes(s)) synth.drum('kick', this.style.mix.kick * (s === 0 ? 1 : vary(0.07)))
    if (i === 6) {
      if ((b % 2 ? [2, 8] : [0, 6, 12]).includes(s)) synth.drum('stick', 0.36 * vary(), late)
      if (s % 2 === 0) synth.drum('shaker', (s % 4 ? 0.32 : 0.2) * vary(0.18), late)
      if (e >= 2 && s % 4 === 2) synth.drum('hat', 0.124, late)
      return
    }
    if (i === 7 || i === 9) {
      const slow = i === 7
      if (s === 4 || s === 12) synth.drum(slow ? 'rim' : 'pop', slow ? 0.54 : 0.48, slow ? 0.029 : late)
      if (s === this.accent || (!slow && (s === 6 || s === 9))) synth.drum('snare', 0.129 * vary(), late)
      if (s % 2 === 0 || (e >= 2 && s === this.accent))
        synth.drum(s === 14 && b % 4 === 3 ? 'open' : 'hat', (s % 4 ? 0.25 : 0.14) * vary(0.24), late)
      return
    }
    if (i === 3) {
      if (s % 4 === 0 || s === this.upbeat || (e >= 2 && (s === 6 || s === 14)))
        synth.drum('ride', (s % 4 ? 0.138 : 0.234) * vary(0.17), late)
      if (s === 4 || s === 12) synth.drum('brush', 0.29 * vary(0.19), late)
      if (s === 10 && b % 2 === 0) synth.drum('brush', 0.125, late)
      if (s === 4 || s === 12) synth.drum('hat', 0.18, late)
      return
    }
    if (s === 4 || s === 12) synth.drum(['rim', 'clap', 'pop', '', 'metal'][i], 0.54 * vary(), late)
    if (e > 1 && ((s === 15 && b % 4 === 3) || (s === this.accent && b % 8 === 5)))
      synth.drum('snare', 0.16, late)
    if (!s && b % 8 === 0 && e >= 2) synth.drum('wash', 0.205)
    if (s % 4 === 2 || ((i === 0 || i === 2) && s % 4 === 0) || (e === 3 && (s === 7 || s === 13))) {
      const open = (i === 1 && s % 4 === 2) || (s === 14 && b % 2 === 1)
      synth.drum(
        open ? 'open' : 'hat',
        (s % 4 === 2 ? 0.275 : 0.126) * vary(0.19),
        0.003 + Math.random() * 0.008,
      )
    }
  }
  melody(synth) {
    const { index: i, step: s, bar: b, intensity: e, beat, h, style } = this
    const answer = b % 8 >= 4
    if (!e || this.rest === Number(answer)) return
    const { times, pitches, shift, voice } = this.phrases[Number(answer)]
    const at = times.indexOf((b % 4) * this.steps + s)
    if (at === -1 || (i === 5 && at % 2) || ((i === 4 || i === 9) && at % 3 === 1)) return
    const target = this.theme.centre + pitches[at] + shift
    // Keep the contour moving if adjacent notes snap to the same chord tone.
    let pitch = nearest(h.melody, target)
    if (at && pitch === this.lastPitch && times[at] - times[at - 1] < 6) {
      const direction = Math.sign(pitches[at] - pitches[at - 1])
      const options = h.melody.filter((n) => Math.sign(n - pitch) === direction && Math.abs(n - pitch) <= 4)
      if (options.length) pitch = nearest(options, target)
    }
    this.lastPitch = pitch
    const space = (times[at + 1] ?? 4 * this.steps) - times[at]
    const articulation = voice === 'sax' ? 0.94 : i === 6 ? 0.72 : 0.84
    const length = i === 5 ? 2.75 : Math.min(1.85, (space / this.division) * vary(0.09) * articulation)
    const grace = voice !== 'sax' && (i === 3 || i === 7) && at === 2 && e >= 2
    if (grace) synth.note(voice, pitch - 1, 0.041, 0.06, 0, 0.1)
    synth.note(
      voice,
      pitch,
      style.mix.lead * vary(0.13) * (at === 0 ? 1.08 : space <= 3 ? 0.79 : 1),
      Math.min(length * beat, voice === 'organ' ? 1.26 : Infinity),
      0.012 + Math.random() * 0.016 + (grace ? 0.061 : 0),
      answer ? -0.18 : 0.16,
    )
  }
}
