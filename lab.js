// Rent previews use one set of inputs for both the illustration and the comparison.
function rentPreview({before,after,p,b,h,event,remaining,member=false}){
 const index=s.labPeriod??0,scales=[1/365,7/365,1/12,1],valid=remaining>=0
 const change=after-before,ratio=before?change/before*100:null
 const n=owned(),t=tier(n+p),old=rates[tier(n)],rate=rates[t]
 const unit=['day','week','month','year'][index]
 const amt=after*scales[index]
 const changeText=x=>Math.abs(x)<.00000001?'$0.00':(x<0?'−':'+')+(Math.abs(x)<.01?'$'+Math.abs(x).toFixed(4):money(Math.abs(x)))
 const gross=(n,i)=>Math.abs(change*scales[i])<.01&&change!==0?'$'+(n*scales[i]).toFixed(4):money(n*scales[i])
 const compare=periods.map((period,i)=>`<button type="button" data-act="labPeriod:${i}" class="rentLine ${index===i?'chosen':''}" aria-pressed="${index===i}"><span>${period}</span><span>${gross(before,i)}</span><b>${valid?gross(after,i):'—'}</b><b class="${change<0?'loss':'gain'}">${valid?changeText(change*scales[i]):'—'}</b></button>`).join('')
 const next=levels.find(x=>x>s.b+b),room=limits[t]-n-p
 const stat=(ic,label,value,detail)=>`<div class="labMetric"><div class="labIcon">${icon(ic)}</div><div><small>${label}</small><b>${valid?value:'—'}</b><small>${valid?detail:'Check allocation'}</small></div></div>`
 const caption=member?clubNames[0]+' · estimated rent':'Estimated rent after purchase'
 return `<div class="labSummary">
 <article class="hero previewHero"><div class="stars"></div>${island()}<div class="heroText">
 <div class="heroLabel">${caption}</div>
 <div class="big ${amt>=1e4?'longNumber':''}" aria-live="polite">${valid?money(amt):'—'}</div>
 <div class="heroDiff">${valid?'<b class="'+(change<0?'down':'')+'">'+changeText(change*scales[index])+'</b> / '+unit+(ratio!==null?' · '+(ratio>0?'+':'')+ratio.toFixed(1)+'%':''):'Allocation exceeds budget'}</div>
 ${segments('labPeriod',periods,index)}
 <div class="boostline">${icon('bolt')}${prettyH(h)}/day · ${valid?rate+'× tier · +'+bonus(s.b+b)+'% passport':'Adjust the quantities'}</div>
 </div></article>
 <article class="compareRent"><div class="head"><h2>Rent comparison</h2><span class="tag">Gross rent</span></div>
 <div class="rentLine columnLabels"><span>Period</span><span>Before</span><span>After</span><span>Change</span></div>${compare}
 <small>${member?'First reward batch at a constant rate, before fees.':prettyH(event)+' at 50× per month · same boost schedule before and after.'}</small></article>
 <article class="labMetrics">
 ${stat('Boost tiers','Parcels',fmt(n+p),fmt(p)+' added')}
 ${stat('badge','Passport',fmt(s.b+b)+' badges',next?fmt(next-s.b-b)+' to next level':'Maximum bonus')}
 ${stat('bolt','Ad boost',old===rate?rate+'×':old+'× → '+rate+'×',isFinite(room)?fmt(room)+' to tier cap':'Final tier')}
 ${stat('coin','Unused Bucks',fmt(remaining)+' AB',member?'From rewards':'From pack')}
 </article></div>
 ${!valid?'<p class="labAlert">Reduce the allocation by '+fmt(-remaining)+' AB to see a valid projection.</p>':old!==rate?'<p class="labAlert">At '+fmt(n+p)+' parcels, your regular boost changes from '+old+'× to '+rate+'× across all parcels. '+(change<0?'This lowers your estimated rent.':'The projected rent includes this change.')+'</p>':''}`
}
function paybackChart(gain){
 const duration=s.horizon,net=gain*duration-s.cost
 const values=[-s.cost,net],max=Math.max(0,...values),min=Math.min(0,...values)
 const y=n=>10+94*(max-n)/(max-min),zero=y(0),start=y(-s.cost),end=y(net),cross=gain>0?s.cost/gain:Infinity
 const point=8+344*cross/duration
 const col=net>=0?'var(--green)':'var(--purple)'
 const title='Net return after '+duration+' year'+(duration===1?'':'s')
 return `<div class="profitChart"><div class="head"><small>${title}</small><strong>${delta(net)}</strong></div>
 <svg viewBox="0 0 360 118" role="img" aria-label="Net starts at minus ${money(s.cost)} and ends at ${money(net)}">
 <path d="M8 ${zero} H352" stroke="currentColor" stroke-dasharray="4 4" opacity=".65"/>
 <path d="M8 ${zero} L8 ${start} L352 ${end} V${zero}Z" fill="${col}" opacity=".09"/>
 <path class="profitStroke" d="M8 ${start} L352 ${end}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>
 <circle cx="8" cy="${start}" r="4" fill="var(--purple)"/><circle cx="352" cy="${end}" r="4" fill="${col}"/>
 ${cross<=duration?`<circle cx="${point}" cy="${zero}" r="5" stroke="var(--paper)" stroke-width="2" fill="var(--green)"/><text x="${Math.min(303,Math.max(55,point))}" text-anchor="middle" y="${zero<45?zero+19:zero-11}" fill="currentColor" font-size="12">Break-even</text>`:''}
 </svg><div class="head"><small>Today · −${money(s.cost)}</small><small>Year ${duration}</small></div></div>
 ${row('Extra rent over '+duration+' year'+(duration===1?'':'s'),delta(gain*duration))}${row('Net ROI',(100*net/s.cost).toFixed(1)+'%')}
 <small>Dashed line = $0 net. Only the change in rent repays the pack. The estimate assumes constant rates and expected parcel rarity.</small>`
}

