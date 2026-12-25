'use strict';
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US'),money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'}),delta=n=>`<b class="${n<0?'loss':'gain'}">${n>0?'+':''}${money(n)}</b>`
const limits=[150,220,290,365,435,545,625,730,875,1100,1500,Infinity],rates=[30,20,15,12,10,8,7,6,5,4,3,2],levels=[1,11,31,61,101]
const tier=n=>limits.findIndex(x=>n<=x),bonus=b=>levels.filter(x=>x<=b).length*5
const names=['Common','Rare','Epic','Legendary'],colors=['#68edb3','#61adff','#bb8aff','#ffc164']
const counts=()=>[s.c,s.r,s.e,s.l],owned=()=>counts().reduce((a,b)=>a+b)
function rentYear(a,add,badges,h,event){
 const base=(11*a.c+16*a.r+22*a.e+44*a.l+15.8*add)*1e-10
 const hours=h*365,special=Math.min(hours,event*12)
 return base*3600*(1+bonus(a.b+badges)/100)*(8760-hours+(hours-special)*rates[tier(a.c+a.r+a.e+a.l+add)]+special*50)
}
function annual(add=0,badges=0,h,event){
 if(h==null||event==null){const x=boostStats();h??=x.h;event??=x.event}
 return rentYear(s,add,badges,h,event)
}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const today=()=>{let d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const defaults={forecastSource:'logged',goal:0,target:30,period:2,cost:storeDefaults[2][0],pack:storeDefaults[2][2],horizon:5,mode:0,logs:[],baseline:0,theme:'Auto',motion:true}
const make=name=>({...defaults,name,investments:[],c:0,r:0,e:0,l:0,b:0,ab:0,d:0,cash:0,total:0,h:20,srb:64,daily:0,logs:[]})
let db={active:0,users:[make('Player 1')]},page=0
let storageBlocked=false
try{
 const raw=localStorage.getItem('parcelpilot-2')
 if(raw!==null){
 const saved=JSON.parse(raw)
 if(!Number.isInteger(saved?.active)||!Array.isArray(saved.users)||!saved.users[saved.active]||saved.users.some(u=>typeof u?.name!=='string'||!Array.isArray(u.logs)))throw Error('Unreadable profile')
 db=saved
 }else Object.assign(db.users[0],JSON.parse(localStorage.getItem('pilot-v1')))
}catch{storageBlocked=true}
let s=db.users[db.active]
const tabs=['Overview','Goal planner','Purchase lab','Purchases','Boost tiers','Withdrawals','AB income','Activity','Performance','Daily check-in','Monthly challenges','Reports'],periods=['Day','Week','Month','Year']
const button=(act,text,cls='quiet')=>`<button class="${cls}" data-act="${act}">${text}</button>`
const row=(a,b)=>`<div class="row"><span>${a}</span><strong>${b}</strong></div>`
const bar=(n,m)=>`<div class="track"><div style="width:${Math.max(0,Math.min(100,m?n*100/m:0))}%"></div></div>`
const card=(title,body,link='',cl='')=>`<article class="${cl}"><div class="head"><h2>${title}</h2>${link}</div>${body}</article>`
const segments=(k,items,v=s[k])=>`<div class="segments">${items.map((a,i)=>button(k+':'+i,a,i===v?'selected':'')).join('')}</div>`
const input=(k,label,max=1e7,step=1,min=0)=>`<input type="number" aria-label="${label}" data-field="${k}" min="${min}" max="${max}" step="${step}" required value="${s[k]}">`
const field=(k,l,...rest)=>`<label>${l}${input(k,l,...rest)}</label>`
const select=(k,l,opts)=>`<label>${l}<select data-field="${k}">${opts.map((o,i)=>`<option value="${i}" ${s[k]===i?'selected':''}>${o}</option>`).join('')}</select></label>`
function save(){
 captureRate()
 try{if(storageBlocked)throw Error();driveSync.beforeSave();localStorage.setItem('parcelpilot-2',JSON.stringify(db));driveSync.saved();queueBackup();document.body.classList.remove('saveFailed');$('status').innerHTML=icon('check')+' Saved locally'}catch{document.body.classList.add('saveFailed');$('status').removeAttribute('aria-label');$('status').textContent=storageBlocked?'Cannot load saved data · Read only':'Not saved · Export in Settings'}
}
const dayNo=date=>Date.parse(date+'T00:00:00Z')/86400000
const shortDate=date=>new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
function pace(){
 const list=s.checks||[],last=list.at(-1)
 if(list.length<2)return {list,last,days:0}
 // Include the nearest earlier reading when a gap spans the entire window.
 const cutoff=dayNo(last.date)-[7,30,Infinity][s.windowIndex||0]
 let first=list.findIndex(x=>dayNo(x.date)>=cutoff)
 first=Math.min(first,list.length-2)
 const data=list.slice(first),start=data[0],days=last.at>start.at?(last.at-start.at)/DAY:dayNo(last.date)-dayNo(start.date)
 // Use actual capture boundaries for timed records. Legacy date-only entries
 // use the prior end-of-day convention until a timestamp is available.
 const within=r=>r.at&&start.at&&last.at?r.at>start.at&&r.at<=last.at:r.date>start.date&&r.date<=last.date
 const bought=sum(s.logs.filter(within),r=>r.ab)
 const credits=sum(s.converted.filter(within),r=>r.ab)
 const byDate=new Map(data.slice(1).map(x=>[x.date,x.used]))
 const costs=new Map()
 for(const x of s.assets)if(within(x))costs.set(x.date,(costs.get(x.date)||0)+x.cost)
 for(const [day,cost] of costs)byDate.set(day,Math.max(cost,byDate.get(day)||0))
 const used=sum([...byDate.values()],x=>x)
 const diff=last.balance-start.balance
 return {list,last,days,data,bought:bought+credits,used,diff,rate:(diff+used-bought-credits)/days}
}
function forecast(need){
 const {rate}=earnedPace()
 if(!rate&&!pace().days)return 'Need two dates'
 if(rate<=0)return 'No positive pace yet'
 const d=Math.ceil(need/rate)
 return fmt(d)+' day'+(d===1?'':'s')
}
function tracker(){
 const {list,last,days,data,bought,used,diff,rate}=pace()
 let html=`<div class="reading"><span>Current wallet<strong>${fmt(s.ab)} AB</strong></span>${button('checkin',last?.date===today()?'Update today':'Check in','primary')}</div>`
 if(!days)html+='<p>'+(last?'First balance saved · '+shortDate(last.date)+'. Add another date to see your daily average and goal estimate.':'Enter your balance at the end of the day. Two different dates are enough to calculate your pace, even if you skip days.')+'</p>'
 else{
 const lo=Math.min(...data.map(x=>x.balance)),hi=Math.max(...data.map(x=>x.balance))
 const pts=data.map(x=>[6+288*(dayNo(x.date)-dayNo(data[0].date))/(dayNo(last.date)-dayNo(data[0].date)),hi===lo?36:64-55*(x.balance-lo)/(hi-lo)])
 html+=segments('windowIndex',['7 days','30 days','All time'],s.windowIndex||0)+
 `<strong class="pace">${rate<0?'Check balance history':fmt(+rate.toFixed(2))+' AB/day'}</strong><small>Estimated from ${days<1?prettyH(days*24):fmt(+days.toFixed(2))+' elapsed days'} · ${data.length} balances</small>
 <svg class="trend" viewBox="0 0 300 75" role="img" aria-label="Wallet balances, ${fmt(data[0].balance)} to ${fmt(last.balance)} Bucks"><polygon points="6,74 ${pts.join(' ')} 294,74" fill="currentColor" opacity=".08"/><polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.5" fill="currentColor"><title>${shortDate(data[i].date)} · ${fmt(data[i].balance)} AB</title></circle>`).join('')}</svg>
 <div class="head"><small>${shortDate(data[0].date)}</small><small>${shortDate(last.date)}</small></div>
 <details><summary>How the pace is calculated</summary>${row('Change in balance',fmt(diff)+' AB')}${row('Plus spending',fmt(used)+' AB')}${row('Minus purchased & converted AB',fmt(bought)+' AB')}<p>Divided by elapsed days through your latest check-in. If only one date falls in the window, the previous reading is included. The forecast assumes you save at this pace without further spending.</p></details>`
 if(rate<=0)html+='<p>Check for missing spending or purchases. A positive pace is needed for a forecast.</p>'
 }
 return card('Daily balances',html+button('page:6',fmt(incomeTotal(30))+' AB logged · last 30 days','soft wide'),list.length?button('history','History ('+list.length+')'):button('past','Past date'))
}
function passportProgress(){
 const next=levels.find(v=>v>s.b)
 return '<div class="passport">'+row('Passport bonus','+'+bonus(s.b)+'%')+(next?bar(s.b,next)+'<small>'+fmt(next-s.b)+' more badge'+(next-s.b===1?'':'s')+' for +'+(bonus(s.b)+5)+'% · '+fmt((next-s.b)*200)+' AB</small>':'<small>Highest passport level reached</small>')+'</div>'
}
function overview(){
 const g=objective(),t=tier(owned())
 const rent=rentForecast()
 return dailyLinks()+`<div class="grid homeGrid"><article class="hero"><div class="stars"></div>${island()}<div class="heroText"><div class="heroLabel">Estimated rent · logged boosts</div><div class="big" aria-live="polite" id="amount">${rent.amount}</div>${segments('period',periods)}<div class="rentSplit"><span>Without boosts <strong>${rent.base}</strong></span><span>From boosts <strong>+${rent.gain}</strong></span></div><div class="boostline">${button('boostHistory',icon('bolt')+'Logged · '+rent.hours+'/day ›','heroBoost')} ${rates[t]}× tier · +${bonus(s.b)}% passport${rent.event==='0h'?'':' · '+rent.event+' at 50×/mo'}</div></div></article>
 ${goalPanel(true)}
 ${boostPanel()}
 ${rentCard()}
 ${card('My parcels',`<div class="tiles">${counts().map((v,i)=>`<div class="tile t${i}"><svg class="plot" viewBox="-60 -55 120 105" aria-hidden="true">${tile(i)}</svg><b>${names[i]}</b><small>${(v*100/(owned()||1)).toFixed(1)}%</small><div class="stepper">${button('minus:'+i,'−')}${input('crel'[i],names[i])}${button('plus:'+i,'+')}</div></div>`).join('')}</div><div class="mix">${counts().map((v,i)=>`<div style="width:${v*100/(owned()||1)}%;background:${colors[i]}"></div>`).join('')}</div><div class="head tierNote"><span>${isFinite(g.cap)?g.left+' more parcels to the '+rates[t]+'× cap':'Final 2× tier'}</span><div>${button('plotLab','Plot Lab','soft')}${button('page:4','View tiers')}</div></div>`,`<span>${button('parcels','+ Log purchase')}<span class="tag">${fmt(owned())} total</span></span>`)}
 ${card('Wallet', [['coin','Atlas Bucks','ab'],['diamond','Diamonds','d'],['badge','Passport badges','b']].map(([ic,l,k])=>`<label class="wallet">${icon(ic)}${l}${input(k,l,k==='ab'?1e8:1e7)}</label>`).join('')+passportProgress(),'<span>'+button('checkin','Check in')+'</span>','walletCard')}
 ${summaryCard()}</div>`
}
function slider(k,l,max,step,val=s[k]){return `<label class="slider">${row(l,val+'h')}<input type="range" aria-label="${l}" data-field="${k}" max="${max}" step="${step}" value="${val}"></label>`}
function returnStrip(a,b,c,d){
 return '<div class="returnStrip"><div><small>'+a+'</small>'+delta(b)+'</div><div><small>'+c+'</small>'+delta(d)+'</div></div>'
}
function horizonPicker(){
 return '<div class="term">Compare returns over</div>'+segments('horizon',['1 year','3 years','5 years','10 years'],[1,3,5,10].indexOf(s.horizon))
}
function lab(){
 if(s.plotTab)return plotLab()
 if(s.memberTab)return membershipPage()
 const {h,event}=labSchedule('lab')
 const sim=(p=0,b=0)=>annual(p,b,h,event)
 const controls=estimatePicker('lab')

 const max=Math.floor(s.pack/100)
 const choices=[buyForGoal(s.pack,h,event),[max,0],[0,Math.floor(max/2)]],labels=[s.focus?'Match my goal':'Best annual rent','Parcels only','Badges only','Custom split']
 let [p,b]=choices[s.mode]||[s.plots||0,s.stamps||0],remain=s.pack-p*100-b*200
 const gain=sim(p,b)-sim()
 const horizon=horizonPicker()
 const settings=card('Buck pack simulator',storeCompare()+'<div class="pair">'+field('cost','Pack price ($)',1e6,.01,.01)+field('pack','Atlas Bucks',1e7,1,1)+'</div>'+(remain<0?'':returnStrip('Extra rent / year',gain,'Net after '+s.horizon+(s.horizon===1?' year':' years'),gain*s.horizon-s.cost))+select('mode','How to use the Bucks',labels)+(s.mode===3?'<div class="pair">'+field('plots','Parcels')+field('stamps','Badges')+'</div>':'')+'<small>Uses this pack only. Your wallet stays separate.</small>'+controls+horizon,charm('pack'))
 const advice=recommendation({p,b,before:sim(),after:sim(p,b),h,event,remaining:remain,net:gain*s.horizon-s.cost})
 const payback=remain<0?'':card('Break-even estimate',paybackChart(gain)+labGoal(p,b,sim(p,b)),'<span class="tag">'+(gain>0?(s.cost/gain<1?Math.ceil(12*s.cost/gain)+' months':(s.cost/gain).toFixed(1)+' years'):'No payback')+'</span>')
 return '<div class="labFlow">'+settings+'<div>'+advice+(remain<0?'':allocationGuide(s.pack,p,b,h,event)+'<div class="recordPack">Already bought it? '+button('packlog','Log & track purchase','soft')+'</div>')+payback+(remain<0?'':opportunity(gain,s.pack-remain))+'</div></div>'+rentPreview({before:sim(),after:sim(p,b),p,b,h,event,remaining:remain})

}
function tiers(){
 const n=owned(),t=tier(n),cap=limits[t],left=cap-n
 const span=i=>fmt(i?limits[i-1]+1:1)+(isFinite(limits[i])?'–'+fmt(limits[i]):'+')
 const recovery=Number.isFinite(cap)?plotEstimate(0,Date.now(),2).recovery:null
 const compare=(q,label)=>button('compareTier:'+q,label,'tierChoice')
 const step=(q,label)=>compare(q,'<span>'+label+'<small>'+fmt(n+q)+' parcels · '+rates[tier(n+q)]+'×</small></span><span>'+delta(annual(q)-annual())+'<small>per year ›</small></span>')
 return `<article class="tierIntro"><div><div class="eyebrow">U.S. BOOST TIER ${t+1} OF ${limits.length}</div><h3>${fmt(n)} parcels · ${rates[t]}× boost</h3>
 ${isFinite(cap)?bar(n-(limits[t-1]||0),cap-(limits[t-1]||0))+'<p>'+(left?fmt(left)+' more parcels fit in this tier.':'You’re at the tier limit.')+' At '+fmt(cap+1)+' parcels the boost drops to '+rates[t+1]+'× across all your land.</p>':'<p>Additional parcels keep the 2× rate.</p>'}</div>
 <div><b>Compare in Plot Lab</b><small>Annual change from today · ${prettyH(boostStats().h)}/day</small>
 ${isFinite(cap)&&left?step(left,'Fill this tier'):''}${step(isFinite(cap)?left+1:1,isFinite(cap)?'Enter next tier':'Add one parcel')}
 ${recovery>left+1?step(recovery,'Match tier cap rent'):''}</div></article>
 <article><h2>Parcel count vs. boost rate</h2><p>Regular ad boosts apply to all your parcels. During a Super Rent Boost, every tier earns 50× while boosted.</p>
 <table><thead><tr><th>Parcels</th><th>Ad boost</th><th>Parcels to add</th></tr></thead><tbody>${limits.map((v,i)=>`<tr class="${i===t?'current':''}"><td>${span(i)}${i===t?'<small>'+(n?'Your tier':'First tier')+'</small>':''}</td><td><div class=bar><b>${rates[i]}×</b><div><div style="width:${rates[i]*100/30}%"></div></div></div></td><td>${i<t?'—':i===t?(n?(isFinite(cap)?fmt(left)+' to cap':'No cap'):'1 to start'):fmt(limits[i-1]+1-n)+' to enter'}</td></tr>`).join('')}</tbody></table></article>`
}
const view=$('view'),modal=$('modal')
// Preserve controls while editing so focus, tab order and pointer events survive updates.
function patch(parent,next){
 const old=[...parent.childNodes],fresh=[...next.childNodes]
 fresh.forEach((node,i)=>{
 const el=old[i]
 if(!el){parent.append(node);return}
 if(el.nodeType!==node.nodeType||el.nodeName!==node.nodeName){el.replaceWith(node);return}
 if(node.nodeType===3){if(el.data!==node.data)el.data=node.data;return}
 if(!el.matches('input,select')&&!el.querySelector('input,select')&&el.isEqualNode(node))return
 if(el.matches('input,select')&&el.dataset.field!==node.dataset.field){el.replaceWith(node);return}
 if(el.matches('input,select')){
 if(el.id==='coverageSlider'){el.dataset.ratio=node.dataset.ratio;el.dataset.potential=node.dataset.potential}
 if(el.type==='range'){el.max=node.max;el.step=node.step}
 for(const attr of ['aria-label','aria-valuenow','aria-valuetext'])if(node.hasAttribute(attr))el.setAttribute(attr,node.getAttribute(attr))
 if(el!==document.activeElement)el.value=node.value
 return
 }
 if(el.matches('button')&&el.dataset.act===node.dataset.act&&el.className===node.className){
 for(const a of [...el.attributes])if(!node.hasAttribute(a.name))el.removeAttribute(a.name)
 for(const a of node.attributes)if(el.getAttribute(a.name)!==a.value)el.setAttribute(a.name,a.value)
 patch(el,node);return
 }
 if(el.matches('svg,button')||el.className!==node.className||el.hasAttribute('data-timer')!==node.hasAttribute('data-timer')){el.replaceWith(node);return}
 if(el.id!==node.id||el.dataset.rankId!==node.dataset.rankId||el.dataset.eventStart!==node.dataset.eventStart||el.dataset.eventEnd!==node.dataset.eventEnd){el.replaceWith(node);return}
 if(el.matches('details.pack')&&el.dataset.pack!==node.dataset.pack){el.replaceWith(node);return}
 if(el.style.cssText!==node.style.cssText)el.style.cssText=node.style.cssText
 patch(el,node)
 })
 old.slice(fresh.length).forEach(el=>el.remove())
}
function primaryNav(current,wide=false){
 const section=wide&&current===11&&[2,4,5].includes(reportTab)?reportTab:null
 const active=[3,5,6,7,8].includes(current)?7:[9,11].includes(current)?0:current
 const links=[[0,'Overview'],[1,'My plan'],[7,'Activity'],[10,'Monthly challenges','Challenges'],[2,'Labs'],[4,'Boost tiers','Tiers']]
 return links.map(([i,label,short])=>{
 const text=short?'<span class="navLong">'+label+'</span><span class="navShort">'+short+'</span>':'<span>'+label+'</span>'
 return button('page:'+i,icon(tabs[i===7?3:i])+text,section===null&&active===i?'active':'')
 }).join('')+(wide?[2,4,5].map(i=>button('report:'+i,icon(i===2?'calendar':i===5?'Withdrawals':'stats')+'<span>'+reportTitles[i]+'</span>',section===i?'active':'')).join(''):'')
}
function render(animate=false,inline=false,persist=true){
 if(page!==8&&dash.zoom){dash.zoom=false;document.body.classList.remove('chartOpen')}
 s=db.users[db.active];s.plotQty??=10;memberships();s.boosts??=[];s.income??=[];s.incomeWindow??=1;s.investments??=[];s.payouts??=[];s.payMode??=0;s.payTarget??=10;s.plots??=0;s.stamps??=0;s.srb=Math.min(s.srb,Math.floor(s.h*365/12))
 s.forecastSource??='custom'
 accrue()
 captureRate()
 document.documentElement.dataset.theme=s.theme==="Auto"?(matchMedia("(prefers-color-scheme:dark)").matches?"Dark":"Light"):s.theme;document.documentElement.classList.toggle('still',!s.motion)
 $('player').innerHTML='<b>'+esc(s.name.slice(0,1).toUpperCase())+'</b><span>'+esc(s.name)+'</span>'+icon('down')
 const activity=[3,5,6,7].includes(page)
 const nav=document.querySelector('nav')
 const wide=matchMedia('(min-width:1021px)').matches,navKey=[page,page===11?reportTab:'',wide].join('/')
 if(nav.dataset.page!==navKey){nav.innerHTML=primaryNav(page,wide);nav.dataset.page=navKey}
 document.querySelector('h1').textContent=activity?'Activity':page===1?'My plan':page===2?'Labs':page===11&&[2,4,5].includes(reportTab)?reportTitles[reportTab]:tabs[page]
 document.querySelector('nav .active')?.setAttribute('aria-current','page')
 const top=document.querySelector('header .primary')
 top.dataset.act='log';top.textContent='+ Add activity'
 $('status').setAttribute('aria-label','Backup and restore')
 $('status').title='Backup & restore'
 const sub=page===2?labNavigation():activity?'<div class="subnav">'+[7,3,5,6].map(i=>button('page:'+i,i===7?'All':tabs[i],i===page?'selected':'')).join('')+'</div>':''
 const html=([3,4,5,6,9].includes(page)?forecastLink():'')+(sub||page===10?'<div class="pageTools">'+sub+goalStrip()+'</div>':'')+[overview,planner,lab,ledger,tiers,withdrawalPage,incomePage,activityFeed,insights,dailyHub,seasonPage,reportHome][page]()
 const focusAct=document.activeElement?.dataset.act
 if(inline){let el=document.createElement('div');el.innerHTML=html;patch(view,el)}else view.innerHTML=html
 if(focusAct&&document.activeElement===document.body){
 const same=[...document.querySelectorAll('button[data-act]')].find(b=>b.dataset.act===focusAct)
 same?.focus({preventScroll:true})
 }
 if(animate){window.scrollTo(0,0);document.querySelector('h1').focus({preventScroll:true})}
 if(animate)view.animate?.([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:s.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches?220:0})
 for(const [i,label] of ['Remove one simulated parcel','Add one simulated parcel'].entries())view.querySelectorAll('.plotStepper button')[i]?.setAttribute('aria-label',label)
 view.querySelectorAll('.stepper').forEach((e,i)=>e.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-label',(j?'Add ':'Remove ')+names[i])))
 view.querySelectorAll('.subnav button,.segments button').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('selected')))
 if(persist)save()
 refreshAlerts()
 syncRoute()
 if(page===11&&reportTab===5)queueMicrotask(()=>investments.refresh())
}
for(let b of document.querySelectorAll('.bottom button'))b.innerHTML=icon(b.dataset.act)+'<span>'+b.textContent+'</span>'
modal.addEventListener('close',()=>{if(!modal.open)prevScreens=[]})
function playerForm(add){
 show(add?'Add player':'Rename player',`<label>Player name<input required maxlength="32" name="name" pattern=".*\\S.*" value="${add?'':esc(s.name)}"></label>`,'Save player',d=>{if(add){db.users.push({...make(d.name.trim()),goal:2});db.active=db.users.length-1;page=0}else s.name=d.name.trim()})
}
function record(index=-1,pack=false,club=s.logs[index]?.club,kind=s.logs[index]?.passKind,rewardMonth=null){
 const sub=club===0||club===1
 const r=s.logs[index]||{date:today(),price:kind?(kind==='once'?14.99:9.99):sub?(memberships()[club].active?memberships()[club].activePrice:memberships()[club].price):pack?s.cost:'',ab:sub?0:pack?s.pack:'',note:kind?'Season Pass · '+kind:sub?clubNames[club]:pack?(offers().find(v=>v[0]===s.cost&&v[2]===s.pack)?'Browser pack':offers().find(v=>v[0]===s.cost&&v[1]===s.pack)?'In-app pack':''):''}
 const legacyPass=club===1&&index>=0&&!kind
 const coverage=legacyPass?'<label>Pass type<select name="passType"><option value="">Unassigned</option><option value="once">One month</option><option value="monthly">Recurring</option></select></label><label>Reward month<input name="season" type="month" value="'+r.date.slice(0,7)+'"></label><small>For recurring purchases, verify the covered month in your receipt.</small>':kind?'<label>Reward month<input type="month" required name="season" value="'+(r.season||rewardMonth||monthKey(kind==='once'?0:1))+'"></label><small>Enter only premium Bucks actually claimed. Leave at zero until collected.</small>':''
 show(sub?clubNames[club]+' payment':index<0?'Log purchase':'Edit purchase',coverage+`<label>Date<input type="date" required max="${today()}" name="date" value="${r.date}"></label><div class="pair"><label>Amount paid ($)<input required type="number" step=".01" min=".01" max="1000000" name="price" value="${r.price}"></label><label>${sub?'Extra AB claimed':'Bucks received'}<input required type="number" min="0" max="10000000" name="ab" value="${r.ab}"></label></div><label>Note (optional)<input maxlength="80" name="note" value="${esc(r.note)}"></label>${index<0?'<label class="check"><input type="checkbox" name="credit">Add these Bucks to my wallet</label>':'<p>Edits and deletions only change the spending log. Adjust the wallet separately.</p>'+button('delete:'+index,'Delete entry','loss')}<div id="planPreview" class="impact"></div><p>Save the plan, then log what you actually bought under Purchases. ${index<0&&pack?'Changing the AB amount recalculates the plan for your goal.':''}</p><p class="loss" id="packWarn"></p>`,'Save purchase',d=>{
 let item={date:d.date,at:index>=0&&r.date===d.date?r.at:d.date===today()?Date.now():undefined,price:+d.price,ab:+d.ab,note:d.note.trim()};if(sub)item.club=club
 const passType=kind||(legacyPass&&d.passType)
 if(passType){
 if(!seasonValid(d.season)||s.logs.some((v,z)=>z!==index&&v.season===d.season))return warn('packWarn','Check the reward month. Edit an existing payment if already logged.')
 item.season=d.season;item.passKind=passType
 }
 if(index>=0){
 const linked=s.assets.filter(r=>r.source===index)
 if(sum(linked,r=>r.cost)>item.ab||linked.some(r=>r.date<item.date))return warn('packWarn','Check linked purchases. Their dates and total cost must fit this pack.')
 }
 item.plan=(passType&&r.ab!==item.ab?null:r.plan)||savedPlan(!kind&&sub&&index<0&&!item.ab?memberships()[club].ab:item.ab,club,pack&&item.ab===s.pack)
 if(d.credit&&s.ab+item.ab>1e8)return warn("packWarn","Wallet limit exceeded.")
 if(index<0)s.logs.push(item);else s.logs[index]=item
 if(d.credit)s.ab+=item.ab;page=3
 })
 const field=modal.querySelector('[name=ab]')
 const preview=()=>{
 const amount=+field.value
 if(!field.validity.valid){$('planPreview').textContent='Check the AB amount.';return}
 const q=((kind||legacyPass)&&r.ab!==amount?null:r.plan)||savedPlan(!kind&&sub&&index<0&&!amount?memberships()[club].ab:amount,club,pack&&amount===s.pack)
 $('planPreview').innerHTML='<small>'+(r.plan?'Saved plan':index>=0?'New baseline from today’s holdings':'Plan to track')+' · '+fmt(q.ab)+' AB</small><b>'+splitText(q.p,q.b)+'</b><small>'+money(q.gain)+'/yr estimated from assets</small>'
 }
 field.oninput=preview;preview()
}
function act(a,j,stamp){
 let i=Number(j),k='crel'[i]
 accrue()
 if(a.startsWith('invest'))return investments.action(a,i,stamp)
 if(a==='storePick'){const r=offers()[Math.floor(i/2)];s.cost=r[0];s.pack=r[1+i%2];render();return}
 if(a.startsWith('dash')||a==='ringPick')return dashAction(a,j)
 if(a==='hourCell')return
 switch(a){
 case 'duel':return duel(i,Number(stamp)||0)
 case 'fixShot':return rivalForm(i,Number(stamp))
 case 'rival':return rivalForm(i)
 case 'dropRival':return show('Remove tracked player?','<p>Remove '+esc(s.rivals[i].name)+' and all their snapshots from this leaderboard?</p>','Remove',()=>s.rivals.splice(i,1))
 case 'boardSort':boardSort=i;return render(false,false,false)
 case 'boardMode':boardMode=i;return render(false,false,false)
 case 'report':return openReport(i)
 case 'reportMonth':reportMonth=i?Math.min(0,Math.max(-1200,reportMonth+i)):0;render(false,false,false);return
 case 'reportAccuracy':dash.range=5;dash.tab=0;page=8;render(true,false,false);document.querySelector('.accuracyTarget')?.scrollIntoView({block:'center'});return
 case 'addEvent':return eventForm(-1)
 case 'editEvent':return eventForm(i)
 case 'eventEnd':return eventEndForm(i)
 case 'removeEvent':return show('Remove event?','<p>Your ads stay logged. Estimated rent since your last game update and event coverage will be recalculated.</p><p class="loss" id="eventWarn"></p>','Remove',()=>recompute(s.boosts,s.events.filter((_,j)=>i!==j),'eventWarn'))
 case 'alerts':return alertCenter()
 case 'desktop':return toggleDesktop()
 case 'alertGo':modal.close();if(j==='events')return openReport(2);if(j==='challenges')return act('challenges');page=i;render(true);return
 case 'dayPick':selectedDay=j;render(false,true,false);return
 case 'inspectDay':return
 case 'showLines':toggleLine(j);break
 case 'insightMetric':toggleLine(i);break
 case 'removeReading':return show('Remove reading?','<p>Remove this point from analytics? Live balances stay unchanged.</p>','Remove',()=>{s.readings=s.readings.filter(r=>r.at!==i)})
 case 'income':return incomeEntry()
 case 'editIncome':return incomeEntry(i)
 case 'incomeWindow':s.incomeWindow=i;break
 case 'dropIncome':return show('Remove income?','<p>This reverses the original wallet credit if applied.</p><p id="incomeWarn" class="loss"></p>','Delete',()=>changeIncome(i,null))
 case 'labPeriod':s.labPeriod=i;break
 case 'compareTier':s.plotQty=i;s.plotOverride=false;s.plotPeriod=3;
 case 'plotLab':page=2;s.plotTab=true;s.memberTab=false;window.scrollTo(0,0);break
 case 'override':toggleOverride(j);break
 case 'plotPeriod':s.plotPeriod=i;break
 case 'plotQty':s.plotQty=i;break
 case 'labTab':s.plotTab=i===2;s.memberTab=i===1;if(page!==2){page=2;render(true);return}break
 case 'storeEdit':return editOffers()
 case 'storeReset':delete s.offers;modal.close();break
 case 'challenges':modal.close();page=10;render(true,false,false);return
 case 'seasonEdit':return progressForm(j)
 case 'seasonIncome':return incomeEntry(-1,6)
 case 'seasonPay':return record(-1,false,1,j==='current'?'monthly':j,j==='current'?monthKey():null)
 case 'seasonToggle':{
 const c=memberships()[1]
 return show('Recurring Season Pass',c.active?'<p>Stop including future fees in forecasts? This does not cancel billing in Atlas Earth.</p>':'<label>First covered month<select name="start">'+[monthKey(1),monthKey()].map(k=>'<option value="'+k+'">'+monthName(k)+'</option>').join('')+'</select></label><p>Only select this month if you already have recurring access. This tracks $9.99/month in projected costs. Record payments separately.</p>',c.active?'Mark inactive':'Mark active',d=>{
 c.active=!c.active
 if(c.active){c.activePrice=c.price=9.99;s.seasonStart=d.start}
 else delete s.seasonStart
 })
 }
 case 'membership':modal.close();s.plotTab=false;s.memberTab=true;page=2;window.scrollTo(0,0);break
 case 'charge':return record(-1,false,i)
 case 'memberToggle':{const plan=memberships()[i];plan.active=!plan.active;if(plan.active)plan.activePrice=plan.price;break}
 case 'cancelReading':delete s.nextReading;modal.close();render();toast('Scheduled update canceled');return
 case 'planDays':s.planDays=[0,7,30,90][i];break
 case 'log':return activityPicker()
 case 'bestSplit':{
 const {h,event}=labSchedule('lab')
 ;[s.plots,s.stamps]=buyForGoal(s.pack,h,event,0,0,true)
 s.mode=3;break}
 case 'rentRates':return show('Live rent rates','<div id="rateDetail">'+rentBreakdown()+'</div>')
 case 'boostDetails':return boostDetails()
 case 'stackAd':return stackAd()
 case 'boost':return boostForm(j===undefined?-1:i)
 case 'boostHistory':return boostHistory()
 case 'useLogged':s.forecastSource='logged';toast('Plan now uses logged boosts');break
 case 'dropBoost':return show('Remove boost?','<p>This recalculates estimated rent from your latest update.</p><p class="loss" id="boostError"></p>','Remove',()=>recompute(s.boosts.filter((r,n)=>n!==i)))
 case 'link':return assetForm(-1,i)
 case 'newAsset':return assetForm(-1,-1,null,page===1?'parcel':'mixed')
 case 'parcels':return assetForm(-1,-1,null,'parcel')
 case 'badges':return assetForm(-1,-1,null,'badge')
 case 'asset':return assetForm(i)
 case 'removeAsset':return show('Remove purchase?','<p>This reverses any holdings and AB adjustments made by this record. Lifetime rent stays unchanged.</p><p class="loss" id="assetWarn"></p>','Remove',()=>changeAsset(i,null))
 case 'convert':return openRentExchangeForm()
 case 'undoConvert':return show('Remove conversion?','<p>Any rent and Bucks adjustments made by this record will be reversed.</p><p id="undoWarn" class="loss"></p>','Remove',()=>{
 const r=s.converted[i]
 if(r.apply&&s.ab<r.ab)return warn('undoWarn','Not enough Bucks to reverse this entry. Check your wallet.')
 if(r.apply){s.ab-=r.ab;s.cash+=r.amount}
 s.converted.splice(i,1)
 })
 case 'pay':return logPayout()
 case 'verifyCash':s.cashDate=today();break
 case 'paid':s.payouts[i].paid=true;break
 case 'editPay':return logPayout(i)
 case 'deletePay':if(investments.used(i))return show('Linked investments','<p>Remove the linked stock entries in Investments first. This keeps your history tied to the right withdrawal.</p>'+button('report:5','View investments','soft wide'))
 return show('Delete withdrawal?','<p>Remove '+money(s.payouts[i].amount)+' from your history?</p><label class="check"><input type="checkbox" name="restore" '+(s.payouts[i].deducted?'checked':'')+'>Restore this amount to available rent</label>','Delete withdrawal',d=>{if(d.restore)s.cash+=s.payouts[i].amount;investments.unlink(i);s.payouts.splice(i,1)})
 case 'instructions':return show('Redeem in Atlas Earth','<p>Tap the rent ticker in Atlas Earth and choose <b>Redeem Now</b>. Enter at least $5 in whole dollars. Complete phone verification in the game, then choose your payout method.</p><p>Return here to log the request as pending. Mark it received once the payout arrives. Never enter a verification code here.</p><a target="_blank" rel="noopener" href="'+redemption+'">Official redemption guide</a>')
 case 'quick':case 'sync':case 'measured':case 'dailyBalances':return playerStats()
 case 'checkin':return playerStats(j)
 case 'past':return playerStats(new Date((dayNo(today())-1)*86400000).toISOString().slice(0,10))
 case 'history':return show('Balance history',button('past','+ Add a past date','soft wide')+[...s.checks].reverse().map(r=>row(shortDate(r.date)+(r.at?' · '+new Date(r.at).toLocaleTimeString():'')+'<small>'+fmt(r.used)+' AB spent</small>',fmt(r.balance)+' AB '+button('checkin:'+r.date,'Edit'))).join(''))
 case 'removeDay':return show('Delete check-in?','<p>Remove '+shortDate(j)+' from your history? Your wallet will stay unchanged.</p>','Delete',()=>s.checks=s.checks.filter(x=>x.date!==j))
 case 'windowIndex':s.windowIndex=i;break
 case 'wallet':view.querySelector('[data-field=ab]').select();return
 case 'backDialog':return backDialog()
 case 'feedDay':feedDay=feedDay===j?'':j||'';feedLimit=12;break
 case 'feedMore':feedLimit+=12;break
 case 'conversionInfo':return conversionInfo(i)
 case 'minutes':modal.querySelector('[name="minutes"]').value=i;refreshDuration();return
 case 'close':modal.close();return
 case 'page':if(i===7){feedLimit=12;feedDay=''}page=i;window.scrollTo(0,0);break
 case 'plus':case 'minus':s[k]=Math.max(0,Math.min(1e7,s[k]+(a==='plus'?1:-1)));break
 case 'period':s.period=i;break
 case 'horizon':s.horizon=[1,3,5,10][i];break
 case 'players':return playerPicker()
 case 'pick':$('notice').hidden=true;feedDay='';feedLimit=12;db.active=i;modal.close();page=0;break
 case 'add':return playerForm(true)
 case 'rename':return playerForm(false)
 case 'planPay':return logPayout(-1,objective().amount)
 case 'planConvert':return openRentExchangeForm(objective().amount)
 case 'planAsset':return assetForm(-1,-1,objective().purchase)
 case 'goal':return goalPicker()
 case 'choose':return setGoal(i)
 case 'packlogBlank':return record()
 case 'packlog':return record(-1,true)
 case 'record':return record(i)
 case 'delete':return show('Delete purchase?','<p>This removes '+money(s.logs[i].price)+' from your spending history. Linked items become unlinked. Wallet balances stay unchanged.</p>','Delete purchase',()=>{s.logs.splice(i,1);for(const r of s.assets)if(r.source===i)r.source=-1;else if(r.source>i)r.source--})
 case 'export':{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,profile:s})],{type:'application/json'}))
 link.download='ParcelPilot-'+s.name.replace(/[^a-z0-9_-]/gi,'_')+'.json'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return
 }
 case 'drive':return driveSync.open()
 case 'backups':return backupSheet()
 case 'import':return restoreSheet()
 case 'allBackup':return downloadAll()
 case 'connectBackup':return connectBackup()
 case 'stopBackup':return stopBackup()
 case 'writeBackup':return writeBackup(true)
 case 'settings':return settingsSheet()
 case 'installApp':return parcelInstall.prompt()
 case 'help':return show('How it works',helpText)
 }
 const navigated=['page','choose','pick','labTab','plotLab','compareTier','membership'].includes(a)
 render(navigated,!navigated,a!=='page')
 if(a==='plus'||a==='minus'){let el=view.querySelector('[data-act="'+a+':'+i+'"]');el.focus({preventScroll:true});el.parentNode.parentNode.classList.add('pop')}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b?.dataset.act==='hourCell'){$('hourInfo').textContent=b.title;return}if(b){e.preventDefault();act(...b.dataset.act.split(':'))}})
function updateField(k,value){
 accrue()
 if(!k)return
 if(k.startsWith('member_')){memberships()[0][k.slice(7)]=value;render(false,true);return}
 if(k==='cash')s.cashDate=today()
 if(/^(lab|sub|plot|season)(H|Event)$/.test(k)){
 const key=k.replace(/(H|Event)$/,'')
 s[key+'H']??=s.h;s[key+'Event']??=s.srb
 s[k]=value;s[key+'Event']=Math.min(s[key+'Event'],Math.floor(s[key+'H']*365/12))
 }else s[k]=value
 render(false,true)
}
view.onchange=e=>{
 if(e.target.dataset.board){
  const key=e.target.dataset.board
  act(key,e.target.value)
  view.querySelector('select[data-board="'+key+'"]')?.focus({preventScroll:true})
  return
 }
 if(e.target.dataset.season){
 const k=monthKey(),level=+e.target.value
 if(seasonTier(k)!==level)(s.seasons??={})[k]={level}
 render();return
 }
 let el=e.target,k=el.dataset.field;if(!k)return
 if(!el.validity.valid){
 el.value=k.startsWith("member_")?memberships()[0][k.slice(7)]:(s[k]??(k==='labH'?boostStats().h:boostStats().event))
 toast('Invalid value · Previous value restored',true);return
 }
 updateField(k,+el.value)
}
view.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()}
view.oninput=e=>{
 if(e.target.id==='coverageSlider')return coveragePreview(e.target)
 let el=e.target;if(el.type==='number'&&el.validity.valid){updateField(el.dataset.field,+el.value);return}if(el.type!=='range')return
 updateField(el.dataset.field,+el.value)

}
const helpCopy=`
<p>Independent U.S. calculator. No account connection. The starting profile uses your screenshots, including 59 badges counted from the slots. Boost hours and pack details are editable examples.</p>
<p>Rent per second in billionths of a dollar is 1.1 common, 1.6 rare, 2.2 epic and 4.4 legendary. New parcels cost 100 AB and use assumed odds of 50%, 30%, 15% and 5% respectively. Actual draws vary.</p>
<p>Save events in Upcoming events and log each ad once. The tracker switches to 50× at the start and back to your tier at the end, even for ads already stacked. Without an ad, rent stays at 1×. Forecast hours include event time. Passport applies throughout. A year is 365 days and a month is 1/12 year.</p>
<p>Passport levels start at 1, 11, 31, 61 and 101 badges. Each adds five percentage points. Purchases assume access to unique badges at 200 AB each. Diamonds are tracked separately because wheel prizes vary.</p>
<p>Purchase estimates assume unchanged play, rates and rules, with no reinvestment, resale, or value assigned to your time. Payback is price divided by extra annual rent. Net ROI subtracts price from extra rent over the comparison period and divides by price. Long-term projections are speculative.</p>
<p>Choose your goal in Overview. Purchases, withdrawals and AB income are under Activity. Compare memberships in Purchase lab. Save 50× dates in Upcoming events. Log ads in Overview. Live rent uses logged boosts and the base rate between them. Custom schedules affect projections only. Logged forecasts average elapsed boost time over up to seven days, counting a partial first day as one day. Custom forecasts use your saved hours. Lab overrides are independent.</p><p>Subscription references · <a href="https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/102-how-can-i-join-atlas-explorer-club-aec-and-what-are-the-perks/">Explorer Club</a> · <a href="https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/187-how-much-does-it-cost-to-participate-in-the-monthly-challenge/">Season Pass</a></p><p>Browser storage can reset when you move the file or clear browsing data. </p>
<p>Online references &nbsp; <a href="https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/31-what-is-parcel-rarity-and-what-does-it-mean/">Rarity</a> · <a href="https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/509-what-are-badges/">Badges</a> · <a href="https://aeresourceguide.com/tier-jump.html">US tiers</a> · <a href="https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/89-what-is-a-super-rent-boost-event/">SRB</a></p>
`
const helpText=helpCopy.replace('Purchase lab','Labs').split('</p>').filter(v=>v.trim()).map((v,i)=>i===0?v+'</p>':'<details class="fold"><summary>'+['','Parcels & rarity','How boosts affect rent','Badges & diamonds','Payback & ROI','Where to start','Membership references','Local storage','Sources'][i]+'</summary>'+v+'</p></details>').join('')
const routes=['overview','plan','packs','purchases','tiers','withdrawals','income','activity','subscriptions','plots','performance','today','challenges']
function syncRoute(){
 const route=page===11?reportRoutes[reportTab]:routes[page===2?(s.plotTab?9:s.memberTab?8:2):page>=8?page+2:page]
 document.title=document.querySelector('h1').textContent+' · ParcelPilot'
 if(location.hash==='#'+route||(!location.hash&&page===0))return
 try{history.pushState(null,'','#'+route)}catch{}
}
function readRoute(){
 const hash=location.hash.slice(1)
 if(reportRoutes.includes(hash)){reportTab=reportRoutes.indexOf(hash);page=11;return}
 const i=routes.indexOf(hash)
 page=i>=10?i-2:i>7?2:Math.max(0,i)
 if(page===2){s.memberTab=i===8;s.plotTab=i===9}
}
window.addEventListener('popstate',()=>{
 if(modal.open)modal.close()
 readRoute();render(true,false,false)
})
matchMedia('(min-width:1021px)').addEventListener('change',()=>render(false,true,false))
$('notify').innerHTML=icon('bell')
 readRoute()
render()
setInterval(()=>{if(document.hidden)accrue();refreshAlerts(true)},10000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAlerts(true)})

setInterval(ticker,1000)
document.addEventListener('visibilitychange',ticker)
window.addEventListener('storage',e=>{
 if(e.key!=='parcelpilot-2'||!e.newValue)return
 try{
 const latest=JSON.parse(e.newValue)
 if(!latest.users?.[latest.active])return
 if(modal.open)modal.close()
 db=latest;s=db.users[db.active];readRoute();render(false,false,false);driveSync.start()
 }catch{}
})

resumeBackup()
driveSync.start()
