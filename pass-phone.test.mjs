// Production touch and save replays. The only state fixtures are existing
// saves, the in-game brewery calendar and the device's local wall clock.
// BUILD=dist LEGACY=scratch/v37/v36 [FLAT=1] node pass-phone.test.mjs
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import * as sim from './sim.js'
import * as house from './house.js'
import {passContext,activePass} from './pass-legacy.js'
import {newPass,playPass,readPass,writePass} from './pass-game.js'
import {promise} from './bequests.js'
import {deliver,order} from './regular.js'
import {book} from './rack-shift.js'
import {play} from './rack-players.mjs'
import {lastBottle} from './promise.js'
import {newRoad,roadKey} from './fair.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'

const {BUILD='dist',LEGACY,FLAT,QUICK,RUN='',TRACE}=process.env
const dir='scratch/v37/phone/'+(FLAT?'flat':'gl')+RUN
mkdirSync(dir,{recursive:true})
const site='https://coolship.test/'
const screen={width:390,height:844}
const sizes=FLAT&&!QUICK?[[320,568],[568,320],[844,338],[844,390],[390,664],[390,844]]:[[390,844]]
const practiceKey='coolship-pass-practice',primary='coolship-v1',secondary='coolship-second-farm'
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const familiar='The <heir> & child'
function trained(seasons,heir){
  const s=sim.newGame(8)
  sim.apprentice(s,heir)
  sim.sample(s,4)
  sim.brew(s,[5,6],0)
  house.spend(s,0)
  sim.release(s,{2:60,3:60},familiar)
  sim.layDown(s,{1:20,2:20,3:20},'Little crib')
  while(s.turn<seasons){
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
  house.switchTo(s,2)
  return s
}
const customName='Amélie Van Der Looveren'
const farm=trained(60,'Émile'),locked=trained(59,customName)
locked.barrels[3].name='The Old Orchard at Sunset'
assert.equal(sim.legacy(farm).canPass,true)
assert.equal(sim.legacy(locked).canPass,false)
const night=beginNight(farm.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,dawn-36000000))
assert.ok(predict(night,1,dawn-35999999))
assert.equal(night.waiting.due,dawn)
const saved={
  [primary]:JSON.stringify({game:farm,moving:!FLAT}),
  [secondary]:JSON.stringify({game:locked,moving:!FLAT}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[],overflow=[]
let build=BUILD,checked=0,p,context,room
async function open(store={},hash='pass-it-on'){
  if(context)await context.close()
  context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:FLAT?'reduce':'no-preference'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(FLAT?11000:80000)
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await context.newPage()
  await p.clock.setFixedTime(dawn-1000)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.passSetup)return
    sessionStorage.passSetup='1'
    for(const [key,value] of Object.entries(store))localStorage.setItem(key,value)
  },store)
  if(!FLAT)await p.addInitScript(()=>{
    window.passDraws=0
    const proto=WebGL2RenderingContext.prototype
    for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const original=proto[method]
      proto[method]=function(...args){
        if(this.canvas.closest('#pass-game'))window.passDraws++
        return original.apply(this,args)
      }
    }
  })
  room=p.locator('#pass-game[open]')
  await p.goto(site+'#'+hash)
}
async function idle(){
  if(FLAT)return
  await p.waitForFunction(()=>window.passDraws>0)
  await p.waitForTimeout(1100)
  const calls=await p.evaluate(()=>window.passDraws)
  await p.waitForTimeout(550)
  assert.equal(await p.evaluate(()=>window.passDraws),calls,'Casks drawing at rest')
  console.log('WebGL casks rendered, no idle draw calls')
}
const button=(id,page=p)=>page.locator('#pass-game[open] [data-pass="'+id+'"]:visible').last()
const phase=(id,page=p)=>page.locator('#pass-game[open][data-phase="'+id+'"]').waitFor()
const panel=(id,page=p)=>page.locator('#panel[open] [data-a="'+id+'"]').first().tap()
const raw=(key=practiceKey)=>p.evaluate(k=>localStorage.getItem(k),key)
const readFarm=async(key=primary)=>JSON.parse(await raw(key)).game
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
async function layout(tag){
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
    await p.waitForTimeout(FLAT?60:300)
    const fit=await room.evaluate(d=>{
      const off=[]
      for(const el of d.querySelectorAll('[data-pass]')){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset.pass,hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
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
    const a=await button(start).boundingBox(),b=await room.locator(end).boundingBox()
    const move=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:f==null?[]:[{
      x:(a.x+a.width/2)*(1-f)+(b.x+b.width/2)*f,
      y:(a.y+a.height/2)*(1-f)+(b.y+b.height/2)*f,id:1
    }]})
    await move('Start',0)
    for(const f of [.2,.4,.6,.8,1]){
      await p.waitForTimeout(32)
      await move('Move',f)
    }
    await p.waitForTimeout(35)
    await move(cancel?'Cancel':'End')
    await p.waitForTimeout(120)
  }finally{await cdp.detach()}
}
async function reload(view){
  const prior=await raw()
  await p.reload()
  await phase(view)
  assert.equal(await raw(),prior,'Reload changed the rehearsal')
}
async function migrate(){
  if(LEGACY){
    build=LEGACY
    await open(saved,'brewery')
    await p.locator('#commands nav [data-a="cellar"]').tap()
    await panel('racks')
    assert.equal(await p.locator('#pass-game').count(),0)
    assert.match(await p.locator('#panel').innerText(),/Little crib/)
    await unchanged()
    await shot('legacy')
    build=BUILD
    await p.goto('about:blank')
    await p.goto(site+'#pass-it-on')
  }else await open(saved)
}
async function wake(time){
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  await room.waitFor()
  await unchanged()
}
const family=async(page=p)=>page.locator('#hud [data-a=family]').tap()
const game=async()=>readPass(await raw())
function spot(g,id){
  const at=g.order.indexOf(id)
  assert.ok(at>=0,'Cask '+id+' missing')
  return 'c'+at
}
async function birthday(){
  const before=await game()
  await tap('birthday')
  await phase('teach')
  const first=await game()
  assert.equal(first.birthday,true)
  assert.equal(first.id,before.id)
  assert.equal(first.shared,before.shared)
  assert.notDeepEqual(first.order,before.order)
  assert.match(await room.locator('.po-story').innerText(),/Marie/i)
  await layout('birthday')
  await tap('c'+(first.id-1),'key')
  await phase('hunt')
  assert.match(await room.locator('.po-story').innerText(),/Henri/i)
  const g=await game()
  const other=note=>g.order.find(n=>n!==g.id&&g.after[n]===note)
  const oak=spot(g,g.id),hay=spot(g,other(g.end))
  await tap(oak,hay)
  assert.equal(await button('serve').count(),0,'Birthday reserve given to Victor')
  await layout('wrong-guest')
  await tap('again')
  await reload('hunt')
  assert.equal((await game()).tries,1)
  assert.equal((await game()).birthday,true)
  await tap(hay,spot(g,other(g.shared)),'serve')
  await layout('last-try')
  await tap(spot(g,other(g.start)),oak,'serve')
  await phase('result')
  const result=await game()
  assert.equal(result.tries,3)
  assert.equal(result.won,true)
  assert.ok(result.served.adele.includes(g.id))
  assert.ok(!result.served.victor.includes(g.id))
  await layout('birthday-win')
  if(FLAT)await reload('result')
  await unchanged()
  console.log('Marie passed #03 back to Henri, wrong guest refused, reload then birthday won on the final try')
}
async function practice(){
  await phase('teach')
  await unchanged()
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  await layout('teach')
  await idle()
  await tap('c0','c2')
  const marked=await raw()
  assert.equal((await game()).mark,3)
  await layout('mark')
  if(FLAT)await reload('teach')
  await drag('key','.po-heir',true)
  assert.equal(await raw(),marked,'Pointer cancellation passed the keys')
  await drag('key','.po-heir')
  await phase('hunt')
  await layout('hunt')
  await wake(dawn)
  await tap('c0')
  assert.deepEqual((await game()).pair,[5])
  await layout('one')
  await reload('hunt')
  await tap('c3')
  assert.deepEqual((await game()).pair,[5,6])
  await layout('miss')
  await tap('again','hint')
  assert.equal((await game()).tries,1)
  assert.equal((await game()).hint,true)
  await layout('hint')
  await tap('c0','c1')
  await layout('victor')
  await tap('serve')
  assert.deepEqual((await game()).served.victor,[5,2])
  await layout('empty')
  await wake(dawn+7*86400000)
  if(FLAT)await reload('hunt')
  await tap('c2','c4')
  await layout('classic')
  await tap('serve')
  await phase('result')
  assert.equal((await game()).won,true)
  assert.equal((await game()).kept,false)
  await layout('classic-win')
  if(FLAT)await reload('result')
  await unchanged()
  console.log('Marked #03, cancelled drag and handoff, mismatch, hint, reloads, DST dawn and +7 days, classic win')
  await tap('retry','c1','key')
  await tap('c3','c2')
  await layout('fresh')
  await tap('serve','c0','c1','serve')
  await phase('result')
  assert.equal((await game()).won,true)
  assert.equal((await game()).kept,true)
  await layout('fresh-win')
  await birthday()
  await tap('next')
  await phase('teach')
  const winter=await game()
  assert.equal(winter.round,1)
  assert.ok(!winter.birthday)
  await tap('c2','key')
  const same=winter.order.filter(id=>winter.after[id]===winter.end)
  assert.equal(same.length,2)
  for(let i=1;i<=4;i++){
    await tap(...same.map(id=>spot(winter,id)),'again')
    assert.equal((await game()).tries,i)
  }
  await phase('result')
  assert.equal((await game()).won,false)
  await layout('missed')
  const mirror=FLAT&&await context.newPage()
  if(mirror){
    await mirror.goto(site+'#pass-it-on')
    await phase('result',mirror)
    await p.bringToFront()
  }
  await tap('next','c4')
  const next=await game()
  assert.equal(next.round,2)
  assert.equal(next.mark,5)
  if(mirror){
    await mirror.bringToFront()
    if(await button('retry',mirror).isVisible())await button('retry',mirror).tap()
    await phase('stale',mirror)
    await button('reload',mirror).tap()
    await phase('teach',mirror)
    assert.deepEqual(await game(),next,'A stale rehearsal replaced the new winter')
    await mirror.close()
    await p.bringToFront()
  }
  await layout('next')
  await tap('exit')
  await p.waitForURL(site+'#games')
  await p.locator('[data-road=pass]:visible').tap()
  await p.waitForURL(site+'#pass-it-on')
  await phase('teach')
  assert.deepEqual(await game(),next)
  await unchanged()
  console.log('Reverse-order fresh win kept #03, four mismatches lost, third winter recovered from Games')
}
async function lesson(page=p){
  await family(page)
  await panel('pass-lesson',page)
}
async function real(){
  const draft=await raw()
  await p.goto(site+'#brewery')
  await p.reload()
  await lesson()
  await phase('teach')
  const text=await room.innerText()
  assert.ok(text.includes('Émile'),text)
  assert.equal(await room.locator('marked,heir').count(),0)
  const contextId=passContext(farm,primary).id
  assert.equal(contextId,4)
  await layout('career')
  await tap('c3','key','c1')
  const pendingKey='coolship-pass-lesson-'+primary
  const pending=await raw(pendingKey)
  assert.ok(pending)
  await p.reload()
  await lesson()
  await phase('hunt')
  assert.equal(await raw(pendingKey),pending)
  // For marked cask #04 the current oak is at c2 instead of c4.
  await tap('c0','serve','c2','c4','serve')
  await phase('result')
  assert.equal(await button('birthday').count(),0,'Rehearsal leaked into the family book')
  await layout('career-win')
  await tap('seal')
  await layout('seal')
  await tap('back')
  await phase('result')
  await tap('seal')
  await phase('review')
  await unchanged()
  const tab=FLAT&&await context.newPage()
  if(tab){
    await tab.goto(site+'#brewery')
    await lesson(tab)
    await button('seal',tab).tap()
    await button('confirm',tab).waitFor()
    await p.bringToFront()
  }
  await tap('confirm')
  await phase('taught')
  const taught=await readFarm()
  const lessonWon=passContext(taught,primary).taught
  assert.equal(lessonWon.bonus,60)
  assert.equal(lessonWon.from,'Henri')
  assert.equal(lessonWon.to,'Émile')
  assert.equal(lessonWon.used,null)
  assert.equal(activePass(taught),null,'Lesson leaked to Marie')
  assert.deepEqual(taught.family,farm.family)
  for(const key of ['rackVisit','racks','regular','turn','barrels','lots','releases','cash','rep'])
    assert.deepEqual(taught[key],farm[key],'Sealing changed '+key)
  assert.deepEqual(taught.house.people,farm.house.people)
  await unchanged(primary)
  if(tab){
    await tab.bringToFront()
    if(await button('confirm',tab).isVisible())await button('confirm',tab).tap()
    await tab.locator('#pass-game[open][data-phase="stale"]').waitFor()
    await tab.close()
    await p.bringToFront()
    assert.deepEqual(await readFarm(),taught,'Stale tab changed a lesson')
  }
  await layout('sealed')
  await tap('exit')
  await panel('journal:3')
  await panel('handover')
  await panel('inherit')
  const passed=await readFarm()
  assert.equal(passed.family.generation,2)
  assert.equal(passed.house.active,1)
  assert.equal(passed.house.leader,1)
  assert.equal(activePass(passed).bonus,60)
  assert.deepEqual(passed.rackVisit,farm.rackVisit)
  assert.deepEqual(passed.barrels,farm.barrels)
  assert.deepEqual(passed.house.people[0],farm.house.people[0])
  assert.equal(passed.house.people[1].duty,1)
  await panel('close')
  await p.reload()
  await family()
  await panel('take-seat:0')
  assert.equal((await readFarm()).house.active,0)
  assert.equal(activePass(await readFarm()),null)
  await family()
  await panel('take-seat:1')
  assert.equal((await readFarm()).house.active,1)
  assert.equal(activePass(await readFarm()).bonus,60)
  await unchanged(primary)
  assert.equal(await raw(),draft)
  console.log('Lesson sealed once, old named lot and visiting cases unchanged, real Émile succession and switch back to Henri')
  if(FLAT)await serve()
}
async function serve(){
  await p.locator('#commands [data-a=advance]').tap()
  await panel('next')
  const before=await readFarm()
  await p.goto(site+'#adele')
  await panel('ad-pour:0')
  const slider=p.locator('#ad-slide')
  // Follow only the guest's spoken hints to make an accepted sale.
  for(let i=0;i<12&&await p.locator('[data-a="ad-check"]').isDisabled();i++){
    await panel('ad-help')
    const note=await p.locator('#ad-response').innerText()
    const match=note.match(/for (\d+)\.|toward (\d+)\./)
    assert.ok(match,note)
    if(match[1])await panel('ad-cask:'+Number(match[1]))
    else{
      const left=await p.locator('.ad-pair b').first().innerText()
      await slider.press(left===match[2]?'ArrowLeft':'ArrowRight')
    }
  }
  await panel('ad-check')
  await shot('review')
  assert.deepEqual(await readFarm(),before,'Trial redeemed a lesson')
  await panel('ad-send')
  const sold=await readFarm()
  assert.equal(sold.releases[0].adel.lesson.bonus,60)
  assert.equal(sold.house.passLessons.length,1)
  assert.equal(sold.house.passLessons[0].used,sold.turn)
  assert.equal(sold.cash,before.cash+sold.releases[0].price)
  assert.deepEqual(sold.rackVisit,farm.rackVisit)
  assert.equal(activePass(sold),null)
  await p.reload()
  assert.deepEqual(await readFarm(),sold)
  await unchanged(primary)
  console.log('Adèle’s real order redeemed the lesson once after the keys changed hands')
}
async function taste(){
  const prior=await raw(),sealed=await raw(primary)
  await p.goto(site+'#night-cellar')
  await p.locator('#little-cellar[open][data-mode=ready]').waitFor()
  await p.locator('[data-little=draw]').tap()
  await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
  const reveal=JSON.parse(await raw(bookKey)).active.reveals
  assert.equal(reveal.length,1)
  assert.equal(reveal[0].due,dawn)
  assert.equal(reveal[0].opened,dawn+7*86400000)
  assert.equal(reveal[0].guess,night.waiting.guess)
  await p.reload()
  await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
  assert.deepEqual(JSON.parse(await raw(bookKey)).active.reveals,reveal)
  assert.equal(await raw(primary),sealed)
  assert.equal(await raw(),prior)
  console.log('Real Night Cellar sample tasted one week late, prediction intact across the handover')
}
async function custom(){
  await open({...saved,'coolship-current':secondary},'brewery')
  await family()
  await panel('journal:3')
  assert.equal(await p.locator('#panel [data-a=handover]').count(),0)
  await panel('close')
  await lesson()
  await phase('teach')
  assert.match(await room.innerText(),/Amélie/)
  await layout('apprentice')
  await tap('c3','key','c0','c1','serve','c4','c3')
  await layout('reserve')
  await tap('serve')
  await phase('result')
  assert.equal(await button('birthday').count(),0,'Rehearsal leaked into the family book')
  await layout('inherited')
  await tap('seal')
  await layout('choice')
  await tap('confirm')
  await phase('taught')
  const learned=await readFarm(secondary)
  assert.equal(passContext(learned,secondary).taught.bonus,20)
  assert.equal(sim.legacy(learned).canPass,false)
  assert.equal(learned.turn,59)
  assert.equal(learned.house.people.length,3)
  await tap('exit')
  await panel('journal:3')
  assert.equal(await p.locator('#panel [data-a=handover]').count(),0)
  await panel('close')
  await p.locator('#commands [data-a=advance]').tap()
  await panel('next')
  await family()
  await panel('journal:3')
  await panel('handover')
  await panel('inherit')
  const heir=await readFarm(secondary)
  assert.equal(heir.house.active,3)
  assert.equal(heir.house.people[3].name,customName)
  assert.equal(activePass(heir).bonus,20)
  await unchanged(secondary)
  console.log('Custom apprentice and alternate slot, blocked at 59 seasons and eligible at 60')
}
async function newcomer(){
  await open()
  await phase('teach')
  await button('c2').press('Enter')
  await tap('key','c0','c1','serve','c2','c3','serve')
  await phase('result')
  assert.equal((await game()).kept,true)
  assert.equal(await button('birthday').count(),1,'Reserving #03 after Victor lost the birthday')
  await tap('exit')
  await p.waitForURL(site+'#games')
  const live=await p.evaluate(()=>({...localStorage}))
  for(const key in saved)assert.ok(!(key in live),key+' created by rehearsal')
  await p.goto(site+'#brewery')
  await family()
  await panel('pass-demo')
  await phase('result')
  console.log('First launch without a save, keyboard, rehearsal isolated, Family re-entry')
}
async function menu(){
  // A farm, Last Call and a partial handover each add a shortcut.
  const road=JSON.stringify({...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]})
  const draft=writePass(playPass(newPass(0,3,true),'c1'))
  await open({...saved,[practiceKey]:draft,[roadKey]:road},'games')
  const modes=p.locator('#road[open][data-view=modes]')
  await modes.waitFor()
  for(const key of ['pass','last','farm','walk','night'])await modes.locator('[data-road='+key+']').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.waitForTimeout(80)
    const off=await modes.evaluate(d=>{
      const bad=[]
      for(const el of d.querySelectorAll('[data-road]')){
        const r=el.getBoundingClientRect()
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
        if(r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1||!el.contains(hit))bad.push(el.dataset.road)
      }
      return bad
    })
    checked++
    if(off.length){
      overflow.push(['menu',width,height,off])
      console.log('Layout menu',width,height,off)
    }
    await shot('menu-'+width+'x'+height)
  }
  await modes.locator('[data-road=pass]').tap()
  await phase('teach')
  assert.equal(await raw(),draft)
  assert.match(await room.locator('.po-story').innerText(),/Marie/i)
  assert.equal(await raw(roadKey),road)
  await unchanged()
  console.log('All game shortcuts tested with Last Call, a farm and a saved birthday')
}
try{
  if(process.env.MENU_ONLY)await menu()
  else if(process.env.NEW_ONLY)await newcomer()
  else if(process.env.CUSTOM_ONLY)await custom()
  else{
    if(process.env.FARM_ONLY)await open(saved,'brewery')
    else{
      await migrate()
      await practice()
    }
    await real()
    if(FLAT){
      if(!process.env.FARM_ONLY)await taste()
      await custom()
      await newcomer()
      await menu()
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Controls should fit')
  console.log('Pass It On mobile replay passed',FLAT?'fallback':'WebGL',checked,'layouts')
}catch(e){
  console.error(await room.innerText({timeout:750}).catch(()=>''),await raw().catch(()=>''),errors)
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