// Compare the pack over the chosen term, or the subscription over 12 payments.
function recommendation({p,b,before,after,h,event,net,remaining,member,baseH=h,eligible=true}){
 const c=member,goal=s.focus?s.goal:-1,g=objective(),gain=after-before
 const term=c?'12 months':s.horizon+' year'+(s.horizon===1?'':'s')
 const result=(status,reason,next,tone='wait')=>`<section role="status" class="decision ${tone}"><div class="signal">${tone==='yes'?icon('check'):tone==='info'?icon('Goal planner'):'Ⅱ'}</div><div><small>${c?(c.active?'Renewal':'Subscription'):'Pack'} · ${goal<0?'No goal set':g.title}</small><h2>${status}</h2><p>${reason}</p><strong>${next}</strong></div></section>`
 const hold=(a,b)=>result('Hold off',a,b)
 if(remaining<0)return result('Adjust your split','You’re over budget by '+fmt(-remaining)+' AB.','Reduce the parcel or badge count.','info')
 if(!eligible)return hold('Explorer Club requires five badges.','Recheck after collecting '+(5-s.b)+' more.')
 if(c&&!c.ab&&h<=baseH)return result('Estimate your rewards','No additional benefits are included yet.','Enter the extra AB you expect to claim each month.','info')
 if(goal<0)return result('Choose a goal','Your goal determines whether the cost is worth it. '+(net<0?'Estimated shortfall of '+money(-net):'Estimated gain of '+money(net))+' over '+term+'.',button('goal','Choose goal','soft'),'info')
 if(goal===3)return hold('A payment adds '+money(c?c.price:s.cost)+' to the amount you need to recover.',g.target>g.current?'Revisit after receiving another '+money(g.target-g.current)+' in withdrawals.':'Choose a growth goal before spending again.')
 if(goal===4)return hold('New spending reduces your net cash. '+g.task+'.',g.current<g.target?'Revisit after your '+money(g.target)+' payout arrives.':'Once paid, choose your next goal.')
 if(goal===5&&s.cash<s.focus.reserve)return hold('Your payout reserve is short by '+money(s.focus.reserve-s.cash)+'.','Recheck '+(before>0?'in about '+fmt(Math.ceil((s.focus.reserve-s.cash)*365/before))+' days at your current rate.':'after you fund your reserve.'))
 const target=g.target,monthly=goal===1||goal===5
 if(monthly?before/12>=target:g.current>=target)return hold('You already meet the target at this pace.','Set your next milestone before spending.')
 if(gain<0)return hold('This split lowers estimated annual rent by '+money(-gain)+'.','Stay at or below '+fmt(limits[tier(owned())])+' parcels until a larger batch restores your rent.')
 if(goal===0&&!b||goal===2&&!p)return hold('This allocation adds no '+(goal===0?'badges':'parcels')+'.','Try a goal-matched allocation with at least '+(goal===0?200:100)+' AB.')
 const freeHours=baseH
 const need=goal===0?(target-s.b)*200:goal===2?(target-owned())*100:rentNeeds(target,freeHours,event)?.cost
 const gap=need-s.ab
 if(gap<=0)return hold('Your wallet already covers the '+fmt(need)+' AB needed.','Use your existing Bucks first.')
 if(monthly&&annual(0,0,24,event)>=target*12){
 let hours=0;while(hours<24&&annual(0,0,hours,event)<target*12)hours+=.5
 return hold('More boost time alone could reach your rent target.','Try '+prettyH(hours)+' per day before paying.')
 }
 const pace=earnedPace().rate
 const wait=pace>0&&gap>0?'At your tracked pace, you could save the remaining '+fmt(gap)+' AB in about '+forecast(gap)+'.':''
 if(wait&&gap/pace<=30)return hold(wait,'Recheck then if your pace slows.')
 if(net<=0||(!c&&gain<=0)){
 const limit=c?(net+12*c.price)/12:gain*s.horizon
 const trigger=limit>=.01?'Recheck at '+money(Math.floor(limit*100)/100)+(c?' per month':' per pack')+' or less.':'Wait for enough AB to raise your rent.'
 return hold(net<0?'Extra rent falls '+money(-net)+' short over '+term+'.':'The estimated gain after costs is zero.',trigger+(wait?' '+wait:''))
 }
 return result(c?(c.active?'Renewal looks worthwhile':'Subscription looks worthwhile'):'Pack looks worthwhile','Estimated net gain of '+money(net)+' over '+term+' at the selected boost rate.',(c?'First reward batch':'This split')+' adds '+fmt(p)+' parcels and '+fmt(b)+' badges.'+(wait?' '+wait:''),'yes')
}

