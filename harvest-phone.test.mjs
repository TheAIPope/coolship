// Production touch replay for Harvest before rain, served directly from build files.
// FLAT=1 exercises the Canvas fallback and short-screen sweep.
// BUILD=dist by default. LEGACY can name a v32 build.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame} from './sim.js'
import {lastBottle} from './promise.js'
import {newRoad,roadKey} from './fair.js'
import {leaseKey,readLease} from './lease.js'
import {bookKey,beginNight,layDown,predict} from './night-watch.js'
import {readDoors,doorsKey} from './doors.js'
import {readRain,rainKey,rainRecord} from './rain.js'

const {FLAT,BUILD='dist',LEGACY}=process.env
const folder='scratch/v33/phone/'+(FLAT?'flat':'gl')
mkdirSync(folder,{recursive:true})
const url='https://coolship.test/'
const screen={width:390,height:844}
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const farm=newGame(184)
delete farm.house
delete farm.currency
delete farm.family
const night=beginNight(farm.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,dawn-36000000))
assert.ok(predict(night,1,dawn-35999999))
assert.equal(night.waiting.due,dawn)
const saved={
  'coolship-v1':JSON.stringify({game:farm,moving:false}),
  'coolship-second-farm':JSON.stringify({game:newGame(901),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [roadKey]:JSON.stringify({...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]}),
  [bookKey]:JSON.stringify({rev:3,shelf:[],count:0,active:night}),
  [doorsKey]:JSON.stringify({seed:2095,actions:['send','pour2'],selected:-1,feedback:true,previous:[3,2,1]}),
  [leaseKey]:JSON.stringify({seed:1900,actions:['keep','pour:122','pledge:3','share:11'],draft:[1,2],comparison:null})
}
assert.equal(readLease(saved[leaseKey]).s.sunday.kept,'May Bell')
assert.equal(readDoors(saved[doorsKey]).s.tables[1][0].name,'Ella')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
  timezoneId:process.env.TZ,reducedMotion:FLAT?'reduce':'no-preference'})
const errors=[],overflow=[]
context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
context.setDefaultTimeout(FLAT?11000:50000)
let build=LEGACY||BUILD
await context.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==url.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
})
const p=await context.newPage()
await p.clock.setFixedTime(dawn-1000)
await p.addInitScript(store=>{
  if(sessionStorage.harvestSetup)return
  sessionStorage.harvestSetup='1'
  for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
},saved)
const room=p.locator('#rain[open]')
const button=(key,page=p)=>page.locator('#rain[open] [data-rain="'+key+'"]:visible')
const tap=async(...keys)=>{for(const k of keys)await button(k).tap()}
async function unchanged(){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [key,value] of Object.entries(saved))assert.ok(live[key]===value,key+' changed')
}
async function wake(at){
  await p.clock.setFixedTime(at)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  await room.waitFor()
  await unchanged()
}
async function snap(tag,width=390,height=844){
  if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(FLAT?80:330)
  const layout=await room.evaluate(d=>{
    const off=[]
    for(const el of d.querySelectorAll('[data-rain]')){
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height)continue
      const key=el.dataset.rain,hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      if(r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)off.push(key)
      else if(!el.disabled&&!el.contains(hit))off.push(key+' covered')
      else if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)off.push(key+' clipped')
    }
    return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...off]
  })
  console.log(tag,width,height,layout)
  if(layout.some(n=>!(n<=1)))overflow.push([tag,width,layout])
  await p.screenshot({path:folder+'/'+tag+'-'+width+'.jpg',quality:88})
}
async function sizes(tag){
  for(const [w,h] of FLAT?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]])await snap(tag,w,h)
}

