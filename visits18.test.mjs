// Check real effects of three optional discoveries from seeded positions.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import * as chapter from './promise.js'
import {drawTaste,mixTaste,rememberTaste} from './second-glass.js'
import {sign} from './tribute-rules.js'
import {advance} from './sim.js'
import {visit} from './vintage.js'
const folder='scratch/visits18'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const startURL='https://local.test/'
const key='coolship-last-bottle-1'
const r=chapter.lastBottle(29,0)
r.step='search'
chapter.tasteCask(r,4)
drawTaste(r)
mixTaste(r,3)
rememberTaste(r)
chapter.resolve(r,true)
r.step='recipe'
chapter.choose(r,0)
r.position={room:2,pose:[-1.11,4.36,-.96,-.29]}
const atBlind=()=>{
 const x=structuredClone(r)
 x.step='wind'
 x.caught=true
 chapter.fill(x,true)
 for(const id of ['guess6','year','sip','winter','blind'])assert.ok(visit(x,id))
 return x
}
const atFair=()=>{
 const x=atBlind()
 for(const id of ['glassB','another','year','mix','fair'])assert.ok(visit(x,id))
 x.step='bench'
 x.position={room:3,pose:[-.14,.47,0,-.08]}
 return x
}
const readyFarm=()=>{
 const x=atFair()
 sign(x.s,[1,1,4,5,6],'Old secret',false)
 chapter.finish(x)
 advance(x.s)
 return x.s
}
try{
 const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
 p.setDefaultTimeout(32000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,184))})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,150));console.log(errors.at(-1))}})
 await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.hostname!=='local.test'||!/^[a-zA-Z0-9_.\/-]*$/.test(u.pathname))return r.abort()
   return r.fulfill({path:'dist/'+(u.pathname.slice(1)||'index.html')})
 })
 const shot=async n=>{
  await p.waitForTimeout(320)
  await p.screenshot({path:folder+'/'+n+'.jpg',quality:87})
  console.log(n,(await p.locator('body').innerText()).split('\n').slice(-2).join(' ').slice(0,89))
 }
 const tap=(k,g='story')=>p.locator('[data-'+g+'="'+k+'"]:visible').last().tap()
 const a=k=>tap(k,'a'),night=k=>tap(k,'night')
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const farm=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('coolship-v1')).game)
 try{
 if(!process.env.FARM){
  await p.addInitScript(({r,key})=>{
    if(!localStorage.getItem(key)){
      localStorage.setItem(key,JSON.stringify(r))
      localStorage.setItem('coolship-journey-1',JSON.stringify({screen:'story',hero:0}))
    }
  },{r:process.env.FLIGHT?atBlind():r,key})
  await p.goto(startURL)
  if(!process.env.FLIGHT){
  await p.locator('body[data-room=attic] #scene.ready').waitFor()
  await p.waitForSelector('[data-story=follow].gold')
  await shot('valve')
  if(process.env.DRAG){
    const b=await p.locator('[data-story=follow].gold').boundingBox()
    const cdp=await p.context().newCDPSession(p)
    const x=b.x+b.width/2,y=b.y+b.height/2
    for(const d of [0,15,30,48,69,96,112]){
      await cdp.send('Input.dispatchTouchEvent',{type:d?'touchMove':'touchStart',touchPoints:[{x:x+d,y}]})
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else await tap('follow')
  await night('visit')
  await p.locator('[data-night="tag5"]:visible').waitFor()
  const began=(await read()).night.start
  await shot('tags')
  await night('tag5');await shot('note5')
  await night('fold')
  await night('tag6');await shot('note6')
  assert.equal(await p.locator('.rack-slip p').evaluate(el=>getComputedStyle(el).color),'rgb(57, 38, 19)')
  await night('pin')
  assert.equal((await read()).woodPick,'06')
  await p.reload()
  await p.locator('[data-night="tag5"]:visible').waitFor()
  await night('tag5')
  await night('fold')
  const after=await read()
  assert.equal(after.night.start,began)
  assert.deepEqual(after.scraps,[5,6])
  assert.equal(after.s.barrels[4].history.filter(n=>n.includes('Found on')).length,1)
  await night('skip')
  await tap('step','wind');await tap('step','wind');await tap('open','wind')
  await tap('twins')
  assert.equal((await read()).winterGuess,'06')
  await shot('hunch')
  await tap('year');await tap('sip');await tap('winter')
  await tap('blind')
  }
  await p.locator('.v-flight canvas').first().waitFor()
  assert.equal(await p.locator('.v-flight canvas').count(),2)
  await shot('blind')
  await p.setViewportSize({width:844,height:390})
  await shot('blind-wide')
  await tap('glassB')
  await shot('reveal-wide')
  await p.setViewportSize({width:390,height:844})
  await shot('reveal')
  await tap('another')
  assert.equal((await read()).step,'waitAgain')
  if(process.env.FLIGHT){
   await p.addInitScript(({key,r})=>{
    if(location.hash==='#last-bottle')localStorage.setItem(key,JSON.stringify(r))
   },{key,r:atFair()})
   await p.goto(startURL+'#last-bottle')
   await p.reload()
   const pour=p.locator('.tr-casks button:visible')
   await pour.first().waitFor()
   await shot('early')
   for(const count of [1,1,2,2,2]){
    assert.equal(await pour.count(),count)
    await pour.first().tap()
   }
   assert.equal(await pour.count(),6)
   assert.match(await p.locator('[data-tribute=pour-4]').innerText(),/Pear\s*&\s*hay/i)
   await shot('rack')
   await p.setViewportSize({width:320,height:568})
   await shot('rack-small')
   await p.setViewportSize({width:390,height:844})
  }
  assert.deepEqual(errors,[])
 }
 if(!process.env.TAGS){
  const initial=readyFarm()
  await p.addInitScript(s=>{if(!localStorage.getItem('coolship-v1'))localStorage.setItem('coolship-v1',JSON.stringify({game:s,moving:false}))},initial)
  await p.goto(startURL+'#brewery')
  await p.reload()
  await p.waitForSelector('#scene.ready')
  await p.locator('.cask .fold-letter').waitFor({state:'attached'})
  await shot('fold')
  await p.locator('.cask[data-id="4"]').tap()
  await a('fold')
  await shot('letter')
  await p.locator('[data-a^="fold-taste:"]').first().tap()
  await shot('teach')
  await p.locator('[data-a^="fold-sign:"]').first().tap()
  const s=await farm()
  assert.ok(s.folded)
  assert.equal(s.cash,initial.cash)
  assert.deepEqual(s.barrels.map(b=>b.liters),initial.barrels.map(b=>b.liters))
  await a('close');await p.reload()
  for(let i=0;i<2;i++){
    await a('calendar')
    await a('next')
    await p.waitForSelector('dialog[open]',{state:'hidden'})
  }
  await p.locator('.cask[data-id="4"]').tap()
  await a('fold')
  await shot('reply')
  await a('fold-next')
  await shot('next')
  assert.equal((await farm()).turn,initial.turn+2)
 }
 assert.deepEqual(errors,[])
 console.log('Visits passed')
 }catch(e){await shot('error');throw e}
}finally{await browser.close()}
