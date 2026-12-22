import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { randomUUID } from 'node:crypto'

const read = name => readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8')
const scripts = [...read('index.html').matchAll(/src="([\w.-]+\.js)\?/g)].map(m => read(m[1]))
const source = scripts.join('\n').split("window.addEventListener('popstate'")[0]
const mac = 'ParcelPilot-Mac.json', phone = 'ParcelPilot-iPhone.txt'
const dbKey = 'parcelpilot-2', undo = 'parcelpilot-before-sync'

function directory() {
  const files = new Map()
  return {
    name: 'Synthetic', files,
    queryPermission: async () => 'granted',
    async getFileHandle(name, options) {
      if (!files.has(name) && !options?.create) throw {name:'NotFoundError'}
      return {
        getFile: async () => new File([files.get(name)??''],name),
        async createWritable() {
          let next
          return {write: async text => {next=text}, close: async () => files.set(name,next)}
        }
      }
    }
  }
}

// Exercise the production sync actions in two isolated browser models. Stub
// only the UI, picker, storage and clock callbacks, using real backup parsing.
function device(folder) {
  const elements = {}, storage = {}, handles = {}
  const element = () => ({addEventListener(){},isConnected:true})
  const modal = elements.modal = {...element(),close(){this.open=false}}
  elements.view = element(); elements.status = element(); elements.driveAlert = element()
  let poll, confirm, shared, html
  const context = {
    File, Blob, crypto:{randomUUID},
    setTimeout(){},clearTimeout(){},setInterval(fn){poll=fn;return 1},
    window:{isSecureContext:true,addEventListener(){},showDirectoryPicker:folder?async()=>folder:undefined},
    navigator:{canShare:()=>true,share:async({files})=>{shared=files[0]}},
    document:{
      body:{classList:{contains:()=>false,remove(){},add(){}}},
      getElementById:id=>elements[id]??null,querySelectorAll:()=>[],addEventListener(){}
    },
    localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v}},
    handle:(value,k)=>value===undefined?handles[k]:handles[k]=value,
    draw:(title,body,_,action)=>{
      html=body
      modal.open=true
      confirm=action
      for(const k of Object.keys(elements))if(!['modal','status','driveAlert'].includes(k))delete elements[k]
      for(const m of body.matchAll(/id="([^"]+)"/g))elements[m[1]]=element()
    }
  }
  const app=runInNewContext(source+`
    show=draw;toast=()=>{};render=()=>{};vaultStore=async(v,k)=>handle(v,k)
    accrue();captureRate();save();driveSync.start()
    ;({open:driveSync.open,db:()=>db,edit:(ab)=>{s.ab=ab;save()},tick:()=>{accrue(Date.now()+1000);save()},
       backup:backupData,block:()=>{storageBlocked=true}})
  `,context)
  return {...app,elements,storage,context,html:()=>html,poll:()=>poll(),confirm:()=>confirm(),
    async connect(){app.open();await elements.driveConnect.onclick();modal.close()},
    async pick(text){
      app.open()
      const picker=elements.driveFile
      picker.files=[new File([text],mac)]
      await picker.onchange()
    },
    async send(){app.open();await elements.driveSend.onclick();return shared}
  }
}

async function pair() {
  const folder=directory(), desktop=device(folder), mobile=device()
  desktop.edit(40)
  await desktop.connect()
  await mobile.pick(folder.files.get(mac))
  assert.match(mobile.html(),/replaces all local players/)
  mobile.confirm()
  assert.equal(mobile.db().users[0].ab,40)
  mobile.edit(77)
  const reply=await mobile.send()
  assert.equal(reply.name,phone)
  assert.equal(reply.type,'text/plain')
  folder.files.set(phone,await reply.text())
  return {folder,desktop,mobile}
}

test('Files round trip updates one player once, preserves rollback and keeps normal backups independent',async()=>{
  const {folder,desktop,mobile}=await pair()
  desktop.tick()
  await desktop.poll()
  assert.equal(desktop.db().users.length,1)
  assert.equal(desktop.db().users[0].ab,77)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,40)
  assert.equal(JSON.parse(desktop.backup()).drive,undefined)
  await desktop.poll()
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,77)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,40)
  await mobile.pick(folder.files.get(mac))
  assert.match(mobile.elements.driveStatus.textContent,/Already up to date/)
  desktop.open()
  desktop.elements.driveUndo.onclick()
  desktop.confirm()
  assert.equal(desktop.db().users[0].ab,40)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,77)
})

