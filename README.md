# Daily Grind

![Daily Grind café and radio](assets/screenshot.png)

[Visit Daily Grind](https://danmurf.github.io/daily-grind/)

An instrumental café radio and animated window seat. The site runs entirely in the browser. It composes and plays instrumental music on the visitor’s device using recorded notes, drum hits and synthesised sounds. The café and weather are visual only. It makes no requests to music, geolocation or weather services.

## Run locally

From this directory with Node.js 22 or newer, run `npm start` and open [Daily Grind](http://127.0.0.1:4173/). There are no packages to install. Set the PORT environment variable to change the port. Serve the files over HTTP locally because browsers restrict JavaScript modules opened directly from disk.

## Use the radio

- Press the orange button to start or pause the music. Space also works when a control does not have focus.
- Click the station name to choose Lo-fi Beats, Melodic House, Indie Synth, Late Jazz, Dark Electronica or Ambient. The buttons beside Play step through stations.
- Turn the volume knob by dragging horizontally. Click the speaker grille or sliders button for volume, mute and shuffle.
- Shuffle switches stations at the end of a piece. Leave it off to keep one style. The score changes every 128 bars, roughly every four to nine minutes. Sections pick up or drop individual parts while keeping the same key, groove and melodic material.
- Use the clock to pin a time or weather condition, return to Local and Auto, or reduce motion. Local uses the device clock and a fixed dawn and dusk schedule. Auto chooses fictional weather every 12–34 minutes. On portrait screens swipe across the view to see the barista on the left and cat on the right.
- The radio and scene remember preferences in this browser. A new visit starts paused. Device sleep and mobile power management can suspend playback.

The first press of Play loads about 2 MB of instrument recordings from the site. On a slow connection the radio starts with synths and switches new notes to the recordings as they become available. If the download or FLAC decode fails, the synths keep playing.

## Deploy

1. Run `npm test` and `npm run build` in the project directory.
2. Upload the **contents** of `dist/` to a static web host. For a host that builds from source use `npm run build` as the build command and `dist` as the publish directory. There is no server process or database to deploy.
3. Enable HTTPS for the public address. Serve JavaScript modules as JavaScript and `assets/instruments.flac` as `audio/flac`. Keep the relative paths intact. The player uses AudioWorklet on secure origins and has a main-thread fallback for older browsers.
4. Open the deployed URL, start the radio, select another station and test mute and volume. Check that the music keeps playing when you visit another tab.

## Implementation

- `score.js` creates the musical phrases and arrangements. `stations.js` defines station identities. `synth.js` renders stereo PCM with sampled instruments, filtered detuned oscillators, tempo-synced echoes, room reverb and compression. `processor.js` runs it on the audio thread.
- `bank.js` maps the individual sounds in `assets/instruments.flac` to MIDI notes and drum variations. The bank is decoded at 24 kHz independently of the playback device. See [instrument sources and licences](assets/instruments.txt).
- `scene.js` animates the barista, the sleeping cat, pedestrians, stars and steam over the artwork. The visitor’s local time controls the daylight blend and night lighting.
- `patrons.js` combines twelve portraits with palette variations, body proportions and timed walking, conversation, drinking and reading poses. Customers keep their appearance until they leave. `weather.js` paints a moving cloud layer behind rooftops and rain trails on the window.
- `main.js` manages the controls, preferences and audio context.
- The offline tests simulate 36 compositions per station and check the FLAC map, playback rate, sample boundaries and stereo output. They do not require a browser.
- The Jersey 10 and VT323 fonts are bundled with their licences in `assets/`. See [artwork notes](ARTWORK.md) for the original generated scene prompts.
