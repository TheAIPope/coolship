// Offline touch replay. FLAT=1 exercises fallback and the small-screen sweep.
// BUILD=dist (default), LEGACY=path/to/v33/dist checks the saved harvest upgrade.
// Only the initial unrelated game saves are fixtures. Serve with real touch events.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame,release} from './sim.js'
import {lastBottle} from './promise.js'
import {newRoad,roadKey} from './fair.js'
import {leaseKey,readLease} from './lease.js'
import {bookKey,beginNight,layDown,predict,drawDawn,seal} from './night-watch.js'
import {readDoors,doorsKey} from './doors.js'
import {rainKey,startRain,sortRain,saveRain} from './rain.js'
import {rushKey,readRush} from './saturday.js'

const {FLAT,BUILD='dist',LEGACY}=process.env
const folder='scratch/v34/phone/'+(FLAT?'flat':'gl')
mkdirSync(folder,{recursive:true})
const url='https://coolship.test/'
const screen={width:390,height:844}
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const farm=newGame(184)
const farmLabel='Frost & <oak> · 1900'
const shelfLabel='Winter & <hops> · 1903'
release(farm,{1:10,2:10,3:10},farmLabel)
assert.equal(farm.releases[0].name,farmLabel)
delete farm.house
delete farm.currency
delete farm.family
const first=dawn-9*86400000
const bottle=beginNight(farm.barrels[1],670,first)
let morning=first
for(const choice of [0,1,0]){
  assert.ok(layDown(bottle,choice,morning))
  morning=bottle.waiting.due
  assert.ok(drawDawn(bottle,morning))
}
assert.ok(seal(bottle,shelfLabel,morning))
const night=beginNight(farm.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,dawn-36000000))
assert.ok(predict(night,1,dawn-35999999))
assert.equal(night.waiting.due,dawn)
const crop=startRain()
crop.storm=false
for(const pick of 'lrrllrrnlrlrlrr')assert.ok(sortRain(crop,{l:'left',r:'right',n:'next'}[pick]))
assert.ok(crop.results[1].gold&&crop.results[1].shared)
const saved={
  'coolship-v1':JSON.stringify({game:farm,moving:false}),
  'coolship-second-farm':JSON.stringify({game:newGame(901),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [roadKey]:JSON.stringify({...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]}),
  [bookKey]:JSON.stringify({rev:4,shelf:[bottle],count:1,active:night}),
  [doorsKey]:JSON.stringify({seed:2095,actions:['send','pour2'],selected:-1,feedback:true,previous:[3,2,1]}),
  [rainKey]:saveRain(crop),
  [leaseKey]:JSON.stringify({seed:1900,actions:['keep','pour:122','pledge:3','share:11'],draft:[1,2],comparison:null})
}
assert.equal(readLease(saved[leaseKey]).s.sunday.kept,'May Bell')
assert.equal(readDoors(saved[doorsKey]).s.tables[1][0].name,'Ella')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[],overflow=[]
let build=LEGACY||BUILD
async function phone(){
  const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:FLAT?'reduce':'no-preference'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(FLAT?16000:60000)
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==url.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  return context
}
const context=await phone()
const p=await context.newPage()
await p.clock.setFixedTime(dawn-1000)
if(process.env.TRACE){
  p.on('console',e=>{if(e.text().startsWith('touch trace'))console.log(e.text())})
  await p.addInitScript(()=>{
    for(const type of ['click','pointerdown','pointerup','pointercancel','touchend'])
      window.addEventListener(type,event=>{
        console.info('touch trace',Math.round(performance.now()),type,
          event.target.closest('[data-rush]')?.dataset.rush||event.target.tagName,
          event.clientX,event.clientY,event.defaultPrevented)
      },true)
  })
}
await p.addInitScript(store=>{
  if(sessionStorage.saturdaySetup)return
  sessionStorage.saturdaySetup='1'
  for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
},saved)
const room=p.locator('#rush[open]')
const button=(key,page=p)=>page.locator('#rush[open] [data-rush="'+key+'"]:visible')
async function tap(...keys){for(const k of keys)await button(k).tap()}
async function unchanged(){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [key,value] of Object.entries(saved))assert.equal(live[key]===value,true,key+' changed')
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
  await p.waitForTimeout(FLAT?80:320)
  const layout=await room.evaluate(d=>{
    const off=[]
    for(const el of d.querySelectorAll('[data-rush]')){
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height)continue
      const key=el.dataset.rush,hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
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
  if(FLAT&&['first','bottles','regulars','coach','exchange','toast'].includes(tag)){
    await snap(tag+'-short',390,664)
    await snap(tag+'-short',844,338)
  }
  for(const [w,h] of FLAT?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]])await snap(tag,w,h)
}

