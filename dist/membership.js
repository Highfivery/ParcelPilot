const clubNames=['Explorer Club','Season Pass']
function memberships(){
 s.members??=[{price:49.99,ab:2700,extra:0,active:false},{price:9.99,ab:0,extra:0,active:false}]
 return s.members
}
const monthlyFees=()=>sum(memberships(),x=>x.active?(x.activePrice??x.price):0)
function memberRow(){
 const fees=monthlyFees()
 return fees?row('Active plans · monthly cost',money(fees))+row('Rent after monthly fees',delta(annual()/12-fees)):''
}
function labNavigation(){
 return '<div class="labTabs"><div class="subnav">'+['Buck packs','Explorer Club','Plot Lab'].map((x,i)=>button('labTab:'+i,x,i===(s.plotTab?2:s.memberTab?1:0)?'selected':'')).join('')+'</div></div>'
}
function buyForGoal(budget,h,event,land=0,badges=0,rentOnly=false){
 const n=owned()+land
 if(!rentOnly&&s.focus&&s.goal===0)return [0,Math.min(Math.floor(budget/200),Math.max(0,s.focus.mark-s.b-badges))]
 if(!rentOnly&&s.focus&&s.goal===2)return [Math.min(Math.floor(budget/100),Math.max(0,s.focus.mark-n)),0]
 let best=[0,0],value=annual(land,badges,h,event)
 for(const b of [0,...levels.filter(x=>x>s.b+badges).map(x=>x-s.b-badges)]){
 const room=Math.floor(budget/100)-2*b
 if(room<0)continue
 for(const cap of limits){
 if(cap<n)continue
 const p=Math.min(room,cap-n),v=annual(land+p,badges+b,h,event)
 if(v>value){value=v;best=[p,b]}
 if(p===room)break
 }}
 return best
}
function memberSimulation(i){
 const c=memberships()[i],sch=labSchedule('sub')
 const h=Math.min(24,sch.h+(i===0?c.extra:0)),ev=sch.event
 const [p,b]=buyForGoal(c.ab,h,ev)
 const run=annual(p,b,h,ev),added=run-annual(0,0,sch.h,ev),first=added/12
 return {c,h,p,b,run,added,first,eligible:i!==0||s.b>=5}
}
function membershipPage(){
 const i=0,{c,h,p,b,run,first,eligible}=memberSimulation(i)
 const fees=monthlyFees(),price=fees+c.price-(c.active?(c.activePrice??c.price):0)
 const {event,h:baseH}=labSchedule('sub'),before=annual(0,0,baseH,event),remaining=c.ab-p*100-b*200
 // Carry unspent AB forward. Previously purchased assets cannot be swapped out.
 let annualLift=0,land=0,badges=0,wallet=0
 for(let month=1;month<=12;month++){
 wallet+=c.ab
 const [dp,db]=buyForGoal(wallet,h,event,land,badges)
 land+=dp;badges+=db;wallet-=dp*100+db*200
 annualLift+=(annual(land,badges,h,event)-before)/12
 }
 const net=annualLift-c.price*12
 const advice=recommendation({p,b,before,after:run,h,event,net,member:c,baseH,eligible,remaining})
 const cfg=(k,l,max,step,min)=>`<label>${l}<input type="number" required min="${min}" max="${max}" step="${step}" data-field="member_${k}" value="${c[k]}"></label>`
 const records=s.logs.map((r,index)=>({...r,index})).filter(r=>r.club===i)
 const settings=card(clubNames[i],
 '<div class="pair">'+cfg('price','Monthly fee ($)',10000,.01,.01)+cfg('ab','Extra AB / month',1000000,1,0)+'</div>'+returnStrip('First month after fee',first-c.price,'Net after 12 months',net)+estimatePicker('sub')+
 cfg('extra','Extra daily boost hours',24,.5,0)+row('Boost coverage',prettyH(h)+'/day')+'<p>This example uses 90 extra AB per day for 30 days. Set extra hours to zero if already included in your schedule.</p>'+
 '<div class="term">First reward batch</div>'+row('Parcels / badges',fmt(p)+' / '+fmt(b))+row('Unused rewards',fmt(remaining)+' AB'),charm('club'))
 const report=card('Cost and return',row('First month · extra rent',delta(first))+row('First month · after fee',delta(first-c.price))+row('Monthly rent after all fees',delta(run/12-price))+
 row('12 monthly payments',money(c.price*12))+row('12 months · net change',delta(net))+
 labGoal(p,b,run,c.price,true)+'<small>Assumes rewards arrive at the start of each month. Unused Bucks roll forward. Rarity, boost tiers and rewards can change.</small>')
 return '<div class="labFlow">'+settings+'<div>'+advice+(c.ab?allocationGuide(c.ab,p,b,h,event,true):'')+report+'</div></div>'+rentPreview({before,after:run,p,b,h,event,remaining,member:true})+
 '<article class="unitCost">'+row('AB per $1 · '+clubNames[i],fmt(+(c.ab/c.price).toFixed(1)))+row('AB per $1 · best pack',fmt(+bestRate().toFixed(1)))+'</article>'+`<div class="grid equal">
 ${card('My subscriptions',memberships().map((x,j)=>row(clubNames[j]+'<small>'+money(x.active?(x.activePrice??x.price):x.price)+'/month · '+(x.active?'Active':'Inactive')+'</small>',j?button('challenges','Manage pass','soft'):button('memberToggle:'+j,x.active?'Mark inactive':'Mark active','soft'))).join('')+row('Recurring cost per year',money(fees*12))+'<p>Mark active to save your current price. To change it, mark inactive and reactivate. Status only affects projected costs. You still need to record payments and rewards. This does not subscribe you or cancel a membership.</p>')}
 ${card(clubNames[i]+' history',row('Paid to date',money(sum(records,r=>r.price)))+row('Extra Bucks recorded',fmt(sum(records,r=>r.ab))+' AB')+button('charge:'+i,'Log payment','primary wide')+'<p>Edit each payment in Activity as you claim rewards. Link purchases funded by the rewards to measure payback.</p>'+button('report:3','Subscription performance','soft'))}
 </div>`
}
function importMembership(m,u){
 if(!u.members)return
 if(!Array.isArray(u.members)||u.members.length!==2)throw Error()
 m.members=u.members.map(({price,ab,extra,active,activePrice})=>{
 if(!Number.isFinite(price)||price<.01||price>10000||!Number.isInteger(ab)||ab<0||ab>1e6||!Number.isFinite(extra)||extra<0||extra>24)throw Error()
 return {price,ab,extra,active:!!active,activePrice:Number.isFinite(activePrice)&&activePrice>0&&activePrice<=10000?activePrice:price}
 })
}
