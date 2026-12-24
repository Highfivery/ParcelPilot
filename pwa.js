// Loaded after app.js. Installation is optional and never changes a player record.
const parcelInstall=(()=>{
 let pending,installed=false
 const standalone=()=>installed||navigator.standalone||matchMedia('(display-mode: standalone)').matches
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  pending=event
 })
 window.addEventListener('appinstalled',()=>{
  installed=true
  pending=null
  document.querySelector('[data-act="installApp"]')?.remove()
 })

 const dev=document.getElementById('dev-reload')
 if(!dev&&'serviceWorker' in navigator){
  const workers=navigator.serviceWorker
  let previous=workers.controller
  workers.addEventListener('controllerchange',()=>{
   const next=workers.controller
   if(previous&&next&&previous!==next){
    const notice=document.getElementById('updateApp')
    notice.hidden=false
    notice.onclick=()=>{
     if(document.body.classList.contains('saveFailed')){
      notice.textContent='Export unsaved players in Settings before reloading.'
      return
     }
     location.reload()
    }
   }
   previous=next
  })
  workers.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
   let last=Date.now()
   document.addEventListener('visibilitychange',()=>{
    if(document.hidden||Date.now()-last<60000)return
    last=Date.now()
    registration.update().catch(()=>{}) // Offline tabs keep working.
   })
  }).catch(error=>{
   console.warn('ParcelPilot could not enable offline access.',error)
  })
 }

 async function prompt(){
  if(standalone())return
  if(pending){
   const event=pending
   pending=null
   try{
    await event.prompt()
    return
   }catch{} // Fall back to browser instructions if the request expired.
  }
  show('Install ParcelPilot',
   '<p><b>iPhone or iPad</b><br>Open in Safari, tap Share, then Add to Home Screen. Keep Open as Web App on if shown.</p>'+
   '<p><b>Android</b><br>Open the Chrome menu and choose Add to Home screen, then Install.</p>'+
   '<p><b>Desktop</b><br>Use the install icon in Chrome or Edge, or File → Add to Dock in Safari.</p>'+
   '<small>Open the app online once before going offline. Back up your players before switching browsers or devices.</small>')
 }
 function settings(){
  const install=standalone()?'':button('installApp',icon('install')+'Install ParcelPilot','settingsRow')
  const ready=!dev&&navigator.serviceWorker?.controller?.scriptURL===new URL('./sw.js',location.href).href
  return install+(ready?'<small>Available offline</small>':'')
 }
 return {prompt,settings}
})()
