import { bankRate, bankFrames } from './bank.js?v=4'
import { stations } from './stations.js?v=4'
export { startScene } from './scene.js?v=4'
import { updateScene } from './scene.js?v=4'

const $ = (id) => document.getElementById(id)
const allGenres = stations.map((_, i) => i)
const prefs = {
  station: 0,
  mixing: false,
  genres: allGenres,
  awake: false,
  time: 'Local',
  weather: 'Auto',
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  master: 56,
}
// Only the opt-in control can create this entry. A legacy grind-v1 entry
// was written automatically and does not indicate a choice to remember.
const storageKey = 'grind-remembered-v2'
const remember = $('remember')
remember.checked = false
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (saved?.remember === true) {
    remember.checked = true
    for (const key of Object.keys(prefs)) prefs[key] = saved[key] ?? prefs[key]
  }
} catch {}
if (!Number.isInteger(prefs.station) || !stations[prefs.station]) prefs.station = 0
prefs.genres = allGenres.filter((i) => Array.isArray(prefs.genres) && prefs.genres.includes(i))
if (prefs.genres.length < 2) prefs.genres = allGenres
if (prefs.mixing && !prefs.genres.includes(prefs.station)) prefs.station = prefs.genres[0]
const currentMix = () => (prefs.mixing ? prefs.genres : [])
function save(enabling = false) {
  if (!remember.checked) return
  try {
    // Respect withdrawals in other tabs, including while this tab was asleep.
    if (!enabling && !localStorage.getItem(storageKey)) {
      remember.checked = false
      return
    }
    localStorage.setItem(storageKey, JSON.stringify({ remember: true, ...prefs }))
  } catch {
    remember.checked = false
    $('storageError').textContent = 'This browser couldn’t save your settings.'
    $('storageError').hidden = false
  }
}
remember.onchange = () => {
  $('storageError').hidden = true
  if (remember.checked) return save(true)
  try {
    localStorage.removeItem(storageKey)
    localStorage.removeItem('grind-v1')
  } catch {
    $('storageError').textContent = 'Couldn’t erase settings. Clear site data in your browser.'
    $('storageError').hidden = false
  }
}
window.addEventListener('storage', (event) => {
  if ((!event.key || event.key === storageKey) && !event.newValue) remember.checked = false
})

let openPanel = null,
  opener
function panel(id, button) {
  const closing = openPanel === id
  if (openPanel) {
    $(openPanel).hidden = true
    document.querySelectorAll('[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false'))
  }
  openPanel = closing ? null : id
  if (openPanel) {
    $(id).hidden = false
    if (id === 'editor') editGenres(prefs.genres)
    opener = id === 'editor' ? $('display') : button
    button.setAttribute('aria-expanded', 'true')
    $(id).querySelector('button').focus({ preventScroll: true })
    if (id === 'stations') {
      const list = $('channels')
      const selected = list.children[prefs.station]
      list.scrollTop = prefs.mixing ? 0 : selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
    }
  }
}
document
  .querySelectorAll('[aria-controls]')
  .forEach((b) => (b.onclick = () => panel(b.getAttribute('aria-controls'), b)))
document.querySelectorAll('.close').forEach(
  (b) =>
    (b.onclick = () => {
      panel(null)
      opener.focus()
    }),
)
document.addEventListener('click', (e) => {
  if (!e.target.closest('.panel,[aria-controls],.radio')) panel(null)
  else if (e.target.closest('.radio') && openPanel === 'settings') panel(null)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openPanel) {
    panel(null)
    opener.focus()
  }
  if (e.code === 'Space' && !e.repeat && !e.target.closest('button,input')) {
    e.preventDefault()
    $('play').click()
  }
})

const times = { Local: null, Morning: 7.5, Day: 12, Dusk: 18.5, Night: 23 }
const skies = ['Auto', 'Clear', 'Cloudy', 'Rain', 'Snow']
let current = 'Clear',
  sky = 'Clear'
