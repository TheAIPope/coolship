// Replay the shipped UI by touch. Serves production artifacts from disk,
// including a real reload across versions. Browser fixtures live only in
// fresh Chromium profiles. No requests leave the test browser.
// BUILD=dist LEGACY=scratch/v40/v39 node run-phone.test.mjs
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
import {quietKey,readQuiet,sunday,visit,keepsake,familyBottle} from './quiet-years.js'
import {runKey,readRun,newRun,playRun,writeRun,cost,glassCount,options} from './bottle-run.js'
import {mapPoint,junction} from './run-stage.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'

const {BUILD='dist',LEGACY,QUICK,RUN='',TRACE,PORTABLE}=process.env
const dir='scratch/v40/phone/flat'+RUN
mkdirSync(dir,{recursive:true})
const site='https://coolship.test/',screen={width:390,height:844}
const sizes=process.env.SAFE?[[844,390],[390,844]]:process.env.EXTRA?[[360,640],[390,700],[430,760],[412,915],[667,375],[740,360],[812,375],[390,844]]:!QUICK?[[320,568],[568,320],[844,338],[844,390],[390,664],[390,844]]:[[390,844]]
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
const saved={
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

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--disable-webgl']})
let context,p,room,edges,build=BUILD,checked=0
const errors=[],overflow=[],external=[]
async function open(store={},hash='bottle-run',motion=false){
  if(context)await context.close()
  context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:motion?'no-preference':'reduce'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(12000)
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&build===BUILD&&r.request().resourceType()==='document')
      return r.fulfill({path:'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&build===BUILD||u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname)){
      external.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await context.newPage()
  if(process.env.SAFE)edges=await context.newCDPSession(p)
  if(process.env.EVENTS){
    p.on('console',m=>{if(m.text().startsWith('EVENT_'))console.log(m.text())})
    await p.addInitScript(()=>{
      for(const name of ['pointerdown','pointerup','pointercancel','click','lostpointercapture','touchend','touchstart']){
        document.addEventListener(name,e=>console.log('EVENT_'+name,Math.round(performance.now()),e.target?.dataset?.run||e.target?.className,e.clientX,e.clientY,e.detail,e.target?.disabled,e.pointerId),true)
      }
    })
  }
  await p.clock.setFixedTime(dawn-1000)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.runFixture)return
    sessionStorage.runFixture='1'
    for(const [key,value] of Object.entries(store))localStorage.setItem(key,value)
  },store)
  room=p.locator('#bottle-run')
  await p.goto(site+'#'+hash)
}
const button=(id,page=p)=>page.locator('#bottle-run [data-run="'+id+'"]:visible').last()
const phase=(id,page=p)=>page.locator('#bottle-run[data-phase="'+id+'"]').waitFor()
const raw=(key=runKey)=>p.evaluate(k=>localStorage.getItem(k),key)
async function tap(...ids){
  for(const id of ids){
    if(TRACE)console.log('tap',id)
    await button(id).tap()
  }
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
    if(edges)await edges.send('Emulation.setSafeAreaInsetsOverride',{insets:width>height?
      {top:0,bottom:21,left:47,right:47}:{top:47,bottom:34,left:0,right:0}})
    await p.waitForTimeout(55)
    const fit=await root.evaluate((d,selector)=>{
      const off=[]
      for(const el of d.querySelectorAll(selector)){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset.run||el.dataset.stop||el.dataset.road||el.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)off.push(key)
        else if(!el.disabled&&!el.contains(hit))off.push(key+' covered')
        else if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)off.push(key+' clipped')
      }
      return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...off]
    },selector)
    checked++
    if(fit.some(n=>!(n<=1))){
      overflow.push([tag,width,height,fit])
      console.log('Layout',tag,width,height,fit)
    }
    if(process.env.SHOTS||width===390&&height===844||fit.some(n=>!(n<=1)))await shot(tag+'-'+width+'x'+height)
  }
}
async function reload(view){
  const prior=await raw()
  if(view==='drive'){
    // The outgoing page can finish its leg while the browser reads the
    // standalone HTML file. Stop that page before testing a resumed leg.
    await p.goto('about:blank')
    await p.goto(site+'#bottle-run')
  }else await p.reload()
  if(view)await phase(view)
  else await room.waitFor()
  assert.equal(await raw(),prior,'Reload changed the bottle run')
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
  const reveal=JSON.parse(await raw(bookKey)).active.reveals
  assert.equal(reveal.length,1)
  assert.equal(reveal[0].due,dawn)
  assert.equal(reveal[0].opened,dawn+7*day)
  assert.equal(reveal[0].guess,night.waiting.guess)
  await p.reload()
  await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
  assert.deepEqual(JSON.parse(await raw(bookKey)).active.reveals,reveal)
  await unchanged(bookKey)
  assert.equal(await raw(),prior)
  console.log('5 a.m. local DST sample drawn once a week late, preserved prediction')
}

