// Touch-only phone replays. Real v43 software writes both the mystery and the café outcome.
// A disposable Chromium profile serves each build from disk without a server.
// BUILD=dist LEGACY=scratch/v44/v43 node valley-phone.test.mjs
// Set SAFE=1 for simulated insets or PORTABLE=1 for the single-file copy.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newGame,apprentice,brew,sample,release,advance,succeed} from './sim.js'
import {lastBottle} from './promise.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'
import {newPass,playPass,practiceKey,writePass} from './pass-game.js'
import {newBar,playBar,writeBar,barKey} from './bar-game.js'
import {quietKey,labels,keepsake,sunday,visit} from './quiet-years.js'
import {shiftKey,startShift,work,writeShift} from './bottling.js'
import {lostKey,readLost,recipe,taste} from './lost-blend.js'
import {rosaKey,readRosa,playRosa} from './rosa.js'
import {doorsKey,readDoors} from './doors.js'
import {newRun,playRun,runKey,writeRun} from './bottle-run.js'
import {newValley,inherit,options,playValley,readValley,valleyKey as key,tourSlot,target} from './valley.js'

const {BUILD='dist',LEGACY='scratch/v44/v43',PORTABLE,QUICK,SAFE,TRACE,RUN='',BASELINE}=process.env
const dir='scratch/v44/return'+RUN,site='https://coolship.test/'
mkdirSync(dir,{recursive:true})
const viewport={width:390,height:844}
const sizes=QUICK?[[390,844]]:SAFE?[[844,338],[390,664],[844,390],[390,844]]:
  [[320,568],[568,320],[667,375],[844,338],[360,640],[844,390],[390,844]]
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),later=dawn+7*86400000