function options(id, list, key) {
  for (const name of list) {
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => {
      prefs[key] = name
      save()
      outside()
    }
    $(id).append(button)
  }
}
options('times', Object.keys(times), 'time')
options('skies', skies, 'weather')
$('still').checked = prefs.still
$('still').onchange = () => {
  prefs.still = $('still').checked
  save()
  outside()
}
function outside() {
  const now = new Date()
  const hour = times[prefs.time] ?? now.getHours() + now.getMinutes() / 60
  const night = hour >= 19 || hour < 6
  const clock = document.querySelector('time')
  clock.textContent = [Math.floor(hour), Math.round(hour * 60) % 60]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
  sky = prefs.weather === 'Auto' ? current : prefs.weather
  const cloud =
    '<path fill="#b6bbd6" d="M2 13h3v-3h3V8h7v2h3v3h3v5H2z"/><path fill="#ffe7ce" d="M3 13h3v-3h3V8h6v3h2v3H3z"/>'
  const moon =
    '<path d="M8 2h5v2h-2v3H9v5h2v3h3v2h5v-2h3v3h-3v2h-3v2H8v-2H5v-3H3V8h2V5h3zm10 1h2v2h2v2h-2v2h-2V7h-2V5h2z"/>'
  const sun =
    '<path d="M9 6h6v2h2v2h1v5h-2v2h-2v1H9v-2H7v-2H6V9h3zm2-6h2v4h-2zm0 20h2v4h-2zM0 11h4v2H0zm20 0h4v2h-4zM3 3h3v3H3zm15 0h3v3h-3zM3 18h3v3H3zm15 0h3v3h-3z"/>'
  const rain = '<path fill="#83cbff" d="M5 19h2v3H5zm5 1h2v4h-2zm6-1h2v3h-2z"/>'
  const snow = '<path fill="#ffffff" d="M5 19h2v2H5zm6 2h2v2h-2zm6-2h2v2h-2z"/>'
  $('weather').innerHTML =
    sky === 'Clear' ? (night ? moon : sun) : cloud + (sky === 'Rain' ? rain : sky === 'Snow' ? snow : '')
  $('clock').title = sky + ' · ' + prefs.time + ' time'
  for (const [id, key] of [
    ['times', 'time'],
    ['skies', 'weather'],
  ])
    for (const b of $(id).children) b.setAttribute('aria-pressed', prefs[key] === b.textContent)
  document.body.classList.toggle('still', prefs.still)
  updateScene(hour, sky, prefs.still)
}
function changeWeather() {
  setTimeout(
    () => {
      const choices = ['Clear', 'Clear', 'Cloudy', 'Rain', 'Rain', 'Snow'].filter((x) => x !== current)
      current = choices[Math.floor(Math.random() * choices.length)]
      outside()
      changeWeather()
    },
    (12 + Math.random() * 22) * 60000,
  )
}
changeWeather()
setInterval(outside, 10000)
document.addEventListener('visibilitychange', outside)

let ctx,
  send = () => {},
  playing = false
// Decode at the fixed rate of the library so all sample boundaries are exact,
// including when output hardware uses 44.1 or 48 kHz.
async function loadRecordings() {
  const response = await fetch('./assets/instruments.flac?v=2')
  if (!response.ok) throw new Error('Instrument library unavailable')
  const decoder = new OfflineAudioContext(1, 1, bankRate)
  const buffer = await decoder.decodeAudioData(await response.arrayBuffer())
  if (buffer.length !== bankFrames) throw new Error('Instrument library does not match playback map')
  return buffer.getChannelData(0)
}
async function initialise() {
  ctx = new AudioContext({ latencyHint: 'playback' })
  const resumed = ctx.resume()
  const loaded = loadRecordings().catch((error) => {
    console.warn('Using synthesised instruments', error)
    return null
  })
  // Give recordings a chance to play from the first note. On slow connections
  // the synthesiser starts after a short wait and the bank joins when ready.
  const [module, bank] = await Promise.all([
    ctx.audioWorklet ? ctx.audioWorklet.addModule('./processor.js?v=4') : import('./synth.js?v=4'),
    Promise.race([loaded, new Promise((resolve) => setTimeout(() => resolve(null), 800))]),
  ])
  const settings = { bank, volume: prefs.master / 100, mix: currentMix() }
  if (ctx.audioWorklet) {
    const node = new AudioWorkletNode(ctx, 'radio', {
      outputChannelCount: [2],
      processorOptions: { station: prefs.station, settings },
    })
    node.port.onmessage = (e) => tune(e.data, false)
    node.connect(ctx.destination)
    send = (data) => node.port.postMessage(data, data.bank ? [data.bank.buffer] : [])
  } else {
    const { Synth } = module
    const synth = new Synth(ctx.sampleRate, prefs.station, (i) => tune(i, false))
    synth.set(settings)
    const node = ctx.createScriptProcessor(4096, 0, 2)
    node.onaudioprocess = ({ outputBuffer: b }) => synth.render(b.getChannelData(0), b.getChannelData(1))
    node.connect(ctx.destination)
    send = (data) => synth.set(data)
  }
  if (!bank)
    loaded.then((recordings) => {
      if (recordings) send({ bank: recordings })
    })
  await resumed
}
// Ask the OS to treat the generated stream as music. Support for background
// Web Audio varies, so the separate screen lock is opt-in and foreground only.
let screenLock,
  requesting = false
