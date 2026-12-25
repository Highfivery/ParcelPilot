// Run with node test-model.cjs. Exercise the actual offline scripts without a browser.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=['art','payouts','portfolio','income','boosts','goals','membership','lab','interface','plots','scan','insights','backups','drive','player-stats','analytics','season','leaderboard','reports','investments','app'].map(x=>fs.readFileSync(__dirname+'/dist/'+x+'.js','utf8')).join('\n')
 .replace("const view=$('view'),modal=$('modal')","const view={},modal={}")
 .replace(/^(for\(let b of document|modal.addEventListener|document.addEventListener).*$/gm,'')
 .split("window.addEventListener('popstate'")[0]
eval(source+'\n('+run.toString()+')()')
async function run(){
 const now=Date.now(),first=now-71*60000,second=first+11*60000
 const logs=[second,first].map(start=>({start,end:start+HOUR,super:false}))
 assert.equal(sessionAt(spans(logs),now).end-now,49*60000)
 assert.equal(sessionAt(spans(logs),first+2*HOUR),undefined)
 // Keep tier-boundary scenarios independent of the empty first-run profile.
 Object.assign(s,{name:'Test Player',c:200,r:120,e:60,l:20,b:60,ab:50,d:10,cash:2,total:100})
 Object.assign(s,{converted:[],assets:[],payouts:[],boosts:[],income:[],checks:[],plots:0,stamps:0,plotQty:10,payMode:0,payTarget:10,incomeWindow:1})
 accrue();captureRate();memberships()
 {
 const original=s
 s=structuredClone(s)
 const iv=investments,day=today(),start=dateKey(dayNo(day)-365),prior=dateKey(dayNo(day)-1)
 const payout={amount:10,date:start,note:'',paid:true,deducted:false}
 s.payouts=[{...payout,paid:false},payout]
 const base={c:150,r:0,e:0,l:0,b:11,h:20,event:50}
 const trade={kind:'stock',source:1,amount:6,symbol:'AAPL',entry:100,fee:1,date:start,ab:150,base,exact:null,points:[],refresh:true}
 const q={date:day,price:60,income:.5,factor:2,sold:true,exit:.25,auto:false}
 const etf={...trade,amount:4,symbol:'VOO',ab:100,points:[q],refresh:false}
 const sim={...trade,kind:'whatif',source:null,amount:10,ab:250,refresh:false}
 s.investments=iv.read([trade,etf,sim],s.payouts)
 assert.equal(iv.used(1),10)
 assert.equal(iv.available(1),0)
 assert.equal(iv.available(1,0),6)
 assert.equal(iv.fits(1,{...payout,paid:false}),false)
 assert.equal(iv.fits(1,{...payout,amount:9}),false)
 assert.equal(iv.fits(1,{...payout,date:prior}),false)
 assert.equal(iv.fits(1,payout),true)
 assert.doesNotMatch(withdrawalPage(),/investPaid:/)
 const m=iv.land(trade),v=iv.value(trade,q)
 assert.equal(m.before,30);assert.equal(m.after,20);assert(m.year<0)
 assert.equal(v.days,365);assert.equal(v.shares,.1);assert.equal(v.rent,m.year)
 assert.equal(v.stock,6.25);assert.equal(v.gain,.25);assert.equal(v.gap,v.stock-v.rent)
 assert.equal(iv.land({...sim,ab:99}).year,0)
 const parcel={...sim,kind:'parcel',exact:{c:0,r:0,e:0,l:1},ab:100}
 assert.equal(iv.land(parcel).year,rentYear({...base,l:1},0,0,20,50)-rentYear(base,0,0,20,50))
 const csv='date,open,high,low,close,volume\n'+prior+',1,1,1,2,100\n'+day+',1,1,1,3,200'
 const rows=iv.quotes(csv)
 assert.equal(rows.at(-1).price,3)
 for(const bad of ['bad',csv.replace(day,prior),csv.replace(',3,',',NaN,'),csv.split('\n').slice(0,2).join('\n').replace(prior,start)])assert.throws(()=>iv.quotes(bad))
 const updated=iv.appendPrices(trade,rows)
 assert.equal(updated.points.length,2)
 assert.equal(iv.appendPrices(updated,rows),updated)
 assert.equal(iv.appendPrices({...trade,points:[q]},rows).points.length,1)
 assert.equal(iv.appendPrices({...trade,points:[{...q,sold:false,exit:0,date:prior}]},rows).points.at(-1).factor,2)
 for(const invalid of [{source:0},{source:10},{amount:11},{amount:1.001},{entry:0},{fee:6},{symbol:'<script>'},{base:{...base,h:25}},{points:[q,q]},{points:[{...q,date:prior},q]},{points:[{...q,price:-1}]},{points:[{...q,factor:0}]},{points:[{...q,date:'2001-01-01'}]}]){
 assert.throws(()=>iv.read([{...trade,...invalid}],s.payouts))
 }
 assert.throws(()=>iv.read([trade,trade],s.payouts))
 s.investments=iv.read([updated,etf,sim,parcel],s.payouts)
 for(const data of [{version:2,profile:s},{version:3,app:'ParcelPilot',created:now,users:[s,s],active:1}]){
 const restored=parseBackup(JSON.stringify(data))
 for(const player of restored.users)assert.deepEqual(player.investments,s.investments)
 if(data.version===3){restored.users[0].investments[0].points.pop();assert.equal(restored.users[1].investments[0].points.length,2)}
 }
 assert.deepEqual(readPlayer({...s,investments:undefined}).investments,[])
 assert.match(iv.report(),/Recorded parcels/)
 assert.doesNotMatch(iv.report(),/NaN|Infinity|undefined/)
 iv.unlink(0);s.payouts.shift()
 assert.equal(iv.available(0),0)
 assert.equal(s.investments[2].source,null)
 s=original
 console.log('Passed investment allocations, stock prices, sales, splits, tier changes and investment restores')
 }
 {
 const original=s
 s=structuredClone(s)
 assert.equal(accuracyData({enough:true,last:{at:2},first:{at:0},points:[{a:0,b:0},{a:1,b:1.5},{a:2,b:2}],actual:2,projected:2}).score,.5)
 assert.equal(accuracyData({enough:false}),null)
 assert.equal(waitModel(36.5,10,200,1,10).net,-8)
 assert.equal(waitModel(36.5,10,200,1,0).net,null)
 assert.equal(profitModel({cashNet:-10,balance:0},1,0).day,11)
 assert.equal(profitModel({cashNet:-100,balance:0},1,50).day,null)
 assert.equal(profitModel({cashNet:0,balance:4},1,0).day,1)
 Object.assign(s,{c:50,r:30,e:15,l:5})
 assert(Math.abs(luckData().lift)<1e-8)
 const delay=parseEventTimer('6D 3H 26M 4S')
 assert.equal(delay,530764000)
 assert.equal(parseEventTimer('6:03:26:04'),delay)
 assert.equal(parseEventTimer('03:26:04'),delay-6*DAY)
 assert.equal(parseEventTimer('1h 60m'),null)
 assert.equal(parseEventTimer(''),null)
 assert.equal(parseEventTimer('3m'),180000)
 const seen='2026-12-24T11:34:56',finish=+new Date('2026-12-25T16:00:00')
 for(const timer of ['1D 4H 25M 4S','EVENT ENDS 1D 4H 25M 4S','1:04:25:04','28h25m4s']){
 assert.equal(eventTimerAt(timer,seen,true),finish)
 }
 assert.equal(eventTimerAt('Event begins 2h',seen,false),+new Date(seen)+2*HOUR)
 assert.equal(eventTimerAt('0s',seen,true),+new Date(seen))
 assert.equal(eventTimerAt('1D','2026-03-07T12:00',true),+new Date('2026-03-08T13:00'))
 assert(Number.isNaN(eventTimerAt('1h','',true)))
 for(const bad of ['','EVENT BEGINS 30M','1D 4H 90M 4S','EVENT ENDS']){
 assert(Number.isNaN(eventTimerAt(bad,seen,true)))
 }
 assert.match(eventTimerFields(true),/Event ends in/)
 assert.match(eventTimerFields(false),/Event begins in/)
 assert.equal(eventClock(now+delay,now+delay+DAY,now),'Starts in 6d 3h 26m 4s')
 assert.equal(eventClock(now,now+HOUR,now),'Ends in 1h 0m 0s')
 assert.equal(eventClock(now-HOUR,now,now),'Finished')
 const e={start:now-HOUR,end:now+HOUR,hours:2}
 const pending={start:now+300000,end:null,hours:null}
 importEvents(s,JSON.parse(JSON.stringify({events:[pending]})))
 assert.deepEqual(s.events,[pending])
 assert.match(eventPlanner(),/Start saved/)
 assert.match(eventPlanner(),/estimated 32h/);assert.doesNotMatch(eventPlanner(),/Finished|NaN/)
 assert(currentAlerts(now).some(a=>a.id==='planning'+pending.start))
 assert(currentAlerts(pending.start).some(a=>a.id==='confirm'+pending.start))
 assert.equal(eventClock(now,null,now),'Start time reached')
 assert.throws(()=>importEvents({},{events:[pending,e]}))
 assert.throws(()=>importEvents({},{events:[pending,pending]}))
 assert(!eventConflict(pending,{start:pending.start+DAY,end:null}))
 s.events=[{...pending,start:now-10000}]
 assert.match(eventPlanner(),/Add end date/)
 assert.match(eventPlanner(),/data-act="eventEnd:0"/)
 importEvents(s,{events:[e]})
 assert.throws(()=>importEvents({},{events:[e,e]}))
 assert.equal(eventStats(e,now).missed,1)
 assert(eventStats(e,now).missedRent>0)
 s.boosts=[{start:e.start,end:now,super:true}]
 assert.equal(eventStats(e,now).logged,1)
 assert.equal(eventStats(e,now).missedRent,0)
 assert(Array.isArray(healthChecks()))
 for(reportTab=0;reportTab<reportRoutes.length;reportTab++)assert.doesNotMatch(reportHome(),/NaN|Infinity|undefined/)
 reportTab=0
 const other={name:'<Guest>',c:200,r:120,e:60,l:20,passport:15,total:null,at:now}
 s.rivals=readRivals([other])
 assert.equal(boardTotal(other),400)
 assert.equal(rankedPlayers(0,0,0).find(x=>x.id===0).base,rentYear({...other,b:31},0,0,0,0)/365)
 assert.equal(rankedPlayers(24,0,0)[0].id,0)
 assert.equal(rankedPlayers(0,0,2).at(-1).score,-1)
 assert.match(leaderboard(),/&lt;Guest&gt;/)
 assert.deepEqual(readPlayer(s).rivals,[other])
 assert.throws(()=>readRivals([other,other]))
 assert.throws(()=>readRivals([{...other,l:-2}]))
 assert.throws(()=>readRivals([{...other,passport:22}]))
 const startShot={...other,total:10,at:now-2*DAY}
 const daily=rentYear(boardHolding(other),0,0,12,0)/365
 const endShot={...other,total:10+2*daily}
 const series=playerSeries(other.name,[endShot,startShot])
 s.rivals=[series]
 assert.deepEqual(readPlayer(s).rivals,s.rivals)
 assert.equal(series.at,now)
 assert.equal(series.past.length,1)
 assert.throws(()=>playerSeries(other.name,[endShot,endShot]))
 const trend=playerTrend(shotList(series))
 assert(Math.abs(trend.hours-12)<1e-6&&trend.min<trend.hours)
 assert(Math.abs(trend.pace-daily)<1e-8)
 assert.equal(playerTrend([startShot,{...endShot,l:99}]).hours,null)
 assert.equal(playerTrend([startShot,{...endShot,total:1}]).pace,null)
 assert.equal(playerTrend([endShot]).pace,null)
 const x1={id:-1,day:2,total:1,stats:{pace:null}},x2={id:0,day:1,stats:{last:{total:10,at:now-DAY}}}
 assert.equal(raceModel(x1,x2,now).days,10)
 assert.equal(raceModel(x1,x2,now,true),null)
 assert.equal(raceModel({...x1,day:0},x2,now).days,null)
 assert.match(leaderboard(),/Snapshot history/)
 assert.doesNotMatch(duelPanel(...rankedPlayers(12,0,0)),/NaN|Infinity|undefined/)
 console.log('Passed leaderboard history, backups, timing, stable boost inference and overtake projections')
 delete s.rivals
 {
 const original=s
 s={...make('Active'),c:150,ab:600,b:101,forecastSource:'custom',h:24,srb:0,total:12}
 assert.match(eventShortcut(now),/No 50× boosts scheduled/)
 assert.match(dailyLinks(),/Upcoming events/)
 assert.match(eventShortcut(now),/data-act="addEvent"/)
 s.events=[{start:now-3*DAY,end:now-DAY,hours:4},e,pending]
 assert.match(eventShortcut(now),/Ends in 1h 0m 0s/)
 assert.match(eventShortcut(now+HOUR),/Est. end/)
 assert.match(eventPlanner(),/Past events \(1\)/)
 assert.match(eventPlanner(),/data-act="eventEnd:0">Edit end date/)
 assert.match(eventPlanner(),/data-act="eventEnd:1">Edit end date/)
 assert.match(eventPlanner(),/data-act="eventEnd:2">Add end date/)
 s.events=[pending]
 assert.match(eventShortcut(now),/Starts in 0h 5m 0s/)
 for(const index of [2,4,5]){
  reportTab=index
  const nav=primaryNav(11,true)
  assert.equal(nav.match(/class="active"/g).length,1)
  assert(nav.includes('class="active" data-act="report:'+index+'"'))
 }
 reportTab=0
 assert.match(leaderboard(),/Start your leaderboard/)
 const rival={...other,name:'<First>',c:150,r:0,e:0,l:0,passport:25}
 s.rivals=readRivals([rival,{...other,name:'Ahead',c:300,total:40}])
 const board=boardPosition(rankedPlayers(24,0,1))
 assert.equal(board.rank(board.me),2)
 assert.equal(board.rank(board.valid[2]),2)
 assert.equal(board.opponent.name,'Ahead')
 assert.equal(boardGap(board.valid[2],board.me,1),'Tied with you')
 assert.equal(boardPosition(rankedPlayers(24,0,4)).valid.length,0)
 assert.equal(boardPosition(rankedPlayers(24,0,2)).valid.length,2)
 assert.match(leaderboard(),/Compare with me/)
 const target=annual(0,0,24,0)/365*1.005
 const plan=catchUpPlan(target,24,0)
 assert.equal(plan.hours,null)
 assert(plan.assets.p>1)
 assert(annual(plan.assets.p,0,24,0)/365>=target)
 for(let j=0;j<plan.assets.p;j++)assert(annual(j,0,24,0)/365<target)
 const extra=catchUpPlan(annual(0,0,12.25,0)/365-.0000001,10,0)
 assert.equal(extra.hours,12.25)
 assert.equal(catchUpPlan(0,0,0),null)
 s.readings=[{at:now-10*DAY,total:6},{at:now-2*DAY,total:11},{at:now,total:12}]
 s.rivals=[series,{...other,name:'Missing'}]
 for(boardSort=0;boardSort<boardMetrics.length;boardSort++){
  for(boardMode=0;boardMode<3;boardMode++){
   const {h,event}=boardSchedule(boardMode),players=rankedPlayers(h,event,boardSort)
   const me=players.find(p=>p.id<0),tracked=players.find(p=>p.id===0),unknown=players.find(p=>p.id===1)
   assert.equal(recentPace(me).pace,.5)
   assert.equal(recentPace(unknown),null)
   assert.doesNotMatch(leaderboard(),/NaN|Infinity|undefined|<Guest>/)
   const parts=rentDrivers(me,tracked),reverse=rentDrivers(tracked,me)
   assert(Math.abs(sum(parts,x=>x.value)-(me.day-tracked.day)*365)<1e-8)
   parts.forEach((x,j)=>assert(Math.abs(x.value+reverse[j].value)<1e-8))
   assert.match(duelPanel(me,tracked,1),/Rent gained since first reading/)
   assert.match(duelPanel(me,tracked,2,boardMode,365,true),/Day 365/)
   assert.match(duelPanel(me,unknown,2),/Add a lifetime rent reading/)
   assert.doesNotMatch(duelPanel(tracked,unknown),/How to match/)
   for(const tab of [0,1,2])assert.doesNotMatch(duelPanel(me,tracked,tab),/NaN|Infinity|undefined|<Guest>/)
  }
 }
 boardSort=boardMode=0
 s.c=0
 const blank=rankedPlayers(24,0,5).find(p=>p.id<0)
 assert.equal(blank.score,-1)
 assert.equal(blank.eff,null)
 assert.doesNotMatch(duelPanel(blank,rankedPlayers(24,0,5)[0]),/NaN|Infinity|undefined/)
 s=original
 console.log('Passed event discovery, tied ranks, rent drivers, tier crossings, growth, race and missing data')
 }
 s.logs=[31,65].map(days=>({club:0,date:dateKey(dayNo(today())-days),price:50,ab:3000}))
 assert(renewalData(0).worth)
 s.logs[0].ab=0
 assert(!renewalData(0).worth)
 s=original
 console.log('Passed report screens, accuracy, waiting, profitability, parcel mix, event windows and subscription checks')
 }
 {
 const labHTML=plotLab(),chartHTML=insights()
 const chartCSS=fs.readFileSync(__dirname+'/dist/insights.css','utf8')
 const chartGrid=chartHTML.match(/class="plotArea">\s*<div class="([\w-]+)"/)?.[1]
 assert(chartGrid&&chartCSS.includes('.'+chartGrid+' span{position:absolute'),'Chart gridlines missing')
 const absolute=new Set([...chartCSS.matchAll(/([^{}]+)\{[^{}]*position:\s*absolute/g)].flatMap(m=>[...m[1].matchAll(/\.([\w-]+)/g)].map(x=>x[1])))
 for(const match of labHTML.matchAll(/class="([^"]+)"/g)){
 for(const name of match[1].split(/\s+/))assert(!absolute.has(name),'Plot Lab uses an absolute chart selector: '+name)
 }
 assert.match(labHTML,/^<div class="grid equal /)
 console.log('Passed Plot Lab layout isolation and Performance gridline tests')
 }
 {
 for(let n=0;n<=11;n++){
 const nav=primaryNav(n)
 assert.equal(nav.match(/<button/g).length,6)
 assert.equal(nav.match(/class="active"/g).length,1)
 assert.equal(nav.includes('class="active" data-act="page:10"'),n===10)
 }
 assert.equal(routes[12],'challenges')
 console.log('Passed primary navigation across all 12 pages')
 const state=s,originalShow=show,originalWarn=warn,oldRender=render,oldPage=page
 s=structuredClone(s)
 const stop={},opened=[],k=monthKey()
 render=()=>{};warn=()=>false
 show=(title,body,submit,save)=>{opened.push({title,body,submit,save});throw stop}
 assert.equal(tierAB(15),1030)
 assert.equal(tierAB(15,freeTrack),294)
 assert.equal(tierAB(9),325)
 assert.equal(tierAB(10),400)
 assert.equal(tierAB(8),265)
 assert.match(seasonPage(),/Set your tier/)
 for(let n=0;n<=15;n++){
 view.onchange({target:{dataset:{season:'level'},value:String(n)}})
 assert.equal(seasonTier(k),n)
 const html=seasonPage()
 assert(!/NaN|undefined|Infinity/.test(html))
 const free=[0,5,5,15,27,39,54,69,84,99,119,144,184,234,294,294][n]
 assert(html.includes('Free track</span><strong>'+fmt(free)+' AB'))
 assert(html.includes('Extra with pass</span><strong>'+fmt(tierAB(n))+' AB'))
 }
 for(const offset of [-1,-2,0]){
 assert.throws(()=>act('seasonEdit',monthKey(offset)),e=>e===stop)
 const save=opened.at(-1).save
 assert.equal(save({level:'10',points:'400',actual:''}),false)
 save({level:'10',points:'640',actual:''})
 }
 assert.match(seasonPage(),/lowest result/)
 assert.throws(()=>act('seasonPay','once'),e=>e===stop)
 assert.match(opened.at(-1).body,/14.99/)
 const payment={date:today(),price:'14.99',note:'season',ab:'400',season:k}
 opened.at(-1).save(payment)
 assert.equal(opened.at(-1).save(payment),false)
 assert.match(seasonPage(),/Already covered/)
 assert.equal(readPlayer(s).logs.at(-1).season,k)
 assert.throws(()=>readPlayer({...s,logs:[...s.logs,...s.logs]}))
 assert.throws(()=>readPlayer({...s,checks:[{date:'2026-02-30',balance:0,used:0}]}))
 assert.throws(()=>readPlayer({...s,assets:[{at:now,date:today(),source:0,cost:500,c:5,r:0,e:0,l:0,b:0}]}))
 assert.equal(readPlayer(s).seasons[k].level,10)
 assert.throws(()=>act('seasonToggle'),e=>e===stop)
 opened.at(-1).save({start:monthKey(1)})
 assert.equal(monthlyFees(),9.99)
 for(let j=0;j<6;j++){
 act('storePick',String(j))
 assert.equal(s.pack,[100,110,900,990,2400,2550][j])
 assert.match(storeCompare(),/Use the browser/)
 }
 assert.equal(Math.ceil(bestRate()*14.99),383)
 assert.equal(Math.ceil(bestRate()*9.99),255)
 s.offers=structuredClone(storeDefaults);s.offers[2][1]=2600
 assert.match(storeCompare(),/Use the app/)
 assert.deepEqual(readPlayer(s).offers,s.offers)
 s.focus={mark:10,reserve:5};s.goal=4
 assert(!passModel().score(1030,14.99).ok)
 show=originalShow;render=oldRender;warn=originalWarn;page=oldPage;s=state
 console.log('Passed 16 challenge states, tier thresholds, tracking, pass payments, history, store choices and backups')
 }
 {
 const state=s,originalShow=show,originalWarn=warn
 s=structuredClone(s)
 const stop={},opened=[]
 show=(title,body,submit,save,kind)=>{opened.push({title,body,submit,save,kind});throw stop}
 for(const route of ['quick','dailyBalances','sync','measured','checkin','past']){
 assert.throws(()=>act(route),e=>e===stop)
 const screen=opened.at(-1)
 assert.equal(screen.title,'Update player stats')
 assert.equal(screen.save.toString().includes('savePlayerStats'),true)
 for(const name of ['ab','d','at','cash','total','used','checkin','c','r','e','l','b'])assert(screen.body.includes('name="'+name+'"'))
 assert(screen.body.includes('scanPanel'))
 }
 show=originalShow
 warn=()=>false
 const draft={...Object.fromEntries(['ab','d','c','r','e','l','b'].map(k=>[k,String(s[k])])),at:readingTime(now),cash:'',total:'',used:'0'}
 const anchor=s.anchor
 savePlayerStats({...draft,c:'201'},now)
 assert.equal(s.c,201);assert.equal(s.assets.length,0);assert.equal(s.checks.length,0);assert.equal(s.anchor,anchor)
 draft.c='201'
 const bad=JSON.stringify(s)
 assert.equal(savePlayerStats({...draft,ab:'999',total:'4',cash:'9'},now),false)
 assert.equal(JSON.stringify(s),bad)
 savePlayerStats({...draft,cash:'2',total:'100'},now)
 assert.equal(s.checks.length,0);assert.equal(s.readings.length,1)
 const scan={...draft,cash:'2.50',total:'100.50',ab:'125',d:'15',checkin:'on',used:'120'}
 savePlayerStats(scan,now)
 assert.equal(s.ab,125);assert.equal(s.checks[0].used,120);assert.equal(s.readings.length,1)
 savePlayerStats({...scan,at:readingTime(now-DAY),ab:'10',total:'90',cash:'1'},now)
 assert.equal(s.ab,125);assert.equal(s.checks[0].balance,10);assert.equal(s.total>=100.50,true)
 savePlayerStats({...scan,at:readingTime(now+HOUR),ab:'300',cash:'3'},now)
 assert.equal(s.ab,125);assert.equal(s.nextReading.cash,3)
 s=state;warn=originalWarn
 console.log('Passed shared player editor routes, corrections, validation, history and scheduling')
 }
 {
 const oldDB=db
 const player={...s,logs:[{date:today(),ab:400,price:18,note:'test'}],assets:[{date:today(),at:now,cost:100,source:0,apply:true,debit:true,c:1,r:0,e:0,l:0,b:0}],boosts:logs,checks:[{date:today(),balance:50,used:100}],payouts:[{date:today(),amount:5,note:'ok',paid:true,deducted:true}]}
 db={active:1,users:[player,make('Second')]}
 const data=parseBackup(backupData())
 assert.equal(data.active,1)
 assert.equal(data.users[0].assets[0].source,0)
 assert.equal(data.users[0].boosts.length,2)
 assert.equal(data.users[0].checks[0].balance,50)
 assert.equal(data.users[0].payouts[0].amount,5)
 assert.equal(parseBackup(JSON.stringify({version:2,profile:player})).users[0].name,s.name)
 const next=appendPlayers(oldDB,data)
 assert.equal(next.users[1].name,s.name+' (2)')
 assert.equal(next.active,2)
 assert.equal(oldDB.users.length,1)
 assert.throws(()=>parseBackup('{'))
 data.users[1].ab=-1
 assert.throws(()=>parseBackup(JSON.stringify({...data,version:3,app:'ParcelPilot'})))
 const writes=[]
 const folder={queryPermission:async()=>'granted',getFileHandle:async name=>({createWritable:async()=>({write:async t=>writes.push([name,t]),close:async()=>{}})})}
 const oldStatus=vaultStatus,oldStore=vaultStore,oldToast=toast
 vaultStatus=()=>{};vaultStore=async()=>{};toast=()=>{}
 global.localStorage={getItem:()=> 'test'}
 Object.assign(vault,{id:'test',folder})
 await writeBackup()
 db.users[1].ab=876
 await writeBackup()
 assert.equal(writes.length,2)
 assert.equal(writes[0][0],writes[1][0])
 assert.equal(parseBackup(writes[1][1]).users[1].ab,876)
 folder.queryPermission=async()=>'denied'
 await writeBackup()
 assert(vault.paused);assert.equal(writes.length,2)
 Object.assign(vault,{folder:null,paused:false})
 delete global.localStorage
 vaultStatus=oldStatus;vaultStore=oldStore;toast=oldToast
 db=oldDB
 console.log('Passed backup, restore, daily updates, validation and permission checks')
 }
 assert.equal(owned(),400)
 assert.equal(bonus(s.b),15)
 assert.equal(bonus(s.b+1),20)
 assert.equal(s.forecastSource,'logged')
 {
 const prev=s
 s=structuredClone(s);s.forecastSource='custom';s.h=24;s.srb=0;s.boosts=[]
 const rate=snapshot(),start=now-3*HOUR
 assert.equal(liveRates(now).current,rate.rate*HOUR)
 assert.equal(intervalRent(start,now,rate,[]),3*HOUR*rate.rate)
 const queue=spans([{start,end:start+HOUR},{start:start+60000,end:start+HOUR+60000},{start:start+HOUR,end:start+HOUR*1.5,overlay:true,super:true}])
 const expected=rate.rate*HOUR*(1+1.5*rate.mult+.5*50)
 assert(Math.abs(intervalRent(start,now,rate,queue)-expected)<1e-9)
 assert(Math.abs(linkedRent(start,now,{rate:0,mult:10},rate)-3*HOUR*rate.rate)<1e-9)
 s.boosts=[{start,end:start+HOUR}]
 assert.equal(overlapTotals(queue,start+2*HOUR,now).total,0)
 s.subOverride=true;s.subH=15;s.subEvent=1
 assert.equal(labSchedule('season').h,24)
 toggleOverride('season');s.seasonH=6
 assert.equal(labSchedule('season').h,6);assert.equal(labSchedule('sub').h,15)
 assert.equal(readPlayer(s).seasonH,6)
 s=prev
 console.log('Passed forecast separation, queue accounting, independent Labs and live rate checks')
 }
 assert.equal(annual(),annual(0,0,0,0))
 s.forecastSource='custom'
 assert(annual(35)>annual(36))
 assert(plotEstimate(36,now,0).after>plotEstimate(36,now,0).before)
 assert(plotEstimate(36,now,1).after<plotEstimate(36,now,1).before)
 {
 const prior=s,priorDash=structuredClone(dash),date='2026-02-10',t=midnight(date)
 s={...s,checks:[{date,balance:23,used:0}],boosts:[{start:t,end:t+2*HOUR},{start:t+HOUR,end:t+4*HOUR,overlay:true,super:true}],rentRates:[{at:t,mult:10,rate:1.15/HOUR,passport:15}],rateArchive:[],readings:[{at:t,total:50,cash:3,year:300},{at:t+HOUR,total:51.25,cash:4.25,year:300}],logs:[{date,ab:400,price:15,note:'Paid'}],payouts:[{date,paid:true,amount:5},{date,paid:false,amount:20}],income:[{date,source:0,ab:36}],converted:[{date,ab:25,amount:1}],assets:[{date,at:t,r:1,c:0,e:0,l:0,b:0,source:0,cost:100}]}
 Object.assign(dash,{from:date,to:'2026-02-12',range:6})
 const report=analysisData(dash.from,dash.to)
 const row=report.daily[0],near=(a,b)=>assert(Math.abs(a-b)<.00001,a+' vs '+b)
 near(row.measured,1.25);near(row.a,2);near(row.special,1);near(row.b,36);near(row.net,-10)
 near(row.rent,(10+50+22)*1.15);near(row.eventLoss,2*49*1.15);near(row.potential,(21*10+3*50)*1.15)
 near(row.raw+row.normalBonus+row.eventBonus+row.passport,row.rent)
 const csv=analyticsCSV().split('\r\n')
 assert.equal(csv.length,4);assert(csv.every(x=>x.split(',').length===csv[0].split(',').length));near(+csv[1].split(',')[1],row.rent)
 for(const range of [0,1,2,3,4,5,6,7]){
 dash.range=range
 for(const tab of [0,1,2,3]){
 dash.tab=tab
 for(const group of [0,1,2]){
 dash.group=group;dash.measured=group===2
 const html=insights()
 assert(!/NaN|Infinity|undefined/.test(html),[range,tab,group,html.match(/.{0,50}(NaN|Infinity|undefined).{0,50}/)?.[0]].join(' '))
 }
 }
 }
 Object.assign(dash,priorDash);s=prior
 console.log('Passed 96 Performance combinations, cash, event overlay, passport, time windows and CSV')
 }
 {
 const original=s,clock=Date.now
 const t=Math.floor(now/1000)*1000-3*HOUR,mid=t+HOUR
 const e={start:mid-100,end:mid+HOUR+100,hours:0}
 const ads=[t,t+1000,t+2000].map(start=>({start,end:start+HOUR,super:false}))
 const same=(n,m)=>assert(Math.abs(n-m)<1e-8,n+' vs '+m)
 const r={at:t,rate:1/HOUR,avg:1/HOUR,passport:0,mult:30}
 s={...make('Test stack'),c:1,assets:[],converted:[],checks:[],income:[],payouts:[],boosts:ads,events:[e],
  stamp:t,anchor:t,rentRates:[r],autoEvents:true}
 try{
 Date.now=()=>t+3*HOUR
 const parts=spans(ads)
 assert.deepEqual(parts.map(v=>v.super),[false,true,false])
 assert.equal(boostStats(e.start-1).active.super,false)
 assert.equal(boostStats(e.start).active.super,true)
 assert.equal(boostStats(e.end-1).active.end,t+3*HOUR)
 assert.equal(boostStats(e.end).active.super,false)
 assert.equal(boostStats(e.end).active.parts.length,3)
 assert.equal(boostStats(t+3*HOUR).active,undefined)
 assert.equal(boostStats(mid).special,100)
 assert.equal(stackLength(26000),'26s')
 assert.equal(boostStats(mid).total,HOUR)
 assert.equal(liveRates(e.start).mult,50)
 assert.equal(liveRates(e.end).mult,30)
 const expected=110+20*200/HOUR
 same(intervalRent(t,Date.now(),r,parts),expected)
 same(sessionIncome(boostStats(mid).active,mid).earned,30+20*100/HOUR)
 same(eventStats(e,e.end).logged,1+200/HOUR)
 assert.equal(eventStats(e,e.end).missedRent,0)
 assert.match(activityFeed(),/50×/)
 assert.doesNotMatch(boostPanel()+eventPlanner(),/boostSpecial|Log 50×|NaN/)
 const perf=performanceData(2,Date.now()).daily
 same(totalOf(perf,'rent'),expected)
 same(totalOf(perf,'eventHours'),1+200/HOUR)
 same(totalOf(perf,'special'),1+200/HOUR)
 same(totalOf(perf,'eventLoss'),0)
 // Resume after both boundaries. Editing a schedule must not change ad times.
 accrue()
 same(s.cash,expected)
 recompute(ads,[])
 same(s.cash,90)
 recompute(ads,[{...e,start:t,end:mid}])
 same(s.total,110)
 assert.equal(boostStats(mid).active.super,false)
 recompute(ads,[{start:t,end:null,hours:null}])
 same(s.cash,150)
 assert.equal(boostStats(t+32*HOUR).live,null)
 const next={start:mid,end:mid+HOUR,hours:1}
 assert.equal(eventWindows([...s.events,next])[0].end,mid)
 assert.equal(spans(ads,eventWindows([...s.events,next]))[0].end,next.end)
 assert.equal(spans([...ads,{...e,super:true,overlay:true}])[0].end,t+3*HOUR)
 assert.equal(spans([]).length,0)
 recompute([])
 same(s.cash,3)
 assert.equal(liveRates(mid).current,liveRates(mid).base)
 assert.equal(liveRates(mid).mult,50)
 assert.equal(boostStats(mid).special,0)
 same(totalOf(performanceData(2,Date.now()).daily,'eventLoss'),147)
 // The former release already credited regular rent since this game reading.
 s={...s,boosts:ads,autoEvents:undefined,cash:60,total:100,anchor:mid}
 accrue()
 same(s.cash,100);same(s.total,140)
 for(const data of [{version:2,profile:s},{version:3,app:'ParcelPilot',created:now,users:[s,s],active:0}]){
 const saved=parseBackup(JSON.stringify(data))
 assert.equal(appendPlayers({users:[s]},saved).users[1].name,'Test stack (2)')
 s=saved.users[0];accrue()
 same(s.cash,100);same(s.total,140)
 assert.equal(s.events[0].end,null)
 }
 recompute(ads,[])
 same(s.cash,60)
 s.events=[{start:mid,end:mid+HOUR/2,hours:0}]
 const draft=boostDraft({stack:true,minutes:60},-1,t+2000)
 assert.equal(draft.q.start,t+3*HOUR)
 assert.equal(boostSplit(boostQueue(ads)[1],draft.intervals),'30m regular · 30m at 50×')
 }finally{Date.now=clock;s=original}
 console.log('Passed automatic SRB boundaries, idle gaps, analytics, edits, migration and backup restores')
 }
 {
 const original=s,oldWarn=warn
 try{
 const start=now-2*HOUR,end=now+3*HOUR
 const pending={start,end:null,hours:null},next={start:end+HOUR,end:null,hours:null}
 s={...make('Event test'),events:[pending,next],boosts:[{start,end:start+4*HOUR}],rentRates:[],stamp:now,anchor:now}
 warn=()=>false
 assert.equal(eventLocalTime(readingTime(start),start),start)
 assert.equal(eventLocalTime('2026-12-25T09:00'),+new Date(2026,11,25,9))
 assert(Number.isNaN(eventLocalTime('2026-03-08T02:30')))
 const fold=Date.parse('2026-11-01T01:30:00-06:00')
 assert.equal(eventLocalTime('2026-11-01T01:30',fold),fold)
 assert.equal(saveEvent(0,eventWithEnd(pending,start)),false)
 assert.equal(saveEvent(0,eventWithEnd(pending,next.start+1)),false)
 assert.equal(s.events[0].end,null)
 saveEvent(0,eventWithEnd(pending,next.start))
 assert.equal(boostStats(now).live.estimated,false)
 assert.equal(s.events[0].end,next.start)
 saveEvent(0,eventWithEnd({...s.events[0],hours:4},start+HOUR))
 assert.equal(s.events[0].hours,1)
 assert.equal(boostStats(now).active.super,false)
 assert.equal(boostStats(now).special,HOUR)
 const corrected=eventTimerAt('EVENT ENDS 3H',readingTime(now),true)
 saveEvent(0,eventWithEnd(s.events[0],corrected))
 assert.equal(s.events[0].start,start)
 assert.equal(s.events[0].end,Math.floor(end/1000)*1000)
 assert.equal(s.events[0].hours,1)
 assert.equal(boostStats(now).active.super,true)
 for(const data of [{version:2,profile:s},{app:'ParcelPilot',version:3,created:now,users:[s,s],active:1}]){
 const restored=parseBackup(JSON.stringify(data))
 assert.deepEqual(restored.users[restored.active].events,s.events)
 }
 }finally{s=original;warn=oldWarn}
 console.log('Passed exact event dates, overlap checks, past corrections, local time and restores')
 }
 const original=JSON.stringify(s)
 s.forecastSource='logged'
 assert.equal(boostStats(now).h,0)
 s.boosts=[{start:now-HOUR/2,end:now+HOUR/2},{start:now-HOUR/4,end:now+HOUR*3/4}]
 assert.equal(boostStats(now).h,.5)
 assert.equal(boostStats(now).active.end,now+1.5*HOUR)
 s.boosts=[{start:now-2*DAY,end:now-2*DAY+4*HOUR},{start:now-HOUR,end:now,super:true}]
 assert.equal(boostStats(now).h,2.5)
 assert.equal(boostStats(now).event,365/24)
 s.forecastSource='custom'
 assert.equal(boostStats(now).h,20)
 const savedRender=render
 render=()=>{}
 {
 const previous=s.period
 delete s.forecastSource
 assert.equal(boostStats(now).h,20)
 for(const [i,factor] of [1/365,7/365,1/12,1].entries()){
 s.period=i
 for(const mode of ['custom','logged']){
 s.forecastSource=mode
 const estimate=rentForecast(now)
 const boosted=annual(0,0,2.5,365/24)*factor,base=annual(0,0,0,0)*factor
 assert.equal(estimate.amount,money(boosted))
 assert.equal(estimate.base,money(base))
 assert.equal(estimate.gain,money(boosted-base))
 assert.equal(estimate.hours,'2.5h')
 }
 }
 s.forecastSource='custom'
 const history=s.boosts
 s.boosts=[]
 assert.equal(rentForecast(now).amount,rentForecast(now).base)
 assert.equal(rentForecast(now).gain,money(0))
 s.boosts=history
 s.period=previous
 }
 for(const key of ['lab','sub','plot']){
 s[key+'Source']=1
 assert.equal(labSchedule(key,now).h,20)
 s.forecastSource='logged'
 assert.equal(labSchedule(key,now).h,2.5)
 assert(estimatePicker(key).includes('Logged'))
 act('override',key)
 s.forecastSource='custom'
 updateField(key+'H',8)
 updateField(key+'Event',12)
 assert.equal(labSchedule(key).h,8)
 assert.equal(labSchedule(key).event,12)
 assert.equal(boostStats().h,20)
 act('override',key)
 assert.equal(labSchedule(key).h,20)
 act('override',key)
 assert.equal(labSchedule(key).h,8)
 }
 assert.equal(savedPlan(1000,null,true).h,8)
 assert.equal(memberSimulation(0).h,8)
 assert.equal(plotEstimate(10).x.h,8)
 act('override','plot');assert.equal(plotEstimate(10).x.h,20)
 assert.equal(labSchedule('lab').h,8)
 assert.equal(labSchedule('sub').h,8)
 const restored={};importForecast(restored,s)
 assert.equal(restored.plotOverride,false)
 assert.equal(restored.labOverride,true)
 assert.equal(restored.plotH,8)
 act('plotQty','12');assert.equal(s.plotQty,12)
 act('plotPeriod','2');assert.equal(s.plotPeriod,2)
 render=savedRender
 db.users[0]=s=JSON.parse(original)
 const baseline=annual(),start=now-DAY
 logReading({at:start,total:100,cash:10})
 logReading({at:now,total:101,cash:1})
 {
 const before=s,mid=+new Date('2026-11-11T00:00:00')
 const one={at:mid-HOUR,rate:1/HOUR,avg:1/HOUR,mult:10,manual:false}
 s={...before,rentRates:[one],boosts:[{start:mid-HOUR/2,end:mid+HOUR/2}],income:[{date:localDay(mid),ab:15,source:0}],logs:[{date:localDay(mid),ab:100,price:5}]}
 archiveRates(mid+HOUR)
 s.rentRates=[{...one,at:mid+HOUR,rate:2/HOUR}]
 const d=performanceData(7,mid+2*HOUR)
 assert.equal(d.daily.at(-3).rent,null)
 assert.equal(d.daily.at(-2).partial,true)
 assert.equal(d.daily.at(-2).a,.5)
 assert.equal(d.daily.at(-1).a,.5)
 assert(Math.abs(d.daily.at(-2).rent-5.5)<1e-10)
 assert(Math.abs(d.daily.at(-1).rent-7.5)<1e-10)
 assert.equal(d.earned,15)
 for(let mask=1;mask<256;mask++){
 s.chartLines=seriesDefs.map((_,i)=>i).filter(i=>mask&(1<<i))
 const chart=chartSeries(d.daily)
 assert.equal(chart.lines.length,s.chartLines.length)
 assert.equal(chart.relative,new Set(chart.lines.map(r=>r.type)).size>1)
 assert.equal(chart.all[4].values[0],null)
 const html=dayChart(d)
 assert.equal((html.match(/class="plotLine"/g)||[]).length,chart.lines.length)
 assert.equal((html.match(/class="metricSwitch"/g)||[]).length,8)
 assert(html.includes('Mayor +15 AB'))
 assert(!/NaN|undefined|Infinity/.test(html))
 }
 toggleLine('reset')
 assert.deepEqual(visibleLines(),[0,1,2,3])
 toggleLine('all')
 assert.equal(visibleLines().length,8)
 assert.deepEqual(readPlayer({...make('Test'),chartLines:s.chartLines}).chartLines,visibleLines())
 for(const days of [7,30,90]){
 const sampleGraph=dayChart(performanceData(days,mid+2*HOUR))
 assert(sampleGraph.includes('aria-valuemax="'+days+'"'))
 assert(!/NaN|Infinity|undefined/.test(sampleGraph))
 }
 for(let k=0;k<8;k++)toggleLine(k)
 assert.deepEqual(visibleLines(),[7])
 toggleLine('reset')
 s.boosts=[{start:mid+HOUR,end:mid+3*HOUR,super:true}]
 const event=performanceData(30,mid+2*HOUR).daily.at(-1)
 assert.equal(event.special,1)
 assert(Math.abs(event.rent-101)<1e-10)
 const restored={};importBoost(restored,s);assert.equal(restored.rateArchive.length,1)
 s=before
 console.log('Daily breakdowns passed midnight, rate changes, missing history, rewards and 50x tests')
 }
 {
 const old=s
 const at=+new Date('2026-12-15T18:30:00')
 s={...old,logs:[],assets:[],converted:[],checks:[{date:localDay(at),at,balance:100,used:0},{date:localDay(at+12*HOUR),at:at+12*HOUR,balance:115,used:0}]}
 assert.equal(pace().rate,30)
 const late={date:localDay(at+13*HOUR),at:at+13*HOUR,cost:400}
 s.assets=[late,{date:localDay(at),at:at+HOUR,cost:100}]
 s.logs=[{date:localDay(at),at:at+2*HOUR,price:4.99,ab:110,note:''}]
 s.converted=[{date:late.date,at:late.at,amount:1,ab:25}]
 assert.equal(pace().rate,10)
 assert.equal(walletSpend(late.date,at+12*HOUR),0)
 assert.equal(walletSpend(late.date),400)
 s.assets=[]
 const roundTrip=readPlayer(s)
 assert.equal(roundTrip.logs[0].at,at+2*HOUR)
 assert.equal(roundTrip.converted[0].at,late.at)
 s.logs=[];s.converted=[]
 assert.equal(readPlayer(s).checks[0].at,at)
 delete s.checks[0].at
 assert.equal(pace().rate,15)
 s=old
 }
 const sample=performanceData(7,now)
 assert.equal(sample.actual,1)
 assert(Math.abs(sample.projected-baseline/365)<1e-12)
 assert(trendPlot(sample).includes('polyline'))
 const copy={};importInsights(copy,s);assert.deepEqual(copy.readings,s.readings)
 s.boosts=logs;s.alerts={lead:10,time:'00:00'};s.cash=5
 const reminder=t=>currentAlerts(t).map(x=>x.id)
 assert(!reminder(now).some(x=>x.startsWith('soon')))
 assert(reminder(now).some(x=>x.startsWith('cash')))
 assert(reminder(now).some(x=>x.startsWith('daily')))
 assert(reminder(now+41*60000).some(x=>x.startsWith('soon')))
 assert(reminder(now+50*60000).some(x=>x.startsWith('ended')))
 s.checks=[{date:today(),balance:1,used:0}]
 assert(!reminder(now).some(x=>x.startsWith('daily')))
 s.alerts={goal:false,daily:false,payout:false,boost:false}
 assert.deepEqual(reminder(now+50*60000),[])
 Object.assign(s,{readings:[],boosts:[],checks:[],cash:2})
 {
 const snapshot=JSON.stringify(s),oldPage=page
 Object.assign(s,{ab:2000,assets:[],logs:[{ab:2000,date:today(),note:'QA',price:75}]})
 const batch={c:1,r:1,e:1,l:1,b:0,cost:400,source:0,apply:true,debit:true,date:today(),at:Date.now()}
 const prior=annual(),initialN=owned(),preview=parcelImpact(batch)
 changeAsset(-1,batch)
 assert.equal(owned(),initialN+4);assert.equal(s.ab,1600)
 assert(Math.abs(annual()-prior-preview.year)<1e-8)
 assert.equal(attribution().packs[0].parcels,4)
 assert.equal(parcelStats(7).count,4)
 assert.equal(performanceData(7).daily.at(-1).parcels,4)
 changeAsset(0,{...batch,l:2,cost:500}); assert.equal(s.ab,1500);assert.equal(owned(),initialN+5)
 changeAsset(0,null);assert.equal(s.ab,2000);assert.equal(owned(),initialN);assert.equal(annual(),prior)
 changeAsset(-1,{...batch,apply:false,debit:false});assert.equal(s.ab,2000);assert.equal(owned(),initialN);assert.equal(parcelStats(30).count,4)
 changeAsset(0,null)
 s.c+=435-owned();s.h=20
 assert(parcelImpact({...batch,r:0,e:0,l:0}).year<0)
 changeAsset(-1,{...batch,b:1,cost:600})
 assert.equal(parcelStats(90).cost,400)
 db.users[0]=s=JSON.parse(snapshot);page=oldPage
 }
 const beforeTier=JSON.stringify(s)
 Object.assign(s,{goal:5,h:10,ab:50,b:60,focus:{mark:30,reserve:10,received:0}})
 let plan=objective()
 assert.equal(plan.b,41)
 assert.equal(plan.task,'Save 150 more AB')
 assert.equal(plan.next[0].title,'Buy 1 badge')
 assert.equal(plan.next[1].title,'Fill the 10× tier · 435 parcels')
 assert(plan.next[1].text.includes('35 more parcels for 3,500 AB'))
 assert(plan.next[1].text.includes('436'))
 assert(planner().includes('Preview filling this tier'))
 s.b=61
 assert.equal(objective().task,'Save 50 more AB')
 s.ab=3500
 assert.deepEqual(objective().purchase,{b:0,count:35})
 s.c+=34
 assert.deepEqual(objective().purchase,{b:0,count:1})
 s.c++
 assert(!objective().next.some(x=>x.title.startsWith('Fill the 10×')))
 s.cash=10
 assert.equal(objective().act,'pay')
 s=db.users[0]=JSON.parse(beforeTier)
 s.goal=0;s.focus={mark:61,reserve:5,received:0}
 assert.equal(objective().task,'Save 150 more AB')
 assert.equal(objective().next[0].title,'Buy 1 badge')
 s.ab=200;assert.equal(objective().purchase.b,1)
 s.b=61;assert(objective().done)
 s.goal=2;s.focus.mark=436;s.c+=35
 assert.equal(objective().act,'page:4')
 s.goal=4;s.focus.reserve=10;s.cash=11
 assert.equal(objective().amount,10)
 s.cash=1;s.payouts=[{amount:10,paid:false}]
 assert(!objective().done);assert.equal(objective().act,'page:5')
 s.payouts[0].paid=true;assert(objective().done)
 s.payouts=[];s.ab=50;s.cash=2
 for(const n of [0,1,150,151,435,436,1500,1501,2000]){
 Object.assign(s,{c:n,r:0,e:0,l:0})
 for(const goal of [-1,0,1,2,3,4,5]){
 s.focus=goal<0?null:{mark:100,reserve:5,received:0};s.goal=Math.max(goal,0)
 for(const screen of [overview,planner,lab,ledger,tiers,withdrawalPage,incomePage,activityFeed,plotLab,membershipPage,insights,dailyHub]){
 const html=screen()
 assert(!/NaN|Infinity|undefined/.test(html),[screen.name,n,goal,html.match(/.{0,35}(NaN|Infinity|undefined).{0,35}/)?.[0]].join(' '))
 }
 }
 }
 console.log('Passed stacked boosts, tier changes, passport levels and 756 screen renders')
}
