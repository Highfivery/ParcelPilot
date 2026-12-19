'use strict'
const holdingFields=[['c','Common'],['r','Rare'],['e','Epic'],['l','Legendary'],['b','Passport badges']]
function walletEntry(date){
 return (s.checks||[]).find(r=>r.date===date)
}
function walletSpend(date,at=Infinity){
 const saved=walletEntry(date)
 const used=saved?.at>at?0:saved?.used||0
 const entries=forDay(s.assets,date).filter(x=>!x.at||x.at<=at)
 return Math.max(used,sum(entries,x=>x.cost))
}
function savePlayerStats(d,now=Date.now()){
 const at=+new Date(d.at)
 const hasRent=d.total!==''||d.cash!==''
 const error=message=>warn('statsError',message)
 if(!Number.isFinite(at))return error('Choose a valid capture date and time.')
 const date=localDay(at),past=date<localDay(now),future=at>now
 if(hasRent&&(d.total===''||d.cash===''))return error('Enter both rent balances or leave both blank.')
 if(hasRent&&(![+d.cash,+d.total].every(v=>Number.isFinite(v)&&v>=0&&v<=1e7)||+d.cash>+d.total))return error('Check both amounts. Available rent cannot exceed lifetime rent.')
 if(future){
 if(!hasRent)return error('Enter both rent balances to schedule a reading, or choose Use now.')
 s.nextReading={at,cash:+d.cash,total:+d.total}
 return
 }
 const old=walletEntry(date)
 const older=old?.at&&Math.floor(old.at/1000)>Math.floor(at/1000)
 const wallet=!!d.checkin
 if(wallet&&older&&!past)return error('A newer check-in exists today. Turn off Save wallet check-in to keep only the rent reading.')
 const current=!past&&!older
 if(current&&['ab','d',...holdingFields.map(([k])=>k)].some(k=>d[k]===''||!Number.isInteger(+d[k])||+d[k]<0||+d[k]>(k==='ab'?1e8:1e7)))return error('Review wallet and holdings before saving.')
 const changed=current&&holdingFields.some(([k])=>+d[k]!==s[k])
 if(wallet&&(!Number.isInteger(+d.ab)||d.ab===''||!Number.isInteger(+d.used)||d.used===''))return error('Enter Atlas Bucks and the amount spent, including zero.')
 if(!wallet&&!hasRent&&!changed&&(!current||(+d.ab===s.ab&&+d.d===s.d)))return error('Change a value or select Save wallet check-in.')
 if(hasRent){
 const reading={at,total:+d.total,cash:+d.cash}
 if(!current||(s.readings||[]).some(r=>r.at>at))logReading(reading)
 else{applyReading(reading);accrue(now)}
 }
 if(current){
 s.ab=+d.ab;s.d=+d.d
 if(changed){
 for(const [k] of holdingFields)s[k]=+d[k]
 captureRate()
 }
 }
 if(wallet){
 const entry={date,at,balance:+d.ab,used:+d.used}
 s.checks=[...(s.checks||[]).filter(r=>r.date!==date),entry].sort((a,b)=>a.date.localeCompare(b.date))
 }
}
function playerStats(editDate){
 const entry=walletEntry(editDate)
 const time=editDate?(entry?.at?readingTime(entry.at):editDate+'T00:00:00'):readingTime(Date.now())
 const number=(k,label,value,max=1e7)=>`<label>${label}<input type="number" inputmode="numeric" name="${k}" required min="0" max="${max}" step="1" value="${value}"></label>`
 const rent=(k,label)=>`<label>${label}<input type="number" name="${k}" inputmode="decimal" min="0" max="10000000" step="any" placeholder="Est. ${s[k].toFixed(6)}"></label>`
 const scheduled=s.nextReading?'<div class="scheduleInfo">Rent scheduled for '+readingLabel(s.nextReading.at)+button('cancelReading','Cancel scheduled update','soft')+'</div>':''
 show('Update player stats',scanPanel()+`
 <div class="head"><label for="readingAt">Captured on</label><button type="button" class="soft" id="useNow">Use now</button></div>
 <input type="datetime-local" name="at" id="readingAt" step="1" min="2000-01-01T00:00" required value="${time}">
 <small id="readingHint"></small>
 <section class="statBlock">
 <h3>Wallet</h3>
 <div class="statsPair">${number('ab','Atlas Bucks',s.ab,1e8)}${number('d','Diamonds',s.d)}</div>
 <label class="check"><input type="checkbox" name="checkin" checked>Save wallet check-in</label>
 <div id="spending">${number('used','AB spent by this time',walletSpend(today()),1e8)}<small>Enter spending from midnight through this reading, including logged purchases. We count each amount once.</small></div>
 <div id="deleteDay"></div></section>
 <section class="statBlock"><h3>Rent <small>Optional</small></h3>
 ${rent('total','Lifetime rent earned ($)')}${rent('cash','Available rent ($)')}
 <small>Enter both game balances to record a reading. Leave both blank to keep live rent running.</small>${scheduled}</section>
 <details class="statBlock" id="holdings"><summary>Parcels &amp; passport <small id="holdingCount"></small></summary>
 <div class="statsPair">${holdingFields.map(([k,label])=>number(k,label,s[k])).join('')}</div>
 <small>Corrections apply now and don’t log purchases or deduct AB.</small></details>
 <p id="statsError" role="alert" class="loss"></p>`,'Save stats',d=>savePlayerStats(d),'playerStats')
 const form=modal.querySelector('form'),f=form.elements,input=$('readingAt')
 form.querySelector('.formFoot').prepend($('statsError'))
 $('holdings').addEventListener('invalid',()=>{$('holdings').open=true},true)
 let lastDate='',explicit=!!editDate,walletEdited=false,spendingEdited=false
 function refresh(){
 const at=+new Date(input.value)
 if(!Number.isFinite(at))return
 const date=localDay(at),future=at>Date.now(),old=walletEntry(date)
 const history=date<today()||Math.floor(old?.at/1000)>Math.floor(at/1000)
 if(date!==lastDate){
 f.ab.value=date===editDate||date<today()?old?.balance??'':s.ab
 if(lastDate){spendingEdited=false;walletEdited=false;explicit=false}
 lastDate=date
 }
 if(!spendingEdited)f.used.value=walletSpend(date,at)
 const holdingsChanged=holdingFields.some(([k])=>+f[k].value!==s[k])
 const other=f.total.value!==''||f.cash.value!==''||holdingsChanged||+f.d.value!==s.d
 if(!explicit)f.checkin.checked=(!history||date<today())&&(walletEdited||!other)
 for(const key of ['ab','used','checkin'])f[key].disabled=future
 for(const key of ['d',...holdingFields.map(([k])=>k)])f[key].disabled=future||history
 f.ab.required=!history||f.checkin.checked
 f.used.disabled=future||!f.checkin.checked
 $('spending').hidden=future
 $('holdings').hidden=history||future
 $('holdingCount').textContent=fmt(holdingFields.slice(0,4).reduce((n,[k])=>n+Number(f[k].value),0))+' parcels · '+fmt(+f.b.value)+' badges'
 $('deleteDay').innerHTML=old&&!future?button('removeDay:'+date,'Delete check-in','loss'):''
 input.dataset.scheduled=String(future)
 $('readingHint').textContent=future?'Only rent will be scheduled. Wallet and holdings stay unchanged.':history?'History only. Your current wallet, holdings and live rent stay unchanged.':'Local time. A check-in replaces this date’s wallet entry. Rent readings are kept by time.'
 form.querySelector('[type=submit]').textContent=future?'Schedule rent update':'Save stats'
 $('statsError').textContent=''
 }
 input.oninput=refresh
 form.oninput=e=>{
 if(e.target===input)return
 if(e.target===f.checkin)explicit=true
 if(e.target===f.used)spendingEdited=true
 if(e.target===f.ab||e.target===f.used)walletEdited=true
 refresh()
 }
 $('useNow').onclick=()=>{input.value=readingTime(Date.now());refresh()}
 setupScan()
 refresh()
}
