// Start the shared faces before measuring the header, including on file previews.
document.fonts.load('600 16px Public')
document.fonts.load('italic 600 24px "Cormorant Garamond"')
if(/\/meal-prep\/(index\.html)?$/.test(location.pathname))document.fonts.load('600 24px "Cormorant Garamond"')
if(/\/(contact|morning-read|meal-prep)\/(index\.html)?$/.test(location.pathname))document.fonts.load('400 40px "Great Vibes"')

document.addEventListener('DOMContentLoaded', initializeSite, {once:true})
function initializeSite(){
// Standard web navigation uses directory URLs. Local files need the filename.
const localFile = location.protocol === 'file:'
if (!localFile) {
 for (const link of document.links) {
  if (link.origin === location.origin && link.pathname.endsWith('/index.html')) {
   link.pathname = link.pathname.slice(0, -'index.html'.length)
  }
 }
}
const nav=document.querySelector('.mast nav'), toggle=document.querySelector('.toggle')
const mobile=matchMedia('(max-width:850px)')
function expand(b,show){b.setAttribute('aria-expanded',show)}
function closeMenus(){
 for(const item of nav.children){
  item.classList.remove('open')
  if(item.hasAttribute('data-dropdown'))expand(item.firstElementChild,false)
  item.querySelector('.chosen')?.classList.remove('chosen')
 }
}
function reset(){closeMenus();nav.classList.remove('visible');expand(toggle,false)}
toggle.setAttribute('aria-controls','primary-nav')
nav.id='primary-nav'
toggle.onclick=()=>{closeMenus();expand(toggle,nav.classList.toggle('visible'))}
for(const item of nav.children){
 const title=item.firstElementChild,drop=item.querySelector('.drop')
 function open(){
  closeMenus()
  if(drop){item.classList.add('open');expand(title,true)}
 }
 item.onpointerenter=e=>{if(!mobile.matches&&e.pointerType==='mouse')open()}
 title.onfocus=()=>{if(!mobile.matches&&title.matches(':focus-visible'))open()}
 if(!drop)continue
 expand(title,false)
 let touch=false
 title.onpointerdown=e=>{touch=e.pointerType==='touch'}
 title.onclick=e=>{
  if(mobile.matches||touch){
   e.preventDefault()
   if(item.classList.contains('open'))closeMenus()
   else open()
  }
 }
 title.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key===' '){e.preventDefault();open();drop.firstElementChild.focus()}
 }
 for(const link of drop.children){
  function choose(){
   drop.querySelector('.chosen')?.classList.remove('chosen')
   link.classList.add('chosen')
   if(mobile.matches)return
   const center=link.getBoundingClientRect().left+link.offsetWidth/2
   const available=innerHeight-drop.getBoundingClientRect().bottom-28
   const width=Math.min(560,innerWidth*.315,Math.max(0,available)*4/3)
   const anchor=Math.max(width/2+10,Math.min(document.documentElement.clientWidth-width/2-10,center))
   link.style.setProperty('--photo',width+'px')
   link.style.setProperty('--shift',anchor-center+'px')
  }
  link.onpointerenter=e=>{if(e.pointerType==='mouse'&&!mobile.matches)choose()}
  link.onpointerleave=()=>link.classList.remove('chosen')
  link.onfocus=()=>{if(link.matches(":focus-visible"))choose()}
  link.onblur=()=>link.classList.remove('chosen')
 }
}
document.querySelector('header').onpointerleave=e=>{if(e.pointerType==='mouse'&&!mobile.matches)closeMenus()}
for(const evt of ['pointerdown','focusin'])document.addEventListener(evt,e=>{if(!e.target.closest('.mast'))reset()})
document.onkeydown=e=>{if(e.key==='Escape'){const active=nav.querySelector('.open>a');if(active){active.focus();closeMenus()}else if(mobile.matches){reset();toggle.focus()}}}
mobile.onchange=reset
const masthead=document.querySelector('header')
function fitHero(){document.documentElement.style.setProperty('--header-height',Math.ceil(masthead.getBoundingClientRect().height)+'px')}
fitHero()
new ResizeObserver(fitHero).observe(masthead)
addEventListener('resize',()=>{if(!mobile.matches)closeMenus()})

