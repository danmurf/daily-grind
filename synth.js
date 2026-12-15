import { bankRate, recordings } from './bank.js?v=4'
import { Score } from './score.js?v=4'

// Unison oscillators use two harmonic tables per instrument. Upper partials
// decay independently of the fundamental, like a plucked or struck string.
//                  attack, decay, sustain, release, detune, harmonic amplitudes
const voices = {
  tine: [0.005, 0.83, 0.17, 0.44, 0.0012, [1, 0.26, 0.31, 0.11, 0.04, 0.07]],
  felt: [0.009, 0.61, 0.14, 0.38, 0.0016, [1, 0.55, 0.24, 0.26, 0.09, 0.075, 0.025]],
  pluck: [0.008, 0.29, 0.06, 0.34, 0.0024, [1, 0.55, 0.33, 0.25, 0.2, 0.14, 0.09, 0.06]],
  arp: [0.006, 0.16, 0.04, 0.2, 0.003, [1, 0.5, 0.26, 0.2]],
  bell: [0.02, 1.8, 0.06, 1.4, 0.001, [1, 0.08, 0.05, 0.24, 0, 0.055]],
  air: [0.95, 3, 0.6, 2.3, 0.004, [1, 0.12, 0.21, 0.1, 0.04]],
  pad: [0.22, 1.4, 0.54, 1.1, 0.005, [1, 0.48, 0.29, 0.23, 0.13, 0.08, 0.06, 0.05]],
  chorus: [0.042, 1.6, 0.32, 0.95, 0.006, [1, 0.6, 0.12, 0.27, 0.14, 0.1, 0.06, 0.05]],
  smoke: [0.49, 2, 0.42, 1.5, 0.002, [1, 0.15, 0.5, 0.04, 0.22, 0.03, 0.08]],
  round: [0.009, 0.43, 0.39, 0.14, 0, [1, 0.32, 0.085]],
  sub: [0.012, 0.33, 0.66, 0.14, 0, [1, 0.28, 0.12, 0.05]],
  rubber: [0.006, 0.23, 0.42, 0.095, 0, [1, 0.64, 0.31, 0.12, 0.095, 0.08]],
  upright: [0.007, 0.38, 0.21, 0.18, 0, [1, 0.68, 0.33, 0.28, 0.22, 0.14, 0.1]],
  grit: [0.013, 0.49, 0.44, 0.12, 0.001, [1, 0.37, 0.5, 0.13, 0.22, 0.09, 0.1, 0.035, 0.08]],
}
const bassVoices = new Set(['round', 'upright', 'grit', 'rubber', 'sub'])
const fallback = {
  piano: 'felt',
  grand: 'felt',
  sax: 'tine',
  strings: 'air',
  organ: 'chorus',
  kalimba: 'bell',
  marimba: 'tine',
  steel: 'pluck',
  clean: 'tine',
  vibe: 'bell',
  upright: 'upright',
}
const levels = {
  piano: 3.62,
  grand: 3.96,
  steel: 2.27,
  clean: 3.07,
  vibe: 2.27,
  upright: 3.35,
  sax: 2.37,
  strings: 2.23,
  organ: 2.45,
  kalimba: 2.04,
  marimba: 3.07,
}
const releases = {
  upright: 0.105,
  clean: 0.24,
  organ: 0.128,
  sax: 0.17,
  strings: 1.15,
  open: 0.06,
  off: 0.06,
}
const size = 4096
const wave = (harmonics) =>
  Float32Array.from({ length: size }, (_, i) =>
    harmonics.reduce((sum, h, j) => sum + h * Math.sin(((2 * Math.PI * i) / size) * (j + 1)), 0),
  )