async function enter(){
  await p.goto(url+'#games')
  if(LEGACY){
    await p.locator('[data-road=rain]').tap()
    await p.locator('#rain[open] [data-rain=retry]').waitFor()
    assert.match(await p.locator('#rain').innerText(),/Two summers, one reserve/)
    await unchanged()
    await p.locator('#rain[open] [data-rain=quit]').tap()
    await p.locator('[data-road=rain]').waitFor()
    build=BUILD
    await p.reload()
  }
  const launch=p.locator('[data-road=rush]')
  await launch.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const rect=await launch.boundingBox()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.y+rect.height<=844&&rect.x+rect.width<=390,'Menu item clipped')
  await p.screenshot({path:folder+'/menu.jpg'})
  await launch.tap()
  await room.waitFor()
  await p.waitForURL(url+'#saturday-rush')
  await unchanged()
  await sizes('first')
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/,'Cask opened before 5 a.m.')
}
async function slide(beer,seat,{page=p,cancel=false,label=false}={}){
  const input=await context.newCDPSession(page)
  const box=await page.locator('#rush canvas:visible').boundingBox()
  const tag=label&&await button('beer'+beer,page).boundingBox()
  const start=label?tag.y+tag.height/2:box.y+box.height*.77
  const send=(type,f)=>input.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:f==null?[]:[
      {x:box.x+box.width*(beer+.5+(seat-beer)*f)/3,y:start*(1-f)+(box.y+box.height*.2)*f,id:1}]
  })
  try{
    await send('Start',0)
    for(const f of [.2,.4,.6,.8,1]){
      await page.waitForTimeout(28)
      await send('Move',f)
    }
    await page.waitForTimeout(55)
    await send(cancel?'Cancel':'End')
  }finally{await input.detach()}
}

const raw=(page=p)=>page.evaluate(k=>localStorage.getItem(k),rushKey)
async function state(page=p){
  const rush=readRush(await raw(page))
  assert.ok(rush,'Saturday shift could not resume')
  return rush
}
async function reload(key){
  const snapshot=await raw()
  await p.reload()
  await room.waitFor()
  await button(key).waitFor()
  assert.equal(await raw(),snapshot,'Reload changed the shift before '+key)
  await unchanged()
}
const enabled=(key,page=p)=>page.locator('#rush[open] [data-rush="'+key+'"]:enabled:visible').first().waitFor()
async function sample(name,source){
  await tap('cellar')
  await button('sample0').waitFor()
  const choice=room.locator('[data-rush^=sample]:visible').filter({hasText:name})
  assert.equal(await choice.count(),1,'Missing or duplicated sample '+name)
  assert.equal(await room.locator('oak,hops').count(),0,'Label became markup')
  await choice.tap()
  await enabled('beer2')
  const selected=(await state()).sample
  assert.match(selected.name,name)
  assert.equal(selected.source,source)
  await unchanged()
}
async function archive(){
  const s=await state()
  assert.deepEqual(s.actions,[])
  assert.match(s.sample.name,/Old Chapel/)
  const stage=room.locator('canvas:visible')
  assert.equal(await stage.evaluate(c=>!!c.getContext('webgl2')),!FLAT)
  await tap('cellar')
  await button('sample0').waitFor()
  await sizes('bottles')
  await tap('sample0')
  await enabled('beer2')
  assert.notEqual((await state()).sample.name,s.sample.name)
  await sample(/Frost & <oak>/,'release')
  if(FLAT)await reload('beer2')
  await sizes('sample')
  await sample(/Winter & <hops>/,'shelf')
  await sample(/Old Chapel/,'harvest')
  assert.deepEqual((await state()).sample,s.sample)
}
async function saveAndWake(){
  const before=await state()
  await slide(2,0,{cancel:true})
  assert.deepEqual((await state()).actions,before.actions,'Cancelled slide took a glass')
  await slide(2,0)
  await enabled('beer1')
  const played=await state()
  assert.equal(played.table[0].beer,2)
  assert.equal(played.stock[2],before.stock[2]-1)
  assert.equal(played.actions.length,before.actions.length+1)
  await sizes('served')
  await wake(dawn)
  if(FLAT)await reload('beer1')
  const q=await context.newPage()
  await q.goto(url+'#saturday-rush')
  await enabled('beer1',q)
  await p.bringToFront()
  await tap('beer1')
  assert.equal((await state()).selected,1,'A single tap should select Gold')
  await tap('seat1')
  await enabled('beer0')
  const restored=await state()
  assert.equal(restored.table[1].beer,1)
  const snapshot=await raw()
  await q.bringToFront()
  // The stale tab must not consume a second glass or overwrite the shift.
  await slide(0,1,{page:q})
  await q.locator('#rush [role=alert]:visible').waitFor()
  assert.equal(await raw(),snapshot)
  await q.close()
  await p.bringToFront()
  await wake(dawn+7*86400000)
  await reload('beer0')
  assert.deepEqual((await state()).actions,restored.actions)
  console.log('Cancelled drag, crossing slide, tap, dawn, week away, stale tab and reload passed')
}

