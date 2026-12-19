// A what-if purchase uses the current portfolio. Only the scenario controls persist.
function plotEstimate(p,now=Date.now(),schedule=s.plotOverride?1:2){
 const schedules=plotSchedules(now),selected=schedules[schedule]?schedule:2
 const x=schedules[selected],n=owned(),t=tier(n),next=tier(n+p),cap=limits[t]-n
 const yearly=k=>annual(k,0,x.h,x.event)
 const before=yearly(0),after=yearly(p)
 // Within each tier rent increases linearly. Check the end of each affordable tier.
 let best=0
 for(const limit of limits.slice(t)){
 const k=Math.min(limit-n,p)
 if(yearly(k)>yearly(best))best=k
 if(k===p)break
 }
 let recovery=null
 if(Number.isFinite(cap)){
 const target=yearly(cap)
 for(const limit of limits.slice(t+1)){
 let lo,hi=Number.isFinite(limit)?limit-n:10000000
 if(yearly(hi)<target)continue
 const tierIndex=tier(n+hi)
 lo=limits[tierIndex-1]+1-n
 while(lo<hi){
 const mid=Math.floor((lo+hi)/2)
 if(yearly(mid)<target)lo=mid+1
 else hi=mid
 }
 recovery=lo;break
 }
 }
 const live=liveRates(now)
 const base=annual(p,0,0,0)/8760
 const hourly=live.active?base*(live.active.super?50:rates[next]):base
 let remaining=0
 if(live.active)for(const part of live.active.parts){
 const hours=Math.max(0,part.end-Math.max(now,part.start))/HOUR
 remaining+=hours*(base*(part.super?50:rates[next])-live.base*(part.super?50:rates[t]))
 }
 return {p,x,schedules,selected,n,t,next,cap,before,after,yearly,best,recovery,live,hourly,remaining}
}
function plotDelta(v){
 const z=Math.abs(v)
 return (v>0?'+':v<0?'−':'')+(z&&z<.01?'$'+z.toFixed(z<.0001?8:5):money(z))
}
function plotLab(){
 const p=s.plotQty??10,period=s.plotPeriod??3
 const {x,schedules,selected,n,t,next,cap,before,after,yearly,best,recovery,live,hourly,remaining}=plotEstimate(p)
 const cost=p*100,gap=cost-s.ab,diff=after-before,scale=[1/365,7/365,1/12,1]
 const choose=(k,label)=>button('plotQty:'+k,label,k===p?'soft selected':'soft')
 const inputs=card('Add parcels',`<div class="plotStepper">${button('plotQty:'+Math.max(0,p-1),'−','soft')}${input('plotQty','Additional parcels',10000000)}${button('plotQty:'+Math.min(10000000,p+1),'+','soft')}</div>
 <div class="plotPresets">${[1,5,10,25,50].map(k=>choose(k,fmt(k))).join('')}${choose(Math.min(10000000,Math.floor(s.ab/100)),'Wallet max')}${Number.isFinite(cap)&&cap>0?choose(cap,'Tier cap · +'+fmt(cap)):''}</div>
 ${row('New total',fmt(n)+' → '+fmt(n+p))}
 ${row('Cost at 100 AB each',fmt(cost)+' AB')}
 <small>${fmt(s.ab)} AB in wallet · ${gap>0?fmt(gap)+' AB short'+(earnedPace().rate>0?' (~'+forecast(gap)+')':''):fmt(-gap)+' AB left'}</small>
 ${estimatePicker('plot')}`,charm('land'))
 const scheduleCard=plotBoostCompare(p,period,schedules,selected)
 const scaled=diff*scale[period]
 const value=v=>Math.abs(scaled)<.01&&scaled?'$'+(v*scale[period]).toFixed(5):money(v*scale[period])
 const comparison=`<div class="scenarioTotals">${[[n,t,before,'Now'],[n+p,next,after,'After']].map(([count,band,amount,label])=>`<div><span>${label} · ${fmt(count)} parcels</span><strong>${value(amount)}</strong><span>${rates[band]}× tier</span><i style="width:${100*amount/Math.max(before,after,1e-10)}%"></i></div>`).join('')}</div>`
 const hero=`<article class="hero previewHero plotHero"><div class="stars"></div>${island()}<div class="heroText">
 <div class="heroLabel">Rent change per ${periods[period].toLowerCase()}</div>
 <div class="big ${plotDelta(scaled).length>8?'longNumber':''}" aria-live="polite">${plotDelta(scaled)}</div>
 <div class="heroDiff"><b class="${diff<0?'down':''}">${before?(diff>0?'+':'')+(100*diff/before).toFixed(2)+'%':'New rent'}</b> ${next===t?'Same boost tier':rates[t]+'× → '+rates[next]+'×'}</div>
 ${segments('plotPeriod',periods,period)}
 <div class="boostline">${icon('bolt')}${x.label} · ${prettyH(x.h)}/day${x.event?' · '+prettyH(x.event)+' at 50×/mo':''}</div></div>${comparison}</article>`
 const compare=card('Rent comparison','<div class="rentLine columnLabels"><span>Period</span><span>Before</span><span>After</span><span>Change</span></div>'+periods.map((name,i)=>{
 const f=scale[i],show=v=>Math.abs(diff*f)<.01&&diff?'$'+(v*f).toFixed(5):money(v*f)
 return `<button data-act="plotPeriod:${i}" class="rentLine ${period===i?'chosen':''}"><span>${name}</span><span>${show(before)}</span><b>${show(after)}</b><b class="${diff<0?'loss':'gain'}">${plotDelta(diff*f)}</b></button>`
 }).join('')+'<small>Selected forecast · '+prettyH(x.h)+'/day including '+prettyH(x.event)+' of 50× time per month. Months average 1/12 of a year.</small>')
 const instant=card('Live rate if bought now',row('Current hourly rate',rateMoney(live.current))+row('New hourly rate',rateMoney(hourly))+row('Hourly change',plotDelta(hourly-live.current))+
 (live.active?row('Rent change until '+endLabel(live.active.end),plotDelta(remaining))+'<small>Includes the full queue and changes in multiplier.</small>':'<small>'+'No boost active. Hourly rates include your passport bonus.'+'</small>'),
 '<span class="tag">'+live.label+'</span>')
 const loss=best<p&&yearly(best)>after
 const heading=!x.h?'No boosts applied':loss?(best?'Stop at '+fmt(n+best)+' parcels':'Hold your Bucks'):next!==t?'Tier change · '+rates[t]+'× → '+rates[next]+'×':'Stay at '+rates[t]+'×'
 const insight=!x.h?'Tier changes only affect boosted hours. Change the schedule above to test a boost.':loss?'Adding '+fmt(p)+' drops the boost across your land. '+(best?'Adding only '+fmt(best):'Keeping your current parcels')+' earns '+money(yearly(best)-after)+' more per year.':p===cap?'Tier full. The next parcel drops your multiplier to '+rates[t+1]+'×.':Number.isFinite(cap)&&next===t?fmt(cap-p)+' more parcels fit before your rate drops to '+rates[t+1]+'×.':'This is the highest expected rent within the selected parcel budget.'
 const options=[...new Set([0,p,best,...(recovery===null?[]:[cap,cap+1,recovery])])].sort((a,b)=>a-b)
 const high=Math.max(...options.map(yearly),.0000001)
 const chart=options.map(k=>`<button class="plotBar ${k===p?'picked':''}" data-act="plotQty:${k}"><span>${k?'+'+fmt(k):'Now'}</span><i><em style="width:${100*yearly(k)/high}%"></em></i><small>${x.h?rates[tier(n+k)]:1}×</small><b>${money(yearly(k))}</b></button>`).join('')
 const tiers=card('Compare parcel counts','<div class="plotAdvice '+(loss?'caution':'')+'"><b>'+heading+'</b><p>'+insight+'</p>'+(loss?button('plotQty:'+best,'Try '+fmt(n+best)+' total parcels','soft'):'')+'</div>'+chart+
 (!x.h||recovery===null?'':'<p>At '+fmt(n+cap)+' parcels, projected rent is '+money(yearly(cap))+'/year. After the tier drops, it takes '+fmt(n+recovery)+' total parcels to match that rate.</p>')+
 '<small>Select a row to try it. Counts are additional parcels. Each row shows estimated annual rent.</small>',button('page:4','Boost tiers'),'full')
 const goal=s.focus&&s.goal!==3?labGoal(p,0,after,0):''
 return '<div class="grid equal plotGrid">'+inputs+hero+tiers+scheduleCard+compare+instant+
 '<article class="full">'+goal+'<small>Simulation only. No Bucks are spent or holdings changed. New parcels use expected rarity odds of 50% common, 30% rare, 15% epic and 5% legendary. Actual rent depends on your draws.</small>'+button('parcels','Log actual parcel purchase','soft wide')+'</article></div>'
}
// Keep the saved routine distinct from the rolling forecast and the live queue.
function plotSchedules(now){
 const global=boostStats(now)
 return [{label:'No boost',h:0,event:0},labSchedule('plot',now),
 {label:global.auto?'Logged':'Custom',h:global.h,event:global.event}]
}
function plotBoostCompare(p,period,schedules,selected){
 const factor=[1/365,7/365,1/12,1][period]
 const unit=periods[period].toLowerCase()
 const values=schedules.map(({label,h,event})=>{
 const before=annual(0,0,h,event)*factor,after=annual(p,0,h,event)*factor
 return {label,h,event,before,after,change:after-before}
 })
 const precision=values.some(v=>v.change&&Math.abs(v.change)<.01)
 const show=v=>precision?'$'+v.toFixed(5):money(v)
 const lines=values.map((v,i)=>i===1&&selected!==1?'':`<div class="scheduleLine ${i===selected?'chosen':''}">
 <span><b>${v.label}</b><small>${prettyH(v.h)}/day</small></span>
 <span>${show(v.before)}</span><span>${show(v.after)}</span><b class="${v.change<0?'loss':'gain'}">${plotDelta(v.change)}</b></div>`).join('')
 const amount=values[selected].after-values[0].after
 const effect=values[selected].change-values[0].change
 return card('Boost impact per '+unit,
 '<div class="scheduleLine scheduleLabels"><span>Boost time</span><span>Before</span><span>After</span><span>Change</span></div>'+lines+
 '<div class="scheduleNote">'+icon('bolt')+'<span>Your schedule adds <b>'+plotDelta(amount)+'</b> per '+unit+' across all parcels after the purchase.'+
 (p&&Math.abs(effect)>1e-10?' Boosting changes the gain from the new plots by <b>'+plotDelta(effect)+'</b> per '+unit+'.':'')+'</span></div>'+
 '<small>All rows include your '+bonus(s.b)+'% passport bonus. Live rates follow the actual boost queue.</small>',
 button('boostDetails','Global settings','soft'),'full scheduleCard')
}
