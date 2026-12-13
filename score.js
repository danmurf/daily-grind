import { stations } from './stations.js'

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
// One entry per bar. Repeated symbols hold the harmony across bar lines.
const charts = [
  [
    'IV IV iii vi ii ii V sus',
    'ii V I I6 IV iii ii VI7',
    'I I iii vi IV IV iv V',
    'vi vi ii V iii VI7 ii V',
  ],
  ['a a f f c c g g', 'f f a a c c g g', 'd d f f a a g g', 'a c f f d d g g'],
  ['f g a a f g c c', 'c c e a f f g g', 'a a g g f f c g', 'f f e a d g c c'],
  [
    'ii V I I6 iii VI7 ii V',
    'I VI7 ii V iii VI7 ii V',
    'IV iv iii VI7 ii V I I6',
    'vi II7 ii V I I6 ii III7',
  ],
  ['fog fog a a f f e e', 'a a shade shade a a e e', 'a a f f d d e e', 'fog fog d d a a f e'],
  ['I I IV IV vi vi sus sus', 'f f a a c c e e', 'IV IV I I ii ii vi vi', 'c c d d f f a a'],
]
const energy = [1, 1, 2, 2, 3, 2, 1, 0, 1, 2, 2, 3, 3, 2, 1, 0]
const kicks = [
  [
    [0, 7, 10],
    [0, 6, 11],
    [0, 3, 10],
    [0, 7, 10, 14],
  ],
  [[0, 4, 8, 12]],
  [
    [0, 4, 8, 12],
    [0, 6, 8, 12],
    [0, 4, 8, 11, 14],
  ],
  [[0, 10], [0], [0, 6, 10]],
  [
    [0, 3, 10],
    [0, 6, 11, 14],
    [0, 7, 10, 13],
    [0, 3, 6, 11],
  ],
  [[]],
]
const bassPatterns = [
  [
    [0, 7, 11],
    [0, 10],
    [0, 6, 12],
  ],
  [
    [2, 6, 10, 14],
    [2, 6, 10, 13, 14],
    [2, 5, 10, 14],
  ],
  [
    [0, 3, 6, 8, 11, 14],
    [0, 3, 7, 10, 12, 15],
    [0, 4, 6, 10, 11, 14],
  ],
  [
    [0, 8],
    [0, 6, 12],
  ],
  [
    [0, 3, 7, 10, 14],
    [0, 6, 8, 11, 14],
    [0, 7, 10],
  ],
  [[0]],
]
// Phrases span four bars, including rests. Pairs answer one another.
// Relative semitone contours are resolved against each sounding harmony.
const phrases = [
  [
    [0, 6, 10, 15, 22, 28, 36, 42, 48],
    [0, 3, 7, 5, 3, 0, -2, 0, -4],
  ],
  [
    [3, 7, 10, 18, 22, 31, 34, 40, 47],
    [4, 0, -3, 0, 2, 7, 5, 2, 0],
  ],
  [
    [6, 12, 16, 19, 26, 32, 38, 44, 50],
    [0, 2, 5, 7, 4, 0, 4, 2, 0],
  ],
  [
    [0, 7, 14, 20, 24, 34, 37, 42, 52],
    [7, 4, 0, -2, 0, 3, 5, 2, 0],
  ],
  [
    [2, 6, 8, 14, 21, 28, 35, 38, 46, 51],
    [0, 4, 7, 9, 7, 4, 0, 2, 4, -2],
  ],
  [
    [0, 5, 11, 14, 18, 26, 30, 38, 44],
    [0, -3, 0, 4, 2, -3, 0, -3, -5],
  ],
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
    this.start(index)
  }
  start(index) {
    this.index = index
    this.style = stations[index]
    this.bar = -1
    this.step = 15
    // Related keys at the joins let the last chord ring into the next piece.
    this.key =
      this.key === undefined ? choose([48, 50, 51, 53, 55, 56, 58]) : fold(this.key + choose([5, 7, 0]), 48)
    this.beat = 60 / (this.style.bpm + choose([-4, -2, 0, 2, 4]))
    const a = choose(charts[index])
    const b = choose(charts[index].filter((s) => s !== a))
    this.charts = [a.split(' '), b.split(' ')]
    this.previous = [55, 59, 63, 67]
    this.kick = choose(kicks[index])
    this.fill = choose(kicks[index])
    this.line = choose(bassPatterns[index])
    this.pattern = choose(arpOrders)
    const motif = choose(phrases)
    this.phrases = [motif, choose(phrases.filter((p) => p !== motif))]
    this.centre = choose([67, 69, 71, 72])
    this.solo = choose(
      [
        ['piano', 'clean', 'vibe'],
        ['pluck', 'pluck', 'piano'],
        ['clean', 'steel'],
        ['grand', 'vibe'],
        ['pluck', 'piano'],
        ['piano', 'vibe'],
      ][index],
    )
    this.brightness = choose([0.78, 0.92, 1, 1.14])
    this.notify?.(index)
  }
  beginBar() {
    if (++this.bar === 128) {
      this.start(
        this.shuffle
          ? (this.index + 1 + Math.floor(Math.random() * (stations.length - 1))) % stations.length
          : this.index,
      )
      this.bar = this.step = 0
    }
    const b = this.bar
    this.section = b >> 3
    this.intensity = energy[this.section]
    const bridge = [4, 5, 7, 10, 11, 12].includes(this.section)
    const chart = this.charts[bridge ? 1 : 0]
    this.change = b % 8 === 0 || chart[b % 8] !== chart[(b % 8) - 1]
    this.h = harmony(this.key, chart[b % 8], this.previous)
    this.previous = this.h.voicing
    this.hold = chart[b % 8] === chart[(b % 8) + 1] ? 8 : 4
    this.nextBass = fold(this.key + chords[chart[(b + 1) % 8]][0], 31)
  }
  tick(synth) {
    if (++this.step === 16) {
      this.step = 0
      this.beginBar()
    }
    const { step: s, bar: b, index: i, beat } = this
    if (b === 127) {
      if (!s) {
        for (const [j, pitch] of this.h.voicing.entries())
          synth.note('air', pitch, 0.071, beat * 3.5, j * 0.031, j * 0.24 - 0.36)
        synth.note('piano', this.h.voicing[2] + 12, 0.062, beat * 2, 0.03, 0.22)
      }
      return beat / 4
    }
    this.comping(synth)
    if (b < 126) {
      this.bass(synth)
      this.drums(synth)
      this.melody(synth)
    }
    const swing = i === 3 ? (s % 4 < 2 ? 1 : -1) : s % 2 === 0 ? 1 : -1
    return (beat / 4) * (1 + swing * this.style.swing)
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
    if (!s && this.change) {
      play(
        style.keys,
        chord,
        [0.09, 0.069, 0.061, 0.105, 0.074, 0.091][i],
        this.hold * (i === 3 ? 0.62 : i === 0 ? 0.76 : 0.94),
        i === 5 ? 0.11 : 0.011,
      )
      if (i === 0) play('piano', chord.slice(1), 0.041, 2.6, 0.019, -0.15)
      if (i === 5 || i === 4 || e >= 2) {
        play(
          i === 5 ? 'pad' : 'air',
          [chord[0], chord[2] + 12],
          i === 5 ? 0.046 : 0.037,
          this.hold * 0.88,
          0.18,
          -0.23,
        )
      }
    }
    if (i === 0 && ((s === 10 && b % 2 === 1) || (e > 1 && s === 7 && b % 4 === 2)))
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
    if ((i === 1 || i === 2) && e && s % 2 === 0 && (e >= 2 || b % 4 < 2)) {
      const k = this.pattern[s / 2]
      synth.note(
        'arp',
        chord[k] + (k < 2 ? 12 : 0),
        (s % 4 ? 0.072 : 0.045) * vary(),
        beat * 0.37,
        0.003,
        s % 4 ? 0.4 : -0.34,
      )
    }
    if (i === 4 && [0, 3, 6, 10, 14].includes(s) && e) {
      synth.note(
        'arp',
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
    } else if (s >= 12 && b % 4 === 3 && i !== 1)
      note = nearest(
        [this.nextBass - 1, this.nextBass + 1, root + 7].filter((n) => n >= 30),
        root + 3,
      )
    else if (i === 2 && s % 2 === 1) note += 12
    else if (s && (s + b) % 5 === 0) note += 7
    const length = e === 0 ? 3.6 : [1.32, 0.54, 0.51, walk ? 0.92 : 1.55, 0.79, 3.95][i]
    synth.note(
      style.bass,
      note,
      [0.16, 0.21, 0.161, 0.185, 0.178, 0.128][i] * vary(),
      beat * length,
      s === 0 ? 0 : Math.random() * 0.007,
    )
  }
  drums(synth) {
    const { index: i, step: s, bar: b, intensity: e } = this
    if (i === 5 || (!e && b % 8 < 6)) return
    const hits = b % 4 === 3 ? this.fill : this.kick
    const late = (i === 0 ? 0.016 : i === 3 ? 0.009 : 0.003) + Math.random() * 0.005
    if (hits.includes(s)) synth.drum('kick', [0.79, 0.94, 0.86, 0.4, 0.88][i] * (s === 0 ? 1 : vary(0.07)))
    if (i === 3) {
      if (s % 4 === 0 || s === 6 || s === 14) synth.drum('ride', (s % 4 ? 0.138 : 0.234) * vary(0.17), late)
      if (s === 4 || s === 12) synth.drum('brush', 0.29 * vary(0.19), late)
      if (s === 10 && b % 2 === 0) synth.drum('brush', 0.125, late)
      if (s === 4 || s === 12) synth.drum('hat', 0.18, late)
      return
    }
    if (s === 4 || s === 12) synth.drum(['rim', 'clap', 'pop', '', 'metal'][i], 0.54 * vary(), late)
    if (e > 1 && ((s === 15 && b % 4 === 3) || (s === 7 && b % 8 === 5))) synth.drum('snare', 0.16, late)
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
    const { index: i, step: s, bar: b, section, intensity: e, beat, h, style } = this
    const answer = b % 8 >= 4
    if (!e || (answer && e === 1 && section !== 0) || (section % 4 === 2 && !answer)) return
    const [times, pitches] = this.phrases[answer ? 1 : 0]
    const at = times.indexOf((b % 4) * 16 + s)
    if (at === -1 || (i === 5 && at % 2) || (i === 4 && at % 3 === 1)) return
    const target = this.centre + pitches[at] + (answer ? -2 : 0) + (section % 4 === 3 ? 2 : 0)
    const pitch = nearest(h.melody, target)
    const instrument = answer || section === 4 || section === 11 ? this.solo : style.lead
    const space = (times[at + 1] ?? 64) - times[at]
    const length = i === 5 ? 2.75 : Math.min(1.85, (space / 4) * 0.84)
    if (i === 3 && at === 2 && e >= 2) synth.note(instrument, pitch - 1, 0.041, 0.06, 0, 0.1)
    synth.note(
      instrument,
      pitch,
      [0.093, 0.112, 0.077, 0.112, 0.058, 0.091][i] * vary(0.16),
      length * beat,
      0.012 + Math.random() * 0.016 + (i === 3 && at === 2 ? 0.061 : 0),
      answer ? -0.18 : 0.16,
    )
  }
}