const video=document.querySelector('video')
if(video){
 const b=document.querySelector('.hero-motion')
 const phoneSource=video.querySelector('source[media]')
 const phone=phoneSource && matchMedia(phoneSource.media)
 if(phone){
  const stripPoster=video.poster
  function updatePoster(){
   video.poster=phone.matches?new URL('hero-mobile-first.webp',stripPoster).href:stripPoster
  }
  updatePoster()
  phone.addEventListener('change',()=>{
   if(!video.isConnected)return
   const paused=video.paused
   updatePoster()
   video.load()
   if(paused)video.pause()
   else video.play().catch(()=>{})
  })
 }
 b.hidden=false
 function sync(){b.textContent=video.paused?'Play homepage video':'Pause homepage video'}
 // Some embedded browsers cannot decode MP4 even when they report support.
 function useImageLoop(){
  if(!video.isConnected)return
  const image=new Image()
  image.alt=video.getAttribute('aria-label')
  let playing=false
  function animate(on){
   playing=on
   const file=phone?.matches
    ?(on?'hero-mobile-loop.webp':'hero-mobile-first.webp')
    :(on?'hero-loop.webp':'hero-first-frame.png')
   image.src=new URL(file,video.poster).href
   b.textContent=on?'Stop homepage animation':'Play homepage animation'
  }
  image.onerror=()=>{image.onerror=null;image.src=video.poster;b.hidden=true}
  b.onclick=()=>animate(!playing)
  phone?.addEventListener('change',()=>animate(playing))
  animate(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  video.replaceWith(image)
 }
 video.addEventListener('error',useImageLoop,{once:true})
 video.querySelector('source:last-child')?.addEventListener('error',useImageLoop,{once:true})
 video.onplay=video.onpause=sync
 b.onclick=()=>video.paused?video.play():video.pause()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){video.autoplay=false;video.pause()}
 sync()
 if(video.error||video.networkState===HTMLMediaElement.NETWORK_NO_SOURCE)useImageLoop()
}


const journal=document.querySelector('.journal')
if(journal){
 const list=[...journal.children],pager=document.querySelector('.pager')
 const small=matchMedia('(max-width:680px)')
 function render(move=false){
  const per=small.matches?4:6,pages=Math.ceil(list.length/per)
  const requested=Number(new URL(location.href).searchParams.get('page'))
  const page=Number.isInteger(requested)&&requested>0?Math.min(requested,pages):1
  list.forEach((a,i)=>a.hidden=Math.floor(i/per)!==page-1)
  pager.replaceChildren()
  if(pages>1){
   function link(n,label){
    const a=document.createElement('a')
    a.textContent=label
    const target=new URL(location.href)
    target.hash=''
    if(n===1)target.searchParams.delete('page')
    else target.searchParams.set('page',n)
    a.href=target.href
    if(n===page)a.setAttribute('aria-current','page')
    a.onclick=event=>{
     if(localFile||event.ctrlKey||event.metaKey||event.shiftKey)return
     event.preventDefault()
     history.pushState(null,'',a.href)
     render(true)
    }
    pager.append(a)
   }
   if(page>1)link(page-1,'Previous')
   for(let i=1;i<=pages;i++)link(i,i)
   if(page<pages)link(page+1,'Next')
  }
  if(move){journal.querySelector('a:not([hidden])').focus({preventScroll:true});journal.scrollIntoView()}
 }
 small.onchange=()=>render()
 addEventListener('popstate',()=>render())
 render()
}



