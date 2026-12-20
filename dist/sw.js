// The first two declarations are refreshed by version-assets.py.
const revision = 'e72a9b5423a979c89521'
const files = {
  "analytics.css?v=a69a590f230e": "sha256-pppZDyMOm6uKkmabuULjyzaoiuCZeiwgaDs1eYCMAdI=",
  "analytics.js?v=50b3ed8f85cd": "sha256-ULPtj4XNteqQYSdnQcmm2/1axFI0axgdJDOBRnDodZk=",
  "app.js?v=2520ab6f3c80": "sha256-JSCrbzyAVUiLUIiA7MsJpVx8GzllAYJDudq0SDNr5bQ=",
  "apple-touch-icon.png": "sha256-Bdbzjy6TF3ssc20Vw+dX3Uu1EM7y3/52HXyC8n+40bU=",
  "art.js?v=6e7236a72fed": "sha256-bnI2py/tqR4JEkV6Uocz6Gb8GvLjW6HRqDhiqKoSIpU=",
  "backups.js?v=4b7b5deebba1": "sha256-S3td7ruh6vC8sPvzZ5WjG5kZGyuPtfxmKnPeT/Dcv24=",
  "boosts.js?v=3d4302f785d1": "sha256-PUMC94XR0efYYh2gVxUa2mU+shJl9pd1btV5zoi+1Is=",
  "goals.js?v=62974d9fd686": "sha256-YpdNn9aGLlczzcucx6qyKDY39MmD/P77inIieflV5/E=",
  "icon-192.png": "sha256-DWNdSE+kRj9xlY+vQ54SFq9vuw+gC2e1O+/Z/l/HaYA=",
  "icon-512.png": "sha256-d9AYo0t/L2esXcMNZ9geXcbKAlF/MjOXvCyrANIjujs=",
  "icon-maskable.png": "sha256-0NCPNlPuShqTrvPER90ztxDEMx2qESpn3eAYbTxSVag=",
  "income.js?v=7313eb4a2d48": "sha256-cxPrSi1IoVTQwzVsHGvRNLZX1nvtzvBb75W4isgv/Go=",
  "index.html": "sha256-QwuU7tvLKqq0htpzcZa48jbkO6TL3bGBTjAKSZ4gCDc=",
  "insights.css?v=33268926d7e2": "sha256-MyaJJtfia/lFhD3o4r8hjsU5SQo2gI6/uWH8pWUdlNs=",
  "insights.js?v=8d1d440d7e34": "sha256-jR1EDX40tvDMyil/fy2buJaXgQvtQ3h+0tqgDq+PhPM=",
  "interface.css?v=e87bf6cdaa09": "sha256-6Hv2zaoJhe8xKqmPgdfHASU64sVCKiq8aQykbjp1dso=",
  "interface.js?v=73e61ce6a24e": "sha256-c+Yc5qJO0VtB+8RwNJSB7wGnZNQzAAfZjE1I8ZcsoFU=",
  "lab.js?v=292438194640": "sha256-KSQ4GUZA25OqGyghDqXjYcd8UBdb+p8nKTvweA8YmOs=",
  "leaderboard.js?v=c6a63e45b15a": "sha256-xqY+RbFacNm92CsyOvVQs3j15mi4GVhno/+H8GdFzYo=",
  "manifest.webmanifest": "sha256-RqYJw/dgrZCEXLJ5IuHDSO25FQp4ePZFr9MtmUBJlJw=",
  "membership.js?v=603768533c8f": "sha256-YDdoUzyPb7vZRqx90dJtSg3UFxg755nCwUwZmk2TW5g=",
  "payouts.js?v=ced0b760d9db": "sha256-ztC3YNnbn5jvnIYYK8xDa86JQsqaSwLObDBZKjptp3U=",
  "player-stats.js?v=4c46ae786da8": "sha256-TEaueG2oOlN2Lp8R6XKVJT5yrcceshkOYoEDpd9geEk=",
  "plots.js?v=618a81ef290b": "sha256-YYqB7ykLvZvwkeZ8m7DdsYK3SLjuZ/goNIiECrwDc4w=",
  "polish.css?v=941ec978f2bb": "sha256-lB7JePK7Hsi5z1ETkmxr9oixk2yoHsATN0UUIDmZKG4=",
  "portfolio.js?v=977aa55db7f4": "sha256-l3qlXbf0VBOIasU2tsY3l62REgmTNYBFlUFDY82DwoA=",
  "pwa.js?v=88c8e1de3a00": "sha256-iMjh3joAnYC00BVyd5yWMSuEWKQvApgZDnHOCWqZon0=",
  "reports.css?v=709d9e942b05": "sha256-cJ2elCsFSX/4i4qxXyUn1mCJWw8e0qs7JrGHEX5r55M=",
  "reports.js?v=0f70cf7f1ffb": "sha256-D3DPfx/7cIF2ZsuC4377LcQPumEhtPtcPKjdZo5y+bM=",
  "scan.js?v=f8e3efbd38b2": "sha256-+OPvvTiykPrgfncGFv4dAhBP031Qh1KR8AZdYovQbFc=",
  "season.css?v=f0dcbc32b3fc": "sha256-8Ny8MrP8c2J7fEZPeU7/yeELLA9LG/mDLgEi86nRqAg=",
  "season.js?v=3b3d03854370": "sha256-Oz0DhUNw170ouXAMgIgvwb/GDJKxjQYxuehdpmFJ6Rk=",
  "style.css?v=4ce1d0168e0d": "sha256-TOHQFo4N/wZZSJ4yQgaDccxK1LwDsv9IdK71ZK/nb3Y="
}

const scope = self.registration.scope
const prefix = 'parcelpilot:' + scope + ':'
const current = prefix + revision
const index = new URL('index.html', scope).href
const assets = new Set(Object.keys(files).map(path => new URL(path, scope).href))

self.addEventListener('install', event => {
  // A failed or mixed-version download must never replace a working release.
  const requests = Object.entries(files).map(([path, integrity]) =>
    new Request(new URL(path, scope), {cache: 'reload', integrity}))
  event.waitUntil(caches.open(current).then(cache => cache.addAll(requests)))
})

// Let existing tabs finish with their original version before switching.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== current)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.hash = ''
  let key = url.href
  if (request.mode === 'navigate') {
    url.search = ''
    if (url.href !== scope && url.href !== index) return
    key = index
  }
  if (!assets.has(key)) return
  event.respondWith(caches.open(current).then(cache => cache.match(key))
    .then(response => response || fetch(request)))
})