test('independent changes pause both writes until explicit review',async()=>{
  const {folder,desktop}=await pair()
  const before=folder.files.get(mac)
  desktop.edit(82)
  await desktop.poll()
  assert.equal(desktop.db().users[0].ab,82)
  assert.equal(folder.files.get(mac),before)
  assert.match(desktop.elements.driveAlert.textContent,/Both copies/)
  desktop.open()
  desktop.elements.driveReview.onclick()
  desktop.elements.keepMac.onclick()
  await desktop.poll()
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,82)
  assert.equal(JSON.parse(folder.files.get(phone)).users[0].ab,77)
})

test('invalid files, blocked storage and failed recovery writes preserve existing players',async()=>{
  const {folder,desktop,mobile}=await pair()
  const stored=desktop.storage[dbKey]
  const valid=folder.files.get(phone)
  for(const bad of ['{',folder.files.get(mac),JSON.stringify({...JSON.parse(valid),users:[]})]){
    folder.files.set(phone,bad)
    await desktop.poll()
    assert.equal(desktop.storage[dbKey],stored)
  }
  folder.files.set(phone,valid)
  desktop.context.localStorage.setItem=()=>{throw Error('full')}
  await desktop.poll()
  assert.equal(desktop.db().users[0].ab,40)
  assert.equal(desktop.storage[dbKey],stored)
  await mobile.pick(valid)
  assert.match(mobile.elements.driveStatus.textContent,/No players changed/)
  desktop.block()
  await desktop.poll()
  assert.equal(desktop.storage[dbKey],stored)
})

test('a pending editor, denied permission and another tab prevent an automatic replacement',async()=>{
  const {folder,desktop}=await pair()
  desktop.elements.modal.open=true
  await desktop.poll()
  assert.equal(desktop.db().users[0].ab,40)
  desktop.elements.modal.close()
  folder.queryPermission=async()=>'denied'
  await desktop.poll()
  assert.match(desktop.elements.driveAlert.textContent,/paused/)
  folder.queryPermission=async()=>'granted'
  desktop.storage[dbKey]='{}'
  await desktop.poll()
  assert.equal(desktop.db().users[0].ab,40)
  assert.equal(desktop.storage[dbKey],'{}')
})

test('an acknowledged reply becomes the parent of the next iPhone edit',async()=>{
  const {folder,desktop,mobile}=await pair()
  await desktop.poll()
  await desktop.poll()
  await mobile.pick(folder.files.get(mac))
  mobile.edit(88)
  folder.files.set(phone,await (await mobile.send()).text())
  await desktop.poll()
  assert.equal(desktop.db().users[0].ab,88)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,77)
})

test('an iPhone can start first and the Mac must review its unrelated copy',async()=>{
  const folder=directory(), desktop=device(folder), mobile=device()
  mobile.edit(93)
  folder.files.set(phone,await (await mobile.send()).text())
  await desktop.connect()
  assert.equal(desktop.db().users[0].ab,0)
  desktop.open()
  desktop.elements.driveReview.onclick()
  desktop.confirm()
  await desktop.poll()
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,93)
})

test('a Shortcut paste uses the same validated review without replacing players on paste',async()=>{
  const folder=directory(), desktop=device(folder), mobile=device()
  desktop.edit(62)
  await desktop.connect()
  mobile.open()
  mobile.elements.drivePaste.onpaste({preventDefault(){}, clipboardData:{getData:()=>folder.files.get(mac)}})
  assert.match(mobile.html(),/62 AB/)
  assert.equal(mobile.db().users[0].ab,0)
  mobile.confirm()
  assert.equal(mobile.db().users[0].ab,62)
})

function changeMac(folder,ab,otherLink=false) {
  const data=JSON.parse(folder.files.get(mac))
  data.users[0].ab=ab
  data.drive.id=randomUUID()
  if(otherLink)data.drive.base=randomUUID()
  folder.files.set(mac,JSON.stringify(data))
  return data
}

test('Check now lets a user review a changed Mac file and recover the browser copy',async()=>{
  const folder=directory(), desktop=device(folder)
  desktop.edit(41)
  await desktop.connect()
  const changed=changeMac(folder,65)
  await desktop.poll()
  desktop.open()
  assert.equal(desktop.elements.driveMacReview.hidden,false)
  await desktop.elements.driveCheck.onclick()
  assert.match(desktop.html(),/65 AB/)
  assert.match(desktop.html(),/41 AB/)
  assert.equal(desktop.db().users[0].ab,41)
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,65)
  await desktop.elements.driveUseFolder.onclick()
  assert.equal(desktop.db().users[0].ab,65)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,41)
  assert.equal(desktop.db().drive.published,changed.drive.id)
  await desktop.poll()
  assert.equal(desktop.elements.driveAlert.hidden,true)
})

