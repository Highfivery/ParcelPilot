const HOUR=3600000,DAY=24*HOUR
const localInput=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16)
const prettyH=x=>fmt(+x.toFixed(2))+'h'
// Keep the time the ad was logged separate from the time its credit is used.
// Rebuild from the original records on every edit, so duration never compounds.
function boostQueue(logs){
 let tail=0
 return logs.map((x,i)=>({...x,i})).sort((a,b)=>a.start-b.start||a.i-b.i).map(x=>{
 const start=x.overlay?x.start:Math.max(x.start,tail)
 const end=start+(x.end-x.start)
 if(!x.overlay)tail=end
 return {...x,logged:x.start,start,end}
 })
}
const stackLength=ms=>{
 if(ms>0&&ms<1000)return 'Under 1s'
 const mins=Math.floor(ms/60000),h=Math.floor(mins/60),m=mins%60,sec=Math.floor(ms%60000/1000)
 return [h?h+'h':'',m?m+'m':'',sec?sec+'s':''].filter(Boolean).join(' ')||'0m'
}
function boostDraft(f,index,now){
 const old=s.boosts[index]
 const start=f.stack?now:old&&f.start===localInput(old.start)?old.start:+new Date(f.start)
 // Preserve explicit entries from older versions unless the user converts one.
 const x={start,end:start+Number(f.minutes)*60000,super:!!old?.super&&!f.automatic,overlay:!!old?.overlay}
 const logs=s.boosts.slice(),i=old?index:logs.length
 logs[i]=x
 const q=boostQueue(logs).find(v=>v.i===i)
 const intervals=spans(logs),session=sessionAt(intervals,now)
 return {logs,x,q,session,intervals}
}
// Atlas Earth's published estimate for an SRB. Keep an unknown end editable
// and never let an inferred window run into another scheduled event.
const assumedEventHours=32
function eventWindows(events=s.events||[]){
 return events.map((e,i)=>({...e,i,estimated:e.end===null,
  end:e.end??Math.min(e.start+assumedEventHours*HOUR,events[i+1]?.start??Infinity)}))
}
function spans(logs,windows=eventWindows()){
 const changes=[]
 for(const x of boostQueue(logs)){changes.push([x.start,1,x.super,x.overlay],[x.end,-1,x.super,x.overlay])}
 for(const e of windows)changes.push([e.start,1,true,true],[e.end,-1,true,true])
 changes.sort((a,b)=>a[0]-b[0])
 const result=[];let active=0,event=0,prev=0
 for(const [t,d,e,overlay] of changes){
 if(t>prev&&active){
 const last=result.at(-1)
 if(last&&last.end===prev&&last.super===(event>0))last.end=t
 else result.push({start:prev,end:t,super:event>0})
 }
 if(!overlay)active+=d;if(e)event+=d;prev=t
 }
 return result
}
let boostCache={}
function boostStats(now=Date.now()){
 const logs=s.boosts||[]
 const same=boostCache.logs===logs&&boostCache.events===s.events
 if(same&&boostCache.sec===Math.floor(now/1000)&&now<boostCache.boundary&&now>=boostCache.checked&&boostCache.source===s.forecastSource&&boostCache.manual===s.manual&&boostCache.base===s.h+'-'+s.srb)return boostCache
 // Edits replace their arrays. Reuse both timelines while only the clock changes.
 const windows=same?boostCache.windows:eventWindows(),next=windows[firstOverlap(windows,now)]
 const live=next?.start<=now?next:null
 const intervals=same?boostCache.intervals:spans(logs,windows),start=intervals[0]?.start??now,from=Math.max(start,now-7*DAY)
 const {total,special}=overlapTotals(intervals,from,now)
 const active=sessionAt(intervals,now)
 // A partial first day counts as one day. Future queued minutes never count.
 const days=Math.max(1,(now-from)/DAY)
 const loggedH=Math.min(24,total/HOUR/days),loggedEvent=Math.min(loggedH*365/12,special/HOUR/days*365/12)
 const auto=s.forecastSource==='logged'
 const h=auto?loggedH:s.h,event=auto?loggedEvent:s.srb
 const part=intervals[firstOverlap(intervals,now)]
 const boundary=Math.min(live?.end??next?.start??Infinity,part?.start>now?part.start:part?.end??Infinity)
 return boostCache={events:s.events,windows,live,next,source:s.forecastSource,loggedH,loggedEvent,days,checked:now,boundary,logs,sec:Math.floor(now/1000),manual:s.manual,base:s.h+'-'+s.srb,intervals,from,start,total,special,active,auto,h,event}
}
function snapshot(){
 const rate=annual(0,0,0,0)/YEAR,mult=rates[tier(owned())]
 return {at:s.stamp,rate,mult,passport:bonus(s.b),avg:rate,manual:false}
}
function captureRate(){
 s.rentRates??=[]
 const x=snapshot(),last=s.rentRates.at(-1)
 if(!last||['rate','avg','mult','manual','passport'].some(k=>last[k]!==x[k]))s.rentRates.push(x)
}
function intervalRent(a,b,rate,intervals){
 if(a>=b)return 0
 return (b-a)*rate.rate + boostExtra(a,b,rate,intervals)
}
// Intervals are sorted, disjoint portions of the stacked ad queue.
function firstOverlap(list,t){
 let lo=0,hi=list.length
 while(lo<hi){const mid=(lo+hi)>>>1;if(list[mid].end<=t)lo=mid+1;else hi=mid}
 return lo
}
// Group only the records that overlap a day. Half-open boundaries keep midnight unique.
function overlapTotals(list,a,b){
 let regular=0,special=0
 for(let j=firstOverlap(list,a);j<list.length&&list[j].start<b;j++){
 const v=list[j],duration=Math.min(b,v.end)-Math.max(a,v.start)
 if(v.super)special+=duration
 else regular+=duration
 }
 return {regular,special,total:regular+special}
}
function boostExtra(a,b,r,intervals){
 const {regular,special}=overlapTotals(intervals,a,b)
 return r.rate*((r.mult-1)*regular+49*special)
}
function boostAdjustment(old,fresh){
 let delta=0
 ;(s.rentRates||[]).forEach((r,i)=>{
 const start=Math.max(s.anchor,r.at),end=s.rentRates[i+1]?.at||s.stamp
 delta+=intervalRent(start,end,r,fresh)-intervalRent(start,end,r,old)
 })
 return delta
}
function recompute(logs,events=s.events,error='boostError'){
 accrue()
 const delta=boostAdjustment(boostStats(s.stamp).intervals,spans(logs,eventWindows(events)))
 if(s.cash+delta<-.000001)return warn(error,'This would leave a negative balance. Update rent from your game first.')
 s.cash=Math.max(0,s.cash+delta);s.total=Math.max(0,s.total+delta);s.boosts=logs
 if(events){s.events=events;s.autoEvents=true}
}
function remaining(v,now=Date.now()){
 if(!v)return 'No active boost'
 const secs=Math.max(0,Math.ceil((v.end-now)/1000))
 return (v.super?50:rates[tier(owned())])+'× · '+[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(n=>String(n).padStart(2,'0')).join(':')+' left'
}
function boostForm(index=-1){
 const old=s.boosts[index],now=Date.now()
 show(old?'Edit boost':'Log boost',`${!old?'<label class="check"><input name="stack" type="checkbox" checked>Log now</label>':''}
 <label>Ad watched at (local time)<input type="datetime-local" name="start" required value="${localInput(old?.start??now)}" max="${localInput(now+DAY)}"></label>
 <label>Duration (minutes)<input name="minutes" type="number" min="1" max="2880" required value="${old?Math.round((old.end-old.start)/60000):60}"></label>
 ${durationButtons()}${old?.overlay?'<small>This older 50× adjustment changes the rate on existing time only.</small>':'<small>Ads stack after remaining time. Saved events automatically apply 50× to the minutes they cover.</small>'}
 ${old?.super&&!old.overlay?'<label class="check"><input type="checkbox" name="automatic">Replace this older manual 50× rate with the saved schedule</label>':''}
 ${old?button('dropBoost:'+index,'Delete boost','loss'):''}<p class="loss" id="boostError"></p>`,'Save boost',d=>{
 const time=Date.now(),{logs,x,session}=boostDraft(d,index,time)
 if(!Number.isFinite(x.start))return warn('boostError','Check the date and time.')

 if(x.overlay&&!(sessionAt(spans(s.boosts.filter((r,i)=>i!==index&&!r.overlay)),x.start)?.end>=x.end))return warn('boostError','Choose a time inside your boost.')
 if(d.stack&&!x.overlay&&session&&session.end>time+capHours()*HOUR)return warn('boostError','This exceeds your '+capHours()+'h stack. Choose a shorter duration or wait for space.')
 return recompute(logs)
 })
 const f=modal.querySelector('form')
 f.dataset.boostIndex=index
 f.oninput=e=>{if(e.target===f.elements.start&&f.elements.stack)f.elements.stack.checked=false;refreshDuration()}
 refreshDuration()
}
function boostTime(v,now=Date.now()){
 const t=Math.max(0,Math.ceil(((v?.end||now)-now)/1000))
 return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const endLabel=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
function stackDial(v,now){
 const cap=capHours(),left=Math.max(0,((v?.end||now)-now)/HOUR),unit=100/cap
 const rings=Array.from({length:cap},(_,i)=>{
 const arc=unit-1.65,fill=arc*Math.min(1,Math.max(0,left-i))
 const segment=(size,color)=>`<circle cx="50" cy="50" r="44" pathLength="100" fill="none" stroke="${color}" stroke-width="7" stroke-dasharray="${size} ${100-size}" transform="rotate(${-90+360*i/cap+3} 50 50)"/>`
 return segment(arc,'var(--line)')+(fill?segment(fill,v.super?'#f0a225':'var(--purple)'):'')
 }).join('')
 return `<svg class="stackDial" aria-hidden="true" viewBox="0 0 100 100">${rings}<circle cx="50" cy="50" r="34" fill="var(--paper)"/><path d="M55 23 32 55h15l-3 22 24-34H53Z" fill="${v?'#ed8c14':'var(--muted)'}"/><path d="M55 23 32 55l17-5 19-7H53Z" fill="${v?'#ffc845':'var(--line)'}"/></svg>`
}
function boostSplit(q,intervals){
 if(q.overlay)return 'Legacy adjustment'
 const {regular,special}=overlapTotals(intervals,q.start,q.end)
 if(!special)return 'Regular'
 return regular?stackLength(regular)+' regular · '+stackLength(special)+' at 50×':'50×'+(q.super?' · manual':'')
}
function logAdButton(v,now){
 const available=(v?.end||now)-(capHours()-1)*HOUR
 return available>now?'<button class="soft" disabled>Next ad at '+endLabel(available)+'</button>':button('stackAd','+1h · Log ad','primary')
}
function boostNotice(x,now){
 const e=x.next
 if(!e||e.start>Math.max(x.active?.end||0,now+capHours()*HOUR))return ''
 const start=Math.max(now,e.start),covered=overlapTotals(x.intervals,start,e.end).total
 const summary=x.live?(x.active?'50× active':'50× available'):'50× coming up'
 let detail=x.live?'Log an ad to start earning at 50×':'Stack ahead to cover the start'
 if(covered)detail=stackLength(covered)+' covered by your queue'
 if(x.active&&x.active.end>start)detail=x.active.end>=e.end?'Covered through the event end':'Covered until '+endLabel(x.active.end)
 return '<div class="boostNotice"><b>'+summary+'</b> · '+(e.estimated&&x.live?'Est. ':'')+eventCountdown(e,now)+'<small>'+detail+'</small></div>'
}
function boostPanel(){
 const now=Date.now(),x=boostStats(now),v=x.active,cap=capHours()
 const regular=rates[tier(owned())],mult=v?.super||x.live?50:regular
 const stats=v?sessionIncome(v,now):null
 const stat=(label,value,attr='')=>`<div><small>${label}</small><b ${attr}>${value}</b></div>`
 const estimated=hours=>{
 const special=overlapTotals(x.windows,now,now+hours*HOUR).total/HOUR
 return annual(0,0,0,0)/8760*((hours-special)*regular+special*50)
 }
 const metrics=v?stat('Earned so far',boostMoney(stats.earned),'data-earned')+stat('Still to earn',boostMoney(stats.future),'data-future')+stat('Session total',boostMoney(stats.earned+stats.future)):
 stat('One ad',boostMoney(estimated(1)))+stat('Full stack',boostMoney(estimated(cap)))+stat('Last 7 days',prettyH(x.total/HOUR))
 return card('Boost tracker',`<div class="dialWrap">${stackDial(v,now)}<div>
 <div class="dialLabel"><b>${mult}×${v?.super?' event':''}</b> ${v?'Stack time left':x.live?'Event rate':'Regular boost'}</div>
 ${v?'<strong data-timer>'+boostTime(v,now)+'</strong>':'<strong>Ready to boost</strong>'}
 <small>${v?'Ends '+endLabel(v.end)+' · '+stackLength(v.end-v.start)+' stacked':'Each ad adds 1 hour · '+cap+'h limit'}</small>
 </div></div>
 ${boostNotice(x,now)}<div class="dialStats">${metrics}</div>
 <div class="dialActions">${logAdButton(v,now)}${button('boostDetails',icon('settings')+' Estimates')}</div>`,'<span>'+button('report:2','Upcoming events')+button('boostHistory','History')+'</span>','boostCard')
}
function loggedDescription(x){
 if(!x.total)return 'No elapsed boost time in the last 7 days. Logged uses 0h until time accrues.'
 return prettyH(x.total/HOUR)+' boosted over '+fmt(+x.days.toFixed(2))+' day'+(x.days===1?'':'s')+'. '+(x.days===1?'The first partial day counts as one day. ':'')+'Only elapsed time counts. 50× hours are included.'
}
function forecastLink(){
 const x=boostStats()
 return button('boostDetails',icon('bolt')+' Boost estimates · '+(x.auto?'Logged':'Custom')+' · '+prettyH(x.h)+'/day ›','forecastLink')
}
function boostDetails(){
 const x=boostStats()
 const range=(name,title,value,max,step)=>`<label class="slider"><div class="head">${title}<output id="${name}Out"></output></div><input type="range" aria-label="${title}" name="${name}" value="${value}" max="${max}" step="${step}"></label>`
 show('Boost estimates','<div class="forecastChoices">'+['Logged','Custom'].map((label,i)=>'<label><input type="radio" name="source" value="'+label.toLowerCase()+'" '+(i===+!x.auto?'checked':'')+'><span>'+label+'</span></label>').join('')+'</div>'+
 '<div id="forecastMode"></div><div id="manualHours">'+range('hours','Boosted hours / day',s.h,24,.5)+range('events','50× hours / month',s.srb,Math.floor(s.h*365/12),1)+'<small>Event hours replace regular boost time.</small></div>'+
 '<div id="forecastGain"></div><p>My Plan and Labs use this schedule unless a Lab has its own override. Overview and live balances always use logged boosts.</p>'+sessionView(x.active)+row('Logged in the last 7 days',prettyH(x.total/HOUR))+row('Of which 50×',prettyH(x.special/HOUR)),
 'Save estimates',d=>{s.forecastSource=d.source;if(d.source==='custom'){s.h=+d.hours;s.srb=+d.events}})
 const f=modal.querySelector('form')
 f.oninput=()=>{
 const logged=f.elements.source.value==='logged',hours=f.elements.hours,events=f.elements.events
 events.max=Math.floor(+hours.value*365/12)
 $('hoursOut').textContent=prettyH(+hours.value)
 $('eventsOut').textContent=prettyH(+events.value)
 $('manualHours').hidden=logged
 $('forecastMode').innerHTML=logged?row('Logged average',prettyH(x.loggedH)+'/day')+row('Projected 50× time',prettyH(x.loggedEvent)+'/month')+'<small>'+loggedDescription(x)+'</small>':''
 const y=annual(0,0,logged?x.loggedH:+hours.value,logged?x.loggedEvent:+events.value)
 $('forecastGain').innerHTML=row('Estimated monthly rent',money(y/12))+row('Annual boost gain',delta(y-annual(0,0,0,0)))
 }
 f.oninput()
}
function labSchedule(key,now=Date.now()){
 const x=boostStats(now)
 if(s[key+'Override']){
 const h=s[key+'H']??s.h
 return {custom:true,label:'Lab override',h,event:Math.min(s[key+'Event']??s.srb,Math.floor(h*365/12))}
 }
 return {custom:false,label:x.auto?'Logged':'Custom',h:x.h,event:x.event}
}
function estimatePicker(key){
 const {custom,label,h,event}=labSchedule(key)
 return `<section class="estimatePicker">
 <div class="head"><b>Boost estimates</b>${button('boostDetails','Global settings')}</div>
 <small>${custom?'Scenario only':'Plan · '+label} · ${prettyH(h)}/day · ${prettyH(event)} at 50×/month</small>
 <button type="button" class="overrideSwitch" role="switch" aria-checked="${custom}" data-act="override:${key}">Use a different schedule<span aria-hidden="true"></span></button>
 ${custom?slider(key+'H','Boosted hours / day',24,.5,h)+slider(key+'Event','50× hours / month',Math.floor(h*365/12),1,event)+'<small>Switch off to follow your global settings again.</small>':label==='Logged'?'<small>'+loggedDescription(boostStats())+'</small>':''}</section>`
}
function toggleOverride(key){
 if(!['lab','sub','plot','season'].includes(key))return
 const x=boostStats()
 s[key+'Override']=!s[key+'Override']
 if(s[key+'Override']){
 s[key+'H']??=Math.round(x.h*2)/2
 s[key+'Event']??=Math.min(Math.round(x.event),Math.floor(s[key+'H']*365/12))
 }
}
function importForecast(m,u){
 if(['logged','custom'].includes(u.forecastSource))m.forecastSource=u.forecastSource
 for(const k of ['lab','sub','plot','season']){
 m[k+'Override']=u[k+'Override']===true
 const h=u[k+'H'],e=u[k+'Event']
 if(Number.isFinite(h)&&h>=0&&h<=24&&Number.isInteger(e)&&e>=0&&e<=730){m[k+'H']=h;m[k+'Event']=Math.min(e,Math.floor(h*365/12))}
 }
}
function boostHistory(){
 const now=Date.now(),{active:v,intervals}=boostStats(now)
 const durationLabel=x=>stackLength(x.end-x.start)
 const queue=boostQueue(s.boosts)
 const credits=v?queue.filter(x=>!x.overlay&&x.start<v.end&&x.end>v.start):[]
 const math=credits.length>1?'<small>'+credits.map(durationLabel).join(' + ')+' = '+stackLength(v.end-v.start)+' total · started '+endLabel(v.start)+'</small>':''
 const combined=v?'<div class="impact"><small>Combined time left</small><strong data-timer>'+boostTime(v)+'</strong>Ends '+clockLabel(v.end)+math+'</div>':''
 show('Boost history',combined+button('boost','+ Log boost','primary wide')+
 (s.boosts.length?queue.reverse().map(x=>row((x.overlay?'50× override':x.start>now?'Queued':x.end>now?'Active':'Ended')+' · '+stackLength(x.end-x.start)+' · '+boostSplit(x,intervals)+'<small>'+clockLabel(x.start)+' – '+endLabel(x.end)+(x.logged!==x.start?'<br>Ad logged '+clockLabel(x.logged):'')+'</small>',button('boost:'+x.i,'Edit'))).join(''):'<p>Record the start and length of each boost to see your history here.</p>'))
}
function importBoost(m,u){
 m.manual=!!u.manual
 if(u.autoEvents===true)m.autoEvents=true
 m.boosts=(u.boosts||[]).map(({start,end,super:e,overlay})=>{
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end>1e14||end<=start||end-start>2*DAY)throw Error()
 return {start,end,super:!!e,overlay:!!overlay&&!!e}
 })
 const readRates=list=>(list||[]).map(({rate,mult,avg,manual,at,passport})=>{
 if(![rate,avg,at].every(x=>Number.isFinite(x)&&x>=0)||!rates.includes(mult)||at>1e14)throw Error()
 return {rate,mult,avg,manual:!!manual,at,passport:[0,5,10,15,20,25].includes(passport)?passport:undefined}
 }).sort((a,b)=>a.at-b.at)
 m.rentRates=readRates(u.rentRates)
 m.rateArchive=readRates(u.rateArchive)
}

// Keep the current multiplier but count through every adjacent rate segment.
function sessionAt(intervals,now){
 const i=firstOverlap(intervals,now)
 if(!intervals[i]||intervals[i].start>now)return
 let a=i,b=i
 while(a&&intervals[a-1].end===intervals[a].start)a--
 while(b+1<intervals.length&&intervals[b].end===intervals[b+1].start)b++
 return {start:intervals[a].start,end:intervals[b].end,super:intervals[i].super,parts:intervals.slice(a,b+1)}
}
const boostMoney=n=>'$'+n.toFixed(5)
const capHours=()=>memberships()[0].active?8:6
function sessionIncome(v,now){
 let earned=0,future=0,lift=0
 const history=[...(s.rateArchive||[]),...(s.rentRates||[])],current=snapshot()
 function add(a,b,r,mult,done){
 if(a>=b)return
 const base=(b-a)*r.rate,factor=mult?50:r.mult
 if(done)earned+=base*factor;else future+=base*factor
 lift+=base*(factor-1)
 }
 for(const part of v.parts){
 let a=part.start,stop=Math.min(now,part.end),rate=history[0]||current
 for(const next of history){
 if(next.at>=stop)break
 add(a,next.at,rate,part.super,true)
 a=Math.max(a,next.at);rate=next
 }
 add(a,stop,rate,part.super,true)
 add(Math.max(part.start,now),part.end,current,part.super,false)
 }
 return {earned,future,lift}
}
function sessionView(v,now=Date.now()){
 if(!v)return ''
 const {earned,future,lift}=sessionIncome(v,now)
 const duration=v.end-v.start
 return `<div class="stackView"><div class="head"><b>${stackLength(duration)} stacked</b><small>Ends ${clockLabel(v.end)}</small></div>
 <div class="boostTrack">${v.parts.map(t=>'<i style="flex:'+ (t.end-t.start)+';background:'+(t.super?'#f7ac32':'var(--purple)')+'"></i>').join('')}<em style="left:${Math.min(100,Math.max(0,100*(now-v.start)/duration))}%"></em></div>
 <small>${v.parts.map(t=>stackLength(t.end-t.start)+' '+(t.super?'at 50×':'regular')).join(' · ')}</small>
 <div class="stackMetrics"><div><small>Earned so far</small><b data-earned>${boostMoney(earned)}</b></div><div><small>Remaining rent</small><b data-future>${boostMoney(future)}</b></div></div>
 ${row('Full session estimate',boostMoney(earned+future))}<small>+${boostMoney(lift)} above unboosted rent · assumes current holdings going forward.</small></div>`
}
function stackAd(){
 const now=Date.now(),x=boostStats(now),start=x.active?.end||now,end=start+HOUR
 if(end>now+capHours()*HOUR)return toast('Stack full · try again later')
 if(x.intervals.some(v=>v.start<end&&v.end>start))return boostForm()
 s.boosts=[...s.boosts,{start:now,end:now+HOUR,super:false}]
 const split=boostSplit({start,end},boostStats(now).intervals)
 const message=x.live&&start>=x.live.end&&split==='Regular'?'1h queued after the event':(start>now?'1h queued':'1h added')+' · '+split
 render();toast(message+' · '+stackLength(end-now)+' left')
}

function rentForecast(now=Date.now()){
 const x=boostStats(now),factor=[1/365,7/365,1/12,1][s.period]
 const base=annual(0,0,0,0)*factor
 const boosted=annual(0,0,x.loggedH,x.loggedEvent)*factor
 return {amount:money(boosted),base:money(base),gain:money(boosted-base),hours:prettyH(x.loggedH),event:prettyH(x.loggedEvent)}
}