async function enter(){
  await p.goto(url+'#games')
  if(LEGACY){
    await p.locator('[data-road=doors]').tap()
    await p.locator('#doors[open] [data-doors=next]').waitFor()
    await unchanged()
    await p.locator('#doors[open] [data-doors=quit]').tap()
    await p.locator('[data-road=doors]').waitFor()
    build=BUILD
    await p.reload()
  }
  const launch=p.locator('[data-road=rain]')
  await launch.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const rect=await launch.boundingBox()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.y+rect.height<=844&&rect.x+rect.width<=390,'Menu item clipped')
  await p.screenshot({path:folder+'/menu.jpg'})
  await launch.tap()
  await room.waitFor()
  await p.waitForURL(url+'#harvest-before-rain')
  await unchanged()
  await sizes('first')
  const stage=room.locator('canvas')
  assert.equal(await stage.evaluate(c=>!!c.getContext('webgl2')),!FLAT)
  const s=await state()
  assert.deepEqual(s.actions,[])
  assert.equal(s.storm,!FLAT,'Check initial reduced-motion preference')
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/,'Cask opened before 5 a.m.')
}
async function swipe(direction){
  const input=await context.newCDPSession(p)
  const box=await room.locator('canvas').boundingBox()
  const send=(type,f)=>input.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:f==null?[]:[
      {x:box.x+box.width*(.5+(direction==='left'?-.32:.32)*f),y:box.y+box.height*.54,id:1}]
  })
  try{
    await send('Start',0)
    for(const f of [.25,.5,.75,1]){
      await p.waitForTimeout(26)
      await send('Move',f)
    }
    await p.waitForTimeout(75)
    await send('End')
  }finally{await input.detach()}
}
const raw=()=>p.evaluate(k=>localStorage.getItem(k),rainKey)
async function state(){
  const harvest=readRain(await raw())
  assert.ok(harvest,'Harvest could not resume')
  return harvest
}
async function reload(key){
  const snapshot=await raw()
  await p.reload()
  await room.waitFor()
  await button(key).waitFor()
  assert.equal(await raw(),snapshot,'Reload changed harvest before '+key)
  await unchanged()
}

