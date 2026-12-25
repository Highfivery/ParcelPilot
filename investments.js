'use strict'
// All money is USD. A real trade consumes a share of one received payout.
// Comparisons hold their own assumptions, independent of subsequent game edits.
const investments=(()=>{
 const types={stock:'Invested',whatif:'What if',conversion:'Converted rent',parcel:'Bought land'}
 const real=x=>x.kind==='stock'
 const landKeys=['c','r','e','l']
 const total=a=>sum(landKeys,k=>a[k])
 const cents=x=>Math.round(x*100)
 const list=()=>s.investments||[]
 const used=(i,skip=-1)=>list().reduce((n,x,j)=>n+(real(x)&&x.source===i&&j!==skip?cents(x.amount):0),0)/100
 const available=(i,skip)=>+(s.payouts[i].amount-used(i,skip)).toFixed(2)
 const fits=(i,p)=>!used(i)||p.paid&&p.amount>=used(i)&&!list().some(x=>real(x)&&x.source===i&&x.date<p.date)
 function unlink(i){for(const x of list())if(real(x)&&x.source>i)x.source--}
 function payoutLink(i){
  const remaining=available(i)
  return (used(i)?button('investFunded:'+i,money(used(i))+' invested ›'):'')+(remaining?button('investPaid:'+i,'Log investment','soft'):'')
 }
 function read(records=[],payouts){
  const check=ok=>{if(!ok)throw Error('Invalid investment record')}
  const num=(n,min=0,max=1e7)=>Number.isFinite(n)&&n>=min&&n<=max
  const date=d=>validDateKey(d)&&d>='2000-01-01'&&d<=today()
  const count=n=>Number.isInteger(n)&&num(n)
  const mix=a=>Object.fromEntries(landKeys.map(k=>{check(count(a[k]));return [k,a[k]]}))
  const spent=new Map()
  check(Array.isArray(records))
  return records.map(({kind,source,amount,symbol,entry,date:start,fee,ab,base,exact,points,refresh=false})=>{
   check(Object.hasOwn(types,kind)&&typeof kind==='string'&&date(start)&&num(amount,.01)&&cents(amount)/100===amount)
   check(typeof symbol==='string'&&/^[A-Z][A-Z0-9.-]{0,11}$/.test(symbol)&&num(entry,.000001,1e8)&&num(fee)&&fee<amount)
   if(kind==='stock'){
    const p=payouts[source],cost=(spent.get(source)||0)+cents(amount)
    check(Number.isInteger(source)&&p?.paid&&p.date<=start&&cost<=cents(p.amount))
    spent.set(source,cost)
   }else check(source===null)
   const {b,h,event}=base
   check(count(b)&&num(h,0,24)&&num(event,0,731)&&Number.isInteger(ab)&&num(ab,0,1e9))
   base={...mix(base),b,h,event}
   exact=exact===null?null:mix(exact)
   check(!exact||total(exact)>0&&(kind==='parcel'||total(exact)===Math.floor(ab/100)))
   check(kind!=='parcel'||exact)
   check(Array.isArray(points)&&typeof refresh==='boolean')
   let previous='',closed=false,previousIncome=0,previousFactor=1
   points=points.map(({date:d,price,income,factor,sold,exit,auto=false})=>{
    check(!closed&&date(d)&&d>=start&&d>previous&&num(price,0,1e8)&&num(income)&&num(factor,.000001,1e6))
    check(typeof sold==='boolean'&&num(exit)&&(sold||exit===0)&&typeof auto==='boolean'&&(!auto||!sold&&covered(symbol)))
    if(auto){income=previousIncome;factor=previousFactor}
    previousIncome=income;previousFactor=factor
    previous=d;closed=sold
    return {date:d,price,income,factor,sold,exit,auto}
   })
   return {kind,source,amount,symbol,entry,date:start,fee,ab,base,exact,points,refresh:refresh===true&&covered(symbol)}
  })
 }
 function baseline(){
  const {h,event}=boostStats()
  return {...Object.fromEntries(keys.map(k=>[k,s[k]])),h,event}
 }
 function land({base:a,ab,exact}){
  const n=exact?total(exact):Math.floor(ab/100),after={...a}
  if(exact)for(const k of landKeys)after[k]+=exact[k]
  const year=rentYear(after,exact?0:n,0,a.h,a.event)-rentYear(a,0,0,a.h,a.event)
  return {n,year,before:rates[tier(total(a))],after:rates[tier(total(a)+n)]}
 }
 function value(x,p=x.points.at(-1),model=land(x)){
  const days=dayNo(p?.date||x.date)-dayNo(x.date),rent=model.year*days/365
  const shares=(x.amount-x.fee)/x.entry*(p?.factor??1)
  const stock=shares*(p?.price??x.entry)+(p?.income??0)-(p?.exit??0)
  return {days,rent,shares,stock,gain:stock-x.amount,gap:stock-rent}
 }
 const digits=(x,n=4)=>x.toLocaleString('en-US',{maximumFractionDigits:n})
 const priceText=x=>'$'+digits(x,6)
 const pct=x=>digits(x*100,2)+'%'
 const cash=x=>Math.abs(x)>0&&Math.abs(x)<.01?(x<0?'−':'')+'$'+Math.abs(x).toFixed(5):money(x)
 const labelGap=(g,amount)=>{
  const gap=plan.income?g-amount:g
  return Math.abs(gap)<.000005?'Even':(gap>0?'Stock':'Land')+(plan.income?' earns ':' ahead by ')+cash(Math.abs(gap))+(plan.income?' more':'')
 }
 function chart(data,from,to,amount){
  const income=plan.income
  if(income)data=data.map(([t,v,r])=>[t,v-amount,r])
  const legend=income?'Stock gain':'Stock value'
  const values=data.flatMap(p=>p.slice(1)),low=Math.min(0,...values),high=Math.max(.01,...values)
  const y=v=>10+134*(high-v)/(high-low)
  const path=k=>data.map(([t,...pair],i)=>(i?'L':'M')+(6+t*488).toFixed(2)+' '+y(pair[k]).toFixed(2)).join('')
  return `<div class="ivChart">${segments('investBasis',['Cash value','Earnings only'],income?1:0)}<div><span>${legend}</span><span>Extra rent</span></div>
  <small>${cash(high)}</small><svg viewBox="0 0 500 154" preserveAspectRatio="none" role="img" aria-label="${legend} versus cumulative additional parcel rent, from ${from} to ${to}">
  ${[10,77,144].map(v=>'<path d="M6 '+v+'H494" stroke="var(--line)" stroke-dasharray="4 4"/>').join('')}
  ${['var(--purple)','var(--green)'].map((color,i)=>`<path d="${path(i)}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><circle cx="494" cy="${y(data.at(-1)[i+1])}" r="5" fill="${color}"/>`).join('')}
  </svg><small>${cash(low)}</small><div><small>${from}</small><small>${to}</small></div></div>`
 }
 function assumptions(x,m){
  const {base:a,ab,exact,amount}=x
  return `<div class="ivFacts">${row('New parcels',fmt(m.n)+(exact?' · recorded mix':' · average rarity'))}
  ${row(x.kind==='parcel'?'Recorded cost':'Converted',fmt(ab)+' AB'+(x.kind==='parcel'?'':' · '+ab%100+' left'))}
  ${row('Regular boost',m.before+'× → '+m.after+'×')}${row('Extra rent / year',cash(m.year))}
  ${row('Rent recovers '+money(amount),m.year>0?digits(amount/m.year,2)+' years':'No payback')}</div>
  ${m.before!==m.after?'<p class="loss">The tier drop affects every parcel. '+(m.year<0?'Your total rent would fall.':'')+'</p>':''}
  ${!m.n?'<p>Below 100 AB. No new parcel until you add more Bucks.</p>':''}
  ${amount<5||!Number.isInteger(amount)?'<small>A standalone withdrawal requires at least $5 in whole dollars. This amount can be part of a larger payout.</small>':''}
  <small>${fmt(total(a))} existing parcels · ${bonus(a.b)}% passport · ${digits(a.h,2)} boosted h/day including up to ${digits(a.event,2)} 50× h/month.</small>`
 }
 let owner,plan,selected
 function planner(){
  const target=cashPlan().target
  const {amount=target,rate=25,years=5,growth=0}=plan
  const x={base:{...baseline(),...plan.boosts},amount,ab:Math.floor(amount*rate)},m=land(x)
  const series=Array.from({length:41},(_,i)=>[i/40,amount*(1+growth/100)**(years*i/40),m.year*years*i/40])
  const [,stock,rent]=series.at(-1)
  const match=(plan.income?amount:0)+rent
  const growthNeeded=match>0?pct((match/amount)**(1/years)-1):match===0?'−100%':'Land loses more than the budget'
  return `<section class="reportHero"><div><small>Withdrawal goal · ${money(target)}</small><h2>Stocks vs. parcels</h2><p>What could ${money(amount)} become in ${years} ${years===1?'year':'years'}?</p></div>${button('investSetup','Adjust forecast')}</section>
  <div class="ivGrid">${card((plan.income?'Earnings in ':'Cash after ')+years+'y',`<h3>${labelGap(stock-rent,amount)}</h3>
  <div class="ivStats">${reportStat((plan.income?'Gain':'Stock')+' · '+growth+'% / yr',cash(plan.income?stock-amount:stock),pct(stock/amount-1)+' return')}${reportStat('Land · rent earned',cash(rent),plan.income?pct(rent/amount)+' rent yield':pct(rent/amount-1)+' net return')}</div>
  ${chart(series,'Today',years+'y',amount)}${row('Stock growth to match land / yr',growthNeeded)}
  <small>Illustration only. Annual stock growth compounds. Rent is held as cash. Both start with the same budget.</small>`,segments('investYears',['1y','3y','5y','10y'],[1,3,5,10].indexOf(years)))}
  ${card('Land breakdown',assumptions(x,m)+`<p>Based on your current holdings at ${rate} AB/$1. Unused AB and land have no assumed cash resale value.</p>`+button('investNew','Compare a ticker','soft wide'))}</div>`
 }
 function detail(x,i){
  const p=x.points.at(-1),m=land(x),v=value(x,p,m),end=p?.date||x.date
  const history=x.points.map((q,j)=>{
   const z=value(x,q,m)
   return `<div class="payRow"><div><b>${shortDate(q.date)} · ${priceText(q.price)}</b><small>${q.sold?'Sold · ':''}${q.auto?'Daily quote':'Manual'} · ${cash(z.stock)} vs. ${cash(z.rent)}</small></div><div>${button('investPoint:'+i+':'+j,'Edit')}${button('investDropPoint:'+i+':'+j,'Remove','loss')}</div></div>`
  })
  const series=[[0,x.amount-x.fee,0],...x.points.map(q=>{const z=value(x,q,m);return [z.days/(v.days||1),z.stock,z.rent]})]
  const stale=p&&!p.sold&&dayNo(today())-dayNo(p.date)>7
  const dateLabel=p?.sold?'Sold on ':p?'Priced on ':'Entry only · '
  return `<div class="ivGrid">${card(esc(x.symbol)+' · '+types[x.kind],`
   <small class="${stale?'loss':''}">${stale?'Price over a week old · ':''}${dateLabel}${shortDate(end)} · ${v.days} days</small>
   <h3>${p?labelGap(v.gap,x.amount):'Waiting for a price update'}</h3>
   <div class="ivStats">${reportStat(plan.income?'Stock gain':p?.sold?'Sale + income':'Stock + income',cash(plan.income?v.gain:v.stock),pct(v.gain/x.amount)+' return')}${reportStat('Estimated extra rent',cash(v.rent),plan.income?pct(v.rent/x.amount)+' rent yield':pct(v.rent/x.amount-1)+' net return')}</div>
   ${v.days?chart(series,shortDate(x.date),shortDate(end),x.amount):''}
   ${row('Entry · '+shortDate(x.date),money(x.amount)+' at '+priceText(x.entry))}
   ${row(p?.sold?'Shares sold':'Fractional shares',digits(v.shares,9))}
   ${row('Income / fees',money(p?.income||0)+' / '+money(x.fee+(p?.exit||0)))}
   ${p?row('Stock gain minus rent',cash(v.gain-v.rent)):''}
   <p>${p?.sold?'Final comparison through sale.':p?'Last price '+priceText(p.price)+'. Both sides stop at the quote date.':'Add a dated price to compare performance.'} ${real(x)?'Funded by withdrawal #'+(x.source+1)+' · '+shortDate(s.payouts[x.source].date)+'.':'Simulated stock purchase.'}</p>
   ${p?.sold?'':button('investPoint:'+i,'Update price or log sale','primary wide')}
   ${history.length?'<details><summary>Price history ('+history.length+')</summary>'+history.reverse().join('')+'</details>':''}
   `,button('investEdit:'+i,'Edit'))}
   ${card(x.kind==='parcel'?'Recorded parcels':'Parcel alternative',assumptions(x,m)+`<p>Rent is estimated from the saved starting holdings and boost schedule. ${x.exact?'Mix · '+landKeys.map((k,j)=>x.exact[k]+' '+names[j].toLowerCase()).join(', ')+'.':'Uses expected rarity.'}</p>`+button('investDrop:'+i,'Delete comparison','loss'))}</div>`
 }
 function report(){
  if(owner!==s){owner=s;plan={};selected=list().length-1}
  const all=list(),stock=all.filter(real),amount=sum(stock,x=>x.amount),balance=sum(stock,x=>value(x).stock)
  const unallocated=cashPlan().received-amount
  const ledger=all.map((x,i)=>{
   const p=x.points.at(-1),v=value(x)
   return `<button class="ivPick" data-act="investSelect:${i}" aria-pressed="${selected===i}"><span><strong>${esc(x.symbol)}</strong> · ${types[x.kind]}<small>${money(x.amount)} · ${shortDate(x.date)}</small></span><span>${cash(v.stock)} · ${pct(v.gain/x.amount)}<small>${p?(p.sold?'Sold ':'As of ')+shortDate(p.date):'Entry price only'} ›</small></span></button>`
  }).reverse().join('')
  return `<div class="iv">
   <div class="ivTop">${segments('investMode',['Goal forecast','My tracker'],selected===-1?0:1)}<div>${button('investNew','+ What if','soft')}${button('investChoose','Log investment','primary')}</div></div>
   ${selected===-1?planner():`
   ${quoteBar()}
   ${amount?reportGrid(reportStat('Invested from payouts',money(amount),stock.length+(stock.length===1?' purchase':' purchases'))+reportStat('Stock value + proceeds',cash(balance),pct(balance/amount-1)+' total return')+reportStat('Unallocated payouts',money(unallocated),pct(amount/cashPlan().received)+' invested'))+'<small>Actual trades only. Uses each latest price, sale or entry if unpriced. Land is compared separately per trade.</small>':''}
   ${card('Investment tracker',ledger||'<p>Choose a received withdrawal to log a real trade. Use What if to follow a stock or ETF without spending anything.</p>',button('page:5','Withdrawals ›'))}
   ${all[selected]?detail(all[selected],selected):''}`}
   <details><summary>How to read these returns</summary><p>Both choices use the same dollars. Stock value includes the original investment, price moves and recorded cash dividends, less fees. Land earns only the change in rent across your whole portfolio. No cash resale value is assigned to parcels or remaining AB.</p><p>Net return is ending value minus the original budget, divided by that budget. Stock gain minus rent compares earnings alone. Estimates use 365-day years, fixed holdings and boosts, before taxes. No reinvested dividends or automatic split adjustments. This tool does not trade or move money.</p></details>
  </div>`
 }
 const error='<p class="loss" id="ivError" role="alert"></p>'
 const fail=msg=>warn('ivError',msg)
 const number=(label,name,v,min=0,max=1e7,step='any')=>`<label>${label}<input name="${name}" type="number" inputmode="${step===1?'numeric':'decimal'}" required min="${min}" max="${max}" step="${step}" value="${v}"></label>`
 const pair=(a,b)=>'<div class="pair">'+a+b+'</div>'
 const when=(label,v,min='2000-01-01')=>`<label>${label}<input type="date" name="date" value="${v}" required min="${min}" max="${today()}"></label>`
 function setup(){
  const {h,event}=plan.boosts||baseline()
  show('Adjust forecast',number('Budget ($)','amount',plan.amount??cashPlan().target,1,1e7,1)+pair(number('Stock growth (% / yr)','growth',plan.growth??0,-100,100),number('AB per dollar','rate',plan.rate??25,1,100,1))+pair(number('Boost h/day','h',h,0,24),number('50× h/month','event',event,0,731))+'<small>Try a gain or a loss. A flat price is the starting assumption. Changes apply to this preview only.</small>'+button('investReset','Use my goal & defaults'),'Apply forecast',d=>{Object.assign(plan,{amount:+d.amount,growth:+d.growth,rate:+d.rate,boosts:{h:+d.h,event:+d.event}})})
 }
 function choose(){
  const options=s.payouts.map((p,i)=>p.paid&&available(i)>0?button('investPaid:'+i,'#'+(i+1)+' · '+shortDate(p.date)+' · '+money(available(i))+' left','pick'):'').reverse().join('')
  show('Choose a withdrawal','<p>Invest all or part of a received payout. Unallocated money stays in cash.</p>'+(options||'<p>No received funds left to allocate. Log a withdrawal or mark a pending payment received.</p>')+button('investWithdraw','Go to withdrawals','soft wide'))
 }
 function commit(records,i){
  try{s.investments=read(records,s.payouts)}catch{return fail('Check the amounts, dates and payout balance. Each date can have one price. A sale must be the last entry.')}
  if(owner!==s){owner=s;plan={}}
  selected=i;reportTab=5;page=11
 }
 function replace(i,x){
  const records=list().slice()
  records[i]=x
  return commit(records,i)
 }
 function edit(kind='whatif',source=null,i=list().length){
  const old=list()[i],paid=kind==='stock',parcel=kind==='parcel',converted=kind==='conversion'
  const payout=paid?s.payouts[source]:null,record=parcel?s.assets[source]:converted?s.converted[source]:null
  const budget=paid?available(source,i):old?.amount??record?.amount??(parcel?Math.ceil(record.cost/25):plan?.amount??cashPlan().target)
  const base=old?.base||{...baseline(),...(kind==='whatif'?plan?.boosts:{})}
  if(!old&&parcel){
   const events=attribution().events
   for(const item of events.slice(events.findIndex(r=>r.i===source)))for(const k of keys)base[k]-=item[k]
  }
  const amount=old?.amount??budget,ab=old?.ab??record?.ab??record?.cost??Math.floor(amount*(paid?25:plan?.rate??25)+1e-8)
  const exact=old?.exact||(parcel?record:null)
  const start=old?.date||record?.date||today()
  const mix=(prefix,a)=>'<div class="ivMix">'+landKeys.map((k,j)=>number(names[j],prefix+k,a?.[k]||0,0,1e7,1)).join('')+'</div>'
  const note=paid?'Withdrawal #'+(source+1)+' · '+shortDate(payout.date)+' · '+money(budget)+' available for this trade.':parcel?'Copied from a parcel purchase. Verify the equivalent rent budget and starting holdings.':converted?'Copied from a conversion. Assumes you spent the Bucks on land that day.':'Simulate a US stock or ETF with the same rent budget.'
  show(old?'Edit comparison':paid?'Log investment':'Compare a stock',`
   <p>${note} No balance changes.</p>
   ${pair(when(paid?'Trade date':'Start date',start,payout?.date),number(paid?'Total cost ($)':'Budget ($)','amount',amount,.01,paid?budget:1e7,.01))}
   ${pair('<label>US ticker<input name="symbol" required placeholder="e.g. VOO" autocomplete="off" autocapitalize="characters" maxlength="12" value="'+esc(old?.symbol||'')+'"></label>',number('Entry price ($)','entry',old?.entry??'',.000001,1e8))}
   <small id="ivShares"></small>
   ${quoteOption(old,!paid)}
   ${number('Buy fee included in cost ($)','fee',old?.fee||0)}
   <details${parcel?' open':''}><summary>Parcel assumptions · <span id="ivCount"></span></summary>
    ${number(parcel?'AB spent':'Atlas Bucks received','ab',ab,0,1e9,1)}
    ${parcel?'':'<small>100 AB per parcel. Adjust for promotions.</small><label class="check"><input type="checkbox" name="actual" '+(exact?'checked':'')+'>Use exact rarities</label>'}
    <div id="ivRarities">${mix('add',exact)}</div>
    <p>Holdings before the decision</p>${mix('',base)}
    ${number('Badges','b',base.b,0,1e7,1)}
    ${pair(number('Boost h/day','h',base.h,0,24),number('50× h/month','event',base.event,0,731))}
   </details>
   <small>${old?'Saved starting assumptions.':parcel?'Starting counts reconstructed from your purchase log.':'Uses today’s portfolio and boosts. For past dates, check starting holdings above.'} ${old?.points.length?'Changing the entry recalculates all returns.':''}</small>
   ${error}`,paid?'Save investment':'Save comparison',d=>{
    const symbol=d.symbol.trim().toUpperCase()
    if(!/^[A-Z][A-Z0-9.-]{0,11}$/.test(symbol))return fail('Enter a US ticker such as AAPL or VOO.')
    if(old?.points.length&&old.symbol!==symbol)return fail('Remove previous prices before changing the ticker.')
    if(+d.fee>=+d.amount)return fail('The buy fee must be less than the total cost.')
    if(old?.points.length&&d.date>old.points[0].date)return fail('Start on or before the first price update.')
    const counts=prefix=>Object.fromEntries(landKeys.map(k=>[k,+d[prefix+k]]))
    const exact=parcel||d.actual?counts('add'):null
    if(exact&&(!total(exact)||!parcel&&total(exact)!==Math.floor(+d.ab/100)))return fail('Match the rarity counts to the number of parcels.')
    const x={kind,source:paid?source:null,amount:+d.amount,entry:+d.entry,fee:+d.fee,symbol,date:d.date,ab:+d.ab,exact,
     base:{...counts(''),b:+d.b,h:+d.h,event:+d.event},points:old?.points||[],refresh:!!d.refresh&&covered(symbol)}
    return replace(i,x)
   },'ivForm')
  const f=modal.querySelector('form').elements
  if(!paid)$('ivLookup').onclick=async()=>{
   const symbol=f.symbol.value.trim().toUpperCase(),date=f.date.value,entry=f.entry.value
   if(!covered(symbol)||!validDateKey(date))return
   const info=$('ivLookupState')
   info.textContent='Looking up '+symbol+'…'
   try{
    const rows=await fetchPrices(symbol,true)
    if(!modal.open||!info.isConnected||symbol!==f.symbol.value.trim().toUpperCase()||date!==f.date.value||entry!==f.entry.value)return
    const q=rows.filter(q=>q.date<=date).at(-1)
    if(!q||dayNo(date)-dayNo(q.date)>7)throw Error()
    f.entry.value=q.price
    preview()
    info.textContent='Using '+shortDate(q.date)+' close · '+priceText(q.price)+'. Verify any split adjustments.'
   }catch{info.textContent='No nearby daily close. Enter the price manually.'}
  }
  let custom=converted||parcel||!!old&&old.ab!==Math.floor(old.amount*25+1e-8)
  f.ab.oninput=()=>{custom=true}
  const preview=()=>{
   if(!custom)f.ab.value=Math.floor((+f.amount.value*(paid||old?25:plan?.rate??25))+1e-8)
   $('ivShares').textContent=+f.entry.value>0&&+f.amount.value>+f.fee.value?digits((f.amount.value-f.fee.value)/f.entry.value,9)+' fractional shares':'Use the execution price per share in USD.'
   $('ivCount').textContent=parcel?total(exact)+' parcels':Math.floor(f.ab.value/100)+' parcels · '+f.ab.value%100+' AB left'
   $('ivRarities').hidden=!(parcel||f.actual.checked)
   if($('ivLookupState'))$('ivLookupState').textContent=''
   showCoverage(f)
  }
  modal.querySelector('form').addEventListener('input',preview);preview()
 }
 function point(i,j){
  const x=list()[i],old=x.points[j],last=old||x.points.at(-1)
  show(old?'Edit price':'Update '+esc(x.symbol),`
   ${pair(when('Price date',old?.date||today(),x.date),number('Share price ($)','price',old?.price??'',0,1e8))}
   <small>Use the actual sale price when closing this position. Manual prices replace a daily quote. A sale removes later automatic quotes.</small>
   ${number('Total cash dividends to date ($)','income',last?.income??0)}
   ${number('Cumulative split factor','factor',last?.factor??1,.000001,1e6)}
   <small>Leave at 1 unless shares split. For a 2-for-1 split use 2.</small>
   <label class="check"><input type="checkbox" name="sold" ${old?.sold?'checked':''}> Sold all shares on this date</label>
   <div id="ivExit">${number('Selling fee ($)','exit',old?.exit??0)}</div>
   ${error}`,'Save price',d=>{
    let points=x.points.filter(q=>q!==old)
    points=points.filter(q=>!q.auto||q.date!==d.date&&(!d.sold||q.date<d.date))
    if(points.some(q=>q.date===d.date))return fail('Edit the existing price for this date in Price history.')
    const q={date:d.date,price:+d.price,income:+d.income,factor:+d.factor,sold:!!d.sold,exit:d.sold?+d.exit:0}
    points.push(q);points.sort((a,b)=>a.date.localeCompare(b.date))
    return replace(i,{...x,points})
   },'ivForm')
  const f=modal.querySelector('form').elements
  f.sold.onchange=()=>$('ivExit').hidden=!f.sold.checked
  f.sold.onchange()
  if(!old)f.date.onchange=()=>{
   const q=x.points.filter(p=>p.date<=f.date.value).at(-1)
   f.income.value=q?.income??0;f.factor.value=q?.factor??1
  }
 }
 function action(a,i,j){
  const x=list()[i]
  switch(a){
   case 'investBasis':plan.income=!!i;break
   case 'investWithdraw':modal.close();return act('page','5')
   case 'investMode':selected=i?Math.max(0,list().length-1):-1;break
   case 'investFunded':
    if(owner!==s){owner=s;plan={}}
    selected=list().findIndex(r=>real(r)&&r.source===i)
    return openReport(5)
   case 'investSelect':selected=i;break
   case 'investSetup':return setup()
   case 'investReset':plan={};modal.close();break
   case 'investYears':plan.years=[1,3,5,10][i];break
   case 'investChoose':return choose()
   case 'investNew':return edit()
   case 'investPaid':return edit('stock',i)
   case 'investConversion':return edit('conversion',i)
   case 'investLand':return edit('parcel',i)
   case 'investEdit':return edit(x.kind,x.source,i)
   case 'investPoint':return point(i,j===undefined?-1:+j)
   case 'investRefresh':return refresh(true)
   case 'investDropPoint':return show('Remove price?','<p>Remove the update for '+shortDate(x.points[j].date)+'? Removing a sale reopens the position. Removing an automatic quote pauses automatic updates for this entry.</p>'+error,'Remove',()=>replace(i,{...x,refresh:x.refresh&&!x.points[j].auto,points:x.points.filter((p,k)=>k!==+j)}))
   case 'investDrop':return show('Delete comparison?','<p>Remove '+esc(x.symbol)+' and its price history? Game records and withdrawals are unchanged.</p>'+error,'Delete',()=>commit(list().filter(y=>y!==x),Math.max(0,list().length-2)))
  }
  render(false,true,false)
 }
 // Public Markets publishes daily close files with browser access. Fetch only
 // explicit opt-ins and never replace a manual observation or an exit.
 const supported='AAPL ACN ADBE CRM DELL GOOG INTU LRCX META MSFT NFLX NVDA ORCL QCOM RMD SAP TSLA TSM UBER'.split(' ')
 const covered=t=>supported.includes(t)
 const eligible=x=>x.refresh&&covered(x.symbol)&&!x.points.at(-1)?.sold
 function quoteOption(old,lookup){
  return `<div id="ivOpt" hidden>
   ${lookup?'<button type="button" class="soft wide" id="ivLookup">Look up starting close</button><small id="ivLookupState" role="status"></small>':''}
   <label class="check"><input name="refresh" type="checkbox" ${old?.refresh?'checked':''}>Automatically update daily prices</label>
   <small>Requests this ticker from Public Markets via GitHub Pages when you open Investments. No account or key. Check splits and dividends manually.</small></div>
   <details><summary id="ivSource">Daily quote coverage</summary><small>US stocks and ETFs support manual prices. Automatic closes from <a href="https://github.com/Pubmarks/datasets" target="_blank" rel="noreferrer">Public Markets</a> are available for ${supported.join(', ')}.</small></details>`
 }
 function showCoverage(f){
  const symbol=f.symbol.value.trim().toUpperCase(),yes=covered(symbol)
  $('ivOpt').hidden=!yes
  $('ivSource').textContent=!symbol?'Daily quote coverage':yes?'Daily closes available':'Manual prices only · see coverage'
 }
 function quotes(csv,history=false){
  const [header,...rows]=csv.trim().split(/\r?\n/)
  if(header!=='date,open,high,low,close,volume')throw Error()
  const result=[]
  const now=today()
  for(const row of rows.slice(history?-10000:-366)){
   const [date,,,,close]=row.split(','),price=Number(close)
   if(history&&date<'2000-01-01')continue
   if(!validDateKey(date)||date>now||date<='1999-12-31'||date<=result.at(-1)?.date||!Number.isFinite(price)||price<=0||price>1e8)throw Error()
   result.push({date,price})
  }
  if(!result.length||dayNo(today())-dayNo(result.at(-1).date)>7)throw Error()
  return result
 }
 async function fetchPrices(symbol,history=false){
  if(!covered(symbol))throw Error()
  const r=await fetch('https://pubmarks.github.io/datasets/stocks/'+symbol+'/ohlcv.csv',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error()
  return quotes(await r.text(),history)
 }
 function appendPrices(x,rows){
  if(!eligible(x))return x
  const prev=x.points.at(-1),points=x.points.slice()
  for(const q of rows)if(q.date>=x.date&&(!prev||q.date>prev.date)){
   points.push({...q,auto:true,factor:prev?.factor??1,income:prev?.income??0,sold:false,exit:0})
  }
  return points.length===x.points.length?x:{...x,points}
 }
 const attempts=new WeakMap()
 function quoteBar(){
  const active=list().filter(eligible)
  if(!active.length)return ''
  const state=attempts.get(s)
  return `<div class="ivTop"><small role="status">${esc(state?.message||'Daily updates enabled · Public Markets')}</small>${button('investRefresh','Refresh prices','soft')}</div>`
 }
 async function refresh(force=false){
  const profile=s,active=list().filter(eligible)
  if(!active.length||page!==11||reportTab!==5||modal.open)return
  const symbols=[...new Set(active.map(x=>x.symbol))],previous=attempts.get(profile)
  if(previous?.busy||(!force&&previous?.items===list()&&Date.now()<previous.next))return
  const state={busy:true,message:'Checking daily closes…'}
  attempts.set(profile,state)
  const visible=()=>profile===s&&page===11&&reportTab===5&&!modal.open
  if(visible())render(false,true,false)
  const data=new Map(),failed=[]
  await Promise.all(symbols.map(async symbol=>{
   try{
    data.set(symbol,await fetchPrices(symbol))
   }catch{failed.push(symbol)}
  }))
  state.busy=false
  if(!visible()){attempts.delete(profile);return}
  const records=list().map(x=>active.includes(x)&&data.has(x.symbol)?appendPrices(x,data.get(x.symbol)):x)
  const changed=records.some((x,i)=>x!==list()[i])
  if(changed){accrue();s.investments=records}
  state.items=list()
  state.next=Date.now()+(failed.length?900000:21600000)
  state.message=failed.length?'No recent quote for '+failed.join(', ')+'. Previous prices kept. Try again or enter manually.':changed?'Updated from Public Markets · check dividends and splits.':'No newer daily closes available.'
  render(false,true,changed)
 }
 return {read,used,available,fits,unlink,payoutLink,land,value,report,action,refresh,quotes,appendPrices}
})()
