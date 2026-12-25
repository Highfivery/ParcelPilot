const YEAR=365*86400000, keys=['c','r','e','l','b'],sum=(a,f)=>a.reduce((v,x)=>v+f(x),0)
const clockLabel=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
const precision=x=>'$'+x.toLocaleString('en-US',{minimumFractionDigits:8,maximumFractionDigits:8})
function accrue(now=Date.now()){
 s.assets??=[];s.converted??=[];s.boosts??=[]
 s.stamp??=now;s.anchor??=s.stamp
 // Upgrade previously accrued estimates once, never the player's last game reading.
 if(s.events?.length&&!s.autoEvents){
 const delta=boostAdjustment(spans(s.boosts,[]),spans(s.boosts))
 s.cash+=delta;s.total+=delta;s.autoEvents=true
 }
 if(s.nextReading&&now>=s.nextReading.at){
 const r=s.nextReading;delete s.nextReading;applyReading(r)
 }
 if(now<=s.stamp)return
 const extra=intervalRent(s.stamp,now,s.rentRates?.at(-1)||snapshot(),boostStats(now).intervals)
 s.total+=extra;s.cash+=extra;s.stamp=now
}
let lastClock=''
function ticker(){
 if(document.hidden)return
 const before=Math.floor(s.cash*100)
 accrue()
 const x=boostStats(),key=[s.anchor,x.active&&x.active.end-Date.now()>(capHours()-1)*HOUR,x.active?.super,x.active?.end,x.live?.start,x.auto,Math.floor(Date.now()/60000)].join()
 let boundary=false
 if(!modal.open)for(const el of view.querySelectorAll('[data-event-start]')){
 const next=eventClock(+el.dataset.eventStart,+el.dataset.eventEnd)
 if(next.split(' ')[0]!==el.textContent.split(' ')[0])boundary=true
 el.textContent=next
 }
 if(x.live&&$('liveEventLogged')&&$('liveEventQueued')){
 const {start,end}=x.live,now=Date.now()
 $('liveEventLogged').textContent=stackLength(overlapTotals(x.intervals,start,Math.min(now,end)).total)
 $('liveEventQueued').textContent=stackLength(overlapTotals(x.intervals,Math.min(now,end),end).total)
 }
 const refresh=key!==lastClock||boundary
 if(modal.open&&$('readingAt')?.dataset.scheduled==='true'&&+new Date($('readingAt').value)<=Date.now())$('readingAt').oninput()
 if(modal.open&&$('endTime')&&modal.querySelector('[name=stack]:checked'))refreshDuration()
 if(modal.open&&$('rateDetail'))$('rateDetail').innerHTML=rentBreakdown()
 if((refresh||before!==Math.floor(s.cash*100))&&!modal.open&&!document.activeElement.matches('input,select')){render(false,true,false);lastClock=key}
 for(let el of document.querySelectorAll('[data-timer]'))el.textContent=x.active?boostTime(x.active):'Boost ended'
 for(let el of document.querySelectorAll('[data-clock]'))el.textContent=remaining(x.active)
 if(x.active&&document.querySelector('[data-earned]')){
 const {earned,future}=sessionIncome(x.active,Date.now())
 for(const el of document.querySelectorAll('[data-earned]'))el.textContent=boostMoney(earned)
 for(const el of document.querySelectorAll('[data-future]'))el.textContent=boostMoney(future)
 }
 for(let el of document.querySelectorAll('[data-live]'))el.textContent=precision(s[el.dataset.live])
}
// Rate comparison keeps the passport bonus in both columns.
function liveRates(now=Date.now()){
 const x=boostStats(now),r=snapshot(),active=x.active
 const base=r.rate*HOUR,mult=active?.super||x.live?50:r.mult
 const boosted=base*mult,current=active?boosted:base
 const label=active?mult+'× '+(active.super?'event':'active'):'1× · No boost'
 return {base,boosted,current,mult,label,active,extra:boosted-base}
}
const rateMoney=v=>'$'+v.toFixed(v&&v<.0001?8:5)
function rentCard(){
 const r=liveRates()
 return card('Live rent',`<div class="rentBalance"><small>Available rent</small><strong data-live="cash">${precision(s.cash)}</strong>
 <small class="nowRate">Now · ${rateMoney(r.current)}/hr</small></div>
 <button type="button" class="rateCompare" data-act="rentRates">
 <span><small>Without boost</small><b>${rateMoney(r.base)}/hr</b></span>
 <span><small>${r.active?'With':'If'} ${r.mult}× boost</small><b>${rateMoney(r.boosted)}/hr</b></span>
 <span class="rateExtra">${icon('bolt')} +${rateMoney(r.extra)}/hr ${r.active?'from boost':'potential'} <em>Details ›</em></span></button>
 <div class="lifetime"><small>Lifetime earned</small><b data-live="total">${precision(s.total)}</b></div>
 ${button('sync','Update from game','soft wide')}<small class="syncNote">${s.nextReading?'Scheduled · '+readingLabel(s.nextReading.at):'Last update · '+readingLabel(s.anchor)}</small>`,'<span class="pulse">'+r.label+'</span>','rentCard')
}
function rentBreakdown(now=Date.now()){
 const r=liveRates(now),v=r.active
 const rateRow=(label,scale,digits)=>'<div class="rateLine"><span>'+label+'</span><b>$'+(r.base*scale).toFixed(digits)+'</b><b>$'+(r.boosted*scale).toFixed(digits)+'</b></div>'
 const left=v?sessionIncome(v,now).future:0
 const normal=v?r.base*(v.end-now)/HOUR:0
 return '<div class="impact"><small>'+r.label+'</small><strong>'+rateMoney(r.current)+' per hour</strong></div>'+
 '<div class="rateLine"><span>Period</span><span>Without</span><span>With '+r.mult+'×</span></div>'+
 rateRow('1 sec',1/3600,10)+rateRow('1 min',1/60,8)+rateRow('1 hour',1,6)+
 '<p>Both rates include your '+bonus(s.b)+'% passport bonus. Each row assumes the same multiplier for that entire period.</p>'+
 (v?'<h3>Until '+endLabel(v.end)+'</h3>'+row('Without boost',rateMoney(normal))+row('With queued boosts',rateMoney(left))+row('Extra rent remaining','<span class="gain">+'+rateMoney(Math.max(0,left-normal))+'</span>')+'<small>Includes rate changes between regular and 50× boosts.</small>':
 '<p>No active boost logged. Your balance earns the base rate until a boost starts.</p>')
}
const liveMoney=k=>`<span data-live="${k}">${precision(s[k])}</span>`
const readingTime=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,19)
const readingLabel=t=>new Date(t).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'medium'})
function applyReading(r){
 logReading(r)
 s.cash=r.cash;s.total=r.total;s.anchor=s.stamp=r.at
 s.cashDate=readingTime(r.at).slice(0,10)
 archiveRates(s.stamp);s.rentRates=[];captureRate()
}
function warn(id,text){$(id).textContent=text;return false}
const percent=(net,cost)=>cost?(net*100/cost).toFixed(1)+'%':'—'
function finance(){
 const p=cashPlan(),spent=sum(s.logs,r=>r.price),reinvested=sum(s.converted,x=>x.amount)
 const cashNet=p.received-spent,value=p.received+p.pending+s.cash
 return {...p,spent,reinvested,cashNet,value,net:value-spent}
}
function summaryCard(){
 const f=finance()
 return card('Investment overview',`<div class="figures">${[['Cash invested',money(f.spent)],['Rent reinvested',money(f.reinvested)],['Cash received',money(f.received)],['Pending',money(f.pending)],['Net cash flow',delta(f.cashNet)],['Cash ROI',percent(f.cashNet,f.spent)]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`+
 memberRow()+row('Estimated net including pending and available rent',delta(f.net))+
 '<details class="fold"><summary>How returns are calculated</summary><small>Cash ROI uses received withdrawals minus cash spent, divided by cash spent. Unpaid rent stays separate. Log all past purchases and payouts for complete totals.</small></details>',button(page===3?'page:5':'page:3',page===3?'View payouts':'See returns'),'full')
}
function investmentRate(a){
 const x=boostStats()
 return rentYear(a,0,0,x.h,x.event)
}
// Attribute each rate change once, in acquisition order. No allocation of gross payouts to individual packs.
function attribution(){
 const state=Object.fromEntries(keys.map(k=>[k,s[k]-sum(s.assets,r=>r[k])]))
 const valid=keys.every(k=>state[k]>=0)
 const packs=s.logs.map(()=>({year:0,earned:0,ab:0,parcels:0,badges:0,items:[]}))
 const events=s.assets.map((r,i)=>({...r,i})).sort((a,b)=>a.at-b.at||a.i-b.i)
 for(const r of events){
 const before=investmentRate(state),base=marginalSnapshot(state)
 keys.slice(0,4).forEach(k=>state[k]+=r[k])
 r.landYear=investmentRate(state)-before
 state.b+=r.b
 r.year=investmentRate(state)-before
 r.earned=linkedRent(r.at,Date.now(),base,marginalSnapshot(state))
 if(r.source>=0){
 const pack=packs[r.source]
 pack.year+=r.year;pack.earned+=r.earned;pack.ab+=r.cost;pack.parcels+=r.c+r.r+r.e+r.l;pack.badges+=r.b;pack.items.push(r)
 }
 }
 return {valid,packs,events}
}
function ledger(){
 const {valid,packs,events}=attribution()
 const invested=sum(s.logs,x=>x.price),gain=sum(packs,x=>x.earned),year=sum(packs,x=>x.year)
 const itemHistory=events.reverse().map(r=>row(assetLabel(r)+'<small>'+shortDate(r.date)+' · '+fmt(r.cost)+' AB · '+(r.source<0?'Wallet':'Pack #'+(r.source+1))+'</small>',(valid?delta(r.year)+'/yr':'—')+(valid&&!r.b&&r.cost&&r.c+r.r+r.e+r.l?button('investLand:'+r.i,'Compare stock'):'')+button('asset:'+r.i,'Edit'))).join('')
 const packHistory=s.logs.map((r,i)=>{
 const p=packs[i],left=r.price-p.earned
 return `<details class="pack fold" data-pack="${i}" ${i===s.logs.length-1?'open':''}><summary><span>#${i+1} · ${esc(r.note||fmt(r.ab)+' AB')}<small>${shortDate(r.date)} · ${fmt(p.ab)} / ${fmt(r.ab)} AB linked</small></span><span>${money(r.price)}<small>${p.ab&&valid?percent(-left,r.price)+' ROI':'Awaiting links'}</small></span></summary><div class="head"><b>Purchase details</b>${button('record:'+i,r.club!=null?'Edit payment':'Edit pack')}</div>
 ${bar(p.ab,r.ab)}
 ${p.ab&&valid?row('Added rent per year',delta(p.year))+row('Estimated extra rent to date',Math.abs(p.earned)<.01?boostMoney(p.earned):delta(p.earned))+row('Estimated ROI to date',percent(-left,r.price))+row('Time left to break even',left<=0?'Recovered':p.year>0?fmt(Math.ceil(left/p.year*365))+' days':'No payback at this rate'):'<p>'+(valid?'Link land or badges bought with this pack to estimate its return.':'Reconcile holdings to calculate returns.')+'</p>'}
 ${packProgress(r,i,p,valid)}</details>`
 }).reverse().join('')
 return `<div class="grid equal"> ${card('Cash purchases',packHistory||'<p>Log a pack, then link the parcels or passport badges it funded.</p>',button('packlogBlank','+ Add pack'),'full')}
 ${summaryCard()}
 ${card('Pack performance',valid?row('Linked spend',fmt(sum(packs,x=>x.ab))+' AB')+row('Added rent per year',delta(year))+row('Added rent to date',delta(gain))+row('All packs · net to date',delta(gain-invested))+row('All packs · ROI to date',percent(gain-invested,invested))+row('Estimated annual return',percent(year,invested))+'<details class="fold"><summary>How pack returns work</summary><p>Annual rates use your current boost forecast. Earnings to date use the base rate plus logged boosts. Unlogged holdings form the starting point. Each pack gets only the rent change from its linked items, including tier drops. Unlinked packs still count toward costs. Payouts never add earnings twice.</p></details>':'<p class="loss">Your logged purchases exceed your holdings. Correct your counts or purchase history first.</p>')}
 ${card('Rent reconciliation',row('Estimated lifetime',liveMoney('total'))+row('Available now',liveMoney('cash'))+row('Withdrawn or pending',money(cashPlan().received+cashPlan().pending))+row('Converted to Bucks',money(finance().reinvested))+row('Unexplained difference',money(s.total-finance().value-finance().reinvested))+'<p>A difference can mean missing past payouts, conversions or outdated balances. We never infer a withdrawal from it.</p>',button('sync','Update'))}

 ${card('Parcels & passport',row('Parcels purchased',fmt(sum(events,x=>x.c+x.r+x.e+x.l)))+row('Badges purchased',fmt(sum(events,x=>x.b)))+row('Atlas Bucks spent',fmt(sum(events,x=>x.cost)))+(itemHistory||'<p>Use your actual rarity counts to track what changed.</p>'),button('newAsset','+ Add purchase'),'full')}
 ${conversionCard()}</div>`
}
const assetLabel=r=>keys.map((k,i)=>r[k]?fmt(r[k])+' '+(names[i]||'badges'):null).filter(Boolean).join(' · ')
const landCount=r=>r.c+r.r+r.e+r.l
function parcelImpact(r,old){
 const before={},after={}
 for(const k of keys){
 before[k]=s[k]-(old?.apply?old[k]:0)-(r.apply?0:r[k])
 after[k]=before[k]+r[k]
 }
 return {valid:keys.every(k=>before[k]>=0),start:landCount(before),end:landCount(after),year:investmentRate(after)-investmentRate(before),wallet:s.ab+(old?.debit?old.cost:0)-(r.debit?r.cost:0)}
}
function parcelStats(days,to=today()){
 const cutoff=dayNo(to)-days+1
 const {events,valid}=attribution()
 const list=events.filter(x=>dayNo(x.date)>=cutoff&&x.date<=to&&landCount(x))
 const byRarity=keys.slice(0,4).map(k=>sum(list,r=>r[k]))
 const count=sum(list,landCount)
 let cost=0,year=0
 for(const r of list){
 // Mixed entries have one cost. Split by standard AB prices, with land acquired first.
 cost+=r.cost*landCount(r)/(landCount(r)+2*r.b)
 year+=r.landYear
 }
 return {list,valid,count,cost,year,byRarity}
}
function parcelStatsCard(days,to=today()){
 const {list,valid,count,cost,year,byRarity}=parcelStats(days,to)
 const mix=byRarity.map((n,i)=>'<div><i style="background:'+colors[i]+'"></i>'+names[i]+' <b>'+fmt(n)+'</b></div>').join('')
 const stats='<div class="parcelTotals">'+[['Parcels bought',fmt(count)],['AB spent',fmt(+cost.toFixed(1))],['Avg. AB / parcel',fmt(+(cost/count||0).toFixed(1))],['Rent change / year',valid?delta(year):'—']].map(([a,b])=>'<div><small>'+a+'</small><strong>'+b+'</strong></div>').join('')+'</div>'
 const history=list.reverse().map(r=>row(shortDate(r.date)+'<small>'+assetLabel(r)+' · '+fmt(r.cost)+' AB'+(r.b?' total':'')+'</small>',(valid?delta(r.landYear)+'/yr':'—')+(valid&&!r.b&&r.cost&&r.c+r.r+r.e+r.l?button('investLand:'+r.i,'Compare stock'):'')+button('asset:'+r.i,'Edit'))).join('')
 return card('Parcel purchases · '+days+' days',count?stats+'<div class="parcelMix">'+mix+'</div><small>'+(valid?'Estimated annual change uses your boost forecast and the tier at each purchase.':'Reconcile logged purchases with your holdings to calculate rent.')+(list.some(r=>r.b)?' Mixed costs are split by standard prices. Parcels are counted before badges.':'')+'</small><details class="fold"><summary>Purchase history ('+list.length+')</summary>'+history+'</details>':'<p>No parcel purchases logged in this period. Log your first purchase to track rarity, AB spent and rent changes.</p>',button('parcels','+ Log purchase','soft'),'full')
}
function parcelInputs(r){
 return '<div class="parcelInputs">'+keys.slice(0,4).map((k,i)=>`<div><button type="button" data-rare="${k}" aria-label="Add one ${names[i]} parcel"><svg class="tinyPlot" viewBox="-60 -55 120 105" aria-hidden="true">${tile(i)}</svg>${names[i]} +</button><input aria-label="${names[i]} purchased" name="${k}" type="number" min="0" max="100000" required value="${r[k]}"></div>`).join('')+'</div><div id="parcelPreview" aria-live="polite"></div>'
}
function assetForm(index=-1,source=-1,plan=null,kind='mixed'){
 const old=s.assets[index],r=old||{date:today(),source,c:0,r:0,e:0,l:0,b:plan?.b||0,cost:200*(plan?.b||0)}
 if(old)kind=old.b?(landCount(old)?'mixed':'badge'):'parcel'
 if(plan)kind=plan.b?'badge':'parcel'
 const parcel=kind==='parcel',badge=kind==='badge'
 const title=parcel?'parcel purchase':badge?'badge purchase':'land or badges'
 show((old?'Edit ':'Log ')+title,`
 ${plan?'<p>Planned purchase · '+fmt(plan.count)+(plan.b?' badges':' parcels')+'. Enter what you actually bought. Uncheck the wallet deduction if your balance is already updated.</p>':''}
 ${!old&&source>=0?'<div class="impact"><b>Purchase #'+(source+1)+' · '+fmt(s.logs[source].ab-attribution().packs[source].ab)+' AB left</b><small>Enter the actual rarities, even if your counts differ from the plan. Clear “Add these items” if they’re already in your holdings.</small></div>':''}
 <label>Purchase date<input name="date" type="date" required max="${today()}" value="${r.date}"></label>
 ${parcel?'<small>Tap a rarity to add one, or enter the counts you bought.</small>'+parcelInputs(r):badge?'<label>Badges purchased<input name="b" type="number" min="1" max="100000" required value="'+(r.b||1)+'"></label>':`<div class="assetFields">${keys.map((k,i)=>`<label>${i===4?charm('badge'):'<svg class="tinyPlot" viewBox="-60 -55 120 105" aria-hidden="true">'+tile(i)+'</svg>'}${names[i]||'Badges'}<input type="number" required min="0" max="100000" name="${k}" value="${r[k]}"></label>`).join('')}</div>`}
 <label>Cost in Atlas Bucks<input id="abCost" type="number" required min="0" max="100000000" name="cost" value="${badge&&!old&&!plan?200:r.cost||0}"></label>
 <label>Funded by<select name="source"><option value="-1">Wallet / unlinked</option>${s.logs.map((x,i)=>`<option value="${i}" ${i===r.source?'selected':''}>#${i+1} · ${x.date} · ${fmt(x.ab)} AB · ${money(x.price)}</option>`).join('')}</select></label>
 <label class="check"><input name="apply" type="checkbox" ${(old?old.apply:true)?'checked':''}>Add these items to my holdings</label>
 <label class="check"><input name="debit" type="checkbox" ${old?old.debit?'checked':'':plan||parcel||badge?'checked':''}>Deduct the cost from my AB wallet</label>
 <small>Leave both off for items already reflected in your stats. For mixed funding, log separate batches. Edits replace prior adjustments.</small>
 ${old?button('removeAsset:'+index,'Delete purchase','loss'):''}<p class="loss" id="assetWarn"></p>`,'Save purchase',d=>{
 const a={date:d.date,at:old?.date===d.date?old.at:d.date===today()?Date.now():+new Date(d.date+'T12:00:00'),source:+d.source,cost:+d.cost,apply:!!d.apply,debit:!!d.debit}
 keys.forEach(k=>a[k]=+(d[k]||0))
 if(!keys.some(k=>a[k]))return warn('assetWarn',parcel?'Choose at least one parcel rarity.':'Enter at least one parcel or badge.')
 if(a.source>=0){
 const pack=s.logs[a.source]
 const free=pack.ab-sum(s.assets.filter(x=>x!==old&&x.source===a.source),x=>x.cost)
 if(a.date<pack.date||a.cost>free||!a.cost)return warn('assetWarn','Use a date on or after the pack purchase and link 1–'+fmt(free)+' AB, or choose Wallet.')
 }
 return changeAsset(index,a)
 })
 const form=modal.querySelector('form'),fields=form.elements
 const read=()=>Object.fromEntries(keys.map(k=>[k,Number(fields[k]?.value||0)]))
 function preview(){
 if(!parcel)return
 const values=read(),count=landCount(values)
 const v=parcelImpact({...values,cost:+fields.cost.value,apply:fields.apply.checked,debit:fields.debit.checked},old)
 const from=rates[tier(v.start)],to=rates[tier(v.end)]
 $('parcelPreview').innerHTML='<div class="head"><b>'+fmt(count)+' parcel'+(count===1?'':'s')+'</b><b class="'+(v.wallet<0?'loss':'')+'">'+(v.wallet<0?fmt(-v.wallet)+' AB short':fmt(v.wallet)+' AB left')+'</b></div>'+
 (!v.valid?'<small>These parcels exceed your recorded holdings.</small>':count?'<div class="head"><span>'+fmt(v.start)+' → '+fmt(v.end)+' parcels</span><b>'+from+'× → '+to+'×</b></div>'+row('Estimated rent change',delta(v.year)+'/yr')+'<small>'+(to<from?'Tier drop affects all your parcels. ':'')+'Compared with your current holdings excluding this batch.</small>':'<small>100 AB per parcel by default. Adjust the cost below if needed.</small>')
 }
 form.oninput=e=>{
 if(keys.includes(e.target.name)){
 const values=read()
 fields.cost.value=landCount(values)*100+values.b*200
 }
 preview()
 }
 for(const btn of form.querySelectorAll('[data-rare]'))btn.onclick=()=>{
 const el=fields[btn.dataset.rare];el.stepUp();el.dispatchEvent(new Event('input',{bubbles:true}))
 }
 preview()
}
function changeAsset(index,a){
 const old=s.assets[index],next=s.assets.filter(x=>x!==old)
 const ab=s.ab+(old?.debit?old.cost:0)-(a?.debit?a.cost:0)
 if(ab>1e8)return warn('assetWarn','Wallet limit exceeded.')
 if(ab<0)return warn('assetWarn','Insufficient AB. Check your wallet or clear the deduction.')
 const values={}
 for(const k of keys){
 values[k]=s[k]-(old?.apply?old[k]:0)+(a?.apply?a[k]:0)
 if(values[k]<0||values[k]>1e7||(a&&values[k]<sum(next,x=>x[k])+a[k]))return warn('assetWarn','Check your holdings. Include these items in your counts or enable “Add these items”.')
 }
 accrue();Object.assign(s,values);s.ab=ab
 if(!a)s.assets.splice(index,1)
 else if(old)s.assets[index]=a
 else s.assets.push(a)
 page=3
}
function conversionCard(){
 return card('Rent converted to Bucks',s.converted.length?s.converted.map((x,i)=>row(usd(x.amount)+' → '+fmt(x.ab)+' AB',shortDate(x.date)+button('investConversion:'+i,'Compare stock')+button('undoConvert:'+i,'Remove'))).reverse().join(''):'<p>Track rent you exchange for Atlas Bucks separately from new money spent.</p>',button('convert','+ Log conversion'),'full')
}
function openRentExchangeForm(amount=1){
 show('Log rent conversion',`<p>Record a conversion you made in Atlas Earth. It is reinvested rent, not a new cash purchase.</p>
 <label>Date<input type="date" name="date" value="${today()}" max="${today()}" required></label>
 <label>Rent converted ($)<input type="number" name="amount" id="converted" min="1" max="1000000" required value="${amount}"></label>
 <label>Bucks received<input type="number" name="ab" id="conversionAB" min="1" max="10000000" required value="${amount*25}"></label>
 <label class="check"><input type="checkbox" name="apply" checked>Subtract rent and credit my AB wallet</label>
 <small>Uncheck for past conversions already reflected in both balances.</small><p id="convertWarn" class="loss"></p>`,'Save conversion',d=>{
 accrue()
 if(d.apply&&+d.amount>s.cash)return warn('convertWarn','This exceeds your available rent.')
 const x={date:d.date,at:d.date===today()?Date.now():undefined,amount:+d.amount,ab:+d.ab,apply:!!d.apply}
 if(x.apply){s.cash-=x.amount;s.ab+=x.ab}
 s.converted.push(x)
 })
 $('converted').oninput=()=>$('conversionAB').value=25*+$('converted').value
}
function importPortfolio(m,u){
 const date=validDateKey
 const integer=(x,max=1e8)=>Number.isInteger(x)&&x>=0&&x<=max
 if(integer(u.stamp,Date.now()+60000)&&integer(u.anchor,u.stamp)){m.stamp=u.stamp;m.anchor=u.anchor}
 if(u.nextReading){
 const {at,cash,total}=u.nextReading
 if(!Number.isSafeInteger(at)||!Number.isFinite(+new Date(at))||![cash,total].every(v=>Number.isFinite(v)&&v>=0&&v<=1e7)||cash>total)throw Error()
 m.nextReading={at,cash,total}
 }
 m.assets=(u.assets||[]).map(x=>{
 if(!date(x.date)||!integer(x.at,1e14)||!integer(x.cost)||!integer(x.source+1,m.logs.length)||!keys.every(k=>integer(x[k],1e5)))throw Error()
 return {date:x.date,at:x.at,cost:x.cost,source:x.source,apply:!!x.apply,debit:!!x.debit,...Object.fromEntries(keys.map(k=>[k,x[k]]))}
 })
 const linked=new Map()
 for(const r of m.assets)if(r.source>=0){
 const pack=m.logs[r.source],total=(linked.get(r.source)||0)+r.cost
 if(!pack||pack.date>r.date||total>pack.ab)throw Error()
 linked.set(r.source,total)
 }
 m.converted=(u.converted||[]).map(x=>{
 if(!date(x.date)||!integer(x.amount,1e6)||!integer(x.ab,1e7))throw Error()
 return {date:x.date,at:validStamp(x.at),amount:x.amount,ab:x.ab,apply:!!x.apply}
 })
}

// Attribute only marginal rent, including changes to the multiplier on existing land.
function marginalSnapshot(a){
 const rate=(11*a.c+16*a.r+22*a.e+44*a.l)*1e-10/1000*(1+bonus(a.b)/100)
 return {rate,mult:rates[tier(a.c+a.r+a.e+a.l)],avg:investmentRate(a)/YEAR}
}
function linkedRent(at,now,base,after){
 const intervals=boostStats().intervals
 return intervalRent(at,now,after,intervals)-intervalRent(at,now,base,intervals)
}
function packProgress(r,i,p,valid){
 const plan=r.plan,remaining=r.ab-p.ab,{h,event}=boostStats()
 const [a,b]=buyForGoal(Math.max(0,remaining),h,event)
 const extra=annual(a,b,h,event)-annual(0,0,h,event)
 const combined=p.year+extra
 const rate=plan?'<small>Original estimate · '+prettyH(plan.h)+'/day · '+prettyH(plan.event)+' event time/month</small>':''
 const pending=remaining>0?'<section class="guide"><b>Next steps · '+fmt(remaining)+' AB unlinked</b>'+spendingSteps(remaining,a,b,h,event)+(valid?row('Annual change if completed',delta(combined)):'')+'<small>Based on your current holdings and goal. Link items you already bought before spending more.</small></section>':''
 return `<div class="comparePack">
 <div><small>Saved plan</small><b>${plan?splitText(plan.p,plan.b):'No snapshot'}</b>${plan?delta(plan.gain)+'/yr':''}</div>
 <div><small>Actually linked</small><b>${splitText(p.parcels,p.badges)}</b>${valid?delta(p.year)+'/yr':'—'}</div></div>
 ${rate}
 ${plan&&valid?row('Annual difference vs. plan',delta(p.year-plan.gain)):''}
 ${remaining<0?'<p class="loss">Linked spend exceeds the recorded amount.</p>':pending}
 ${remaining>0?button('link:'+i,'Log actual parcels or badges','primary'):r.ab?'<b class="gain">✓ All Bucks linked</b>':'<small>Edit this payment as rewards arrive.</small>'}
 ${p.items.map(x=>row(assetLabel(x)+'<small>'+shortDate(x.date)+' · '+fmt(x.cost)+' AB</small>',button('asset:'+x.i,'Edit'))).join('')}`
}