const enabled=key=>room.locator('[data-rain="'+key+'"]:enabled:visible').first().waitFor()
async function pace(storm){
  if((await state()).storm!==storm)await tap('pace')
  assert.equal(await button('pace').getAttribute('aria-pressed'),String(storm))
  assert.equal((await state()).storm,storm)
}
// Every interaction must move one handful exactly once. Keep the next
// button available to real fingers before trying another swipe or a reload.
async function move(key,gesture=false){
  const before=await state()
  assert.ok(!before.storm,'Use this helper for hand sorting only')
  await enabled(key)
  if(gesture==='crate'){
    const c=room.locator('canvas'),box=await c.boundingBox()
    await c.tap({position:{x:box.width*(key==='left'?.17:.83),y:box.height*.62}})
  }else if(gesture)await swipe(key)
  else await tap(key)
  const actions=[...before.actions,key]
  if(actions.length===7)await enabled('next')
  else if(actions.length===15)await enabled('retry')
  else await enabled('left')
  assert.deepEqual((await state()).actions,actions)
}
async function saveAndWake(){
  await pace(false)
  await move('left',true)
  await wake(dawn)
  if(FLAT)await reload('right')
  const q=await context.newPage()
  await q.goto(url+'#harvest-before-rain')
  await button('right',q).waitFor()
  await p.bringToFront()
  await move('right')
  const saved=await raw()
  if(FLAT)await p.waitForTimeout(4800)
  assert.equal(await raw(),saved,'The orchard advanced at the quiet pace')
  await q.bringToFront()
  await button('left',q).tap()
  await q.locator('#rain [role=alert]').waitFor()
  assert.equal(await raw(),saved,'A stale tab spent another handful')
  await q.close()
  await p.bringToFront()
  await wake(dawn+7*86400000)
  await reload('left')
  await pace(false)
  console.log('Swipe, tap, dawn, stale tab, interruption and week away passed')
}
async function summer(share){
  const route=['left','right','right','left','left','right',share?'right':'left']
  const start=(await state()).actions.length
  for(let i=start;i<route.length;i++){
    if(i===6&&share)await sizes('rare')
    await move(route[i],i===3?'crate':i===5&&share)
  }
  const s=await state(),r=s.results[0]
  assert.ok(r.brew)
  assert.equal(r.shared,share)
  assert.equal(r.gold,!share)
  await sizes(share?'promise':'reserve')
  if(FLAT&&share)await reload('next')
  await tap('next')
  await enabled('left')
  const second=await state()
  assert.equal(second.year,1)
  assert.deepEqual(second.left,share?['rare']:[])
  assert.deepEqual(second.actions,[...route,'next'])
  await sizes(share?'gift':'alone')
  return second
}
async function finish(second){
  // Hold the second summer constant. Only Léa's gift should distinguish
  // what the same three handfuls and her four produce on this replay.
  const route=['left','right','left','right','left','right','right']
  for(const [i,dir] of route.entries()){
    await move(dir,i===1?'crate':false)
    if(!i&&second.left.length&&FLAT)await reload('left')
  }
  const s=await state()
  const result=s.results[1]
  assert.ok(result.brew&&result.shared)
  assert.equal(result.gold,!!second.left.length)
  await sizes(second.left.length?'together':'compare')
  await unchanged()
  console.log(s.seed,s.actions.join(','),s.results.map(r=>({brew:r.brew,shared:r.shared,gold:r.gold})))
  return s
}
async function oneSided(){
  await tap('retry')
  await enabled('left')
  // Save the entire first crop for Léa, then keep everything in summer two.
  // Neither overfilling a crate nor missing a release should strand a run.
  for(let i=0;i<7;i++)await move('right','crate')
  await sizes('empty')
  await tap('next')
  await enabled('left')
  for(let i=0;i<7;i++)await move('left','crate')
  const [first,second]=(await state()).results
  assert.equal(first.brew,false)
  assert.ok(first.shared&&second.gold&&!second.shared)
  assert.equal(second.left.length,8)
  await sizes('full')
}
async function storm(){
  await pace(true)
  await tap('left')
  await reload('resume')
  await p.waitForTimeout(4200)
  assert.deepEqual((await state()).actions,['left'],'Rain moved while waiting to resume')
  await sizes('paused')
  await tap('resume')
  await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).caught,rainKey)
  await enabled('resume')
  assert.deepEqual((await state()).actions,['left'],'The first catch spent a handful')
  await sizes('caught')
  if(FLAT)await reload('resume')
  await tap('resume')
  await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).actions.length>=2,rainKey)
  await enabled('resume')
  assert.equal((await state()).actions[1],'miss')
  await sizes('miss')
  await tap('resume')
  await enabled('left')
  await tap('right')
  assert.equal((await state()).actions[2],'right')
  await enabled('quit')
  await tap('quit')
  await room.waitFor({state:'hidden'})
  await p.waitForURL(url+'#games')
  const before=await raw()
  await unchanged()
  await p.locator('[data-road=rain]').tap()
  await room.waitFor()
  await button('resume').waitFor()
  assert.equal(await raw(),before)
  await unchanged()
  console.log('Storm, pause, safety catch, miss, return to Game modes and resume passed')
}
try{
  await enter()
  await saveAndWake()
  const first=await finish(await summer(true))
  if(FLAT)await reload('retry')
  await tap('retry')
  await enabled('left')
  const repeat=await state()
  assert.equal(repeat.seed,first.seed)
  assert.deepEqual(repeat.rows,first.rows)
  assert.deepEqual(repeat.actions,[])
  assert.equal(repeat.storm,false)
  assert.deepEqual(repeat.previous,first.results.map(rainRecord))
  const alt=await finish(await summer(false))
  assert.deepEqual(alt.actions.slice(8),first.actions.slice(8))
  if(FLAT)await oneSided()
  await tap('fresh')
  await enabled('left')
  const newSeason=await state()
  assert.notEqual(newSeason.seed,first.seed)
  assert.deepEqual(newSeason.actions,[])
  assert.equal(newSeason.previous,null)
  await storm()
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Some controls did not fit')
  console.log('Harvest before rain touch replay passed',FLAT?'fallback':'WebGL')
}catch(e){
  console.error(await room.innerText({timeout:1000}).catch(()=>''),await raw().catch(()=>''),errors)
  await p.screenshot({path:folder+'/failed.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
