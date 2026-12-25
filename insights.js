// Readings are independent of the rolling live estimate. Keep one per timestamp.
paths.bell='M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4'
paths.stats='M3 3v18h18M8 16v-4m5 4V6m5 10V9'
paths.calendar='M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2zM3 9h18M8 2v4m8-4v4M8 15l3 3 5-6'
const localDay=t=>localInput(t).slice(0,10)
const forDay=(list,date=today())=>(list||[]).filter(r=>r.date===date)
const checkedToday=()=>forDay(s.checks).length>0
function logReading(r){
 const rows=(s.readings||[]).filter(x=>x.at!==r.at)
 rows.push({at:r.at,total:r.total,cash:r.cash,year:annual()})
 s.readings=rows.sort((a,b)=>a.at-b.at).slice(-4000)
}
function importInsights(m,u){
 m.readings=(u.readings||[]).map(({at,total,cash,year})=>{
 if(![at,total,cash,year].every(v=>Number.isFinite(v)&&v>=0)||cash>total||at>Date.now()||total>1e7||year>1e10)throw Error()
 return {at,total,cash,year}
 }).sort((a,b)=>a.at-b.at).slice(-4000)
 if(u.alerts)m.alerts=alertPrefs(u.alerts)
}
function dailyLinks(){
 return '<div class="dailyLinks">'+button('page:9',icon('calendar')+'<span>Daily check-in<small>'+(checkedToday()?'Wallet saved today':'Log today’s balances')+'</small></span>','jump')+button('page:8',icon('stats')+'<span>Performance<small>Rent, boosts & cash</small></span>','jump')+button('report:0',icon('calendar')+'<span>Reports<small>Monthly progress & health</small></span>','jump')+button('report:4',icon('stats')+'<span>Leaderboard<small>Compare players</small></span>','jump')+button('report:5',icon('Withdrawals')+'<span>Investments<small>Stocks vs. parcels</small></span>','jump investmentJump')+'</div>'+eventShortcut()
}
function dailyHub(){
 const date=today(),todayRead=(s.readings||[]).some(r=>localDay(r.at)===date),done=checkedToday()
 const now=Date.now(),times=overlapTotals(boostStats(now).intervals,midnight(date),now),hours=times.total/HOUR
 const count=xs=>forDay(xs).length,checkedAt=forDay(s.checks)[0]?.at
 const item=(act,key,name,detail)=>button(act,charm(key)+'<span>'+name+'<small>'+detail+'</small></span>›','dailyItem')
 const step=(title,ok)=>'<span class="'+(ok?'met':'')+'">'+(ok?icon('check'):'○ ')+title+'</span>'
 return '<div class="grid equal">'+card('Today’s check-in','<div class="dayBox"><small>'+shortDate(date)+(checkedAt?' · Saved '+new Date(checkedAt).toLocaleTimeString():'')+'</small><h3>'+fmt(s.ab)+' AB · '+fmt(s.d)+' diamonds</h3>'+step('Wallet',done)+step('Rent reading',todayRead)+'</div><p>Log rewards and purchases first. Finish with the balances shown in your game.</p>'+button('dailyBalances',done?'Update balances':'Enter balances','primary wide')+'<div class="head">'+button('past','Past wallet balance')+button('page:8','Performance ›')+'</div>',charm('quick'))+
 card('Today’s activity',seasonLink()+item('income','income','Bucks earned',fmt(sum(forDay(s.income),x=>x.ab))+' AB logged')+item('parcels','land','Buy parcels',fmt(sum(forDay(s.assets),landCount))+' purchased today')+item('badges','badge','Buy badges',fmt(sum(forDay(s.assets),x=>x.b))+' purchased today')+item('packlogBlank','pack','Cash purchases',money(sum(forDay(s.logs),x=>x.price))+' logged')+item('pay','cash','Withdrawals',count(s.payouts)+' requests')+item('convert','exchange','Convert rent',money(sum(forDay(s.converted),x=>x.amount))+' converted'),button('page:7','History'))+
 boostPanel()+card('Daily progress',row('Boosted today',prettyH(hours))+row('Of which 50×',prettyH(times.special/HOUR))+row('Forecast per day',prettyH(boostStats().h))+bar(hours,boostStats().h)+row('Current available rent',liveMoney('cash'))+row('Next payout target',money(cashPlan().target))+'<p>'+objective().task+'</p>'+button('page:1','My plan','soft wide')+button('alerts','Manage reminders','wide'))+'</div>'
}
let selectedDay=''
function archiveRates(until){
 const rows=[...(s.rateArchive||[]),...(s.rentRates||[])].filter(r=>r.at<until)
 s.rateArchive=rows
}
function dailyIndex(records,amount){
 const days=new Map()
 for(const r of records)days.set(r.date,(days.get(r.date)||0)+amount(r))
 return days
}
const seriesDefs=[
 ['rent','Est. rent','usd','#8564fa'],
 ['a','Boost time','hours','#ed981a'],
 ['b','Earned AB','AB','#0ca989'],
 ['parcels','Parcels','count','#308af2'],
 ['extra','Boost rent','usd','#e75591'],
 ['special','50× time','hours','#14b1ce'],
 ['coverage','Coverage','pct','#ab7ee9'],
 ['net','Net cash','cash','#dc7251']
]
const defaultLines=[0,1,2,3]
function visibleLines(){
 const ids=seriesDefs.map((_,i)=>i).filter(i=>s.chartLines?.includes(i))
 return ids.length?ids:defaultLines
}
function toggleLine(id){
 const ids=visibleLines()
 if(id==='all')s.chartLines=seriesDefs.map((_,i)=>i)
 else if(id==='reset')delete s.chartLines
 else if(seriesDefs[id])s.chartLines=ids.includes(id)?(ids.length>1?ids.filter(k=>k!==id):ids):[...ids,id]
}
function lineValue(v,type){
 if(v==null)return '—'
 if(type==='pct')return percentText(v/100)
 if(type==='cash')return money(v)
 if(type==='usd')return rentAmount(v)
 if(type==='hours')return prettyH(v)
 return fmt(+v.toFixed(2))+(type==='AB'?' AB':'')
}
function chartSeries(list){
 const ids=visibleLines()
 const all=seriesDefs.map(([key,label,type,color],id)=>{
 const values=list.map(r=>key==='extra'&&(r.rent==null||dash.measured)?null:r[key]??null)
 const valid=values.filter(v=>v!=null)
 const total=valid.length?sum(valid,n=>n):null,peak=valid.length?Math.max(...valid):null
 return {id,key,label:key==='rent'&&dash.measured?'Measured':label,type,color,values,total:key==='coverage'&&valid.length?100*totalOf(list,'a')/(totalOf(list,'elapsed')||1):total,peak,avg:total==null?null:total/valid.length,best:values.indexOf(peak),on:ids.includes(id)}
 })
 const lines=all.filter(r=>r.on),relative=new Set(lines.map(r=>r.type)).size>1
 const max=lines.reduce((m,r)=>r.values.reduce((n,v)=>Math.max(n,Math.abs(v||0)),m),0)
 for(const r of lines)r.scale=(relative?Math.max(...r.values.map(v=>Math.abs(v||0))):max)||1
 return {all,lines,relative,max}
}
function linePlot(list,model,index){
 const {lines,relative,max}=model,n=list.length
 const signed=lines.some(r=>r.values.some(v=>v<0)),mid=signed?50:100
 const x=i=>n===1?50:100*i/(n-1),y=(r,v)=>mid-mid*v/r.scale
 const ticks=[0,1,2,3,4].map(k=>{
 const v=signed?1-k/2:(4-k)/4
 const label=relative?100*v+'%':!max&&v?'':lineValue(max*v,lines[0].type)
 return `<span style="top:${25*k}%"><small>${label}</small></span>`
 }).join('')
 const paths=lines.map(r=>{
 let pen=false,points='',dots=''
 r.values.forEach((v,i)=>{
 if(v==null){pen=false;return}
 const a=x(i),b=y(r,v)
 points+=(pen?'L':'M')+a.toFixed(3)+' '+b.toFixed(3)+' '
 if(n===7||i===index||!pen||r.values[i+1]==null)dots+=`<i class="plotDot" style="left:${a}%;top:${b}%"></i>`
 pen=true
 })
 return `<div class="plotLine" style="--tone:${r.color}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${points}" vector-effect="non-scaling-stroke" stroke="${r.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none" ${r.id>3?'stroke-dasharray="5 5"':''}/></svg>${dots}</div>`
 }).join('')
 const tickCount=Math.min(n,n===7?7:5)
 const labels=Array.from({length:tickCount},(_,i)=>{
 const j=Math.round(i*(n-1)/Math.max(1,tickCount-1))
 return `<small style="left:${x(j)}%">${new Date(list[j].time).toLocaleDateString('en-US',n===7&&!dash.group?{weekday:'short'}:{month:'short',day:'numeric'})}</small>`
 }).join('')
 const txt=lines.map(r=>r.label+' '+lineValue(r.values[index],r.type)).join(', ')
 const empty=max?'':(lines.every(r=>r.total==null)?dash.measured?'Add two readings on the same day':'No saved rates for these dates':'No activity for the selected lines')
 const hint=relative?'100% is each line’s largest absolute value.':'Period values · '+({pct:'Coverage',cash:'Net USD',usd:'US dollars',hours:'Hours',AB:'Atlas Bucks',count:'Parcels'})[lines[0].type]
 return `<div class="plotHint">${hint}</div><div class="plotFrame"><div class="plotArea">
 <div class="performanceGridlines">${ticks}</div>${paths}<div class="plotGuide" style="left:${x(index)}%"></div>
 <div class="plotDates">${labels}</div>${empty?'<div class="plotEmpty">'+empty+'</div>':''}
 <button type="button" class="plotTouch" data-act="inspectDay" role="slider" aria-label="Inspect day" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${index+1}" aria-valuetext="${shortDate(list[index].date)}, ${txt}"></button>
 <div class="plotTip" hidden></div></div></div>`
}
let activePlot
function inspectPlot(e,commit=false){
 const el=e.target.closest?.('.plotTouch')
 if(!el||!activePlot)return
 const {list,lines,index}=activePlot
 const rect=el.getBoundingClientRect(),n=list.length
 const keys={ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1,Home:0,End:n-1}
 if(e.key&&!(e.key in keys))return
 if(e.key)e.preventDefault()
 const j=Math.max(0,Math.min(n-1,e.key?keys[e.key]:Math.round((e.clientX-rect.left)/rect.width*(n-1))))
 const tip=el.nextElementSibling
 if(commit||e.key){
 tip.hidden=true
 act('dayPick',list[j].date)
 return
 }
 if(e.pointerType==='touch'&&!e.buttons)return
 const pos=n===1?.5:j/(n-1)
 tip.hidden=false
 tip.style.left=Math.min(rect.width-tip.offsetWidth,Math.max(0,pos*rect.width+(pos>.5?-tip.offsetWidth-12:12)))+'px'
 tip.innerHTML='<b>'+shortDate(list[j].date)+'</b>'+lines.map(r=>'<span style="--tone:'+r.color+'">'+r.label+'<strong>'+lineValue(r.values[j],r.type)+'</strong></span>').join('')
 el.parentElement.querySelector('.plotGuide').style.left=pos*100+'%'
}
document.addEventListener('pointermove',e=>{if(e.target.matches?.('.plotTouch'))inspectPlot(e)})
document.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&e.target.matches('.plotTouch'))inspectPlot(e,true)})
document.addEventListener('keydown',e=>inspectPlot(e))
document.addEventListener('pointerout',e=>{if(e.target.matches('.plotTouch')){e.target.nextElementSibling.hidden=true;e.target.parentElement.querySelector('.plotGuide').style.left=(activePlot.list.length===1?50:100*activePlot.index/(activePlot.list.length-1))+'%'}})
document.addEventListener('click',e=>{if(e.target.matches('.plotTouch')&&e.pointerType!=='touch'&&e.detail)inspectPlot(e,true)})
function dayChart(d){
 const list=grouped(d),model=chartSeries(list)
 const idx=list.findIndex(x=>x.date===selectedDay),i=idx<0?list.length-1:idx,x=list[i]
 activePlot={list,lines:model.lines,index:i}
 const tiles=model.all.map(r=>{
 const best=r.peak>0?new Date(list[r.best].time).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'—'
 const title='Best '+['day','week','month'][dash.group]+' · '+best+' · '+lineValue(r.peak,r.type)
 return `<button class="metricSwitch" data-act="insightMetric:${r.id}" aria-pressed="${r.on}" aria-disabled="${r.on&&model.lines.length===1}" style="--tone:${r.color}" title="${title}"><span>${r.label}</span><strong>${lineValue(r.total,r.type)}</strong><small>${r.key==='coverage'?'of elapsed time':lineValue(r.avg,r.type)+' avg/'+['day','wk','mo'][dash.group]}</small></button>`
 }).join('')
 const unit=(v,m)=>lineValue(v,seriesDefs[m][2])
 const step=(j,arrow,name)=>'<button aria-label="'+name+'" '+(list[j]?'data-act="dayPick:'+list[j].date+'"':'disabled')+'>'+arrow+'</button>'
 const detail='<div class="dateNav">'+step(i-1,'‹','Previous day')+'<b>'+tinyDate(x.date)+(x.last!==x.date?' – '+tinyDate(x.last):'')+(x.last===today()?' · So far':'')+'</b>'+step(i+1,'›','Next day')+'</div>'
 const stats=[[dash.measured?'Measured gain':'Est. rent',unit(x.rent,0)],['Net cash',lineValue(x.net,'cash')],['Boosted',unit(x.a,1)],['At 50×',unit(x.special,1)],['Rewards',unit(x.b,2)],['Parcels',fmt(x.parcels)]]
 const rewards=x.rows.flatMap(r=>forDay(s.income,r.date))
 const split=sources.map((name,k)=>[name,sum(rewards.filter(r=>r.source===k),r=>r.ab)]).filter(([,v])=>v).map(([name,v])=>name+' +'+fmt(v)+' AB').join(' · ')
 const readings=d.points.filter(r=>!dash.group&&localDay(r.time)===x.date)
 const diff=readings.at(-1)?.a-readings[0]?.a
 const observed=readings.length>1&&diff>=0?'<p>Measured gain · '+rentAmount(diff)+' from '+[readings[0],readings.at(-1)].map(r=>new Date(r.time).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})).join(' to ')+'</p>':''
 const note=dash.measured?'Measured gains exclude time outside each day’s readings. Boost rent requires estimate mode.':x.rent==null?'No rate history.':x.partial?'Partial estimate from saved rates.':''
 const peaks=model.lines.filter(r=>r.peak>0).map(r=>button('dayPick:'+list[r.best].date,'<i style="background:'+r.color+'"></i>'+r.label+' · '+lineValue(r.peak,r.type)+' · '+shortDate(list[r.best].date),'peakDay')).join('')
 return card(['Daily performance','Weekly performance','Monthly performance'][dash.group],
 segments('dashGroup',['Day','Week','Month'],dash.group)+'<div class="seriesControls">'+tiles+'</div>'+linePlot(list,model,i)+
 '<small>Toggle a line above. Hover, tap or use the arrow keys to inspect a day.</small>'+
 '<section class="dayDetail">'+detail+'<div>'+stats.map(([name,value])=>'<span>'+name+'<strong>'+value+'</strong></span>').join('')+'</div>'+observed+(split?'<p>'+split+'</p>':'')+(note?'<p>'+note+'</p>':'')+'</section>'+
 (peaks?'<details class="fold"><summary>Best '+['days','weeks','months'][dash.group]+'</summary>'+peaks+'</details>':'')+'<small>Rent history · '+list.filter(r=>r.rent!=null).length+' of '+list.length+' periods. Rent uses saved rates, passport bonuses and logged boosts. Gaps in rent history are excluded from averages. Boost rent is the extra rent from boosts. Other totals count logged activity only. Today is partial.</small>',
 '<div class="seriesTools">'+button('showLines:all','Show all')+button('showLines:reset','Reset')+button('dashZoom',dash.zoom?'Close':'Expand')+'</div>','full dayChart'+(dash.zoom?' expandedChart':''))
}

