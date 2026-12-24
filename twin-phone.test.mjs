// Replay a real legacy build in a disposable phone profile on local production files.
// BASELINE=1 LEGACY=scratch/v46/v45 node twin-phone.test.mjs
// REUSE=1 BUILD=dist RUN=main node twin-phone.test.mjs
// Optional SAFE=1 to rotate with cutouts, QUICK=1 PORTABLE=1 for single file.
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
import {rescueKey,readRescue,readSample,spareEarned,dawnKey as oldDawnKey,glassNotes} from './rescue.js'
import {twinKey,twinDawnKey as sampleKey,readTwin,playTwin,options,outcome,cups,profile,twinGlasses} from './twin.js'
import {valleyKey,readValley,tourSlot} from './valley.js'

const {BUILD='dist',LEGACY='scratch/v46/v45',REUSE,BASELINE,SAFE,QUICK,PORTABLE,RUN='',TRACE}=process.env
const dir='scratch/v46/return'+RUN,fixture='scratch/v46/return-v45.json',site='https://coolship.test/'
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
  await chapter('valley','rescue')
  await sequence('rescue',['look2','roll','go8','go4','go0','go1','go2','rack','share','keep'])
  const win=readRescue(await get(rescueKey))
  assert.ok(spareEarned(win))
  assert.equal(win.lot.name,'The Bridge')
  assert.equal(win.lot.number,31)
  const tag=readSample(await get(oldDawnKey))
  assert.equal(tag.due,dawn)
  assert.equal(tag.choice,null)
  assert.equal(glassNotes(tag).host,'Jan')
  await p.reload()
  await p.locator('#rescue[data-mode=result]').waitFor()
  await preserved()
  await shot('v45-bridge')
  const bridge=await live()
  console.log('v45 saved The Bridge №31, both cafés supplied, spare earned. Old rescue and main tastings due together',tag.run.lot.note)
  // Keep the sealed spare-earned route in the dawn record but change the active rescue.
  await sequence('rescue',['again','look2','roll','go10','go6'])
  await preserved()
  const pending=await live()
  assert.equal(readRescue(pending[rescueKey]).mode,'roll')
  assert.equal(pending[oldDawnKey],bridge[oldDawnKey])
  await open('#valley',family,true)
  await sequence('valley',['rosa','rescue'])
  await sequence('rescue',['look2','roll','go10'])
  await p.reload()
  await p.locator('#rescue[data-mode=roll]').waitFor()
  await preserved()
  const interrupted=await live()
  const active=readRescue(interrupted[rescueKey])
  assert.equal(active.lot.name,'Old Chapel')
  assert.equal(active.cart,10)
  assert.deepEqual(readValley(interrupted[valleyKey]).history,['rosa'])
  await sequence('rescue',['go6','go2','rack','share','keep'])
  await preserved()
  await shot('v45-chapel')
  const borrowed=await live()
  const fast=readRescue(borrowed[rescueKey])
  assert.ok(fast.won&&!spareEarned(fast))
  assert.equal(fast.lot.number,24)
  assert.equal(readSample(borrowed[oldDawnKey]).due,dawn)
  console.log('v45 saved unfinished rescue, interrupted drive and Old Chapel №24 without spare')
  // Visit each legacy appointment without claiming either old glass.
  // The actual upgrade fixture remains the pre-dawn save above.
  await open('#leaking-cask',bridge,true)
  await p.locator('#rescue[open][data-mode=result]').waitFor()
  await wake(dawn)
  await chapter('rescue','taste')
  await p.locator('#rescue[open][data-mode=dawn]').waitFor()
  await preserved()
  await p.goto(site+'#night-cellar')
  await p.locator('#little-cellar[open][data-mode=ready]').waitFor()
  await preserved()
  console.log('Both unclaimed v45 appointments open at 5 am')
  const records={bridge,borrowed,interrupted,pending,linked}
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}