// An unrelated new household on the direct route, without any save fixtures.
async function newcomer(){
  const blank=await phone()
  try{
    const page=await blank.newPage()
    await page.goto(url+'#saturday-rush')
    await enabled('beer2',page)
    const first=await state(page)
    assert.equal(first.sample.source,'house')
    assert.equal(first.sample.name,'Red Gate')
    await button('beer2',page).tap()
    await button('seat0',page).tap()
    await enabled('beer1',page)
    const played=await state(page)
    assert.equal(played.table[0].beer,2)
    // A guest-first order should be delivered exactly once. Assistive
    // activation must still work after a touch on the same control.
    await button('seat1',page).tap()
    await button('beer1',page).tap()
    await enabled('beer0',page)
    assert.deepEqual((await state(page)).actions,['02','11'])
    await button('beer0',page).tap()
    assert.equal((await state(page)).selected,0)
    await button('beer0',page).press('Enter')
    assert.equal((await state(page)).selected,-1)
    await button('beer0',page).press('Space')
    await button('seat2',page).press('Enter')
    await enabled('next',page)
    assert.deepEqual((await state(page)).actions,['02','11','20'])
    await button('quit',page).tap()
    await page.waitForURL(url+'#games')
    await page.locator('[data-road=rush]').waitFor()
    const live=await page.evaluate(()=>({...localStorage}))
    for(const k of Object.keys(saved))assert.ok(!(k in live),'A new shift started '+k)
    console.log('Fresh direct link picked Red Gate. Glass-first and guest-first taps, keyboard and return to Game modes passed')
  }finally{await blank.close()}
}

