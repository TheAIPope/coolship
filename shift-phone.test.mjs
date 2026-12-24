// Replay the shipped UI by touch. Serves production artifacts from disk,
// including a real reload across versions. Browser fixtures live only in
// fresh Chromium profiles. No requests leave the test browser.
// BUILD=dist LEGACY=scratch/v41/v40 node shift-phone.test.mjs
// Offline, touch-only fallback. Set EXTRA=1 for additional viewports,
// SAFE=1 for simulated iPhone 13 screen edge insets via Chromium CDP.
// PORTABLE=1 serves Coolship.html as an upgrade in the existing origin.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import * as sim from './sim.js'
import * as house from './house.js'
import {passContext,sealPass,activePass} from './pass-legacy.js'
import {practiceKey,newPass,playPass,writePass} from './pass-game.js'
import {promise} from './bequests.js'
import {deliver,order} from './regular.js'
import {book} from './rack-shift.js'
import {play} from './rack-players.mjs'
import {lastBottle} from './promise.js'
import {newRoad,roadKey} from './fair.js'
import {newBar,playBar,writeBar,barKey} from './bar-game.js'
import {doorsKey,readDoors} from './doors.js'
import {quietKey,sunday,visit,keepsake,familyBottle} from './quiet-years.js'
import {runKey,readRun,newRun,playRun,writeRun} from './bottle-run.js'
import {shiftKey,readShift,fromVan,startShift,allowance} from './bottling.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'

const {BUILD='dist',LEGACY,QUICK,RUN='',TRACE,PORTABLE}=process.env
const dir='scratch/v41/phone/flat'+RUN
mkdirSync(dir,{recursive:true})
const site='https://coolship.test/',screen={width:390,height:844}
const sizes=process.env.SAFE?[[844,338],[390,664],[844,390],[390,844]]:process.env.EXTRA?[[360,640],[390,700],[430,760],[412,915],[667,375],[740,360],[812,375],[390,844]]:!QUICK?[[320,568],[568,320],[844,338],[844,390],[390,664],[390,844]]:[[390,844]]
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const farmKey='coolship-v1'
const day=86400000

function legacyFarm(){
  const s=sim.newGame(8)
  sim.apprentice(s,'Émile')
  sim.sample(s,4)
  sim.brew(s,[5,6],0)
  house.spend(s,0)
  sim.release(s,{2:60,3:60},'Little crib')
  sim.layDown(s,{1:20,2:20,3:20},'The last cask')
  while(s.turn<60){
    sim.advance(s)
    if(s.turn===8)sim.sample(s,4)
  }
  deliver(s,{...order(s).best,index:0,scale:1,turn:s.turn,name:'The heir'})
  s.cash+=3000
  sim.extend(s)
  book(s,play(0,'Plan with cart'))
  s.barrels[3].name='My <marked> cask'
  promise(s,4,2,1,'For my granddaughter')
  house.assign(s,1,1)
  const {id,stamp}=passContext(s,farmKey)
  const win=['c3','key','c1','c0','serve','c2','c4','serve'].reduce(playPass,newPass(0,id))
  sealPass(s,stamp,win,farmKey)
  sim.succeed(s)
  assert.equal(s.family.generation,2)
  assert.equal(activePass(s).bonus,60)
  return s
}
const s=legacyFarm()
const night=beginNight(s.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,dawn-36000000))
assert.ok(predict(night,1,dawn-35999999))
assert.equal(night.waiting.due,dawn)
// The returning family finished Jan's café and The Quiet Years.
const birthday=['c2','key','c1','c5','serve','c4','c3','serve'].reduce(playPass,newPass(0,3,true))
assert.ok(birthday.won)
const full=['keep','sell','sell','pay','keep','sell','trade','pay','share','sell','pay','sell','pay'].reduce(playBar,newBar())
assert.ok(full.perfect)
const coach=JSON.stringify({seed:2095,actions:['pour0'],selected:1,feedback:false,previous:[1,2,1]})
assert.equal(readDoors(coach).selected,1)
const finishTour=g=>['open','cellar','jump','step','step','step','step','step','step','serve','next','jump','more','more','test','finish'].reduce((q,a)=>visit(q,a),sunday(0,keepsake(g)))
const tour=finishTour(full)
assert.equal(tour.phase,'result')
assert.equal(familyBottle(tour),'Old Chapel ’64')
const legacy={
  [quietKey]:JSON.stringify(tour),
  [doorsKey]:coach,
  [barKey]:writeBar(full),
  [farmKey]:JSON.stringify({game:s,moving:false}),
  'coolship-second-farm':JSON.stringify({game:sim.newGame(563),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night}),
  [practiceKey]:writePass(birthday),
  [roadKey]:JSON.stringify({...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]})
}


