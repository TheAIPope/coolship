// Offline, touch-only upgrade checks for The Leaking Cask. A v44 production
// build actually writes the earlier café, route and linked tour saves.
// BUILD=dist LEGACY=scratch/v45/v44 node rescue-phone.test.mjs
// BASELINE=1 records those fixtures. REUSE=1 uses a previously tested baseline.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newGame,apprentice,brew,sample,release,advance,succeed} from './sim.js'
import {lastBottle} from './promise.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'
import {newPass,playPass,practiceKey,writePass} from './pass-game.js'
import {newBar,playBar,writeBar,barKey} from './bar-game.js'
import {quietKey,keepsake,sunday,visit} from './quiet-years.js'
import {shiftKey,startShift,work,writeShift} from './bottling.js'
import {lostKey,readLost} from './lost-blend.js'
import {rosaKey,readRosa} from './rosa.js'
import {doorsKey,readDoors} from './doors.js'
import {playRun,newRun,runKey,writeRun} from './bottle-run.js'
import {rescueKey,newRescue,readRescue,options,playRescue,dawnKey as sampleKey,glassNotes} from './rescue.js'
import {valleyKey,readValley,tourSlot} from './valley.js'

const {BUILD='dist',LEGACY='scratch/v45/v44',REUSE,BASELINE,SAFE,QUICK,PORTABLE,RUN='',TRACE}=process.env
const dir='scratch/v45/return'+RUN,fixture='scratch/v45/return-v44.json',site='https://coolship.test/'
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),week=dawn+7*86400000
const viewport={width:390,height:844}
const sizes=QUICK?[[390,844]]:SAFE?[[844,338],[390,664],[844,390],[390,844]]:
  [[320,568],[568,320],[667,375],[844,338],[360,640],[844,390],[390,844]]
