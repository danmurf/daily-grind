import { readFileSync } from 'node:fs'
import { bankRate, bankFrames, recordings } from '../bank.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stations } from '../stations.js'
import { Score } from '../score.js'
import { Synth } from '../synth.js'

const silent = { note() {}, drum() {} }

test('each station develops distinct pieces over eight hours of uninterrupted listening', () => {
  for (let i = 0; i < stations.length; i++) {
    const pieces = []
    const score = new Score(i, (n) => pieces.push(n))
    const instrument = {
      note(type, pitch, gain, length) {
        assert(pitch >= 30 && pitch <= 84, type + ' ' + pitch)
        assert(gain > 0 && length > 0)
      },
      drum(type, gain) {
        assert(type && gain > 0)
      },
    }
    let seconds = 0
    const signatures = new Set()
    while (seconds < 8 * 3600) {
      const { bars, steps, beat, duet, form, themes } = score
      assert.equal(new Set(Object.values(themes).map((t) => t.chart.join(' '))).size, 3)
      const signature = JSON.stringify([score.key, beat, duet, form, themes])
      assert(!signatures.has(signature))
      signatures.add(signature)
      // First tick of each piece has already run, except on initial startup.
      if (score.bar < 0) seconds += score.tick(instrument)
      const from = seconds
      for (let n = 1; n < bars * steps; n++) seconds += score.tick(instrument)
      assert.equal(score.bar, bars - 1)
      assert.equal(score.step, steps - 1)
      assert(seconds - from > (bars * 4 - 1) * beat)
      seconds += score.tick(instrument)
      assert.equal(score.bar, 0)
      assert.notDeepEqual(score.themes.A.chart, themes.A.chart)
      assert.notEqual(score.duet, duet)
      assert.notEqual(score.form, form)
    }
    assert(pieces.length > 50)
    assert(pieces.every((n) => n === i))
  }
})

test('My Mix finishes every piece and exhausts the selected genres without back-to-back repeats', () => {
  for (const mix of [[0, 8], [3, 6, 8, 9], stations.map((_, i) => i)]) {
    const played = []
    const score = new Score(mix[0], (n) => played.push(n))
    score.setMix(mix)
    for (let n = 0; n < mix.length * 6; n++) {
      const current = score.index
      const start = n === 0 ? 0 : 1
      for (let step = start; step < score.bars * score.steps; step++) score.tick(silent)
      assert.equal(played.length, n + 1)
      score.tick(silent)
      assert.notEqual(score.index, current)
      assert.equal(score.bar, 0)
      assert.equal(score.step, 0)
    }
    for (let n = 0; n < played.length - 1; n += mix.length)
      assert.deepEqual(new Set(played.slice(n, n + mix.length)), new Set(mix))
  }
})

test('each genre cycles through its instrument pairs across visits in My Mix', () => {
  const score = new Score(0)
  const mix = stations.map((_, i) => i)
  const duets = stations.map(() => new Set())
  score.setMix(mix)
  for (let n = 0; n < 4 * mix.length; n++) {
    duets[score.index].add(score.duet)
    score.start(score.nextStation())
  }
  stations.forEach((style, i) => assert.deepEqual(duets[i], new Set(style.duets)))
})

test('editing or leaving My Mix replaces the pending rotation', () => {
  const synth = new Synth(44100)
  synth.set({ mix: [0, 2, 4] })
  synth.set({ mix: [3, 6], station: 3 })
  render(synth, 0.7)
  assert.equal(synth.score.index, 3)
  assert.equal(synth.score.nextStation(), 6)
  synth.set({ mix: [] })
  assert.equal(synth.score.nextStation(), 3)
})
function render(synth, seconds) {
  const a = new Float32Array(128),
    b = a.slice()
  let energy = 0,
    stereo = 0,
    peak = 0
  for (let i = 0; i < seconds * synth.rate; i += 128) {
    synth.render(a, b)
    for (let j = 0; j < a.length; j++) {
      energy += a[j] * a[j] + b[j] * b[j]
      stereo += Math.abs(a[j] - b[j])
      peak = Math.max(peak, Math.abs(a[j]), Math.abs(b[j]))
    }
  }
  assert(Number.isFinite(energy))
  return { energy, stereo, peak }
}
test('every station produces stereo audio with headroom without recordings', () => {
  for (let i = 0; i < stations.length; i++) {
    const s = new Synth(44100, i)
    s.set({ volume: 1 })
    const { energy, stereo, peak } = render(s, 10)
    assert(energy > 5 && stereo > 1 && peak < 0.95)
  }
})
test('station change fades through and the radio can be muted and restored', () => {
  const s = new Synth(48000, 1)
  s.set({ station: 4 })
  render(s, 0.7)
  assert.equal(s.score.index, 4)
  s.set({ volume: 0 })
  render(s, 1)
  assert(render(s, 0.2).peak < 0.0001)
  s.set({ volume: 0.6 })
  assert(render(s, 0.5).peak > 0.01)
})

test('the instrument map covers the FLAC without gaps or overlaps', () => {
  const file = readFileSync(new URL('../assets/instruments.flac', import.meta.url))
  assert.equal(file.toString('ascii', 0, 4), 'fLaC')
  // STREAMINFO packs the rate, channels, bit depth and total sample count together.
  const info = file.readBigUInt64BE(18)
  assert.equal(Number(info >> 44n), bankRate)
  assert.equal((info >> 41n) & 7n, 0n)
  assert.equal(Number(info & ((1n << 36n) - 1n)), bankFrames)
  let offset = 0
  for (const [pitch, start, length, gain] of Object.values(recordings)
    .flat()
    .sort((a, b) => a[1] - b[1])) {
    assert.equal(start, offset)
    assert(Number.isFinite(pitch) && length > 1 && gain > 0)
    offset += length
  }
  assert.equal(offset, bankFrames)
})

test('sample playback transposes at hardware rate and stops before the next sample', () => {
  const bank = new Float32Array(bankFrames)
  const [root, start, count] = recordings.piano[0]
  bank.fill(0.2, start, start + count)
  bank[start + count] = NaN
  const s = new Synth(48000)
  s.untilStep = s.rate * 10
  s.set({ bank })
  s.sample('piano', root - 12, 0.2, 10, 0, 0)
  assert.equal(s.samples[0].rate, 0.25)
  s.samples[0].pos = start + count - 1000
  assert(render(s, 0.12).energy > 0)
  assert.equal(s.samples.length, 0)
})

test('a low synth chord does not cut off the bass line', () => {
  const s = new Synth(44100)
  s.note('sub', 38, 0.1, 1)
  s.note('pad', 52, 0.1, 1)
  assert.equal(s.instruments[0].end, s.rate)
  assert.equal(s.instruments[1].bass, false)
  s.note('sub', 42, 0.1, 1)
  assert.equal(s.instruments[0].end, 0)
})

test('every station can pick up recordings during playback', () => {
  const bank = new Float32Array(bankFrames)
  for (let i = 0; i < bank.length; i++) bank[i] = 0.08 * Math.sin(i * 0.074)
  for (let i = 0; i < stations.length; i++) {
    const s = new Synth(48000, i)
    render(s, 0.25)
    s.set({ bank, volume: 1 })
    let played = 0
    const sample = s.sample.bind(s)
    s.sample = (...args) => {
      played++
      sample(...args)
    }
    const result = render(s, 13)
    assert(played > 0 && result.energy > 5 && result.stereo > 1 && result.peak < 0.95)
  }
})