// Same family as in lost-phone, with an heir, a second farm, the earlier
// handover, and a prediction due through the spring DST change.
const s=newGame(8)
apprentice(s,'Émile')
sample(s,4)
brew(s,[5,6],0)
release(s,{2:60,3:60},'My family reserve')
while(s.turn<60){
  advance(s)
  if(s.turn===8)sample(s,4)
}
succeed(s)
assert.equal(s.family.generation,2)
s.barrels[3].name='The fourth oak'
const night=beginNight(s.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,night.started))
assert.ok(predict(night,1,night.started+1))
assert.equal(night.waiting.due,dawn)
const practice=['c2','key','c1','c5','serve','c4','c3','serve'].reduce(playPass,newPass(0,3,true))
assert.ok(practice.won)
// A preexisting standalone 1997 tour has its own guest and previous orders.
const tour97=JSON.stringify({seed:2095,actions:['pour0','send'],selected:-1,feedback:true,previous:[1,4,2]})
assert.ok(readDoors(tour97)?.feedback)
const family={
  [doorsKey]:tour97,
  'coolship-v1':JSON.stringify({game:s,moving:false}),
  'coolship-second-farm':JSON.stringify({game:newGame(659),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [practiceKey]:writePass(practice),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night})
}
function legacy(label){
  // Sell Old Chapel in the earlier café for The Bridge, keep it otherwise.
  const bar=(label===3?['keep','sell','sell','pay','keep','sell','trade','pay','share','sell','pay','sell','pay']:
    ['sell','sell','sell','pay','keep','pay','keep','sell','trade','pay','share','sell','pay']).reduce(playBar,newBar())
  const tour=['open','cellar','jump','step','step','step','step','step','step','serve','next','jump','more','more','test','finish']
    .reduce((q,a)=>visit(q,a),sunday(0,keepsake(bar)))
  assert.equal(tour.phase,'result')
  assert.equal(tour.bottle.id,label)
  const van=playRun(newRun(0,label),'cafe')
  assert.deepEqual(van.history,['cafe'])
  let shift=startShift({label,route:0,jan:false})
  for(const ms of [2900,2630,2450])shift=work(work(work(shift,'set'),'pour',ms),'cork')
  shift=work(shift,label===3?'keep':'give')
  assert.equal(shift.phase,'result')
  return {...family,[runKey]:writeRun(van),[barKey]:writeBar(bar),[quietKey]:JSON.stringify(tour),[shiftKey]:writeShift(shift)}
}

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
let ctx,p,storage,oldBuild,edges,layouts=0,path=''
const errors=[],bad=[],offsite=[]
const get=k=>p.evaluate(k=>localStorage.getItem(k),k)
const lost=a=>p.locator('#lost-blend [data-lost="'+a+'"]:visible')
const mystery=()=>p.locator('#lost-blend[open]')
const cafe=()=>p.locator('#rosas[open]')
const rosa=a=>cafe().locator('[data-rosa="'+a+'"]:visible')
const room=(page=p)=>page.locator('#valley[open]')
const btn=(a,page=p)=>room(page).locator('[data-valley="'+a+'"]:visible')
const phase=(name,page=p)=>page.locator('#valley[open][data-phase="'+name+'"]').waitFor()
async function tap(a,page=p){
  if(TRACE)console.log(a)
  await btn(a,page).tap()
}
async function open(store={},legacyBuild=false){
  if(ctx)await ctx.close()
  oldBuild=legacyBuild
  storage={...store}
  ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(PORTABLE?60000:35000)
  ctx.on('weberror',e=>{errors.push(e.error().message);console.log(e.error().stack?.slice(0,500))})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&!oldBuild&&r.request().resourceType()==='document')
      return r.fulfill({path:process.env.STANDALONE||'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&!oldBuild||u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname)){
      offsite.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:(oldBuild?LEGACY:BUILD)+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  if(SAFE)edges=await ctx.newCDPSession(p)
  await p.clock.setFixedTime(dawn-1000)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.madeVillage)return
    sessionStorage.madeVillage='1'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  await p.goto(site+(oldBuild?'#lost-blend':'#valley'))
}
async function preserved(){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [k,v] of Object.entries(storage))assert.ok(v===live[k],k+' changed')
}
const shot=tag=>p.screenshot({path:dir+'/'+path+tag+'.jpg',quality:91})
async function layout(tag,root=room()){
  await p.evaluate(()=>document.fonts.ready)
  const words=await root.innerText()
  assert.doesNotMatch(words,/undefined|NaN|\bnull\b/)
  if(TRACE)console.log(tag,words.replaceAll('\n',' | '))
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const insets=!edges?{top:0,bottom:0,left:0,right:0}:width>height?
      {top:0,bottom:21,left:47,right:47}:{top:47,bottom:34,left:0,right:0}
    if(edges)await edges.send('Emulation.setSafeAreaInsetsOverride',{insets})
    await p.waitForTimeout(45)
    const fit=await root.evaluate((el,i)=>{
      const off=[]
      if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
        off.push('dialog overflow '+(el.scrollHeight-el.clientHeight)+'px')
      for(const b of el.querySelectorAll('button')){
        const r=b.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const id=b.dataset.valley||b.dataset.rosa||b.dataset.doors||b.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top<i.top-1||r.left<i.left-1||r.right>innerWidth+1-i.right||r.bottom>innerHeight+1-i.bottom)
          off.push(id+' offscreen')
        else if(!b.disabled&&!b.contains(hit))off.push(id+' covered')
        else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)off.push(id+' clipped')
      }
      return off
    },insets)
    layouts++
    if(fit.length){bad.push([path+tag,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(tag+'-'+width+'x'+height)
  }
}
// At 04:59:59 in this fixture the original uses one part of 17 and
// three of 31 in both vintages. One misread clue produces an alternate
// guest's favourite for The Bridge and a missed service for Old Chapel.
async function previous(label,bookings){
  await open(legacy(label),true)
  await mystery().waitFor()
  const winner=async(partner,pours)=>{
    for(const a of ['sample','go'+partner,'read','knock','sample','bench',...pours,'serve'])await lost(a).tap()
    await p.locator('#lost-blend[open][data-phase=result]').waitFor()
    const g=readLost(await get(lostKey))
    assert.equal(g.name,labels[label])
    return g
  }
  let g=await winner(bookings&1?3:2,'abbb')
  if(bookings===3){
    assert.ok(taste(g).remembered)
    assert.equal(g.pin.note,'Dried apricot')
    await lost('again').tap()
    g=await winner(3,'aabb')
    assert.ok(taste(g).friend)
  }
  assert.equal(g.guests,bookings)
  storage[lostKey]=await get(lostKey)
  await preserved()
  await shot('mystery')
  console.log('v43 remembered',g.name,g.samples.map(i=>recipe(g).casks[i].number),'bookings',bookings,'saved favourite',g.pin?.note||'none')
  return g
}

const rescue='house:1 house:2 next return:0 house:2 next return:0 young:1'
const scenarios={
  BOTH:[4,3,'house:0 house:2 next return:0 house:2 next return:0 young:1'],
  JAN:[3,1,'house:0 young:1 seat house:0 young:1 next house:0 young:1'],
  ROSA:[3,0,rescue],
  NEITHER:[4,2,'house:1 young:0 next young:0 house:2 next young:0 return:1']
}
let partial,original
async function serve(actions){
  let g=readRosa(await get(rosaKey))
  for(const a of actions){
    const [kind,id]=a.split(':')
    if(id!==undefined&&g.kind!==kind){
      await rosa(kind).tap()
      g=readRosa(await get(rosaKey))
      assert.equal(g.kind,kind)
    }
    const out=playRosa(g,a)
    assert.notEqual(out,g,'Illegal café action '+a)
    await rosa(id===undefined?a:['jeanne','elise','jan'][id]).tap()
    g=readRosa(await get(rosaKey))
    assert.deepEqual(g,out)
  }
  return g
}
async function sundayTest(tag){
  const [label,guests,actions]=scenarios[tag]
  await previous(label,guests)
  await lost('rosa').tap()
  await cafe().waitFor()
  assert.equal(await rosa('valley').count(),0)
  const half=await serve(actions.split(' ').slice(0,2))
  assert.equal(half.lot.name,labels[label])
  assert.equal(half.lot.guests,guests)
  if(tag==='BOTH')partial={...storage,[rosaKey]:await get(rosaKey)}
  const g=await serve(actions.split(' ').slice(2))
  assert.equal(g.phase,'result')
  await preserved()
  await shot('sunday')
  storage[rosaKey]=await get(rosaKey)
  if(tag==='BOTH')original={...storage}
  console.log('v43 café',tag,g.lot.name,g.lot.number,g.lot.note,'guests',g.seats,'shares',g.shared,g.lesson)
  assert.equal(g.won,tag==='BOTH')
  assert.equal(g.seats<9,tag==='ROSA'||tag==='NEITHER')
  assert.equal(g.shared<2,tag==='JAN'||tag==='NEITHER')
  return g
}

async function rehearsal(){
  const raw=await get(key)
  await p.goto(site+'#night-rehearsal')
  const step=a=>p.locator('#little-cellar[open] [data-little="'+a+'"]:visible').last().tap()
  for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read'])await step(a)
  await step('seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#valley')
  await room().waitFor()
  assert.equal(await get(key),raw,'Rehearsal changed the route')
  console.log('Three rehearsal mornings left both the farm and the journey alone')
}
async function wake(time){
  const saved=await get(key)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  assert.equal(await get(key),saved)
  await preserved()
}
async function realMorning(){
  await wake(later)
  const raw=await get(key)
  await p.goto(site+'#night-cellar')
  const nightMode=id=>p.locator('#little-cellar[open][data-mode='+id+']').waitFor()
  await nightMode('ready')
  await p.locator('[data-little=draw]').tap()
  await nightMode('reading')
  storage[bookKey]=await get(bookKey)
  const opened=JSON.parse(storage[bookKey]).active.reveals
  assert.equal(opened.length,1)
  assert.equal(opened[0].due,dawn)
  assert.equal(opened[0].opened,later)
  assert.equal(opened[0].guess,night.waiting.guess)
  await p.reload()
  await nightMode('reading')
  await preserved()
  await p.goto(site+'#valley')
  await room().waitFor()
  assert.equal(await get(key),raw,'Drawing in the farm changed the journey')
  await preserved()
  console.log('One late draw and prediction survived DST and a missed week, route intact')
}
async function game(){
  const g=readValley(await get(key))
  assert.ok(g,'Missing or invalid journey')
  return g
}
async function reload(){
  const g=await game()
  const raw=await get(key)
  await p.reload()
  await phase(g.phase)
  assert.equal(await get(key),raw,'Reload changed a route')
  assert.deepEqual(await game(),g)
  await preserved()
}
async function upgrade(tag){
  const old=await sundayTest(tag)
  assert.equal(await get(key),null)
  assert.equal(await rosa('valley').count(),0)
  oldBuild=false
  await p.reload()
  await rosa('valley').waitFor()
  assert.match(await rosa('valley').innerText(),{BOTH:/Claire/i,JAN:/Jan/i,ROSA:/Rosa/i,NEITHER:/back/i}[tag])
  await layout('invite',cafe())
  await preserved()
  assert.equal(await get(key),null,'Seeing a route started a campaign')
  await rosa('valley').tap()
  await phase('drive')
  const g=await game()
  assert.deepEqual(g,newValley(inherit(old)))
  assert.deepEqual(g.origin.lot,old.lot)
  await layout('drive')
  await preserved()
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
  return g
}
async function act(a){
  const g=await game()
  const target=playValley(g,a)
  assert.notEqual(target,g,'Illegal route action '+a+' after '+g.history)
  await tap(a)
  const h=await game()
  assert.deepEqual(h,target,'Wrong result after '+g.history+' → '+a)
  await phase(h.phase)
  await preserved()
  return h
}
async function follow(plan){
  let h=await game()
  for(const a of plan)h=await act(a)
  return h
}
async function courtesy(first){
  const tab=await ctx.newPage()
  try{
    await tab.goto(site+'#valley')
    await phase('drive',tab)
    await p.bringToFront()
    const g=await act(first)
    const changed=await get(key)
    await tab.bringToFront()
    await phase('stale',tab)
    await tap('reload',tab)
    await phase(g.phase,tab)
    assert.equal(await get(key),changed,'Second tab overwrote a visit')
  }finally{await tab.close();await p.bringToFront()}
  console.log('Stale tab paused and caught up at the first stop')
}
async function fresh(){
  await open()
  await phase('drive')
  await layout('fresh')
  assert.deepEqual(await game(),newValley())
  await btn('guide').last().tap()
  await phase('guide')
  for(const id of ['changing-bar','quiet-years','bottle-run','bottling-night','lost-blend','rosas']){
    assert.equal(await btn(id).count(),1,'Missing family stop '+id)
  }
  await tap('back')
  await phase('drive')
  assert.deepEqual(await game(),newValley())
  await act('rosa')
  await reload()
  const store=await p.evaluate(()=>({...localStorage}))
  for(const k of [...Object.keys(family),rosaKey,lostKey,shiftKey,barKey,quietKey,runKey])
    assert.ok(!(k in store),'Direct play created '+k)
  console.log('Direct visit leaves earlier chapters unstarted')
  await open(legacy(4))
  await phase('drive')
  assert.equal((await game()).origin.lot.name,'The Bridge')
  await act('jan')
  await layout('van')
  await reload()
  assert.equal(await get(rosaKey),null,'Direct access created a café')
  assert.equal(await get(lostKey),null,'Direct access created a mystery')
  console.log('Direct visit after selling Old Chapel honours The Bridge without starting a café')
}
async function changed(){
  await open()
  await phase('drive')
  await act('rosa')
  const raw=await get(key)
  if(!original)await sundayTest('BOTH')
  const old=readRosa(original[rosaKey])
  await open({...original,[key]:raw})
  delete storage[key]
  await phase('detour')
  assert.equal(await get(key),raw,'Sunday silently replaced an in-progress journey')
  await layout('changed')
  await tap('fresh')
  await layout('switch')
  await tap('cancel')
  assert.equal(await get(key),raw,'Cancel lost the original route')
  await tap('fresh')
  await tap('switch')
  assert.deepEqual(await game(),newValley(inherit(old)))
  await reload()
  console.log('New Sunday outcome needs consent, original persisted after cancellation')
}
async function interrupted(){
  if(!partial)await sundayTest('BOTH')
  await open(partial)
  await phase('drive')
  const visit=await game()
  const saved=readRosa(partial[rosaKey])
  assert.equal(saved.phase,'close')
  assert.deepEqual(visit.origin,inherit(saved))
  await act('jan')
  await tap('exit')
  await cafe().waitFor()
  await preserved()
  delete storage[rosaKey]
  const end=await serve(scenarios.BOTH[2].split(' ').slice(2))
  assert.deepEqual(end,readRosa(original[rosaKey]))
  storage[rosaKey]=await get(rosaKey)
  await rosa('valley').tap()
  await phase('detour')
  assert.deepEqual(await game(),playValley(visit,'jan'))
  await layout('from-midwinter')
  await tap('fresh')
  await tap('switch')
  assert.deepEqual(await game(),newValley(inherit(end)))
  await preserved()
  console.log('Interrupted v43 Sunday survived a direct drive, updated outcome offered on completion')
}
const od=action=>p.locator('#doors[open] [data-doors="'+action+'"]:visible').tap()
const tourState=view=>p.locator('#doors[open][data-view="'+view+'"]').waitFor()
async function tour(tag){
  const g=await game()
  const slot=tourSlot(g)
  const roadSave=await get(key)
  assert.notEqual(slot,doorsKey)
  assert.equal(await get(slot),null)
  await tap('tour')
  await tourState('choose')
  assert.equal(new URL(p.url()).hash,'#valley-tour')
  const doors=p.locator('#doors[open]')
  assert.match((await doors.innerText()).toLowerCase(),/the bridge/)
  assert.match(await doors.innerText(),/1991/)
  await layout(tag+'-ride',doors)
  await preserved()
  await od('pick0')
  await od('serve')
  await tourState('reaction')
  const raw=await get(slot)
  assert.ok(raw,'No separate village tour found')
  assert.deepEqual(JSON.parse(raw).actions,['pour0'])
  storage[slot]=raw
  await p.reload()
  await tourState('reaction')
  await preserved()
  await layout(tag+'-tour',doors)
  await od('quit')
  await phase('result')
  assert.equal(await get(key),roadSave)
  // Verify both routes back into 1997 remember distinct, paused pours.
  await p.goto(site+'#open-doors')
  await tourState('reaction')
  assert.equal(await get(doorsKey),tour97)
  await p.goto(site+'#valley')
  await phase('result')
  await tap('tour')
  await tourState('reaction')
  await od('quit')
  await phase('result')
  await preserved()
  assert.equal(await get(key),roadSave)
  console.log('Standalone 1997 visit and '+tag+' route restore independently')
}
// Give the player a coherent goal on each inherited Sunday. Find a legal
// sequence for each goal, then actually issue every tap. The independent
// strategy suite is responsible for exhaustive balancing and difficulty.
function routes(g){
  if(g.phase==='result')return [g]
  return options(g).flatMap(a=>routes(playValley(g,a)))
}
const choose=(root,test)=>routes(root).find(test)
const show=g=>[g.history.join(' '),g.rosa,g.jan,g.bottle?'kept':g.taught?'lesson':'opened',g.fruit?'fruit':'',g.won?'won':'lost'].join(' ')
async function both(){
  const g=await upgrade('BOTH')
  const h=choose(g,h=>h.won&&h.taught&&h.fruit)||choose(g,h=>h.won&&h.taught)
  assert.ok(h,'A thriving café should have time for a lesson')
  const [first,detour,next,...after]=h.history
  await courtesy(first)
  await layout('detour')
  await reload()
  assert.deepEqual(await act('undo'),g)
  await act(first)
  await rehearsal()
  await wake(dawn)
  const raw=await get(key)
  await btn('guide').first().tap()
  await phase('guide')
  await tap('lost-blend')
  await mystery().waitFor()
  assert.match(await mystery().innerText(),/Follow № 31/)
  await lost('rosa').tap()
  await cafe().waitFor()
  await layout('again',cafe())
  await rosa('valley').tap()
  await phase('detour')
  assert.equal(await get(key),raw,'A fresh dawn changed a route')
  await act(detour)
  await layout('night')
  await reload()
  await act(next)
  await layout('summer2')
  await act(after[0])
  await layout('detour2')
  await realMorning()
  await act(after[1])
  await layout('night2')
  await act(after[2])
  await layout('summer3')
  await act(after[3])
  await layout('detour3')
  const win=await act(after[4])
  assert.deepEqual(win,h)
  await layout('result')
  await reload()
  console.log('Two cafés still open',show(h))
  await tour('lesson')
  const back=await act('undo')
  assert.equal(back.phase,'detour')
  assert.deepEqual(await act(h.history.at(-1)),h)
  assert.deepEqual(await act('again'),g)
  const different=choose(g,v=>v.won&&!v.taught&&!v.bottle)
  assert.ok(different,'A second winning plan should be able to open the bottle')
  assert.deepEqual(await follow(different.history),different)
  await layout('opened')
  await tour('opened')
  const sealed=choose(g,v=>v.won&&v.bottle)
  if(sealed){
    await act('again')
    assert.deepEqual(await follow(sealed.history),sealed)
    await layout('sealed')
    await tour('sealed')
  }
  console.log('Final detour and same trip replayed')
}
// Keep the guests, hosts and every later stop fixed. In each pair change
// only the 1991 detour. Prefer a loss by one and a visit to the house that
// was short on Sunday. A sealed bottle, a lesson and a gift have real costs.
function oneDetour(g,tag){
  const all=routes(g)
  let best
  for(const loss of all){
    if(loss.won||loss.history[1]==='home')continue
    for(const victory of all){
      if(!victory.won||victory.history[1]==='home')continue
      if(loss.history.some((a,i)=>i!==1&&a!==victory.history[i]))continue
      const short=Math.max(0,target-loss.rosa)+Math.max(0,target-loss.jan)
      const rank=(short===1?8:0)+(loss.history[0]===tag.toLowerCase()?4:0)+
        (loss.fruit&&victory.fruit?2:0)+Number(victory.taught)
      if(!best||best.rank<rank)best={loss,victory,rank}
    }
  }
  assert.ok(best,'No change to the first detour matters for '+tag)
  return best
}
async function rescueTest(tag){
  const g=await upgrade(tag)
  const {loss,victory}=oneDetour(g,tag)
  assert.deepEqual(await follow(loss.history),loss)
  assert.equal(await btn('tour').count(),0)
  await layout('lost')
  await reload()
  assert.deepEqual(await act('again'),g)
  await act(victory.history[0])
  await act(victory.history[1])
  await layout('rescue')
  const end=await follow(victory.history.slice(2))
  assert.deepEqual(end,victory)
  await layout('saved')
  await reload()
  const fresh=await act('new')
  assert.deepEqual(fresh.origin,g.origin)
  assert.notEqual(fresh.trip,g.trip)
  await reload()
  console.log('One first detour rescued',tag,'from',show(loss),'to',show(victory))
}
try{
  if(BASELINE){
    for(const tag of Object.keys(scenarios)){
      path=tag.toLowerCase()+'-'
      await sundayTest(tag)
    }
  }else{
    const paths={BOTH:both,JAN:rescueTest,ROSA:rescueTest,NEITHER:rescueTest,FRESH:fresh,CHANGED:changed,INTERRUPTED:interrupted}
    const only=Object.keys(paths).filter(id=>process.env[id+'_ONLY'])
    for(const tag of only.length?only:Object.keys(paths)){
      path=tag.toLowerCase()+'-'
      await paths[tag](tag)
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(offsite,[])
  assert.deepEqual(bad,[])
  if(!BASELINE)console.log('Passed',layouts,'phone layout checks')
}catch(e){
  console.log(await room().innerText({timeout:600}).catch(()=>''),await get(key).catch(()=>''),errors)
  if(p)await shot('failure').catch(()=>{})
  throw e
}finally{await browser.close()}