const sine = wave([1])
// Harmonic limits keep the detuned oscillators below Nyquist. Mix these
// tables in the oscillator stage for a continuously changing filter colour.
const saw = [6, 12, 24, 48].map((count) =>
  wave(Array.from({ length: count }, (_, k) => (1 - k / count) / (k + 1))),
)
const textures = {
  // attack, decay, sustain, release, detune, filter start, sweep, detuned mix
  pad: [0.23, 1.3, 0.65, 1.36, 0.005, 560, 2250, 0.68],
  chorus: [0.069, 0.69, 0.39, 0.62, 0.004, 900, 2050, 0.49],
  smoke: [0.42, 1.7, 0.56, 1.47, 0.008, 315, 910, 0.78],
  air: [0.87, 2.6, 0.63, 2.63, 0.003, 615, 1350, 0.36],
  pluck: [0.004, 0.32, 0.04, 0.36, 0.003, 510, 4600, 0.94],
  arp: [0.006, 0.21, 0.05, 0.23, 0.004, 430, 3200, 0.87],
  grit: [0.009, 0.42, 0.72, 0.13, 0.009, 142, 660, 0.89],
  rubber: [0.004, 0.18, 0.48, 0.094, 0.001, 175, 970, 0.59],
}
const tables = Object.fromEntries(Object.entries(voices).map(([k, v]) => [k, wave([0, ...v[5].slice(1)])]))
const noise = () => Math.random() * 2 - 1
const samples = (rate, seconds, f) =>
  Float32Array.from({ length: Math.floor(rate * seconds) }, (_, i) => f(i / rate))
function percussion(rate) {
  let low = 0,
    last = 0
  const colour = (x, amount) => (low += amount * (x - low))
  const high = () => {
    const x = noise(),
      y = x - last
    last = x
    return y
  }
  const decay = (t, d) => Math.min(1, t * 850) * Math.exp(-t / d)
  const ring = (t, f) => Math.sin(2 * Math.PI * f * t)
  return {
    kick: samples(
      rate,
      0.62,
      (t) =>
        0.47 * decay(t, 0.116) * ring(1, 49 * t + 2.8 * (1 - Math.exp(-t * 31))) +
        0.05 * noise() * decay(t, 0.006),
    ),
    snare: samples(
      rate,
      0.47,
      (t) =>
        decay(t, 0.065) * (0.25 * colour(noise(), 0.54) + 0.07 * noise()) +
        0.14 * decay(t, 0.039) * ring(t, 179 + 47 * Math.exp(-t * 55)),
    ),
    rim: samples(
      rate,
      0.36,
      (t) =>
        0.34 * decay(t, 0.031) * colour(noise(), 0.39) +
        0.15 * decay(t, 0.021) * (ring(t, 391) + 0.44 * ring(t, 807)),
    ),
    clap: samples(
      rate,
      0.41,
      (t) =>
        0.23 *
        (decay(t, 0.072) + (t < 0.027 ? 0.51 : 0)) *
        colour(noise(), 0.71) *
        (0.78 + 0.26 * ring(t, 84)),
    ),
    pop: samples(
      rate,
      0.49,
      (t) =>
        0.13 * decay(t, 0.043) * ring(t, 207 + 19 * Math.exp(-t * 61)) +
        0.22 * decay(t, 0.071) * colour(noise(), 0.68),
    ),
    metal: samples(
      rate,
      0.62,
      (t) =>
        0.15 * decay(t, 0.112) * colour(noise(), 0.58) +
        0.16 * decay(t, 0.037) * (ring(t, 151) + 0.46 * ring(t, 691)),
    ),
    stick: samples(
      rate,
      0.16,
      (t) => 0.27 * decay(t, 0.016) * (ring(t, 472) + 0.71 * ring(t, 815) + 0.45 * noise()),
    ),
    shaker: samples(rate, 0.16, (t) => 0.087 * Math.min(1, t * 60) * decay(t, 0.037) * high()),
    wash: samples(rate, 2, (t) => 0.048 * decay(t, 0.31) * high()),
    hat: samples(rate, 0.18, (t) => 0.066 * decay(t, 0.022) * high()),
    ride: samples(
      rate,
      0.69,
      (t) => 0.04 * decay(t, 0.107) * (high() + 0.24 * ring(t, 5387) + 0.19 * ring(t, 7129)),
    ),
    brush: samples(
      rate,
      0.64,
      (t) => 0.137 * Math.min(1, t * 25) * decay(t, 0.113) * (noise() - colour(noise(), 0.36)),
    ),
  }
}

