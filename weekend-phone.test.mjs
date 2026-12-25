// Scripted touch replay against the production bundle on disk. No server,
// test state injection or player storage needed. FLAT=1 tests CPU fallback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {weekendKey,keyRing,readKeys,covered,readWeekend,newWeekend,request,outcome} from './weekend.js'

const {BUILD='dist',FLAT,RUN='one',SMALL}=process.env
const dir='scratch/v58/phone-'+RUN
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
const read=async()=>readWeekend(await save(weekendKey))||newWeekend()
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
 assert.equal(new URL(p.url()).hash,'#open-cellar')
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
 await p.locator('[data-road="weekend"]').tap()
 await tick(200)
 await ready()
 await shot('01-welcome','welcome',true)
 await tap('seek')
 await shot('02-chalk','find',true)
 await aim(.32,0)
 await shot('03-wrong','find',true)
 assert.equal((await read()).miss,1)
 await aim(-.32,0)
 await settle()
 await shot('04-match','tap',true)
 const knob=async()=>{
   const r=await button('flow').boundingBox()
   return [r.x+r.width/2,r.y+r.height/2]
 }
 await touch('Start',...await knob())
 await tick(450)
 await touch('Cancel')
 await settle()
 assert.equal((await read()).level,0)
 await touch('Start',...await knob())
 await tick(2510)
 await touch('End');await settle()
 assert((await read()).level>71)
 await shot('05-extra','tap')
 await touch('Start',...await knob())
 await tick(2000)
 await touch('End')
 await tick(160)
 assert.equal((await read()).adjusted,true)
 await shot('05-short','tap')
 await button('flow').tap()
 await tick(620)
 await shot('06-flow','tap')
 await tick(620)
 await button('flow').tap()
 await settle()
 await shot('07-sample','carry',true)
 assert.equal((await read()).draws[0].clean,false)
 await tap('goBar')
 await shot('08-tray','carry',true)
 await tap('serve')
 await shot('09-three','plan',true)
 await tap('share')
 await shot('10-new','find',true)
 await tap('a byHand')
 await shot('11-steady','tap',true)
 await tap('measure goBar serve')
 await shot('12-blend','blend',true)
 await tap('addYoung addYoung addYoung')
 await shot('13-plain','blend',true)
 await tap('finish')
 await shot('14-wrong','result',true)
 assert.equal(outcome(await read()).win,false)
 await tap('retry addGift addYoung addYoung finish')
 await shot('15-repeat','result',true)
 assert.equal(outcome(await read()).win,true)
 assert.equal(outcome(await read()).perfect,false)
 await tap('redo save a')
 const target=request(await read())
 await touch('Start',...await knob())
 await tick(target.goal*32)
 await touch('End');await settle()
 await shot('16-hit','carry')
 await reload()
 await shot('17-return','carry')
 await tap('goBar serve addGift addYoung undo addYoung addYoung finish')
 await shot('18-cafe','result',true)
 assert(outcome(await read()).perfect)
 await tap('giveKey')
 await shot('18-key','result',true)
 const key=readKeys(await save(keyRing))
 assert(key.pending)
 const time=await p.evaluate(()=>Date.now())
 await tick(key.due-time-1)
 assert.equal(await button('visitJo').count(),0)
 await tick(2)
 await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 assert.equal(await button('visitJo').count(),1)
 await tap('again seek')
 await shot('19-second','find',true)
 // Start/end with the same ray, hitting the 3D wood and then valve.
 await tap('a')
 await aim(0,0);await tick(1600);await aim(0,0);await settle()
 await shot('20-cask','carry')
 const left=await save(weekendKey)
 await tick(86400000*13)
 await reload()
 await tap('visitJo')
 await shot('20-jo','jo',true)
 await tap('backToShift')
 assert.equal(await save(weekendKey),left)
 await tap('visitJo')
 const test=covered(key)
 await tap('note'+(1-test.target))
 await shot('20-reminder','jo',true)
 assert(readKeys(await save(keyRing)).miss)
 await aim(test.target?.32:-.32,0)
 await settle()
 assert.equal(readKeys(await save(keyRing)).pending,false)
 await shot('20-learned','jo',true)
 await tap('backToShift')
 assert.equal(await save(weekendKey),left)
 await tap('goBar serve save')
 if(process.env.WALK){
   await walk(7);await turn(-Math.PI/2)
   await shot('21-door','find')
   await walk(29)
   assert.equal(await d.getAttribute('data-inside'),'taproom')
   await shot('22-pub','find')
   await turn(Math.PI)
   await walk(30)
   await shot('23-back','find')
   assert.equal(await d.getAttribute('data-inside'),'true')
 }
 await tap('toTable')
 assert.equal(new URL(p.url()).hash,'#supper-table')
 await tap('toWeekend')
 await shot('24-resume','find',true)
 assert.equal((await read()).round,1)
 const q=request(await read())
 await tap((q.target?'b':'a')+' byHand measure goBar serve')
 await shot('25-borrow','blend',true)
 await tap('trade addGift addGift addYoung finish')
 assert(outcome(await read()).perfect)
 await shot('26-two','result',true)
 await reload()
 assert.equal((await read()).lights,3)
 assert.deepEqual(errors,[])
 assert.equal(issues,0)
 console.log('PASS',FLAT?'fallback':'WebGL','casks, touch, carry, seasons, gift, recovery, reload and same canvas.')
}catch(e){
 console.log((await d.innerText().catch(()=>'')),errors)
 throw e
}finally{await browser.close()}