async function give(seat,beer,{drag=false,done=false}={}){
  const before=await state()
  const actions=[...before.actions,''+seat+beer]
  assert.equal(before.table[seat].beer,null)
  assert.ok(before.stock[beer]>0,'Ran out of glass '+beer+' at '+JSON.stringify(before.table))
  await enabled('beer'+beer)
  if(drag)await slide(beer,seat,{label:drag==='label'})
  else await tap('beer'+beer,'seat'+seat)
  if(done)await enabled('next')
  else{
    const available=before.stock.findIndex((n,i)=>n>Number(i===beer))
    await enabled('beer'+available)
  }
  const after=await state()
  assert.deepEqual(after.actions,actions)
  assert.equal(after.stock[beer],before.stock[beer]-1)
  assert.equal(after.table[seat].beer,beer)
}
async function nextRound(){
  const s=await state()
  await tap('next')
  if(s.round===2)await enabled('retry')
  else await room.locator('[data-rush^=beer]:visible:enabled').first().waitFor()
  const advanced=await state()
  assert.deepEqual(advanced.actions,[...s.actions,'next'])
  if(s.round<2)assert.equal(advanced.round,s.round+1)
  return advanced
}
async function regulars(useHint){
  const orders=await nextRound()
  assert.ok(orders.table.every(g=>g.role==='regular'))
  assert.ok(orders.table.every((g,i)=>g.id!==orders.past[0][i].id))
  for(const g of orders.table){
    const previous=orders.past[0].find(x=>x.id===g.id)
    assert.deepEqual(g.likes,[previous.beer])
  }
  await sizes(useHint?'repeat':'regulars')
  if(useHint){
    await tap('peek')
    assert.equal((await state()).actions.at(-1),'peek')
    await sizes('peek')
  }
  const previous=orders.table.map(person=>person.likes[0])
  for(const [i,beer] of previous.entries())await give(i,beer,{drag:i===1,done:i===2})
  return nextRound()
}
async function lastTable(saveForCoach,trade=false){
  const table=await state()
  assert.equal(table.round,2)
  assert.equal(table.table[0].from,table.past[0][0].id)
  assert.equal(table.table[2].role,'coach')
  await sizes(saveForCoach?'coach':'offer')
  const choice=saveForCoach&&!trade?[2,1,0]:[2,0,1]
  for(const [i,beer] of choice.entries())await give(i,beer,{drag:i===2,done:i===2})
  if(trade){
    await enabled('swap')
    await sizes('exchange')
    const before=await state()
    await tap('swap')
    await enabled('next')
    const after=await state()
    assert.deepEqual(after.stock,before.stock)
    assert.deepEqual(after.actions,[...before.actions,'swap'])
    assert.deepEqual(after.table.map(g=>g.beer),[2,1,0])
    assert.equal(after.swapped,2)
    assert.equal(await button('swap').count(),0)
    if(FLAT)await reload('next')
  }
  const finish=await nextRound()
  assert.equal(finish.result.win,saveForCoach)
  assert.equal(finish.result.hits,saveForCoach?9:8)
  assert.equal(finish.result.victor,true)
  assert.equal(finish.result.coach,saveForCoach)
  assert.equal(finish.result.memory,!table.peek)
  await sizes(saveForCoach?'toast':'missed')
  console.log('Coach replay',finish.seed,finish.sample.name,finish.actions.join(','),finish.result)
  await unchanged()
  return finish
}
async function fromHarvest(){
  await tap('quit')
  await p.waitForURL(url+'#games')
  await p.locator('[data-road=rain]').tap()
  const inn=p.locator('#rain [data-rain=inn]')
  await inn.waitFor()
  const menu=await inn.boundingBox()
  assert.ok(menu.y>=0&&menu.y+menu.height<=844,'The harvest result cropped the inn link')
  await p.screenshot({path:folder+'/invitation.jpg'})
  await inn.tap()
  await room.waitFor()
  await p.waitForURL(url+'#saturday-rush')
  await unchanged()
}
try{
  await enter()
  if(FLAT)await fromHarvest()
  await archive()
  await saveAndWake()
  await give(2,0,{drag:'label',done:true})
  await sizes('first-table')
  await regulars(false)
  const first=await lastTable(true)
  if(FLAT)await reload('retry')
  await tap('retry')
  await enabled('beer2')
  const retry=await state()
  assert.equal(retry.seed,first.seed)
  assert.deepEqual(retry.previous,first.result)
  assert.deepEqual(retry.sample,first.sample)
  assert.deepEqual(retry.actions,[])
  for(const [i,beer] of [2,1,0].entries())await give(i,beer,{done:i===2})
  await regulars(false)
  const alt=await lastTable(false)
  assert.deepEqual(alt.actions.slice(0,9),first.actions.slice(0,9))
  assert.equal(alt.result.memory,first.result.memory)
  await tap('retry')
  await enabled('beer2')
  for(const [i,beer] of [2,1,0].entries())await give(i,beer,{done:i===2})
  await regulars(false)
  const rescue=await lastTable(true,true)
  assert.deepEqual(rescue.actions.slice(0,-2),alt.actions.slice(0,-1))
  assert.deepEqual(rescue.result,first.result)
  if(FLAT){
    // With the same nine deliveries as the winning run, the order book
    // should cost only the memory bonus. Serve a real release this time.
    await tap('retry')
    await enabled('beer2')
    await sample(/Frost & <oak>/,'release')
    for(const [i,beer] of [2,1,0].entries())await give(i,beer,{done:i===2})
    await regulars(true)
    const peek=await lastTable(true)
    assert.deepEqual(peek.actions.filter(m=>m!=='peek'),first.actions)
    assert.equal(peek.result.memory,false)
    assert.equal(peek.sample.name,farmLabel)
    await reload('retry')
    assert.equal((await state()).sample.name,farmLabel)
  }
  await tap('fresh')
  await enabled('beer2')
  const next=await state()
  assert.notEqual(next.seed,first.seed)
  assert.deepEqual(next.actions,[])
  await tap('beer1')
  assert.equal((await state()).selected,1,'Failed to select a beer on a fresh shift')
  const pending=await raw()
  await tap('quit')
  await p.waitForURL(url+'#games')
  await p.locator('[data-road=rush]').tap()
  await room.waitFor()
  assert.equal(await raw(),pending)
  await unchanged()
  if(FLAT)await newcomer()
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Some controls did not fit')
  console.log('Saturday Rush touch replay passed',FLAT?'fallback':'WebGL')
}catch(e){
  console.error(await room.innerText({timeout:1000}).catch(()=>''),await raw().catch(()=>''),errors)
  await p.screenshot({path:folder+'/failed.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