test('Reconnect can reuse a different folder link after saving the displaced file for recovery',async()=>{
  const folder=directory(), desktop=device(folder)
  desktop.edit(32)
  await desktop.connect()
  const changed=changeMac(folder,95,true)
  desktop.open()
  await desktop.elements.driveConnect.onclick()
  assert.match(desktop.html(),/95 AB/)
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,95)
  await desktop.elements.driveUseBrowser.onclick()
  await desktop.poll()
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,32)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,95)
  assert.equal(desktop.db().drive.link,changed.drive.base)
})

test('changing a Mac file during review does not replace either copy',async()=>{
  const folder=directory(), desktop=device(folder)
  await desktop.connect()
  changeMac(folder,12)
  desktop.open()
  await desktop.elements.driveCheck.onclick()
  changeMac(folder,33)
  await desktop.elements.driveUseBrowser.onclick()
  assert.match(desktop.elements.driveMacFail.textContent,/changed/i)
  assert.equal(desktop.db().users[0].ab,0)
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,33)
  assert.equal(desktop.storage[undo],undefined)
})

test('manual checks request access and reconnect reports cancellation without losing the link',async()=>{
  const folder=directory(), desktop=device(folder)
  await desktop.connect()
  const link=desktop.db().drive.link
  folder.queryPermission=async()=>'prompt'
  let requests=0
  folder.requestPermission=async({mode})=>{
    assert.equal(mode,'readwrite')
    return ++requests===1?'denied':'granted'
  }
  await desktop.poll()
  assert.equal(requests,0)
  desktop.open()
  await desktop.elements.driveCheck.onclick()
  assert.match(desktop.elements.driveStatus.textContent,/Reconnect folder/)
  await desktop.elements.driveCheck.onclick()
  assert.match(desktop.elements.driveStatus.textContent,/Folder checked/)
  desktop.context.window.showDirectoryPicker=async()=>{throw {name:'AbortError'}}
  await desktop.elements.driveConnect.onclick()
  assert.match(desktop.elements.driveStatus.textContent,/canceled/)
  assert.equal(desktop.db().drive.link,link)
})

test('a failed recovery save or a changed browser copy blocks a Mac conflict resolution',async()=>{
  const folder=directory(), desktop=device(folder)
  await desktop.connect()
  changeMac(folder,26)
  const original=folder.files.get(mac)
  await desktop.poll()
  desktop.open()
  await desktop.elements.driveMacReview.onclick()
  desktop.edit(17)
  await desktop.elements.driveUseFolder.onclick()
  assert.match(desktop.elements.driveMacFail.textContent,/changed/)
  assert.equal(desktop.db().users[0].ab,17)
  desktop.open()
  await desktop.elements.driveCheck.onclick()
  desktop.context.localStorage.setItem=()=>{throw Error('full')}
  for(const button of ['driveUseFolder','driveUseBrowser']){
    await desktop.elements[button].onclick()
    assert.match(desktop.elements.driveMacFail.textContent,/storage/)
    assert.equal(folder.files.get(mac),original)
    assert.equal(desktop.db().users[0].ab,17)
  }
})

test('a save during close queues the next revision without reporting an external change',async()=>{
  const folder=directory(), desktop=device(folder)
  await desktop.connect()
  desktop.edit(24)
  const get=folder.getFileHandle.bind(folder)
  folder.getFileHandle=async(name,options)=>{
    const file=await get(name,options)
    const stream=await file.createWritable()
    file.createWritable=async()=>({...stream,close:async()=>{
      await stream.close()
      desktop.edit(42)
    }})
    return file
  }
  await desktop.poll()
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,24)
  folder.getFileHandle=get
  await desktop.poll()
  assert.equal(JSON.parse(folder.files.get(mac)).users[0].ab,42)
  assert.equal(desktop.elements.driveAlert.hidden,true)
})

test('a pending phone reply cannot immediately replace a chosen Mac file or its recovery copy',async()=>{
  const {folder,desktop}=await pair()
  const changed=changeMac(folder,53)
  const reply=JSON.parse(folder.files.get(phone))
  reply.drive.base=changed.drive.id
  folder.files.set(phone,JSON.stringify(reply))
  desktop.open()
  await desktop.elements.driveCheck.onclick()
  await desktop.elements.driveUseFolder.onclick()
  await desktop.poll()
  assert.equal(desktop.db().users[0].ab,53)
  assert.equal(JSON.parse(desktop.storage[undo]).users[0].ab,40)
  desktop.open()
  assert.equal(desktop.elements.driveReview.hidden,false)
  assert.equal(desktop.elements.driveMacReview.hidden,true)
})