// Use the v40 road rules to generate complete histories. The v40 browser
// loads a decision before the second drive and writes its own final save.
const bridge=['sell','sell','sell','pay','keep','pay','keep','sell','trade','pay','share','sell','pay'].reduce(playBar,newBar())
const visitBridge=finishTour(bridge)
assert.equal(familyBottle(visitBridge),'The Bridge ’65')
const returningFarm={...legacy,[barKey]:writeBar(bridge),[quietKey]:JSON.stringify(visitBridge)}
const makeTrip=(label,trade)=>{
  const first=['inn','cafe','go','arrive','take1','arrive']
  const branch=trade?['take2','arrive','next','inn','jan','cafe']:['take1','arrive','arrive','next','cafe','inn']
  const plan=[...first,...branch].reduce(playRun,newRun(0,label))
  let v=playRun(plan,'go')
  while(v.phase==='drive')v=playRun(v,'arrive')
  assert.equal(v.won,true)
  assert.equal(v.bank>v.stowed,trade)
  return {plan,done:v}
}
const runResult='#bottle-run[data-phase="result"][data-won="true"]'
const runButton=id=>p.locator('#bottle-run [data-run="'+id+'"]:visible').last()
const get=(k,page=p)=>page.evaluate(k=>localStorage.getItem(k),k)
let saved
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--disable-webgl']})
let context,p,room,edges,build=BUILD,checked=0
const errors=[],overflow=[],external=[]
async function open(store={},hash='bottling-night',motion=false){
  if(context)await context.close()
  saved=store
  context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:motion?'no-preference':'reduce'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(24000)
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&build===BUILD&&r.request().resourceType()==='document')
      return r.fulfill({path:process.env.STANDALONE||'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&build===BUILD||u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname)){
      external.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await context.newPage()
  if(process.env.SAFE)edges=await context.newCDPSession(p)
  await p.clock.setFixedTime(dawn-1000)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.shiftFixture)return
    sessionStorage.shiftFixture='1'
    for(const [key,value] of Object.entries(store))localStorage.setItem(key,value)
  },store)
  room=p.locator('#bottling-night')
  await p.goto(site+'#'+hash)
}
async function unchanged(except){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [k,v] of Object.entries(saved))if(k!==except)assert.ok(live[k]===v,k+' changed')
}
async function shot(tag){
  await p.screenshot({path:dir+'/'+tag+'.jpg',quality:90})
}
async function layout(tag,root=room,selector='button'){
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
    const insets=!edges?{top:0,bottom:0,left:0,right:0}:width>height?
      {top:0,bottom:21,left:47,right:47}:{top:47,bottom:34,left:0,right:0}
    if(edges)await edges.send('Emulation.setSafeAreaInsetsOverride',{insets})
    await p.waitForTimeout(55)
    const fit=await root.evaluate((d,{selector,insets})=>{
      const off=[]
      for(const el of d.querySelectorAll(selector)){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset.press||el.dataset.run||el.dataset.road||el.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top<insets.top-1||r.left<insets.left-1||
          r.bottom>innerHeight+1-insets.bottom||r.right>innerWidth+1-insets.right)off.push(key)
        else if(!el.disabled&&!el.contains(hit))off.push(key+' covered')
        else if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)off.push(key+' clipped')
      }
      return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...off]
    },{selector,insets})
    checked++
    if(fit.some(n=>!(n<=1))){
      overflow.push([tag,width,height,fit])
      console.log('Layout',tag,width,height,fit)
    }
    if(process.env.SHOTS||width===390&&height===844||fit.some(n=>!(n<=1)))await shot(tag+'-'+width+'x'+height)
  }
}

