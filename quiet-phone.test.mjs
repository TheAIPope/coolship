// Replay the shipped UI by touch. Serves production artifacts from disk,
// including a real reload across versions. Browser fixtures live only in
// fresh Chromium profiles. No requests leave the test browser.
// BUILD=dist LEGACY=scratch/v39/v38 node quiet-phone.test.mjs
// Offline, touch-only fallback. Set EXTRA=1 for eight more viewports.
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
import {quietKey,readQuiet,paid,funded} from './quiet-years.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'

const {BUILD='dist',LEGACY,QUICK,RUN='',TRACE,PORTABLE}=process.env
const dir='scratch/v39/phone/flat'+RUN
mkdirSync(dir,{recursive:true})
const site='https://coolship.test/',screen={width:390,height:844}
const sizes=process.env.EXTRA?[[360,640],[390,700],[430,760],[412,915],[667,375],[740,360],[812,375],[390,844]]:!QUICK?[[320,568],[568,320],[844,338],[844,390],[390,664],[390,844]]:[[390,844]]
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
// A returning household finished both of the previous chapters on v38.
const birthday=['c2','key','c1','c5','serve','c4','c3','serve'].reduce(playPass,newPass(0,3,true))
assert.ok(birthday.won)
const full=['keep','sell','sell','pay','keep','sell','trade','pay','share','sell','pay','sell','pay'].reduce(playBar,newBar())
assert.ok(full.perfect)
const coach=JSON.stringify({seed:2095,actions:['pour0'],selected:1,feedback:false,previous:[1,2,1]})
assert.equal(readDoors(coach).selected,1)
const saved={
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
let context,p,room,build=BUILD,checked=0
const errors=[],overflow=[],external=[]
async function open(store={},hash='quiet-years'){
  if(context)await context.close()
  context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:'reduce'})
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
  await p.clock.setFixedTime(dawn-1000)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.quietFixture)return
    sessionStorage.quietFixture='1'
    for(const [key,value] of Object.entries(store))localStorage.setItem(key,value)
  },store)
  room=p.locator('#quiet-visit')
  await p.goto(site+'#'+hash)
}
const button=(id,page=p)=>page.locator('#quiet-visit [data-q="'+id+'"]:visible').last()
const phase=(id,page=p)=>page.locator('#quiet-visit[data-phase="'+id+'"]').waitFor()
const raw=(key=quietKey)=>p.evaluate(k=>localStorage.getItem(k),key)
async function draft(expected){
  const q=readQuiet(await raw())
  assert.ok(q,'Visit was not saved')
  for(const [key,value] of Object.entries(expected))assert.deepEqual(q[key],value,'Unexpected saved '+key)
  return q
}
async function ending(visits,shared,amount){
  const q=await draft({phase:'result',visits,shared})
  assert.equal(paid(q),amount)
  assert.equal(funded(q),amount===100)
}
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
async function layout(tag,root=room,selector='[data-q]'){
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
    await p.waitForTimeout(70)
    const fit=await root.evaluate((d,selector)=>{
      const off=[]
      for(const el of d.querySelectorAll(selector)){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset.q||el.dataset.bar||el.dataset.road||el.className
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
  await p.reload()
  if(view)await phase(view)
  else await room.waitFor()
  assert.equal(await raw(),prior,'Reload changed the visit')
}
async function migrate(){
  if(LEGACY){
    build=LEGACY
    await open(saved,'changing-bar')
    const old=p.locator('#bar-game[open][data-phase=result]')
    await old.waitFor()
    assert.equal(await old.locator('[data-bar=quiet]').count(),0)
    assert.match(await old.innerText(),/A full house/)
    await unchanged()
    await shot('legacy')
    build=BUILD
    await p.reload()
  }else await open(saved,'changing-bar')
  const current=p.locator('#bar-game[open][data-phase=result]')
  await current.waitFor()
  await layout('cafe',current,'[data-bar]')
  await current.locator('[data-bar=quiet]').tap()
  await room.waitFor()
  await unchanged()
  assert.equal(await current.count(),0)
  console.log('Entered from a saved café, two farms, taught heir and story untouched')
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

// Unlike the café, this scene includes a timed gesture. Use actual touch
// events and the browser's monotonic clock. The local dawn only fixes Date.
async function pour(ms,cancel=false,target=button('pour')){
  const cdp=await context.newCDPSession(p)
  await target.waitFor()
  const r=await target.boundingBox()
  try{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
    await p.waitForTimeout(ms)
    await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
    // Chromium dispatches a compatibility click after pointerup. A redraw
    // can otherwise land it on Next Sunday, Try again or the bottle.
    await p.waitForTimeout(105)
  }finally{await cdp.detach()}
}
async function stale(){
  const tab=await context.newPage()
  try{
    await tab.goto(site+'#quiet-years')
    await phase('choose',tab)
    await p.bringToFront()
    await tap('cellar')
    await phase('cellar')
    const after=await raw()
    await tab.bringToFront()
    if(await button('attic',tab).isVisible())await button('attic',tab).tap({timeout:1100}).catch(async e=>{
      // A storage event can win the race and replace the two buttons.
      if(!await button('reload',tab).isVisible())throw e
    })
    await phase('stale',tab)
    await button('reload',tab).tap()
    await phase('cellar',tab)
    assert.equal(await raw(),after,'Stale tab replaced the current visit')
    console.log('Stale tab restored the selected entrance without overwriting the first visit.')
  }finally{await tab.close();await p.bringToFront()}
}
async function resume(view){
  const prior=await raw()
  await tap('exit')
  await p.waitForURL(site+'#games')
  const grid=p.locator('#road[open][data-view=modes]')
  await grid.waitFor()
  await layout('games',grid,'[data-road]')
  await grid.locator('[data-road=quiet]').tap()
  await phase(view)
  assert.equal(await raw(),prior,'Leaving for Games changed the visit')
  await unchanged()
}
async function scene(view,tag=view){
  await phase(view)
  if(TRACE)console.log(tag,(await room.innerText()).replaceAll('\n',' | '),await raw())
  await layout(tag)
}
async function vents(tag='balanced'){
  // A reader who follows the visible weather cue. The game state confirms
  // the outcome, never which button to tap or how many times to tap it.
  for(let i=0;i<7;i++){
    const words=await room.innerText()
    if(/steady air/i.test(words))break
    if(/too still/i.test(words))await tap('more')
    else if(/too strong/i.test(words))await tap('less')
    else assert.fail('No visible cue for the shutters. '+words)
  }
  assert.equal(await room.getAttribute('data-correct'),'true','Visible cue and draft disagree')
  await layout(tag)
  await tap('test')
}
async function letter(tag,continueTour=false){
  const prior=await raw()
  await tap('letter')
  await scene('letter',tag)
  const words=await room.innerText()
  if(tag==='old-chapel')assert.match(words,/Old Chapel .64/)
  if(tag==='the-bridge')assert.match(words,/The Bridge .65/)
  if(tag==='label')assert.match(words,/label/i)
  if(tag==='jan')assert.equal(await button('doors').count(),0)
  assert.equal(await raw(),prior,'Reading a letter changed the ending')
  if(continueTour){
    await tap('doors')
    await p.waitForURL(site+'#open-doors')
    await p.locator('#doors[open]').waitFor()
    assert.equal(await raw(doorsKey),coach,'Entering Open Doors replaced an existing tour')
    await p.goBack()
  }else await tap('back')
  await phase('result')
  assert.equal(await raw(),prior,'Leaving the letter changed the visit')
}
async function returnVisit(){
  await migrate()
  await scene('door')
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  await tap('open')
  await scene('choose')
  await draft({bottle:{id:3,year:1964}})
  assert.match(await room.innerText(),/Old Chapel .64/)
  await reload('choose')
  await stale()
  await scene('cellar')
  await wake(dawn)
  await resume('cellar')
  const before=await raw()
  await tap('pour')
  await pour(275,true)
  assert.equal(await raw(),before,'Interrupted pour spent a visit')
  await phase('cellar')
  await pour(1550)
  await draft({phase:'report',visits:['clean']})
  await scene('report','first-report')
  assert.match(await room.innerText(),/Luc/i)
  await reload('report')
  await tap('next')
  await scene('attic','second-visit')
  await vents()
  await scene('report','final-report')
  await tap('finish')
  await scene('result','full')
  await ending(['clean','clean'],false,100)
  await reload('result')
  await letter('old-chapel')
  await wake(dawn+7*day)
  await unchanged()
  await taste()
  await p.goto(site+'#quiet-years')
  await phase('result')
  await unchanged(bookKey)
  console.log('Returning visitor completed both demonstrations, interrupted hold, reload, Games return, missed week')
}
async function newcomer(){
  await open()
  await scene('door','standalone')
  await tap('open','attic')
  await scene('attic','attic-first')
  await draft({first:'attic',bottle:{id:3,year:0}})
  assert.match(await room.innerText(),/too still/i)
  await tap('test')
  await scene('miss','miss')
  await reload('miss')
  await tap('retry')
  await phase('attic')
  await vents('recovery-draft')
  await scene('report','recovered')
  await tap('next')
  await scene('cellar','cellar-second')
  await tap('step','step','step')
  await reload('cellar')
  await draft({glass:3})
  await tap('step','step','step')
  await layout('glass')
  await tap('serve')
  await scene('report','offer')
  await reload('report')
  await tap('bottle')
  await scene('result','gave-bottle')
  await ending(['recovered','clean'],true,100)
  await letter('label')
  await tap('again')
  await phase('door')
  await tap('open','cellar')
  await phase('cellar')
  await tap('step','step','serve')
  await scene('miss','short-pour')
  await tap('retry')
  await phase('cellar')
  await tap('step','step','step','step','step','step','serve')
  await phase('report')
  await tap('next')
  await phase('attic')
  await vents('repeat-draft')
  await phase('report')
  await tap('finish')
  await scene('result','kept-bottle')
  await ending(['recovered','clean'],false,75)
  await letter('jan')
  await tap('new')
  await phase('door')
  await tap('open','attic')
  await phase('attic')
  await tap('more','more','less')
  await reload('attic')
  await draft({seed:1,vent:1})
  await layout('new-wind')
  await vents('new-balanced')
  await phase('report')
  await tap('next')
  await phase('cellar')
  await pour(2920)
  await draft({phase:'miss',miss:'high'})
  await scene('miss','overfilled')
  await tap('retry','step','step','empty')
  await draft({phase:'cellar',glass:0,miss:'high'})
  console.log('A long hold stayed on the overfill report. Retry and reset cleared the glass.')
  const store=await p.evaluate(()=>({...localStorage}))
  for(const k in saved)assert.ok(!(k in store),k+' created by standalone visit')
  console.log('Blank start, two routes, recovered from both misses, compared giving and keeping the bottle')
}
async function drag(from,to,cancel=false,flick=false){
  const cdp=await context.newCDPSession(p)
  const move=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:f==null?[]:[
    {x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f}]})
  try{
    await move('Start',0)
    // Check deliberate adjustments and fast flicks. Chromium may suppress
    // the click after a flick, even on an otherwise empty HTML page.
    for(const position of [.3,.6,.85,1]){
      await move('Move',position)
      if(!flick)await p.waitForTimeout(85)
    }
    await move(cancel?'Cancel':'End')
    await p.waitForTimeout(80)
  }finally{await cdp.detach()}
}
async function bridge(){
  // Sell Old Chapel on day one of v38. Jeanne should name a different
  // bottle on entry from Games and the old café should retain its ending.
  const path=['sell','sell','sell','pay','keep','pay','keep','sell','trade','pay','share','sell','pay']
  const g=path.reduce(playBar,newBar())
  assert.ok(g.won)
  const bar=writeBar(g)
  await open({[barKey]:bar,[doorsKey]:coach},'games')
  const grid=p.locator('#road[open][data-view=modes]')
  await grid.waitFor()
  await layout('games-first-visit',grid,'[data-road]')
  await grid.locator('[data-road=quiet]').tap()
  await phase('door')
  await tap('open')
  await phase('choose')
  assert.match(await room.innerText(),/The Bridge .65/)
  await tap('attic')
  await phase('attic')
  const slats=await room.locator('.q-slats').boundingBox()
  const start={x:slats.x+slats.width*.5,y:slats.y+slats.height*.75}
  await drag(start,{x:start.x,y:start.y-184},true)
  // A canceled touch cannot spend a ticket or prevent the next adjustment.
  await phase('attic')
  await drag(start,{x:start.x,y:start.y-183})
  assert.match(await room.innerText(),/too strong/i)
  const track=await room.locator('.q-scale').boundingBox()
  const gold=await room.locator('.q-scale i').boundingBox()
  await drag({x:track.x+track.width-2,y:track.y+8},{x:gold.x+gold.width/2,y:gold.y+8},false,true)
  assert.match(await room.innerText(),/steady air/i)
  await tap('test')
  await phase('report')
  await tap('next')
  await phase('cellar')
  await pour(1540,false,room.locator('.q-glass'))
  await draft({phase:'report',visits:['clean','clean'],bottle:{id:4,year:1965}})
  assert.match(await room.innerText(),/The Bridge .65/)
  await tap('finish')
  await ending(['clean','clean'],false,100)
  await letter('the-bridge',true)
  assert.equal(await raw(barKey),bar)
  console.log('The Bridge ’65, both shutter gestures, holding the pictured glass, letter and 1997 tour round trip passed')
}
try{
  if(!process.env.NEW_ONLY)await returnVisit()
  if(!process.env.RETURN_ONLY){await newcomer();await bridge()}
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  assert.deepEqual(overflow,[],'All controls should fit')
  console.log('The Quiet Years mobile fallback replay passed',checked,'layouts')
}catch(e){
  console.error(await room?.innerText({timeout:750}).catch(()=>''),await raw().catch(()=>''),errors)
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
