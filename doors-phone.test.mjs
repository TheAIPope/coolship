// Production touch replay for Open Doors. Use FLAT=1 for the fallback and
// the short-screen sweep. BUILD=dist by default. LEGACY can name a v31 build.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame} from './sim.js'
import {lastBottle} from './promise.js'
import {newRoad,roadKey} from './fair.js'
import {leaseKey,readLease} from './lease.js'
import {bookKey,beginNight,layDown,predict} from './night-watch.js'
import {readDoors,doorsKey} from './doors.js'
import {decide,routes} from './doors-players.mjs'

const {FLAT,BUILD='dist',LEGACY}=process.env
const folder='scratch/v32/phone/'+(FLAT?'flat':'gl')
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
  [leaseKey]:JSON.stringify({seed:1900,actions:['keep','pour:122','pledge:3','share:11'],draft:[1,2],comparison:null})
}
assert.equal(readLease(saved[leaseKey]).s.sunday.kept,'May Bell')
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
  if(sessionStorage.doorsSetup)return
  sessionStorage.doorsSetup='1'
  for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
},saved)
const room=p.locator('#doors[open]')
const button=(key,page=p)=>page.locator('#doors[open] [data-doors="'+key+'"]:visible')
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
  if(p.viewportSize().width!==width)await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(FLAT?80:330)
  const layout=await room.evaluate(d=>{
    const off=[]
    for(const el of d.querySelectorAll('[data-doors]')){
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height)continue
      if(r.top< -1||r.left< -1||r.bottom>d.clientHeight+1||r.right>d.clientWidth+1)off.push(el.dataset.doors)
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
    await p.locator('[data-road=lease]').tap()
    await p.locator('#lease[open] .lf-trial').waitFor()
    await unchanged()
    await p.goto(url+'#games')
    await p.locator('[data-road=lease]').waitFor()
    build=BUILD
    await p.reload()
  }
  const launch=p.locator('[data-road=doors]')
  await launch.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const rect=await launch.boundingBox()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.y+rect.height<=844&&rect.x+rect.width<=390,'Menu item clipped')
  await p.screenshot({path:folder+'/menu.jpg'})
  await launch.tap()
  await room.waitFor()
  await p.waitForURL(url+'#open-doors')
  await unchanged()
  await sizes('first')
  const start=await raw()
  await button('plan').last().tap()
  await button('back').waitFor()
  await sizes('plan')
  await tap('back')
  assert.equal(await raw(),start,'Looking at the queue should be free')
  const stage=room.locator('canvas')
  assert.equal(await stage.evaluate(c=>!!c.getContext('webgl2')),!FLAT)
  const box=await stage.boundingBox()
  const select=i=>stage.tap({position:{x:box.width*(i+.5)/3,y:box.height*.48}})
  assert.ok(await button('serve').isDisabled())
  await select(1)
  assert.equal((await state()).selected,1)
  assert.ok(await button('serve').isEnabled())
  await select(0)
  assert.equal((await state()).selected,0)
  await sizes('picked')
}
async function carry(id){
  const driver=await context.newCDPSession(p)
  const box=await room.locator('canvas').boundingBox()
  const guest=await room.locator('.od-guest').boundingBox()
  const x=box.x+(id+.5)*box.width/3,y=box.y+box.height*.52
  const send=(type,point)=>driver.send('Input.dispatchTouchEvent',
    {type:'touch'+type,touchPoints:point?[{...point,id:1}]:[]})
  try{
    await send('Start',{x,y})
    // Model picking a bottle up and setting it down. Releasing it at flick
    // velocity can cause Chromium to swallow the next tap as a scroll stop.
    for(const f of [.2,.5,.8,1]){
      await p.waitForTimeout(32)
      await send('Move',{x:x+(guest.x+guest.width/2-x)*f,y:y+(guest.y+guest.height/2-y)*f})
    }
    await p.waitForTimeout(130)
    await send('End')
  }finally{await driver.detach()}
  await button('next').waitFor()
}
const raw=()=>p.evaluate(k=>localStorage.getItem(k),doorsKey)
async function state(){
  const day=readDoors(await raw())
  assert.ok(day,'The game could not reconstruct this day')
  return day
}
async function reload(key){
  const snapshot=await raw()
  await p.reload()
  await room.waitFor()
  await button(key).waitFor()
  assert.equal(await raw(),snapshot,'Reload changed the day while waiting for '+key)
  await unchanged()
}
async function firstSale(){
  const start=await state()
  assert.deepEqual(start.s.actions,[])
  assert.deepEqual(start.s.stock,[2,2,2])
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/,'Cask opened before 5 a.m.')
  await wake(dawn)
  await reload('serve')
  assert.ok(await button('serve').isEnabled(),'Selected bottle was lost')
  assert.equal((await state()).selected,0)
  const q=await context.newPage()
  await q.goto(url+'#open-doors')
  await button('serve',q).waitFor()
  await p.bringToFront()
  await tap('serve')
  await button('next').waitFor()
  const receipt=await state()
  assert.deepEqual(receipt.s.actions,['pour0'])
  assert.deepEqual(receipt.s.stock,[1,2,2])
  assert.ok(receipt.feedback)
  await sizes('reaction')
  await q.bringToFront()
  await button('send',q).tap()
  await q.locator('#doors [role=alert]').waitFor()
  assert.deepEqual(await state(),receipt,'Stale tab changed the stock')
  await q.close()
  await p.bringToFront()
  await wake(dawn+7*86400000)
  await reload('next')
  await tap('next')
  assert.ok(!(await state()).feedback)
  console.log('Actual tap, 5 a.m., reload, stale tab and a week away passed')
}
async function finish(plan){
  const shared=Array.isArray(plan)
  let game=(await state()).s,stop=0,sent=false,carried=false
  while(!game.result){
    const i=game.actions.length
    assert.ok(i<8,'No ending after six samples and two introductions')
    const move=shared?plan[i]:decide(game,plan)
    if(move==='send')await tap('send')
    else if(!carried){
      await carry(+move.at(-1))
      carried=true
    }
    else await tap('pick'+move.at(-1),'serve')
    const next=(await state()).s
    assert.deepEqual(next.actions,[...game.actions,move])
    await button('next').waitFor()
    if(!sent&&move==='send'){
      sent=true
      assert.deepEqual(game.stock,next.stock)
      await sizes('introduction')
      await reload('next')
    }
    await tap('next')
    assert.ok(!(await state()).feedback,'Next tap after '+move+' did not reach the next guest')
    game=next
    if(!game.result&&game.stop!==stop){
      stop=game.stop
      await snap((shared?'shared':'local')+'-stop-'+stop)
    }
  }
  await button('retry').waitFor()
  await sizes(shared?'shared-result':'local-result')
  console.log('Orders for',game.seed,game.actions.join(','),game.orders,game.result.win)
  await unchanged()
  return game
}
try{
  await enter()
  await firstSale()
  const local=await finish('Local sales')
  await reload('retry')
  await tap('retry')
  const {s:again,previous}=await state()
  assert.equal(local.seed,again.seed)
  assert.deepEqual(previous,local.orders)
  assert.deepEqual(again.actions,[])
  assert.deepEqual(again.stock,[2,2,2])
  const winning=routes(again.seed).shared
  assert.ok(winning.includes('send'))
  const shared=await finish(winning)
  assert.ok(shared.result.win)
  await tap('fresh')
  const {s:fresh,previous:last}=await state()
  assert.notEqual(fresh.seed,local.seed)
  assert.deepEqual(fresh.actions,[])
  assert.equal(last,null)
  await tap('quit')
  await room.waitFor({state:'hidden'})
  await p.waitForURL(url+'#games')
  await p.locator('[data-road=doors]').waitFor()
  await unchanged()
  await p.locator('[data-road=doors]').tap()
  await room.waitFor()
  assert.equal((await state()).s.seed,fresh.seed,'Reopening lost the new tour')
  await unchanged()
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Some controls do not fit')
  console.log('Open Doors touch replay passed',FLAT?'fallback':'WebGL')
}catch(e){
  console.error(await room.innerText({timeout:1000}).catch(()=>''),errors)
  await p.screenshot({path:folder+'/failed.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
