'use strict'
const reportRoutes=['reports','health','events','renewals','leaderboard','investments']
const reportTitles=['Monthly report','Data health','Upcoming events','Subscriptions','Leaderboard','Investments']
let reportTab=0,reportMonth=0
function insightsLinks(){
 return '<div class="reportLinks">'+reportTitles.map((x,i)=>button('report:'+i,icon(['calendar','check','bolt','coin','stats','Withdrawals'][i])+x,'soft')).join('')+'</div>'
}
const reportStat=(label,value,detail='')=>'<div><small>'+label+'</small><b>'+value+'</b><small>'+detail+'</small></div>'
const reportGrid=body=>'<div class="reportStats">'+body+'</div>'
function reportHome(){
 const tabs='<div class="reportTabs">'+segments('report',reportTitles,reportTab)+button('page:8',icon('stats')+' Performance ›')+'</div>'
 const compact=[2,4,5].includes(reportTab)&&typeof matchMedia==='function'&&matchMedia('(max-width:1020px)').matches
 return '<div class="reports">'+(compact?'<details class="reportMenu"><summary>More reports</summary>'+tabs+'</details>':tabs)+
  [monthReport,healthCenter,eventPlanner,renewalPage,leaderboard,investments.report][reportTab]()+'</div>'
}
function accuracyData(d){
 if(!d.enough||d.corrected||d.last.at<=d.first.at)return null
 let error=0
 for(let i=1;i<d.points.length;i++){
 const a=d.points[i-1],b=d.points[i]
 error+=Math.abs((b.a-a.a)-(b.b-a.b))
 }
 return {n:d.points.length-1,score:d.actual>0?Math.max(0,1-error/d.actual):null,error,bias:d.projected-d.actual}
}
function accuracyPanel(d){
 const a=accuracyData(d)
 if(!a)return '<p>'+(d.corrected?'Lifetime earnings fell between readings. Check the saved amounts below.':'Add two timed lifetime readings in the selected period to measure accuracy.')+'</p>'
 return '<div class="accuracyBox"><small>Forecast accuracy · '+a.n+' interval'+(a.n===1?'':'s')+'</small><b>'+percentText(a.score)+'</b>'+bar(a.score||0,1)+
 '<p>'+(a.score==null?'No measured gain to compare yet.':Math.abs(a.bias)<1e-7?'Forecast and measured totals match.':'Forecast was '+rentAmount(Math.abs(a.bias))+(a.bias>0?' high.':' low.'))+' '+(d.last.at-d.first.at<DAY?'Less than a day of readings.':'')+'</p></div>'+
 row('Total absolute error',rentAmount(a.error))+'<small>Accuracy subtracts each interval’s absolute error from measured earnings, as a percentage, with a floor of zero. Opposite errors never cancel. Each reading stores the forecast available when entered.</small>'
}
function luckData(){
 const n=owned(),actual=annual(),expected=n?rentYear({c:0,r:0,e:0,l:0,b:s.b},n,0,boostStats().h,boostStats().event):0
 return {actual,expected,n,lift:actual-expected}
}
function luckPanel(){
 const {actual,expected,n,lift}=luckData()
 if(!n)return card('Parcel luck','<p>Enter your parcel mix to compare your rent with expected draws.</p>'+button('quick','Add holdings','soft'),'','full')
 const odds=[.5,.3,.15,.05],x=boostStats()
 const rows=counts().map((v,i)=>{
 const expectedCount=n*odds[i],diff=v-expectedCount
 return `<div class="luckLine"><b>${names[i]}</b><div><span>${fmt(v)} owned · ${fmt(+expectedCount.toFixed(2))} expected</span><div class="luckTrack"><i style="width:${100*v/n}%;background:${colors[i]}"></i><em style="left:${100*odds[i]}%"></em></div></div><strong>${diff>0?'+':''}${fmt(+diff.toFixed(2))}</strong></div>`
 }).join('')
 return card('Parcel luck',reportGrid(reportStat('Your mix / year',money(actual))+reportStat('Expected / year',money(expected))+reportStat('Rarity impact',delta(lift),percentText(lift/expected)+' vs expected'))+rows+'<small>Markers show expected odds. Both estimates use '+fmt(n)+' parcels, '+prettyH(x.h)+'/day and the same passport. Upgrades and trades also affect your mix.</small>',button('boostDetails','Forecast'),'full')
}
function waterfall(d){
 const keys=['raw','normalBonus','eventBonus','passport'],amounts=keys.map(k=>totalOf(d.daily,k)),total=totalOf(d.daily,'rent')
 if(!total)return card('Earnings waterfall','<p>No estimated rent in this range. Choose a period with saved holdings.</p>','','full')
 let start=0
 return card('Earnings waterfall','<div class="earnSteps">'+[...amounts,total].map((v,i)=>{
 const offset=i===4?0:start;start+=v
 return `<div><span>${['Base rent','Regular boosts','50× events','Passport','Total rent'][i]}</span><div><i style="left:${100*offset/total}%;width:${100*v/total}%;background:${['#4988f6','#8060ed','#e59c22','#15ab8b','var(--purple)'][i]}"></i></div><b>${i>0&&i<4?'+':''}${rentAmount(v)}</b></div>`
 }).join('')+'</div><small>Selected period · Estimated from saved rates. Base rent excludes the passport. Boosts add only their extra rent. The passport applies to all three amounts.</small>','<span class="tag">Estimated</span>','full')
}
function waitModel(gain,cost,ab,horizon,pace){
 const days=pace>0?Math.ceil(ab/pace):null
 const advantage=days==null?null:gain*Math.min(days/365,horizon)
 return {days,advantage,net:advantage==null?null:advantage-cost}
}
function opportunity(gain,ab){
 const pace=earnedPace(),w=waitModel(gain,s.cost,ab,s.horizon,pace.rate)
 const result=!ab?'No immediate purchase planned':gain<=0?'Avoid this split':w.net==null?'Need a saving pace':w.net>0?'Buying leads in this model':'Waiting leaves more cash'
 return card('Buy now or save up?',`<div class="reportCall"><small>Opportunity cost · ${s.horizon} yr</small><strong>${result}</strong></div>`+
 row('Free pace · '+pace.label,fmt(+pace.rate.toFixed(2))+' AB/day')+row('Save '+fmt(ab)+' AB',w.days==null?'Unknown':fmt(w.days)+' days')+
 (w.net==null?'<p>Log rewards or save balances on two different days.</p>'+button('checkin','Update wallet','soft'):row('Extra rent from starting early',delta(w.advantage))+row('Buy now minus waiting',delta(w.net))+bar(Math.max(0,w.advantage),s.cost))+
 '<p>Compares the same parcel and badge split, with both plans leaving your wallet untouched. Once the free plan catches up, the rent advantage stops growing. Unused Bucks have no cash value here.</p>')
}
// Whole-dollar withdrawals. Pending transfers stay outside the projection.
function profitModel(f,daily,fees){
 const balance=f.balance??0,target=Math.max(5,Math.floor(-f.cashNet+1e-8)+1)
 const projected=days=>{
 const available=Math.floor(balance+daily*days+1e-8)
 return f.cashNet+(available>=5?available:0)-fees*Math.floor(days*12/365+1e-9)
 }
 let day=null
 if(f.cashNet>0||projected(0)>0)day=0
 else if(daily>0){
 for(let m=0;m<1200;m++){
 const need=Math.max(target,Math.floor(m*fees-f.cashNet+1e-8)+1)
 const t=Math.max(Math.ceil(m*365/12),Math.ceil((need-balance)/daily-1e-9))
 if(t<(m+1)*365/12&&projected(t)>1e-8){day=t;break}
 }
 }
 return {day,projected}
}
function profitPanel(){
 const f=finance(),fees=monthlyFees(),daily=annual()/365
 const {day,projected}=profitModel({...f,balance:s.cash},daily,fees)
 const points=[0,30,90,365,1095].map(t=>projected(t)),high=Math.max(1,...points.map(Math.abs))
 const title=f.cashNet>0?'Already cash positive':day===0?'Available to redeem':day==null?'No crossover within 100 years':shortDate(dateKey(dayNo(today())+day))
 return card('Profitability timeline','<div class="reportCall"><small>First positive cumulative cash · today’s portfolio</small><strong>'+title+'</strong></div>'+row('Realized net cash',delta(f.cashNet))+row('Active monthly fees',money(fees))+
 points.map((v,i)=>'<div class="netPoint"><span>'+['Today','30 days','90 days','1 year','3 years'][i]+'</span><div><i style="width:'+Math.abs(v)*50/high+'%;'+(v<0?'right:50%;background:var(--red)':'left:50%')+'"></i></div>'+delta(v)+'</div>').join('')+
 '<small>Each point assumes one whole-dollar payout at that date, minimum $5, paid immediately. Includes available rent, forecast rent and active fees each average month. Excludes pending cash, new purchases and future rewards. Later fees can reverse a gain.</small>'+button('page:5','Review withdrawals','soft wide'))
}