const dialog=document.querySelector('dialog')
if(dialog){
 dialog.querySelector('button').onclick=()=>dialog.close()
 for(const button of document.querySelectorAll('[data-method]')){
  button.onclick=()=>{
   dialog.querySelector('h2').textContent=button.textContent
   for(const link of dialog.querySelectorAll('a'))link.search='?method='+button.dataset.method
   dialog.showModal()
  }
 }
}
const checkout=document.querySelector('.checkout')
if(checkout){
 const select=checkout.querySelector('select')
 const {cost,due,fee}=checkout.dataset
 const dollars=cents=>(cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
 function calculate(){
  const extra=select.value==='delivery'?Number(fee):0
  checkout.querySelector('.method').textContent=extra?'Delivery':'Pickup'
  checkout.querySelector('.charge').textContent=extra?dollars(extra):'Free'
  checkout.querySelector('.total').textContent=dollars(Number(cost)+extra)
  checkout.querySelector('.due').textContent=dollars(Number(due)+extra)
 }
 if(new URLSearchParams(location.search).get('method')==='delivery')select.value='delivery'
 select.onchange=calculate
 calculate()
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
for(const rail of document.querySelectorAll('.rail')){
 function move(direction){
  const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft
  const max=rail.scrollWidth-rail.clientWidth
  const left=direction>0&&rail.scrollLeft>=max-2?0:direction<0&&rail.scrollLeft<2?max:rail.scrollLeft+direction*step
  rail.scrollTo({left,behavior:motion.matches?'instant':'smooth'})
 }
 rail.previousElementSibling.onclick=()=>move(-1)
 rail.nextElementSibling.onclick=()=>move(1)
}
const spin=document.querySelector('.spin')
if(spin){
 const wheel=document.querySelector('.wheel')
 function pause(stopped){
  wheel.classList.toggle('paused',stopped)
  spin.textContent=stopped?'Start rotation':'Pause rotation'
 }
 pause(motion.matches)
 motion.onchange=()=>pause(motion.matches)
 spin.onclick=()=>pause(!wheel.classList.contains('paused'))
}


const providers=document.querySelector('#providers')
const address='mealprep@duckensfv.com'
const webmail={
 'Google Gmail':'https://mail.google.com/mail/?view=cm&fs=1&to=',
 'Microsoft 365':'https://outlook.office.com/mail/deeplink/compose?to=',
 'Outlook':'https://outlook.live.com/mail/0/deeplink/compose?to=',
 'Yahoo Mail':'https://compose.mail.yahoo.com/?to=',
 'AOL Mail':'https://mail.aol.com/webmail-std/en-us/suite?app=mail&act=compose&to='
}
for(const [name,url] of Object.entries(webmail)){
 const link=document.createElement('a')
 link.textContent=name
 link.href=url+encodeURIComponent(address)
 link.target='_blank'
 link.rel='noopener noreferrer'
 providers.append(link)
}
const copy=document.createElement('button')
copy.textContent='Copy Email Address'
providers.append(copy)
copy.onclick=async()=>{
 try{
  await navigator.clipboard.writeText(address)
  copy.textContent='Copied!'
 }catch{
  const input=document.createElement('input')
  input.readOnly=true
  input.value=address
  providers.append(input)
  input.select()
  if(document.execCommand('copy')){copy.textContent='Copied!';input.remove()}
 }
}
let sender
function closeMail(){
 if(sender)expand(sender,false)
 providers.hidden=true
 sender=null
}
providers.removeAttribute('popover')
closeMail()
for(const button of document.querySelectorAll('.mail')){
 button.onclick=()=>{
  const wasOpen=sender===button
  closeMail()
  if(wasOpen)return
  sender=button
  copy.textContent='Copy Email Address'
  providers.querySelector('input')?.remove()
  button.after(providers)
  providers.hidden=false
  expand(button,true)
  providers.firstChild.focus({preventScroll:true})
  providers.scrollIntoView({block:'nearest'})
 }
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&sender){sender.focus();closeMail()}
})
for(const evt of ['pointerdown','focusin'])document.addEventListener(evt,event=>{
 if(!event.target.closest('.mail,#providers'))closeMail()
})
nav.addEventListener('pointerenter',closeMail)
const choices=document.querySelector('.choices')
if(choices){
 const panels=choices.parentElement.nextElementSibling
 const buttons=[...choices.querySelectorAll('button')]
 function show(active){
  for(const button of buttons){
   const selected=button===active
   button.setAttribute('aria-expanded',selected)
   document.getElementById(button.getAttribute('aria-controls')).hidden=!selected
  }
 }
 function layout(){
  show(null)
  for(const button of buttons){
   button.removeAttribute('aria-pressed')
   const panel=document.getElementById(button.getAttribute('aria-controls'))
   if(mobile.matches)button.after(panel)
   else panels.append(panel)
  }
 }
 layout()
 mobile.addEventListener('change',layout)
 for(const button of buttons){
  const panel=document.getElementById(button.getAttribute('aria-controls'))
  button.onpointerenter=e=>{if(!mobile.matches&&e.pointerType==='mouse')show(button)}
  button.onfocus=()=>{if(!mobile.matches&&button.matches(':focus-visible'))show(button)}
  let pointer
  button.onpointerdown=e=>pointer=e.pointerType
  button.onclick=e=>{
   if(mobile.matches){
    const opening=panel.hidden
    show(opening?button:null)
    if(opening && (button.getBoundingClientRect().top<0||panel.getBoundingClientRect().bottom>innerHeight))
     button.scrollIntoView({block:'start'})
   }else{
    show(button)
    if(!e.detail||pointer==='mouse')panel.querySelector('a').click()
   }
  }
 }
}
for(const form of document.querySelectorAll('.ducken-form')){
 const submit=form.querySelector('[type=submit]')
 const status=form.querySelector('[role=status]')
 const inputs=[...form.querySelectorAll('input,textarea')]
 const {portalId,formId}=form.dataset
 submit.disabled=false
 form.oninput=e=>{
  e.target.removeAttribute('aria-invalid')
  if(!submit.disabled)status.textContent=''
 }
 form.onsubmit=async event=>{
  event.preventDefault()
  if(submit.disabled)return
  const invalid=inputs.filter(input=>{
   const bad=!input.value.trim()||!input.validity.valid||
    (input.type==='tel'&&!/^[+() .\d-]+$/.test(input.value))||
    (input.type==='tel'&&input.value.replace(/\D/g,'').length<7)
   if(bad)input.setAttribute('aria-invalid','true')
   else input.removeAttribute('aria-invalid')
   return bad
  })
  if(invalid.length){
   const first=invalid[0]
   status.textContent=first.type==='checkbox'?'Please confirm your newsletter consent.':'Please enter a valid '+first.labels[0].textContent.replace('*','').trim().toLowerCase()+'.'
   first.focus()
   return
  }
  const fields=inputs.map(({name,value})=>({objectTypeId:'0-1',name,value:value.trim()}))
  const context={pageUri:document.querySelector('link[rel=canonical]').href,pageName:document.title}
  submit.disabled=true
  status.textContent='Sending…'
  try{
   const response=await fetch('https://api.hsforms.com/submissions/v3/integration/submit/'+portalId+'/'+formId,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields,context}),
    redirect:'error',signal:AbortSignal.timeout(20000)
   })
   if(!response.ok)throw Error()
   await response.json()
   form.reset()
   status.textContent=form.querySelector('[type=checkbox]')?'Thank you for signing up for Morning Read.':'Thank you. We received your message.'
  }catch{
   status.textContent='We couldn’t confirm your submission. Please try again or call (747) 226-5218.'
  }finally{submit.disabled=false}
 }
}


}
