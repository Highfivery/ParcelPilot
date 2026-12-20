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
 let folder,baseline,timer,interval,busy=false,review,status='',problem=false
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
  return readFile(await entry.getFile(),role)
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
 async function check(){
  const d=state(),handle=folder
  if(!handle||d?.role!=='mac'||busy||storageBlocked||document.hidden)return
  const id=d.id
  // A local save or another tab may change the revision while Files is reading.
  const current=()=>handle===folder&&state()===d&&id===d.id&&
   JSON.parse(localStorage.getItem(storage))?.drive?.id===id
  busy=true
  try{
   if(await handle.queryPermission({mode:'readwrite'})!=='granted')throw Error()
   const phone=await readFolder(handle,phoneName,'phone')
   const mac=await readFolder(handle,macName,'mac')
   if(!current())return
   if(mac&&(mac.base!==d.link||mac.id!==d.published&&mac.id!==id)){
    report('Mac file changed elsewhere. Choose a separate folder.',true)
    return
   }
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
     await stream.close()
    }catch(e){await stream.abort().catch(()=>{});throw e}
   }
   if(!current())return
   if(d.published!==id)persist({...db,drive:{...d,published:id,last:Date.now()}})
   report('Folder checked '+stamp(Date.now())+' · '+handle.name)
  }catch{
   if(handle===folder)report('Sync paused. Check folder access, files and available space.',true)
  }finally{busy=false}
 }
 function start(){
  const d=state()
  baseline=d?signature():undefined
  if(!interval){
   interval=setInterval(check,30000)
   modal.addEventListener('close',()=>{if(review&&folder&&!modal.open)schedule()})
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
   window.addEventListener('focus',()=>{if(folder)schedule()})
  }
  if(d?.role!=='mac'){folder=null;review=null;return}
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
  try{
   if(storageBlocked)throw Error()
   const handle=await window.showDirectoryPicker({mode:'readwrite',id:'parcelpilot-sync'})
   const mac=await readFolder(handle,macName,'mac')
   const d=state()
   if(!panel?.isConnected||!modal.open)return
   if(mac&&(!d||d.role!=='mac'||mac.base!==d.link||![d.id,d.published].includes(mac.id))){
    report('This folder already has a Mac file. Choose a new folder to preserve it.',true)
    return
   }
   const link=d?.role==='mac'?d.link:fresh()
   const drive=d?.role==='mac'?d:{role:'mac',link,id:fresh()}
   await vaultStore({id:link,folder:handle},'drive')
   if(!panel.isConnected||!modal.open||state()!==d)return
   persist({...db,drive})
   folder=handle;review=null
   report('Checking folder…')
   modal.close();open()
   await check()
  }catch(e){if(e.name!=='AbortError')report('Could not connect. Choose a writable private folder.',true)}
 }
 function disconnect(){
  try{
   const {drive,...rest}=db
   persist(rest)
   clearTimeout(timer)
   folder=null;review=null
   vaultStore(null,'drive').catch(()=>{})
   report('Disconnected. Files remain in iCloud Drive.')
   modal.close();open()
  }catch{report('Could not disconnect. Check browser storage.',true)}
 }
 function summary(data){
  return data.users.map((u,i)=>row(esc(u.name)+(i===data.active?' · active':''),
   fmt(u.c+u.r+u.e+u.l)+' parcels · '+fmt(u.ab)+' AB')).join('')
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
  if($('driveCheck'))$('driveCheck').onclick=()=>{if(!folder)return report('Reconnect your sync folder.',true);if(!busy){report('Checking folder…');check()}}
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