const game=newGame(8)
apprentice(game,'Émile')
sample(game,4)
brew(game,[5,6],0)
release(game,{2:60,3:60},'My family reserve')
while(game.turn<60){advance(game);if(game.turn===8)sample(game,4)}
succeed(game)
assert.equal(game.family.generation,2)
game.barrels[3].name='The fourth oak'
const night=beginNight(game.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,night.started))
assert.ok(predict(night,1,night.started+1))
assert.equal(night.waiting.due,dawn)
const practice=['c2','key','c1','c5','serve','c4','c3','serve'].reduce(playPass,newPass(0,3,true))
assert.ok(practice.won)
const standalone=JSON.stringify({seed:2095,actions:['pour0','send'],selected:-1,feedback:true,previous:[1,4,2]})
assert.ok(readDoors(standalone)?.feedback)
const family={
  [doorsKey]:standalone,'coolship-v1':JSON.stringify({game,moving:false}),
  'coolship-second-farm':JSON.stringify({game:newGame(659),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [practiceKey]:writePass(practice),[bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night})
}
function sold(){
  const bar=['sell','sell','sell','pay','keep','pay','keep','sell','trade','pay','share','sell','pay'].reduce(playBar,newBar())
  const tour=['open','cellar','jump','step','step','step','step','step','step','serve','next','jump','more','more','test','finish']
    .reduce((q,a)=>visit(q,a),sunday(0,keepsake(bar)))
  assert.equal(tour.bottle.id,4)
  const van=playRun(newRun(0,4),'cafe')
  let shift=startShift({label:4,route:0,jan:false})
  for(const ms of [2900,2630,2450])shift=work(work(work(shift,'set'),'pour',ms),'cork')
  shift=work(shift,'give')
  assert.equal(shift.phase,'result')
  return {...family,[runKey]:writeRun(van),[barKey]:writeBar(bar),[quietKey]:JSON.stringify(tour),[shiftKey]:writeShift(shift)}
}
const chrome=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
let ctx,p,storage,edges,layouts=0
const errors=[],bad=[],offsite=[]
const get=k=>p.evaluate(k=>localStorage.getItem(k),k)
const live=()=>p.evaluate(()=>({...localStorage}))
const shot=tag=>p.screenshot({path:dir+'/'+tag+'.jpg',quality:91})
async function preserved(){
  const current=await live()
  for(const [k,v] of Object.entries(storage))assert.ok(current[k]===v,k+' changed')
}
async function open(hash,store={},old=false,time=dawn-1000){
  if(ctx)await ctx.close()
  storage={...store}
  ctx=await chrome.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(PORTABLE?60000:30000)
  ctx.on('weberror',e=>{errors.push(e.error().message);console.log(e.error().stack?.slice(0,500))})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&!old&&r.request().resourceType()==='document')
      return r.fulfill({path:process.env.STANDALONE||'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&!old||u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname)){
      offsite.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:(old?LEGACY:BUILD)+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  if(SAFE)edges=await ctx.newCDPSession(p)
  await p.clock.setFixedTime(time)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.loaded)return
    sessionStorage.loaded='1'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  await p.goto(site+hash)
}
const chapter=(name,a,page=p)=>page.locator('dialog[open] [data-'+name+'="'+a+'"]:visible').last().tap()
async function sequence(name,steps){for(const a of steps)await chapter(name,a)}
async function baseline(){
  if(REUSE)return JSON.parse(readFileSync(fixture,'utf8'))
  await open('#lost-blend',sold(),true)
  for(const pour of ['abbb','aabb']){
    if(pour==='aabb')await chapter('lost','again')
    await sequence('lost',['sample','go3','read','knock','sample','bench',...pour,'serve'])
    await p.locator('#lost-blend[data-phase=result]').waitFor()
  }
  assert.equal(readLost(await get(lostKey)).guests,3)
  await chapter('lost','rosa')
  await sequence('rosa',['jeanne','jan','next','return','jeanne','house','jan','next','return','jeanne','young','elise'])
  const sunday=readRosa(await get(rosaKey))
  assert.ok(sunday.won)
  assert.equal(sunday.lot.name,'The Bridge')
  assert.equal(sunday.lot.number,31)
  await chapter('rosa','valley')
  await sequence('valley','rosa orchard next rosa cellar next jan rosa'.split(' '))
  const route=readValley(await get(valleyKey))
  assert.ok(route.won&&route.taught&&route.fruit)
  assert.deepEqual(route.origin.lot,sunday.lot)
  await chapter('valley','tour')
  await sequence('doors',['pick0','serve'])
  await p.locator('#doors[data-view=reaction]').waitFor()
  const linked=tourSlot(route)
  assert.deepEqual(JSON.parse(await get(linked)).actions,['pour0'])
  await p.reload()
  await p.locator('#doors[data-view=reaction]').waitFor()
  await chapter('doors','quit')
  await p.locator('#valley[data-phase=result]').waitFor()
  await preserved()
  await shot('v44-bridge')
  const finished=await live()
  console.log('v44 saved Sunday, won drive and paused tour',route.origin.lot)
  await open('#valley',family,true)
  await chapter('valley','rosa')
  await p.reload()
  await p.locator('#valley[data-phase=detour]').waitFor()
  const old=readValley(await get(valleyKey))
  assert.deepEqual(old.history,['rosa'])
  assert.equal(old.origin.lot.name,'Old Chapel')
  await preserved()
  await shot('v44-old')
  const interrupted=await live()
  console.log('v44 interrupted drive',old.origin.lot)
  const records={finished,interrupted,linked}
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}


const room=(page=p)=>page.locator('#rescue[open]')
const btn=(a,page=p)=>room(page).locator('[data-rescue="'+a+'"]:visible')
const mode=(m,page=p)=>page.locator('#rescue[open][data-mode="'+m+'"]').waitFor()
const tap=async(a,page=p)=>{
  if(TRACE)console.log('tap',a)
  await btn(a,page).last().tap()
}
const getSample=async()=>JSON.parse(await get(sampleKey))
const checkSample=async expected=>assert.deepEqual(await getSample(),expected,'Rescue sample changed')
let tag=''
async function layout(name,root=room()){
  await p.evaluate(()=>document.fonts.ready)
  const copy=await root.innerText()
  assert.doesNotMatch(copy,/undefined|NaN|\bnull\b/)
  if(TRACE)console.log(name,copy.replaceAll('\n',' | '))
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const insets=!edges?{top:0,bottom:0,left:0,right:0}:width>height?
      {top:0,bottom:21,left:47,right:47}:{top:47,bottom:34,left:0,right:0}
    if(edges)await edges.send('Emulation.setSafeAreaInsetsOverride',{insets})
    await p.waitForTimeout(70)
    const fit=await root.evaluate((el,i)=>{
      const off=[]
      if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
        off.push('dialog overflow '+(el.scrollHeight-el.clientHeight)+' px')
      for(const b of el.querySelectorAll('button')){
        const r=b.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const id=b.dataset.rescue||b.dataset.valley||b.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top<i.top-1||r.left<i.left-1||r.right>innerWidth+1-i.right||r.bottom>innerHeight+1-i.bottom)
          off.push(id+' offscreen')
        else if(!b.disabled&&!b.contains(hit))off.push(id+' covered')
        else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)off.push(id+' clipped')
      }
      return off
    },insets)
    // Rotating with a modal guide or tasting open clears the render
    // target. The inert view still needs a frame at the new size.
    if(width===390&&height===844&&await root.getAttribute('data-render')==='still'){
      const visible=await root.locator('canvas').evaluate(async canvas=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const w=canvas.width,h=canvas.height
        if(!w||!h)return false
        const data=canvas.getContext('2d').getImageData(0,0,w,h).data
        const shades=new Set()
        for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7)shades.add(data[4*(x+w*y)])
        return shades.size>10
      })
      if(!visible)fit.push('empty cellar canvas')
    }
    layouts++
    if(fit.length){bad.push([tag+name,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(tag+name+'-'+width+'x'+height)
  }
}
async function rehearse(snapshot){
  const raw=await get(rescueKey)
  await p.goto(site+'#night-rehearsal')
  const step=a=>p.locator('#little-cellar[open] [data-little="'+a+'"]:visible').last().tap()
  for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read'])await step(a)
  await step('seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#leaking-cask')
  await room().waitFor()
  assert.equal(await get(rescueKey),raw,'Rehearsal changed the rescue')
  await checkSample(snapshot)
  console.log('Three rehearsals left the rescue, new tag and old appointments alone')
}
async function wake(time){
  const raw=await get(rescueKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  assert.equal(await get(rescueKey),raw)
  await preserved()
}
async function drawNight(snapshot){
  const raw=await get(rescueKey)
  await p.goto(site+'#night-cellar')
  const nightMode=id=>p.locator('#little-cellar[open][data-mode='+id+']').waitFor()
  await nightMode('ready')
  await p.locator('[data-little=draw]').tap()
  await nightMode('reading')
  storage[bookKey]=await get(bookKey)
  const opened=JSON.parse(storage[bookKey]).active.reveals
  assert.equal(opened.length,1)
  assert.equal(opened[0].due,dawn)
  assert.equal(opened[0].opened,week)
  assert.equal(opened[0].guess,night.waiting.guess)
  await p.reload()
  await nightMode('reading')
  await preserved()
  await p.goto(site+'#leaking-cask')
  await room().waitFor()
  assert.equal(await get(rescueKey),raw,'A normal night draw changed the rescue')
  await checkSample(snapshot)
  console.log('Second-generation farm drew exactly once the following week and kept its original prediction')
}
async function read(){
  const g=readRescue(await get(rescueKey))
  assert.ok(g,'No playable rescue')
  return g
}
async function reload(){
  const g=await read(),raw=await get(rescueKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(rescueKey),raw,'Reload changed the active rescue')
  await preserved()
  return g
}
async function act(a){
  const before=await read()
  const expected=playRescue(before,a)
  assert.notEqual(expected,before,'Illegal plan '+a+' at '+before.history)
  await tap(a==='find'?'look'+before.leak:a)
  await mode(expected.mode)
  const now=await read()
  assert.deepEqual(now,expected,'Wrong result after tapping '+a)
  await preserved()
  return now
}
async function courtesy(){
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(dawn-1000)
    await tab.goto(site+'#leaking-cask')
    await mode('search',tab)
    await p.bringToFront()
    await act('find')
    const raw=await get(rescueKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('plan',tab)
    assert.equal(await get(rescueKey),raw,'Stale tab replaced active rescue')
  }finally{await tab.close();await p.bringToFront()}
  console.log('Parallel tab catches up to the same leak')
}
// Find short legal decisions by the production rules, then send real taps.
// Full balance and strategy sweeps live in rescue-players.mjs.
function solve(initial,accept){
  const frontier=[[initial,[]]],seen=new Set()
  for(let i=0;i<frontier.length&&i<50000;i++){
    const [g,path]=frontier[i]
    if(g.mode==='result'){
      if(accept(g))return path
      continue
    }
    const id=JSON.stringify({...g,history:null})
    if(seen.has(id))continue
    seen.add(id)
    for(const a of options(g)){
      if(['undo','again','new'].includes(a))continue
      const n=playRescue(g,a)
      if(n!==g)frontier.push([n,[...path,a]])
    }
  }
  return null
}
async function run(plan){
  let g=await read()
  for(const a of plan)g=await act(a)
  return g
}
async function previous({finished,linked}){
  await open('#valley',finished)
  await p.locator('#valley[open][data-phase=result]').waitFor()
  await layout('invite',p.locator('#valley[open]'))
  assert.equal(await get(rescueKey),null)
  await chapter('valley','rescue')
  await mode('search')
  const start=await read()
  const vintage=readValley(finished[valleyKey]).origin.lot
  assert.deepEqual(start.lot,vintage)
  await layout('search')
  await tap('look'+start.other)
  await layout('second')
  await tap('exit')
  await p.locator('#valley[open][data-phase=result]').waitFor()
  await chapter('valley','tour')
  await p.locator('#doors[data-view=reaction]').waitFor()
  assert.equal(await get(linked),finished[linked])
  await chapter('doors','quit')
  await chapter('valley','rescue')
  await mode('search')
  await preserved()
  await courtesy()
  await layout('plan')
  await reload()
  await act('roll')
  await layout('roll')
  await tap('rules')
  await layout('guide')
  await tap('back')
  await mode('roll')
  const actions=solve(await read(),h=>h.won)
  assert.ok(actions,'Cannot save both households from the inherited route')
  let moved=false
  for(const a of actions){
    const g=await act(a)
    if(!moved&&a.startsWith('go')){
      moved=true
      await reload()
      await layout('moved')
    }
    if(a==='patch'||a.startsWith('lift'))await layout('helper')
    if(g.mode==='roll'&&g.cart===g.leak)await layout('ready')
    if(a==='rack')await layout('share')
  }
  assert.ok(moved)
  assert.ok((await read()).won)
  await layout('won')
  await reload()
  console.log('v44 linked tour, restored after reload on the winning route',actions.join(' '))
  await tap('keep')
  const sample=await getSample()
  assert.ok(sample,'Missing rescue tag')
  assert.equal(sample.sealed,dawn-1000)
  assert.equal(sample.due,dawn)
  assert.equal(sample.choice,null)
  assert.equal(await btn('taste').count(),0)
  await layout('sealed')
  await rehearse(sample)
  await reload()
  // Shortest route vs protecting both casks while Jan fetches a spare.
  await act('again')
  const kinder=solve(await read(),g=>g.won&&g.patched&&!g.helper)
  const second=await run(kinder)
  assert.ok(second.litres<sample.run.litres)
  await layout('detour')
  assert.equal(await btn('keep').count(),0,'A pending sample must not be replaced on retry')
  await checkSample(sample)
  console.log('Earlier arrival',sample.run.litres,'L. Detour saved both with',second.litres,'L and a free helper',kinder.join(' '))
  await act('new')
  await checkSample(sample)
  await wake(dawn)
  await layout('on-time')
  assert.ok(await btn('taste').count())
  await checkSample(sample)
  await wake(week)
  await reload()
  await drawNight(sample)
  await tap('taste')
  await mode('dawn')
  await layout('waiting')
  await checkSample(sample)
  const notes=glassNotes(sample)
  assert.doesNotMatch(await room().locator('.rc-talk').innerText(),new RegExp(vintage.note))
  await tap('recall')
  assert.match(await btn('recall').innerText(),new RegExp(vintage.note))
  await checkSample(sample)
  await tap('recall')
  assert.doesNotMatch(await btn('recall').innerText(),new RegExp(vintage.note))
  // Two responsive tabs can offer the same guessing glass. The second
  // should either hide its buttons or decline a late conflicting tap.
  const panel=await ctx.newPage()
  try{
    await panel.clock.setFixedTime(week)
    await panel.goto(site+'#leaking-cask')
    await tap('taste',panel)
    await mode('dawn',panel)
    await p.bringToFront()
    await tap('glass'+notes.answer)
    await panel.bringToFront()
    const other=btn('glass'+(1-notes.answer),panel)
    if(await other.count()&&await other.first().isEnabled())await other.first().tap()
    await p.bringToFront()
  }finally{await panel.close()}

  const tasted=await getSample()
  assert.equal(tasted.choice,notes.answer)
  await layout('tasted')
  await preserved()
  await tap('back')
  await reload()
  await tap('taste')
  await mode('dawn')
  await checkSample(tasted)
  assert.deepEqual(tasted.run,sample.run)
  const inProgress=await read()
  await tap('invite')
  await mode('confirm')
  await layout('invited')
  await tap('cancel')
  assert.deepEqual(await read(),inProgress)
  if(!await btn('invite').count())await tap('taste')
  await tap('invite')
  await tap('switch')
  await mode('search')
  const bonus=await reload()
  assert.equal(bonus.trip,notes.trip)
  assert.deepEqual(bonus.lot,vintage)
  const next=solve(bonus,h=>h.won)
  assert.ok(next)
  await act('find')
  await act('roll')
  await layout('bonus')
  for(const a of next.slice(2)){
    await act(a)
    if(a.startsWith('lift')||a==='patch')await layout('lifted')
  }
  await layout('bonus-won')
  await reload()
  await checkSample(tasted)
  await preserved()
  console.log(notes.host,'bonus board',notes.trip,next.join(' '))
  // Keep a prior tasting open elsewhere while a newly won rescue lays
  // down tomorrow's sample. No unrevealed glass may appear early.
  const oldWindow=await ctx.newPage()
  try{
    await oldWindow.clock.setFixedTime(week)
    await oldWindow.goto(site+'#leaking-cask')
    await tap('taste',oldWindow)
    await mode('dawn',oldWindow)
    await p.bringToFront()
    await tap('keep')
    const nextSample=await getSample()
    assert.equal(nextSample.choice,null)
    assert.ok(nextSample.due>week)
    await oldWindow.bringToFront()
    await oldWindow.waitForTimeout(140)
    const visible=await btn('glass0',oldWindow).count()
    if(visible)console.log('Morning leaked in old tab',await room(oldWindow).innerText())
    assert.equal(visible,0,'Tomorrow’s tasting shown before dawn in old tab')
    await checkSample(nextSample)
  }finally{await oldWindow.close();await p.bringToFront()}
  await preserved()
  console.log('Second sample waits for the next morning across both tabs')


  console.log('Return after seven missed days, first tasting saved, old and new casks untouched')
}
async function changing({finished,interrupted}){
  await open('#leaking-cask',interrupted)
  await mode('search')
  assert.deepEqual((await read()).lot,readValley(interrupted[valleyKey]).origin.lot)
  await act('find')
  await act('roll')
  const raw=await get(rescueKey)
  await tap('exit')
  await p.locator('#valley[open][data-phase=detour]').waitFor()
  await preserved()
  await open('#leaking-cask',{...finished,[rescueKey]:raw})
  delete storage[rescueKey]
  await mode('roll')
  assert.equal(await get(rescueKey),raw,'Changed lot silently replaced the cart')
  await layout('changed')
  await tap('fresh')
  await mode('confirm')
  await layout('confirm')
  await tap('cancel')
  await mode('roll')
  assert.equal(await get(rescueKey),raw)
  await tap('fresh')
  await tap('switch')
  await mode('search')
  assert.deepEqual((await read()).lot,readValley(finished[valleyKey]).origin.lot)
  await reload()
  console.log('Active v44 trip stayed interrupted. Cart switched only with consent')
}
async function direct(){
  await open('#leaking-cask')
  await mode('search')
  assert.equal((await read()).lot.name,'Old Chapel')
  await act('find')
  await act('roll')
  const start=await read()
  const failed=solve(start,h=>!h.won)
  assert.ok(failed,'No losing route')
  const g=await run(failed)
  assert.equal(g.won,false)
  await layout('loss')
  await reload()
  await act('undo')
  await act(failed.at(-1))
  await act('again')
  await reload()
  const timeout=solve(await read(),h=>!h.saved)
  assert.ok(timeout)
  await run(timeout)
  await layout('late')
  await reload()
  const undo=await act('undo')
  assert.equal(undo.mode,'roll')
  await act(timeout.at(-1))
  await act('again')
  const store=await live()
  for(const k of [...Object.keys(family),barKey,quietKey,shiftKey,runKey,rosaKey,lostKey,valleyKey])assert.ok(!(k in store),'Direct play created '+k)
  console.log('Direct route lost, undid, retried and left older chapters unstarted',failed.join(' '))
  const invitation=solve(await read(),h=>h.won&&glassNotes({run:h}).host==='Jan')
  assert.ok(invitation)
  await run(invitation)
  await tap('keep')
  const sample=await getSample()
  assert.equal(sample.due,dawn)
  await p.clock.setFixedTime(dawn)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await tap('taste')
  await mode('dawn')
  const notes=glassNotes(sample)
  assert.equal(notes.host,'Jan')
  await tap('glass'+(1-notes.answer))
  await layout('other')
  const tasted=await getSample()
  assert.equal(tasted.choice,1-notes.answer)
  await tap('back')
  await reload()
  await checkSample(tasted)
  console.log('Direct split for Jan and a missed guess survived reload')

  await open('#leaking-cask',sold())
  await mode('search')
  assert.equal((await read()).lot.name,'The Bridge')
  await reload()
  for(const k of [valleyKey,rosaKey,lostKey])assert.equal(await get(k),null)
  console.log('The Bridge after selling Old Chapel without starting Valley, Sunday or mystery')
}
async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open('#leaking-cask')
  const lot=(await read()).lot
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:rescueKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('search')
  const unsaved=()=>room().innerText()
  assert.match(await unsaved(),/unsaved|not saved|this tab/i)
  const g=newRescue(lot)
  const plan=solve(g,h=>h.won)
  const choose=a=>btn(a==='find'?'look'+g.leak:a).last().press('Enter')
  for(const a of plan)await choose(a)
  await mode('result')
  assert.equal(await get(rescueKey),broken)
  await choose('undo')
  await mode('share')
  await choose('share')
  await mode('result')
  if(await btn('keep').count()&&await btn('keep').first().isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(rescueKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#valley[open]').waitFor()
  console.log('Full keyboard rescue, unsaved state, quota failure, undo, repeat and Escape')
}
async function winter(){
  // Replay the opening detour with one changed 10 L measure. Both
  // routes unlock their host's dawn challenge with the first crate gone.
  for(const [host,split,trip,cleared,route] of [
    ['Jan',[],7,4,[4,0,1,2]],['Rosa',['more'],6,2,[4,0,1,2,3]]
  ]){
    await open('#leaking-cask')
    await mode('search')
    const end=await run(['find','roll','go8','go4','go0','go1','go2','rack',...split,'share'])
    assert.ok(end.won&&end.patched&&!end.helper&&end.litres===150)
    await layout('home-'+host)
    await tap('keep')
    const sample=await getSample()
    assert.equal(sample.due,dawn)
    assert.equal(glassNotes(sample).host,host)
    await p.clock.setFixedTime(week)
    await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
    await tap('taste')
    await tap('recall')
    assert.match(await btn('recall').innerText(),/White currant/)
    await layout('memory-'+host)
    await tap('glass'+glassNotes(sample).answer)
    await tap('invite')
    await tap('switch')
    await mode('search')
    const bonus=await reload()
    assert.ok(bonus.spare&&!bonus.blocks.includes(cleared))
    assert.equal(bonus.trip,trip)
    await run(['find','roll'])
    assert.equal(await btn('lift'+cleared).count(),0)
    await layout('help-'+host)
    const win=await run([...route.map(k=>'go'+k),'rack','share'])
    assert.ok(win.won&&win.patched&&!win.helper)
    await act('again')
    assert.deepEqual(await read(),bonus)
    console.log(host,'cleared',cleared,'after a missed week, replayed a winter win with another spare')
  }
}
async function replay(records){
  const paths={PREVIOUS:previous,CHANGING:changing,DIRECT:direct,STORAGE:storageFailure,WINTER:winter}
  const only=Object.keys(paths).filter(k=>process.env[k+'_ONLY'])
  for(tag of only.length?only:Object.keys(paths))await paths[tag](records)
}

try{
  const records=await baseline()
  if(!BASELINE)await replay(records)
  assert.deepEqual(errors,[])
  assert.deepEqual(offsite,[])
  assert.deepEqual(bad,[])
  if(!BASELINE)console.log('Passed',layouts,'layout checks')
}catch(e){
  console.log(await p.locator('dialog[open]').last().innerText({timeout:700}).catch(()=>''))
  if(p)await shot('failure').catch(()=>{})
  throw e
}finally{await chrome.close()}
