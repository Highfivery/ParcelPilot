const goalOptions=[
 ['Unlock a passport bonus','Collect badges for a permanent rent increase.','badge'],
 ['Earn more per month','Set a monthly rent target.','bolt'],
 ['Grow my land','Reach a parcel count while watching tier drops.','Boost tiers'],
 ['Recover my spending','Track paid withdrawals against cash purchases.','Purchases'],
 ['Cash out','Save for a specific withdrawal.','Withdrawals'],
 ['Grow and withdraw','Grow monthly rent while reserving cash for payouts.','coin']
]
function goalPicker(){
 show('What’s your goal?',goalOptions.map(([label,desc,ic],i)=>button('choose:'+i,charm(['badge','income','land','pack','cash','club'][i])+'<span>'+label+'<small>'+desc+'</small></span>'+(s.focus&&i===s.goal?icon('check'):''),'pick option'+(s.focus&&i===s.goal?' currentPick':''))).join(''))
}
function defaultLand(){
 const n=owned(),cap=limits.find(x=>x>n&&isFinite(x))
 return cap||n+100
}
function setGoal(i){
 const prev=s.focus&&s.goal===i
 const moneyField=(name,label,value,min,step)=>`<label>${label}<input name="${name}" type="number" min="${min}" max="100000" step="${step}" required value="${value}"></label>`
 let fields=''
 if(i===0){
 const available=levels.filter(v=>v>s.b)
 if(!available.length)return show('Passport complete','<p>You already have the maximum 25% bonus.</p>'+button('goal','Choose another goal'))
 fields='<label>Target bonus<select name="mark">'+available.map(v=>'<option value="'+v+'" '+(prev&&v===s.focus.mark?'selected':'')+'>'+bonus(v)+'% · '+v+' badges</option>').join('')+'</select></label>'
 }
 if(i===1||i===5)fields=moneyField('mark','Monthly rent target ($)',prev?s.focus.mark:Math.max(s.target,Math.ceil(annual()/12+1)),.01,.01)
 if(i===2)fields='<label>Target parcel count<input type="number" name="mark" required min="'+(owned()+1)+'" max="50000000" value="'+(prev&&s.focus.mark>owned()?s.focus.mark:defaultLand())+'"></label><p>The next suggested stopping point keeps you at the top of a boost tier.</p>'
 if(i===4||i===5)fields+=moneyField('reserve',i===4?'Withdrawal amount ($)':'Keep this much for each payout ($)',prev?s.focus.reserve:s.payTarget,5,1)
 if(i===3)fields='<p>Only withdrawals marked received count toward recovering your cash purchases. Reinvested rent stays separate.</p>'
 show(goalOptions[i][0],fields,'Set goal',d=>{
 const f=finance()
 s.goal=i;s.focus={mark:+d.mark||0,reserve:+d.reserve||5,since:Date.now(),received:f.received}
 if(i===1||i===5)s.target=s.focus.mark
 if(i===4||i===5){s.payTarget=s.focus.reserve;s.payMode=3}
 s.mode=0;s.period=i===1||i===5?2:s.period;page=1;window.scrollTo(0,0)
 })
}
function rentNeeds(target,h,event){
 const n=owned()
 let best
 for(const b of [0,...levels.filter(x=>x>s.b).map(x=>x-s.b)]){
 for(const limit of limits.filter(x=>x>=n)){
 const band=limits.indexOf(limit)
 let low=band?Math.max(0,limits[band-1]+1-n):0,high=isFinite(limit)?limit-n:5e7
 if(annual(high,b,h,event)<target*12)continue
 while(low<high){const m=Math.floor((low+high)/2);if(annual(m,b,h,event)>=target*12)high=m;else low=m+1}
 const cost=low*100+b*200
 if(!best||cost<best.cost)best={cost,p:low,b}
 break
 }}
 return best
}
// Rank whole passport milestones against safe parcels by annual rent per AB.
// Never price a tier crossing as a single marginal parcel.
function nextGrowth(p,b,land=0,badges=0){
 const n=owned()+land,room=limits[tier(n)]-n
 const qty=Math.min(p,room)
 const need=b?Math.min(b,levels.find(v=>v>s.b+badges)-s.b-badges):0
 const before=annual(land,badges)
 const badgeYield=need?(annual(land,badges+need)-before)/(need*200):0
 const landYield=qty?(annual(land+qty,badges)-before)/(qty*100):0
 const badge=need>0&&(!qty||badgeYield>landYield)
 return {badge,count:badge?need:qty||p,room,compared:!!(need&&qty),badgeYield,landYield}
}
function objective(){
 const n=owned(),cap=limits[tier(n)],left=cap-n,f=s.focus,w=finance(),y=annual(),sch=boostStats()
 if(!f)return {left,cap,title:'Choose your goal',task:'Pick what you want to achieve. We’ll tailor the app to it.',act:'goal',cta:'Choose goal',progress:'',tip:'',unit:'',cost:''}
 let current=0,target=f.mark,title=goalOptions[s.goal][0],unit='',task='',tip='',act='goal',cta='Change goal',p=0,b=0,cost='',done=false
 let next=[],amount=0,purchase=null
 const follow=(title,text)=>next.push({title,text})
 const step=(a,t,action,label)=>{next=[];task=a;tip=t;act=action;cta=label}
 const cashOut=(needed,waiting)=>{if(waiting>0&&needed<=waiting)step('Wait for your pending payout',money(waiting)+' is pending. Mark it received only after it arrives.','page:5','Review withdrawals')
 else{
 const ask=Math.max(5,Math.ceil(needed-waiting));amount=ask
 if(w.available>=ask)step('Withdraw '+usd(ask)+' in Atlas Earth','Check your actual game balance, then record the payout here.','pay','Log withdrawal')
 else if(!y)step('Add your first parcel','Your current holdings produce no rent yet.','newAsset','Log land')
 else step('Save '+money(ask-s.cash)+' more','Estimated ready '+w.when(w.daysFor(ask))+'. Keep your rent available for the payout.','page:5','View withdrawals')
 if(act==='newAsset')follow('Start earning rent','Log the actual rarity, then check the updated withdrawal date.')
 else if(act!=='pay')follow('Withdraw '+usd(ask)+' in Atlas Earth','Check the balance in your game, then log the request as pending.')
 follow('Confirm the payout','Mark it received in Activity once the money arrives.')
 }}
 if(s.goal===0){title='Unlock +'+bonus(target)+'% rent';unit=' badges';current=s.b;b=Math.max(0,target-s.b)}
 if(s.goal===2){title='Reach '+fmt(target)+' parcels';unit=' parcels';current=n;p=Math.max(0,target-n)}
 if(s.goal===3){
 current=w.received;target=w.spent
 if(!target){step('Log a past cash purchase','Add any packs or subscription payments you’ve already made to establish your recovery target.','packlogBlank','Log past purchase')
 follow('Record past withdrawals','Mark payments you already received so your remaining balance is accurate.')}
 else cashOut(w.pending>=target-current?target-current:Math.max(5,Math.min(w.available,Math.ceil(target-current-w.pending))),w.pending>=target-current?w.pending:0)
 }
 if(s.goal===4){
 target=f.reserve;title='Cash out '+usd(target)
 const paid=Math.max(0,w.received-f.received)
 current=Math.min(target,s.cash+paid+w.pending)
 done=paid>=target
 cashOut(target-paid,w.pending)
 }
 if(s.goal===1||s.goal===5){
 title=money(target)+' monthly rent';current=y/12
 if(current<target){
 if(annual(0,0,24,sch.event)/12>=target){
 let h=sch.h;while(h<24&&annual(0,0,h,sch.event)/12<target)h=Math.min(24,h+.5)
 step('Boost for '+prettyH(h)+' a day','Add '+prettyH(h-sch.h)+' per day to your current average of '+prettyH(sch.h)+'. No new parcels needed at this event rate.','boost','Log boost')
 follow('Track your boost time','Log each ad after watching it. Keep the 50× estimate at '+prettyH(sch.event)+' per month.')
 follow('Check your monthly pace','At '+prettyH(h)+'/day, your estimated rent is '+money(annual(0,0,h,sch.event)/12)+'/month. Review your boost settings as your average changes.')
 }else{
 const best=rentNeeds(target)
 if(best){p=best.p;b=best.b}
 else step('Log more boost time','This target is beyond the supported parcel range at your current boost rate.','boost','Log boost')
 }
 }
 }
 if(s.goal!==4)done=target>0&&current>=target
 if(p||b){
 const price=100*p+200*b,short=Math.max(0,price-s.ab),reserve=s.goal===5?f.reserve:0
 const first=nextGrowth(p,b),badge=first.badge
 const after=annual(p,b),jump=!badge&&left===0&&annual(1)<y
 const batch=first.count,each=badge?200:100
 const count=badge||jump?batch:Math.min(batch,Math.max(1,Math.floor(s.ab/each)))
 const want=count*each,gap=Math.max(0,want-s.ab),convert=Math.ceil(gap/25)
 const items=fmt(count)+' '+(badge?'badge':'parcel')+(count===1?'':'s')
 const gain=annual(badge?0:count,badge?count:0)-y
 const why=(badge?'The passport bonus rises from '+bonus(s.b)+'% to '+bonus(s.b+count)+'% at '+fmt(s.b+count)+' badges.':jump?'Buy the full batch together to avoid staying at a lower rent rate.':!left?'Your boost changes to '+rates[tier(n+count)]+'×.':'This keeps your '+rates[tier(n)]+'× tier.')+
 (first.compared?(badge?' This milestone earns more per AB than parcels.':' Parcels earn at least as much per AB as the next badge bonus.'):'')
 const buy='Buy '+items
 const buying='Spend '+fmt(want)+' AB in Atlas Earth. '+why
 if(!gap){
 step(buy, buying,'newAsset','Log purchase')
 purchase={b:badge?count:0,count}
 }else if(convert<=1e6&&Math.floor(s.cash)>=convert+reserve&&s.goal!==2&&gain>0&&convert/gain<=3){
 amount=convert
 step('Convert '+usd(convert)+' to '+fmt(convert*25)+' AB','Convert rent in Atlas Earth at 25 AB per dollar. You’ll keep '+money(s.cash-convert)+' in rent.','convert','Log conversion')
 follow(buy,buying)
 }else{
 const eta=earnedPace().rate>0?' About '+forecast(gap)+' at your current pace.':pace().days?' Your wallet hasn’t grown recently. Check for unlogged spending.':' Check in on two different days to estimate a date.'
 step('Save '+fmt(gap)+' more AB','You have '+fmt(s.ab)+' of the '+fmt(want)+' AB needed for '+items+'.'+eta,'checkin','Update wallet')
 follow(buy,buying)
 }
 const remain=price-want
 if(remain>0){
 const leftAB=Math.max(0,s.ab+(!gap?0:act==='convert'?convert*25:gap)-want)
 const bought=badge?0:count,added=badge?count:0
 const second=nextGrowth(p-bought,b-added,bought,added)
 const qty=second.count,room=second.room,total=n+bought+qty
 const price2=qty*(second.badge?200:100),shortfall=Math.max(0,price2-leftAB)
 const funds=shortfall?'Save '+fmt(shortfall)+' more AB. ':'Your wallet covers this. '
 if(second.badge){
 const milestone=s.b+added+qty
 follow('Aim for '+fmt(milestone)+' badges',fmt(qty)+' more badge'+(qty===1?' costs ':'s cost ')+fmt(price2)+' AB and '+(qty===1?'raises':'raise')+' your bonus to '+bonus(milestone)+'%.')
 }else if(!room){
 follow('Save for the tier jump','At '+fmt(cap)+' parcels, stop buying until you can afford '+fmt(qty)+' more together ('+fmt(price2)+' AB). Check the tier comparison before buying.')
 }else{
 const fill=qty===room
 const explanation=second.compared?' This earns more per AB than the next badge bonus.':''
 follow((fill?'Fill the '+rates[tier(n)]+'× tier · ':'Aim for ')+fmt(total)+' parcels',
 'Buy '+fmt(qty)+' more parcel'+(qty===1?'':'s')+' for '+fmt(price2)+' AB. '+funds+(fill?'Stop before '+fmt(cap+1)+', where the boost drops to '+rates[tier(n)+1]+'×.':'Log actual rarities to refine the forecast.')+explanation)
 }
 }
 else follow('Check your new rent','Expected '+money(after/12)+'/month once logged, a change of '+money((after-y)/12)+'/month. Parcel rarity can change the result.')
 if(p>left&&after<annual(left,b)&&s.goal===2){
 const k=plotEstimate(0,Date.now(),2).recovery
 if(!left){
 step('Hold at '+fmt(cap)+' parcels','Your target drops the boost to '+rates[tier(n+p)]+'× and would reduce estimated rent by '+money((y-after)/12)+'/month.','page:4','Compare boost tiers')
 }else{
 next=next.slice(0,act==='checkin'?1:0)
 follow('Stop at '+fmt(cap)+' parcels',(left>count?'Buy '+fmt(left-count)+' more after this step. ':'')+'Buying past the cap drops your boost to '+rates[tier(n)+1]+'×.')
 }
 if(k!=null)follow('Consider a target of '+fmt(n+k)+' parcels','Save '+fmt((k-left)*100)+' AB at the tier cap for a single jump that restores projected rent.')
 }
 cost=row('To reach your target',[p&&fmt(p)+' parcel'+(p===1?'':'s'),b&&b+' badge'+(b===1?'':'s')].filter(Boolean).join(' + '))+row('Total cost remaining',fmt(price)+' AB')+row('In your wallet',fmt(s.ab)+' AB')+(short?row('Time to save '+fmt(short)+' AB',forecast(short)):'')+row('Expected annual change',delta(after-y))
 }
 if(done)step('Goal reached','This milestone stays here until you choose another goal.','goal','Choose next goal')
 if(s.goal===5){
 title+=' + '+usd(f.reserve)+' payouts'
 cost=row('Payout reserve',money(s.cash)+' / '+usd(f.reserve))+cost
 if(w.available>=f.reserve){done=false;amount=f.reserve;step('Withdraw '+usd(f.reserve)+' in Atlas Earth','Log the payout, then continue growing your monthly rent.','pay','Log withdrawal')
 follow('Track the payout','Mark it received only after the money arrives.')
 follow('Rebuild your reserve','Keep the next '+usd(f.reserve)+' in rent while you work on your monthly target.')}
 else if(done){done=false;cashOut(f.reserve,0)}
 }
 const format=x=>unit?fmt(x):money(x),ratio=target?Math.min(100,Math.floor(current/target*100)):0
 const progress=row(format(current)+' of '+format(target)+unit,(done?'Complete':ratio+'%'))+bar(current,target)+(s.goal===5?'<small class="reserveProgress">Payout reserve · '+money(Math.min(f.reserve,s.cash))+' of '+usd(f.reserve)+'</small>':'')
 if(s.goal===5&&act!=='pay'&&!done&&current<target)follow('Withdraw '+usd(f.reserve)+' when ready','Keep your rent available. '+(y?'Estimated payout date at today’s rate · '+w.when(w.daysFor(f.reserve))+'. ':'')+'Confirm the balance in Atlas Earth.')
 return {left,cap,title,task,tip,act,cta,cost,current,target,unit,progress,ratio,done,p,b,next,amount,purchase}
}
function planBasis(compact=false){
 const x=boostStats()
 const label=(x.auto?'Logged':'Custom')+' · '+prettyH(x.h)+'/day'+(x.event?' · '+prettyH(x.event)+' at 50×/mo':'')
 if(compact)return button('boostDetails',icon('bolt')+label+' ›','planBasis')
 const logged=annual(0,0,x.loggedH,x.loggedEvent)/12
 return '<div class="planSource">'+button('boostDetails',icon('bolt')+' Plan uses '+label+' ›','planBasis')+
 (x.auto?'':('<small>Overview uses logged boosts · '+money(logged)+'/mo</small>'+button('useLogged','Use logged boosts','soft')) )+'</div>'
}
function goalPanel(compact=false){
 const g=objective()
 if(!s.focus)return card(icon('Goal planner')+'Your goal','<h3>What are you working toward?</h3><p>Choose once to personalize your next step, purchase estimates and withdrawals.</p>'+button('goal','Choose goal','primary wide'),'','goal')
 return card(icon('Goal planner')+(g.done?'Goal reached':'My goal'),'<h3>'+g.title+'</h3>'+g.progress+planBasis(true)+'<div class="task">'+g.task+'</div>'+(compact?button('page:1','View my plan','soft wide'):'<p>'+g.tip+'</p>'+button(g.act,g.cta,'primary wide')),button('goal','Change goal'),'goal')
}
function goalStrip(){
 const g=objective()
 return button(s.focus?'page:1':'goal',icon('Goal planner')+'<span>'+g.title+'</span> ›','goalLink')
}
function planner(){
 const art=['badge','income','land','pack','cash','club']
 if(!s.focus)return `<section class="planStart"><h2>What do you want to achieve?</h2><p>Choose a goal to get a step-by-step plan based on your land, wallet and boosts.</p><div class="planChoices">${goalOptions.map(([title,desc],i)=>button('choose:'+i,charm(art[i])+'<span>'+title+'<small>'+desc+'</small></span>›','planChoice')).join('')}</div></section>`
 const g=objective(),w=finance(),cash=[3,4].includes(s.goal),mix=s.goal===5
 const display=v=>g.unit?fmt(v):money(v)
 const label=['Badges','Monthly rent','Parcels','Cash recovered','Payout funded','Monthly rent'][s.goal]
 const details=g.target?label+' · '+display(g.current)+' of '+display(g.target):'Log your spending to set a target'
 const note=mix?'Payout reserve · '+money(s.cash)+' / '+usd(s.focus.reserve):s.goal===4?'Progress includes available rent and pending payouts.':g.done?'You’ve reached this milestone.':''
 const title=g.title
 const action=g.act==='pay'?'planPay':g.act==='convert'?'planConvert':g.act==='newAsset'&&g.purchase?'planAsset':g.act
 const taskIcon=({pay:'cash',convert:'exchange',boost:'boost',newAsset:g.purchase?.b?'badge':'land',checkin:'income',packlogBlank:'pack'})[g.act]||art[s.goal]
 const steps=g.next.map((item,i)=>`<li><b>${i+2}</b><div><strong>${item.title}</strong><small>${item.text}</small></div></li>`).join('')
 const landTier=tier(owned()),finite=Number.isFinite(g.cap)
 const tierBox=finite&&[1,2,5].includes(s.goal)&&!g.done?`<div class="planTier"><div class="head"><b>${rates[landTier]}× tier</b><strong>${fmt(owned())} / ${fmt(g.cap)} parcels</strong></div>${bar(owned()-(limits[landTier-1]||0),g.cap-(limits[landTier-1]||0))}<small>${g.left?fmt(g.left)+' more for '+fmt(g.left*100)+' AB':'Tier full'} · ${rates[landTier+1]}× at ${fmt(g.cap+1)}</small>${button('compareTier:'+(g.left||1),g.left?'Preview filling this tier ›':'Preview the next tier ›')}</div>`:''
 const stats=g.cost||row('Estimated monthly rent',money(annual()/12))+row('Current rent balance',liveMoney('cash'))+(cash?row('Pending',money(w.pending))+row('Received',money(w.received)):row('Atlas Bucks',fmt(s.ab)+' AB'))
 const support=(cash||mix?button('report:5','Stocks vs. parcels','soft'):'')+(cash?button('page:5','Withdrawals','soft')+button('page:3','Purchases','soft'):button('page:9','Daily check-in','soft')+button('page:8','Performance','soft'))
 return `<div class="planWrap">
 <article class="planHero"><div class="planRing" style="--pct:${g.ratio}%"><strong>${g.ratio}%</strong></div>
 <div><div class="planLabel">${goalOptions[s.goal][0]}</div><h2>${title}</h2><div>${details}</div>${note?'<small>'+note+'</small>':''}</div>
 ${button('goal','Change goal','planChange')}</article>
 ${planBasis()}
 <div class="planColumns">
 <article class="roadmap"><div class="planNow">${charm(taskIcon)}<div><div class="planLabel">${g.done?'Milestone complete':'Step 1 · Do this next'}</div><h2>${g.task}</h2></div></div>
 <p>${g.tip}</p>${button(action,g.cta,'primary wide')}
 ${['pay','convert','newAsset','boost'].includes(g.act)?'<small class="planHint">Record only actions you’ve completed in Atlas Earth.</small>':''}
 ${steps?'<ol class="planSteps">'+steps+'</ol>':''}</article>
 <div class="planMathBox"><article><div class="head"><h2>Plan details</h2>${button('quick','Update stats')}</div>${tierBox}${stats}${memberRow()}${seasonLink()}</article>
 <div class="planTools">${support}</div></div></div>
 <details class="fold planTracking"><summary>Wallet history & boost tracker</summary><div class="grid equal">${tracker()}${boostPanel()}</div></details>
 </div>`
}
function labGoal(p,b,after,fee=s.cost,member=false){
 if(!s.focus)return ''
 const g=objective(),w=finance()
 let impact=''
 if(s.goal===0)impact=fmt(s.b+b)+' of '+g.target+' badges · +'+bonus(s.b+b)+'% rent'
 if(s.goal===2)impact=fmt(owned()+p)+' of '+fmt(g.target)+' parcels · '+rates[tier(owned()+p)]+'× boost'
 if(s.goal===1||s.goal===5)impact=money(after/12)+' of '+money(g.target)+' per month'
 if(s.goal===3)impact=money(w.received)+' recovered of '+money(w.spent+fee)+' spent after '+(member?'one payment':'this pack')
 if(s.goal===4)impact='Time to your payout · '+(g.current>=g.target?'Already funded':after>0?Math.ceil(365*(g.target-g.current)/after)+' days':'No rent yet')
 return '<div class="impact"><small>Projected goal progress</small><strong>'+impact+'</strong></div>'
}
