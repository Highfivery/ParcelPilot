// Small vector illustrations shared by the action picker, forms and activity feed.
const effects={
 quick:['#896cff','#5335cd'],boost:['#ffba32','#ed7326'],income:['#30cf91','#0a8766'],land:['#69c864','#258e72'],pack:['#429cff','#2957ce'],club:['#be76ff','#8037c7'],exchange:['#26cbd5','#117eaa'],cash:['#ff8498','#d8416c'],badge:['#b078ff','#733ac6']
}
function charm(key){
 const [light,dark]=effects[key]||effects.quick
 const art={
 quick:'<path fill="#fff" d="M13 35V24h5v11zm8 0V18h5v17zm8 0V12h5v23z"/><path fill="#e0d6ff" d="M13 35h21v2H13z"/>',
 boost:'<path d="M27 7 12 27h10l-2 14 16-22H25Z" fill="#bc6016" transform="translate(1 2)"/><path d="M27 7 12 27h10l-2 14 16-22H25Z" fill="#fff9cd"/><path fill="white" d="M27 7 12 27l12-5z"/>',
 income:'<circle cx="23" cy="25" r="13" fill="#0a8967"/><circle cx="23" cy="23" r="13" fill="#c4ffe5"/><circle cx="23" cy="23" r="10" fill="#1db683"/><path d="m18 28 5-11 5 11m-8-4h6" stroke="white" stroke-width="2.4" fill="none"/><path fill="#fff" d="m34 7 1.7 5 5 1.7-5 1.6-1.7 5-1.6-5-5-1.6 5-1.7Z"/>',
 pack:'<path fill="#b6d6ff" d="m8 23 15-7 16 7v13l-16 6-15-6z"/><path fill="#649aff" d="m23 30 16-7v13l-16 6z"/><path fill="#264cbe" d="M8 23l15-7 16 7-16 7z"/><circle cx="24" cy="17" r="10" fill="#f59530"/><circle cx="24" cy="15" r="10" fill="#ffe070"/><path d="m20 19 4-9 4 9m-7-3h6" fill="none" stroke="#b96410" stroke-width="2"/><path fill="white" d="m8 23 15 7-5 5-15-7zm15 7 16-7 5 5-16 7z"/>',
 club:'<path d="m9 15 8 6 7-12 7 12 8-6-4 19H13z" fill="#ffe98a"/><path d="m13 30 22-3v8H13z" fill="#ffb23b"/><path stroke="#fff2ac" stroke-width="3" d="M14 35h20"/><path fill="#b457f0" d="m24 18 4 5-4 5-4-5z"/><g fill="#fff"><circle cx="9" cy="14" r="2"/><circle cx="39" cy="14" r="2"/><circle cx="24" cy="9" r="2"/></g>',
 exchange:'<g stroke="white" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M11 21a13 13 0 0 1 22-6l3 3m0-8v8h-8"/><path d="M37 27a13 13 0 0 1-22 6l-3-3m0 8v-8h8"/></g><circle fill="#fff2ae" cx="24" cy="24" r="5"/>',
 cash:'<path fill="#9a245a" d="M10 15 33 8v20L10 33Z"/><path fill="#a5f7c2" d="m12 16 18-5v10H12z"/><rect x="8" y="16" width="31" height="21" rx="5" fill="#fff1ed"/><path fill="#f7baca" d="M8 26q12 9 31 1v6q0 4-5 4H13q-5 0-5-5Z"/><rect fill="#a93265" x="27" y="22" width="14" height="10" rx="4"/><circle cx="32" cy="27" r="2" fill="white"/>',
 badge:'<path fill="#faf5ff" d="M13 10h22v29l-11-6-11 6z"/><path fill="#ffb536" d="m24 13 3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1Z"/>',
 land:'<g transform="translate(24 26) scale(.39)">'+tile(0)+'</g>'
 }
 return `<span class="charm" style="--hi:${light};--lo:${dark}"><svg aria-hidden="true" viewBox="0 0 48 48"><path fill="white" opacity=".1" d="M0 0h48v7L0 35Z"/>${art[key]||art.quick}</svg></span>`
}
const activityOptions=[
 ['quick','quick','Update stats','Sync your game numbers'],
 ['boost','boost','Log boost','50× applies automatically during saved events'],
 ['income','income','Bucks earned','Titles, ads & rewards'],
 ['parcels','land','Buy parcels','Log actual rarities'],
 ['badges','badge','Buy badges','Update your passport'],
 ['packlogBlank','pack','Buy Atlas Bucks','Log a cash purchase'],
 ['challenges','club','Monthly challenges','Tier & Season Pass'],
 ['membership','club','Explorer Club','Estimate costs & rewards'],
 ['convert','exchange','Convert rent','Exchange rent for Bucks'],
 ['pay','cash','Withdrawal','Track a cash payout']
]
function activityPicker(){
 const x=boostStats()
 const choices=activityOptions.map(([act,key,label,info])=>{
 const context={quick:fmt(owned())+' parcels · '+fmt(s.b)+' badges',boost:x.active?remaining(x.active):info,income:fmt(incomeTotal(30))+' AB earned in 30 days',parcels:fmt(s.ab)+' AB in wallet',pay:money(s.cash)+' available',membership:memberships()[0].active?money(memberships()[0].activePrice??memberships()[0].price)+'/mo active':info}
 return `<button type="button" class="actionTile" data-act="${act}">${charm(key)}<span><b>${label}</b><small>${context[act]||info}</small></span></button>`
 }).join('')
 show('Add activity',button('alertGo:9',icon('calendar')+' Daily check-in','soft wide')+'<div class="actionGrid">'+choices+'</div>',null,null,'hub')
}
const dialogIcons=[
 [/boost/i,'boost'],[/subscription|season pass|explorer club/i,'club'],[/convert|conversion/i,'exchange'],[/withdraw|redeem/i,'cash'],[/income|wallet|balance history/i,'income'],[/land|parcel/i,'land'],[/purchase|spend/i,'pack'],[/passport|badge/i,'badge']
]
let prevScreens=[]
function show(title,html,submit,action,kind=''){
 const hub=kind==='hub'
 if(modal.open){
  prevScreens.push({nodes:[...modal.childNodes],className:modal.className,scroll:modal.scrollTop,focus:document.activeElement})
 }else prevScreens=[]
 const key=dialogIcons.find(([regex])=>regex.test(title))?.[1]||'quick'
 const back=prevScreens.length?'<button type="button" class="goBack" data-act="backDialog" aria-label="Back">'+icon('down')+'</button>':''
 modal.className=kind
 modal.setAttribute('aria-labelledby','dialogTitle')
 modal.innerHTML=`<div class="sheetTop">${back}${hub?island():charm(key)}<div><h2 id="dialogTitle">${title}</h2>${hub?'<div class="sheetPlayer">'+esc(s.name)+' · '+fmt(s.ab)+' AB</div>':''}</div><button data-act="close" type="button" class="close" aria-label="Close">${icon('close')}</button></div>
 <form>${html}${submit?'<div class="formFoot"><button type="submit" class="primary wide">'+submit+'</button></div>':''}</form>`
 const form=modal.querySelector('form')
 form.onsubmit=e=>{
 e.preventDefault()
 if(action){
 const origin=page
 accrue()
 if(action(Object.fromEntries(new FormData(e.target)))===false)return
 if([1,9].includes(origin)&&[3,5,6].includes(page)||[0,2,7,8].includes(origin)&&form.querySelector('#parcelPreview'))page=origin
 modal.close();render(origin!==page,origin===page)
 if(submit!=='Remove'&&submit!=='Delete')toast(submit.startsWith('Delete')?'Entry removed':title==='Settings'?'Settings saved':submit==='Set goal'?'Goal updated':'Saved locally')
 }}
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 if(hub)modal.querySelector('.actionTile').focus({preventScroll:true})
 else modal.querySelector('.close').focus({preventScroll:true})
}
function backDialog(){
 const screen=prevScreens.pop()
 if(!screen){modal.close();return}
 modal.className=screen.className
 modal.replaceChildren(...screen.nodes)
 modal.scrollTop=screen.scroll
 screen.focus?.focus({preventScroll:true})
}
let toastTimer
function toast(message,error=false){
 if(document.body.classList.contains('saveFailed'))return
 const el=$('toast')
 if(!$('status').textContent.includes('Saved'))return
 el.innerHTML=(error?'':icon('check'))+message;el.hidden=false;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>el.hidden=true,2000)
}
function playerPicker(){
 show('Switch player',db.users.map((u,i)=>button('pick:'+i,'<span class="avatar">'+esc(u.name.charAt(0).toUpperCase())+'</span><span>'+esc(u.name)+'<small>'+fmt(u.c+u.r+u.e+u.l)+' parcels · '+fmt(u.ab)+' AB</small></span>'+(i===db.active?icon('check'):''),'pick option'+(i===db.active?' currentPick':''))).join('')+button('add','+ New player','primary wide')+button('rename',icon('edit')+'Rename current player','wide')+button('drive',icon('drive')+'iCloud Drive sync','wide')+button('import',icon('load')+'Restore from backup','wide')+'<small>Profiles are stored in this browser. Anyone using it can view them.</small>')
}
function settingsSheet(){
 show('Settings','<fieldset class="themePicker"><legend>Appearance</legend>'+['Auto','Light','Dark'].map(t=>`<label><input type="radio" name="theme" value="${t}" ${s.theme===t?'checked':''}><span class="themeSample ${t}"></span>${t}</label>`).join('')+'</fieldset><label class="check"><input type="checkbox" name="motion" '+(s.motion?'checked':'')+'>Enable animations</label>'+button('players',icon('quick')+'Manage players','settingsRow')+button('drive',icon('drive')+'iCloud Drive sync','settingsRow')+button('backups',icon('save')+'Backup & restore','settingsRow')+(typeof parcelInstall==='undefined'?'':parcelInstall.settings())+button('help',icon('help')+'How it works','settingsRow'),'Save settings',d=>{s.theme=d.theme;s.motion=!!d.motion})
}
paths.quick='M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 5 0 0 1 16 0v2'
paths.drive='M6 18a5 5 0 0 1-.5-10A7 7 0 0 1 19 9a4.5 4.5 0 0 1-1 9M9 15l3-3 3 3m-3-3v9'
paths.save='M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
paths.install='M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M12 7v10m-4-4 4 4 4-4M18 5h5m-2.5-2.5v5'
paths.load='M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5'
const entryCount=n=>n+(n===1?' entry':' entries')
let feedDay='',feedLimit=12
function activityFeed(){
 const events=[]
 function add(date,key,label,detail,value,action){events.push({date,key,label,detail,value,action})}
 s.logs.forEach((x,i)=>add(x.date,x.club!=null?'club':'pack',x.club!=null?clubNames[x.club]:'Atlas Bucks purchase',fmt(x.ab)+' AB'+(x.note?' · '+x.note:''),'−'+money(x.price),'record:'+i))
 s.payouts.forEach((x,i)=>add(x.date,'cash','Withdrawal',x.paid?'Received':'Pending',money(x.amount),'editPay:'+i))
 s.income.forEach((x,i)=>add(x.date,'income',sources[x.source],x.place||x.note||'Bucks earned','+'+fmt(x.ab)+' AB','editIncome:'+i))
 s.assets.forEach((x,i)=>add(x.date,landCount(x)?'land':'badge',landCount(x)?(x.b?'Parcels & badges':fmt(landCount(x))+' parcel'+(landCount(x)===1?'':'s')+' purchased'):'Passport badges',assetLabel(x),'−'+fmt(x.cost)+' AB','asset:'+i))
 s.converted.forEach((x,i)=>add(x.date,'exchange','Rent conversion',usd(x.amount)+' converted','+'+fmt(x.ab)+' AB','conversionInfo:'+i))
 const {intervals}=boostStats()
 for(const x of boostQueue(s.boosts))add(localInput(x.logged).slice(0,10),'boost',x.overlay?'50× adjustment':'Rent boost',endLabel(x.logged)+' · '+boostSplit(x,intervals),x.overlay?'Rate only':prettyH((x.end-x.start)/HOUR),'boost:'+x.i)
 ;(s.checks||[]).forEach(x=>add(x.date,'quick','Wallet check-in',x.at?new Date(x.at).toLocaleTimeString():'Daily balance',fmt(x.balance)+' AB','checkin:'+x.date))
 events.sort((a,b)=>b.date.localeCompare(a.date))
 const now=dayNo(today()),week=Array.from({length:7},(_,i)=>{
 const date=new Date((now-6+i)*DAY).toISOString().slice(0,10)
 return {date,count:events.filter(x=>x.date===date).length}
 })
 const max=Math.max(1,...week.map(x=>x.count))
 const selected=feedDay?events.filter(x=>x.date===feedDay):events
 let previous=''
 const feed=selected.slice(0,feedLimit).map(x=>{
 const date=previous===x.date?'':'<h3 class="feedDate">'+(x.date===today()?'Today':shortDate(x.date))+'</h3>';previous=x.date
 return date+button(x.action,charm(x.key)+'<span>'+esc(x.label)+'<small>'+esc(x.detail)+'</small></span><b>'+esc(x.value)+'</b>'+icon('edit'),'entry')
 }).join('')
 const chart=week.map(({date,count})=>`<button class="dayBar" data-act="feedDay:${date}" aria-label="${shortDate(date)}, ${entryCount(count)}" aria-pressed="${date===feedDay}"><b>${count}</b><span><i style="height:${count/max*100}%"></i></span><small>${new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'})}</small></button>`).join('')
 return '<div class="grid feedLayout">'+card('Recent activity',feed||'<div class="emptyFeed">'+charm('quick')+'<h3>'+(feedDay?'No entries this day':'Start your history')+'</h3><p>Record a boost, wallet balance or purchase to see it here.</p>'+button('log','+ Add activity','soft')+'</div>',feedDay?button('feedDay','All dates'):'<span class="tag">'+entryCount(events.length)+'</span>','timeline')+
 '<div>'+card('Last 7 days','<div class="activityBars">'+chart+'</div><small>Choose a day to filter the list.</small>','<span class="tag">'+entryCount(sum(week,x=>x.count))+'</span>','weekly')+
 card('Quick actions',button('parcels',charm('land')+'Buy parcels','settingsRow')+button('boost',charm('boost')+'Log boost','settingsRow')+button('page:9',charm('quick')+'Daily check-in','settingsRow')+button('page:8',charm('land')+'Performance','settingsRow')+button('income',charm('income')+'Log Bucks earned','settingsRow'),'','shortcuts')+'</div></div>'+
 (selected.length>feedLimit?button('feedMore','Show more entries','soft wide'):'')
}
function conversionInfo(i){
 const x=s.converted[i]
 show('Rent conversion',row('Date',shortDate(x.date))+row('Rent converted',usd(x.amount))+row('Bucks received',fmt(x.ab)+' AB')+row('Wallet adjusted',x.apply?'Yes':'No')+button('undoConvert:'+i,'Remove conversion','loss wide'))
}
function durationButtons(){
 return '<div class="durationBtns">'+[30,60,120,360].map(m=>button('minutes:'+m,m<60?'30 min':m/60+'h','durationChoice')).join('')+'</div><div id="endTime" class="endTime"></div>'
}
function refreshDuration(){
 const form=modal.querySelector('form'),f=form.elements,mins=Number(f.minutes.value),now=Date.now()
 if(f.stack?.checked)f.start.value=localInput(now)
 modal.querySelectorAll('.durationChoice').forEach(b=>b.setAttribute('aria-pressed',b.dataset.act==='minutes:'+mins))
 if(!f.start.value||!f.minutes.validity.valid){$('endTime').textContent='Check the duration and start time.';return}
 const {q,session,intervals}=boostDraft(Object.fromEntries(new FormData(form)),Number(form.dataset.boostIndex),now)
 $('endTime').textContent=boostSplit(q,intervals)+' · '+(session&&q.start<session.end&&q.end>session.start?boostTime(session,now)+' combined · Ends '+clockLabel(session.end):'Ends '+clockLabel(q.end))
}
