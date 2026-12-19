// Normalized digit shapes from the Player Info screen. No image leaves the browser.
function digitRuns(gray,left,top,right,bottom,threshold){
 const runs=[]
 let run
 for(let x=left;x<right;x++){
 let n=0,lo=bottom,hi=top
 for(let y=top;y<bottom;y++)if(gray[y*944+x]<threshold){n++;lo=Math.min(lo,y);hi=Math.max(hi,y)}
 if(n<2){run=null;continue}
 if(!run){run={x,y:lo,end:x,last:hi};runs.push(run)}
 run.end=x;run.y=Math.min(run.y,lo);run.last=Math.max(run.last,hi)
 }
 return runs.filter(r=>r.end-r.x>=3&&r.last-r.y>=4).map(r=>{
 const w=r.end-r.x+1,h=r.last-r.y+1,shape=[]
 for(let j=0;j<16;j++){
 let mask=0
 for(let i=0;i<12;i++)mask=2*mask+Number(gray[(r.y+Math.floor((j+.5)*h/16))*944+r.x+Math.floor((i+.5)*w/12)]<threshold)
 shape.push(mask)
 }
 return {w,h,shape,x:r.x}
 })
}
const digitShapes={"0":[192,1016,2044,2046,1822,3854,3855,3599,3599,3599,3855,3870,1950,2044,1020,240],"1":[124,2047,4095,4094,254,126,126,126,126,126,126,126,126,126,126,62],"2":[504,2046,2046,2047,15,15,15,62,62,248,240,992,4095,4095,4095,4094],"3":[1016,2044,2046,1822,30,30,252,252,510,30,15,15,2046,4094,4092,1008],"4":[124,124,252,252,504,504,952,952,1848,4028,4095,4095,4095,4095,56,56],"5":[2046,4094,2046,1934,1792,1920,2044,2046,2046,15,15,15,4094,4094,4094,1008],"6":[252,1022,2046,2046,1796,3840,3952,4092,4094,3855,3855,1807,2047,2046,1022,240],"7":[4094,4095,4095,3998,30,30,60,60,124,120,240,240,240,240,480,480],"8":[504,1020,2046,1982,1806,1934,1950,1020,2046,3854,3855,3855,4094,2046,2046,496],"9":[504,1020,2046,4094,3855,3855,3855,2047,1023,15,15,14,2046,2046,2044,496]}
function scanDigit(r){
 const scores=Object.entries(digitShapes).map(([digit,pattern])=>{
 let score=0
 for(let j=0;j<16;j++){
 let bits=pattern[j]^r.shape[j]
 while(bits){bits&=bits-1;score++}
 }
 return {digit,score}
 }).sort((a,b)=>a.score-b.score)
 return scores[0].score<=37&&scores[1].score-scores[0].score>=4?scores[0].digit:'?'
}
function scanBalances(gray){
 const read=(region,minH)=>digitRuns(gray,...region).filter(r=>r.h>=minH).map(scanDigit).join('')
 const rent=region=>{
 const runs=digitRuns(gray,...region),point=runs.findIndex(r=>r.h<=12&&r.w<=12)
 if(point<1)return ''
 const value=runs.slice(0,point).map(scanDigit).join('').replace(/^\?/,'')+'.'+runs.slice(point+1).map(scanDigit).join('').split('?')[0]
 return /^\d{1,7}\.\d{4,}$/.test(value)?value:''
 }
 const integer=region=>{const v=read(region,15);return /^\d{1,7}$/.test(v)?v:''}
 return {total:rent([194,949,819,992,175]),cash:rent([224,159,740,201,47]),ab:integer([222,236,359,266,44]),d:integer([459,236,558,266,44])}
}
function scanPanel(){
 return '<div class="scanPanel" id="scanPanel"><b>Paste a Player Info screenshot</b><small>Use ⌘V or Ctrl+V, drop an image, or choose a file. Processed on this device.</small><label class="scanChoose">Choose screenshot<input type="file" accept="image/png,image/jpeg,image/webp" id="scanFile"></label><p role="status" id="scanStatus"></p></div>'
}
function setupScan(onProfile){
 const panel=$('scanPanel'),form=panel.closest('form'),info=$('scanStatus')
 let serial=0
 async function decode(file){
 if(!file)return
 const id=++serial
 info.textContent='Reading balances…'
 try{
 const image=await createImageBitmap(file)
 if(!panel.isConnected||serial!==id){image.close();return}
 const canvas=document.createElement('canvas')
 canvas.width=944;canvas.height=2048
 const ctx=canvas.getContext('2d')
 if(onProfile)alignProfile(image,ctx);else ctx.drawImage(image,0,0,944,2048)
 image.close()
 const pixels=ctx.getImageData(0,0,944,2048).data
 const gray=new Uint8Array(944*2048)
 for(let i=0,j=0;i<gray.length;i++,j+=4)gray[i]=Math.round(.299*pixels[j]+.587*pixels[j+1]+.114*pixels[j+2])
 if(onProfile){info.textContent=onProfile(gray,pixels,canvas);return}
 const values=scanBalances(gray)
 if(!values.total&&!values.cash)throw Error()
 if(values.cash&&values.total&&+values.cash>+values.total)throw Error()
 const filled=[],missed=[]
 for(const [k,name] of Object.entries({ab:'Atlas Bucks',d:'diamonds',total:'lifetime rent',cash:'available rent'})){
 const field=form.elements[k]
 if(!field||field.disabled)continue
 field.value=values[k]
 field.classList.toggle('detected',!!values[k])
 ;(values[k]?filled:missed).push(name)
 }
 form.elements[values.ab&&!form.elements.ab.disabled?'ab':'total'].dispatchEvent(new Event('input',{bubbles:true}))
 info.textContent='Filled '+filled.join(', ')+'. '+(missed.length?'Enter '+missed.join(', ')+' manually. ':'')+'Verify the numbers and capture time before saving.'
 }catch{info.textContent='Could not read this layout. Try an uncropped portrait Player Info screenshot or enter the values manually.'}
 }
 $('scanFile').onchange=e=>{decode(e.target.files[0]);e.target.value=''}
 panel.ondragover=e=>e.preventDefault()
 panel.ondrop=e=>{e.preventDefault();decode(e.dataTransfer.files[0])}
 panel.readScreenshot=decode
}
function pastedScreenshot(e){
 const panel=$('scanPanel')
 if(!modal.open||!panel)return
 const image=[...e.clipboardData.items].find(x=>x.type.startsWith('image/'))
 if(image){e.preventDefault();panel.readScreenshot(image.getAsFile())}
}
document.addEventListener('paste',pastedScreenshot)
// 12 × 16 binary letter samples for the local Player Info reader.
const nameShapes={"A":[[1.04,240,504,504,504,504,956,924,924,924,2046,2046,2046,2046,3855,3855,3599],[1.04,240,240,240,504,504,504,988,924,924,924,2046,2046,2046,3855,3847,3591]],"B":[[0.75,4088,4094,4094,3871,3871,3870,4094,4092,4094,3871,3871,3871,3871,4094,4094,4088],[0.84,4088,4092,4094,3870,3870,3870,4092,4092,4094,3870,3854,3855,3854,4094,4094,4088]],"C":[[0.79,124,511,1022,1998,1922,3840,3840,3840,3840,3840,3840,1920,1998,2046,1022,248],[0.84,124,1023,1023,1987,1920,3840,3840,3584,3584,3840,3840,1920,1987,1023,1023,124]],"D":[[0.83,4064,4092,4092,3902,3870,3855,3855,3855,3855,3855,3855,3870,3966,4092,4092,4064],[0.92,4064,4092,4092,3902,3855,3855,3847,3847,3847,3847,3855,3855,3902,4092,4092,4064]],"E":[[0.58,4095,4095,4095,3968,3968,3968,4094,4094,4094,3968,3968,3968,3968,4095,4095,4095],[0.72,4094,4094,4094,3968,3968,3968,4094,4094,4094,3968,3968,3968,3968,4095,4095,4095]],"F":[[0.58,4095,4095,4095,3968,3968,3968,3968,4094,4094,4094,3968,3968,3968,3968,3968,3968],[0.68,4095,4095,4095,3968,3968,3968,4095,4095,4095,3968,3968,3968,3968,3968,3968,3968]],"G":[[0.88,124,1022,1022,1998,1920,3840,3840,3903,3903,3903,3847,1927,2015,1023,1023,124],[0.92,120,510,1022,1990,1792,3840,3840,3615,3615,3615,3847,1799,1991,1023,1023,120]],"H":[[0.83,3855,3855,3855,3855,3855,3855,4095,4095,4095,3855,3855,3855,3855,3855,3855,3855],[0.88,3847,3847,3847,3847,3847,3847,4095,4095,4095,3847,3847,3847,3847,3847,3847,3847]],"I":[[0.25,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095],[0.28,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095,4095]],"J":[[0.38,63,63,63,63,63,63,63,63,63,63,63,63,127,4094,4092,2016],[0.38,127,127,127,127,127,127,127,127,127,127,127,126,254,4094,4088,3968]],"K":[[0.83,3855,3870,3870,3900,3964,4080,4080,4080,4080,4088,3964,3900,3900,3870,3870,3855],[0.96,3614,3644,3644,3704,3824,4064,4032,4032,4032,4064,3824,3824,3704,3644,3614,3599]],"L":[[0.67,3840,3840,3840,3840,3840,3840,3840,3840,3840,3840,3840,3840,3840,4095,4095,4095],[0.72,3968,3968,3968,3968,3968,3968,3968,3968,3968,3968,3968,3968,3968,4095,4095,4095]],"M":[[1.12,3855,3855,3855,3855,3855,3487,3487,3487,3487,3575,3319,3319,3319,3319,3319,3319],[1.12,3599,3855,3855,3999,3999,3999,4095,4095,3831,3831,3815,3687,3687,3591,3591,3591]],"N":[[0.96,3847,3975,3975,4039,4039,4071,3815,3815,3831,3703,3703,3647,3647,3647,3615,3615],[0.88,3847,3975,3975,3975,4039,4071,3815,3815,3703,3703,3647,3647,3615,3615,3599,3599]],"O":[[0.96,240,1020,2046,1950,1806,3855,3855,3855,3855,3855,3855,1806,2046,2046,1020,240],[1.0,240,1020,2046,3998,3855,3591,3591,3591,3591,3591,3591,3855,3998,2046,1020,240]],"P":[[0.71,4080,4094,4094,3903,3871,3871,3871,4094,4094,4092,4080,3840,3840,3840,3840,3840],[0.8,4088,4094,4094,3871,3855,3855,3871,4095,4094,4092,3840,3840,3840,3840,3840,3840]],"Q":[[0.83,240,2044,2044,3870,3598,3598,3598,3598,3598,3870,2044,2044,1016,60,30,31],[0.83,240,1020,2046,3855,3591,3591,3591,3591,3591,3855,3998,2046,504,28,28,14]],"R":[[0.83,4064,4092,4092,3900,3868,3868,3900,4092,4088,4080,3960,3964,3900,3870,3870,3855],[0.88,4080,4092,4092,3868,3868,3868,4092,4088,4088,4088,3868,3868,3870,3854,3854,3855]],"S":[[0.71,252,2047,2047,1998,1920,1984,2032,2046,510,63,31,2063,3871,4094,4094,1008],[0.8,248,2046,2046,1934,3840,1792,2032,2044,254,63,15,15,1823,2046,2046,496]],"T":[[0.75,4095,4095,4095,248,240,240,240,240,240,240,240,240,240,240,240,240],[0.92,4095,4095,4095,240,240,240,240,240,240,240,240,240,240,240,240,240]],"U":[[0.88,3847,3847,3847,3847,3847,3847,3847,3847,3847,3847,1799,1935,2047,2046,1020,248],[0.84,3847,3847,3847,3847,3847,3847,3847,3847,3847,3847,3847,3847,1951,2046,1022,248]],"V":[[0.96,3855,1807,1806,1934,1950,926,924,924,988,508,504,504,504,248,240,240],[1.04,3591,3591,3855,1806,1806,1934,924,924,924,988,504,504,504,240,240,240]],"W":[[1.42,3171,3171,3171,3302,3302,1782,1782,1782,1782,1726,1726,1948,1948,924,924,924],[1.4,3171,3171,3187,3315,1779,1782,1750,1686,1686,1686,1694,1950,926,924,908,780]],"X":[[1.0,3855,1822,1950,956,1020,504,504,240,240,504,504,1020,956,1950,1822,3855],[0.96,3599,1806,1822,924,1016,504,496,240,496,496,1016,952,1948,1822,3854,3591]],"Y":[[0.92,3855,1806,1934,926,924,508,504,504,248,240,240,240,240,240,240,240],[1.0,3591,3854,1806,1948,956,1016,504,496,240,240,240,240,240,240,240,240]],"Z":[[0.79,4095,4095,4095,62,62,120,120,240,496,480,960,1984,1984,4095,4095,4095],[0.84,4095,4095,4095,30,60,60,120,240,480,480,960,960,1920,4095,4095,4095]],"0":[[0.75,240,1020,2046,1950,1950,3998,3999,3999,3999,3999,3999,1950,1950,2046,1020,240],[0.8,240,1020,2046,1806,3854,3855,3855,3855,3855,3855,3855,3854,1822,2046,1020,240]],"1":[[0.58,63,255,511,2047,4095,1983,831,63,63,63,63,63,63,63,63,63],[0.68,1008,4080,4080,3312,240,240,240,240,240,240,240,240,240,4095,4095,4095]],"2":[[0.75,496,2046,4094,2046,1822,30,30,126,124,504,496,2016,1984,4095,4095,4095],[0.72,1008,4094,4094,2078,31,30,30,62,120,248,480,2016,3968,4095,4095,4095]],"3":[[0.71,504,4094,2046,1855,543,62,510,504,510,63,31,31,3647,4094,4094,1008],[0.76,2032,2046,2046,30,14,14,62,508,508,510,15,15,2063,4094,4094,1008]],"4":[[0.75,62,126,126,254,510,510,1022,1982,1982,3902,4095,4095,4095,62,62,62],[0.8,124,124,252,252,412,924,796,1820,1564,3612,4095,4095,4095,28,28,28]],"5":[[0.67,2046,2046,2046,3968,3840,4088,4092,4094,4095,31,31,31,3135,4094,4092,2032],[0.72,2046,2046,2046,1792,1792,2032,2046,2046,31,31,15,15,2079,4094,4094,2032]],"6":[[0.75,62,510,1022,2016,1920,1976,1918,4094,4094,3999,3999,1951,1950,2046,1022,248],[0.8,126,1022,1022,1920,1792,1912,4094,4094,3982,3855,3855,1807,1934,1022,1020,240]],"7":[[0.75,4095,4095,4095,30,30,62,60,124,120,120,248,496,496,480,480,960],[0.76,4095,4095,4095,14,30,30,60,56,120,120,240,240,240,480,448,960]],"8":[[0.75,504,2046,2046,1950,1950,2046,2046,504,1020,2046,3998,3855,3999,2046,2046,504],[0.8,240,2046,2046,1806,1806,1806,2044,1016,2046,1950,3854,3855,3854,2046,2046,496]],"9":[[0.75,496,2044,2046,3998,3998,3871,3871,4095,2047,2031,478,30,126,2044,2040,2016],[0.76,240,2044,2046,3854,3855,3855,3855,3855,2047,2047,495,15,14,2044,2040,2016]]}
function nameGlyph(run){
 const scores=Object.entries(nameShapes).map(([letter,samples])=>{
 const cost=Math.min(...samples.map(([ratio,...pattern])=>{
 let diff=0
 for(let j=0;j<16;j++){
 let bits=pattern[j]^run.shape[j]
 while(bits){bits&=bits-1;diff++}
 }
 return diff+Math.abs(run.w/run.h-ratio)*38
 }))
 return {letter,cost}
 }).sort((a,b)=>a.cost-b.cost)
 return scores[0]
}
function playerName(pixels){
 // Isolate brown type, excluding badge colors and the pencil at the right.
 const ink=new Uint8Array(944*680).fill(255)
 for(let y=634;y<678;y++)for(let x=350;x<799;x++){
 const i=y*944+x,j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2]
 if(r>g+10&&r-g<80&&b<g-5)ink[i]=g
 }
 let best='',score=Infinity
 for(const threshold of [115,122,138,151]){
 const runs=digitRuns(ink,350,634,799,678,threshold).filter(v=>v.h>=12)
 let name='',end=0,cost=0
 for(const run of runs){
 if(!end&&run.x>406||end&&run.x-end>26)break
 if(run.w>run.h*1.6){cost=Infinity;break}
 const match=nameGlyph(run)
 if(match.cost>60){cost=Infinity;break}
 if(end&&run.x-end>9)name+=' '
 name+=match.letter
 cost+=match.cost
 end=run.x+run.w
 }
 const quality=cost/name.length+Math.abs(threshold-122)*.18
 if(name&&quality<score){score=quality;best=name}
 }
 return score<43?best:''
}
