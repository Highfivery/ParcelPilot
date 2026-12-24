import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'

const dist = new URL('../dist/', import.meta.url)
const read = name => readFileSync(new URL(name, dist))
const scope = 'https://example.org/ParcelPilot/'
const absolute = path => new URL(path, scope).href

test('standalone app launches inside its project path with correctly sized icons', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.display, 'standalone')
  for (const field of ['id', 'start_url', 'scope']) assert.equal(absolute(manifest[field]), scope)
  const html = read('index.html').toString()
  assert.match(html, /rel="manifest" href="manifest.webmanifest"/)
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png"/)
  assert.match(html, /<script defer src="pwa.js\?v=/)
  const icons = manifest.icons
  assert.deepEqual(icons.map(i => i.sizes), ['192x192', '512x512', '512x512'])
  assert.equal(icons[2].purpose, 'maskable')
  for (const icon of [...icons, {src:'apple-touch-icon.png', sizes:'180x180'}]) {
    const png = read(icon.src)
    assert.equal(png.subarray(1,4).toString(), 'PNG')
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), icon.sizes)
  }
})

function worker(fail = false) {
  const handlers = {}, entries = new Map(), removed = []
  let active, claimed = false, activatedEarly = false
  const self = {
    registration: {scope},
    skipWaiting() {
      assert.ok(entries.has(absolute('index.html')))
      activatedEarly = true
    },
    clients: {claim() { claimed = true }},
    addEventListener(type, fn) { handlers[type] = fn }
  }
  const caches = {
    keys: async () => [active, 'parcelpilot:' + scope + ':old', 'parcelpilot:' + absolute('../other/') + ':v1', 'other-app'],
    delete: name => removed.push(name),
    async open(name) {
      active = name
      return {
        async addAll(requests) {
          if (fail) throw new Error('Asset unavailable')
          for (const req of requests) {
            assert.equal(req.cache, 'reload')
            assert.ok(req.url.startsWith(scope))
            const path = req.url.slice(scope.length).split('?')[0]
            assert.equal(req.integrity, 'sha256-' + createHash('sha256').update(read(path)).digest('base64'))
            entries.set(req.url, path)
          }
        },
        match: key => entries.get(key)
      }
    }
  }
  runInNewContext(read('sw.js').toString(), {
    self, caches, URL, Request, fetch: () => { throw new Error('Offline') }
  })
  function dispatch(type, request) {
    let result
    const receive = promise => { result = promise }
    handlers[type]({waitUntil: receive, respondWith: receive, request})
    return result
  }
  const request = (path, mode = 'navigate', method = 'GET') =>
    dispatch('fetch', {url:absolute(path), mode, method})
  return {dispatch, request, entries, removed, claimed: () => claimed, activatedEarly: () => activatedEarly}
}

test('offline navigation and every shell asset work without network access', async () => {
  const sw = worker()
  await sw.dispatch('install')
  assert.equal(sw.activatedEarly(), true)
  await sw.dispatch('activate')
  assert.ok(sw.claimed())
  assert.deepEqual(sw.removed, ['parcelpilot:' + scope + ':old'])
  for (const url of ['', '#reports', 'index.html?source=home#plan']) {
    assert.equal(await sw.request(url), 'index.html')
  }
  const files = readdirSync(dist).filter(f => !f.startsWith('.') && !['sw.js','update.html'].includes(f))
  assert.equal(sw.request('update.html'), undefined)
  assert.deepEqual([...sw.entries.values()].sort(), files.sort())
  for (const [url, name] of sw.entries) assert.equal(await sw.request(url, 'cors'), name)
  for (const path of ['../', 'private.json', 'https://example.com/', 'sw.js']) {
    assert.equal(sw.request(path), undefined)
  }
  assert.equal(sw.request('app.js?v=unknown', 'cors'), undefined)
  assert.equal(sw.request('', 'navigate', 'POST'), undefined)
})

test('an incomplete download rejects installation without claiming clients or deleting caches', async () => {
  const sw = worker(true)
  await assert.rejects(sw.dispatch('install'), /Asset unavailable/)
  assert.equal(sw.activatedEarly(), false)
  assert.equal(sw.claimed(), false)
  assert.deepEqual(sw.removed, [])
})

test('installation uses a single native prompt, provides fallback instructions and skips dev caching', async () => {
  const events = {}
  let prompts = 0, registrations = 0, instructions = '', standalone = false
  const context = {
    window: {addEventListener: (name, fn) => { events[name] = fn }},
    document: {getElementById: () => null, querySelector: () => null, addEventListener(){}},
    navigator: {serviceWorker: {addEventListener(){}, async register(url) {
      assert.equal(absolute(url), absolute('sw.js'))
      registrations++
    }}},
    location: {href:scope}, URL, matchMedia: () => ({matches:standalone}),
    icon: () => '', button: (_, text) => text, show: (_, html) => { instructions = html }
  }
  const load = () => runInNewContext(read('pwa.js').toString() + '\nparcelInstall', {...context})
  const app = load()
  assert.match(app.settings(), /Install ParcelPilot/)
  events.beforeinstallprompt({preventDefault(){}, prompt(){ prompts++ }})
  await app.prompt()
  await app.prompt()
  assert.equal(prompts, 1)
  assert.match(instructions, /Add to Home Screen/)
  events.appinstalled()
  assert.doesNotMatch(app.settings(), /Install ParcelPilot/)
  standalone = true
  context.document.getElementById = () => ({})
  assert.doesNotMatch(load().settings(), /Install ParcelPilot/)
  assert.equal(registrations, 1)
})

test('updated tabs offer a reload without interrupting edits or reloading a failed save',async()=>{
  const events={}, notice={hidden:true}
  let reloads=0, failed=false, checks=0, now=0
  const listen=(name,fn)=>{events[name]=fn}
  const serviceWorker={controller:null,addEventListener:listen,register:async()=>({
    update:async()=>{checks++;throw Error('offline')}
  })}
  const document={
    addEventListener:listen, getElementById:id=>id==='updateApp'?notice:null,
    body:{classList:{contains:()=>failed}}
  }
  runInNewContext(read('pwa.js').toString(),{
    document,window:{addEventListener:listen},navigator:{serviceWorker},
    location:{reload(){reloads++}},Date:{now:()=>now}
  })
  await new Promise(resolve=>setImmediate(resolve))
  serviceWorker.controller={}
  events.controllerchange()
  assert.equal(notice.hidden,true)
  now=61000
  events.visibilitychange()
  events.visibilitychange()
  assert.equal(checks,1)
  serviceWorker.controller={}
  events.controllerchange()
  assert.equal(notice.hidden,false)
  assert.equal(reloads,0)
  failed=true
  notice.onclick()
  assert.equal(reloads,0)
  failed=false
  notice.onclick()
  assert.equal(reloads,1)
})

test('the update link waits for activation and offers a retry on a failed install',async()=>{
  const script=read('update.html').toString().match(/<script>([^]*?)<\/script>/)[1]
  for(const state of ['activated','redundant']){
    const progress={}, openApp={hidden:false,href:'./'}
    let change
    const installing={state:'installing',addEventListener(type,fn){change=fn}}
    const serviceWorker={register:async()=>({installing,active:{state:'activated'}})}
    runInNewContext(script,{
      navigator:{serviceWorker},setTimeout(){},
      document:{getElementById:id=>({progress,openApp})[id]}
    })
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(openApp.hidden,true)
    installing.state=state
    change()
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(openApp.hidden,false)
    assert.equal(openApp.href,state==='activated'?'./':'./update.html')
    assert.match(progress.textContent,state==='activated'?/up to date/:/try again/)
  }
})