const room=(page=p)=>page.locator('#twins[open]')
const btn=(a,page=p)=>room(page).locator('[data-twin="'+a+'"]:visible')
const mode=(m,page=p)=>page.locator('#twins[open][data-mode="'+m+'"]').waitFor()
const tap=async(a,page=p)=>{
  if(TRACE)console.log('tap',a)
  if(!await btn(a,page).count())console.log('Waiting for',a,'in',await room(page).innerText())
  await btn(a,page).last().tap()
}
const getSample=async()=>JSON.parse(await get(sampleKey))
const checkSample=async expected=>assert.deepEqual(await getSample(),expected,'Twin sample changed')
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
        const id=b.dataset.twin||b.dataset.rescue||b.className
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
    if(width===390&&height===844&&await root.getAttribute('data-render')==='still'&&await root.locator('canvas').count()){
      const visible=await root.locator('canvas').first().evaluate(async canvas=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const w=canvas.width,h=canvas.height
        if(!w||!h)return false
        const context=canvas.getContext('2d')
        if(!context)return true
        const data=context.getImageData(0,0,w,h).data
        const shades=new Set()
        for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7)shades.add(data[4*(x+w*y)])
        return shades.size>10
      })
      if(!visible)fit.push('empty twins canvas')
    }
    layouts++
    if(fit.length){bad.push([name,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(name+'-'+width+'x'+height)
  }
}
async function rehearse(snapshot){
  const raw=await get(twinKey)
  await p.goto(site+'#night-rehearsal')
  const step=a=>p.locator('#little-cellar[open] [data-little="'+a+'"]:visible').last().tap()
  for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read'])await step(a)
  await step('seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#two-barrels')
  await room().waitFor()
  assert.equal(await get(twinKey),raw,'Rehearsal changed the twins')
  await checkSample(snapshot)
  console.log('Three rehearsals left the twins, new tag and old appointments alone')
}
async function wake(time){
  const raw=await get(twinKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  if(time>=dawn)await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  assert.equal(await get(twinKey),raw)
  await preserved()
}
async function drawNight(snapshot){
  const raw=await get(twinKey)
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
  await p.goto(site+'#two-barrels')
  await room().waitFor()
  assert.equal(await get(twinKey),raw,'A normal night draw changed the twins')
  await checkSample(snapshot)
  console.log('Second-generation farm drew exactly once the following week and kept its original prediction')
}
async function read(){
  const g=readTwin(await get(twinKey))
  assert.ok(g,'No playable twins')
  return g
}
async function reload(){
  const g=await read(),raw=await get(twinKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(twinKey),raw,'Reload changed the active twins')
  await preserved()
  return g
}
async function act(a){
  const before=await read()
  const expected=playTwin(before,a)
  assert.notEqual(expected,before,'Illegal plan '+a+' at '+before.history)
  await tap(a)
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
    await tab.goto(site+'#two-barrels')
    await mode('fill',tab)
    await p.bringToFront()
    await act('fill')
    const raw=await get(twinKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('mark',tab)
    assert.equal(await get(twinKey),raw,'Stale tab replaced active twins')
  }finally{await tab.close();await p.bringToFront()}
  console.log('Parallel tab catches up to the same brew')
}
// Find short legal decisions by the production rules, then send real taps.
// Full balance and strategy sweeps live in twin-players.mjs.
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
      if(['undo','again','new','empty'].includes(a))continue
      const n=playTwin(g,a)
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

async function split(){
  const g=await read()
  if(g.mode==='fill')await act('fill')
  if((await read()).mode==='mark')await run(['stamp','stamp','age'])
  await run(['taste1','taste0'])
  return read()
}
async function winter(g){
  assert.ok(g.age===2||g.age===3)
  const every=[0,1].filter(i=>i!==g.sold).map(i=>'taste'+i)
  return run(every)
}
async function strategy(plan,age,win=true){
  let g=await winter(await act(plan))
  if(age===3)g=await winter(await act('age'))
  g=await act('bench')
  const finish=solve(g,h=>h.won===win)
  assert.ok(finish,'No playable '+(win?'win':'miss')+' for '+plan+' year '+age)
  const result=await run(finish)
  console.log('Strategy',plan,age,finish.join(' '),result.won)
  return result
}
async function drawRescue(snapshot){
  const raw=await get(twinKey)
  await p.goto(site+'#leaking-cask')
  await chapter('rescue','taste')
  await p.locator('#rescue[data-mode=dawn]').waitFor()
  const tag=readSample(storage[oldDawnKey])
  assert.equal(tag.choice,null)
  assert.equal(tag.due,dawn)
  const {answer}=glassNotes(tag)
  await chapter('rescue','glass'+answer)
  storage[oldDawnKey]=await get(oldDawnKey)
  const now=readSample(storage[oldDawnKey])
  assert.equal(now.choice,answer)
  assert.deepEqual(now.run,tag.run)
  await chapter('rescue','back')
  await p.reload()
  await chapter('rescue','twins')
  await room().waitFor()
  await preserved()
  assert.equal(await get(twinKey),raw,'Rescue draw changed the split')
  await checkSample(snapshot)
  console.log('v45 rescue drew its original glass separately')
}
async function dawnVisit(sample){
  await wake(dawn)
  await layout('due')
  assert.ok(await btn('taste').count())
  await checkSample(sample)
  await wake(week)
  await reload()
  await drawNight(sample)
  await drawRescue(sample)
  await tap('taste')
  await mode('dawn')
  await layout('morning')
  await checkSample(sample)
  const {answer,original,trial}=twinGlasses(sample)
  assert.notDeepEqual(original,trial)
  const panel=await ctx.newPage()
  try{
    await panel.clock.setFixedTime(week)
    await panel.goto(site+'#two-barrels')
    await tap('taste',panel)
    await mode('dawn',panel)
    await p.bringToFront()
    await tap('glass'+answer)
    await panel.bringToFront()
    const other=btn('glass'+(1-answer),panel)
    if(await other.count()&&await other.first().isEnabled())await other.first().tap()
    await p.bringToFront()
  }finally{await panel.close()}
  const tasted=await getSample()
  assert.equal(tasted.choice,answer)
  await layout('tasted')
  await preserved()
  await tap('back')
  await reload()
  await tap('taste')
  await mode('dawn')
  await checkSample(tasted)
  assert.deepEqual(tasted.run,sample.run)
  await tap('back')
  await preserved()
  console.log('Missed week preserved both runs. A second tab could not replace the chosen glass')
  return tasted
}
async function inherited({bridge,linked}){
  await open('#leaking-cask',bridge)
  const original=readRescue(bridge[rescueKey])
  await p.locator('#rescue[open][data-mode=result]').waitFor()
  await layout('rescue',p.locator('#rescue[open]'))
  assert.equal(await get(twinKey),null)
  await chapter('rescue','twins')
  await mode('fill')
  const start=await read()
  assert.deepEqual(start.lot,original.lot)
  assert.equal(start.spare,true)
  await layout('fill')
  await tap('exit')
  await p.locator('#rescue[open][data-mode=result]').waitFor()
  await chapter('rescue','exit')
  await chapter('valley','tour')
  await p.locator('#doors[data-view=reaction]').waitFor()
  assert.equal(await get(linked),bridge[linked])
  await chapter('doors','quit')
  await chapter('valley','rescue')
  await chapter('rescue','twins')
  await mode('fill')
  await preserved()
  await courtesy()
  await layout('mark')
  await act('stamp')
  await reload()
  await layout('marked')
  await act('stamp')
  await layout('hold')
  await act('age')
  await layout('first')
  await act('taste0')
  await layout('taste')
  await reload()
  const first=await act('taste1')
  await layout('bill')
  const next=await act('jan1')
  await layout('second')
  await reload()
  await winter(next)
  await layout('decide')
  const aged=await act('age')
  await layout('third')
  await winter(aged)
  await layout('last')
  const bench=await act('bench')
  await layout('bench')
  await act('a')
  await layout('one')
  await reload()
  await act('empty')
  const recipe=solve(bench,h=>h.won)
  assert.ok(recipe,'No winning year 3 after loan')
  await run(recipe.slice(0,-1))
  await layout('four')
  const won=await act('serve')
  assert.ok(won.won)
  await layout('result')
  await reload()
  console.log('From v45',first.lot.name,first.lot.number,'with spare via Jan, year 3',recipe.join(' '))
  await tap('keep')
  const sample=await getSample()
  assert.equal(sample.sealed,dawn-1000)
  assert.equal(sample.due,dawn)
  assert.equal(sample.choice,null)
  assert.equal(await btn('taste').count(),0)
  await layout('sealed')
  await rehearse(sample)
  await reload()
  await act('again')
  await split()
  const sold=await strategy('sell1',3,false)
  assert.equal(sold.sold,1)
  await layout('sold')
  await act('again')
  await split()
  await winter(await act('jan0'))
  const guestBench=await act('bench')
  assert.equal(cups(guestBench)[0].max,3)
  const shared=await run(['a','a','a','b','serve'])
  assert.ok(shared.won)
  console.log('First cask sent to Jan returned with a third measure because of the spare. 3+1 worked')
  await layout('spare')
  assert.equal(await btn('keep').count(),0,'A pending sample must not be replaced on retry')
  await checkSample(sample)
  await act('new')
  await checkSample(sample)
  const firstSample=await dawnVisit(sample)
  await split()
  const nextRecipe=solve(await read(),h=>h.won)
  assert.ok(nextRecipe)
  await run(nextRecipe)
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#two-barrels')
    await mode('result',tab)
    await tap('taste',tab)
    await mode('dawn',tab)
    await p.bringToFront()
    await checkSample(firstSample)
    await tap('keep')
    const sample=await getSample()
    assert.equal(sample.choice,null)
    assert.equal(sample.due,week+86400000)
    await tab.bringToFront()
    await tab.waitForTimeout(180)
    assert.equal(await btn('glass1',tab).count(),0,'The next day’s glass is visible early in a stale tab')
    await checkSample(sample)
    await preserved()
  }finally{await tab.close();await p.bringToFront()}
  console.log('Next tasting remained hidden in a tab with yesterday’s glasses open')
}
async function swapping({borrowed,pending,interrupted}){
  await open('#two-barrels',interrupted)
  await mode('fill')
  assert.equal((await read()).lot.name,'Old Chapel')
  assert.equal((await read()).spare,false)
  await split()
  await layout('no-spare')
  const raw=await get(twinKey)
  await tap('exit')
  await p.locator('#rescue[open][data-mode=roll]').waitFor()
  await preserved()
  await open('#two-barrels',{...pending,[twinKey]:raw})
  delete storage[twinKey]
  await mode('bill')
  assert.equal(await get(twinKey),raw,'Changed lot silently replaced the aging brew')
  await layout('changed')
  await tap('fresh')
  await mode('confirm')
  await layout('confirm')
  await tap('cancel')
  await mode('bill')
  assert.equal(await get(twinKey),raw)
  await tap('fresh')
  await tap('switch')
  await mode('fill')
  assert.deepEqual((await read()).lot,readRescue(pending[rescueKey]).lot)
  assert.equal((await read()).spare,true,'Lost spare earned in stored rescue tasting')
  await reload()
  console.log('Interrupted v45 rescue, changed vintage kept until approved, spare inherited from saved tasting')
  const start=Date.parse('2027-03-13T22:00:00-05:00')
  await open('#leaking-cask',borrowed,false,start)
  await chapter('rescue','twins')
  await mode('fill')
  assert.equal((await read()).spare,false)
  await split()
  await winter(await act('jan0'))
  const plain=await act('bench')
  assert.equal(cups(plain)[0].max,2)
  await run(['a','a'])
  assert.ok(!await btn('a').count()||!await btn('a').first().isEnabled(),'No-spare save should be out of first cask')
  await run(['b','b','serve'])
  await act('again')
  await split()
  await strategy('credit',3)
  await layout('credit')
  await tap('keep')
  const tag=await getSample()
  assert.equal(tag.sealed,start)
  assert.equal(tag.due,dawn)
  await reload()
  await wake(dawn-1000)
  assert.equal(await btn('taste').count(),0)
  await wake(dawn)
  await tap('taste')
  await mode('dawn')
  const other=1-twinGlasses(tag).answer
  await tap('glass'+other)
  await layout('alternative')
  const tasted=await getSample()
  assert.equal(tasted.choice,other)
  await tap('back')
  await reload()
  await checkSample(tasted)
  console.log('Spring change, no spare, other tasting choice kept')
}


async function lateSpare({borrowed}){
  await open('#two-barrels',borrowed)
  await mode('fill')
  const first=await split()
  assert.ok(!first.spare)
  const parked=await get(twinKey)
  const cask=await ctx.newPage()
  try{
    await cask.clock.setFixedTime(dawn-1000)
    await cask.goto(site+'#leaking-cask')
    for(const a of ['again','look2','roll','go8','go4','go0','go1','go2','rack','share'])await chapter('rescue',a,cask)
    const run=readRescue(await get(rescueKey))
    assert.deepEqual(run.lot,first.lot)
    assert.ok(spareEarned(run))
    storage[rescueKey]=await get(rescueKey)
    await p.bringToFront()
  }finally{await cask.close()}
  await p.reload()
  await mode('bill')
  assert.equal(await get(twinKey),parked,'A newly earned spare replaced a parked brew')
  await preserved()
  assert.ok(await btn('fresh').count(),'No way to bring a late spare into the same vintage')
  await tap('fresh')
  await mode('confirm')
  await layout('late-spare')
  await tap('cancel')
  assert.equal(await get(twinKey),parked)
  await tap('fresh')
  await tap('switch')
  await mode('fill')
  const now=await reload()
  assert.deepEqual(now.lot,first.lot)
  assert.equal(now.spare,true)
  console.log('Same vintage acquired spare in a second tab. Claire kept the original brew until confirmation')
  await tap('exit')
  await sequence('rescue',['again','look2','roll','go10','go6','go2','rack','share'])
  storage[rescueKey]=await get(rescueKey)
  assert.ok(!spareEarned(readRescue(storage[rescueKey])))
  await chapter('rescue','twins')
  await mode('fill')
  assert.equal((await reload()).spare,true)
  console.log('A later quick rescue did not take away Jan’s spare in a brew already started')
}
async function direct(){
  await open('#two-barrels')
  await mode('fill')
  assert.equal((await read()).lot.name,'Old Chapel')
  await split()
  const fail=solve(await read(),h=>!h.won&&h.sold===1&&h.age===3)
  assert.ok(fail)
  const g=await run(fail)
  assert.equal(g.won,false)
  await reload()
  await act('undo')
  await act('serve')
  await act('again')
  await split()
  assert.deepEqual((await read()).marks,g.marks)
  await reload()
  const picked=solve(await read(),h=>h.won&&h.sold===0&&h.age===3&&outcome(h).favourite)
  assert.ok(picked)
  const result=await run(picked)
  assert.ok(result.won)
  console.log('Kept',profile(result,1,1).note,'became',profile(result,1).note,'a favourite')
  await reload()
  const autumn=Date.parse('2027-11-07T05:00:00-05:00')
  await p.clock.setFixedTime(Date.parse('2027-11-06T22:00:00-04:00'))
  await tap('keep')
  assert.equal((await getSample()).due,autumn)
  for(const hour of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
    await p.clock.setFixedTime(Date.parse('2027-11-07T'+hour))
    await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
    await reload()
    assert.equal(!!await btn('taste').count(),hour.startsWith('05:00:00'))
    assert.equal((await getSample()).choice,null)
  }
  await tap('taste')
  await mode('dawn')
  await tap('glass0')
  assert.equal((await getSample()).choice,0)
  console.log('November clocks repeated 01:30 twice. The sample opened only at 05:00')
  const store=await live()
  for(const k of [...Object.keys(family),barKey,quietKey,shiftKey,runKey,rosaKey,lostKey,valleyKey,rescueKey,oldDawnKey])assert.ok(!(k in store),'Direct play created '+k)
  console.log('Direct failed after selling, undid, retried to win, left older chapters unstarted',fail.join(' '),picked.join(' '))
  await open('#two-barrels',sold())
  await mode('fill')
  assert.equal((await read()).lot.name,'The Bridge')
  await reload()
  for(const k of [valleyKey,rosaKey,lostKey,rescueKey,oldDawnKey])assert.equal(await get(k),null)
  console.log('The Bridge after selling Old Chapel without starting Valley, Sunday, mystery or rescue')
}
async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open('#two-barrels')
  await mode('fill')
  const g=await read()
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:twinKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('fill')
  assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
  const plan=solve(g,h=>h.won)
  assert.ok(plan)
  const choose=a=>btn(a).last().press('Enter')
  for(const a of plan)await choose(a)
  await mode('result')
  assert.equal(await get(twinKey),broken)
  await choose('undo')
  await mode('bench')
  await choose('serve')
  await mode('result')
  if(await btn('keep').count()&&await btn('keep').first().isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(twinKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#rescue[open]').waitFor()
  console.log('Full keyboard path, unsaved state, quota failure, undo, repeat and Escape')
}
async function replay(records){
  const tests={inherited,swapping,lateSpare,direct,storageFailure}
  for(const key of process.env.CASE?.split(',')||Object.keys(tests)){
    console.log('Run',key)
    await tests[key](records)
  }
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
