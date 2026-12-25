// Scripted touch replay against the production bundle on disk. No server,
// test state injection or player storage needed. FLAT=1 tests CPU fallback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {cherryKey,pairKey,stepCherry,readCherry,readPair,newCall,validTrail,judge,learned} from './cherry-call.js'

const {BUILD='dist',FLAT,RUN='one',SMALL}=process.env
const dir='scratch/v55/phone-'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu-compositing',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'America/New_York'})
p.setDefaultTimeout(75000)
const errors=[],base='https://coolship.test/'
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.protocol==='blob:')return r.continue()
 assert.equal(u.origin+'/',base)
 return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const d=p.locator('#frost[open]'),button=id=>d.locator('[data-frost="'+id+'"]:visible').last(),canvas=d.locator('canvas').first()
const tick=ms=>p.clock.fastForward(ms)
async function settle(){await tick(1250);await tick(2400);await tick(100)}
const view=(width,height)=>p.setViewportSize({width,height})
let same
const save=async key=>await p.evaluate(k=>localStorage.getItem(k),key)
const read=async()=>readCherry(await save(cherryKey))||newCall()
async function shot(name,mode,rotate=false){
 await d.waitFor()
 const snapshot=async label=>{
   await tick(200)
   // Touch release uses the browser's real clock even while the game clock
   // is paused. Measure after the pressed control returns to full size.
   for(let i=0;i<10&&await d.locator('button:active').count();i++)
     await new Promise(resolve=>setTimeout(resolve,35))
   const problems=await d.evaluate(el=>{
     const issues=[]
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)issues.push('dialog '+el.scrollHeight+'/'+el.clientHeight)
     for(const b of el.querySelectorAll('button:not(:disabled)')){
       const {left,right,bottom,top,width,height}=b.getBoundingClientRect()
       if(width&&height&&(left<0||right>innerWidth+1||top<0||bottom>innerHeight+1||height<43.99||width<43.99||
          !b.contains(document.elementFromPoint(left+width*.5,top+height*.5))))issues.push(b.dataset.frost+' '+[left,top,width,height])
     }
     return issues
   })
   await p.screenshot({path:dir+'/'+name+label+'.jpg',quality:86})
   if(problems.length)console.log('LAYOUT',name,label,problems)
   issues+=problems.length
 }
 console.log(name,await d.getAttribute('data-mode'),(await d.innerText()).replaceAll('\n',' ').slice(0,160))
 if(mode)assert.equal(await d.getAttribute('data-mode'),mode)
 assert.equal(new URL(p.url()).hash,'#orchard-call')
 assert(await same.evaluate(el=>el.isConnected))
 await snapshot('')
 if(rotate&&SMALL){
   for(const [w,h] of [[320,568],[844,390],[568,320]]){
     await view(w,h);await settle();await snapshot('-'+w)
   }
   await view(390,844);await settle()
 }
}
async function tap(ids){
 for(const id of ids.split(' ')){
   await button(id).tap();await settle()
 }
}
async function hit(x,y){
 const r=await canvas.boundingBox()
 const f=Math.min(r.width/1.36,r.height/.91)
 await p.touchscreen.tap(r.x+r.width/2+f*x,r.y+r.height/2+f*y)
 await settle()
}
async function ready(){
 await canvas.waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await settle()
 assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
 same=await canvas.elementHandle()
}
let issues=0
function route(g){
 let best=[]
 function grow(a){
   if(a.length>best.length)best=a
   for(let i=0;i<12;i++)if(validTrail(g,a.concat(i)))grow(a.concat(i))
 }
 grow([])
 return best
}
async function swipe(path,cancel=false){
 const cdp=await p.context().newCDPSession(p)
 const dots=await Promise.all(path.map(async i=>{
   const r=await button('fruit'+i).boundingBox()
   return {x:r.x+r.width/2,y:r.y+r.height/2}
 }))
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 await send('Start',dots[0])
 for(const dot of dots.slice(1)){await send('Move',dot);await tick(45)}
 await send(cancel?'Cancel':'End');await cdp.detach();await settle()
}
async function reload(){
 const old=await p.evaluate(()=>({...localStorage}))
 await p.reload({waitUntil:'domcontentloaded'})
 await ready()
 assert.deepEqual(await p.evaluate(()=>({...localStorage})),old)
}
try{
 const now=Date.parse('2027-01-17T11:00:00Z')
 if(process.env.TRACE){
  p.on('console',m=>console.log('PAGE',m.text().slice(0,115)))
  await p.addInitScript(()=>['pointerdown','pointerup','click','pointercancel'].forEach(id=>document.addEventListener(id,e=>console.log(id,e.target?.tagName,e.target?.closest('[data-frost]')?.dataset.frost,e.clientX,e.clientY),true)))
 }
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
 await p.goto(base+'#orchard-call',{waitUntil:'domcontentloaded'})
 await ready()
 await shot('01-start','pick',true)
 await swipe([0,1],true)
 assert.equal(await save(cherryKey),null)
 await swipe([0,2]) // coalesced move across all three
 await shot('02-helper','jo',true)
 await tap('joPick')
 await shot('03-pick','pick',true)
 await tap('fruit4')
 await shot('04-link','pick',true)
 await tap('fruitClear')
 let g=await read()
 while(g.phase==='pick'){
   const path=route(g)
   console.log('try',path)
   if(path.length>1)await swipe(path)
   else await tap('fruit'+path[0]+' pickFruit')
   g=stepCherry(g,path)
   assert.deepEqual(await read(),g)
   if(g.branch===1&&g.cuts===0){await reload();await shot('05-wind','pick',true)}
 }
 await shot('06-basket','basket',true)
 await tap('goCellar')
 await shot('07-casks','draw',true)
 await hit(-.325,.012)
 await hit(.325,.012)
 await shot('08-cover','cover',true)
 await tap('payNell')
 const target=judge(await read()).target
 await tap('ruby ruby ruby ruby ruby ruby')
 await shot('09-hint','mix',true)
 for(let i=0;i<target;i++)await tap('black')
 await shot('10-mix','mix',true)
 await tap('restFruit')
 await shot('11-taste','taste',true)
 await tap('tastePlain tasteCherry')
 await shot('12-sip','taste',true)
 await tap('serveFruit')
 await shot('13-served','result',true)
 assert(judge(await read()).win&&judge(await read()).market)
 await tap('saveAlt')
 await reload()
 const pair=readPair(await save(pairKey))
 assert.equal(pair.change,-1)
 assert.equal(pair.due,Date.parse('2027-01-18T10:00:00Z'))
 await tap('sameTree')
 await tick(pair.due-1-await p.evaluate(()=>Date.now()))
 assert.equal(await button('openCherry').count(),0)
 await tick(1)
 await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 await shot('14-dawn','pick',true)
 await tap('openCherry')
 await shot('15-taste','cherryPair',true)
 await tap('cherryR')
 await shot('16-teach','cherryPair',true)
 await tap('fruitBack')
 await shot('17-branch','pick',true)
 await reload()
 const lesson=learned(readPair(await save(pairKey)))
 assert(lesson)
 await swipe([2,0])
 assert.equal((await read()).lesson,lesson)
 assert.deepEqual(errors,[])
 assert.equal(issues,0)
 console.log('PASS newcomer',FLAT?'fallback':'WebGL','full game, harvest, reload and 5am')
} catch(e){console.error((await d.innerText({timeout:1500}).catch(()=>'')),errors);throw e}
finally{await browser.close()}