function healthChecks(){
 const f=finance(),gap=s.total-f.value-f.reinvested,issues=[]
 const flag=(title,text,act)=>issues.push({title,text,act})
 if(Math.abs(gap)>.01)flag('Reconcile lifetime rent',money(Math.abs(gap))+' difference between lifetime rent and available, paid, pending and converted amounts. Check older withdrawals and conversions.','page:3')
 if(keys.some(k=>s[k]<sum(s.assets,r=>r[k])))flag('Check parcel and badge counts','Recorded purchases exceed your current holdings. Review any sales or corrections.','quick')
 const check=pace()
 if(check.days&&check.rate<0)flag('Unexplained wallet outflow',fmt(Math.round(-check.days*check.rate))+' AB missing across check-ins. Check unlogged spending.','checkin')
 if(!check.days)flag('Build a saving pace','Save wallet balances on two dates. Logged rewards are used as a fallback.','checkin')
 const rr=s.readings||[]
 if(rr.some((r,i)=>i&&r.total<rr[i-1].total))flag('Lifetime rent decreased','Review readings for a typo. Cashing out does not lower lifetime rent.','reportAccuracy')
 if(rr.length<2)flag('Forecast accuracy unavailable','Add two timed readings of both game balances.','measured')
 if(!s.boosts.some(x=>!x.overlay&&x.end>Date.now()-7*DAY&&x.start<Date.now()))flag('No recent boosts','Add any missing boosts. Unlogged time earns the base rate in estimates.','boostHistory')
 const used=s.logs.map(()=>0)
 for(const x of s.assets)if(x.source>=0)used[x.source]+=x.cost
 const unused=sum(s.logs,(r)=>r.ab)-used.reduce((n,x)=>n+x,0)
 if(unused>0)flag('Unlinked or unspent Bucks',fmt(unused)+' purchased AB have no linked purchase. Unspent balances are fine. Link completed purchases for ROI.','page:3')
 if(s.logs.some(x=>x.club===1&&!x.season))flag('Unassigned Season Pass','Confirm the covered month in each earlier payment.','report:3')
 if(s.logs.some(r=>r.club!=null&&!r.ab))flag('Rewards not recorded','Update the payment when you claim premium Bucks.','report:3')
 return issues
}
function healthCenter(){
 const issues=healthChecks()
 return reportHero('Data health',issues.length?issues.length+' items to review':'No issues detected','Checks flag gaps and possible errors. Nothing changes until you edit a record.')+
 '<div class="grid equal">'+card('Account checks',issues.map(x=>button(x.act,'<span><b>'+x.title+'</b><small>'+x.text+'</small></span>›','smartItem')).join('')||'<p>Wallet, rent and purchase checks passed.</p>')+
 card('History coverage',row('Wallet dates',fmt(s.checks?.length||0))+row('Game readings',fmt(s.readings?.length||0))+row('Boost entries',fmt(s.boosts.length))+row('Cash purchases',fmt(s.logs.length))+row('Land & badge entries',fmt(s.assets.length))+'<p>Back up your profiles before reconciling older activity.</p>'+button('backups','Backup & restore','soft wide')+button('quick','Update player stats','primary wide'))+'</div>'
}
function reportHero(label,title,text,extra=''){
 return '<section class="reportHero"><div><small>'+label+'</small><h2>'+title+'</h2><p>'+text+'</p></div>'+extra+'</section>'
}
function monthReport(){
 const key=monthKey(reportMonth),first=key+'-01',now=reportMonth===0
 const end=now?today():dateKey(dayNo(monthKey(reportMonth+1)+'-01')-1)
 const prev=monthKey(reportMonth-1)+'-01',prevEnd=dateKey(Math.min(dayNo(first)-1,dayNo(prev)+dayNo(end)-dayNo(first)))
 const d=analysisData(first,end),last=analysisData(prev,prevEnd),days=d.daily
 const total=totalOf(days,'rent'),known=totalOf(days,'known'),prior=totalOf(last.daily,'known')
 const count=days.filter(x=>x.rent!=null).length,gain=known&&prior?total*24/known-totalOf(last.daily,'rent')*24/prior:null
 const previous=reportMonth>-1200?button('reportMonth:-1','‹ Previous','soft'):''
 const next=now?'':button('reportMonth:1','Next ›','soft')+button('reportMonth:0','Today','soft')
 const advice=[]
 const loss=totalOf(days,'loss'),missing=days.length-count
 if(missing||!d.enough)advice.push(['Improve the baseline','Save rent readings at the start and end of the month. '+missing+' days lack rate history.','quick'])
 if(loss>.01)advice.push(['Plan boost coverage',money(loss)+' estimated gap to full coverage during recorded hours. Prioritize 50× windows.','report:2'])
 if(d.spent>d.paid)advice.push(['Review your spending',money(d.spent-d.paid)+' more spent than withdrawn. Review linked returns before paying again.','page:3'])
 if(s.logs.some(x=>x.club!=null&&x.date>=first&&x.date<=end))advice.push(['Review paid rewards','Compare actual Bucks per dollar with the best available pack.','report:3'])
 advice.push(['Continue your current plan',objective().task,'page:1'])
 const nav='<div class="reportMove">'+previous+next+'</div>'
 return reportHero(now?'Month to date':'Monthly report card',monthName(key),count+' of '+days.length+' days with rate history · '+prettyH(known)+' observed. Missing rent stays blank.',nav)+
 reportGrid(reportStat('Estimated rent',known?money(total):'—',gain==null?'Need prior history':(gain>0?'+':'')+money(gain)+'/24h vs prior month')+reportStat('Boosted time',prettyH(d.hours),percentText(d.hours/(totalOf(days,'elapsed')||1))+' coverage')+reportStat('Earned Bucks',fmt(d.earned)+' AB','Logged rewards only')+reportStat('Net cash',delta(d.paid-d.spent),'Received less paid'))+
 '<div class="grid equal">'+card('Monthly progress',spark(days.map(x=>x.rent),'var(--purple)')+row('Parcels / badges bought',fmt(totalOf(days,'parcels'))+' / '+fmt(totalOf(days,'badges')))+row('50× hours',prettyH(totalOf(days,'special')))+row('Rent reinvested',money(d.reinvested))+row('Cash received',money(d.paid))+row('Cash spent',money(d.spent))+row('Challenge tier',seasonTier(key)??'Unrecorded')+row('Forecast accuracy',percentText(accuracyData(d)?.score))+'<small>Daily rent trend. Prior month comparison uses rent per 24 recorded hours over comparable dates.</small>')+
 card('Next month’s priorities',advice.map(([a,b,c])=>button(c,'<span><b>'+a+'</b><small>'+b+'</small></span>›','smartItem')).join(''))+recordsPanel(d)+'</div>'
}
function renewalData(i){
 const entries=s.logs.map((r,index)=>({...r,index})).filter(r=>r.club===i).sort((a,b)=>b.date.localeCompare(a.date)||b.index-a.index)
 const cost=sum(entries,r=>r.price),ab=sum(entries,r=>r.ab),rate=bestRate()
 const complete=entries.filter(x=>i===0?dayNo(today())-dayNo(x.date)>=30:x.season&&x.season<monthKey()&&x.passKind==='monthly')
 const recent=complete.slice(0,3),enough=recent.length>=2,worth=enough&&recent.every(x=>x.ab>=x.price*rate)
 return {entries,cost,ab,rate,recent,enough,worth}
}
function renewalLink(){
 return card('Subscription performance',clubNames.map((name,i)=>{
 const {ab,cost}=renewalData(i)
 return row(name,cost?money(cost)+' · '+fmt(ab)+' AB':'No payments')
 }).join('')+'<p>Compare all claimed rewards, linked rent and monthly fees before renewing.</p>'+button('report:3','Review subscriptions','soft wide'))
}
function renewalPage(){
 const attr=attribution()
 const panels=clubNames.map((name,i)=>{
 const {entries,cost,ab,rate,recent,enough,worth}=renewalData(i)
 const earned=sum(entries,x=>attr.packs[x.index].earned),used=sum(entries,x=>attr.packs[x.index].ab)
 const plan=memberships()[i],cash=s.focus&&[3,4].includes(s.goal),reserve=s.focus&&s.goal===5&&s.cash<s.focus.reserve
 const advice=cash||reserve?'Prioritize your cash goal':!enough?'Wait for two completed payments':!worth?'Review before renewing':attr.valid&&earned>=cost?'Renewal worth considering':'Good AB value · cash payback unproven'
 const detail=i?'Last three completed recurring reward months, excluding one-time passes.':'Last three payments at least 30 days old.'
 return card(name,'<div class="reportCall"><small>'+(plan.active?'Active':'Inactive')+' · '+recent.length+' payments checked</small><strong>'+advice+'</strong></div>'+
 row('All fees logged',money(cost))+row('Premium AB claimed',fmt(ab))+row('AB per $1 / best pack',(cost?(ab/cost).toFixed(2):'—')+' / '+rate.toFixed(2))+bar(ab,cost*rate)+row('AB linked to purchases',fmt(used))+row('Linked rent to date',attr.valid&&used?rentAmount(earned):'—')+row('Linked ROI',attr.valid&&used&&cost?percentText((earned-cost)/cost):'—')+
 '<p>'+detail+' Each must beat or match pack value. Unrecorded rewards count as zero. Totals include all logged payments. Linked rent excludes non-AB perks.</p>'+
 '<details class="fold"><summary>Payments & claims ('+entries.length+')</summary>'+entries.map(x=>row(button('record:'+x.index,x.season?monthName(x.season):shortDate(x.date)),money(x.price)+' · '+fmt(x.ab)+' AB')).join('')+'</details>'+button(i?'challenges':'membership',i?'Season Pass calculator':'Explorer Club calculator','soft wide')+button(i?'seasonPay:monthly':'charge:0','Log payment','primary wide'),charm('club'))
 })
 return reportHero('Subscription performance',money(monthlyFees())+' / month','Compare recorded rewards with the best pack. Update claims on each payment as you collect them.')+'<div class="grid equal">'+panels.join('')+'</div>'
}

