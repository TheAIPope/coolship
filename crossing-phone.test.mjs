// Scripted touch replay against the production bundle on disk. No server,
// test state injection or player storage needed. FLAT=1 tests CPU fallback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {runKey,letterKey,readRun,readLetter,newRun,summary,target,band,lights,suggest} from './crossing.js'

const {BUILD='dist',FLAT,RUN='one',SMALL}=process.env
const dir='scratch/v56/phone-'+RUN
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
const read=async()=>readRun(await save(runKey))||newRun()
async function shot(name,mode,rotate=false){
 await d.waitFor()
 const snapshot=async label=>{
   await tick(200)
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
 assert.equal(new URL(p.url()).hash,'#last-crossing')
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
async function drag(a,b,cancel=false){
 const cdp=await p.context().newCDPSession(p)
 const dots=await Promise.all([a,b].map(async id=>{
   const r=await button(id).boundingBox()
   return {x:r.x+r.width/2,y:r.y+r.height/2}
 }))
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 await send('Start',dots[0]);await send('Move',dots[1]);await tick(140)
 await send(cancel?'Cancel':'End');await cdp.detach();await settle()
}
async function reload(){
 const old=await p.evaluate(()=>({...localStorage}))
 await p.reload({waitUntil:'domcontentloaded'})
 await ready()
 assert.deepEqual(await p.evaluate(()=>({...localStorage})),old)
}
async function roll(){
 for(let k=0;k<3;k++){
  const old=await read(),aim=target(old)
  const pin=p.locator('#frost .q-track span')
  for(let j=0;j<38;j++){
   await tick(97)
   const x=await pin.evaluate(el=>parseFloat(el.style.left))
   if(Math.abs(aim-x)<band(old)-2)break
  }
  await tap('brake')
  assert.equal((await read()).hit[k],true)
 }
}
async function fill(){
 for(let i=0;i<4;i++){
  const g=await read(),move=suggest(g,'case')
  if(!move)break
  const [,item,a,t]=move.split(':')
  await tap('piece-'+item+' hint')
  if(move.startsWith('jo'))await tap('jo')
  else {
    const target=await d.locator('.q-ghost').first().getAttribute('data-frost')
    await tap(target)
  }
 }
}
try{
 const now=Date.parse('2027-01-17T11:00:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
 await p.goto(base+'#last-crossing',{waitUntil:'domcontentloaded'})
 await ready()
 await shot('01-start','pack',true)
 await drag('piece-case','slot0',true)
 assert.equal(await save(runKey),null)
 await drag('piece-case','slot0')
 assert.equal((await read()).placed.case.at,0)
 await shot('02-case','pack',true)
 await tap('sail')
 await shot('03-short','short',true)
 await tap('cancel slot6 hint')
 assert.match(await d.innerText(),/Let Jo carry Anouk’s fruit/)
 await tap('jo')
 await shot('04-jo','pack',true)
 await drag('piece-ale','slot6')
 await tap('piece-basket turn turn')
 await drag('piece-basket','slot4')
 await shot('05-tied','pack',true)
 assert.equal((await read()).placed.basket.at,4)
 await tap('slot4')
 assert.equal((await read()).placed.basket,undefined)
 await tap('hint')
 await shot('06-hint','pack')
 await tap('slot4')
 await reload()
 await tap('sail')
 await shot('07-roll','roll',true)
 await tap('strap steady')
 await shot('08-manual','roll',true)
 await tap('left right steady')
 await roll()
 await shot('09-arrive','arrive',true)
 assert(summary(await read()).clean&&summary(await read()).full)
 await tap('giftCherry')
 const letter=readLetter(await save(letterKey))
 assert.equal(letter.gift,'ale')
 await shot('10-sent','arrive',true)
 await tap('next')
 assert.equal(lights(await read()),1)
 await shot('11-next','pack',true)
 await fill()
 await tap('sail')
 await roll()
 await shot('12-two','arrive')
 await tap('next')
 await reload()
 const memo=await save(runKey)
 await tick(letter.due-await p.evaluate(()=>Date.now())-1)
 assert.equal(await button('letter').count(),0)
 await tick(2);await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 await shot('13-invite','pack',true)
 await tap('letter')
 await shot('14-table','letter',true)
 await tap('takeTrip')
 await shot('15-supper','pack',true)
 await tap('hint')
 const slot=await d.locator('.q-ghost').first().getAttribute('data-frost')
 await tap(slot)
 await tap('letterBack')
 assert.equal(memo,await save(runKey))
 assert(readLetter(await save(letterKey)).trip)
 await tap('toOrchard')
 await button('toQuay').waitFor()
 await tap('toQuay')
 await shot('16-pier','pack')
 assert.equal(memo,await save(runKey))
 if(process.env.ALL){
   for(let seed=2;seed<6;seed++){
     await fill()
     await tap('sail steady')
     for(let i=0;i<3;i++){
       await d.locator('.q-track i').tap()
       await tap('brake')
       assert.equal((await read()).hit[i],true)
     }
     assert.equal(lights(await read()),(1<<(seed+1))-1)
     if(seed<5)await tap('next')
   }
   await reload()
   await shot('17-lit','arrive',true)
   assert.match(await d.innerText(),/Six cafés are lit/)
 }
 assert.deepEqual(errors,[])
 assert.equal(issues,0)
 console.log('PASS newcomer',FLAT?'fallback':'WebGL','swipe and tap, timed cart, multiple ports, reload and 5am')
}catch(e){console.error((await d.innerText({timeout:1000}).catch(()=>'')),errors);throw e}
finally{await browser.close()}
