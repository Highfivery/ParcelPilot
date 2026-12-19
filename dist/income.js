paths['AB income']=paths.coin
const sources=['Mayor','Governor','President','Other title','Ad rewards','Diamond wheel','Challenges','Daily login','Arcade','Surveys','Minigames','Other']
function incomeTotal(days=Infinity){
 const now=dayNo(today())
 return sum(s.income.filter(r=>now-dayNo(r.date)<days&&dayNo(r.date)<=now),r=>r.ab)
}
function earnedPace(){
 const p=pace()
 return p.days?{rate:Math.max(0,p.rate),label:'wallet check-ins'}:{rate:incomeTotal(7)/7,label:'logged rewards over 7 days'}
}
function incomePage(){
 const days=[7,30,Infinity][s.incomeWindow],now=dayNo(today())
 const data=s.income.map((x,i)=>({...x,i})).filter(x=>now-dayNo(x.date)<days&&now>=dayNo(x.date)).sort((a,b)=>b.date.localeCompare(a.date)||b.i-a.i)
 const earned=incomeTotal(days),vip=sum(data,x=>x.source<4?x.ab:0)
 const totals=new Map()
 for(const r of data){
 const key=sources[r.source]+(r.place?' · '+r.place:'')
 totals.set(key,(totals.get(key)||0)+r.ab)
 }
 const chart=[...totals].sort((a,b)=>b[1]-a[1]).map(([name,count])=>row(esc(name),fmt(count)+' AB')+bar(count,earned)).join('')
 const paceInfo=earnedPace()
 return `<div class="grid equal">
 ${card('Bucks earned',segments('incomeWindow',['7 days','30 days','All time'])+`<h3 class="figure">${fmt(earned)} AB</h3>`+row('Title rewards',fmt(vip)+' AB')+row('Other rewards',fmt(earned-vip)+' AB')+row('Wallet now',fmt(s.ab)+' AB')+button('checkin','Update wallet check-in','soft wide'))}
 ${card('By source & location',chart||'<p>Log a title payout by location or add other free Bucks. Your breakdown will appear here.</p>',button('income','Add reward'))}
 ${card('Planning pace',row('Free Bucks per day',fmt(+paceInfo.rate.toFixed(2))+' AB')+'<p>Based on '+paceInfo.label+'. Two dated wallet check-ins take priority over the 7-day income average. Rewards already in your balance are never added to that pace again. Update your end-of-day balance after logging income.</p>'+button('page:1','View plan'))}
 ${card('Title payouts','<p>Log each location separately to see which titles earn the most. For a badge commission, enter the number of paid badge sales or the actual AB received. No future sales are assumed beyond your observed pace.</p><a target="_blank" rel="noopener" href="https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/61-when-do-i-receive-my-badge-income-payout/">Atlas Earth badge income guide</a>')}
 ${card('Income history',data.map(r=>row(esc(sources[r.source])+(r.place?' · '+esc(r.place):'')+'<small>'+shortDate(r.date)+(r.note?' · '+esc(r.note):'')+'</small>',fmt(r.ab)+' AB '+button('editIncome:'+r.i,'Edit'))).join('')||'<p>No entries for this period.</p>',button('income','+ Add entry'),'full')}</div>`
}
function incomeEntry(i=-1,source=0){
 const old=s.income[i],r=old||{date:today(),ab:'',place:'',note:'',source,credit:false}
 show(old?'Edit Bucks income':'Log Bucks income',`<label>Source<select name="source" id="rewardSource">${sources.map((x,k)=>`<option value="${k}" ${k===r.source?'selected':''}>${x}</option>`).join('')}</select></label>
 <label>Location or title (optional)<input name="place" value="${esc(r.place)}" list="places" maxlength="70" placeholder="City or region"><datalist id="places">${[...new Set(s.income.map(x=>x.place).filter(Boolean))].map(x=>'<option value="'+esc(x)+'"></option>').join('')}</datalist></label>
 <label>Date earned<input type="date" name="date" min="2000-01-01" max="${today()}" required value="${r.date}"></label>
 <div class="pair"><label id="salesLabel">Badge sales<input type="number" id="sales" min="0" max="500000" placeholder="Optional"></label><label>Bucks earned<input type="number" min="1" max="10000000" required name="ab" id="earnedAB" value="${r.ab}"></label></div>
 <small id="saleGuide">20 AB per paid badge sale. You can enter your actual payout directly.</small>
 <label>Note (optional)<input name="note" value="${esc(r.note)}" maxlength="80"></label>
 <label class="check"><input type="checkbox" name="credit" ${r.credit?'checked':''}>Add these Bucks to my wallet</label>
 <small>Leave off if already counted in your balance. Edits replace the original wallet adjustment.</small>
 ${old?button('dropIncome:'+i,'Delete entry','loss'):''}<p id="incomeWarn" class="loss"></p>`,'Save income',d=>changeIncome(i,{date:d.date,ab:+d.ab,source:+d.source,place:d.place.trim(),note:d.note.trim(),credit:!!d.credit}))
 const refresh=()=>{$('salesLabel').hidden=$('saleGuide').hidden=+$('rewardSource').value>=4}
 $('rewardSource').onchange=refresh;refresh()
 $('sales').oninput=()=>$('earnedAB').value=+$('sales').value*20||''
 $('earnedAB').oninput=()=>$('sales').value=''
}
function changeIncome(i,x){
 const old=s.income[i]
 const balance=s.ab-(old?.credit?old.ab:0)+(x?.credit?x.ab:0)
 if(balance<0||balance>1e8)return warn('incomeWarn','Check your wallet balance before reversing this credit.')
 s.ab=balance
 if(!x)s.income.splice(i,1)
 else if(old)s.income[i]=x
 else s.income.push(x)
 page=6
}
function importIncome(m,u){
 m.income=(u.income||[]).map(({source,ab,date,note,place,credit})=>{
 if(!Number.isInteger(source)||!sources[source]||!Number.isInteger(ab)||ab<1||ab>1e7||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(dayNo(date))||typeof note!=='string'||typeof place!=='string')throw Error()
 return {source,ab,date,note,place,credit:!!credit}
 })
}
