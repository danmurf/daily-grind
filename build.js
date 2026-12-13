import { cp, mkdir } from 'node:fs/promises'

const files = [
  'index.html',
  'style.css',
  'main.js',
  'processor.js',
  'scene.js',
  'patrons.js',
  'weather.js',
  'score.js',
  'stations.js',
  'synth.js',
  'bank.js',
  'assets',
]
await mkdir('dist', { recursive: true })
for (const name of files) await cp(name, 'dist/' + name, { recursive: true })
console.log('Static site ready in dist/')
