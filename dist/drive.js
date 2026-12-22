// Each device owns a separate file. An iPhone reply identifies the exact Mac
// revision it started from. Never decide which copy wins by comparing clocks.
const driveSync=(()=>{
 const macName='ParcelPilot-Mac.json',phoneName='ParcelPilot-iPhone.txt'
 const storage='parcelpilot-2',undo='parcelpilot-before-sync',limit=20000000
 const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value)
 const fresh=()=>crypto.randomUUID()
 const state=()=>{
  const d=db.drive
  if(!uuid(d?.id))return null
  if(d.role==='mac'&&uuid(d.link)&&(!d.published||uuid(d.published))&&(!d.seen||uuid(d.seen)))return d
  if(d.role==='phone'&&uuid(d.base))return d
  return null
 }
 let folder,baseline,timer,interval,busy=false,review,macConflict=false,status='',problem=false
 const desktop=()=>typeof window.showDirectoryPicker==='function'&&window.isSecureContext
 const stamp=t=>new Date(t).toLocaleString()
 function report(text,warn=false){
  status=text;problem=warn
  const panel=$('driveStatus'),alert=$('driveAlert')
  if(panel)panel.textContent=text
  if(alert){
   alert.hidden=!warn
   alert.textContent=warn?'iCloud Drive · '+text+' ›':''
  }
  if($('driveReview'))$('driveReview').hidden=!review
  if($('driveMacReview'))$('driveMacReview').hidden=!macConflict
 }
 // Accrual, tab navigation and reopening the PWA are not independent edits.
 // Balance corrections have a reading, event, payout or conversion record.
 function signature(){
  return db.active+'|'+JSON.stringify(db.users.map(({cash,total,stamp,plotTab,memberTab,...profile})=>profile))
 }
 function beforeSave(){
  const d=state()
  if(d&&baseline!==undefined&&signature()!==baseline)d.id=fresh()
 }
 function saved(){
  const d=state()
  if(!d||baseline===undefined)return
  baseline=signature()
  if(d.role==='mac'&&d.id!==d.published)schedule()
 }
 function pack(role,id,base){
  const text=JSON.stringify({app:'ParcelPilot',version:3,created:Date.now(),active:db.active,users:db.users,drive:{role,id,base}})
  if(new Blob([text]).size>limit)throw Error('Too large')
  parseBackup(text)
  return text
 }
 function unpack(text,role){
  if(text.length>limit||new Blob([text]).size>limit)throw Error()
  const info=JSON.parse(text).drive
  if(info?.role!==role||!uuid(info.id)||!uuid(info.base))throw Error()
  const data=parseBackup(text)
  if(!data.created)throw Error()
  return {...data,id:info.id,base:info.base}
 }
 async function readFile(file,role){
  if(file.size>limit)throw Error()
  return unpack(await file.text(),role)
 }
 async function readFolder(handle,name,role){
  let entry
  try{entry=await handle.getFileHandle(name)}
  catch(e){if(e.name==='NotFoundError')return null;throw e}
  const file=await entry.getFile()
  if(role!=='mac')return readFile(file,role)
  if(file.size>limit)throw Error()
  const source=await file.text()
  return {...unpack(source,role),source}
 }
 function decision(d,phone){
  if(!phone||phone.id===d.seen||phone.id===d.id)return 'ignore'
  return phone.base===d.id?'apply':'review'
 }
 function persist(next,replace=false){
  if(storageBlocked||document.body.classList.contains('saveFailed'))throw Error()
  if(replace){
   const prior=backupData()
   parseBackup(prior)
   localStorage.setItem(undo,prior)
  }
  localStorage.setItem(storage,JSON.stringify(next))
  db=next;s=db.users[db.active]
  if(replace){
   page=0
   render(false,false,false)
   queueBackup()
  }
  baseline=state()?signature():undefined
 }
 function accept(data,keep=false){
  const d=state(),mac=d?.role==='mac'
  const drive=mac?{...d,id:keep?fresh():data.id,seen:data.id,last:Date.now()}:
   {role:'phone',id:data.id,base:data.id,last:Date.now()}
  persist(keep?{...db,drive}:{active:data.active,users:data.users,drive},!keep)
  review=null
  report(keep?'Kept this device’s players.':'Loaded all players. Previous copy saved on this device.')
  if(mac)schedule()
 }
 function schedule(){
  clearTimeout(timer)
  timer=setTimeout(check,900)
 }
 function ready(){
  return !modal.open&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')
 }
 function conflict(d,mac){
  return mac&&(d?.role!=='mac'||mac.base!==d.link||![d.id,d.published].includes(mac.id))
 }
 async function check(manual=false){
  const d=state(),handle=folder
  const panel=manual&&$('driveStatus')
  if(busy||document.hidden||modal.open&&$('driveMacFail')){
   if(panel)report('A folder check is already in progress.')
   return
  }
  if(!handle||d?.role!=='mac'||storageBlocked){
   if(panel)report(storageBlocked?'Sync paused. Check browser storage.':'Reconnect your sync folder to check for updates.',true)
   return
  }
  const checking='Checking folder…'
  if(panel)report(checking)
  const id=d.id
  // A local save or another tab may change the revision while Files is reading.
  const current=()=>handle===folder&&state()===d&&id===d.id&&
   JSON.parse(localStorage.getItem(storage))?.drive?.id===id
  busy=true
  try{
   const permission=manual&&handle.requestPermission?'requestPermission':'queryPermission'
   if(await handle[permission]({mode:'readwrite'})!=='granted'){
    report('Sync paused. Reconnect folder and allow read and write access.',true)
    return
   }
   const mac=await readFolder(handle,macName,'mac')
   if(!current())return
   macConflict=!!conflict(d,mac)
   if(macConflict){
    review=null
    report('Mac file changed elsewhere. Review both copies before syncing.',true)
    if(panel?.isConnected&&modal.open)compareMac(handle,mac)
    return
   }
   const phone=await readFolder(handle,phoneName,'phone')
   if(!current())return
   const action=decision(d,phone)
   if(action!=='ignore'){
    if(action==='apply'&&ready()&&baseline===signature()){
     accept(phone)
     return
    }
    review=phone
    report(action==='review'?'Both copies changed. Review before syncing.':'iPhone update ready. Close the editor to sync.',true)
    return
   }
   review=null
   if(!mac||mac.id!==id){
    const text=pack('mac',id,d.link)
    const file=await handle.getFileHandle(macName,{create:true})
    if(!current())return
    const stream=await file.createWritable()
    try{
     await stream.write(text)
     if(!current()){await stream.abort();return}
     const latest=await file.getFile()
     if(latest.size>limit||await latest.text()!==(mac?.source??'')){
      await stream.abort()
      report('Mac file changed during sync. Check now to review it.',true)
      return
     }
     if(!current()){await stream.abort();return}
     await stream.close()
     // A save during close belongs to the next write. Remember this one too.
     if(handle===folder&&state()===d&&id!==d.id&&JSON.parse(localStorage.getItem(storage))?.drive?.id===d.id){
      persist({...db,drive:{...d,published:id}})
      schedule()
      report('Saving newer browser changes…')
      return
     }
    }catch(e){await stream.abort().catch(()=>{});throw e}
   }
   if(!current())return
   if(d.published!==id)persist({...db,drive:{...d,published:id,last:Date.now()}})
   report('Folder checked '+stamp(Date.now())+' · '+handle.name)
  }catch{
   if(handle===folder)report('Sync paused. Check folder access, files and available space.',true)
  }finally{
   busy=false
   if(panel&&status===checking)report('Players changed during the check. Check again.',true)
  }
 }
 function start(){
  const d=state()
  baseline=d?signature():undefined
  if(!interval){
   interval=setInterval(check,30000)
   modal.addEventListener('close',()=>{if(review&&folder&&!modal.open)schedule()})
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
   window.addEventListener('focus',()=>{if(folder&&!busy)schedule()})
  }
  folder=null;review=null;macConflict=false
  if(d?.role!=='mac')return
  if(storageBlocked)return
  vaultStore(undefined,'drive').then(info=>{
   if(state()!==d)return
   if(!info||info.id!==d.link)throw Error()
   folder=info.folder
   check()
  }).catch(()=>report('Reconnect your sync folder.',true))
 }
 async function connect(){
  const panel=$('driveStatus')
  if(busy)return report('A folder check is in progress. Try again when it finishes.')
  if(storageBlocked)return report('Sync paused. Check browser storage.',true)
  if(!desktop())return report('Open ParcelPilot in Chrome or Edge on your Mac to choose a folder.',true)
  clearTimeout(timer)
  busy=true
  try{
   report('Choose a folder in Finder…')
   const handle=await window.showDirectoryPicker({mode:'readwrite',id:'parcelpilot-sync'})
   report('Reading '+handle.name+'…')
   const mac=await readFolder(handle,macName,'mac')
   const d=state()
   if(!panel?.isConnected||!modal.open)return
   if(conflict(d,mac)){
    report('This folder has a different Mac file. Reconnect to review it again.',true)
    compareMac(handle,mac)
    return
   }
   const link=d?.role==='mac'?d.link:fresh()
   const drive=d?.role==='mac'?d:{role:'mac',link,id:fresh()}
   await vaultStore({id:link,folder:handle},'drive')
   if(!panel.isConnected||!modal.open||state()!==d)return
   persist({...db,drive})
   folder=handle;review=null;macConflict=false
   report('Checking folder…')
   modal.close();open()
  }catch(e){
   report(e.name==='AbortError'?'Folder selection canceled. Connection unchanged.':'Could not connect. Check folder access and '+macName+'.',e.name!=='AbortError')
   return
  }finally{busy=false}
  await check(true)
 }
 function disconnect(){
  try{
   const {drive,...rest}=db
   persist(rest)
   clearTimeout(timer)
   folder=null;review=null;macConflict=false
   vaultStore(null,'drive').catch(()=>{})
   report('Disconnected. Files remain in iCloud Drive.')
   modal.close();open()
  }catch{report('Could not disconnect. Check browser storage.',true)}
 }
 function summary(data){
  return data.users.map((u,i)=>row(esc(u.name)+(i===data.active?' · active':''),
   fmt(u.c+u.r+u.e+u.l)+' parcels · '+fmt(u.ab)+' AB')).join('')
 }
 function compareMac(handle,mac){
  const d=state(),id=d?.id,stored=localStorage.getItem(storage),profile=signature()
  show('Review Mac file','<h3>Folder · '+esc(handle.name)+'</h3><p>'+stamp(mac.created)+'</p>'+summary(mac)+
   '<h3>This browser</h3>'+summary(db)+
   '<p>Choose which copy to keep. It replaces all players, history and settings in the other copy. You can recover the previous copy from iCloud Drive sync.</p>'+
   button('allBackup',icon('save')+'Download current players first','settingsRow')+
   '<p id="driveMacFail" role="alert"></p>'+
   '<button type="button" id="driveUseFolder" class="primary wide">Use folder copy</button>'+
   '<button type="button" id="driveUseBrowser" class="soft wide">Use browser copy</button>',null,null,'driveSheet')
  const fail=$('driveMacFail')
  const choose=async keepBrowser=>{
   if(busy)return
   busy=true
   fail.textContent='Checking copies…'
   try{
    const current=()=>fail.isConnected&&modal.open&&state()===d&&state()?.id===id&&
     localStorage.getItem(storage)===stored&&signature()===profile
    const phone=await readFolder(handle,phoneName,'phone')
    const latest=await readFolder(handle,macName,'mac')
    if(!current()||latest?.source!==mac.source){
     fail.textContent='A copy changed. Go back and review both copies again.'
     return
    }
    const drive={role:'mac',link:mac.base,published:mac.id,id:keepBrowser?fresh():mac.id,last:Date.now()}
    if(d?.link===mac.base&&d.seen)drive.seen=d.seen
    // An existing phone reply must not immediately replace the user's choice
    // and the just-saved recovery snapshot. Require separate review.
    if(decision(drive,phone)==='apply')drive.id=fresh()
    if(keepBrowser){
     pack('mac',drive.id,drive.link)
     const prior=JSON.stringify({app:'ParcelPilot',version:3,created:mac.created,active:mac.active,users:mac.users})
     parseBackup(prior)
     localStorage.setItem(undo,prior)
    }
    if(handle!==folder)await vaultStore({id:mac.base,folder:handle},'drive')
    if(!current()){
     fail.textContent='Browser data changed. Go back and review both copies again.'
     return
    }
    if(keepBrowser)persist({...db,drive})
    else persist({active:mac.active,users:mac.users,drive},true)
    folder=handle;review=null;macConflict=false
    report(keepBrowser?'Browser copy queued for sync.':'Loaded the folder copy.')
    modal.close()
    toast(keepBrowser?'Kept browser players':'Loaded folder players')
   }catch{
    fail.textContent='Could not save the selection. Check folder access and available browser storage.'
    return
   }finally{busy=false}
   await check()
  }
  $('driveUseFolder').onclick=()=>choose(false)
  $('driveUseBrowser').onclick=()=>choose(true)
 }
 function compare(data,recover=false){
  const mac=state()?.role==='mac',id=state()?.id
  const from=recover?'Previous local':mac?'iPhone':'Mac'
  const take=()=>{
   try{
    if(state()?.id!==id||(!recover&&mac&&data.id!==review?.id))throw Error()
    if(recover){
     const drive=state()?{...state(),id:fresh()}:undefined
     persist({active:data.active,users:data.users,drive},true)
     if(mac)schedule()
    }else accept(data)
    modal.close()
    toast(recover?'Previous copy restored':'Players updated')
   }catch{$('driveFail').textContent='Could not apply this copy. Check available space and reopen sync.'}
  }
  const conflict=!recover&&(mac||state()&&state().id!==state().base&&state().id!==data.id)
  show('Review players','<p>'+from+' · '+stamp(data.created)+'</p>'+summary(data)+
   '<h3>On this device</h3>'+summary(db)+
   '<p>'+(conflict?'<b>Both copies may contain changes.</b> ':'')+'Using this copy replaces all local players, history and settings. You can recover the previous copy in iCloud Drive sync.</p>'+
   button('allBackup',icon('save')+'Download current players first','settingsRow')+
   (mac&&!recover?'<button type="button" id="keepMac" class="soft wide">Keep Mac players instead</button>':'')+
   '<p id="driveFail" role="alert"></p>','Use '+from+' copy',()=>{take();return false},'driveSheet')
  if($('keepMac'))$('keepMac').onclick=()=>{
   try{
    if(state()?.id!==id||data.id!==review?.id)throw Error()
    accept(data,true);modal.close();toast('Kept Mac players')
   }catch{$('driveFail').textContent='Reopen sync to review the latest copy.'}
  }
 }
 function receive(data){
  const d=state()
  if(data.id!==d?.id)return compare(data)
  // The Mac published our last reply. Use it as the parent of the next one.
  persist({...db,drive:{...d,base:data.id,last:Date.now()}})
  report('Already up to date.')
 }
 async function send(download=false){
  try{
   if(storageBlocked||state()?.role==='mac')throw Error()
   // A phone can also be the first device. An unpaired file always needs review.
   if(!state())persist({...db,drive:{role:'phone',id:fresh(),base:fresh()}})
   const d=state()
   accrue()
   const text=pack('phone',d.id,d.base)
   const file=new File([text],phoneName,{type:'text/plain'})
   if(!download&&navigator.share&&navigator.canShare?.({files:[file]})){
    await navigator.share({files:[file]})
    report('Check Files for '+phoneName+'. Wait for the Mac to pick it up.')
   }else{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download=phoneName
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    report('Move the download to the same iCloud folder and replace '+phoneName+'.')
   }
  }catch(e){if(e.name!=='AbortError')report('Could not share. Check storage and use Download instead.')}
 }
 function open(){
  const d=state(),mac=d?.role==='mac'
  const mode=mac||(!d&&desktop())
  const description=mode?
   '<p>Choose a private iCloud Drive folder in Finder. Keep ParcelPilot open to write <b>'+macName+'</b> and check for iPhone changes every 30 seconds.</p>':
   '<p>Open <b>'+macName+'</b> from your iCloud Drive folder before editing. After editing, save <b>'+phoneName+'</b> in the same folder and choose Replace.</p>'
  const controls=mode?
   '<button type="button" id="driveMacReview" class="soft wide" hidden>Review Mac file</button>'+
   '<button type="button" id="driveConnect" class="'+(mac?'soft':'primary')+' wide">'+(mac?'Reconnect folder':'Choose iCloud Drive folder')+'</button>'+
   (mac?'<button type="button" id="driveCheck" class="primary wide">Check now</button><button type="button" id="driveReview" class="soft wide" hidden>Review iPhone update</button>':''):
   '<label class="driveOpen primary wide">'+icon('load')+'Open from Files<input type="file" id="driveFile"></label>'+
   '<button type="button" id="driveSend" class="soft wide">'+icon('save')+'Save to Files</button><button type="button" id="driveDownload" class="settingsRow">Download instead</button>'+
   '<details class="fold"><summary>Use Apple Shortcuts</summary><p>In Shortcuts, create “ParcelPilot Read” with Get File from Folder for '+macName+', Get Text from Input, then Copy to Clipboard. Run it and paste below.</p>'+
   '<a href="shortcuts://run-shortcut?name=ParcelPilot%20Read">Run ParcelPilot Read</a><label>Paste Mac copy<textarea id="drivePaste" rows="2" autocomplete="off" spellcheck="false"></textarea></label>'+
   '<p>To save faster, create a shortcut that receives Files from the Share Sheet and uses Save File in this folder. Turn off Ask Where to Save and enable overwriting. Choose it after tapping Save to Files.</p></details>'
  let prior
  try{const text=localStorage.getItem(undo);if(text)prior=parseBackup(text)}catch{}
  show('iCloud Drive sync','<div class="backupPanel"><b>'+(mac?esc(folder?.name||'Mac folder'):d?'iPhone':'Set up sync')+'</b><p id="driveStatus" role="status"></p></div>'+
   description+controls+'<small>All players and history are saved as unencrypted files. Only use a private folder. iCloud may take time to deliver changes.</small>'+
   (prior?'<button type="button" id="driveUndo" class="settingsRow">Recover previous local copy</button>':'')+
   (d?'<button type="button" id="driveStop" class="settingsRow">Disconnect this device</button>':''),null,null,'driveSheet')
  report(status||(d?.last?'Last update '+stamp(d.last):mode?'Use Chrome or Edge on your Mac.':'Start on your Mac in Chrome or Edge.'),problem)
  if($('driveConnect'))$('driveConnect').onclick=connect
  if($('driveCheck'))$('driveCheck').onclick=()=>check(true)
  if($('driveMacReview'))$('driveMacReview').onclick=()=>check(true)
  if($('driveReview'))$('driveReview').onclick=()=>{if(review)compare(review)}
  if($('driveStop'))$('driveStop').onclick=disconnect
  if($('driveUndo'))$('driveUndo').onclick=()=>compare(prior,true)
  if($('driveSend'))$('driveSend').onclick=()=>send()
  if($('driveDownload'))$('driveDownload').onclick=()=>send(true)
  const picker=$('driveFile')
  const invalid=()=>report('Choose a valid '+macName+' under 20 MB. No players changed.')
  if(picker)picker.onchange=async()=>{
   const file=picker.files[0]
   if(!file)return
   try{
    const data=await readFile(file,'mac')
    if(picker.isConnected&&modal.open&&picker.files[0]===file){
     picker.value=''
     receive(data)
    }
   }catch{picker.value='';invalid()}
  }
  if($('drivePaste'))$('drivePaste').onpaste=e=>{
   e.preventDefault()
   try{receive(unpack(e.clipboardData.getData('text/plain').trim(),'mac'))}catch{invalid()}
  }
 }
 return {start,beforeSave,saved,open}
})()
