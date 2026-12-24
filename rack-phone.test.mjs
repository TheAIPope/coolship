// Exercise the bottle-room puzzle via real taps, swipes, reloads and the
// seasonal calendar. Only pre-existing saves and wall time are fixtures.
// BUILD=dist LEGACY=scratch/v36/v35 [FLAT=1] node rack-phone.test.mjs
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import * as sim from './sim.js'
import {lastBottle} from './promise.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'

const {FLAT,BUILD='dist',LEGACY}=process.env
const folder='scratch/v36/phone/'+(FLAT?'flat':'gl')+(process.env.RUN||'')
mkdirSync(folder,{recursive:true})
const url='https://coolship.test/'
const farmKey='coolship-v1',otherKey='coolship-second-farm',demo='coolship-rack-rehearsal',draft='coolship-rack-draft-'
const screen={width:390,height:844}
const sizes=FLAT&&!process.env.QUICK?[[320,568],[568,320],[844,338],[844,390],[390,664],[390,844]]:[[390,844]]
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const label='Frost & <oak> · 1900'
function stock(seed,racks){
  const farm=sim.newGame(seed)
  sim.release(farm,{1:10,2:10,3:10},'Old Friend')
  sim.layDown(farm,{1:20,2:20,3:20},label)
  while(sim.storage(farm).slots<racks){
    farm.cash+=4000
    sim.extend(farm)
  }
  return farm
}
const primary=stock(184,1),other=stock(901,3)
const night=beginNight(primary.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,dawn-36000000))
assert.ok(predict(night,1,dawn-35999999))
assert.equal(night.waiting.due,dawn)
const saved={
  [farmKey]:JSON.stringify({game:primary,moving:!FLAT}),
  [otherKey]:JSON.stringify({game:other,moving:!FLAT}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[],overflow=[]
let build=LEGACY||BUILD,checked=0
async function phone(){
  const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:FLAT?'reduce':'no-preference'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(FLAT?10000:60000)
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==url.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  return context
}

let p,context,room
async function open(store={},hash='last-rack'){
  if(context)await context.close()
  context=await phone()
  p=await context.newPage()
  await p.clock.setFixedTime(dawn-1000)
  if(process.env.EVENTS){
    p.on('console',m=>{if(m.text().startsWith('RACK'))console.log(m.text())})
    await p.addInitScript(()=>{
      for(const k of ['pointerdown','pointercancel','pointerup','click','lostpointercapture'])
        window.addEventListener(k,e=>console.info('RACK',Math.round(performance.now()),k,
          e.target.closest?.('[data-rack]')?.dataset.rack||e.target.closest?.('[data-a]')?.dataset.a||e.target.nodeName,
          e.pointerType,e.detail,e.isPrimary,e.clientX,e.clientY),true)
    })
  }
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.rackSetup)return
    sessionStorage.rackSetup='1'
    for(const [key,value] of Object.entries(store))localStorage.setItem(key,value)
  },store)
  if(!FLAT)await p.addInitScript(()=>{
    window.rackDraws=0
    const proto=WebGL2RenderingContext.prototype
    for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const original=proto[method]
      proto[method]=function(...args){
        if(this.canvas.closest('#rack-game'))window.rackDraws++
        return original.apply(this,args)
      }
    }
  })
  room=p.locator('#rack-game[open]')
  await p.goto(url+'#'+hash)
}
async function idle(){
  if(FLAT)return
  await p.waitForFunction(()=>window.rackDraws>0)
  await p.waitForTimeout(650)
  const count=await p.evaluate(()=>window.rackDraws)
  await p.waitForTimeout(530)
  assert.equal(await p.evaluate(()=>window.rackDraws),count,'Rack still drawing at rest')
  console.log('WebGL rack drawn, no idle draw calls')
}
const button=(id,page=p)=>page.locator('#rack-game[open] [data-rack="'+id+'"]:visible').last()
const phase=id=>p.locator('#rack-game[open][data-phase="'+id+'"]').waitFor()
const panel=id=>p.locator('#panel[open] [data-a="'+id+'"]').tap()
const raw=(key=demo)=>p.evaluate(k=>localStorage.getItem(k),key)
const farm=async(key=farmKey)=>JSON.parse(await raw(key)).game
async function tap(...ids){
  for(const id of ids){
    if(process.env.TRACE)console.log('Tap',id)
    await button(id).tap()
  }
}
async function visit(expected,page=p){
  await page.locator('#commands nav [data-a="cellar"]').tap()
  for(const key of ['racks','rack-shift'])await page.locator('#panel[open] [data-a="'+key+'"]').tap()
  await page.locator('#rack-game[open][data-phase="'+expected+'"]').waitFor()
}
async function unchanged(except){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [key,value] of Object.entries(saved))if(key!==except)assert.ok(live[key]===value,key+' changed')
}
async function shot(tag){
  await p.screenshot({path:folder+'/'+tag+'.jpg',quality:88})
}
async function layout(tag){
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
    await p.waitForTimeout(FLAT?70:260)
    const fit=await room.evaluate(d=>{
      const off=[]
      for(const el of d.querySelectorAll('[data-rack]')){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset.rack,hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)off.push(key)
        else if(!el.disabled&&!el.contains(hit))off.push(key+' covered')
        else if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)off.push(key+' clipped')
      }
      return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...off]
    })
    checked++
    if(fit.some(n=>!(n<=1))){
      overflow.push([tag,width,height,fit])
      console.log('Layout',tag,width,height,fit)
    }
    await shot(tag+'-'+width+'x'+height)
  }
}
async function drag(start,end,cancel=false){
  const cdp=await context.newCDPSession(p)
  try{
    const a=await button(start).boundingBox(),b=await button(end).boundingBox()
    const move=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:f==null?[]:[{
      x:(a.x+a.width/2)*(1-f)+(b.x+b.width/2)*f,
      y:(a.y+a.height/2)*(1-f)+(b.y+b.height/2)*f,id:1
    }]})
    await move('Start',0)
    for(const f of [.2,.4,.6,.8,1]){
      await p.waitForTimeout(28)
      await move('Move',f)
    }
    await p.waitForTimeout(35)
    await move(cancel?'Cancel':'End')
    await p.waitForTimeout(Number(process.env.WAIT)||100)
  }finally{await cdp.detach()}
}
async function reload(view,key=demo){
  const before=await raw(key)
  await p.reload()
  if(key===demo)await phase(view)
  else await visit(view)
  assert.ok(await raw(key)===before,key+' changed on reload')
}
async function advance(){
  await p.locator('#commands [data-a="advance"]').tap()
  await panel('next')
}
async function migrate(){
  if(LEGACY){
    await open(saved,'brewery')
    await p.locator('#commands nav [data-a="cellar"]').tap()
    await panel('racks')
    assert.equal(await p.locator('#panel [data-a="rack-shift"]').count(),0)
    assert.ok((await p.locator('#panel').innerText()).includes(label))
    await unchanged()
    await shot('legacy')
    build=BUILD
    // Same origin and same storage, new document and assets.
    await p.goto('about:blank')
    await p.goto(url+'#last-rack')
  }else await open(saved)
}
async function pickup(count,first=false){
  await tap('pickup')
  await phase('pickup')
  if(first)await layout('pickup')
  for(let i=0;i<count;i++){
    await room.locator('button[data-rack^="give"]:enabled').first().tap()
    if(first&&FLAT&&i===1)await reload('pickup')
  }
  await tap('collect')
  await phase('result')
}
async function wake(time){
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  await room.waitFor()
  await unchanged()
}
async function practice(){
  await phase('load')
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  await unchanged()
  await layout('first')
  await idle()
  const start=await raw()
  await drag('next','load0',true)
  assert.equal(await raw(),start,'Cancelled drag spent a crate')
  await drag('next','load0')
  const one=await raw()
  assert.notEqual(one,start,'No move after dragging a crate')
  await tap('undo')
  assert.deepEqual(JSON.parse(await raw()).shift.history,[],'Undo skipped after a drag')
  await tap('load0')
  assert.equal(await raw(),one,'Undo + tap differed from drag')
  await tap('load0','load0')
  await drag('next','park')
  await layout('cart')
  await wake(dawn)
  await reload('load')
  await tap('load1')
  await drag('cart','load1')
  await tap('load1')
  await layout('loaded')
  await tap('book')
  await phase('packed')
  await layout('packed')
  await wake(dawn+7*86400000)
  if(FLAT)await reload('packed')
  await pickup(6,true)
  assert.match(await room.innerText(),/Fr 60\b/)
  await layout('perfect')
  if(FLAT)await reload('result')
  await unchanged()
  console.log('First shift with cart, drag, cancelled drag, undo, 5am and missed week, six cases delivered')
  await tap('retry')
  await phase('load')
  await tap('load0','load0','load0','load1','load1')
  await layout('blocked')
  await tap('load1','book')
  await phase('packed')
  await pickup(5)
  assert.match(await room.innerText(),/Fr 50\b/)
  await layout('late')
  await tap('again')
  await phase('load')
  await layout('again')
  await tap('load1')
  const pending=await raw()
  await tap('exit')
  await p.waitForURL(url+'#games')
  await p.goto(url+'#last-rack')
  await phase('load')
  assert.equal(await raw(),pending,'A new visit erased the second rehearsal')
  await unchanged()
  console.log('Replay without handcart gave 5/6, another wagon saved')
}
async function realFarm(){
  const demoSave=await raw()
  await p.goto(url+'#brewery')
  await p.reload()
  await visit('full')
  assert.ok((await room.innerText()).includes(label))
  assert.equal(await room.locator('oak').count(),0)
  await layout('full')
  await unchanged()
  await tap('practice')
  await phase('load')
  assert.equal(await raw(),demoSave,'Direct and in-farm practice should share rehearsal')
  await tap('exit')
  await unchanged()
  if(!await room.isVisible())await panel('rack-shift')
  await phase('full')
  await tap('expand')
  await phase('buy')
  await layout('buy')
  await unchanged()
  const tab=FLAT&&await context.newPage()
  if(tab){
    await tab.goto(url+'#brewery')
    await visit('full',tab)
    await button('expand',tab).tap()
    await button('buy',tab).waitFor()
    await p.bringToFront()
  }
  await tap('buy')
  await phase('load')
  const paid=await farm()
  assert.equal(paid.racks,2)
  assert.equal(paid.cash,primary.cash-sim.rackCosts[0])
  assert.deepEqual(paid.lots,primary.lots)
  if(tab){
    await tab.bringToFront()
    await tab.locator('#rack-game[open][data-phase="stale"]').waitFor()
    await tab.close()
    await p.bringToFront()
    assert.deepEqual(await farm(),paid,'A stale tab overwrote the purchase')
  }
  await tap('load0','load0','load0','park')
  await reload('load',draft+farmKey)
  await tap('load1','cart','load1','load1','book')
  await phase('packed')
  const full=await farm()
  assert.equal(full.cash,paid.cash)
  assert.deepEqual(full.lots,primary.lots)
  assert.deepEqual(full.barrels,primary.barrels)
  assert.deepEqual(full.rackVisit,{start:1,used:1,stacks:[[2,1,0],[2,1,0]],due:primary.turn+1})
  assert.ok(sim.storage(full).full)
  await layout('spring')
  assert.equal(await room.locator('[data-rack="pickup"]:enabled').count(),0)
  await reload('packed',farmKey)
  await tap('exit')
  await panel('close')
  await advance()
  await visit('packed')
  await tap('pickup','finish','collect')
  await phase('result')
  const settled=await farm()
  assert.equal(settled.turn,primary.turn+1)
  assert.equal(settled.cash,paid.cash-sim.overhead+60)
  assert.deepEqual(settled.lots,primary.lots)
  assert.deepEqual(settled.rackRegulars,[true,true,true])
  assert.equal(settled.rackRuns,1)
  assert.ok(!settled.rackVisit)
  assert.equal(sim.storage(settled).free,1)
  await unchanged(farmKey)
  assert.equal(await raw(),demoSave,'A career shift replaced rehearsal')
  await tap('again')
  await phase('load')
  await layout('regulars')
  await reload('load',farmKey)
  assert.deepEqual(await farm(),settled,'Pickup paid twice')
  console.log('Full legacy house rack, expansion, saved handcart, booked real room, paid once at next season')
  if(FLAT){
    // 312132. The cart holds Victor until Mieke and Léa reach their shelves.
    await tap('load0','load0','park','load0','load1','load1','load1','book')
    await phase('packed')
    await tap('exit')
    await panel('close')
    await advance()
    await advance()
    await visit('packed')
    await pickup(6)
    const repeat=await farm()
    assert.equal(repeat.rackRuns,2)
    assert.equal(repeat.cash,settled.cash-2*sim.overhead+90)
    assert.deepEqual(repeat.lots,primary.lots)
    await unchanged(farmKey)
    console.log('Returning families paid Fr 90 on the second, postponed pickup')
  }
}
async function paidRacks(){
  await open({...saved,'coolship-current':otherKey},FLAT?'brewery':'bottle-room')
  if(FLAT)await visit('load')
  else{
    await p.locator('body.in-bond').waitFor({state:'attached'})
    await p.locator('[data-a=spot-racks]:visible').last().tap()
    await panel('rack-shift')
    await phase('load')
  }
  await layout('already-built')
  await unchanged()
  assert.equal(await room.locator('[data-rack="expand"]:enabled').count(),0,'Sold a fourth rack')
  await tap('load0','load0','load0','load1','load2','load1','book')
  await phase('packed')
  const s=await farm(otherKey)
  assert.equal(s.cash,other.cash)
  assert.deepEqual(s.rackVisit,{start:1,used:2,stacks:[[2,1,0],[1,0],[2],[]],due:other.turn+1})
  assert.ok(sim.storage(s).full)
  assert.deepEqual(s.lots,other.lots)
  await layout('two-bays')
  await unchanged(otherKey)
  if(!FLAT){
    await tap('focus')
    await room.waitFor({state:'hidden'})
    await p.locator('body.in-bond').waitFor({state:'attached'})
    await p.waitForTimeout(1300)
    await shot('walking')
    await p.locator('[data-a=spot-racks]:visible').last().tap()
    await panel('rack-shift')
    await phase('packed')
    assert.deepEqual(await farm(otherKey),s)
  }
  console.log('Two existing free racks used without recharging or moving the house lot')
}
async function newcomer(){
  await open()
  await phase('load')
  await tap('load0','load0','load0','load1','load1','load1')
  await button('undo').press('Enter')
  await tap('undo','undo','park','load1','cart','load1','load1','book')
  await phase('packed')
  await pickup(6)
  await tap('again','load0')
  await layout('regular-favour')
  await tap('favour')
  await reload('load')
  await tap('undo','favour','load0','load0','load1','load1','load1','book')
  await phase('packed')
  await pickup(6)
  await layout('used-favour')
  assert.match(await room.innerText(),/Fr 80\b/)
  await tap('exit')
  await p.waitForURL(url+'#games')
  const live=await p.evaluate(()=>({...localStorage}))
  for(const key in saved)assert.ok(!(key in live),key+' created by rehearsal')
  console.log('Blank newcomer, tap + keyboard undo, 6/6 then Fr 80 with a favour, exit clean')
}
try{
  if(process.env.NEW_ONLY)await newcomer()
  else{
    await migrate()
    await practice()
    await realFarm()
    await paidRacks()
    if(FLAT)await newcomer()
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Some controls did not fit')
  console.log('The Last Rack mobile replay passed',FLAT?'flat':'WebGL',checked,'layouts')
}catch(e){
  console.error(await room.innerText({timeout:950}).catch(()=>''),await raw().catch(()=>''),errors)
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
