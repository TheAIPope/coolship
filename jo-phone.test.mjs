// Scripted touch replay against the production bundle on disk. No server,
// test state injection or player storage needed. FLAT=1 tests CPU fallback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {joKey,letterKey,readJo,readOrder,newJo,brief,trial,tally,spring} from "./jo.js"

const {BUILD='dist',FLAT,RUN='one',SMALL}=process.env
const dir='scratch/v59/phone-'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu-compositing',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'America/New_York'})
p.setDefaultTimeout(22000)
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
const read=async()=>readJo(await save(joKey))||newJo()
async function shot(name,mode,rotate=false){
 await d.waitFor()
 const snapshot=async label=>{
   await tick(200)
   for(let j=0;j<10&&await d.locator('button:active').count();j++)await new Promise(r=>setTimeout(r,35))
   const problems=await d.evaluate(el=>{
     const issues=[]
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)issues.push('dialog '+el.scrollHeight+'/'+el.clientHeight)
     for(const b of el.querySelectorAll('button:not(:disabled)')){
       if(b.scrollHeight>b.clientHeight+2||b.scrollWidth>b.clientWidth+2)issues.push(b.dataset.frost+' clipped')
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
 assert.equal(new URL(p.url()).hash,'#jos-winter')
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
   await button(id).tap({timeout:5000});await settle()
 }
}
async function ready(){
 await canvas.waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await settle()
 assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
 same=await canvas.elementHandle()
}
let issues=0
const cdp=await p.context().newCDPSession(p)
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y}]})
const pad=d.locator('.fr-pad')
const steps=async n=>{for(let i=0;i<n;i++)await tick(65)}
async function turn(radians){
  const r=await canvas.boundingBox(),dx=Math.max(r.width,r.height)*radians/2.71
  const n=Math.ceil(Math.abs(dx)/(r.width*.68))
  for(let i=0;i<n;i++){
    const x=r.x+r.width/2-dx/(2*n),y=r.y+r.height/2
    await touch('Start',x,y)
    await touch('Move',x+dx/n,y)
    await tick(80)
    await touch('End');await tick(80)
  }
}
async function startWalk(side=0,fore=1){
  const r=await pad.boundingBox()
  await touch('Start',r.x+r.width/2+26*side,r.y+r.height/2-26*fore)
}
async function walk(n,side=0,fore=1){
  await startWalk(side,fore);await steps(n)
  await touch('End');await tick(80)
}
// Aiming at props from a known position. Scale to the same field of view
// as the player, without reaching into the scene or dispatching game calls.
async function aim(side=0,up=0){
  const r=await canvas.boundingBox(),f=Math.min(r.width/1.36,r.height/.91)
  await p.touchscreen.tap(r.x+r.width/2+f*side,r.y+r.height/2-f*up)
  await tick(80)
}
async function reload(){
 const old=await p.evaluate(()=>({...localStorage}))
 await p.reload({waitUntil:'domcontentloaded'})
 await ready()
 assert.deepEqual(await p.evaluate(()=>({...localStorage})),old)
}
try{
 const now=Date.parse('2027-03-13T18:20:00-05:00')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
 await p.goto(base+'#games',{waitUntil:'domcontentloaded'})
 await p.locator('[data-road="jo"]').tap()
 await tick(200);await ready()
 await shot('01-keys','keys',true)
 await tap('take')
 await shot('02-cellar','find',true)
 await aim(.32)
 await settle()
 assert.equal((await read()).wrong,true)
 await aim(-.32)
 await settle()
 await shot('03-sample','sample',true)
 await tap('bench')
 await shot('04-bench','blend',true)
 await aim(.45,-.01);await tick(200)
 assert.equal((await read()).amount,1)
 await aim(-.45,-.01);await tick(300)
 assert.equal((await read()).amount,0)
 await aim(0,-.15);await settle()
 assert.equal((await read()).tasted,true)
 await tap('swap')
 await shot('05-jules','blend',true)
 const slider=async (n,cancel=false)=>{
   const el=d.locator('#jo-ratio')
   const old=await el.inputValue(),r=await el.boundingBox(),x=i=>r.x+17+i/10*(r.width-34),y=r.y+r.height/2
   await touch('Start',x(+old),y)
   await touch('Move',x((+old+n)/2),y);await tick(100)
   await touch('Move',x(n),y);await tick(160)
   await touch(cancel?'Cancel':'End');await settle()
   const mode=await d.getAttribute('data-mode')
   assert.equal(+await el.inputValue(),mode==='dawn'?(await letter()).amount:(await read()).amount)
   if(!cancel)assert.equal(+await el.inputValue(),n)
 }
 await slider(9,true)
 await slider(2)
 await tap('taste')
 await shot('06-close','blend',true)
 await tap('swap send')
 await shot('07-refill','refill',true)
 await tap('rewind plus taste')
 await reload()
 await shot('08-exact','blend')
 await tap('send trade a bench nell')
 await slider(4)
 await tap('taste send rack a bench')
 await slider(5)
 await tap('taste')
 await shot('09-short','blend',true)
 assert(trial(await read()).canShort)
 await tap('short')
 await shot('10-finish','end',true)
 await reload()
 await tap('rewind minus taste send')
 await shot('11-keys','end',true)
 assert(tally(await read()).perfect)
 await tap('keep')
 const letter=async()=>readOrder(await save(letterKey))
 const k=await letter()
 assert.equal(new Date(k.due).toISOString(),'2027-03-14T09:00:00.000Z')
 await tap('again take a bench nell plus')
 const parked=await save(joKey)
 await tap('backWeekend takeShift')
 await reload()
 assert.equal(await save(joKey),parked)
 const nowMs=()=>p.evaluate(()=>Date.now())
 await tick(k.due-await nowMs()-1)
 assert.equal(await button('spring').count(),0)
 await tick(1)
 await p.evaluate(()=>window.dispatchEvent(new Event("pageshow")))
 assert.equal(await button('spring').count(),1)
 await tick(13*86400000)
 await reload()
 await shot('12-return','blend',true)
 await tap('spring taste')
 await shot('13-guest','dawn',true)
 await tap('closeLetter')
 assert.equal(await save(joKey),parked)
 await tap('spring')
 await slider(spring(k).aim)
 await tap('taste')
 await reload()
 await tap('spring send')
 await shot('14-agreed','dawn',true)
 assert.equal((await letter()).won,true)
 await tap('closeLetter')
 assert.equal(await save(joKey),parked)
 for(let i=0;i<3;i++){
   if(i)await tap('a bench')
   const r=brief(await read())
   await tap(r.lean?'nell':'reserve')
   await slider(r.ideal[r.lean])
   await tap('taste send')
   if(i!==2)await tap(r.lean?'trade':'rack')
 }
 await tap('keep again')
 assert.equal((await read()).bonus,k.game.side)
 assert.equal((await read()).stock[k.game.side],6)
 await shot('15-bonus','keys',true)
 assert.equal(issues,0)
 assert.deepEqual(errors,[])
 console.log('Jo complete',RUN)
}finally{console.log('Errors',errors,'Layout',issues);await browser.close()}