function performanceData(days,now=Date.now()){
 const end=dayNo(localDay(now)),start=end-days+1,from=+new Date(new Date(start*DAY).toISOString().slice(0,10)+'T00:00')
 const inRange=r=>dayNo(r.date)>=start&&dayNo(r.date)<=end
 const readings=(s.readings||[]).filter(r=>r.at>=from&&r.at<=now)
 const first=readings[0],last=readings.at(-1),enough=readings.length>=2
 let projected=0,corrected=false
 const points=readings.map((r,i)=>{
 if(i){const prev=readings[i-1];projected+=prev.year*(r.at-prev.at)/YEAR;if(r.total<prev.total)corrected=true}
 return {time:r.at,a:r.total-first.total,b:projected}
 })
 const {intervals,windows}=boostStats(now)
 const history=[...(s.rateArchive||[]),...(s.rentRates||[])]
 const events=intervalUnion([...windows,...boostQueue(s.boosts).filter(x=>x.super)])
 const income=dailyIndex(s.income,x=>x.ab),land=dailyIndex(s.assets,landCount)
 const checks=new Set((s.checks||[]).map(x=>x.date))
 let cursor=0
 const daily=Array.from({length:days},(_,i)=>{
 const date=dateKey(start+i),time=midnight(date),stop=Math.min(now,midnight(dateKey(start+i+1)))
 const h=overlapTotals(intervals,time,stop),elapsed=(stop-time)/HOUR
 const x={date,time,stop,elapsed,check:checks.has(date),a:h.total/HOUR,special:h.special/HOUR,b:income.get(date)||0,parcels:land.get(date)||0,
 coverage:elapsed?h.total/HOUR/elapsed:0,eventHours:overlapTotals(events,time,stop).total/HOUR,
 raw:0,base:0,extra:0,known:0,knownBoost:0,potential:0,eventLoss:0,eventBonus:0,normalBonus:0}
 while(cursor+1<history.length&&history[cursor+1].at<=time)cursor++
 let covered=0
 for(let k=cursor;k<history.length&&history[k].at<stop;k++){
 const r=history[k],a=Math.max(time,r.at),b=Math.min(stop,history[k+1]?.at??stop)
 if(a>=b)continue
 const length=b-a,{regular,special,total}=overlapTotals(intervals,a,b)
 const ev=overlapTotals(events,a,b).total
 const rate=r.rate/(1+(r.passport??bonus(s.b))/100)
 if(r.passport==null)x.assumed=true
 covered+=length;x.knownBoost+=total/HOUR
 x.base+=length*r.rate;x.extra+=r.rate*((r.mult-1)*regular+49*special)
 x.raw+=rate*length;x.normalBonus+=rate*regular*(r.mult-1);x.eventBonus+=rate*special*49
 x.potential+=r.rate*((length-ev)*r.mult+ev*50)
 x.eventLoss+=Math.max(0,ev-special)*49*r.rate
 }
 x.known=covered/HOUR;x.rent=covered?x.base+x.extra:null;x.partial=covered>0&&covered<stop-time
 x.passport=Math.max(0,(x.rent||0)-x.raw-x.normalBonus-x.eventBonus)
 x.loss=x.rent==null?null:Math.max(0,x.potential-x.rent)
 return x
 })
 const paid=sum(s.payouts.filter(r=>inRange(r)&&r.paid),r=>r.amount),spent=sum(s.logs.filter(inRange),r=>r.price)
 return {daily,points,first,last,enough,corrected,projected,actual:enough?last.total-first.total:0,paid,spent,hours:sum(daily,x=>x.a),earned:sum(daily,x=>x.b),reinvested:sum(s.converted.filter(inRange),r=>r.amount)}
}
const rentAmount=v=>Math.abs(v)<.01&&v?'$'+v.toFixed(6):money(v)
function trendPlot(d){
 const data=d.points
 if(!d.enough||d.corrected)return '<div class="emptyChart">'+charm('income')+'<h3>'+(d.corrected?'Check your lifetime readings':d.first?'First reading saved':'Start your rent history')+'</h3><p>'+(d.corrected?'Lifetime rent decreased. Review the readings below for a typo.':d.first?'Enter your next game reading to see actual earnings against the forecast.':'Two lifetime rent readings in this period will unlock your comparison.')+'</p>'+button('measured','Enter game balances','soft')+'</div>'
 const high=Math.max(.000000001,...data.flatMap(x=>[x.a,x.b])),span=data.at(-1).time-data[0].time
 const x=i=>16+568*(data[i].time-data[0].time)/(span||1),y=v=>168-151*v/high
 const line=k=>data.map((r,i)=>x(i)+','+y(r[k])).join(' ')
 const units=rentAmount
 const chart='<polygon points="16,168 '+line('a')+' 584,168" fill="url(#rentShade)"/><polyline points="'+line('b')+'" stroke="var(--muted)" stroke-dasharray="7 6"/><polyline points="'+line('a')+'" stroke="var(--purple)"/>'
 return '<div class="trendBox"><small>'+units(high)+'</small><svg viewBox="0 0 600 182" role="img" aria-label="'+'Rent versus forecast'+'"><defs><linearGradient id="rentShade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>'+[17,67,118,168].map(y=>'<path stroke="var(--line)" d="M16 '+y+'h568"/>').join('')+chart+data.map((r,i)=>{
 return '<circle cx="'+x(i)+'" cy="'+y(r.a)+'" r="4" fill="currentColor"><title>'+clockLabel(r.time)+' · '+units(r.a)+' vs '+units(r.b)+'</title></circle>'
 }).join('')+'</svg><div class="head"><small>'+shortDate(localDay(data[0].time))+'</small><small>'+shortDate(localDay(data.at(-1).time))+'</small></div></div>'
}
function readingComparison(d){
 const valid=d.enough&&!d.corrected
 const history=(s.readings||[]).slice().reverse().filter(x=>d.first&&x.at>=d.first.at&&x.at<=d.end).map(x=>row(clockLabel(x.at),precision(x.total)+button('removeReading:'+x.at,'Remove'))).join('')
 return card('Lifetime rent gained',trendPlot(d)+(valid?'<small>Solid line · Rent gained between game readings<br>Dashed line · Forecast at each interval’s start</small>':''),button('measured','+ Reading'))+
 card('Forecast accuracy','<div class="accuracyTarget"></div>'+accuracyPanel(d)+row('Actual rent',valid?rentAmount(d.actual):'—')+row('Projected rent',valid?rentAmount(d.projected):'—')+row('Difference',valid?'<b class="'+(d.actual>=d.projected?'gain':'loss')+'">'+rentAmount(d.actual-d.projected)+'</b>':'—')+row('Measured per day',valid?rentAmount(d.actual*DAY/(d.last.at-d.first.at)):'—')+row('Annual forecast change',valid?delta(d.last.year-d.first.year):'—')+'<p>'+(valid?clockLabel(d.first.at)+' to '+clockLabel(d.last.at):'Use game readings within this date range.')+'</p><small>Withdrawals and conversions don’t reduce lifetime earnings. Short intervals can exaggerate daily rates.</small><details class="fold"><summary>Game readings ('+d.points.length+')</summary>'+history+'</details>')
}