const awake = $('awake')
awake.checked = prefs.awake
$('awakeOption').hidden = !navigator.wakeLock
awake.onchange = () => {
  prefs.awake = awake.checked
  save()
  updateWakeLock()
}
const needsLock = () => prefs.awake && playing && !document.hidden
async function updateWakeLock() {
  if (!navigator.wakeLock) return
  const status = $('wakeStatus')
  status.hidden = !prefs.awake
  if (!needsLock()) {
    status.textContent = 'Active only while playing. Uses more battery.'
    const old = screenLock
    screenLock = null
    await old?.release().catch(() => {})
    return
  }
  if (screenLock || requesting) return
  requesting = true
  try {
    const lock = await navigator.wakeLock.request('screen')
    if (!needsLock()) {
      await lock.release()
      return
    }
    screenLock = lock
    status.textContent = 'Screen staying awake while playing.'
    lock.addEventListener('release', () => {
      if (screenLock !== lock) return
      screenLock = null
      status.textContent = 'Your device released the screen lock.'
    })
  } catch {
    status.textContent = 'Your device couldn’t keep the screen awake.'
  } finally {
    requesting = false
  }
}
updateWakeLock()
function updateMedia() {
  if (!navigator.mediaSession || !ctx) return
  try {
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
    navigator.mediaSession.metadata = new MediaMetadata({
      title: stations[prefs.station].name,
      artist: prefs.mixing ? 'Daily Grind · My Mix' : 'Daily Grind',
    })
  } catch {}
}
function showPlayback(active) {
  playing = active
  document.body.classList.toggle('playing', playing)
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play')
  $('play').title = (playing ? 'Pause' : 'Play') + ' (space)'
  updateMedia()
  updateWakeLock()
}
async function playback(active) {
  if ($('play').disabled || (playing === active && (!active || ctx.state === 'running'))) return
  $('play').disabled = true
  try {
    if (active) {
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'
      } catch {}
      if (!ctx) await initialise()
      else await ctx.resume()
    } else await ctx.suspend()
    showPlayback(active)
    $('error').hidden = true
  } catch (e) {
    console.error(e)
    showPlayback(false)
    ctx?.close()
    ctx = null
    send = () => {}
    $('error').textContent = 'Audio could not start. Press play to retry.'
    $('error').hidden = false
  } finally {
    $('play').disabled = false
  }
}
$('play').onclick = () => playback(!playing)
document.addEventListener('visibilitychange', () => {
  updateWakeLock()
  if (!document.hidden && playing && ctx.state !== 'running') {
    const current = ctx
    current.resume().catch(() => {
      if (current === ctx) showPlayback(false)
    })
  }
})
if (navigator.mediaSession) {
  const actions = {
    play: () => playback(true),
    pause: () => playback(false),
    stop: () => playback(false),
    previoustrack: () => stepStation(-1),
    nexttrack: () => stepStation(1),
  }
  for (const [action, handler] of Object.entries(actions)) {
    try {
      navigator.mediaSession.setActionHandler(action, handler)
    } catch {}
  }
}

