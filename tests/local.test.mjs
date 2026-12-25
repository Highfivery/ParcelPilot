import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { serve } from '../scripts/dev.mjs'

const asset = name => readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8')
const html = asset('index.html')
const scripts = [...html.matchAll(/src="([\w.-]+\.js)\?/g)].map(m => m[1])
const styles = [...html.matchAll(/href="([\w.-]+\.css)\?/g)].map(m => m[1])

function request(url, method = 'GET', host = 'localhost:3000', clients = new Set()) {
  const res = Object.assign(new EventEmitter(), {
    setHeader() {},
    writeHead(status, headers) { Object.assign(this, {status, headers}); return this },
    write(body) { this.body = body },
    end(body) { this.body = body }
  })
  serve({method, url, headers: {host}}, res, clients)
  return res
}

test('development response adds reload only to served HTML and keeps every asset intact', () => {
  assert.equal(request('/').body.replace(/<script id="dev-reload">[^]*?<\/script>/, ''), html)
  for (const name of [...scripts, ...styles]) {
    assert.equal(request('/' + name + '?v=test').body, asset(name))
  }
  const clients = new Set()
  const stream = request('/__reload', 'GET', 'localhost:3000', clients)
  assert.equal(clients.size, 1)
  stream.emit('close')
  assert.equal(clients.size, 0)
  assert.match(request('/manifest.webmanifest').headers['Content-Type'], /^application\/manifest\+json/)
  assert.equal(request('/icon-192.png').body.readUInt32BE(16), 192)
  assert.equal(request('/screenshot.png').status, 404)
})

test('development server rejects private paths, unexpected hosts and writes', () => {
  for (const path of ['/.git/config', '/.openai/hosting.json', '/../app.js', '/%2e%2e/app.js',
    '/backups/profile.json', '/test-model.cjs', '//app.js', '/scripts/dev.mjs']) {
    assert.equal(request(path).status, 404)
  }
  assert.equal(request('/', 'GET', 'outside.invalid').status, 403)
  assert.equal(request('/', 'POST').status, 405)
})

// Use the real browser load order and startup logic with isolated storage.
// Stop before event registration and initial rendering, as in test-model.cjs.
const source = scripts.map(asset).join('\n')
const stop = source.indexOf("window.addEventListener('popstate'")
assert.ok(stop > 0)
function model(values, code) {
  const context = {
    document: {getElementById: () => ({addEventListener(){}}), querySelectorAll: () => [], addEventListener(){}},
    localStorage: {getItem: k => values[k] ?? null, setItem: () => assert.fail('Unexpected write')},
    location: {hash: ''},
    history: {pushState: (_, __, hash) => { context.location.hash = hash }}
  }
  return runInNewContext(source.slice(0, stop) + '\n' + code, context)
}

test('current storage wins over legacy, corrupt storage stays protected', () => {
  const old = {'pilot-v1': JSON.stringify({name:'Legacy', ab:42})}
  assert.equal(model(old, 's.name + s.ab'), 'Legacy42')
  const saved = {users:[{name:'One',logs:[]},{name:'Two',logs:[]}],active:1}
  assert.equal(model({...old,'parcelpilot-2':JSON.stringify(saved)}, 's.name'), 'Two')
  assert.equal(model({...old,'parcelpilot-2':'{'}, 'storageBlocked'), true)
})

test('all 19 deep links round-trip through readRoute and syncRoute', () => {
  const routes = 'overview plan packs purchases tiers withdrawals income activity subscriptions plots performance today challenges reports health events renewals leaderboard investments'.split(' ')
  const result = model({}, `
    document.querySelector = () => ({textContent:'Test'})
    JSON.stringify(${JSON.stringify(routes)}.map(key => {
      location.hash = '#' + key
      readRoute()
      location.hash = '#other'
      syncRoute()
      return location.hash.slice(1)
    }))
  `)
  assert.deepEqual(JSON.parse(result), routes)
})

test('fresh installs start with one blank player and no account history', () => {
  const first = JSON.parse(model({}, 'JSON.stringify(db)'))
  assert.equal(first.active, 0)
  assert.equal(first.users.length, 1)
  const player = first.users[0]
  assert.equal(player.name, 'Player 1')
  for (const field of ['c','r','e','l','b','ab','d','cash','total']) assert.equal(player[field], 0)
  for (const field of ['logs','boosts','readings','checks','rivals','income','assets','payouts']) {
    assert.deepEqual(player[field] ?? [], [])
  }
})
