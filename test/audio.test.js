import { readFileSync } from 'node:fs'
import { bankRate, bankFrames, recordings } from '../bank.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stations } from '../stations.js'
import { Score } from '../score.js'
import { Synth } from '../synth.js'

test('the score evolves for multiple hours without switching the chosen station', () => {
  for (let i = 0; i < stations.length; i++) {
    const pieces = []
    const score = new Score(i, (n) => pieces.push(n))
    const instrument = {
      note(type, pitch, gain, length) {
        assert(pitch >= 30 && pitch <= 84)
        assert(gain > 0 && length > 0)
      },
      drum() {},
    }
    let seconds = 0
    for (let n = 0; n < 2048 * 36; n++) seconds += score.tick(instrument)
    assert(seconds > 2 * 3600)
    assert.deepEqual(pieces, Array(36).fill(i))
  }
})
test('shuffle picks a different station only at a piece boundary', () => {
  const score = new Score(0)
  const instrument = { note() {}, drum() {} }
  score.shuffle = true
  for (let i = 0; i < 2048; i++) score.tick(instrument)
  assert.equal(score.index, 0)
  score.tick(instrument)
  assert.notEqual(score.index, 0)
  assert.equal(score.bar, 0)
  assert.equal(score.step, 0)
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
test('all six station mixes produce stereo audio with headroom', () => {
  for (let i = 0; i < stations.length; i++) {
    const s = new Synth(44100, i)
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
    s.set({ bank })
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
