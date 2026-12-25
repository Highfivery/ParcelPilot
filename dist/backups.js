'use strict'
const validStamp=t=>Number.isSafeInteger(t)&&t>0&&t<1e14?t:undefined
function validDateKey(d){
 return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(dayNo(d))&&dateKey(dayNo(d))===d
}
function readPlayer(u){
 const m=make('')
 if(typeof u.name!=='string'||!u.name.trim()||u.name.length>32||!Array.isArray(u.logs))throw Error()
 u={plots:0,stamps:0,...u}
 for(const [k,limit] of Object.entries({c:1e7,r:1e7,e:1e7,l:1e7,b:1e7,ab:1e8,d:1e7,daily:1e7,cash:1e7,total:1e7,baseline:1e7,period:3,goal:5,h:24,srb:730,cost:1e6,pack:1e7,mode:3,horizon:10,target:1e5,plots:1e7,stamps:1e7})){
 if(!Number.isFinite(u[k])||u[k]<0||u[k]>limit||(!['cash','total','baseline','target','cost','h'].includes(k)&&!Number.isInteger(u[k])))throw Error()
 m[k]=u[k]
 }
 if(!u.cost||!u.pack||!u.target||![1,3,5,10].includes(u.horizon)||!['Light','Auto','Dark'].includes(u.theme))throw Error()
 if(Array.isArray(u.chartLines))m.chartLines=seriesDefs.map((_,i)=>i).filter(i=>u.chartLines.includes(i))
 m.name=u.name;m.theme=u.theme;m.motion=!!u.motion
 m.logs=u.logs.map(({date,at,price,ab,note,club,plan,season,passKind})=>{
 if(!validDateKey(date)||typeof note!=='string'||!Number.isFinite(price)||price<=0||!Number.isInteger(ab)||ab<0)throw Error()
 return {date,at:validStamp(at),price,ab,note,...(club===1&&seasonValid(season)?{season,passKind:passKind==='once'?'once':'monthly'}:{}),plan:readPlan(plan),club:[0,1].includes(club)?club:undefined}
 })
 const months=m.logs.filter(r=>r.season).map(r=>r.season)
 if(new Set(months).size!==months.length)throw Error()
 m.checks=(u.checks||[]).map(({date,balance,used,at})=>{
 if(!validDateKey(date)||!Number.isInteger(balance)||balance<0||!Number.isInteger(used)||used<0)throw Error()
 return {date,balance,used,at:Number.isSafeInteger(at)&&at>0&&at<1e14?at:undefined}
 }).sort((a,b)=>a.date.localeCompare(b.date))
 if(new Set(m.checks.map(r=>r.date)).size!==m.checks.length)throw Error()
 if([0,1,2].includes(u.windowIndex))m.windowIndex=u.windowIndex
 if(Number.isInteger(u.plotQty)&&u.plotQty>=0&&u.plotQty<=1e7)m.plotQty=u.plotQty
 if([0,1,2,3].includes(u.plotPeriod))m.plotPeriod=u.plotPeriod
 if(!u.forecastSource)m.forecastSource='custom'
 importForecast(m,u);importInsights(m,u);importCash(m,u);m.investments=investments.read(u.investments,m.payouts);importPortfolio(m,u);importIncome(m,u);importBoost(m,u);importMembership(m,u);importSeason(m,u);importEvents(m,u);if(u.rivals!==undefined)m.rivals=readRivals(u.rivals)
 if(u.focus&&Number.isFinite(u.focus.mark)&&u.focus.mark>=0&&Number.isInteger(u.focus.reserve)&&u.focus.reserve>=5&&Number.isFinite(u.focus.received))m.focus={mark:u.focus.mark,reserve:u.focus.reserve,received:u.focus.received,since:u.focus.since}
 if(!Number.isFinite(m.focus?.since)&&m.focus)delete m.focus.since
 for(const k of ['memberTab','plotTab'])m[k]=!!u[k]
 for(const k of ['labPeriod','planDays']){
 const allowed=k==='labPeriod'?[0,1,2,3]:[0,7,30,90]
 if(allowed.includes(u[k]))m[k]=u[k]
 }
 return m
}
function backupData(){
 return JSON.stringify({app:'ParcelPilot',version:3,created:Date.now(),active:db.active,users:db.users})
}
function parseBackup(text){
 const data=JSON.parse(text)
 if(data.version===2)return {users:[readPlayer(data.profile)],active:0}
 if(data.app!=='ParcelPilot'||data.version!==3||!Number.isSafeInteger(data.created)||!Number.isFinite(+new Date(data.created))||!Array.isArray(data.users)||!Number.isInteger(data.active)||!data.users[data.active])throw Error()
 return {users:data.users.map(readPlayer),active:data.active,created:data.created}
}
function downloadAll(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([backupData()],{type:'application/json'}))
 a.download='ParcelPilot-'+today()+'-'+Date.now()+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function restoreSheet(){
 show('Restore from backup','<p>Choose an all-player backup or a single player export. Review it before importing.</p><label>ParcelPilot JSON file<input id="restore" type="file" accept=".json,application/json"></label><p id="restoreError" role="alert"></p>')
 const picker=$('restore'),err=$('restoreError')
 picker.onchange=async()=>{
 const file=picker.files[0]
 if(!file)return
 try{
 if(file.size>20000000)throw Error()
 const data=parseBackup(await file.text())
 if(!picker.isConnected||picker.files[0]!==file||!modal.open)return
 picker.value=''
 const list=data.users.map((u,i)=>row(esc(u.name)+(i===data.active?' · active':''),fmt(u.c+u.r+u.e+u.l)+' parcels · '+fmt(u.ab)+' AB')).join('')
 show('Review backup','<p>'+(data.created?'Saved '+new Date(data.created).toLocaleString():'Single player export')+'</p>'+list+'<p>These players will be added as separate profiles. Existing players stay untouched. Matching names get a number.</p><p id="restoreFail" role="alert"></p>','Restore '+data.users.length+(data.users.length===1?' player':' players'),()=>{
 try{
 const next=appendPlayers(db,data)
 if(storageBlocked)throw Error()
 localStorage.setItem('parcelpilot-2',JSON.stringify(next))
 db=next;s=db.users[db.active];page=0
 }catch{$('restoreFail').textContent='Unable to save. Check browser storage space and permissions. No players were added.';return false}
 })
 }catch{err.textContent='Could not read this backup. Choose a valid ParcelPilot JSON file under 20 MB.'}
 }
}
function appendPlayers(current,data){
 const users=current.users.slice()
 const names=new Set(users.map(u=>u.name.toLowerCase()))
 for(const u of data.users){
 let name=u.name,n=2
 while(names.has(name.toLowerCase())){
 const suffix=' ('+(n++)+')'
 name=u.name.slice(0,32-suffix.length)+suffix
 }
 names.add(name.toLowerCase());users.push({...u,name})
 }
 return {...current,users,active:current.users.length+data.active}
}
const vault={folder:null,paused:false,pending:false,busy:false,last:0,timer:0}
function backupSheet(){
 show('Backup & restore',button('drive',icon('drive')+'iCloud Drive sync','settingsRow')+'<div class="backupPanel"><div class="head"><b>Automatic backups</b><span id="vaultState"></span></div><p id="vaultInfo" role="status"></p><div id="vaultButtons"></div></div><h3>Manual backup</h3>'+button('allBackup',icon('save')+'Download all players ('+db.users.length+')','settingsRow')+button('export',icon('quick')+'Export current player','settingsRow')+button('import',icon('load')+'Restore from backup','settingsRow')+'<small>Files contain unencrypted player stats, activity, purchases and settings. Keep them in a private folder. If you clear site data, restore the newest JSON file here and reconnect your folder.</small>')
 vaultStatus()
}
function vaultStatus(){
 $('backupAlert').hidden=!vault.paused
 const panel=$('vaultState')
 if(!panel)return
 const {folder,paused,last,busy,pending}=vault
 panel.textContent=paused?'Paused':busy||pending?'Saving…':folder?'On':'Off'
 const supported=typeof window.showDirectoryPicker==='function'&&window.isSecureContext
 $('vaultInfo').textContent=(paused?'The latest backup could not be saved. Check folder access and available space, then reconnect. ':folder?'Folder · '+folder.name+'. ':supported?'Choose a private folder. ':'Folder access is unavailable here. Try desktop Chrome or Edge, or download a backup below. ')+(folder||supported?'ParcelPilot updates one JSON file per day after changes while open. Earlier days stay in the folder. ':'')+(last?'Last saved '+new Date(last).toLocaleString():'')
 $('vaultButtons').innerHTML=folder?button(paused?'connectBackup':'writeBackup',paused?'Reconnect folder':'Back up now','primary wide')+button('stopBackup','Turn off automatic backups','wide'):supported?button('connectBackup','Choose backup folder','primary wide'):''
}
function vaultStore(value,key='auto'){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('parcelpilot-folders',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('handles')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
 const store=req.result
 try{
 const tx=store.transaction('handles',value===undefined?'readonly':'readwrite'),table=tx.objectStore('handles')
 const op=value===undefined?table.get(key):value?table.put(value,key):table.delete(key)
 tx.oncomplete=()=>resolve(op.result)
 tx.onabort=()=>reject(tx.error)
 }catch(e){reject(e)}finally{store.close()}
 }
 })
}
async function resumeBackup(){
 try{
 const id=localStorage.getItem('parcelpilot-folder')
 if(!id||storageBlocked)return
 const info=await vaultStore()
 if(vault.folder)return
 if(!info||info.id!==id)throw Error()
 vault.folder=info.folder;vault.id=id;vault.last=info.last
 await writeBackup()
 }catch{vault.paused=true;vaultStatus()}
}
async function connectBackup(){
 try{
 if(storageBlocked)throw Error()
 const folder=await window.showDirectoryPicker({mode:'readwrite',id:'parcelpilot'})
 const id=crypto.randomUUID()
 await vaultStore({folder,id,last:0})
 localStorage.setItem('parcelpilot-folder',id)
 Object.assign(vault,{folder,id,last:0,paused:false})
 await writeBackup(true)
 }catch(e){if(e.name!=='AbortError')toast('Folder unavailable. Try another folder or download a backup.',true)}
}
async function stopBackup(){
 clearTimeout(vault.timer)
 Object.assign(vault,{folder:null,id:null,paused:false,last:0,pending:false})
 vaultStatus()
 try{localStorage.removeItem('parcelpilot-folder');await vaultStore(null)}catch{toast('Could not forget folder access',true)}
}
function queueBackup(){
 if(!vault.folder||vault.paused)return
 clearTimeout(vault.timer)
 vault.pending=true
 vault.timer=setTimeout(()=>writeBackup(),900)
}
async function writeBackup(manual=false){
 if(!vault.folder)return
 if(vault.busy){vault.pending=true;return}
 clearTimeout(vault.timer)
 const {folder,id}=vault
 vault.busy=true;vault.pending=false;vaultStatus()
 try{
 if(localStorage.getItem('parcelpilot-folder')!==id||await folder.queryPermission({mode:'readwrite'})!=='granted')throw Error()
 if(vault.id!==id)return
 const text=backupData()
 parseBackup(text)
 const file=await folder.getFileHandle('ParcelPilot-'+id.slice(0,8)+'-'+today()+'.json',{create:true})
 const stream=await file.createWritable()
 try{await stream.write(text);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
 if(vault.id!==id)return
 vault.last=Date.now();vault.paused=false
 await vaultStore({folder,id,last:vault.last})
 if(manual)toast('Backup saved')
 }catch{
 if(vault.id===id){vault.paused=true;vault.pending=false;toast('Backup paused. Check Backup & restore in Settings.',true)}
 }finally{
 vault.busy=false
 if(vault.pending&&!vault.paused)queueBackup()
 vaultStatus()
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&vault.pending)writeBackup()})
