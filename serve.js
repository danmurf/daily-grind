import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.flac': 'audio/flac',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.replace(/^\//, '') || 'index.html'
  try {
    if (!/^(?:assets\/)?[\w.-]+$/.test(path) || !types[extname(path)]) throw Error()
    const body = await readFile(path)
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-cache' })
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('Daily Grind at http://127.0.0.1:' + port))