function alertPrefs(p=s.alerts||{}){
 return {boost:p.boost!==false,payout:p.payout!==false,goal:p.goal!==false,daily:p.daily!==false,lead:[0,5,10,15,30].includes(p.lead)?p.lead:10,time:/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)?p.time:'20:00'}
}
function currentAlerts(now=Date.now()){
 const p=alertPrefs(),x=boostStats(now),w=cashPlan(),g=objective(),out=[]
 const add=(id,title,body,act)=>out.push({id,title,body,act})
 if(p.boost){
 for(const e of x.windows){
 if(e.start>now&&e.start-now<=HOUR)add('planning'+e.start,'50× starts within an hour','Check your ad queue and event times.','page:events')
 if(e.estimated&&e.start<=now&&now<e.end)add('confirm'+e.start,'50× end time estimated','Tracking logged boosts at 50×. Confirm the remaining time in Atlas Earth.','page:events')
 if(e===x.live&&!x.active)add('window'+e.start,'50× available · no boost active','Watch an ad in the game, then log it here.','page:9')
 }
 const end=x.active?.end||x.intervals.filter(v=>v.end<=now).at(-1)?.end
 if(x.active&&end-now<=p.lead*60000)add('soon'+end,'Boost ending soon','Your full stack ends at '+endLabel(end)+'.','page:9')
 if(!x.active&&end&&now-end<2*HOUR)add('ended'+end,'Boost expired','Your last stack ended at '+endLabel(end)+'.','page:9')
 }
 if(p.payout&&w.available>=w.target)add('cash'+w.target+'-'+s.payouts.length,'Payout target reached','Confirm '+money(w.available)+' in the game before withdrawing.','page:5')
 if(p.goal&&s.focus&&(g.done||s.goal===5&&g.current>=g.target))add('goal'+s.goal+'-'+s.focus.mark+'-'+s.focus.since,'Goal reached',g.title,'page:1')
 if(p.goal&&seasonTier(monthKey())!=null&&seasonHours()<96)add('season'+monthKey(),'Monthly challenges','Review your pass and claim rewards before reset.','page:challenges')
 if(p.daily&&!checkedToday()&&localInput(now).slice(11)>=p.time)add('daily'+localDay(now),'Daily check-in','Save your wallet and game balances.','page:9')
 return out
}
const alertKey=()=>'pp-alerts-'+db.active
function noticeState(){
 try{return JSON.parse(localStorage.getItem(alertKey()))||{}}catch{return {}}
}
function storeNotice(v){try{localStorage.setItem(alertKey(),JSON.stringify(v))}catch{}}
function canNotify(){return window.isSecureContext&&'Notification' in window&&typeof Notification.requestPermission==='function'}
function desktopMessage(title,body,id){
 const n=new Notification('ParcelPilot · '+title,{body,tag:alertKey()+id})
 n.onclick=()=>{window.focus();if(!modal.open)alertCenter();n.close()}
}
async function toggleDesktop(){
 const state=noticeState()
 if(state.desktop&&canNotify()&&Notification.permission==='granted'){state.desktop=false;storeNotice(state);alertCenter(true);return}
 const key=alertKey()
 try{
 const permission=await Notification.requestPermission()
 if(key!==alertKey()||!modal.open)return
 if(permission!=='granted')throw Error()
 desktopMessage('Reminders enabled','Keep ParcelPilot open for alerts.','test')
 state.desktop=true;storeNotice(state);alertCenter(true)
 }catch{if($('desktopInfo'))$('desktopInfo').textContent='Browser alerts unavailable. Check site permissions or use the in-app bell.'}
}
let alertTimer
function refreshAlerts(deliver=false){
 const list=currentAlerts(),state=noticeState(),fresh=list.filter(r=>!(state.seen||[]).includes(r.id))
 const banner=$('notice')
 if(!fresh.some(r=>r.id===banner.dataset.alertId))banner.hidden=true
 const bell=$('notify')
 bell.dataset.count=fresh.length||''
 bell.setAttribute('aria-label','Notifications'+(fresh.length?', '+fresh.length+' unread':''))
 if(!deliver||modal.open)return
 const pending=fresh.filter(r=>!(state.sent||[]).includes(r.id))
 if(!pending.length)return
 banner.dataset.alertId=pending[0].id
 banner.textContent=pending[0].title+' · View alerts ›';banner.hidden=false
 clearTimeout(alertTimer);alertTimer=setTimeout(()=>banner.hidden=true,7000)
 if(state.desktop&&canNotify()&&Notification.permission==='granted'){
 for(const r of pending)try{desktopMessage(r.title,r.body,r.id)}catch{state.desktop=false}
 }
 state.sent=[...(state.sent||[]),...pending.map(r=>r.id)].slice(-80);storeNotice(state)
}
function alertCenter(replace=false){
 const p=alertPrefs(),list=currentAlerts(),state=noticeState()
 $('notice').hidden=true
 state.seen=[...(state.seen||[]),...list.map(r=>r.id)].slice(-80);storeNotice(state)
 refreshAlerts()
 const check=(key,label)=>'<label class="check"><input type="checkbox" name="'+key+'" '+(p[key]?'checked':'')+'>'+label+'</label>'
 const available=canNotify(),on=state.desktop&&available&&Notification.permission==='granted'
 const body=(list.length?list.map(r=>button('alertGo:'+r.act.split(':')[1],'<span>'+esc(r.title)+'<small>'+esc(r.body)+'</small></span>›','dailyItem')).join(''):'<div class="dayBox">You’re caught up.<small>No reminders due right now.</small></div>')+
 '<h3>Reminders</h3>'+check('boost','Boost expiry and 50× events')+'<select name="lead" aria-label="Boost warning">'+[0,5,10,15,30].map(m=>'<option value="'+m+'" '+(p.lead===m?'selected':'')+'>'+(m?m+' min before and at expiry':'At expiry only')+'</option>').join('')+'</select>'+check('payout','Withdrawal target reached')+check('goal','Goal reached')+check('daily','Daily wallet check-in')+'<input name="time" aria-label="Daily reminder time" type="time" required value="'+p.time+'">'+
 '<p id="desktopInfo">Local time · Active player only. Keep this tab open. Sleeping tabs may delay alerts. '+(available?'Browser alerts can appear on your lock screen.':'Use in-app reminders in this browser.')+'</p>'+(available?button('desktop',on?'Turn off browser alerts':'Enable browser alerts','soft wide'):'')
 const old=replace?new FormData(modal.querySelector('form')):null
 show('Notifications',body,'Save reminders',d=>{s.alerts=alertPrefs({boost:!!d.boost,daily:!!d.daily,payout:!!d.payout,goal:!!d.goal,time:d.time,lead:+d.lead})})
 if(old){prevScreens.pop();for(const el of modal.querySelectorAll('[name]')){if(el.type==='checkbox')el.checked=old.has(el.name);else el.value=old.get(el.name)}if(!prevScreens.length)modal.querySelector('.goBack')?.remove()}
}
