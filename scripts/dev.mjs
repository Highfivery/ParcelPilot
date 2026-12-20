import { createServer } from 'node:http'
import { lstatSync, readFileSync, watch } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = new URL('../dist/', import.meta.url)
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', webmanifest: 'application/manifest+json' }
const reload = `<script id="dev-reload">
  const changes = new EventSource('/__reload')
  changes.onmessage = () => location.reload()
  window.addEventListener('pagehide', () => changes.close())
</script>`

// Only serve top-level application assets. Never serve the repository or backups.
export function serve(req, res, clients) {
  const { method, url, headers } = req
  res.setHeader('Cache-Control', 'no-store')
  if (!['localhost:3000', '127.0.0.1:3000'].includes(headers.host)) {
    return res.writeHead(403).end()
  }
  if (!['GET', 'HEAD'].includes(method)) return res.writeHead(405).end()
  const path = url.split('?')[0]
  if (path === '/__reload' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    res.write(': connected\n\n')
    clients.add(res)
    res.on('close', () => clients.delete(res))
    return
  }
  const name = path === '/' ? 'index.html' : path.slice(1)
  const match = /^([a-z0-9_-]+)\.(html|js|css|webmanifest)$/.exec(name)
  const icon = /^(icon-192|icon-512|icon-maskable|apple-touch-icon)\.png$/.test(name)
  if ((!match && !icon) || !path.startsWith('/')) return res.writeHead(404).end()
  let body
  try {
    const file = new URL(name, root)
    if (!lstatSync(file).isFile()) return res.writeHead(404).end()
    body = readFileSync(file, icon ? null : 'utf8')
  } catch {
    return res.writeHead(404).end()
  }
  if (name === 'index.html') body = body.replace('</body>', reload + '</body>')
  res.writeHead(200, { 'Content-Type': icon ? 'image/png' : types[match[2]] + '; charset=utf-8' })
  res.end(method === 'HEAD' ? undefined : body)
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const clients = new Set()
  const server = createServer((req, res) => serve(req, res, clients))
  server.on('error', err => {
    console.error('Could not start ParcelPilot:', err.message)
    process.exitCode = 1
  })
  server.listen(3000, '127.0.0.1', () => {
    let timer
    watch(root, () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        for (const res of clients) res.write('data: reload\n\n')
      }, 150)
    })
    console.log('ParcelPilot running at http://localhost:3000  (Control-C to stop)')
  })
}
