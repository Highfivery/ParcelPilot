'use strict'
let boardSort=0,boardMode=0
const boardFields=['c','r','e','l']
const boardTotal=p=>boardFields.reduce((n,k)=>n+p[k],0)
const boardKey=n=>n.trim().toLowerCase()
function cleanShot({c,r,e,l,passport,total,at}){
 if(![c,r,e,l].every(n=>Number.isInteger(n)&&n>=0&&n<=1e7)||
 ![0,5,10,15,20,25].includes(passport)||!validStamp(at)||
 total!==null&&(!Number.isFinite(total)||total<0||total>1e9))throw Error()
 return {c,r,e,l,passport,total,at}
}
function playerSeries(name,shots){
 const sorted=shots.map(cleanShot).sort((a,b)=>a.at-b.at)
 if(!sorted.length||sorted.some((x,i)=>i&&sorted[i-1].at===x.at))throw Error()
 const latest=sorted.pop()
 return {name,...latest,...(sorted.length?{past:sorted}:{})}
}
const shotList=p=>[...(p.past||[]),cleanShot(p)]
function readRivals(rows=[]){
 const seen=new Set()
 if(!Array.isArray(rows))throw Error()
 return rows.map(p=>{
 const {name,past=[]}=p
 if(typeof name!=='string'||!name.trim()||name.length>40||seen.has(boardKey(name))||!Array.isArray(past))throw Error()
 seen.add(boardKey(name))
 return playerSeries(name.trim(),[...past,p])
 })
}
function scanRival(gray,pixels){
 const mask=new Uint8Array(gray.length).fill(255)
 for(let y=1116;y<1288;y++)for(let x=418;x<805;x++){
 const i=y*944+x,j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2]
 if(Math.max(r,g,b)-Math.min(r,g,b)>70&&(x>610&&y>1210?r>226&&g>144&&b<100:gray[i]>109))mask[i]=0
 }
 function digits(src,box,min){
 const v=digitRuns(src,...box,165).filter(r=>r.h>=min).map(src===mask?clippedDigit:scanDigit).join('')
 return /^\d{1,7}$/.test(v)?v:''
 }
 const values={alias:playerName(pixels),total:scanBalances(gray).total,check:digits(gray,[155,1281,310,1324],20)}
 const pct=digits(gray,[484,695,523,735],20)
 values.passport=['10','15','20','25'].includes(pct)?pct:''
 ;[[418,1116,597,1178],[618,1116,805,1178],[418,1232,597,1288],[618,1232,805,1288]].forEach((box,i)=>values[boardFields[i]]=digits(mask,box,22))
 return values
}
function rivalForm(i,editAt){
 const player=s.rivals?.[i],history=player?shotList(player):[]
 const p=editAt?history.find(x=>x.at===editAt):player
 const captured=editAt||Date.now()
 show(editAt?'Correct snapshot':player?'Add snapshot':'Track a player',scanPanel()+`
 <canvas id="rivalPreview" hidden width="750" height="760"></canvas>
 <label>Player name<input name="alias" required maxlength="40" placeholder="Scan or enter the player name" value="${esc(player?.name||'')}"></label>
 <label>Screenshot time · local<input required type="datetime-local" step="1" name="captured" value="${readingTime(captured)}"></label>
 <small>Use the time the screenshot was taken. Older screenshots fill in history.</small>
 <div class="rivalInputs">${boardFields.map((k,j)=>`<label>${names[j]}<input name="${k}" type="number" inputmode="numeric" required min="0" max="10000000" value="${p?.[k]??''}"></label>`).join('')}
 <label>Passport boost<select required name="passport"><option value="">Choose %</option>${[0,5,10,15,20,25].map(n=>`<option value="${n}" ${n===p?.passport?'selected':''}>${n}%</option>`).join('')}</select></label>
 <label>Lifetime rent ($)<input name="total" type="number" min="0" max="1000000000" step="any" placeholder="Optional" value="${editAt?p.total??'':''}"></label></div>
 <div class="eventPreview" id="rivalSum"></div><small>${editAt?'This corrects one reading.':'Only the stats are saved. Add lifetime rent to measure growth.'} ${player?'Changing the name renames the whole player.':'Enter the name shown in the screenshot.'}</small>
 <p class="loss" role="alert" id="rivalWarn"></p>`+(p?button('dropRival:'+i,'Remove from leaderboard','loss'):''),editAt?'Save correction':player?'Save snapshot':'Add to leaderboard',d=>{
 const r={name:d.alias.trim(),passport:+d.passport,total:d.total===''?null:+d.total,at:+new Date(d.captured)}
 for(const k of boardFields)r[k]=+d[k]
 if(!r.name||boardKey(r.name)===boardKey(s.name))return warn('rivalWarn','Enter a different player’s name. You already appear on the leaderboard.')
 const rows=[...(s.rivals||[])]
 if(rows.some((v,j)=>j!==i&&boardKey(v.name)===boardKey(r.name)))return warn('rivalWarn','Already tracked. Open that player to update their stats.')
 if(!validStamp(r.at)||r.at>Date.now())return warn('rivalWarn','Choose a capture time up to now.')
 const keep=history.filter(x=>x.at!==editAt)
 if(keep.some(x=>Math.floor(x.at/1000)===r.at/1000))return warn('rivalWarn','There’s already a snapshot at this time. Use Correct to change it.')
 if(i<0)rows.push(r);else rows[i]=playerSeries(r.name,[...keep,r])
 s.rivals=readRivals(rows)
 })
 const form=modal.querySelector('form'),f=form.elements
 let check=''
 function update(){
 const n=boardFields.reduce((v,k)=>v+Number(f[k].value),0)
 $('rivalSum').textContent=fmt(n)+' parcels · '+rates[tier(n)]+'× tier'+(check?(n===+check?' · Matches screenshot':' · Check counts. Screenshot total reads '+check):'')
 $('rivalSum').classList.toggle('loss',!!check&&n!==+check)
 }
 form.oninput=update;update()
 setupScan((gray,pixels,canvas)=>{
 const values=scanRival(gray,pixels),preview=$('rivalPreview')
 preview.hidden=false
 preview.getContext('2d').drawImage(canvas,95,600,750,760,0,0,750,760)
 check=values.check
 const missing=[]
 const different=values.alias&&player&&boardKey(values.alias)!==boardKey(player.name)
 if(!player){
 f.alias.value=values.alias
 f.alias.dispatchEvent(new Event('input',{bubbles:true}))
 f.alias.classList.toggle('detected',!!values.alias)
 if(!values.alias)missing.push('player name')
 }
 for(const [j,k] of [...boardFields,'passport','total'].entries()){
 f[k].value=values[k]
 f[k].classList.toggle('detected',!!values[k])
 if(!values[k])missing.push(names[j]|| (k==='total'?'lifetime rent':'passport'))
 }
 update()
 return (values.alias&&!player?'Detected '+values.alias+'. ':'')+(different?'Screenshot reads '+values.alias+'. Check that this is the right player before saving. ':'')+(missing.length?'Enter '+missing.join(', ')+'. ':'Stats filled. ')+(!check?'Parcel total unavailable. Double-check the bottom row. ':'')+'Verify the player name and values.'
 })
}
function rankedPlayers(h,event,sort){
 const list=[{name:s.name,c:s.c,r:s.r,e:s.e,l:s.l,passport:bonus(s.b),total:s.total},...(s.rivals||[])]
 return list.map((p,j)=>{
 const a=boardHolding(p)
 const n=boardTotal(p),base=rentYear(a,0,0,0,0)/365,day=rentYear(a,0,0,h,event)/365
 const stats=playerTrend(j?shotList(p):s.readings||[],j>0)
 const luck=n?(11*p.c+16*p.r+22*p.e+44*p.l)/(15.8*n)-1:null
 const eff=n?day*365/n:null
 return {...p,n,base,day,id:j-1,stats,luck,eff,score:[day,n,p.total??-1,base,stats.pace??-1,eff??-1][sort]}
 }).sort((a,b)=>b.score-a.score||a.id-b.id)
}
// Preserve small differences that would round both daily rates to the same cent.
const boardRent=v=>v>0&&v<1?'$'+v.toFixed(v<.01?6:4):money(v)
const boardMetrics=['Daily rent','Parcels','Lifetime','Base rent','Measured','Per parcel']
const boardSchedules=['My forecast','No boosts','24h regular']
function boardSchedule(mode){
 const x=boostStats()
 return {h:[x.h,0,24][mode],event:mode?0:x.event}
}
function boardValue(value,sort){
 if(value==null||value<0)return '—'
 if(sort===1)return fmt(value)
 if(sort===2)return boardRent(value)
 return boardRent(value)+(sort===5?'/yr':'/day')
}
function boardPosition(list){
 const valid=list.filter(p=>p.score>=0),me=list.find(p=>p.id<0)
 const positions=new Map()
 valid.forEach((p,i)=>{if(!positions.has(p.score))positions.set(p.score,i+1)})
 const rank=p=>positions.get(p.score)
 const ahead=me.score<0?[]:valid.filter(p=>p.score>me.score)
 const opponent=ahead.at(-1)||list.find(p=>p.id>=0)
 return {me,valid,rank,opponent}
}
function boardGap(p,me,sort){
 if(me.score<0||p.score<0)return 'Gap unavailable'
 const gap=p.score-me.score
 if(!gap)return 'Tied with you'
 return boardValue(Math.abs(gap),sort)+(sort===1?(Math.abs(gap)===1?' parcel':' parcels'):'')+(gap>0?' ahead':' behind')
}
function boardAge(at,now=Date.now()){
 const days=Math.floor((now-at)/DAY)
 return days>0?fmt(days)+'d ago':days<0?'Check date':'Within 24h'
}
function boardOutlook(list,me){
 const races=list.filter(p=>p.id>=0).map(p=>({p,r:raceModel(me,p)}))
  .filter(({r})=>r?.days>0&&r.days<=36525).sort((a,b)=>a.r.days-b.r.days)
 const race=races[0],measured=list.filter(p=>p.stats.pace!=null).sort((a,b)=>b.stats.pace-a.stats.pace)
 const fastest=measured[0],tied=measured.filter(p=>p.stats.pace===fastest.stats.pace).length
 const panel=(label,value,detail,action)=>{
  const text='<small>'+label+(action?' ›':'')+'</small><b>'+value+'</b><small>'+detail+'</small>'
  return action?button(action,text,'outlookLink'):'<div>'+text+'</div>'
 }
 const stale=list.filter(p=>p.id>=0&&Date.now()-p.at>=7*DAY)
 return '<div class="boardOutlook">'+
  panel('Your 30-day forecast',money(me.day*30),money(me.day*365)+' per year')+
  panel('Fastest measured',tied>1?fmt(tied)+' tied':fastest?boardName(fastest):'Awaiting readings',fastest?boardRent(fastest.stats.pace)+'/day · '+fmt(+fastest.stats.days.toFixed(1))+' days':'Two readings, 24h apart',tied===1&&fastest?.id>=0?'duel:'+fastest.id+':1':null)+
  panel('Lifetime race',race?fmt(race.r.days)+(race.r.days===1?' day':' days'):'No crossover',race?(race.r.gap>0?'You could pass '+esc(race.p.name):esc(race.p.name)+' could pass you'):'Needs lifetime totals and a closing gap',race?'duel:'+race.p.id+':2':null)+
  panel('Recent snapshots',fmt(list.length-1-stale.length)+' of '+fmt(list.length-1),stale.length?fmt(stale.length)+(stale.length===1?' needs':' need')+' a new snapshot':'All within 7 days')+'</div>'
}
function leaderboard(){
 const {h,event}=boardSchedule(boardMode)
 const list=rankedPlayers(h,event,boardSort),{me,valid,rank,opponent}=boardPosition(list)
 const amount=n=>boardValue(n,boardSort)
 const label=boardMetrics[boardSort]
 const title=!opponent?'Start your leaderboard':me.score<0?'Your rank is pending':'You’re #'+rank(me)+' of '+valid.length
 const lead=!opponent?'Add a player by screenshot or enter their stats. Track how their rent and parcel mix compare with yours.':
  me.score<0?(boardSort===5?'Add your first parcel to rank by efficiency.':'Log two lifetime rent readings at least 24 hours apart to rank by measured pace.'):
  amount(me.score)+' · '+(opponent.score<0?'Only you have a result so far.':esc(opponent.name)+' is '+boardGap(opponent,me,boardSort).toLowerCase()+'.')
 const intro=reportHero('Your rank · '+label,title,lead,button('rival:-1','+ Track player','soft'))
 const rows=list.map(p=>{
 const you=p.id<0
 const info=you?'Your profile':boardSort===4&&p.stats.last?'Rent · '+boardAge(p.stats.last.at):boardAge(p.at)
 const width=valid[0]?.score>0?100*Math.max(0,p.score)/valid[0].score:0
 return `<div class="rankEntry ${you?'rivalSelf':''}" data-rank-id="${p.id}">
 <details data-rank-id="${p.id}" class="rivalCard"><summary>
 <span class="rivalRank">${rank(p)?'#'+rank(p):'—'}</span>
 <span><b>${esc(p.name)}${you?' · You':''}</b><small>${fmt(p.n)} parcels · ${rates[tier(p.n)]}× · +${p.passport}%</small></span>
 <span><b>${amount(p.score)}</b><small>${you?'Your result':boardGap(p,me,boardSort)}</small></span>
 <i style="width:${width}%"></i></summary>
 <div class="rivalBody">${reportGrid(reportStat('Estimated day',boardRent(p.day))+reportStat('30 days',money(p.day*30))+reportStat('Year',money(p.day*365))+reportStat('Without boosts / day',boardRent(p.base)))}
 ${you?'':row('Annual difference vs you',signedRent((p.day-me.day)*365))}
 ${row('Lifetime rent',p.total==null?'Unknown':boardRent(p.total))}
 <div class="rivalMix">${boardFields.map((k,i)=>'<span><i style="background:'+colors[i]+'"></i>'+names[i]+' <b>'+fmt(p[k])+'</b></span>').join('')}</div>
 ${you?'':trendPanel(p)}</div></details>
 <div class="rankFoot"><small>${info}</small>${you?button('quick','Update my stats'):button('rival:'+p.id,'+ Snapshot')+button('duel:'+p.id,'Compare with me','soft')}</div></div>`
 }).join('')
 const hint=['Daily estimate using the same US boost schedule for everyone.','Total parcels across all four rarities.','Latest lifetime totals. Your total includes the live estimate.','Daily rent with passport and no ad boosts.','Daily gain between first and last lifetime readings. Each player needs at least 24 hours of data.','Forecast annual rent divided by parcels owned.'][boardSort]
 const filter=(label,key,choices,index)=>'<div><small>'+label+'</small>'+segments(key,choices,index)+
  '<select aria-label="'+label+'" data-board="'+key+'">'+choices.map((x,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'
 const controls='<div class="boardTools">'+filter('Rank by','boardSort',boardMetrics,boardSort)+filter('Boost schedule','boardMode',boardSchedules,boardMode)+'</div>'
 return intro+(opponent?boardOutlook(list,me):'')+card('Standings',controls+
  '<p class="boardHint">'+hint+' Forecasts use '+prettyH(h)+'/day including '+prettyH(event)+'/month at 50×.</p>'+rows+
  (!opponent?'<p>Tracked players stay with this profile and are included in backups. Add another snapshot later to measure growth.</p>':''),
  opponent?button('duel:'+opponent.id,'Head-to-head','soft'):'','standings')
}
// Locate the two light bands surrounding the lifetime rent digits in a cropped card.
function profileBox(data,w,h){
 const light=(x,y)=>{
 const i=(y*w+x)*4
 return data[i]>223&&data[i+1]>218&&data[i+2]>207
 }
 let best=null,score=0
 for(let y=0;y<h;y++){
 let left=0
 for(let x=0;x<=w;x++){
 if(x<w&&light(x,y))continue
 const width=x-left,scale=width/634
 if(left>0&&x<w&&width>Math.max(160,w*.42)&&width<w*.97&&y+55*scale<h){
 const below=Math.round(y+51*scale),middle=Math.round(y+25*scale)
 let good=0,ink=0
 for(let k=1;k<60;k++){
 const u=Math.round(left+k*width/60)
 if(light(u,below))good++
 if(!light(u,middle))ink++
 }
 if(good>=55&&ink>=9){
 let low=y,high=below
 while(low>0&&light(Math.round(left+width*.52),low-1)&&low>y-25*scale)low--
 while(high<h-1&&light(Math.round(left+width*.52),high+1)&&high<below+25*scale)high++
 const quality=good+ink*.3-Math.abs((high-low)/scale-69)-Math.abs((y-low)/scale-9)*.35
 if(quality>score){score=quality;best={scale,x:left,y:(low+high)/2}}
 }
 }
 left=x+1
 }
 }
 if(best){
 const cy=Math.round(best.y+19*best.scale)
 let a=Math.round(best.x+300*best.scale),b=a
 while(a>0&&light(a-1,cy))a--
 while(b<w&&light(b,cy))b++
 if(Math.abs(b-a-634*best.scale)<20*best.scale){best.x=a;best.scale=(b-a)/634}
 }
 return best
}
function alignProfile(image,ctx){
 const src=document.createElement('canvas')
 src.width=image.width;src.height=image.height
 const c=src.getContext('2d')
 c.drawImage(image,0,0)
 const box=profileBox(c.getImageData(0,0,src.width,src.height).data,src.width,src.height)
 if(!box){ctx.drawImage(image,0,0,944,2048);return}
 const {scale,x,y}=box
 ctx.fillStyle='white';ctx.fillRect(0,0,944,2048)
 ctx.drawImage(src,Math.round(189-x/scale),Math.round(973-y/scale),Math.round(src.width/scale),Math.round(src.height/scale))
}
function clippedDigit(run){
 const direct=scanDigit(run)
 if(run.h>=35||run.h<27)return direct
 const scores=Object.entries(digitShapes).map(([digit,pattern])=>{
 let diff=0
 for(let j=0;j<16;j++){
 let bits=pattern[Math.floor((j+.5)*run.h/37)]^run.shape[j]
 while(bits){bits&=bits-1;diff++}
 }
 return {digit,diff}
 }).sort((a,b)=>a.diff-b.diff)
 return scores[0].diff<42&&scores[1].diff-scores[0].diff>=5?scores[0].digit:'?'
}

const boardHolding=p=>({...p,b:p.passport?levels[p.passport/5-1]:0})
function playerTrend(shots,tracked=true){
 const readings=shots.filter(p=>p.total!=null)
 const first=readings[0],last=readings.at(-1)
 const days=last?(last.at-first.at)/DAY:0
 const decrease=readings.some((x,i)=>i&&x.total<readings[i-1].total)
 const gain=days&&!decrease?last.total-first.total:null
 const pace=days>=1&&!decrease?gain/days:null
 const result={first,last,days,gain,pace,hours:null,reason:decrease?'Lifetime rent fell. Check your readings.':'Add two lifetime readings at least 24 hours apart.'}
 if(!tracked||pace==null)return result
 let extra=0,weight=0,low=0,used=0,cursor=0
 for(let i=1;i<readings.length;i++){
 const a=readings[i-1],b=readings[i],t=(b.at-a.at)/DAY
 if(t<=0||!boardTotal(a))continue
 let changed=false
 while(cursor<shots.length&&shots[cursor].at<=b.at){
 const v=shots[cursor++]
 if(v.at>a.at&&[...boardFields,'passport'].some(k=>v[k]!==a[k]))changed=true
 }
 if(changed)continue
 const base=rentYear(boardHolding(a),0,0,0,0)/365
 const mult=rates[tier(boardTotal(a))]
 const uplift=(b.total-a.total)/base-t
 if(uplift< -1e-5||uplift>49*t+1e-5)continue
 extra+=Math.min(t,Math.max(0,uplift/(mult-1)))
 low+=Math.max(0,uplift/49)
 weight+=t;used++
 }
 if(weight<1)return {...result,reason:'Need 24 hours of consistent readings with unchanged holdings and passport.'}
 return {...result,hours:extra*24/weight,min:Math.min(24,low*24/weight),used,weight}
}
function trendPanel(p){
 const shots=shotList(p),a=shots[0],d=p.stats,change=p.n-boardTotal(a)
 const range=d.hours==null?d.reason:'About '+prettyH(d.min)+'–'+prettyH(d.hours)+' boosted per day across '+d.used+' stable interval'+(d.used===1?'':'s')+' ('+fmt(+d.weight.toFixed(1))+' days).'
 return `<div class="trackTrend"><b>Growth since ${shortDate(localDay(a.at))}</b>
 ${shots.length>1?spark(shots.map(boardTotal),'var(--purple)')+row('Parcel change',(change>0?'+':'')+fmt(change)):''}
 ${row('Rent gain'+(d.days?' · '+fmt(+d.days.toFixed(2))+' days':''),d.gain==null?'—':boardRent(d.gain))}
 ${row('Measured daily rent',d.pace==null?'—':boardRent(d.pace))}
 <div class="eventPreview"><b>Estimated boost habits</b>${range}${d.hours==null?'':'<small>Lower bound assumes 50× time. Upper bound uses the regular tier, capped at 24h. Exact ad counts are unknown.</small>'}</div>
 <details class="fold"><summary>Snapshot history (${shots.length})</summary>${shots.reverse().map(v=>row('<b>'+clockLabel(v.at)+'</b><small>'+fmt(boardTotal(v))+' plots · +'+v.passport+'% · '+(v.total==null?'No reading':boardRent(v.total))+'</small><small>'+boardFields.map((k,i)=>names[i][0]+' '+fmt(v[k])).join(' · ')+'</small>',button('fixShot:'+p.id+':'+v.at,'Correct'))).join('')}</details>
 </div>`
}
function raceModel(a,b,now=Date.now(),measured=false){
 const estimate=p=>{
 const last=p.stats.last
 if(measured&&p.stats.pace==null)return null
 const pace=measured?p.stats.pace:p.day
 if(p.id<0)return {amount:p.total,pace}
 if(!last)return null
 return {amount:last.total+pace*Math.max(0,(now-last.at)/DAY),pace}
 }
 const x=estimate(a),y=estimate(b)
 if(!x||!y)return null
 const gap=y.amount-x.amount,speed=x.pace-y.pace
 const days=gap===0?0:gap*speed>0?Math.ceil(gap/speed):null
 return {gap,speed,days,x,y}
}
function raceText(a,b,measured){
 const now=Date.now(),r=raceModel(a,b,now,measured)
 if(!r)return measured?'Both players need lifetime readings at least 24 hours apart.':'Add a lifetime rent reading for each player to project a crossover.'
 if(!r.gap)return 'Projected lifetime totals are tied today.'
 const [leader,chaser]=r.gap>0?[b,a]:[a,b]
 const when=r.days==null?'No crossover at these rates.':r.days>36525?'Crossover is more than 100 years away.':esc(chaser.name)+' could catch up around '+shortDate(localDay(now+r.days*DAY))+' ('+fmt(r.days)+' days).'
 return esc(leader.name)+' leads by about '+boardRent(Math.abs(r.gap))+'. '+when
}
const signedRent=v=>(v<0?'−':v>0?'+':'')+boardRent(Math.abs(v))
const boardName=p=>p.id<0?'You':esc(p.name)
const boardReadings=p=>p.id<0?s.readings||[]:shotList(p).filter(r=>r.total!=null)
function recentPace(p){
 const readings=boardReadings(p),last=readings.at(-1)
 if(!last||p.stats.pace==null)return null
 const recent=readings.filter(x=>last.at-x.at<=7*DAY)
 return playerTrend(recent,false)
}
// Split a product difference exactly, sharing interactions between the factors.
// Use the midpoint of each pair so reversing the players reverses every sign.
function rentDrivers(a,b){
 const mean=(x,y)=>(x+y)/2
 const raw=p=>p.base/(1+p.passport/100),mult=p=>p.base?p.day/p.base:1
 const x=raw(a),y=raw(b),px=1+a.passport/100,py=1+b.passport/100
 const mx=a.n?mult(a):mult(b),my=b.n?mult(b):mult(a)
 const avg=mean(px*mx,py*my),typical=rentYear(make(''),1,0,0,0)/365
 const count=(a.n-b.n)*typical
 return [['Parcel count',count*avg],['Rarity mix',(x-y-count)*avg],
  ['Passport',mean(x,y)*(px-py)*mean(mx,my)],['Boost tier',mean(x,y)*mean(px,py)*(mx-my)]]
  .map(([label,value])=>({label,value:Math.abs(value)<1e-12?0:value*365}))
}
function catchUpPlan(target,h,event){
 if(target<=annual(0,0,h,event)/365)return null
 const assets=rentNeeds(target*365/12,h,event)
 let hours=null
 if(annual(0,0,24,event)/365>=target){
  let lo=Math.ceil(h*60),hi=1440
  while(lo<hi){
   const mid=Math.floor((lo+hi)/2)
   if(annual(0,0,mid/60,event)/365>=target)hi=mid
   else lo=mid+1
  }
  hours=lo/60
 }
 return {assets,hours}
}
function duelPlan(a,b,h,event){
 if(a.id>=0&&b.id>=0)return ''
 const me=a.id<0?a:b,other=me===a?b:a
 const plan=catchUpPlan(other.day,h,event)
 if(!plan)return '<div class="boardCall"><b>'+(!me.day?'Start with a parcel':me.day===other.day?'Your daily forecasts match':'Your forecast is ahead')+'</b><p>'+
  (!me.day?'Add holdings to compare earning potential.':me.day===other.day?'Check measured pace to see how actual boost time changes the result.':'At this schedule you gain '+boardRent((me.day-other.day)*30)+' more over 30 days. Check the race to compare lifetime totals.')+'</p></div>'
 const {assets,hours}=plan
 const gap=assets?Math.max(0,assets.cost-s.ab):0
 return '<div class="boardCall"><b>How to match '+esc(other.name)+'’s daily rent</b>'+
  (assets?'<p>'+splitText(assets.p,assets.b)+' for <strong>'+fmt(assets.cost)+' AB</strong>. '+(gap?fmt(gap)+' AB short of that target.':'Your current balance covers this.')+'</p>'+
  '<small>Lowest modeled AB cost using average new parcels, whole passport milestones and US tier changes. Your new tier would be '+rates[tier(s.c+s.r+s.e+s.l+assets.p)]+'×.</small>':'<p>Target exceeds the purchase model.</p>')+
  '<p>'+(hours==null?'Boost time alone cannot close this gap.':'Or boost for <strong>'+Math.floor(hours)+'h '+Math.round(hours*60)%60+'m/day</strong> with your current holdings. Keep their schedule and your monthly 50× hours fixed.')+'</p></div>'
}
function duelDrivers(a,b){
 const factors=rentDrivers(a,b)
 const max=Math.max(...factors.map(f=>Math.abs(f.value)),1e-10)
 return '<h3>What drives the gap?</h3><small>Annual advantage by factor. Each bar points toward the player it favors.</small>'+
  '<div class="duelLegend"><b>'+boardName(a)+'</b><b>'+boardName(b)+'</b></div>'+
  factors.map(({label,value})=>'<div class="driver"><span>'+label+'</span><div><i style="width:'+50*Math.abs(value)/max+'%;'+(value<0?'left:50%;background:var(--green)':'right:50%')+'"></i></div><b>'+boardRent(Math.abs(value))+'<em>'+(value===0?'Even':boardName(value>0?a:b))+'</em></b></div>').join('')+
  '<small>Rarity compares each mix to average parcels. Shared effects are divided between factors.</small>'
}
function duelMetric(label,x,y,format=boardRent){
 const scale=Math.max(Math.abs(x||0),Math.abs(y||0),1e-10)
 const value=v=>v==null?'—':format(v)
 return `<div class="duelMetric"><strong>${value(x)}</strong><small>${label}</small><strong>${value(y)}</strong></div><div class="duelBars"><i style="width:${Math.abs(x||0)/scale*100}%"></i><i style="width:${Math.abs(y||0)/scale*100}%"></i></div>`
}
function duelMix(a,b){
 const mix=p=>'<div class="parcelStrip">'+boardFields.map((k,i)=>'<i style="width:'+(p.n?100*p[k]/p.n:0)+'%;background:'+colors[i]+'"></i>').join('')+'</div>'
 const count=(p,k)=>fmt(p[k])+(p.n?' · '+percentText(p[k]/p.n):'')
 return '<h3>Parcel mix</h3><div class="duelLegend"><b>'+boardName(a)+'</b><b>'+boardName(b)+'</b></div><div class="mixPair">'+mix(a)+mix(b)+'</div>'+
  boardFields.map((k,i)=>'<div class="duelMetric"><strong>'+count(a,k)+'</strong><small><i style="background:'+colors[i]+'"></i>'+names[i]+'</small><strong>'+count(b,k)+'</strong></div>').join('')+
  duelMetric('Rarity vs expected',a.luck,b.luck,percentText)+
  '<small>Positive values mean the mix earns more than average before boosts. Bars show magnitude.</small>'
}
function duelCurve(series,days){
 const values=series.flat().map(d=>d.y),low=Math.min(...values),high=Math.max(...values)
 const lines=series.map((points,i)=>{
  const xy=points.map(d=>[6+d.x/days*348,112-(d.y-low)/(high-low||1)*104])
  const [x,y]=xy.at(-1)
  return '<g stroke="'+(i?'var(--green)':'var(--purple)')+'"><polyline fill="none" stroke-width="3" stroke-linejoin="round" '+(i?'stroke-dasharray="6 4" ':'')+'points="'+xy.join(' ')+'"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="var(--paper)" stroke-width="2"/></g>'
 }).join('')
 return '<div class="duelCurve"><small>'+boardRent(high)+'</small><svg aria-hidden="true" viewBox="0 0 360 120"><path d="M6 8H354M6 60H354M6 112H354" stroke="var(--line)"/>'+lines+'</svg><small>'+boardRent(low)+'</small></div>'
}
function duelGrowth(a,b){
 const x=recentPace(a),y=recentPace(b)
 const history=[a,b].map(p=>boardReadings(p))
 const span=Math.max(a.stats.days,b.stats.days)
 const graph=span>0&&[a,b].every(p=>p.stats.gain!=null)?
  '<h3>Rent gained since first reading</h3>'+duelCurve(history.map(rows=>rows.map(r=>({x:(r.at-rows[0].at)/DAY,y:r.total-rows[0].total}))),span)+
  '<small>Day 0 to day '+fmt(+span.toFixed(2))+'. Each line starts at its own first reading and ends at the last observation.</small>':''
 const detail=p=>{
  const d=p.stats,latest=recentPace(p)
  const dates=d.first?clockLabel(d.first.at)+' – '+clockLabel(d.last.at):'No lifetime readings yet'
  const first=p.past?.[0],change=first?p.n-boardTotal(first):0
  const days=first?(p.at-first.at)/DAY:0
  const growth=first?'<p>'+(change>0?'+':'')+fmt(change)+' parcels since '+shortDate(localDay(first.at))+
   (days>=1?' · '+fmt(+(change/days).toFixed(2))+'/day':'')+'. Passport '+first.passport+'% → '+p.passport+'%.</p>':''
  return '<div class="boardCall"><b>'+boardName(p)+'</b><small>'+dates+'</small><p>'+
   (d.pace==null?d.reason:'Measured across '+fmt(+d.days.toFixed(2))+' days. '+(latest?.pace!=null?'Recent pace covers '+fmt(+latest.days.toFixed(2))+' days.':'No recent interval of at least 24 hours.'))+'</p>'+
   growth+(p.id<0?'<small>Daily check-ins with lifetime rent build your history.</small>':d.pace==null?'':'<small>'+(d.hours==null?d.reason:'Estimated boost time · '+prettyH(d.min)+'–'+prettyH(d.hours)+'/day across '+fmt(+d.weight.toFixed(1))+' days with stable holdings. The lower bound assumes 50×, the upper bound regular boosts.')+'</small>')+'</div>'
 }
 return '<h3>Measured growth</h3><small>Recent pace uses readings within seven days of each player’s last reading. Date ranges may differ.</small>'+
  duelMetric('Measured / day',a.stats.pace,b.stats.pace)+duelMetric('Recent / day',x?.pace,y?.pace)+
  duelMetric('Lifetime gain',a.stats.gain,b.stats.gain)+duelMetric('Readings',history[0].length,history[1].length,fmt)+
  graph+detail(a)+detail(b)
}
function duelRace(a,b,days,measured){
 const r=raceModel(a,b,Date.now(),measured)
 let body='<div class="boardCall"><b>Lifetime overtake</b><p>'+raceText(a,b,measured)+'</p></div>'
 if(!r)return body
 const series=[r.x,r.y].map(p=>[{x:0,y:p.amount},{x:days,y:p.amount+days*p.pace}])
 const gap=r.gap-r.speed*days
 const own=a.id<0||b.id<0
 const rival=a.id<0?r.y:r.x,you=a.id<0?r.x:r.y
 const required=Math.max(0,rival.pace+(rival.amount-you.amount)/days)
 const target=own?'<p>'+(required>you.pace?'To catch up by then, you need '+boardRent(required)+'/day, an extra '+boardRent(required-you.pace)+'/day.':
  required>0?'You need '+boardRent(required)+'/day to finish at least level.':'Your current total already covers their projection.')+'</p>':''
 const sources=[a,b].filter(p=>p.id>=0).map(p=>esc(p.name)+' · '+clockLabel(p.stats.last.at)).join('<br>')
 return body+'<h3>Projected lifetime rent</h3>'+duelCurve(series,days)+
  '<div class="duelAxis"><small>Today</small><small>Day '+days+'</small></div>'+
  duelMetric('Today',r.x.amount,r.y.amount)+duelMetric('Added in '+days+' days',days*r.x.pace,days*r.y.pace)+
  duelMetric('Day '+days,series[0][1].y,series[1][1].y)+
  '<div class="boardCall"><b>'+(gap===0?'Projected tie':boardName(gap>0?b:a)+' · '+boardRent(Math.abs(gap))+' ahead')+'</b><p>Day '+days+' at constant rates. Earlier rival readings are projected to today. New purchases or boost changes can shift this estimate.</p>'+target+'<small>Last rival readings<br>'+sources+'</small></div>'
}
function duelPanel(a,b,tab=0,mode=boardMode,days=90,measured=false){
 const {h,event}=boardSchedule(mode)
 const legend='<div class="duelLegend"><b>'+boardName(a)+'</b><b>'+boardName(b)+'</b></div>'
 const schedule='<small>Shared forecast · '+prettyH(h)+'/day including '+prettyH(event)+'/month at 50×</small>'
 if(tab===1)return legend+duelGrowth(a,b)
 if(tab===2)return (measured?'':schedule)+legend+duelRace(a,b,days,measured)
 const diff=Math.abs(a.day-b.day)<1e-12?0:a.day-b.day
 const winner=diff>0?a:b
 const lead=diff?(winner.id<0?'You earn ':boardName(winner)+' earns ')+boardRent(Math.abs(diff))+' more per day':'Daily forecasts are tied'
 return schedule+legend+duelMetric('Daily forecast',a.day,b.day)+
  '<div class="boardCall"><b>'+lead+'</b><p>'+boardRent(Math.abs(diff)*30)+' difference in 30 days · '+boardRent(Math.abs(diff)*365)+' in a year</p></div>'+
  duelPlan(a,b,h,event)+duelDrivers(a,b)+
  '<h3>Side by side</h3>'+legend+duelMetric('Parcels',a.n,b.n,fmt)+
  duelMetric('Regular tier',rates[tier(a.n)],rates[tier(b.n)],v=>v+'×')+
  duelMetric('Passport',a.passport,b.passport,v=>v+'%')+
  duelMetric('Base rent / day',a.base,b.base)+duelMetric('Rent / parcel / yr',a.eff,b.eff)+
  duelMetric('Measured / day',a.stats.pace,b.stats.pace)+duelMetric('Lifetime rent',a.total,b.total)+duelMix(a,b)
}
function duel(id,initialTab=0){
 const {h,event}=boardSchedule(boardMode),initial=rankedPlayers(h,event,0)
 const pick=(label,key,selected)=>'<label>'+label+'<select name="'+key+'">'+initial.map(p=>'<option value="'+p.id+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+(p.id<0?' · You':'')+'</option>').join('')+'</select></label>'
 const options=(key,labels,selected)=>'<div class="segments" role="group" aria-label="'+({tab:'Comparison view',mode:'Boost schedule',basis:'Pace source',horizon:'Projection length'})[key]+'" data-group="'+key+'">'+labels.map((label,i)=>'<button type="button" aria-pressed="'+(i===selected)+'" class="'+(i===selected?'selected':'')+'">'+label+'</button>').join('')+'</div>'
 show('Head-to-head','<div class="rivalInputs">'+pick('Left player','left',-1)+pick('Right player','right',id)+'</div>'+
  options('tab',['Compare','Growth','Race'],initialTab)+options('mode',boardSchedules,boardMode)+
  options('basis',['Forecast','Measured pace'],0)+options('horizon',['30 days','90 days','1 year'],1)+'<div id="duelStats"></div>',null,null,'duelSheet')
 const form=modal.querySelector('form'),state={tab:initialTab,mode:boardMode,basis:0,horizon:1}
 const groups=[...form.querySelectorAll('[data-group]')]
 function update(){
  const {tab,mode,basis,horizon}=state
  const {h,event}=boardSchedule(mode),list=rankedPlayers(h,event,0)
  const get=k=>list.find(p=>p.id===+form.elements[k].value)
  const a=get('left'),b=get('right')
  for(const group of groups){
   const key=group.dataset.group
   group.hidden=key==='mode'?tab===1||tab===2&&!!basis:key!=='tab'&&tab!==2
   ;[...group.children].forEach((btn,i)=>{
    btn.classList.toggle('selected',state[key]===i)
    btn.setAttribute('aria-pressed',String(state[key]===i))
   })
  }
  $('duelStats').innerHTML=a===b?'<p>Select two different players.</p>':duelPanel(a,b,tab,mode,[30,90,365][horizon],!!basis)
 }
 for(const group of groups)[...group.children].forEach((btn,i)=>btn.onclick=()=>{state[group.dataset.group]=i;update()})
 form.onchange=update;update()
}