class Echo {
  constructor(length) {
    this.buf = new Float32Array(Math.round(length))
    this.pos = 0
    this.last = 0
  }
  feed(input, feedback, tone) {
    const out = this.buf[this.pos]
    this.last += tone * (out - this.last)
    this.buf[this.pos] = input + this.last * feedback
    this.pos = (this.pos + 1) % this.buf.length
    return this.last
  }
}

export class Synth {
  constructor(rate, station = 0, notify) {
    this.rate = rate
    this.score = new Score(station, notify)
    this.untilStep = 0
    this.instruments = []
    this.hits = []
    this.samples = []
    this.hitCount = {}
    this.duckRelease = Math.exp(-1 / (0.117 * rate))
    this.taps = new Float32Array(Math.ceil(rate * 1.25))
    this.tap = 0
    this.lastL = 0
    this.lastR = 0
    this.roomLow = 0
    this.trim = this.score.style.mix.trim
    this.envelope = 0
    this.compression = 1
    this.sounds = percussion(rate)
    this.fade = 1
    this.duck = 0

    this.room = [0.0371, 0.0417, 0.0533, 0.0593, 0.0637, 0.0711].map((s) => new Echo(rate * s))
    this.diffuse = [0.0051, 0.0037].map((s) => new Echo(rate * s))
    this.volume = 0
    this.target = 0.56
    this.seconds = 0
  }
  set(opts) {
    if (opts.bank) this.bank = opts.bank
    if (opts.station !== undefined) this.pending = opts.station
    if (opts.mix) this.score.setMix(opts.mix)
    if (opts.volume !== undefined) this.target = opts.volume
  }
  note(type, pitch, gain, duration, offset = 0, pan = 0) {
    if (type === 'upright') {
      for (const sample of this.samples) if (sample.bass) sample.remaining = 0
    }
    if (this.bank && levels[type]) {
      this.sample(type, pitch, gain * levels[type], duration, offset, pan)
      if (type !== 'upright') return
      type = 'round'
      gain *= 0.2
    } else if (fallback[type]) type = fallback[type]
    const texture = textures[type]
    const [attack, decay, hold, release, spread, cutoff, sweep, blend] = texture ?? voices[type]
    const rate = this.rate
    const inc = (440 * 2 ** ((pitch - 69) / 12) * size) / rate
    const bass = bassVoices.has(type)
    if (bass) {
      for (const v of this.instruments)
        if (v.bass) {
          v.end = 0
          v.release = Math.exp(-6 / (0.045 * rate))
        }
    }
    this.instruments.push({
      table: tables[type],
      saw: texture ? saw[inc * 48 < 1900 ? 3 : inc * 24 < 1900 ? 2 : inc * 12 < 1900 ? 1 : 0] : null,
      blend,
      sweep,
      cutoff,
      a1: 0,
      a2: 0,
      b1: 0,
      b2: 0,
      coeff: 0.55,
      movement: Math.random() * 6.28,
      detunedBass: type === 'grit',
      detune: inc * (1 - spread * 0.82),
      third: Math.random() * size,
      age: -Math.round(offset * rate),
      end: duration * rate,
      attack: 1 / (attack * rate),
      phase: 0,
      phase2: texture && !bass ? Math.random() * size : 0,
      inc,
      inc2: inc * (1 + spread),
      left: gain * (1 - pan),
      right: gain * (1 + pan),
      hold,
      fall: Math.exp(-1 / (decay * rate)),
      release: Math.exp(-6 / (release * rate)),
      bright: 1,
      level: 1,
      bass,
      timbre: this.score.brightness,

      fm: type === 'tine' ? 235 : type === 'bell' ? 190 : type === 'grit' ? 142 : type === 'rubber' ? 115 : 0,
      ratio: type === 'tine' ? 3.005 : type === 'bell' ? 2.71 : 2,
      drift: spread ? Math.random() * Math.PI * 2 : 0,
      wobble: 1,
    })
  }
  // Samples and synth voices share a sample-accurate clock and the same room.
  sample(name, pitch, gain, duration, offset, pan, variation = -1, speed = 1) {
    const entries = recordings[name]
    let source = entries[0]
    if (variation >= 0) source = entries[variation % entries.length]
    else
      for (const option of entries)
        if (Math.abs(option[0] - pitch) < Math.abs(source[0] - pitch)) source = option
    const [root, start, count, level] = source
    const ratio = variation < 0 ? 2 ** ((pitch - root) / 12) : speed
    const station = this.score.index
    const acoustic = station === 3 || station === 6
    let tone = acoustic ? 7200 : station === 4 ? 1700 : 3900
    if (variation >= 0) tone = station === 0 ? 3850 : acoustic ? 5500 : 10000
    else if (name === 'clean' && station === 6) tone = 1360
    else if (name === 'upright') tone = 1800
    else if (name === 'vibe') tone = 4900
    const release = releases[name] ?? (this.score.index === 5 ? 1.95 : 0.65)
    this.samples.push({
      start,
      pos: start,
      stop: start + count - 1,
      rate: (ratio * bankRate) / this.rate,
      wait: Math.round(offset * this.rate),
      remaining: Math.round(duration * this.rate),
      amplitude: gain * level,
      release: Math.exp(-5 / (this.rate * release)),
      tone: 1 - Math.exp((-2 * Math.PI * tone) / this.rate),
      filtered: 0,
      pan,
      bass: name === 'upright',
      drum: variation >= 0,
      hat: name === 'open' || name === 'off',
    })
  }
  drum(type, gain, offset = 0) {
    const i = this.score.index
    const jazz = i === 3 || i === 6
    const dance = i === 1 || i === 2 || i === 9
    const pitch = 0.976 + 0.046 * Math.random()
    const variation = this.hitCount[type] ?? 0
    this.hitCount[type] = (variation + 1) % (recordings[type]?.length ?? 2)
    const hit = (name, level, pan = 0, speed = 1, variant = variation, delay = 0) => {
      this.sample(name, 0, gain * level, 6, offset + delay, pan, variant, speed * pitch)
    }
    const electronic = (name, amount) => {
      this.hits.push({ data: this.sounds[name], gain: gain * amount, pos: -Math.round(offset * this.rate) })
    }
    if (type === 'kick') this.duck = jazz ? 0.045 : i === 1 ? 0.63 : i === 2 ? 0.34 : i === 4 ? 0.43 : 0.16
    if (!this.bank || type === 'shaker' || type === 'stick') {
      electronic(type === 'open' ? 'ride' : type, 1)
      return
    }
    switch (type) {
      case 'kick':
        hit('kick', jazz ? 1.17 : dance ? 0.49 : 0.82, 0, i === 0 ? 0.85 : 1, dance ? 2 : variation)
        electronic('kick', jazz ? 0.14 : dance ? 0.94 : 0.76)
        break
      case 'hat':
        for (const v of this.samples) if (v.hat) v.remaining = Math.min(v.remaining, 0.023 * this.rate)
        hit(i === 1 ? 'tick' : 'hat', i === 0 ? 0.32 : i === 3 ? 0.33 : 0.45, 0.29, i === 0 ? 0.82 : 1)
        break
      case 'open':
        hit(i === 1 ? 'off' : 'open', i === 1 ? 0.32 : 0.245, 0.28, i === 1 ? 1.13 : 0.97)
        break
      case 'ride':
        hit('ride', 0.29, -0.32, 0.96)
        break
      case 'brush':
        hit('brush', 0.58, 0.13, 0.88)
        break
      case 'clap':
        hit('clap', 0.76, -0.06, 1.04)
        hit('snare', 0.5, 0.15, 1.06, 0, 0.009)
        break
      case 'rim':
        hit('snare', 0.78, 0.1, 0.84)
        electronic('rim', 0.62)
        break
      case 'pop':
        hit('snare', 0.96, -0.06, 1.02, 2)
        hit('clap', 0.54, 0.14, 1.09, 0, 0.012)
        break
      case 'metal':
        hit('snare', 0.66, -0.09, 0.63, 2)
        electronic('metal', 0.91)
        hit('clap', 0.26, 0.34, 0.68, 0, 0.022)
        break
      case 'wash':
        hit('ride', 0.46, 0.32, 0.73, 2)
        break
      default:
        hit('snare', 0.85, 0.1, 0.93)
    }
  }
  render(left, right) {
    const n = left.length
    this.seconds += n / this.rate
    for (const v of this.instruments) {
      if (v.drift) v.wobble = 1 + 0.0012 * Math.sin(this.seconds * 3.15 + v.drift)
      if (v.saw) {
        const lfo =
          0.88 + 0.26 * Math.sin(this.seconds * 0.43 + v.movement) + 0.16 * Math.sin(this.seconds * 0.16)
        const frequency = (v.cutoff + v.sweep * v.bright * v.bright) * v.timbre * lfo
        v.coeff = 1 - Math.exp((-2 * Math.PI * frequency) / this.rate)
      }
    }
    const speed = 1 / (0.035 * this.rate)
    for (let i = 0; i < n; i++) {
      if (this.pending !== undefined) {
        this.fade -= 2.4 / this.rate
        if (this.fade <= 0) {
          this.score.start(this.pending)
          if (this.score.mix) this.score.setMix(this.score.mix)
          this.pending = undefined
          this.instruments.length = 0
          this.hits.length = 0
          this.samples.length = 0
          this.taps.fill(0)
          this.untilStep = 0
        }
      } else if (this.fade < 1) this.fade += 1.45 / this.rate
      if (this.untilStep-- <= 0) this.untilStep += this.score.tick(this) * this.rate
      let l = 0,
        r = 0,
        bass = 0
      for (let k = this.instruments.length - 1; k >= 0; k--) {
        const v = this.instruments[k]
        if (++v.age < 0) continue
        if (v.age > v.end) v.level *= v.release
        if (v.level < 0.001) {
          this.instruments.splice(k, 1)
          continue
        }
        v.bright *= v.fall
        const amp = Math.min(1, v.age * v.attack) * (v.hold + (1 - v.hold) * v.bright) * v.level
        v.phase += v.inc * v.wobble
        const bend = v.fm ? v.fm * v.bright * v.bright * sine[(v.phase * v.ratio) & 4095] : 0
        const a = (v.phase + bend) & 4095,
          b = ((v.phase2 += v.inc2) + bend) & 4095
        const tint = v.timbre * (0.16 + 0.84 * v.bright * v.bright)
        const dry = (sine[a] + v.table[a] * tint) * amp
        if (v.saw) {
          const part = (v.third += v.detune) & 4095
          const leftSaw = v.saw[a] + 0.62 * v.saw[part] + 0.29 * v.saw[b]
          const rightSaw = v.saw[b] + 0.58 * v.saw[a] + 0.32 * v.saw[part]
          v.a1 += v.coeff * (leftSaw - v.a1)
          v.b1 += v.coeff * (rightSaw - v.b1)
          v.a2 += v.coeff * (v.a1 - v.a2)
          v.b2 += v.coeff * (v.b1 - v.b2)
          if (v.bass) {
            const dirt = (v.a2 + v.b2) * 0.24
            bass += v.left * (dry * 0.69 + amp * (v.detunedBass ? 0.68 : 0.47) * Math.tanh(1.84 * dirt))
          } else {
            const body = dry * (1 - v.blend)
            l += v.left * (body + 0.67 * amp * v.a2 * v.blend)
            r += v.right * (body + 0.69 * amp * v.b2 * v.blend)
          }
        } else if (v.bass) bass += dry * v.left
        else {
          const wet = (sine[b] + v.table[b] * tint) * amp
          l += (dry * 0.73 + wet * 0.27) * v.left
          r += (dry * 0.27 + wet * 0.73) * v.right
        }
      }
      let kitL = 0,
        kitR = 0
      for (let j = this.samples.length - 1; j >= 0; j--) {
        const v = this.samples[j]
        if (v.wait-- > 0) continue
        if (v.remaining-- <= 0) v.amplitude *= v.release
        if (v.pos >= v.stop || v.amplitude < 0.00005) {
          this.samples.splice(j, 1)
          continue
        }
        const k = v.pos | 0
        // Cubic interpolation keeps transposed attacks clear. Clamp the outer
        // taps to this recording so a drum or adjacent note can never leak in.
        const f = v.pos - k
        const x0 = this.bank[Math.max(v.start, k - 1)],
          x1 = this.bank[k]
        const x2 = this.bank[k + 1],
          x3 = this.bank[Math.min(v.stop, k + 2)]
        const x =
          x1 + 0.5 * f * (x2 - x0 + f * (2 * x0 - 5 * x1 + 4 * x2 - x3 + f * (3 * (x1 - x2) + x3 - x0)))
        v.pos += v.rate
        v.filtered += v.tone * (x - v.filtered)
        const val = v.filtered * v.amplitude
        if (v.drum) {
          kitL += val * (1 - v.pan)
          kitR += val * (1 + v.pan)
        } else if (v.bass) bass += val
        else {
          l += val * (1 - v.pan)
          r += val * (1 + v.pan)
        }
      }
      this.duck *= this.duckRelease
      const pulse = 1 - this.duck
      l *= pulse
      r *= pulse
      let kit = bass * pulse
      for (let k = this.hits.length - 1; k >= 0; k--) {
        const hit = this.hits[k]
        if (hit.pos++ < 0) continue
        kit += hit.data[hit.pos - 1] * hit.gain
        if (hit.pos === hit.data.length) this.hits.splice(k, 1)
      }
      // Two dark stereo taps feeding a damped, diffused room.
      const beat = this.rate * this.score.beat
      const N = this.taps.length
      this.lastL += 0.24 * (this.taps[(N + this.tap - Math.round(beat * 0.75)) % N] - this.lastL)
      this.lastR += 0.24 * (this.taps[(N + this.tap - Math.round(beat * 0.5)) % N] - this.lastR)
      const eL = this.lastL,
        eR = this.lastR
      this.taps[this.tap] = (l + r) * 0.5 + eL * 0.22 + eR * 0.13
      this.tap = (this.tap + 1) % N
      // Keep low notes out of the reverb tail, especially on long chords.
      const input = (l + r + 0.18 * (kitL + kitR) + 0.25 * (eL + eR)) * 0.27
      this.roomLow += (970 / this.rate) * (input - this.roomLow)
      const send = input - this.roomLow
      const room = this.room
      const a =
        room[0].feed(send, 0.81, 0.49) + room[2].feed(send, 0.79, 0.38) + room[4].feed(send, 0.73, 0.51)
      const b =
        room[1].feed(send, 0.82, 0.43) + room[3].feed(send, 0.76, 0.42) + room[5].feed(send, 0.7, 0.52)
      const { room: reverb, echo, trim } = this.score.style.mix
      l += eL * echo + reverb * (1.3 * this.diffuse[0].feed(a, -0.52, 1) + a * 0.52)
      r += eR * echo + reverb * (1.3 * this.diffuse[1].feed(b, -0.52, 1) + b * 0.52)
      this.volume += (this.target - this.volume) * speed
      this.trim += (trim - this.trim) * speed
      l = (l + kit + kitL) * this.trim
      r = (r + kit + kitR) * this.trim
      const peak = Math.max(Math.abs(l), Math.abs(r))
      this.envelope += (peak - this.envelope) * (peak > this.envelope ? 0.012 : 0.00022)
      const target = 1 / (1 + Math.max(0, this.envelope - 0.39) * 0.9)
      this.compression += (target - this.compression) * 0.002
      const gain = this.volume * this.fade
      left[i] = Math.tanh(l * this.compression) * gain
      right[i] = Math.tanh(r * this.compression) * gain
    }
  }
}