async function migrate(){
  const {plan,done}=makeTrip(4,true)
  build=LEGACY||BUILD
  await open({...returningFarm,[runKey]:writeRun(plan)},'bottle-run')
  await runButton('go').tap()
  const won=p.locator(runResult)
  await won.waitFor()
  const prior=await get(runKey)
  assert.deepEqual(readRun(prior),done)
  assert.match(await won.innerText(),/The Bridge/)
  saved[runKey]=prior
  await unchanged()
  if(LEGACY){
    assert.equal(await runButton('bottle').count(),0)
    await shot('v40')
    build=BUILD
    await p.reload()
    await won.waitFor()
  }
  await layout('upgraded',won)
  await runButton('bottle').tap()
  await room.waitFor()
  await unchanged()
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  console.log('Winning v40 delivery with The Bridge and Jan’s trade, two farms, heir, story and tour preserved')
}
async function rehearse(){
  const prior=await raw()
  await p.goto(site+'#night-rehearsal')
  const demo=id=>p.locator('#little-cellar[open] [data-little="'+id+'"]:visible').last().tap()
  for(let i=0;i<3;i++){
    await demo('oak:0')
    await demo('jump')
    await demo('draw')
    await demo('read')
  }
  await demo('seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await unchanged()
  await p.goto(site+'#bottling-night')
  await room.waitFor()
  await unchanged()
  assert.equal(await raw(),prior)
  console.log('Rehearsal sealed a trial while keeping the real 5am cask and shift untouched')
}
async function wake(time){
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  await room.waitFor()
  await unchanged()
}
async function taste(){
  const prior=await raw()
  await p.goto(site+'#night-cellar')
  await p.locator('#little-cellar[open][data-mode=ready]').waitFor()
  await p.locator('[data-little=draw]').tap()
  await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
  const reveal=JSON.parse(await get(bookKey)).active.reveals
  assert.equal(reveal.length,1)
  assert.equal(reveal[0].due,dawn)
  assert.equal(reveal[0].opened,dawn+7*day)
  assert.equal(reveal[0].guess,night.waiting.guess)
  await p.reload()
  await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
  assert.deepEqual(JSON.parse(await get(bookKey)).active.reveals,reveal)
  await unchanged(bookKey)
  assert.equal(await raw(),prior)
  console.log('5 a.m. local DST sample drawn once a week late, preserved prediction')
}


const raw=()=>get(shiftKey)
async function current(){
  const v=readShift(await raw())
  assert.ok(v,'Invalid shift state')
  return v
}
const button=(id,page=p)=>page.locator('#bottling-night [data-press="'+id+'"]:visible').last()
const phase=(id,page=p)=>page.locator('#bottling-night[data-phase="'+id+'"]').waitFor()
async function tap(id,page=p){
  if(TRACE)console.log('tap',id)
  await button(id,page).tap()
}
async function scene(id,tag=id,index=null){
  await phase(id)
  if(id==='slide'){
    // Empty background or a failed atlas load leaves a solid wall around
    // the animated bottle. Check the actual pixels in the offline path.
    await p.waitForFunction(()=>{
      const src=document.querySelector('#bottling-night canvas')
      if(!src?.width)return false
      const tiny=document.createElement('canvas')
      tiny.width=24;tiny.height=18
      const c=tiny.getContext('2d')
      c.drawImage(src,0,0,24,18)
      return new Set(new Uint32Array(c.getImageData(0,0,24,18).data.buffer)).size>126
    })
  }
  if(index!==null)assert.equal(await room.getAttribute('data-index'),String(index))
  if(TRACE)console.log(tag,(await room.innerText()).replaceAll('\n',' | '),await raw())
  assert.doesNotMatch(await room.innerText(),/undefined|NaN|\bnull\b/)
  await layout(tag)
}
async function reload(id){
  const before=await raw()
  assert.ok(before,'missing shift save for '+id)
  await p.reload()
  await phase(id)
  assert.equal(await raw(),before,id+' changed on reload')
  await unchanged()
}
async function leaveAndReturn(id){
  const before=await raw()
  await tap('exit')
  await p.waitForURL(site+'#bottle-run')
  await p.locator(runResult).waitFor()
  await unchanged()
  await runButton('bottle').tap()
  await phase(id)
  assert.equal(await raw(),before,id+' changed after checking the van')
}
async function stale(){
  const tab=await context.newPage()
  try{
    await tab.goto(site+'#bottling-night')
    await phase('slide',tab)
    await p.bringToFront()
    await tap('set')
    await phase('fill')
    const after=await raw()
    assert.ok(after)
    await tab.bringToFront()
    if(await button('set',tab).isVisible())await button('set',tab).tap({timeout:1000}).catch(async e=>{
      if(!await button('reload',tab).isVisible())throw e
    })
    await phase('stale',tab)
    await tap('reload',tab)
    await phase('fill',tab)
    assert.equal(await raw(),after,'stale tab clobbered current bottle')
    console.log('Second tab caught up at the filler')
  }finally{await tab.close();await p.bringToFront()}
}
async function measure(n){
  await tap('small')
  await scene('fill','short-'+n,n)
}
async function topOff(n,tag){
  let clicks=0
  while(await room.getAttribute('data-phase')==='fill'&&clicks++<30){
    const id=await p.waitForFunction(()=>{
      const dialog=document.querySelector('#bottling-night')
      if(dialog.dataset.phase!=='fill')return dialog.dataset.phase
      return dialog.querySelector('[data-press=small]:enabled')?'ready':false
    })
    if(await id.jsonValue()!=='ready')break
    await tap('small')
    await p.waitForTimeout(40)
  }
  assert.ok(clicks<30,'30 small pours without a full bottle')
  console.log(tag,clicks,'tap pours')
  await scene('cork',tag,n)
}
async function seal(n,tag){
  await tap('cork')
  if(n<3)await scene('slide',tag,n+1)
  else await scene('gift',tag,n)
}
async function twoMore(tag){
  for(let n=2;n<=3;n++){
    await tap('set')
    await scene('fill',tag+'-pour-'+n,n)
    await topOff(n,tag+'-cork-'+n)
    await seal(n,tag+'-closed-'+n)
  }
}

// While bottling, drive another delivery with no glass handoff. The new
// delivery should take effect only when the existing shift is complete.
async function anotherRoute(){
  const before=await raw()
  assert.equal((await current()).route,1)
  assert.ok((await current()).jan)
  await tap('exit')
  await p.locator(runResult).waitFor()
  for(const id of ['new','inn','cafe','go','take1','take2','next','cafe','jan','inn','go'])
    await runButton(id).tap()
  await p.locator(runResult).waitFor()
  const route=await get(runKey)
  assert.deepEqual(fromVan(readRun(route)),{label:4,route:2,jan:false})
  saved[runKey]=route
  await unchanged()
  assert.equal(await raw(),before)
  await runButton('bottle').tap()
  await scene('slide','load-pending',2)
  assert.equal(await raw(),before,'Second delivery replaced the unfinished shift')
  console.log('New delivery queued. The first shift remains in play.')
}
async function hold(ms){
  const buttonFill=button('fill')
  await buttonFill.waitFor()
  await p.waitForFunction(()=>document.querySelector('#bottling-night [data-press=fill]:enabled'))
  const r=await buttonFill.boundingBox()
  const at={x:r.x+r.width/2,y:r.y+r.height/2}
  const cdp=await context.newCDPSession(p)
  try{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]})
    await p.waitForTimeout(ms)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }finally{await cdp.detach()}
  await p.waitForTimeout(150)
}
async function returning(){
  await migrate()
  await scene('slide','bridge-load',1)
  assert.equal(await room.getAttribute('data-render'),'still')
  assert.match(await room.innerText(),/The Bridge/)
  await stale()
  await scene('fill','bridge-set',1)
  await measure(1)
  await reload('fill')
  await leaveAndReturn('fill')
  await rehearse()
  await phase('fill')
  await wake(dawn)
  await phase('fill')
  await topOff(1,'bridge-cork')
  await reload('cork')
  await seal(1,'bridge-sealed')
  await reload('slide')
  await anotherRoute()
  await tap('set')
  await scene('fill','jan-on-duty',2)
  await tap('jan')
  await scene('fill','jan-ready',2)
  assert.equal((await current()).janUsed,1)
  await hold(4000)
  await scene('cork','jan-caught',2)
  await seal(2,'jan-closed')
  assert.equal((await current()).seals[1],'jan')
  await tap('set')
  await scene('fill','jan-gone',3)
  await topOff(3,'bridge-final')
  await seal(3,'bridge-gift')
  await reload('gift')
  await tap('give')
  await scene('result','bridge-given')
  assert.match(await room.innerText(),/The Bridge/)
  assert.equal((await current()).choice,'give')
  // A different winning delivery is available. This visit should start
  // it now with Jeanne's memory from the shift just completed.
  await p.reload()
  await scene('slide','new-load',1)
  await leaveAndReturn('slide')
  assert.deepEqual(await current(),startShift({label:4,route:2,jan:false},false,{label:4,choice:'give'}))
  assert.equal(allowance(await current())-allowance(startShift()),4000)
  await reload('slide')
  await wake(dawn+7*day)
  await taste()
  await p.goto(site+'#bottling-night')
  await phase('slide')
  await unchanged(bookKey)
  console.log('The Bridge given to Jeanne, vintage complete after reload, real draw and rehearsal unchanged')
}
async function newcomer(){
  await open()
  await scene('slide','open',1)
  assert.match(await room.innerText(),/Old Chapel/)
  await tap('set')
  await scene('fill','start',1)
  await topOff(1,'first-cork')
  await seal(1,'second')
  await twoMore('new')
  await tap('keep')
  await scene('result','kept')
  assert.match(await room.innerText(),/Old Chapel/)
  await reload('result')
  await tap('again')
  await scene('slide','replay',1)
  assert.equal((await current()).previous.choice,'keep')
  await tap('set')
  await phase('fill')
  await hold(4100)
  await scene('spill','lost-glass',1)
  await reload('spill')
  await tap('reserve')
  await scene('slide','saved-bottle',2)
  assert.deepEqual((await current()).seals,['reserve'])
  await tap('set')
  await phase('fill')
  await hold(3800)
  await scene('spill','no-more-spares',2)
  assert.equal(await button('reserve').isVisible(),false)
  await tap('retry')
  await scene('slide','recovered',2)
  assert.deepEqual((await current()).seals,['reserve'])
  console.log('Kept bottle recovered a spill once. Second spill allowed a retry.')

  const store=await p.evaluate(()=>({...localStorage}))
  for(const key in legacy)assert.ok(!(key in store),'Created '+key+' on direct link')
  assert.ok(!(runKey in store))
  console.log('Direct link completed and restarted without creating a route, story, farm or Night Cellar')
}
async function chapel(){
  const {done}=makeTrip(3,false)
  await open({...legacy,[runKey]:writeRun(done)},'bottle-run')
  await layout('early-win',p.locator(runResult))
  await runButton('bottle').tap()
  await scene('slide','early-load',1)
  assert.match(await room.innerText(),/Old Chapel/)
  await tap('set')
  await phase('fill')
  await measure(1)
  await leaveAndReturn('fill')
  await unchanged()
  console.log('Early route remains separate from Jan’s trade and keeps Old Chapel as its label')
}
// A curious player opens the direct link but leaves before touching any
// bottle, then wins a handoff in The Bottle Run. No progress to overwrite.
async function peek(){
  const {plan,done}=makeTrip(3,true)
  await open({...legacy,[runKey]:writeRun(plan)})
  await scene('slide','glance',1)
  await tap('exit')
  await p.locator('#bottle-run[data-phase=plan]').waitFor()
  await runButton('go').tap()
  await p.locator(runResult).waitFor()
  const route=await get(runKey)
  assert.deepEqual(readRun(route),done)
  saved[runKey]=route
  await runButton('bottle').tap()
  await scene('slide','after-glance',1)
  await tap('set')
  await scene('fill','ask-after-glance',1)
  const g=await current()
  assert.equal(g.route,1,'The preview blocked the first winning delivery')
  assert.ok(g.jan,'Jan should be available after the glass handoff')
  assert.ok(await button('jan').isVisible())
  await unchanged()
  console.log('Peeking at the direct link still lets Jan join the first actual shift')
}
try{
  const paths={PEEK:peek,RETURN:returning,NEW:newcomer,CHAPEL:chapel}
  const only=Object.keys(paths).filter(id=>process.env[id+'_ONLY'])
  for(const id of only.length?only:Object.keys(paths))await paths[id]()
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  assert.deepEqual(overflow,[],'All controls must fit')
  console.log('Bottling Night fallback replay passed',checked,'layouts')
}catch(e){
  console.error(await room?.innerText({timeout:600}).catch(()=>''),await raw().catch(()=>''),errors)
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
