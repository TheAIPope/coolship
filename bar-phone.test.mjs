// Replay the shipped UI by touch. Serves production artifacts from disk,
// including a real reload across versions. Browser fixtures live only in
// fresh Chromium profiles. No requests leave the test browser.
// BUILD=dist LEGACY=scratch/v38/v37 [FLAT=1] node bar-phone.test.mjs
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
import {actions,newBar,readBar,playBar,backBar,rewindBar,barKey} from './bar-game.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'

const {BUILD='dist',LEGACY,FLAT,QUICK,RUN='',TRACE,PORTABLE}=process.env
const dir='scratch/v38/phone/'+(FLAT?'flat':'gl')+RUN
mkdirSync(dir,{recursive:true})
const site='https://coolship.test/',screen={width:390,height:844}
const sizes=process.env.EXTRA?[[360,640],[390,700],[430,760],[412,915],[667,375],[740,360],[812,375],[390,844]]:FLAT&&!QUICK?[[320,568],[568,320],[844,338],[844,390],[390,664],[390,844]]:[[390,844]]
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
// Use an existing victorious birthday to reach the new generation without
// importing anyone else's chronology into the player's own brewery.
const birthday=['c2','key','c1','c5','serve','c4','c3','serve'].reduce(playPass,newPass(0,3,true))
assert.ok(birthday.won)
const saved={
  [farmKey]:JSON.stringify({game:s,moving:!FLAT}),
  'coolship-second-farm':JSON.stringify({game:sim.newGame(563),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night}),
  [practiceKey]:writePass(birthday),
  [roadKey]:JSON.stringify({...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]})
}

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
let context,p,room,build=BUILD,checked=0
const errors=[],overflow=[],external=[]
async function open(store={},hash='changing-bar'){
  if(context)await context.close()
  context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:FLAT?'reduce':'no-preference'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(FLAT?12000:80000)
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
    if(location.protocol!=='https:'||sessionStorage.barSetup)return
    sessionStorage.barSetup='1'
    for(const [key,value] of Object.entries(store))localStorage.setItem(key,value)
  },store)
  if(!FLAT)await p.addInitScript(()=>{
    window.barDraws=0
    const proto=WebGL2RenderingContext.prototype
    for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const original=proto[method]
      proto[method]=function(...args){
        if(this.canvas.closest('#bar-game'))window.barDraws++
        return original.apply(this,args)
      }
    }
  })
  room=p.locator('#bar-game[open]')
  await p.goto(site+'#'+hash)
}
async function idle(){
  if(FLAT)return
  await p.waitForFunction(()=>window.barDraws>0)
  await p.waitForTimeout(1150)
  const calls=await p.evaluate(()=>window.barDraws)
  await p.waitForTimeout(600)
  assert.equal(await p.evaluate(()=>window.barDraws),calls,'Café drawing at rest')
  console.log('WebGL rendered without idle draws')
}
const button=(id,page=p)=>page.locator('#bar-game[open] [data-bar="'+id+'"]:visible').last()
const phase=(id,page=p)=>page.locator('#bar-game[open][data-phase="'+id+'"]').waitFor()
const raw=(key=barKey)=>p.evaluate(k=>localStorage.getItem(k),key)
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
async function layout(tag,root=room,selector='[data-bar]'){
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
    await p.waitForTimeout(FLAT?70:320)
    const fit=await root.evaluate((d,selector)=>{
      const off=[]
      for(const el of d.querySelectorAll(selector)){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset.bar||el.dataset.pass||el.dataset.road||el.className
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
    await shot(tag+'-'+width+'x'+height)
  }
}
async function reload(view){
  const prior=await raw()
  await p.reload()
  if(view)await phase(view)
  else await room.waitFor()
  assert.equal(await raw(),prior,'Reload changed the café')
}
async function migrate(){
  const birthday=p=>p.locator('#pass-game[open][data-phase=result]')
  if(LEGACY){
    build=LEGACY
    await open(saved,'pass-it-on')
    const old=birthday(p)
    await old.waitFor()
    assert.equal(await old.locator('[data-pass=bar]').count(),0)
    assert.match(await old.innerText(),/Happy birthday/)
    await unchanged()
    await shot('legacy')
    build=BUILD
    await p.reload()
  }else await open(saved,'pass-it-on')
  const current=birthday(p)
  await current.waitFor()
  await layout('birthday',current,'[data-pass]')
  await current.locator('[data-pass=bar]').tap()
  await room.waitFor()
  await unchanged()
  assert.equal(await current.count(),0)
  console.log('Entered from a saved birthday, two farms, taught heir and story untouched')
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
async function swipe(direction,cancel=false){
  const cdp=await context.newCDPSession(p)
  try{
    const r=await room.locator('.bar-stage').boundingBox()
    const move=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,
      touchPoints:f==null?[]:[{x:r.x+r.width*(.5+direction*f*.396),y:r.y+r.height*.596,id:1}]})
    await move('Start',0)
    for(const f of [.15,.35,.65,.9,1]){
      await move('Move',f)
      await p.waitForTimeout(25)
    }
    await move(cancel?'Cancel':'End')
  }finally{await cdp.detach()}
}
async function cancel(){
  const before=await raw()
  for(const [direction,abort] of [[-1,true],[.035,false]]){
    await swipe(direction,abort)
    await p.waitForTimeout(410)
    assert.equal(await raw(),before,'Accidental move on canceled or slight drag')
  }
}
async function resume(){
  const prior=await raw()
  await tap('exit')
  await p.waitForURL(site+'#games')
  const grid=p.locator('#road[open][data-view=modes]')
  await grid.waitFor()
  await layout('games',grid,'[data-road]')
  await grid.locator('[data-road=bar]').tap()
  await room.waitFor()
  assert.equal(await raw(),prior,'Leaving for Games changed the café')
  await unchanged()
}
async function stale(move){
  const tab=await context.newPage()
  try{
    await tab.goto(site+'#changing-bar')
    await tab.locator('#bar-game[open]').waitFor()
    await p.bringToFront()
    await move()
    const after=await raw()
    await tab.bringToFront()
    if(await button('sell',tab).isVisible())await button('sell',tab).tap()
    await phase('stale',tab)
    await button('reload',tab).tap()
    await tab.locator('#bar-game[open]').waitFor()
    assert.equal(await raw(),after,'An older tab replaced the current café')
    console.log('A stale second tab reloaded without replacing the café')
  }finally{await tab.close();await p.bringToFront()}
}

const game=async()=>readBar(await raw())
async function move(action,input='tap'){
  let g=await game()
  if(!g){
    assert.equal(await raw(),null)
    g=newBar()
  }
  const expected=action==='undo'?backBar(g):action==='rewind'?rewindBar(g):playBar(g,action)
  assert.notEqual(expected,g,'Unavailable move '+action+' after '+g.history.join(','))
  if(input==='swipe')await swipe(action==='sell'?-1:1)
  else if(input==='key')await button(action).press('Enter')
  else await tap(action)
  if(g.phase==='play'&&action!=='undo')await p.waitForTimeout(FLAT?60:470)
  const current=await game()
  assert.deepEqual(current,expected,'Unexpected state after '+input+' '+action+' at '+g.history.join(','))
  await phase(current.phase)
  return current
}
async function inspect(){
  if(!await button('hint').isVisible())return
  const before=await raw()
  await tap('hint')
  await layout('advice')
  await tap('hint')
  assert.equal(await raw(),before,'Reading the advice spent a choice')
}

async function sample(tag){
  const before=await raw(),mode=p.locator('#bar-game[open].cb-tasting')
  const head=room.locator('.bar-stage')
  const cask=await head.boundingBox()
  await head.tap({position:{x:cask.width*.51,y:cask.height*.6}})
  await mode.waitFor()
  await layout(tag)
  const words=await room.locator('.cb-body').innerText()
  assert.equal(await raw(),before,'Tasting changed the cask')
  return words
}
let firstSample
async function tasting(){
  const mode=p.locator('#bar-game[open].cb-tasting')
  firstSample=await sample('first-sample')
  await tap('taste')
  await mode.waitFor({state:'hidden'})
  const before=await raw()
  await tap('taste')
  await mode.waitFor()
  assert.equal(await raw(),before,'Reading the forecast saved a move')
  assert.equal(await room.locator('.cb-body').innerText(),firstSample)
  if(FLAT)await reload('play')
  else await tap('taste')
  await mode.waitFor({state:'hidden'})
  console.log('Tasting by cask and button matched without spending a turn')
}
async function returnVisit(){
  await migrate()
  await phase('play')
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  await idle()
  await layout('first')
  await inspect()
  await tasting()
  await cancel()
  await move('sell','swipe')
  await layout('sold-chapel')
  await move('undo')
  assert.deepEqual(await game(),newBar())
  const keep=async()=>{
    await tap('taste')
    await p.locator('#bar-game[open].cb-tasting').waitFor()
    await move('keep','swipe')
    assert.equal(await room.evaluate(d=>d.classList.contains('cb-tasting')),false,'Next cask inherited a sample')
  }
  if(FLAT)await stale(keep)
  else await keep()
  await wake(dawn)
  await layout('kept-chapel')
  await reload('play')
  await resume()
  const win=await finish(perfect,true)
  assert.ok(win.won&&win.perfect)
  await unchanged()
  if(FLAT)await reload('result')
  console.log('Both swipes, cancellation, undo, reload, Games return, #03 aged then shared, won with Fr',win.cash)
  if(FLAT){
    await tap('hint')
    await layout('ledger')
    await tap('hint','family')
    await p.locator('#pass-game[open][data-phase=result] [data-pass=bar]').tap()
    await phase('result')
    assert.deepEqual(await game(),win)
    await tap('next')
    await phase('play')
    assert.equal((await game()).seed,1)
    await layout('new-seed')
    await unchanged()
    await taste()
  }
}
// Generate expected branches with the pure game, then play them in the UI.
// These are legal-path regression checks, not a measure of player skill.
function endings(g,results=[]){
  if(g.phase==='result')results.push(g)
  else for(const a of actions(g))endings(playBar(g,a),results)
  return results
}
const paths=endings(newBar())
const wins=paths.filter(g=>g.won)
const perfect=wins.find(g=>g.perfect&&g.help==='')||wins.find(g=>g.perfect)
const second=wins.find(g=>g.help==='supper'&&g.history.slice(0,3).join(',')==='keep,keep,sell')||
  wins.find(g=>g.help==='supper')||wins[0]
async function finish(ending,full=false){
  let g=await game()
  const start=g.history.length
  assert.deepEqual(ending.history.slice(0,start),g.history)
  console.log('Following',ending.history.join(' '))
  for(const a of ending.history.slice(start)){
    const cask=g.queue[0]
    if(full&&cask?.id===3&&cask.age===3){
      await layout('mature')
      const mature=await sample('mature-sample')
      assert.notEqual(mature,firstSample,'Old Chapel looked unchanged after aging')
    }
    const prev=g
    g=await move(a,full&&a==='share'?'swipe':'tap')
    if(full){
      if(g.phase==='bill'&&prev.phase==='play')await layout('bill-'+(g.year+1))
      if(a==='share'&&cask?.id===3)await layout('shared')
      if(a==='pay'&&g.phase==='play'){
        if(g.year===1)await wake(dawn+7*day)
        await layout('winter-'+(g.year+1))
      }
    }
    if(a==='trade'||a==='supper'){
      await layout(a+'-'+g.year)
      if(FLAT)await reload('bill')
    }
  }
  assert.deepEqual(g,ending)
  await layout(full?'perfect':g.perfect?'recovered':g.chapel==='sold'?'sold-and-won':'won')
  return g
}
async function again(){
  await tap('retry')
  await phase('play')
  assert.deepEqual(await game(),newBar())
}
async function recover(g){
  // Rewind to a winter still worth replaying. Replaying the fourth
  // would be futile after selling every cask, even with money left.
  const target=wins.filter(v=>!g.won||v.perfect)
  const checkpoints=[0,...g.history.flatMap((a,i)=>a==='pay'&&i!==g.history.length-1?[i+1]:[])]
  const count=checkpoints.reverse().find(n=>target.some(v=>g.history.slice(0,n).every((a,i)=>v.history[i]===a)))
  const replay=await move('rewind')
  assert.equal(replay.history.length,count,'Rewind offered an unwinnable or needlessly early winter')
  assert.deepEqual(replay.history,g.history.slice(0,count))
  await reload('play')
  const attainable=target.find(v=>replay.history.every((a,i)=>v.history[i]===a))
  console.log('Recovered',g.won?'ordinary win':'loss','from',1962+replay.year)
  return attainable
}
async function newcomer(){
  await open()
  await phase('play')
  await move('keep','key')
  await move('keep')
  await move('keep')
  await layout('empty-till')
  if(await button('supper').isVisible()){
    const saved=await game()
    assert.ok((await move('supper')).cash>=saved.rent)
    await layout('supper')
    await move('undo')
    assert.deepEqual(await game(),saved)
  }
  const early=await move('pay')
  await layout('closed')
  assert.equal(early.year,0)
  assert.equal(early.won,false)
  await move('rewind')
  await finish(second)
  await again()
  let loss=await game()
  while(loss.phase!=='result')loss=await move(loss.phase==='play'?'sell':'pay')
  assert.equal(loss.won,false)
  assert.equal(loss.shares,0)
  await layout('sold-everything')
  const plan=await recover(loss)
  const win=await finish(plan)
  assert.equal(win.chapel,'sold')
  assert.ok(win.won&&!win.perfect)
  const best=await recover(win)
  const final=await finish(best)
  assert.ok(final.perfect)
  const store=await p.evaluate(()=>({...localStorage}))
  for(const k in saved)assert.ok(!(k in store),k+' created by standalone café')
  console.log('Blank start, keyboard, insufficient rent, kitchen recovery, cash-first loss, alternative win after selling #03')
}
try{
  if(!process.env.NEW_ONLY)await returnVisit()
  if(FLAT&&!QUICK)await newcomer()
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  assert.deepEqual(overflow,[],'All controls should fit')
  console.log('A Changing Bar mobile replay passed',FLAT?'fallback':'WebGL',checked,'layouts')
}catch(e){
  console.error(await room?.innerText({timeout:750}).catch(()=>''),await raw().catch(()=>''),errors)
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