const splitText=(p,b)=>fmt(p)+' parcel'+(p===1?'':'s')+' · '+fmt(b)+' badge'+(b===1?'':'s')
function savedPlan(ab,club,custom=false){
 const sub=club===0||club===1
 const stats=sub?labSchedule(club===1?'season':'sub'):custom?labSchedule('lab'):boostStats()
 const h=sub&&club===0?Math.min(24,stats.h+memberships()[0].extra):stats.h,event=stats.event
 let [p,b]=buyForGoal(ab,h,event)
 if(custom){
 if(s.mode===1){p=Math.floor(ab/100);b=0}
 if(s.mode===2){p=0;b=Math.floor(ab/200)}
 if(s.mode===3&&s.plots*100+s.stamps*200<=ab){p=s.plots;b=s.stamps}
 }
 return {p,b,h,event,gain:annual(p,b,h,event)-annual(0,0,stats.h,event),ab}
}
function readPlan(x){
 if(!x)return
 const {p,b,h,event,gain,ab}=x
 if(![p,b,ab].every(n=>Number.isSafeInteger(n)&&n>=0)||p*100+b*200>ab||![h,event,gain].every(Number.isFinite)||h<0||h>24||event<0||event>730)throw Error()
 return {p,b,h,event,gain,ab}
}
function spendingSteps(ab,p,b,h,event){
 const n=owned(),cap=limits[tier(n)],left=ab-p*100-b*200,steps=[]
 const rent=(a,d)=>annual(a,d,h,event)
 const action=(qty,type,price,when)=>'<li><div><b>'+when+' · '+fmt(qty)+' '+type+(qty===1?'':'s')+'</b><small>'+fmt(qty*price)+' AB</small></div></li>'
 if(b)steps.push(action(b,'badge',200,bonus(s.b+b)>bonus(s.b)?'Unlock +'+bonus(s.b+b)+'% first':'Progress toward next bonus'))
 const safe=Math.min(p,cap-n)
 if(safe)steps.push(action(safe,'parcel',100,b?'Then buy':'Buy first'))
 if(p>safe){
 if(rent(p,b)>=rent(safe,b))steps.push(action(p-safe,'parcel',100,'Cross the tier together'))
 else steps.push('<li>Hold '+fmt((p-safe)*100)+' AB. Crossing '+fmt(cap)+' parcels now lowers rent.</li>')
 }
 if(left>0){
 let hint=''
 if(n+p===cap){
 let jump=1
 while(jump<=1501&&rent(p+jump,b)<rent(p,b))jump++
 const gap=jump*100-left
 hint=gap>0?' The next tier needs '+fmt(jump)+' more parcels to match this rent. Save another '+fmt(gap)+' AB first.':' Recheck the next tier before buying more.'
 }else if(left<100)hint=' Another '+fmt(100-left)+' AB covers a parcel.'
 else hint=' Recheck your goal before using the balance.'
 steps.push('<li>Keep '+fmt(left)+' AB.'+hint+'</li>')
 }
 return '<ol class="spendSteps">'+steps.join('')+'</ol>'
}
function allocationGuide(ab,p,b,h,event,member=false){
 const [bestP,bestB]=buyForGoal(ab,h,event,0,0,true)
 const diff=annual(bestP,bestB,h,event)-annual(p,b,h,event)
 const different=diff>0.000001
 return '<section class="guide"><div class="head"><h2>'+(member?'When rewards arrive':'If you buy this pack')+'</h2>'+charm('land')+'</div>'+spendingSteps(ab,p,b,h,event)+
 (different?'<small>Highest estimated rent · '+splitText(bestP,bestB)+' earns '+money(diff)+' more per year than this split.</small>'+(!member?button('bestSplit','Use highest rent split','soft'):''):'<small>This split maximizes estimated annual rent for these Bucks at the selected boost rate.</small>')+'</section>'
}
