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
 return {...p,n,base,day,id:j-1,stats,luck,eff:n?day*365/n:null,score:[day,n,p.total??-1,base,stats.pace??-1][sort]}
 }).sort((a,b)=>b.score-a.score||a.id-b.id)
}
function leaderboard(){
 const x=boostStats(),h=[x.h,0,24][boardMode],event=boardMode?0:x.event
 const list=rankedPlayers(h,event,boardSort),me=list.find(p=>p.id<0)
 const positions=new Map()
 list.forEach((p,i)=>{if(!positions.has(p.score))positions.set(p.score,i+1)})
 const rank=p=>positions.get(p.score)
 const amount=n=>n<0?'—':boardSort===1?fmt(n)+' plots':boardSort===2?money(n):rentAmount(n)+'/day'
 const intro=reportHero('Player leaderboard',me.score<0?'Your pace is pending':'You’re #'+rank(me)+' of '+list.filter(p=>p.score>=0).length,'US tiers · Everyone uses '+prettyH(h)+'/day including '+prettyH(event)+'/month at 50×. Measured rent uses dated readings.',button('rival:-1','+ Track player','soft'))
 const rows=list.map(p=>{
 const you=p.id<0
 return `<details data-rank-id="${p.id}" class="rivalCard ${you?'rivalSelf':''}"><summary>
 <span class="rivalRank">${p.score<0?'—':'#'+rank(p)}</span>
 <span><b>${esc(p.name)}${you?' · You':''}</b><small>${fmt(p.n)} plots · ${rates[tier(p.n)]}× · +${p.passport}%</small></span>
 <span><b>${amount(p.score)}</b><small>${you?'Your stats':'Updated '+shortDate(localDay(p.at))}</small></span>
 <i style="width:${list[0].score>0?100*Math.max(0,p.score)/list[0].score:0}%"></i></summary>
 <div class="rivalBody">${reportGrid(reportStat('Estimated day',rentAmount(p.day))+reportStat('30 days',money(p.day*30))+reportStat('Year',money(p.day*365))+reportStat('Without boosts / day',rentAmount(p.base)))}
 ${you?'':row('Annual difference vs you',delta((p.day-me.day)*365))}
 ${row('Lifetime rent',p.total==null?'Unknown':money(p.total))}
 <div class="rivalMix">${boardFields.map((k,i)=>'<span><i style="background:'+colors[i]+'"></i>'+names[i]+' <b>'+fmt(p[k])+'</b></span>').join('')}</div>
 ${you?'':trendPanel(p)}
 ${button(you?'quick':'rival:'+p.id,you?'Update my stats':'+ Add snapshot','soft wide')}</div></details>`
 }).join('')
 return intro+card('Compare players','<div class="boardTools"><div><small>Rank by</small>'+segments('boardSort',['Daily rent','Parcels','Lifetime','Base rent','Measured'],boardSort)+'</div><div><small>Boost schedule</small>'+segments('boardMode',['My forecast','None','24h regular'],boardMode)+'</div></div>'+(list.length>1?button('duel:'+(list.find(p=>p.id>=0).id),'Head-to-head comparison','primary wide'):'')+'<p>Measured uses lifetime rent changes over at least 24 hours. Open a player for growth and boost estimates.</p>'+rows+(list.length===1?'<p>Track another player with a Player Info screenshot. Your list is private to this profile and included in backups.</p>':''))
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
 ${row('Rent gain'+(d.days?' · '+fmt(+d.days.toFixed(2))+' days':''),d.gain==null?'—':rentAmount(d.gain))}
 ${row('Measured daily rent',d.pace==null?'—':rentAmount(d.pace))}
 <div class="eventPreview"><b>Estimated boost habits</b>${range}${d.hours==null?'':'<small>Lower bound assumes 50× time. Upper bound uses the regular tier, capped at 24h. Exact ad counts are unknown.</small>'}</div>
 <details class="fold"><summary>Snapshot history (${shots.length})</summary>${shots.reverse().map(v=>row('<b>'+clockLabel(v.at)+'</b><small>'+fmt(boardTotal(v))+' plots · +'+v.passport+'% · '+(v.total==null?'No reading':rentAmount(v.total))+'</small><small>'+boardFields.map((k,i)=>names[i][0]+' '+fmt(v[k])).join(' · ')+'</small>',button('fixShot:'+p.id+':'+v.at,'Correct'))).join('')}</details>
 ${button('duel:'+p.id,'Compare with me','soft wide')}</div>`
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
 return {gap,speed,days}
}
function raceText(a,b,measured){
 const now=Date.now(),r=raceModel(a,b,now,measured)
 if(!r)return measured?'Both players need lifetime readings at least 24 hours apart.':'Add a lifetime rent reading for each player to project a crossover.'
 if(!r.gap)return 'Projected lifetime totals are tied today.'
 const [leader,chaser]=r.gap>0?[b,a]:[a,b]
 const when=r.days==null?'No crossover at these rates.':r.days>36525?'Crossover is more than 100 years away.':esc(chaser.name)+' could catch up around '+shortDate(localDay(now+r.days*DAY))+' ('+fmt(r.days)+' days).'
 return esc(leader.name)+' leads by about '+rentAmount(Math.abs(r.gap))+'. '+when
}
function duelPanel(a,b){
 const barPair=(label,x,y,format)=>{
 const scale=Math.max(Math.abs(x||0),Math.abs(y||0),1e-10)
 const value=v=>v==null?'—':format(v)
 return `<div class="duelMetric"><strong>${value(x)}</strong><small>${label}</small><strong>${value(y)}</strong></div><div class="duelBars"><i style="width:${Math.abs(x||0)/scale*100}%"></i><i style="width:${Math.abs(y||0)/scale*100}%"></i></div>`
 }
 return barPair('Daily forecast',a.day,b.day,rentAmount)+barPair('Measured / day',a.stats.pace,b.stats.pace,rentAmount)+barPair('Lifetime rent',a.total,b.total,money)+barPair('Parcels',a.n,b.n,fmt)+barPair('Rent / plot / yr',a.eff,b.eff,rentAmount)+barPair('Parcel luck',a.luck,b.luck,percentText)+
 '<small>Luck compares base rent to expected rarity odds. Bars show magnitude. Efficiency uses annual rent per parcel under the selected schedule.</small>'+
 '<div class="eventPreview"><b>Lifetime overtake</b><strong>Selected schedule</strong><p>'+raceText(a,b,false)+'</p><strong>Measured pace</strong><p>'+raceText(a,b,true)+'</p><small>Earlier readings are projected to today. Assumes constant rates. Different capture dates and future purchases can shift the result.</small></div>'+
 boardFields.map((k,i)=>barPair(names[i],a[k],b[k],fmt)).join('')
}
function duel(id){
 const x=boostStats(),h=[x.h,0,24][boardMode],event=boardMode?0:x.event
 const list=rankedPlayers(h,event,0)
 const pick=(label,key,selected)=>'<label>'+label+'<select name="'+key+'">'+list.map(p=>'<option value="'+p.id+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+(p.id<0?' · You':'')+'</option>').join('')+'</select></label>'
 show('Head-to-head','<div class="rivalInputs">'+pick('Left player','left',-1)+pick('Right player','right',id)+'</div><small>'+prettyH(h)+'/day · '+prettyH(event)+'/month at 50×</small><div id="duelStats"></div>')
 const form=modal.querySelector('form')
 function update(){
 const get=k=>list.find(p=>p.id===+form.elements[k].value)
 const a=get('left'),b=get('right')
 $('duelStats').innerHTML=a===b?'<p>Select two different players.</p>':duelPanel(a,b)
 }
 form.onchange=update;update()
}
