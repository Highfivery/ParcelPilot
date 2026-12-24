'use strict'
// Shared calendar dates stay local. Use UTC only for date-only arithmetic.
const dash={tab:0,range:0,compare:true,group:0,measured:false,month:'',heat:0,goal:95,ring:{},zoom:false,finance:[0,1,2,3,4],batch:10}
const dateKey=n=>new Date(n*DAY).toISOString().slice(0,10)
const midnight=d=>+new Date(d+'T00:00')
const tinyDate=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
const percentText=n=>n==null?'—':fmt(+(n*100).toFixed(1))+'%'
const totalOf=(rows,k)=>sum(rows,r=>r[k]||0)
const meanAmount=(rows,k)=>rows.some(r=>r[k]!=null)?totalOf(rows,k):null
const seriesPalette=['#8265f7','#f1a329','#06ac8b','#3986ef','#eb548a','#13b7cc','#db7947','#a77af4','#58b961','#5891b9','#ddc14b','#8d92a9','#91717a','#437c83']
function firstTracked(){
 const dates=[today()]
 for(const items of [s.logs,s.payouts,s.converted,s.income,s.assets,s.checks])for(const r of items||[])if(r.date)dates.push(r.date)
 for(const items of [s.rentRates,s.rateArchive,s.readings,s.boosts])for(const r of items||[])dates.push(localDay(r.start??r.at))
 return dates.filter(d=>d>='2000-01-01').sort()[0]||today()
}
function bounds(){
 const end=today(),n=dayNo(end)
 const from=dash.range===5?firstTracked():[dateKey(n-6),dateKey(n-29),dateKey(n-89),end,end.slice(0,4)+'-01-01',null,dash.from,dateKey(n-1)][dash.range]
 const to=dash.range===6?dash.to:dash.range===7?from:end
 return {from,to,days:dayNo(to)-dayNo(from)+1}
}
function intervalUnion(list){
 const windows=[]
 for(const r of list.slice().sort((x,y)=>x.start-y.start)){
 const last=windows.at(-1)
 if(last&&r.start<=last.end)last.end=Math.max(last.end,r.end)
 else windows.push({start:r.start,end:r.end})
 }
 return windows
}
function enrich(d,now){
 const byDay=new Map(d.daily.map(x=>[x.date,x]))
 for(const x of d.daily){
 x.paid=x.cost=x.convert=x.abPaid=x.abConverted=x.badges=x.spentAB=0
 x.samples=[];x.sources={};x.packs=[]
 }
 for(const r of s.readings||[])if(r.at<=now)byDay.get(localDay(r.at))?.samples.push(r)
 for(const r of s.income){const x=byDay.get(r.date);if(x)x.sources[r.source]=(x.sources[r.source]||0)+r.ab}
 for(const r of s.payouts){const x=byDay.get(r.date);if(x&&r.paid)x.paid+=r.amount}
 s.logs.forEach((r,i)=>{const x=byDay.get(r.date);if(x){x.cost+=r.price;x.abPaid+=r.ab;x.packs.push(i)}})
 for(const r of s.converted){const x=byDay.get(r.date);if(x){x.convert+=r.amount;x.abConverted+=r.ab}}
 for(const r of s.assets){const x=byDay.get(r.date);if(x){x.badges+=r.b;x.spentAB+=r.cost}}
 for(const x of d.daily){
 const rr=x.samples
 x.measured=rr.length>1&&rr.every((r,i)=>!i||r.total>=rr[i-1].total)?rr.at(-1).total-rr[0].total:null
 x.net=x.paid-x.cost
 }
 return d
}
function analysisData(from,to,asOf=Date.now()){
 const end=Math.min(asOf,midnight(dateKey(dayNo(to)+1))-1)
 const d=enrich(performanceData(dayNo(to)-dayNo(from)+1,end),end)
 return {...d,from,to,end}
}
function grouped(d,group=dash.group){
 const buckets=new Map()
 for(const r of d.daily){
 const k=group===2?r.date.slice(0,7):group===1?dayNo(r.date)-(new Date(r.time).getDay()+6)%7:r.date
 if(!buckets.has(k))buckets.set(k,[])
 buckets.get(k).push(r)
 }
 return [...buckets.values()].map(rows=>{
 const x={...rows[0],rows,last:rows.at(-1).date}
 for(const k of ['rent','measured','a','b','special','parcels','extra','paid','cost','convert','net','elapsed','coverage','loss','badges'])x[k]=meanAmount(rows,k)
 x.coverage=x.elapsed?100*x.a/x.elapsed:0
 x.rent=dash.measured?x.measured:x.rent
 x.partial=rows.some(r=>r.partial)
 return x
 })
}
function dashDates(){
 const b=bounds()
 show('Performance dates','<label>From<input required type="date" name="start" min="2000-01-01" max="'+today()+'" value="'+b.from+'"></label><label>Through<input required type="date" name="end" min="2000-01-01" max="'+today()+'" value="'+b.to+'"></label><p id="rangeWarn" class="loss"></p>','Apply dates',v=>{
 if(v.start>v.end)return warn('rangeWarn','Choose an end date on or after the start.')
 dash.from=v.start;dash.to=v.end;dash.range=6;dash.month='';selectedDay=''
 })
}
function analyticsCSV(){
 const {from,to}=bounds(),d=analysisData(from,to)
 const fields=['date','rent','measured','base','extra','a','special','b','abPaid','abConverted','spentAB','parcels','badges','cost','paid','convert','net','potential','loss','eventLoss','check','known','elapsed']
 const header='Date,Estimated rent USD,Measured gain USD,Base with passport USD,Boost gain USD,Boost hours,50x hours,Earned AB,Purchased AB,Converted AB,Logged asset spend AB,Parcels,Badges,Invested USD,Paid USD,Converted USD,Net cash USD,Maximum rent USD,Missed rent USD,Missed event USD,Checked in,Rate history hours,Elapsed hours,First reading local,Last reading local'
 const rows=d.daily.map(x=>[...fields.map(k=>x.rent==null&&['base','extra','potential','eventLoss'].includes(k)?'':typeof x[k]==='number'?+x[k].toFixed(10):x[k]??''),...([x.samples[0],x.samples.at(-1)].map(r=>r?readingTime(r.at):''))].join(','))
 return [header,...rows].join('\r\n')
}
function downloadPerformance(){
 const {from,to}=bounds(),a=document.createElement('a')
 a.download='ParcelPilot-'+from+'-'+to+'.csv'
 a.href=URL.createObjectURL(new Blob([analyticsCSV()],{type:'text/csv;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function dashControls(b){
 const tabs=['Overview','Calendar','Earnings','Investments']
 const ranges=['7D','30D','90D','Today','YTD','Lifetime','Custom','Yesterday']
 return '<div class="dashControls"><div class="head">'+segments('dashTab',tabs,dash.tab)+'<button data-act="dashCSV" class="soft exportData" aria-label="Export daily data as CSV" title="Export daily data as CSV">'+icon('save')+' CSV</button>'+'</div><div class="dashRange">'+[3,7,0,1,2,4,5,6].map(i=>button('dashRange:'+i,ranges[i],dash.range===i?'soft activeRange':'quiet')).join('')+'</div><div class="head"><small>'+tinyDate(b.from)+(b.from===b.to?'':' – '+shortDate(b.to))+'</small>'+ (dash.range===5?'':button('dashCompare',dash.compare?'✓ Compare':'Compare',dash.compare?'soft':'quiet'))+'</div></div>'
}
function spark(values,tone){
 const valid=values.filter(v=>v!=null),lo=Math.min(0,...valid),hi=Math.max(0,...valid)
 let path='',start=true,points=''
 values.forEach((v,i)=>{
 if(v==null){start=true;return}
 const x=values.length===1?75:3+144*i/(values.length-1),y=32-(v-lo)*28/(hi-lo||1)
 path+=(start?'M':'L')+x.toFixed(1)+' '+y.toFixed(1)
 if(start||i===values.length-1)points+='<circle cx="'+x+'" cy="'+y+'" r="2.5"/>'
 start=false
 })
 return '<svg class="dashSpark" viewBox="0 0 150 36" preserveAspectRatio="none" style="color:'+tone+'" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.3" vector-effect="non-scaling-stroke" d="'+path+'"/><g fill="currentColor">'+points+'</g></svg>'
}
function scorecards(d,previous){
 const earliest=previous?firstTracked():null
 const defs=[[dash.measured?'Measured gain':'Est. rent',dash.measured?'measured':'rent',0],['Earned AB','b',2],['Boost coverage','coverage',6],['Net cash','net',7]]
 return '<div class="scoreRow">'+defs.map(([name,key,id],i)=>{
 const value=data=>key==='coverage'?totalOf(data.daily,'a')/(totalOf(data.daily,'elapsed')||1):meanAmount(data.daily,key)
 const n=value(d),p=previous&&previous.to>=earliest?value(previous):null
 const format=v=>v==null?'—':key==='coverage'?percentText(v):key==='b'?fmt(v)+' AB':money(v)
 const diff=n==null||p==null?null:n-p
 const change=diff==null?'No comparison':(diff>0?'+':'')+(key==='coverage'?fmt(+(diff*100).toFixed(1))+' pp':p>0&&key!=='net'?percentText(diff/p):format(diff))
 return '<button data-act="dashFocus:'+id+'" class="scoreTile" style="--tone:'+seriesPalette[i]+'"><span>'+name+' ↗</span><strong>'+format(n)+'</strong>'+spark(d.daily.map(r=>r[key]),seriesPalette[i])+'<small class="'+(diff>0?'gain':diff<0?'loss':'')+'">'+(key==='coverage'&&p==null?prettyH(totalOf(d.daily,'a'))+' of '+prettyH(totalOf(d.daily,'elapsed')):previous?(p==null?'No prior data':change+' · prev '+format(p)):'View trend')+'</small></button>'
 }).join('')+'</div>'
}
function dashDay(x){
 const events=[]
 if(x.check)events.push('Wallet · '+fmt(walletEntry(x.date).balance)+' AB')
 if(x.a)events.push(prettyH(x.a)+' boosted')
 if(x.extra)events.push(money(x.extra)+' extra from boosts')
 if(x.special)events.push(prettyH(x.special)+' at 50×')
 if(x.parcels)events.push(x.parcels+' parcels')
 if(x.badges)events.push(x.badges+' badges')
 if(x.cost)events.push(money(x.cost)+' spent')
 if(x.paid)events.push(money(x.paid)+' paid out')
 if(x.convert)events.push(money(x.convert)+' reinvested')
 if(x.loss)events.push(money(x.loss)+' possible extra rent')
 if(x.eventHours)events.push(prettyH(x.eventHours)+' event window')
 for(const [k,n] of Object.entries(x.sources))events.push(sources[k]+' +'+n+' AB')
 return '<div class="dayDetail">'+row(shortDate(x.date),x.date===today()?'In progress':'')+row('Est. rent',lineValue(x.rent,'usd'))+row('Measured between readings',lineValue(x.measured,'usd'))+row('Boost coverage',percentText(x.coverage))+row('Earned AB',fmt(x.b))+'<p>'+events.join(' · ')+'</p>'+x.samples.map(r=>row(new Date(r.at).toLocaleTimeString(),precision(r.total))).join('')+'</div>'
}
function calendarPanel(d){
 const field=[dash.measured?'measured':'rent','a','b','cost'][dash.heat],list=d.daily
 const month=(dash.month>=d.from.slice(0,7)&&dash.month<=d.to.slice(0,7)?dash.month:d.to.slice(0,7)),first=month+'-01',date=new Date(first+'T12:00')
 const move=n=>localDay(+new Date(date.getFullYear(),date.getMonth()+n,1)).slice(0,7)
 const back=move(-1),next=move(1),days=dayNo(next+'-01')-dayNo(first)
 const high=Math.max(...list.map(r=>r[field]||0)),index=new Map(list.map(r=>[r.date,r]))
 const viewed=list.filter(r=>r.date.startsWith(month)),x=index.get(selectedDay)?.date.startsWith(month)?index.get(selectedDay):viewed.at(-1)
 const nav=(m,caption,dir)=>'<button aria-label="'+caption+'" '+(m<d.from.slice(0,7)||m>d.to.slice(0,7)?'disabled':'data-act="dashMonth:'+m+'"')+'>'+dir+'</button>'
 const cells=Array.from({length:days},(_,i)=>{
 const r=index.get(dateKey(dayNo(first)+i))
 if(!r)return '<span class="offDate">'+(i+1)+'</span>'
 const v=r[field],value=v==null?'—':dash.heat===1?prettyH(v):dash.heat===2?fmt(v):money(v)
 const flags=[v&&v===high?'🏆':'',r.a>=24-1e-6?'⚡':'',r.eventHours?'✦':'',r.parcels?'⌂':'',r.cost||r.paid?'$':'',r.check?'✓':''].filter(Boolean).join('')
 return '<button data-act="dayPick:'+r.date+'" aria-pressed="'+(r===x)+'" title="'+shortDate(r.date)+' · '+value+'" style="--heat:'+Math.round(5+33*(v||0)/(high||1))+'%"><b>'+(i+1)+'</b><span>'+value+'</span><em>'+flags+'</em></button>'
 }).join('')
 return card('Activity calendar',segments('dashHeat',['Rent','Boosts','AB','Spend'],dash.heat)+'<div class="dateNav">'+nav(back,'Previous month','‹')+'<b>'+date.toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</b>'+nav(next,'Next month','›')+'</div><div class="monthGrid">'+['Su','Mo','Tu','We','Th','Fr','Sa'].map(w=>'<small>'+w+'</small>').join('')+'<span style="display:'+(date.getDay()?'block':'none')+';grid-column:span '+(date.getDay()||1)+'"></span>'+cells+'</div><p>🏆 Highest value · ⚡ 24h boosted · ✦ 50× event · ⌂ Land · $ Cash activity · ✓ Check-in</p><small>Darker dates have higher values. Gray dates are outside the filter. Select a date to inspect it.</small>')+card('Day details',x?dashDay(x):'Choose a date',button('page:9','Check in'))
}
function recordsPanel(d){
 let run=0,longest=0,runEnd="",streak=0,best=0,end='',session=0,at=0
 const months={}
 for(const x of d.daily){
 run=x.a>0?run+1:0
 if(run>longest){longest=run;runEnd=x.date}
 streak=x.check?streak+1:0
 if(streak>best){best=streak;end=x.date}
 if(x.rent!=null){const m=x.date.slice(0,7);months[m]=(months[m]||0)+x.rent}
 }
 let start=0,tail=-1
 for(const v of boostStats().intervals){
 const a=Math.max(v.start,midnight(d.from)),b=Math.min(v.end,d.end)
 if(b<=a)continue
 if(a!==tail)start=a
 tail=b
 if(b-start>session){session=b-start;at=start}
 }
 const winners=[]
 function add(title,value,date,progress=0){
 const fresh=date===today()&&value!=='—'
 winners.push('<button class="winTile '+(fresh?'wonNow':'')+'" '+(date?'data-act="dashDate:'+date+'"':'disabled')+'><span>'+(fresh?'★ ':'')+title+'</span><b>'+value+'</b><small>'+(date?(title.startsWith('Best month')?new Date(date+'T12:00').toLocaleDateString('en-US',{month:'short',year:'numeric'}):shortDate(date)):'No record yet')+'</small><i style="width:'+Math.min(100,100*progress)+'%"></i></button>')
 }
 for(const [key,title,type] of [['rent','Best day · est.','usd'],['b','Most AB earned','AB'],['parcels','Land bought','count'],['coverage','Boost coverage','ratio']]){
 const best=d.daily.reduce((p,x)=>x[key]>(p?.[key]||0)?x:p,null)
 add(title,best?type==='ratio'?percentText(best[key]):lineValue(best[key],type):'—',best?.date,best?d.daily.at(-1)[key]/best[key]:0)
 }
 let rise=0,when=''
 for(let i=1;i<d.daily.length;i++){
 const a=d.daily[i-1],b=d.daily[i]
 if(a.rent==null||b.rent==null||a.partial||b.partial||b.date===today())continue
 if(b.rent-a.rent>rise){rise=b.rent-a.rent;when=b.date}
 }
 add('Biggest daily gain',rise?'+'+rentAmount(rise):'—',when)
 const paid=s.payouts.filter(r=>r.paid&&r.date>=d.from&&r.date<=d.to).sort((a,b)=>b.amount-a.amount)[0]
 const m=Object.keys(months).sort((a,b)=>months[b]-months[a])[0]
 add('Check-in streak',best?best+(best===1?' day':' days'):'—',end,best?streak/best:0)
 add('Boost streak',longest?longest+(longest===1?' day':' days'):'—',runEnd,longest?run/longest:0)
 add('Continuous boost',session?prettyH(session/HOUR):'—',at?localDay(at):'',session?Math.min(1,(boostStats().active?Math.max(0,d.end-boostStats().active.start):0)/session):0)
 add('Largest payout',paid?money(paid.amount):'—',paid?.date,paid?Math.max(0,...s.payouts.filter(r=>r.paid&&r.date===d.to).map(r=>r.amount))/paid.amount:0)
 add('Best month · est.',m?money(months[m]):'—',m?d.daily.find(r=>r.date.startsWith(m)).date:'',m?months[d.to.slice(0,7)]/months[m]||0:0)
 return card('Personal records','<div class="wins">'+winners.join('')+'</div><small>Boost streak counts consecutive days with logged boost time. Biggest gain compares consecutive full days of estimated rent. Bars compare the last day, month or streak to its record. A star marks a record set today. Select Lifetime in Performance for all saved history.</small>','', 'full')
}
function smartPanel(d,prev){
 const suggestions=[]
 function item(title,text,act){suggestions.push('<button class="smartItem" data-act="'+act+'"><span><b>'+title+'</b><small>'+text+'</small></span>›</button>')}
 const loss=totalOf(d.daily,'loss'),rooms=limits[tier(owned())]-owned()
 if(prev&&d.daily.every(x=>x.rent!=null)&&prev.daily.every(x=>x.rent!=null)){
 const gain=totalOf(d.daily,'rent')-totalOf(prev.daily,'rent')
 item('Estimated rent '+(gain>=0?'up ':'down ')+money(Math.abs(gain)),'Compared with the previous period. Today may be incomplete.','dashTab:2')
 }
 if(prev&&prev.to>=firstTracked()&&d.earned!==prev.earned)item('Free AB '+(d.earned>prev.earned?'up ':'down ')+fmt(Math.abs(d.earned-prev.earned)),fmt(d.earned)+' AB earned vs '+fmt(prev.earned)+' AB in the previous period. See which sources contributed.','dashTab:2')
 if(loss)item(money(loss)+' in possible extra rent','See which hours had no logged boost.','dashTab:2')
 if(d.daily.some(r=>r.rent==null)||!d.enough)item('Improve your history','Add time-stamped game readings to compare estimates with measured rent.','measured')
 if(rooms<=30)item(rooms?rooms+' parcels until the tier limit':'At your tier limit','The next tier drops to '+rates[tier(owned())+1]+'×. Test a purchase first.','plotLab')
 const last=attribution()
 if(last.valid){
 const recent=last.events.filter(r=>landCount(r)&&r.date>=d.from&&r.date<=d.to).slice(-5)
 if(recent.length)item('Recent parcel impact',delta(sum(recent,r=>r.landYear))+' per year from the last '+recent.length+(recent.length===1?' batch':' batches')+' at your forecast schedule.','dashTab:3')
 }
 return card('Insights',suggestions.join('')||'<p>Keep logging activity to uncover trends.</p>')+card('Reading quality',row('Estimated days',d.daily.filter(x=>x.rent!=null).length+' / '+d.daily.length)+row('Days with measured gains',d.daily.filter(x=>x.measured!=null).length)+row('Wallet check-ins',d.daily.filter(x=>x.check).length)+'<small>Measured gains use the first and last lifetime readings on each date. Estimates use saved rates and logged boosts. Missing readings stay blank. Unlogged activity counts as zero.</small>',button('page:9','Check in'))
}
function ringChart(id,parts,format){
 const total=sum(parts,x=>x[1])
 if(!total)return '<div class="blankRing">No recorded amounts in this period</div>'
 let angle=0
 const slices=parts.map(([label,v],i)=>{
 const from=angle;angle+=360*v/total
 return seriesPalette[i%seriesPalette.length]+' '+from+'deg '+angle+'deg'
 })
 const pick=parts[dash.ring[id]]
 return '<div class="ringWrap"><button class="dashRing" data-act="ringPick:'+id+'-all" aria-label="Show total" style="background:conic-gradient('+slices.join(',')+')"><span><small>'+esc(pick?.[0]||'Total')+'</small><b>'+format(pick?.[1]??total)+'</b></span></button><div>'+parts.map(([label,v],i)=>'<button class="ringKey" aria-pressed="'+(pick===parts[i])+'" data-act="ringPick:'+id+'-'+i+'"><i style="background:'+seriesPalette[i%seriesPalette.length]+'"></i>'+esc(label)+'<b>'+percentText(v/total)+'</b></button>').join('')+'</div></div>'
}
function hourPanel(d){
 const bins=Array.from({length:7},()=>Array.from({length:24},()=>[0,0]))
 const spans=boostStats().intervals
 for(const x of d.daily){
 for(let t=x.time;t<x.stop;t+=HOUR){
 const hour=new Date(t),bin=bins[hour.getDay()][hour.getHours()],end=Math.min(t+HOUR,x.stop)
 bin[0]+=end-t
 bin[1]+=overlapTotals(spans,t,end).total
 }
 }
 const hour=h=>(h%12||12)+(h<12?'am':'pm')
 const ranked=bins[0].map((_,i)=>({i,n:sum(bins,b=>b[i][0]),used:sum(bins,b=>b[i][1])})).filter(r=>r.n).sort((a,b)=>a.used/a.n-b.used/b.n)
 const tip=ranked[0],best=ranked.at(-1),flat=tip&&tip.used/tip.n===best.used/best.n
 const html=bins.map((row,w)=>'<b>'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][w]+'</b>'+row.map(([n,v],h)=>{
 const text=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][w]+' '+hour(h)+' · '+(n?percentText(v/n)+' boosted · '+prettyH(v/HOUR):'Outside range')
 return '<button type="button" aria-label="'+text+'" title="'+text+'" style="--intensity:'+(n?7+93*v/n:0)+'%" data-act="hourCell"></button>'
 }).join('')).join('')
 return card('Boost habits','<div class="hourScroll"><div class="hourMap"><b></b>'+bins[0].map((_,i)=>'<small>'+(i%3?'':hour(i))+'</small>').join('')+html+'</div></div><small id="hourInfo">Local time · Darker cells mean more logged coverage. Unlogged hours count as gaps. Select a cell for details.</small>'+(flat?'<p>Coverage is '+percentText(tip.used/tip.n)+' across tracked hours.</p>':tip?'<p>Lowest coverage at '+hour(tip.i)+' ('+percentText(tip.used/tip.n)+'). Highest at '+hour(best.i)+' ('+percentText(best.used/best.n)+'). '+(tip.used<tip.n?'Try topping up before '+hour(tip.i)+'.':'')+'</p>':'')+row('Overnight gaps · midnight to 6am',prettyH(sum(ranked.filter(r=>r.i<6),r=>r.n-r.used)/HOUR)),'','full')
}
function earningsPanel(d){
 const rows=d.daily,loss=totalOf(rows,'loss'),hours=totalOf(rows,'known'),covered=totalOf(rows,'knownBoost')
 const amounts=[['Base','raw'],['Regular boosts','normalBonus'],['50× boosts','eventBonus'],['Passport','passport']].map(([name,k])=>[name,totalOf(rows,k)])
 const rewards=sources.map((name,k)=>[name,sum(rows,r=>r.sources[k]||0)]).concat([['Purchased / subscription',totalOf(rows,'abPaid')],['Converted',totalOf(rows,'abConverted')]]).filter(r=>r[1])
 const ratio=hours?covered/hours:0
 const gain=hours?loss*365*24/hours:0
 return waterfall(d)+card('Missed earnings',hours?'<div class="opportunity"><small>Estimated upside at full coverage</small><strong>'+money(loss)+'</strong>'+bar(covered,hours)+'</div>'+row('Est. rent at logged boosts',money(totalOf(rows,'rent')))+row('At full coverage',money(totalOf(rows,'potential')))+row('Of missed rent, during 50× windows',money(totalOf(rows,'eventLoss')))+row('Hours with no logged boost',prettyH(hours-covered))+row('Annualized gap',money(gain))+'<label>Target boost coverage <output id="coverageLabel">'+dash.goal+'%</output><input id="coverageSlider" min="0" max="100" type="range" value="'+dash.goal+'" data-potential="'+gain+'" data-ratio="'+ratio+'"></label>'+row('Possible extra per year','<b id="coverageGain">'+money(targetGain(gain,ratio))+'</b>')+'<small>Uses saved rates and event windows, including estimated ends. The slider fills a proportional share of gaps. Annualizing a short period can exaggerate results.</small>':'<p>No rate history for these dates.</p>')+
 card('Rent sources',ringChart('rent',amounts,rentAmount)+'<small>Passport includes its share of all boosts. '+(rows.some(x=>x.assumed)?'Older rates use the current passport percentage to split earnings.':'')+'</small>')+
 hourPanel(d)+card('Atlas Bucks sources',ringChart('bucks',rewards,v=>fmt(v)+' AB')+'<small>Logged rewards, purchases and conversions. Wallet changes alone are excluded.</small>',button('income','+ Reward'))+
 card('Logged activity',row('Regular boost time',prettyH(d.hours-totalOf(rows,'special')))+row('50× boost time',prettyH(totalOf(rows,'special')))+row('Free rewards',fmt(d.earned)+' AB')+row('AB spent on land & badges',fmt(totalOf(rows,'spentAB')))+row('Diamonds now',fmt(s.d)),button('page:7','Activity'))
}
const targetGain=(gain,ratio)=>ratio>=1?0:gain*Math.max(0,dash.goal/100-ratio)/(1-ratio)
function financePanel(d){
 const defs=['Invested','Lifetime rent','Withdrawn','Reinvested','Realized net']
 const series=defs.map(()=>[])
 const first=d.from
 let cost=sum(s.logs.filter(x=>x.date<first),x=>x.price),paid=sum(s.payouts.filter(x=>x.paid&&x.date<first),x=>x.amount),convert=sum(s.converted.filter(x=>x.date<first),x=>x.amount)
 const dates=grouped(d)
 for(const g of dates){
 cost+=g.cost;paid+=g.paid;convert+=g.convert
 const last=g.rows.flatMap(x=>x.samples).at(-1)
 const actual=g.last===today()?s.total:last?.total??null
 ;[cost,actual,paid,convert,paid-cost].forEach((v,k)=>series[k].push(v))
 }
 const all=dash.finance.flatMap(k=>series[k]).filter(v=>v!=null)
 const low=Math.min(0,...all),high=Math.max(0,...all),span=high-low||1
 const xx=i=>dates.length===1?300:10+580*i/(dates.length-1),yy=v=>12+175*(high-v)/span
 const graph=dash.finance.map(k=>{
 let path='',dots=''
 series[k].forEach((v,i)=>{
 if(v==null)return
 path+=(path?'L':'M')+xx(i)+' '+yy(v)
 if(k===1||dates.length<10||i===dates.length-1)dots+='<circle cx="'+xx(i)+'" cy="'+yy(v)+'" r="3.5"><title>'+tinyDate(dates[i].last)+' · '+defs[k]+' '+money(v)+'</title></circle>'
 })
 return '<g fill="'+seriesPalette[k]+'"><path d="'+path+'" stroke="'+seriesPalette[k]+'" fill="none" stroke-width="2.7" '+(k===1?'stroke-dasharray="5 4"':'')+'/>'+dots+'</g>'
 }).join('')
 const nav=defs.map((name,i)=>'<button aria-pressed="'+dash.finance.includes(i)+'" data-act="dashFinance:'+i+'" style="--tone:'+seriesPalette[i]+'">'+name+'</button>').join('')
 const marks=dates.map((g,i)=>g.cost?'<circle cx="'+xx(i)+'" cy="'+yy(series[0][i])+'" r="5" fill="var(--paper)" stroke="'+seriesPalette[0]+'" stroke-width="3"><title>'+tinyDate(g.date)+' · '+money(g.cost)+' spent</title></circle>':'').join('')
 const attr=attribution()
 const purchases=d.daily.flatMap(x=>x.packs).map(i=>row(button('record:'+i,shortDate(s.logs[i].date)+' · '+money(s.logs[i].price)),attr.valid&&attr.packs[i].ab?delta(attr.packs[i].year)+'/yr':'No linked return')).join('')
 return card('Cumulative returns',segments('dashGroup',['Day','Week','Month'],dash.group)+'<div class="fundKeys">'+nav+'</div><small>'+money(high)+'</small><svg class="fundGraph" viewBox="0 0 600 200" role="img" aria-label="Cumulative cash and rent in dollars"><path d="M10 '+yy(0)+'H590" stroke="var(--muted)" stroke-dasharray="3 4"/>'+graph+(dash.finance.includes(0)?marks:'')+'</svg><div class="head"><small>'+tinyDate(first)+' · '+money(low)+' floor</small><small>'+tinyDate(d.to)+'</small></div><p>Totals include earlier transactions. Rings mark purchases. Dashed rent connects saved lifetime readings and today’s live estimate.</p><details class="fold"><summary>Purchases & linked yearly impact</summary>'+(purchases||'No payments in range.')+'</details>',button('page:3','Purchase ROI'))+
 card('Cash results',row('Spent in period',money(d.spent))+row('Received in period',money(d.paid))+row('Period net',delta(d.paid-d.spent))+row('Rent reinvested in period',money(d.reinvested))+row('Realized net through '+tinyDate(d.to),delta(paid-cost))+row('Cash ROI to date',cost?percentText((paid-cost)/cost):'—')+button('page:5','Review withdrawals','soft wide'))
}
function landPanel(d){
 const attr=attribution(),n=owned(),expected=[.5,.3,.15,.05],weights=[11,16,22,44],ks=['c','r','e','l']
 const parts=ks.map((k,i)=>[names[i],s[k]])
 const weight=sum(ks,(k)=>s[k]*weights[ks.indexOf(k)])
 const split=ks.map((k,i)=>row(names[i]+' · '+percentText(n?s[k]/n:null)+' vs '+percentText(expected[i]),weight?money(annual()*s[k]*weights[i]/weight)+'/yr':'—')).join('')
 const events=attr.events.filter(r=>r.date>=d.from&&r.date<=d.to&&landCount(r))
 let total=n-sum(attr.events,landCount),timeline=''
 for(const r of attr.events){
 const before=tier(total)
 total+=landCount(r)
 if(before!==tier(total)&&r.date>=d.from&&r.date<=d.to)timeline+=row(shortDate(r.date)+' · '+fmt(total)+' parcels',rates[before]+'× → '+rates[tier(total)]+'×')
 }
 let remaining=dash.batch,change=0
 for(const r of events.slice().reverse()){
 if(!remaining)break
 const take=Math.min(remaining,landCount(r))
 change+=r.landYear*take/landCount(r);remaining-=take
 }
 return card('Portfolio today',ringChart('plots',parts,fmt)+row('Luck index',n?fmt(+(100*weight/(n*15.8)).toFixed(1)):'—')+row('Average rent per parcel',n?money(annual()/n)+'/yr':'—')+'<small>100 is the expected base rent for this many random draws. The index compares your current mix, including any upgrades.</small>')+
 card('Rarity & rent',split+'<small>Owned share vs. expected odds · Annual contribution uses your forecast schedule.</small><h3>Recent purchases</h3>'+segments('dashBatch',['Last 10','25','50'],[10,25,50].indexOf(dash.batch))+row(fmt(dash.batch-remaining)+' parcels in range',attr.valid&&events.length?delta(change)+'/yr':'—')+'<small>Estimated annual change. Partial batches are prorated.</small>')+
 card('Land acquisition',spark(grouped(d).map(x=>x.parcels),'var(--purple)')+row('Parcels bought',fmt(totalOf(d.daily,'parcels')))+row('Badges bought',fmt(totalOf(d.daily,'badges')))+'<h3>Tier crossings</h3>'+(attr.valid?timeline||'<small>No recorded crossings in this period.</small>':'Reconcile your holdings first.'),button('plotLab','Plot lab'),'full')+parcelStatsCard(d.daily.length,d.to)
}
function insights(){
 const b=bounds(),d=analysisData(b.from,b.to)
 const previous=dash.compare&&dash.range!==5?analysisData(dateKey(dayNo(b.from)-b.days),dateKey(dayNo(b.from)-1)):null
 const status='<div class="evidence">'+segments('dashRent',['Estimated','Measured'],+dash.measured)+'<small>'+(dash.measured?'First to last reading each day · '+d.daily.filter(x=>x.measured!=null).length+' measured days':'Saved rates & logged boosts · '+d.daily.filter(x=>x.rent!=null).length+' days with history')+(previous?' · Compared with '+tinyDate(previous.from)+' – '+tinyDate(previous.to):'')+'</small></div>'
 const content=[()=>dayChart(d)+smartPanel(d,previous)+recordsPanel(d)+readingComparison(d),()=>calendarPanel(d)+recordsPanel(d),()=>earningsPanel(d)+readingComparison(d),()=>financePanel(d)+profitPanel()+renewalLink()+luckPanel()+landPanel(d)]
 const cards=scorecards(d,previous)
 return '<div class="analytics">'+insightsLinks()+dashControls(b)+status+(dash.tab?'<details class="moreScores"><summary>Period totals & comparisons</summary>'+cards+'</details>':cards)+'<div class="grid equal">'+content[dash.tab]()+'</div></div>'
}
function dashAction(a,j){
 const i=Number(j)
 switch(a){
 case 'dashRange':if(i===6)return dashDates()
 dash.range=i;dash.month='';selectedDay='';break
 case 'dashCompare':dash.compare=!dash.compare;break
 case 'dashRent':dash.measured=!!i;break
 case 'dashGroup':dash.group=i;selectedDay='';break
 case 'dashTab':dash.tab=i;break
 case 'dashMonth':dash.month=j;selectedDay='';break
 case 'dashDate':
 if(page===11){
 page=8;dash.range=6;dash.from=j.slice(0,7)+'-01'
 dash.to=dateKey(Math.min(dayNo(today()),dayNo(localDay(+new Date(+j.slice(0,4),+j.slice(5,7),1)))-1))
 }
 dash.tab=1;dash.month=j.slice(0,7);selectedDay=j;break
 case 'dashHeat':dash.heat=i;break
 case 'dashBatch':dash.batch=[10,25,50][i];break
 case 'dashFocus':dash.tab=0;s.chartLines=[i];break
 case 'dashFinance':if(!dash.finance.includes(i))dash.finance.push(i);else if(dash.finance.length>1)dash.finance=dash.finance.filter(k=>k!==i);break
 case 'dashCSV':return downloadPerformance()
 case 'ringPick':{const [part,index]=j.split('-');dash.ring[part]=index==='all'||dash.ring[part]===+index?-1:+index;break}
 case 'dashZoom':dash.zoom=!dash.zoom;document.body.classList.toggle('chartOpen',dash.zoom);break
 }
 render(false,true,a==='dashFocus')
 if(a==='dashFocus'||a==='dashDate')document.querySelector(a==='dashFocus'?'.dayChart':'.monthGrid')?.scrollIntoView({block:'center'})
}
function coveragePreview(el){
 dash.goal=+el.value
 $('coverageLabel').textContent=dash.goal+'%'
 $('coverageGain').textContent=money(targetGain(+el.dataset.potential,+el.dataset.ratio))
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dash.zoom&&!modal.open)dashAction('dashZoom')})
