import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync, readdirSync, lstatSync } from 'node:fs'
import { extname } from 'node:path'

const port = 37853
const mime = {
  '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp',
}

// Load only the game into memory. Never pass request paths to the filesystem.
const files = new Map()
const dist = new URL('./dist/', import.meta.url)
if (!lstatSync(dist).isDirectory()) throw Error('Keep the dist folder beside play.mjs.')
function include(path) {
  const file = new URL(path, dist)
  if (!lstatSync(file).isFile()) throw Error('Expected a regular game file.')
  files.set('/' + path, { data: readFileSync(file), type: mime[extname(path)] })
}
include('index.html')
include('licenses.txt')
include('Coolship.mp4')
include('tour.mp3')
for (const sub of ['materials/', 'assets/']) {
  const folder = new URL(sub, dist)
  if (!lstatSync(folder).isDirectory()) throw Error('Missing game folders. Extract the full zip again.')
  for (const filename of readdirSync(folder)) {
    if (/^[A-Za-z0-9_-]+\.(?:js|css|woff2?|jpg|png)$/.test(filename)) include(sub + filename)
  }
}
files.set('/', files.get('/index.html'))

// Only listen on private IPv4 addresses, and only serve neighbors on that subnet.
const number = ip => ip.split('.').reduce((n, part) => (n << 8) | Number(part), 0)
const local = /^10\.|^192\.168\.|^172\.(?:1[6-9]|2[0-9]|3[0-1])\./
const devices = []
for (const [device, addresses] of Object.entries(networkInterfaces())) {
  for (const {address, netmask, internal} of addresses) {
    if (!internal && local.test(address)) devices.push({device, address, netmask})
  }
}
if (!devices.length) {
  console.error('Connect this computer to a private Wi-Fi network and try again.')
  process.exit(1)
}
console.log('Coolship  |  Wi-Fi playtest\n')
console.log('On your phone, join the same network and open the address for your Wi-Fi adapter in Safari.')
console.log('People on that network can also play while this window stays open. Press Ctrl+C to stop.\n')
for (const {device, address, netmask} of devices) {
  const host = address + ':' + port
  const server = createServer((req, res) => {
    if (req.headers.host !== host || ((number(req.socket.remoteAddress) ^ number(address)) & number(netmask)) !== 0) {
      res.writeHead(403).end()
      return
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    const file = files.get(req.url.split('?')[0])
    if (!file) {
      res.writeHead(404).end()
      return
    }
    const total = file.data.length
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
    const first = range ? Number(range[1]) : 0
    const last = range?.[2] ? Math.min(total-1, Number(range[2])) : total-1
    if(first > last) {
      res.writeHead(416, {'Content-Range': 'bytes */'+total}).end()
      return
    }
    if(range)res.setHeader('Content-Range', 'bytes '+first+'-'+last+'/'+total)
    res.writeHead(range ? 206 : 200, {
      'Accept-Ranges': 'bytes', 'Content-Type': file.type, 'Content-Length': last-first+1, 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
    })
    res.end(req.method === 'HEAD' ? undefined : file.data.subarray(first, last+1))
  })
  server.on('error', err => console.error(device, err.message))
  server.listen(port, address, () => console.log(device + '   http://' + host + '/'))
}