function validEvent(e){
 if(!e||!Number.isSafeInteger(e.start)||e.start<0||e.start>=1e14)return false
 if(e.end===null)return e.hours===null
 return Number.isSafeInteger(e.end)&&e.end<1e14&&e.end>e.start&&Number.isFinite(e.hours)&&e.hours>=0&&e.hours<=(e.end-e.start)/HOUR
}
function eventConflict(a,b){
 return a.start===b.start||(a.start<b.start?b.start<a.end:a.start<b.end)
}
function importEvents(m,u){
 const events=u.events??[]
 if(!Array.isArray(events)||!events.every(validEvent))throw Error()
 m.events=events.map(({start,end,hours})=>({start,end,hours})).sort((a,b)=>a.start-b.start)
 if(m.events.some((v,i)=>i&&eventConflict(v,m.events[i-1])))throw Error()
}
function parseEventTimer(value){
 const v=value.toLowerCase().replace(/\s/g,'')
 const match=/^(?:(\d{1,4})d)?(?:(\d{1,3})h)?(?:(\d{1,2})m)?(?:(\d{1,2})s)?$/.exec(v)
 const parts=match?match.slice(1).map(n=>Number(n||0)):/^(?:\d{1,4}:)?\d{1,3}:\d{1,2}:\d{1,2}$/.test(v)?v.split(':').map(Number):[]
 if(parts.length===3)parts.unshift(0)
 const [days,h,m,sec]=parts
 if(!v||!parts.length||days&&h>=24||m>=60||sec>=60)return null
 return ((days*24+h)*3600+m*60+sec)*1000
}
function eventClock(start,end,now=Date.now()){
 if(!end&&now>=start)return 'Start time reached'
 if(end&&now>=end)return 'Finished'
 const active=now>=start,n=Math.ceil(((active?end:start)-now)/1000)
 return (active?'Ends in ':'Starts in ')+(n>=86400?Math.floor(n/86400)+'d ':'')+Math.floor(n/3600)%24+'h '+Math.floor(n/60)%60+'m '+n%60+'s'
}
const eventDate=t=>new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'})
// Keep an unchanged timestamp intact across DST folds and sub-second imports.
function eventLocalTime(value,original){
 if(!value)return NaN
 const local=value.length===16?value+':00':value
 if(original!=null&&readingTime(original)===local)return original
 const time=+new Date(local)
 return Number.isFinite(time)&&readingTime(time)===local?time:NaN
}
function saveEvent(i,e){
 if(!Number.isFinite(e.start)||e.end!==null&&!Number.isFinite(e.end))return warn('eventWarn','Choose a valid local date and time.')
 if(e.end!==null&&e.end<=e.start)return warn('eventWarn','The end must be after the start.')
 if(!validEvent(e))return warn('eventWarn','Keep planned hours within the event.')
 const next=(s.events||[]).filter((v,j)=>j!==i)
 if(next.some(v=>eventConflict(e,v)))return warn('eventWarn','These times overlap another saved event.')
 return recompute(s.boosts,[...next,e].sort((a,b)=>a.start-b.start),'eventWarn')
}
function eventWithEnd(item,end){
 const hours=Math.min(item.hours??0,Math.max(0,(end-item.start)/HOUR))
 return {start:item.start,end,hours}
}
function eventTimerFields(ending){
 return `<label><span id="timerLabel">Event ${ending?'ends':'begins'} in</span><input name="timerText" autocomplete="off" placeholder="${ending?'1D 4H 25M 4S':'6D 3H 26M 4S'}" required></label>
 <small id="timerHelp">${ending?'Type or paste the remaining time from Super Rent Boost.':'Paste the game timer or type it here. You can save just the start and add the end later.'}</small>
 <label for="eventSeen">When you saw the timer</label> <button type="button" id="resetClock" class="soft">Use now</button><input id="eventSeen" name="seen" required type="datetime-local" step="1" value="${readingTime(Date.now())}">
 <small>Using a screenshot? Set the date and time it was taken.</small>
`
}
function eventTimerAt(value,seen,ending){
 const raw=value.trim().replace(ending?/^event\s+ends\b\s*/i:/^event\s+begins\b\s*/i,'')
 const delay=parseEventTimer(raw)
 return delay===null?NaN:eventLocalTime(seen)+delay
}
function setEventMode(timer){
 for(const [id,btn,on] of [['relativeEvent','byTimer',timer],['exactEvent','byDate',!timer]]){
 $(id).hidden=!on
 $(id).querySelectorAll('input').forEach(input=>input.disabled=!on)
 $(btn).classList.toggle('selected',on)
 $(btn).setAttribute('aria-pressed',String(on))
 }
}
function eventEndForm(i){
 const item=s.events[i],slot=eventWindows()[i]
 let exactEnd=slot.end
 const [date,time]=readingTime(exactEnd).split('T')
 let timer=false
 show(slot.estimated?'Add end date':'Edit end date',`
 <div class="segments eventMode"><button type="button" id="byDate">Date & time</button><button type="button" id="byTimer">Game countdown</button></div>
 <small>Starts · ${eventDate(item.start)}</small>
 <div id="relativeEvent">${eventTimerFields(true)}</div>
 <div id="exactEvent">
 ${slot.estimated?'<small>Saving replaces the estimated end with this date and time.</small>':''}
 <div class="eventEndInputs">
 <label>End date<input name="endDate" type="date" required value="${date}"></label>
 <label>End time<input name="endTime" type="time" required step="1" value="${time}"></label>
 </div>
 </div>
 ${item.start<Date.now()?'<button type="button" class="soft" id="endedNow">Ended just now</button>':''}
 <div class="eventPreview" id="eventPreview" aria-live="polite"></div>
 <p id="eventWarn" class="loss" role="alert"></p>`,'Save end date',()=>{
 const e=draft()
 if(timer&&!Number.isFinite(e.end))return warn('eventWarn','Check the countdown and the time you saw it.')
 return saveEvent(i,e)
 })
 const form=modal.querySelector('form'),f=form.elements
 function draft(){
 if(timer)return eventWithEnd(item,eventTimerAt(f.timerText.value,f.seen.value,true))
 const value=f.endDate.value+'T'+f.endTime.value
 return eventWithEnd(item,eventLocalTime(value,exactEnd))
 }
 function preview(){
 const e=draft()
 $('eventWarn').textContent=''
 if(timer&&!Number.isFinite(e.end)){
 $('eventPreview').textContent=f.timerText.value?'Check the countdown and capture time. Try 1D 4H 25M 4S.':'Enter the countdown to see the local end time.'
 return
 }
 $('eventPreview').textContent=!Number.isFinite(e.end)?'Choose a valid local date and time.':e.end<=e.start?'The end must be after the start.':
 'Ends · '+eventDate(e.end)+'\nDuration · '+stackLength(e.end-e.start)+(e.hours<item.hours?'\nYour boost target will be shortened to fit.':'')
 }
 function mode(relative,exact){
 if(!relative&&timer&&exact==null)exact=draft().end
 if(Number.isFinite(exact)){
 exactEnd=exact
 const [date,time]=readingTime(exactEnd).split('T')
 f.endDate.value=date;f.endTime.value=time
 }
 timer=relative
 setEventMode(timer)
 preview()
 }
 $('byTimer').onclick=()=>mode(true)
 $('byDate').onclick=()=>mode(false)
 $('resetClock').onclick=()=>{f.seen.value=readingTime(Date.now());preview()}
 if($('endedNow'))$('endedNow').onclick=()=>mode(false,Date.now())
 form.oninput=preview
 mode(slot.estimated&&item.start<=Date.now()&&slot.end>Date.now())
}
function eventForm(i){
 const item=s.events?.[i],t=new Date()
 t.setMinutes(0,0,0);t.setHours(t.getHours()+1)
 const start=item?.start??+t,end=item?.end??null
 let ending=!!item&&start<=Date.now(),timer=false
 show(item?'Edit 50× window':'Plan Super Rent Boost',`
 <div class="segments eventMode"><button type="button" id="byDate">Date & time</button><button type="button" id="byTimer">${ending?'Ends in':'Game countdown'}</button></div>
 <div id="relativeEvent">
 ${item?'':'<label class="check"><input type="checkbox" name="liveNow">Event already started</label><label id="liveStart" hidden>Started at<input type="datetime-local" name="started" step="1" required value="'+readingTime(Date.now())+'"><small>Set the actual start to include earlier ads.</small></label>'}
 ${ending?'<p>Started · '+eventDate(start)+'</p>':''}
 ${eventTimerFields(ending)}
 <details class="fold" id="eventDuration" ${ending?'hidden':end?'open':''}><summary>Add a known duration (optional)</summary><label>Event duration in hours<input name="duration" type="number" min="0.01" step="any" placeholder="Leave blank if unknown" value="${end?(end-start)/HOUR:''}"></label>
 <div class="lengthOptions">${[24,32,48].map(h=>'<button class="soft" type="button" data-hours="'+h+'">'+h+'h</button>').join('')}</div></details>
 </div>
 <div id="exactEvent"><label>Start date and time<input required type="datetime-local" step="1" name="start" value="${readingTime(start)}"></label><label>End date and time (optional)<input type="datetime-local" step="1" name="end" value="${end?readingTime(end):''}"></label></div>
 <div class="eventPreview" id="eventPreview" aria-live="polite"></div>
 <div id="eventGoal"><label>Hours you plan to boost<input required type="number" min="0" name="hours" step="any" value="${item?.hours??+boostStats().h.toFixed(2)}"></label><small>Zero skips the target. Only time covered by logged ads earns 50×.</small></div><p id="eventWarn" class="loss" role="alert"></p>`+(item?button('removeEvent:'+i,'Delete planned event','loss'):''),'Save event',d=>{
 const {start,end}=times(),e={start,end,hours:end===null?null:+d.hours}
 if(timer&&!Number.isFinite(ending?end:start))return warn('eventWarn','Check the countdown. Try 3H 26M 4S.')
 return saveEvent(i,e)
 })
 const form=modal.querySelector('form'),f=form.elements
 function times(){
 if(!timer)return {start:eventLocalTime(f.start.value,start),end:f.end.value?eventLocalTime(f.end.value,end):null}
 const at=eventTimerAt(f.timerText.value,f.seen.value,ending)
 if(ending)return {start:item?start:+new Date(f.started.value),end:at}
 return {start:at,end:f.duration.value?at+Math.round(+f.duration.value*HOUR):null}
 }
 function preview(){
 if(!item){
 ending=f.liveNow.checked
 $('liveStart').hidden=!ending
 f.started.disabled=!ending||!timer
 $('eventDuration').hidden=ending
 f.duration.disabled=ending||!timer
 $('timerLabel').textContent=ending?'Event ends in':'Event begins in'
 $('timerHelp').textContent=ending?'Enter the remaining time shown in the game.':'Save the start alone or add a known duration below.'
 f.timerText.placeholder=ending?'1D 4H 25M 4S':'6D 3H 26M 4S'
 }
 $('eventWarn').textContent=''
 const {start,end}=times()
 $('eventGoal').hidden=!(end>start)
 f.hours.disabled=!(end>start)
 if(end>start&&!f.hours.dataset.custom){
 const duration=(end-start)/HOUR
 f.hours.value=item?.hours!=null?Math.min(item.hours,duration):Math.min(+boostStats().h.toFixed(2),Math.floor(duration*100)/100)
 }
 $('eventPreview').textContent=!Number.isFinite(start)?(!timer?'Choose a valid local start.':f.timerText.value?'Check the timer and capture time.':'Enter a timer to see the local start time.'):'Starts · '+eventDate(start)+'\n'+(end>start?'Ends · '+eventDate(end):end===null?'Automatic 50× for up to '+assumedEventHours+'h (estimated). Add the end when known.':ending&&timer?'Enter the remaining time.':'End must be after the start.')
 }
 function mode(relative){
 if(timer&&!relative){
 const {start,end}=times()
 if(Number.isFinite(start)&&(!ending||Number.isFinite(end))){
 f.start.value=readingTime(start)
 f.end.value=end>start?readingTime(end):''
 }
 }
 timer=relative
 setEventMode(timer)
 preview()
 }
 $('byTimer').onclick=()=>mode(true)
 $('byDate').onclick=()=>mode(false)
 $('resetClock').onclick=()=>{f.seen.value=readingTime(Date.now());preview()}
 form.querySelectorAll('[data-hours]').forEach(b=>b.onclick=()=>{f.duration.value=b.dataset.hours;preview()})
 form.oninput=e=>{
 if(e.target===f.hours)f.hours.dataset.custom='1'
 if(e.target===f.liveNow)f.timerText.value=''
 preview()
 }
 mode(timer)
}
function eventStats(e,now){
 const duration=(e.end-e.start)/HOUR,elapsed=Math.max(0,Math.min(e.end,now)-e.start)/HOUR
 const intervals=boostStats(now).intervals
 const {total}=elapsed?overlapTotals(intervals,e.start,Math.min(now,e.end)):{total:0}
 const logged=total/HOUR
 const future=duration-elapsed
 const possible=logged+future,need=Math.max(0,e.hours-logged)
 const missed=elapsed-logged,rate=annual(0,0,0,0)/8760
 const missedRent=rate*49*missed
 return {duration,elapsed,logged,possible,need,missed,rate,missedRent}
}
function eventCountdown(e,now){
 return '<span data-event-start="'+e.start+'" data-event-end="'+e.end+'">'+eventClock(e.start,e.end,now)+'</span>'
}
function eventShortcut(now=Date.now()){
 const {next,live}=boostStats(now)
 const when=next?'<b>'+eventCountdown(next,now)+'</b>':''
 const title=!next?'No 50× boosts scheduled':!live?'50× boost · '+clockLabel(next.start):
  '50× live · '+(next.estimated?'Est. end ':'Ends ')+clockLabel(next.end)
 return '<div class="eventShortcut">'+button('report:2',icon('calendar')+'<span>Upcoming events<small>'+title+'</small></span>'+when+'<i>›</i>','eventJump')+
  (!next?button('addEvent','+ Plan event','soft'):'')+'</div>'
}
function eventDurationLabel(hours){
 return stackLength(Math.round(hours*HOUR))
}
function eventPlanner(){
 const now=Date.now(),{windows,active,intervals,live,next}=boostStats(now)
 const upcoming=windows.filter(e=>e.end>now),pastEvents=windows.filter(e=>e.end<=now).reverse()
 const renderEvent=e=>{
 const {duration,elapsed,logged,possible,need,missed,rate,missedRent}=eventStats(e,now),past=e.end<=now
 const current=e===live,target=Math.min(e.hours||duration,possible)
 const covered=past?0:overlapTotals(intervals,Math.max(now,e.start),e.end).total/HOUR
 const extra=Math.max(0,Math.min(need,duration-elapsed)-covered)
 const goal=e.hours&&!past?'<p>'+(need>0?(possible<e.hours?'Target out of reach. Up to '+prettyH(possible)+' possible. ':'')+(extra?'About '+Math.ceil(extra)+' more one-hour ads needed.':'Your queue covers the remaining target.'):'Target met.')+'</p>':''
 const estimate=e.estimated?'<p>'+(current?'Confirm the end in Atlas Earth. ':past?'':'Start saved. ')+'Using an estimated '+prettyH(duration)+' window until you enter the end time.</p>':''
 return card(past?'Finished':current?'Live window':'Upcoming',
 '<div class="eventPreview"><b>'+eventCountdown(e,now)+'</b>Starts · '+eventDate(e.start)+'\n'+(e.estimated?'Estimated end':'Ends')+' · '+eventDate(e.end)+
 button('eventEnd:'+e.i,e.estimated?'Add end date':'Edit end date','soft eventEndAction')+'</div>'+estimate+
 (current?'<p><b>'+(active?'Earning 50× · <span data-timer>'+boostTime(active,now)+'</span> left in stack':'No active boost')+'</b></p><div class="dialActions">'+logAdButton(active,now)+button('boostHistory','Boost history')+'</div>':'')+
 row(e.hours?'50× logged / target':'50× logged',(current?'<span id="liveEventLogged">'+eventDurationLabel(logged)+'</span>':eventDurationLabel(logged))+(e.hours?' / '+eventDurationLabel(e.hours):''))+bar(logged,e.hours||duration)+
 (!past?row('50× time queued',current?'<span id="liveEventQueued">'+eventDurationLabel(covered)+'</span>':eventDurationLabel(covered)):'')+goal+
 row('Full window at 50×',rentAmount(duration*rate*50))+
 row('Earned at 50× (est.)',rentAmount(logged*rate*50))+
 (!past&&e.hours?row('Reachable target at 50×',rentAmount(target*rate*50)):'')+
 row('Earned above regular boost',rentAmount(logged*rate*(50-rates[tier(owned())])))+
 (elapsed?row('Elapsed without a boost',eventDurationLabel(missed))+row('Estimated missed uplift',rentAmount(missedRent)):'')+
 (!current?button('boostHistory','Boost history','soft wide'):''),
 button('editEvent:'+e.i,'Edit event'))
 }
 const heading=live?'50× boost in progress':next?'Next boost · '+clockLabel(next.start):'No upcoming events yet'
 return reportHero('Super Rent Boost',heading,'Save the countdown or local dates from Atlas Earth. Your logged boosts switch to 50× automatically for the event.',button('addEvent','+ Plan event','soft'))+
 '<div class="grid equal">'+upcoming.map(renderEvent).join('')+card('How to track events','<p>Watch ads in the game and log them as usual. Even time already stacked switches to 50× when the event starts. Your regular tier resumes when it ends.</p><p>If you only know the start, we estimate '+assumedEventHours+' hours or stop at the next event, whichever comes first. Choose Add end date to enter the game countdown or the exact end time.</p><small>Event estimates use current holdings and passport. Reminders work while ParcelPilot is open.</small>'+button('alerts','Reminder settings','wide'))+
 '</div>'+(pastEvents.length?'<details class="fold pastEvents"><summary>Past events ('+pastEvents.length+')</summary><div class="grid equal">'+pastEvents.map(renderEvent).join('')+'</div></details>':'')
}
function openReport(i){
 if(modal.open)modal.close()
 reportTab=i;page=11;render(true,false,false)
}