const choices = []
for (const [i, station] of stations.entries()) {
  const b = document.createElement('button')
  b.className = 'station'
  b.append(station.name)
  const description = document.createElement('span')
  description.textContent = station.sound
  b.append(description)
  b.onclick = () => selectStation(i, false)
  $('channels').append(b)

  const option = document.createElement('label')
  const check = document.createElement('input')
  check.type = 'checkbox'
  check.onchange = countChoices
  choices.push(check)
  option.append(station.name, check)
  $('genres').append(option)
}
function tune(index, user = true) {
  const changed = prefs.station !== index
  prefs.station = index
  $('channel').textContent = stations[index].name
  $('mixBadge').hidden = !prefs.mixing
  $('bars').hidden = prefs.mixing
  $('myMix').setAttribute('aria-pressed', prefs.mixing)
  $('mixCount').textContent =
    prefs.genres.length === stations.length ? 'All genres' : prefs.genres.length + ' genres'
  const label = (prefs.mixing ? 'My Mix · ' : '') + stations[index].name + ' · Choose station'
  $('display').title = label
  $('display').setAttribute('aria-label', label)
  Array.from($('channels').children).forEach((b, i) =>
    b.setAttribute('aria-pressed', !prefs.mixing && index === i),
  )
  updateMedia()
  if (user && changed) send({ station: index })
  save()
}
function selectStation(index, mixing) {
  prefs.mixing = mixing
  send({ mix: currentMix() })
  tune(index)
  panel(null)
  $('display').focus()
}
function useMix() {
  const allowed = prefs.genres
  const index = allowed.includes(prefs.station)
    ? prefs.station
    : allowed[Math.floor(Math.random() * allowed.length)]
  selectStation(index, true)
}
function editGenres(indices) {
  choices.forEach((box, i) => (box.checked = indices.includes(i)))
  $('genres').scrollTop = 0
  countChoices()
}
function countChoices() {
  const n = choices.filter((box) => box.checked).length
  $('applyMix').disabled = n < 2
  $('applyMix').textContent = n < 2 ? 'Choose at least 2 genres' : 'Use My Mix · ' + n + ' genres'
}
$('selectAll').onclick = () => editGenres(allGenres)
$('clearAll').onclick = () => editGenres([])
$('myMix').onclick = useMix
$('applyMix').onclick = () => {
  prefs.genres = allGenres.filter((i) => choices[i].checked)
  useMix()
}
function stepStation(direction) {
  const list = prefs.mixing ? prefs.genres : allGenres
  tune(list[(list.indexOf(prefs.station) + list.length + direction) % list.length])
}
$('prev').onclick = () => stepStation(-1)
$('next').onclick = () => stepStation(1)
for (const [i, h] of [33, 63, 92, 52, 78, 44, 28].entries()) {
  const bar = document.createElement('i')
  bar.style.setProperty('--level', h + '%')
  bar.style.setProperty('--lag', i * -0.31 + 's')
  $('bars').append(bar)
}

let lastMaster = 56
$('mute').onclick = () => {
  if (prefs.master) {
    lastMaster = prefs.master
    prefs.master = 0
  } else prefs.master = lastMaster
  sync()
}
$('master').oninput = () => {
  prefs.master = +$('master').value
  sync()
}
function sync() {
  $('mute').setAttribute('aria-pressed', prefs.master > 0)
  $('master').style.setProperty('--value', prefs.master + '%')
  $('master').value = prefs.master
  $('masterVal').value = prefs.master || 'Off'
  $('volume').value = prefs.master
  document.querySelector('.knob').style.setProperty('--angle', prefs.master * 2.7 - 135 + 'deg')
  $('volText').textContent = prefs.master ? 'VOL' : 'OFF'
  save()
  send({ volume: prefs.master / 100 })
}
$('volume').oninput = () => {
  prefs.master = +$('volume').value
  sync()
  $('volText').textContent = prefs.master
}
$('volume').onchange = sync
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.onfullscreenchange = () =>
  $('full').setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen')
tune(prefs.station, false)
sync()
outside()