const menu=()=>p.locator('#road[open][data-view=modes]')
async function migrate(){
  if(LEGACY){
    build=LEGACY
    await open(saved,'quiet-years')
    const sunday=p.locator('#quiet-visit[data-phase=result]')
    await sunday.waitFor()
    await sunday.locator('[data-q=letter]').tap()
    assert.match(await p.locator('#quiet-visit[data-phase=letter]').innerText(),/Old Chapel .64/)
    await p.locator('#quiet-visit[data-phase=letter] [data-q=exit]').tap()
    await menu().waitFor()
    assert.equal(await menu().locator('[data-road=run]').count(),0)
    assert.equal(await raw(),null)
    assert.deepEqual(readQuiet(await raw(quietKey)),tour)
    await unchanged()
    await shot('legacy')
    build=BUILD
    await p.reload()
  }else await open(saved,'games')
  await menu().waitFor()
  await layout('all-games',menu(),'[data-road]')
  await menu().locator('[data-road=run]').tap()
  await room.waitFor()
  await unchanged()
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  console.log('Games entrance, saved café, two farms, taught heir, coach and 1978 ending untouched')
}
async function resume(view){
  const prior=await raw()
  await tap('exit')
  await p.waitForURL(site+'#games')
  await menu().waitFor()
  await layout('resume-games',menu(),'[data-road]')
  await menu().locator('[data-road=run]').tap()
  await phase(view)
  assert.equal(await raw(),prior,'Leaving for Games changed the route')
  await unchanged()
}
async function scene(view,tag=view){
  await phase(view)
  if(TRACE)console.log(tag,(await room.innerText()).replaceAll('\n',' | '),await raw())
  await layout(tag)
}
async function savedRun(){
  const g=readRun(await raw())
  assert.ok(g,'Expected an accepted, replayable route')
  assert.ok(g.load.length<=3,'The van cannot carry a fourth case')
  return g
}
async function dayPlan(n,tag){
  await scene('plan',tag)
  assert.equal(await room.getAttribute('data-day'),String(n))
  assert.equal(await room.getAttribute('data-render'),'still')
  // The portable build must really draw an image, including when all
  // material URLs come from blobs. Background colour alone is not a map.
  const pixels=await room.locator('canvas').evaluate(c=>{
    const t=document.createElement('canvas')
    t.width=t.height=18
    const ctx=t.getContext('2d')
    ctx.drawImage(c,0,0,18,18)
    return new Set(new Uint32Array(ctx.getImageData(0,0,18,18).data.buffer)).size
  })
  assert.ok(pixels>30,'Fallback map appears empty, only '+pixels+' colours')
}
async function finished(won,tag){
  await scene('result',tag)
  assert.equal(await room.getAttribute('data-won'),String(won),tag+' ending')
  const g=await savedRun()
  assert.equal(g.won,won)
  if(won){
    assert.equal(glassCount(g),g.finale?6:5,'Successful bottling requires every return')
    assert.equal(g.served,true,'Jan’s case must make it to his customer')
  }
}
async function stale(){
  // Simulate a second visit open elsewhere as the first driver picks a stop.
  const tab=await context.newPage()
  try{
    await tab.goto(site+'#bottle-run')
    await phase('plan',tab)
    await p.bringToFront()
    await tap('inn')
    const after=await raw()
    assert.ok(after,'choosing the first stop should be saved')
    await tab.bringToFront()
    if(await button('inn',tab).isVisible())await button('inn',tab).tap({timeout:1300}).catch(async e=>{
      if(!await button('reload',tab).isVisible())throw e
    })
    await phase('stale',tab)
    await button('reload',tab).tap()
    await phase('plan',tab)
    assert.equal(await raw(),after,'Stale tab replaced the first route')
    console.log('Second tab reloaded the chosen stop without overwriting it')
  }finally{await tab.close();await p.bringToFront()}
}
async function draw(stops,options={}){
  const {cancel=false,flick=false,road=false}=options
  const map=await room.locator('.vr-world').boundingBox()
  const points=await Promise.all(stops.map(async name=>{
    if(road){
      const [x,y]=mapPoint(...junction[name],map.width,map.height)
      return {x:x+map.x,y:y+map.y}
    }
    const box=await button(name).boundingBox()
    assert.ok(box,'missing '+name)
    return {x:box.x+box.width/2,y:box.y+box.height/2}
  }))
  const cdp=await context.newCDPSession(p)
  const move=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:point?[point]:[]})
  try{
    await move('Start',points[0])
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      for(const f of [.2,.4,.6,.8,1]){
        await move('Move',{x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)})
        if(!flick)await p.waitForTimeout(50)
      }
    }
    if(!flick)await p.waitForTimeout(105)
    await move(cancel?'Cancel':'End')
    // Allow any compatibility click to settle before checking the route.
    await p.waitForTimeout(100)
  }finally{await cdp.detach()}
}
async function pickups(first,tag){
  await tap('go')
  if(tag==='fast'){
    await phase('drive')
    await reload('drive')
    await tap('skip')
  }
  await scene('pickup',tag+'-first')
  const opening=await raw()
  if(first===1)await reload('pickup')
  await tap('take'+first)
  await button('take1').waitFor()
  await scene('pickup',tag+'-second')
  assert.notEqual(await raw(),opening,'A pickup must update the save')
  await tap('take1')
  await scene('turn',tag+'-turn')
  const state=await savedRun()
  assert.equal(glassCount(state),first+1)
  assert.equal(state.picked,first===1,'Jan should get space only if the van brought two cases')
  await reload('turn')
  await tap('next')
  await dayPlan(2,tag+'-day-two')
}
async function returning(){
  await migrate()
  await dayPlan(1,'welcome')
  await tap('audio','audio')
  await stale()
  await scene('plan','first-stop')
  await reload('plan')
  await wake(dawn)
  await resume('plan')
  const partial=await raw()
  await tap('cafe')
  const route=await raw()
  assert.notEqual(route,partial,'Second stop not saved')
  assert.equal((await savedRun()).label,3)
  assert.deepEqual((await savedRun()).route,['inn','cafe'])
  await scene('plan','ready')
  await tap('undo')
  assert.equal(await raw(),partial,'Undo did not restore one stop')
  await tap('cafe')
  assert.equal(await raw(),route,'Same stops changed the planned route')
  await pickups(1,'leave-room')
  await tap('cafe','inn','go')
  await finished(true,'second-day-win')
  await reload('result')
  await wake(dawn+7*day)
  await taste()
  await p.goto(site+'#bottle-run')
  await phase('result')
  await unchanged(bookKey)
  console.log('Returning family protected its 1978 result and 1997 tour while making room for Jan')
}
async function newcomer(){
  await open()
  await dayPlan(1,'new')
  const start=await raw()
  const note=room.locator('.vr-note')
  const directions=await note.innerText()
  await tap('jan')
  const clue=await note.innerText()
  assert.notEqual(clue,directions,'The unlit blender should still respond')
  await tap('farm')
  assert.notEqual(await note.innerText(),clue,'The home pin should explain the return')
  assert.equal(await raw(),start,'Asking about the map cannot start the van')
  await draw(['farm','inn'],{cancel:true})
  await phase('plan')
  assert.equal(await raw(),start,'A canceled stroke spent a stop')
  assert.ok(!await button('go').isEnabled(),'Cancelled drag dispatched the van')
  await draw(['farm','inn','cafe'])
  await scene('plan','drawn')
  assert.deepEqual((await savedRun()).route,['inn','cafe'])
  assert.ok(await button('go').isEnabled(),'Tracing a two-stop route did not prepare the van')
  await pickups(2,'loaded')
  const secondDay=await raw()
  await tap('cafe','inn','go')
  await finished(false,'left-jan')
  await reload('result')
  await tap('redo')
  await dayPlan(2,'recover')
  assert.equal(await raw(),secondDay,'Second-day reset should keep first-day choices')
  await tap('jan','cafe','inn')
  await scene('plan','pick-up-jan')
  await tap('go')
  await finished(true,'recovered')
  await tap('new')
  await dayPlan(1,'new-vintage')
  assert.equal((await savedRun()).seed,1)
  await tap('jan')
  assert.notEqual(await note.innerText(),clue,'The clue should change when Jan is late')
  await tap('cafe','inn','go')
  await phase('pickup')
  await tap('take2')
  await button('take0').waitFor()
  await tap('take0')
  await phase('turn')
  assert.equal((await savedRun()).picked,false,'Jan cannot send beer before he is ready')
  await tap('next','cafe','jan','inn','go')
  await finished(true,'late')
  const store=await p.evaluate(()=>({...localStorage}))
  for(const k in saved)assert.ok(!(k in store),k+' created by standalone route')
  console.log('Newcomer used touch tracing, collected every case, then saved the second day by rerouting')
}
async function bridge(){
  // A second family kept The Bridge instead of Old Chapel on v38. Keep
  // those actual decisions and their v39 letter unchanged during the route.
  const g=['sell','sell','sell','pay','keep','pay','keep','sell','trade','pay','share','sell','pay'].reduce(playBar,newBar())
  const q=finishTour(g)
  assert.equal(familyBottle(q),'The Bridge ’65')
  const prior={[quietKey]:JSON.stringify(q),[barKey]:writeBar(g)}
  await open(prior,'games',true)
  await menu().waitFor()
  await layout('bridge-games',menu(),'[data-road]')
  await menu().locator('[data-road=run]').tap()
  await dayPlan(1,'the-bridge')
  await draw(['farm','inn','cafe'],{flick:true})
  assert.equal((await savedRun()).label,4)
  assert.deepEqual((await savedRun()).route,['inn','cafe'])
  await pickups(1,'fast')
  await tap('cafe','go')
  await phase('drive')
  await tap('skip')
  await finished(false,'one-stop')
  await tap('again')
  await dayPlan(1,'again')
  for(const [k,v] of Object.entries(prior))assert.equal(await raw(k),v,'Replaying changed '+k)
  await p.goto(site+'#quiet-years')
  await p.locator('#quiet-visit[data-phase=result] [data-q=letter]').tap()
  assert.match(await p.locator('#quiet-visit[data-phase=letter]').innerText(),/The Bridge .65/)
  console.log('Fast trace, lost second day, same-vintage restart and The Bridge ’65 letter passed')
}
async function snowy(){
  // A family chose to bring three empties home and still needs to find
  // Jan on the snow day. The direct road to Jan costs two stops here.
  const morning=['inn','cafe','go','arrive','take2','arrive','take1','arrive','next']
    .reduce(playRun,newRun(4,3))
  assert.deepEqual(options(morning),[['cafe','jan','inn']])
  await open({...saved,[runKey]:writeRun(morning)})
  await dayPlan(2,'snow')
  await draw(['farm','jan'],{road:true})
  await scene('plan','blocked-by-snow')
  assert.equal(cost(await savedRun()),2)
  assert.deepEqual(options(await savedRun()),[])
  await tap('undo')
  assert.equal(await raw(),writeRun(morning),'Snow detour changed the saved first day')
  // Drag between actual junctions, independent of the layout of signs.
  await draw(['farm','cafe','jan','inn'],{road:true})
  await scene('plan','detour')
  assert.deepEqual((await savedRun()).route,['cafe','jan','inn'])
  await reload('plan')
  await tap('go')
  await finished(true,'safe-home')
  await unchanged()
  console.log('Snow: greedy load handled via a three-stop detour traced on the actual roads')
}
async function feast(){
  // Return to the seventh delivery, then see whether route eight really
  // makes room for both brewers before starting another winter.
  const seventh=['inn','cafe','go','arrive','take1','arrive','take1','arrive','next',
    'cafe','jan','inn','go','arrive','arrive','arrive','arrive'].reduce(playRun,newRun(6,3))
  assert.ok(seventh.won)
  await open({...saved,[runKey]:writeRun(seventh)})
  await phase('result')
  await tap('new')
  await dayPlan(1,'feast')
  await tap('inn','cafe','go')
  await phase('pickup')
  await tap('take1')
  await button('take1').waitFor()
  await tap('take1')
  await scene('turn','both-found')
  await tap('next')
  await dayPlan(2,'trade')
  await tap('jan','cafe','inn','go')
  await finished(false,'no-glass-for-jan')
  await tap('redo','inn','jan','cafe')
  await scene('plan','six-for-the-valley')
  assert.doesNotMatch(await room.innerText(),/undefined|null/)
  await tap('go')
  await finished(true,'feast-ends')
  assert.match(await room.innerText(),/Old Chapel/)
  const done=await savedRun()
  assert.equal(done.bank,done.stowed+1)
  await reload('result')
  await tap('new')
  await dayPlan(1,'next-winter')
  assert.deepEqual(await savedRun(),newRun(0,3))
  await unchanged()
  console.log('Route 7 → feast → missed trade → retry for all six → next winter passed')
}
try{
  const paths={RETURN:returning,NEW:newcomer,BRIDGE:bridge,SNOW:snowy,FEAST:feast}
  const only=Object.keys(paths).filter(id=>process.env[id+'_ONLY'])
  for(const id of only.length?only:Object.keys(paths))await paths[id]()
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  assert.deepEqual(overflow,[],'All controls should fit')
  console.log('The Bottle Run fallback replay passed',checked,'layouts')
}catch(e){
  console.error(await room?.innerText({timeout:650}).catch(()=>''),await raw().catch(()=>''),errors)
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
