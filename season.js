'use strict'
// Web offers supplied by the player. Both columns can be updated independently.
const storeDefaults=[[4.99,100,110],[39.99,900,990],[99.99,2400,2550]]
const offers=()=>s.offers||storeDefaults
function bestRate(){
 return Math.max(...offers().map(([price,app,web])=>Math.max(app,web)/price),s.pack/s.cost)
}
function storeCompare(){
 const rows=offers(),i=rows.findIndex(([v])=>v===s.cost||v===99.99&&s.cost===100)
 const [,app,web]=rows[i]||[],top=Math.max(app||0,web||0,s.pack)
 const choice=i<0?'Compare the final AB per dollar at checkout. Best listed offer · '+Math.max(...rows.map(([v,a,b])=>Math.max(a,b)/v)).toFixed(2)+' AB/$.':s.pack>Math.max(app,web)?'Your custom offer gives more Bucks.':app===web?'Both stores offer the same Bucks.':(web>app?'Use the browser':'Use the app')+' for '+fmt(Math.abs(web-app))+' more AB ('+((Math.max(app,web)/Math.min(app,web)-1)*100).toFixed(1)+'%).'
 return `<div class="storeBox"><div class="head"><b>Compare stores</b>${button('storeEdit','Edit offers')}</div>
 <div class="storeRows"><small>USD</small><small>In app</small><small>Browser</small>${rows.map(([v,a,b],k)=>'<b>'+money(v)+'</b>'+[a,b].map((n,z)=>button('storePick:'+(2*k+z),fmt(n)+' AB',v===s.cost&&s.pack===n?'primary':'soft')).join('')).join('')}</div>
 <p><b>${choice}</b> ${i>=0&&top>s.pack?'Select the offer above to recalculate. ':''}Selected offer · ${(s.pack/s.cost).toFixed(2)} AB/$</p>
 <small>Example packs before tax. Verify prices and Bucks at checkout. ${storeLink()}</small></div>`
}
function storeLink(){return '<a href="https://app.atlasearth.com/" target="_blank" rel="noopener noreferrer">Open Atlas Earth ↗</a>'}
function editOffers(){
 show('Compare Buck packs','<p>Enter matching prices and the actual Bucks shown in each store. Restore the examples with the button below.</p>'+offers().map(([v,a,b],k)=>'<div class="offerEdit">'+['Price ($)','In app','Browser'].map((x,j)=>'<label>'+x+'<input required type="number" min="'+(j?1:.01)+'" step="'+(j?1:.01)+'" max="1000000" name="o'+k+j+'" value="'+[v,a,b][j]+'"></label>').join('')+'</div>').join('')+button('storeReset','Restore examples')+'<p id="priceWarn" class="loss"></p>','Save offers',d=>{
 const arr=offers().map((_,i)=>[0,1,2].map(j=>+d['o'+i+j]))
 if(new Set(arr.map(x=>x[0])).size!==3)return warn('priceWarn','Use three different prices.')
 s.offers=arr
 })
}
const tickets=[0,20,40,65,100,150,220,300,380,500,620,750,925,1125,1350,1600]
const freeTrack=[0,5,0,10,12,12,15,15,15,15,20,25,40,50,60,0]
const paidTrack=[0,20,0,30,35,35,40,50,55,60,75,100,150,180,200,0]
const tierAB=(i,track=paidTrack)=>track.slice(0,i+1).reduce((a,b)=>a+b,0)
const monthKey=(offset=0)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+offset);return localDay(+d).slice(0,7)}
const monthName=k=>new Date(k+'-01T12:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})
const seasonHours=()=>Math.max(0,Math.floor((+new Date(monthKey(1)+'-01T00:00')-Date.now())/HOUR))
const seasonTier=k=>s.seasons?.[k]?.level
const seasonValid=k=>typeof k==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(k)
function seasonLink(){
 const i=seasonTier(monthKey())
 return button('challenges',charm('club')+'<span>Monthly challenges<small>'+monthName(monthKey())+' · '+(i==null?'Set your tier':('Tier '+i+' of 15'))+'</small></span>›','dailyItem wide')
}
function tierOptions(i){
 return '<option value="" disabled '+(i==null?'selected':'')+'>Select tier</option>'+tickets.map((n,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+(j?'Tier '+j+' · '+fmt(n)+' tickets':'Not started')+'</option>').join('')
}
function progressForm(k){
 const x=s.seasons?.[k]||{}
 show(monthName(k)+' progress','<label>Highest tier reached<select name="level" required>'+tierOptions(x.level)+'</select></label><label>Exact tickets (optional)<input name="points" type="number" min="0" max="1000000" value="'+(x.points??'')+'"></label><label>Premium AB unlocked in total (optional)<input name="actual" type="number" min="0" max="1000000" value="'+(x.actual??'')+'" placeholder="Use reference ladder"></label><p>Override the total if your ladder differs. Exclude free rewards. This only tracks progress.</p><p class="loss" id="tierWarn"></p>','Save progress',d=>{
 const level=+d.level,points=d.points===''?null:+d.points,actual=d.actual===''?null:+d.actual
 if(points!=null&&(points<tickets[level]||points>=tickets[level+1]))return warn('tierWarn','Tickets and tier disagree. Check the ladder or leave tickets blank.')
 ;(s.seasons??={})[k]={level,points,actual}
 })
}
function importSeason(m,u){
 if(u.offers){
 if(!Array.isArray(u.offers)||u.offers.length!==3||!u.offers.every(r=>Array.isArray(r)&&r.length===3&&r.every((v,i)=>Number.isFinite(v)&&v>0&&v<=1e6&&(!i||Number.isInteger(v)))))throw Error()
 m.offers=u.offers
 }
 if(seasonValid(u.seasonStart))m.seasonStart=u.seasonStart
 m.seasons={}
 for(const [k,{level,points,actual}] of Object.entries(u.seasons||{})){
 if(!seasonValid(k)||!Number.isInteger(level)||level<0||level>15||![points,actual].every(v=>v==null||Number.isInteger(v)&&v>=0&&v<=1e6))throw Error()
 m.seasons[k]={level,points,actual}
 }
}
// Compare two uses of the same starting wallet. Only incremental rent counts.
function passModel(){
 const {h,event}=labSchedule('season'),rate=bestRate(),cash=s.focus&&[3,4].includes(s.goal),growth=s.focus&&[0,2].includes(s.goal)
 const baseline=buyForGoal(s.ab,h,event),base=annual(...baseline,h,event)
 const reserve=s.focus&&s.goal===5&&s.cash<s.focus.reserve
 const met=s.focus&&[1,5].includes(s.goal)&&base/12>=s.focus.mark
 function score(ab,price){
 const [p,b]=buyForGoal(s.ab+ab,h,event),gain=annual(p,b,h,event)-base,net=gain*s.horizon-price
 const advances=growth&&(s.goal===0?b>baseline[1]:p>baseline[0])
 const beats=ab>=price*rate
 return {p,b,gain,net,beats,ok:!reserve&&!met&&!cash&&beats&&(growth?advances&&gain>=0:net>=0)}
 }
 // Compare keeping unused AB with buying the same rewards each month.
 function year(ab){
 let wallet=s.ab,land=0,badges=0,lift=0
 for(let j=0;j<12;j++){
 wallet+=ab
 const [p,b]=buyForGoal(wallet,h,event,land,badges)
 land+=p;badges+=b;wallet-=p*100+b*200
 lift+=(annual(land,badges,h,event)-base)/12
 }
 return lift-12*9.99
 }
 return {score,rate,cash,growth,year,reserve,met}
}

function seasonPage(){
 const key=monthKey(),next=monthKey(1),cur=s.seasons?.[key],level=cur?.level,i=level??0,pts=cur?.points??tickets[i],ab=cur?.actual??tierAB(i),left=seasonHours()
 const c=memberships()[1],paid=s.logs.findIndex(r=>r.season===key),covered=paid>=0||c.active&&s.seasonStart&&s.seasonStart<=key
 const {score,rate,cash,growth,year,reserve,met}=passModel(),one=score(ab,14.99)
 const previous=[-1,-2,-3].map(monthKey),history=previous.map(k=>s.seasons?.[k]),volume=x=>x.actual??tierAB(x.level)
 const reliable=history[0]&&history[1],floor=reliable?Math.min(...history.filter(Boolean).map(volume)):ab,net=year(floor)
 const minAB=p=>Math.ceil(p*rate),gate=p=>tickets.findIndex((_,n)=>tierAB(n)>=minAB(p))
 // Do not recommend repeated payments when one month covers the goal.
 const first=score(floor,9.99)
 const reached=growth&&(s.goal===0?s.b+first.b:owned()+first.p)>=s.focus.mark
 const monthlyOK=reliable&&!reached&&first.ok&&(growth||net>=0)
 const required=tickets.findIndex((_,n)=>n>i&&score(tierAB(n),14.99).ok)
 const goal=reserve?'Fund your payout reserve first.':met?'Your wallet already covers your rent target.':cash?'Your cash goal favors keeping the money.':growth?'Only consider paying if you already budgeted for Bucks. A negative net means rent won’t repay you in time.':'Rent must cover the cost within '+s.horizon+' years.'
 const nowOK=one.ok&&left>=24&&cur&&!covered
 const legacy=s.logs.findIndex(r=>r.club===1&&!r.season&&r.date.slice(0,7)===key)
 const verdict=covered?'Already covered':legacy>=0?'Check existing payment':!cur?'Set your tier':left<24?'Avoid a late purchase':nowOK?(growth?'Better than a pack':'Worth considering'):'Hold off'
 const reason=covered?'Claim the premium rewards in the game and update the payment below.':legacy>=0?'A Season Pass payment has no reward month. Confirm which month it covers before paying again.':!cur?'Select your highest unlocked tier to check the one-time pass.':left<24?'Less than 24 hours remain. Check the game timer before paying.':(nowOK?'Your unlocked rewards meet the pack and goal tests. ':!one.beats?'You get more AB per dollar from a pack. ':one.gain<0?'The projected split lowers rent at the next boost tier. ':'This does not meet your goal test. ')+goal+(!nowOK&&required>0&&cur.actual==null?' Recheck at tier '+required+' ('+fmt(tickets[required])+' tickets).':'')
 const prepaid=s.logs.findIndex(r=>r.season===next)
 const recurring=prepaid>=0?'Next month paid':c.active?(monthlyOK?'Keep if pace holds':'Review renewal'):left<72?'Check the signup cutoff':!reliable?'Wait for more history':monthlyOK?'Consider subscribing':'Skip for now'
 const summary=prepaid>=0?'A payment for '+monthName(next)+' is already recorded.':reliable&&reached?'One reward batch already covers this target. Revisit after setting the next goal.':!reliable?'Save both previous months to judge consistency. The preview repeats your current tier each month.':'Based on your lowest result across the last '+history.filter(Boolean).length+' recorded months. '+(monthlyOK?goal:cash||reserve||met?goal:floor<minAB(9.99)?'Your slower months fall below pack value.':growth?'The reward does not safely advance your goal.':'One year of extra rent falls short of fees.')
 const hero=`<section class="seasonHero"><div><small>${monthName(key)}  ·  ${Math.floor(left/24)}d ${left%24}h left</small><h2>Season Pass</h2></div>
 <label>Highest tier reached<select data-season="level">${tierOptions(level)}</select></label>
 <div class="seasonMeter">${tickets.slice(1).map((n,j)=>'<i class="'+(j<i?'lit':'')+'"></i>').join('')}</div>
 <div>${!cur?'Select the last reward you unlocked in Atlas Earth.':i===15?'Ladder complete · Claim your rewards before reset.':(cur.points==null?'At least ':'')+fmt(pts)+' tickets · '+(cur.points==null?'Up to ':'')+fmt(tickets[i+1]-pts)+' to tier '+(i+1)}</div>
 ${button('seasonEdit:'+key,'Edit tickets & rewards','soft')}</section>`
 const track=(arr,j)=>arr[j]?arr[j]+' AB':j===2?(arr===freeTrack?'6':'25')+' diamonds':arr===freeTrack?'Badge':'Legendary upgrade'
 const ladder=`<details class="seasonDetails"><summary>All 15 tiers · reference ladder</summary><div class="tierTable"><b>Tier</b><b>Tickets</b><b>Free</b><b>Premium extra</b>${tickets.map((n,j)=>j?[''+j,fmt(n),track(freeTrack,j),track(paidTrack,j)].map(v=>'<span class="'+(j<=i?'unlocked':'')+'">'+v+'</span>').join(''):'').join('')}</div>
 <p>Verify the <a href="https://www.atlasearthrent.app/blog/monthly-challenge-ladder-worth-it" target="_blank" rel="noopener">reference rewards ↗</a> against your game. Edit the premium AB total if it differs. Diamonds and upgrades have no assigned cash value.</p></details>`
 const compare=(price)=>row('To match pack value',fmt(minAB(price))+' AB'+(gate(price)>0?' · tier '+gate(price):' · above ladder'))
 const paidAB=paid>=0?s.logs[paid].ab:0
 const claimInfo=paid<0?'':row('Premium AB recorded',fmt(paidAB)+' AB')+(cur?row(paidAB>ab?'Check tier or claims':'Still to record',fmt(Math.max(0,ab-paidAB))+' AB'):'')
 const signal=(label,ok)=>'<strong class="passSignal '+(ok?'win':'')+'">'+label+'</strong>'
 const records=s.logs.map((r,index)=>({...r,index})).filter(r=>r.club===1)
 return '<div class="seasonWrap">'+hero+card('Unlocked so far',row('Free track',cur?fmt(tierAB(i,freeTrack))+' AB'+(i>=2?' · 6 diamonds':'')+(i===15?' · badge':''):'—')+row('Extra with pass',cur?fmt(ab)+' AB'+(i>=2?' · 25 diamonds':'')+(i===15?' · Legendary upgrade':''):'—')+claimInfo+ladder+estimatePicker('season'),button('seasonIncome','Log free AB'))+
 '<div class="grid equal">'+card('One month · $14.99',signal(verdict,nowOK&&legacy<0)+'<p>'+reason+'</p>'+(legacy>=0&&!covered?button('record:'+legacy,'Review earlier payment','soft'):'')+compare(14.99)+(cur&&!covered?row('Premium AB per $1',(ab/14.99).toFixed(2))+row('Wallet + premium',splitText(one.p,one.b))+returnStrip('Extra rent / year',one.gain,'Net in '+s.horizon+' yr',one.net):'')+(cur&&!covered?horizonPicker():'')+'<p>Unlocks past tiers this month. Allow at least 24 hours to claim.</p>'+button(paid>=0?'record:'+paid:covered?'seasonPay:current':'seasonPay:once',paid>=0?'Edit payment & claims':'Log current payment','soft wide'),charm('pack'))+
 card('Recurring · $9.99/mo',signal(recurring,monthlyOK&&(c.active||left>=72))+(c.active?'<p>Review your next renewal for '+monthName(next)+'. Verify billing in Atlas Earth.</p>':'<p>New access starts '+monthName(next)+', excluding this month. Sign up at least 72 hours before reset.</p>')+compare(9.99)+'<p>'+summary+'</p>'+((reliable||cur)?row('Modeled each month',fmt(floor)+' AB')+row('12 payments',money(119.88))+row('Year one after fees',delta(net)):'')+button('seasonToggle',c.active?'Mark recurring inactive':'Mark recurring active','soft wide')+'<small>'+(c.active?'Active · '+money(c.activePrice??c.price)+'/mo · '+(s.seasonStart?'from '+monthName(s.seasonStart):'confirm first month'):'Tracking only. Log each actual payment separately.')+'</small>',charm('club'))+'</div>'+
 '<div class="grid equal">'+card('Recent seasons',previous.map((k,j)=>row(monthName(k),button('seasonEdit:'+k,history[j]?'Tier '+history[j].level+' · '+fmt(volume(history[j]))+' AB':'Add result','soft'))).join('')+row('Pass payments',money(sum(records,r=>r.price)))+row('Premium AB recorded',fmt(sum(records,r=>r.ab)))+button(prepaid>=0?'record:'+prepaid:'seasonPay:monthly',prepaid>=0?'Edit next payment':'Log recurring payment','primary wide')+button('report:3','Subscription performance')+'<p>Check existing entries before logging. Edit a payment as you claim more premium AB. Update wallet balances separately after edits.</p>')+
 card('How we decide',row('Best pack · AB per $1',rate.toFixed(2))+button('labTab:0','Compare Buck packs')+'<p>We compare spending your current wallet with and without premium AB. Free rewards are available either way. We never count them as pass benefits. Estimates assume typical parcel rarity and no other purchases. The annual model spends rewards at each month’s start and carries unused Bucks forward.</p><p>Dates use this device’s clock. Check the game for your first parcel’s time zone and actual billing dates. '+storeLink()+'</p>')+'</div></div>'
}
