// Cash records are separate from gross rent and purchase simulations.
paths.Withdrawals='M20 9V6H5a2 2 0 0 1 0-4h13v4M3 4v15q0 2 2 2h15V16M22 10h-6a3 3 0 0 0 0 6h6zM16 13h.1'
const redemption='https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/43-how-do-i-redeem-cash-out-my-virtual-rent-for-real-world-currency-usd-cad-etc/'
const usd=n=>'$'+fmt(n)
const payoutModes=['As soon as possible','About weekly','About monthly','Custom amount']
function cashPlan(){
 const daily=annual()/365,received=s.payouts.reduce((v,x)=>v+(x.paid?x.amount:0),0),pending=s.payouts.reduce((v,x)=>v+(x.paid?0:x.amount),0)
 const target=s.focus?([4,5].includes(s.goal)?s.focus.reserve:5):[5,Math.max(5,Math.round(daily*7)),Math.max(5,Math.round(daily*365/12)),s.payTarget][s.payMode]
 const floor=Math.floor(s.cash),available=floor>=5?floor:0
 const daysFor=n=>s.cash>=n?0:daily?Math.ceil((n-s.cash)/daily):Infinity
 const days=daysFor(target)
 const when=d=>{
 if(!Number.isFinite(d))return 'No rent yet'
 if(d<=0)return 'Ready now'
 if(d>36500)return 'Over 100 years'
 const date=new Date((dayNo(today())+d)*86400000).toISOString().slice(0,10)
 return shortDate(date)+' · '+d+'d'
 }
 const task=!daily&&s.cash<target?'Add parcels to earn rent':!days?'Redeem '+usd(available)+' in Atlas Earth':'Next target · '+when(days)
 const tip=!days?'Your balance covers the target. Redeem whole dollars and leave the fractional balance in your account.':!daily?'Enter your parcels in Overview to estimate a date.':(available?'You could redeem '+usd(available)+' now. ':'')+'Wait for '+usd(target)+' to follow your plan. You need '+money(target-s.cash)+' more from the entered balance.'
 return {target,available,days,daysFor,when,received,pending,daily,task,tip}
}
function withdrawalPage(){
 const p=cashPlan(),cost=s.logs.reduce((a,r)=>a+r.price,0)
 const history=s.payouts.map((x,i)=>({...x,i})).sort((a,b)=>b.date.localeCompare(a.date)||b.i-a.i)
 const balanceLabel='Live estimate · last baseline '+clockLabel(s.anchor)
 return `<div class="grid equal payouts">
 ${card('Next withdrawal',`<div class="payAmount">${liveMoney('cash')} <span> / ${usd(p.target)}</span></div>${bar(s.cash,p.target)}
 <p>${s.focus&&[4,5].includes(s.goal)?'Your selected payout target is '+usd(p.target)+'.':'Minimum request · $5 in whole dollars.'}</p>
 ${row('Redeemable from this balance',usd(p.available))}
 ${row('Earliest $5 request',p.when(p.daysFor(5)))}
 ${button('sync','Update balances','soft wide')}<small>${balanceLabel}</small>`,button('instructions','How to redeem'),'nextPay')}
 ${card('Cash received',row('Completed withdrawals',money(p.received))+row('Purchases logged',money(cost))+row('Net cash flow',delta(p.received-cost))+memberRow()+
 '<p>Only completed payouts count toward cash flow. Include purchases and withdrawals from the same period. Lifetime rent stays unchanged.</p>',button('page:3','View ROI'))}
 ${card('Stocks vs. parcels','<p>Compare your '+money(p.target)+' goal with new land or track investments from received withdrawals.</p>',button('report:5','Investments ›','soft'),'full')}
 ${conversionCard()}
 ${card('Withdrawal history',history.length?history.map(x=>`<div class="payRow"><div><strong>${money(x.amount)}</strong><small>${shortDate(x.date)}${x.note?' · '+esc(x.note):''}</small></div><div><span class="tag ${x.paid?'gain':''}">${x.paid?'Received':'Pending'}</span>${x.paid?investments.payoutLink(x.i):button('paid:'+x.i,'Mark received','soft')}${button('editPay:'+x.i,'Edit')}</div></div>`).join(''):'<p>No withdrawals recorded yet. After redeeming in Atlas Earth, log the request here and mark it received when it arrives.</p>',button('pay','+ Add entry'),'full')}
 </div>`
}
function logPayout(index=-1,recommended=0){
 const editing=index>=0,p=cashPlan()
 const item=s.payouts[index]||{date:today(),paid:false,note:'',amount:recommended|| (p.available?(s.focus&&[4,5].includes(s.goal)?Math.min(p.available,p.target):p.available):'')}
 show(editing?'Edit withdrawal':'Log withdrawal',`
 <p>Record a request already made in Atlas Earth. This form cannot transfer money.</p>
 <div class="pair"><label>Request date<input type="date" required min="2000-01-01" max="${today()}" name="date" value="${item.date}"></label>
 <label>Amount ($)<input id="payoutAmount" name="amount" type="number" required min="5" step="1" max="10000000" value="${item.amount}"></label></div>
 <label>Status<select name="status"><option>Pending</option><option ${item.paid?'selected':''}>Received</option></select></label>
 <label>Note (optional)<input name="note" maxlength="80" value="${esc(item.note)}" placeholder="e.g. PayPal"></label>
 ${editing?'<label class="check"><input type="checkbox" name="adjust" '+(item.deducted?'checked':'')+'>Adjust available rent by the amount changed</label>'+button('deletePay:'+index,'Delete entry','loss'):'<label class="check"><input type="checkbox" id="subtract" name="subtract" '+(p.available?'checked':'')+'>Subtract from available rent</label><small id="payHint"></small>'}
 <p id="payWarn" class="loss"></p>
 ` ,'Save withdrawal',d=>{
 const r={date:d.date,amount:+d.amount,paid:d.status==='Received',note:d.note.trim()}
 if(editing){
 if(!investments.fits(index,r))return warn('payWarn','Check linked investments. Keep this withdrawal received, dated on or before the first trade and large enough to cover all trades.')
 const diff=d.adjust?r.amount-item.amount:0
 if(diff>s.cash)return warn('payWarn','Not enough rent to increase this deduction.')
 s.cash-=diff;r.deducted=item.deducted&&(!diff&&item.amount===r.amount||!!d.adjust)
 s.payouts[index]=r
 }
 else{
 if(d.subtract&&r.amount>s.cash)return warn('payWarn','Insufficient rent.')
 r.deducted=!!d.subtract;s.payouts.push(r)
 if(d.subtract){s.cash=+(s.cash-r.amount).toFixed(10);s.cashDate=today()}
 }
 page=5
 })
 if(!editing){
 const hint=()=>{
 const amount=$('payoutAmount'),subtract=$('subtract').checked
 amount.max=subtract?p.available:10000000
 $('payHint').textContent=subtract?(+amount.value>p.available?'Exceeds the recorded balance. Update your rent or uncheck this for a past withdrawal.':'Balance after deduction: '+money(s.cash-Number(amount.value))):'Leave off if your balance already reflects this withdrawal. Current rent: '+money(s.cash)+'.'
 }
 $('payoutAmount').oninput=hint;$('subtract').onchange=hint;hint()
 }
}
function importCash(m,u){
 m.payMode=[0,1,2,3].includes(u.payMode)?u.payMode:0
 m.payTarget=Number.isInteger(u.payTarget)&&u.payTarget>=5&&u.payTarget<=1e6?u.payTarget:10
 const valid=d=>validDateKey(d)&&d<=today()
 if(valid(u.cashDate))m.cashDate=u.cashDate
 m.payouts=(u.payouts||[]).map(({amount,date,paid,note,deducted})=>{
 if(!valid(date)||!Number.isInteger(amount)||amount<5||amount>1e7||typeof note!=='string'||typeof paid!=='boolean')throw Error()
 return {date,amount,paid,note,deducted:!!deducted}
 })
}
