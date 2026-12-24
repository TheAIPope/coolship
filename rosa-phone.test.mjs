// Touch-only phone replays. Real v42 software writes the Lost Blend saves.
// A disposable Chromium profile serves each build from disk without a server.
// BUILD=dist LEGACY=scratch/v43/v42 node rosa-phone.test.mjs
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
import {rosaKey as key,readRosa,playRosa} from './rosa.js'

const {BUILD='dist',LEGACY='scratch/v43/v42',PORTABLE,QUICK,SAFE,TRACE,RUN='',BASELINE}=process.env
const dir='scratch/v43/return'+RUN,site='https://coolship.test/'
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
const family={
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
  let shift=startShift({label,route:0,jan:false})
  for(const ms of [2900,2630,2450])shift=work(work(work(shift,'set'),'pour',ms),'cork')
  shift=work(shift,label===3?'keep':'give')
  assert.equal(shift.phase,'result')
  return {...family,[barKey]:writeBar(bar),[quietKey]:JSON.stringify(tour),[shiftKey]:writeShift(shift)}
}

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
let ctx,p,storage,oldBuild,edges,layouts=0,path=''
const errors=[],bad=[],offsite=[]
const get=k=>p.evaluate(k=>localStorage.getItem(k),k)
const lost=a=>p.locator('#lost-blend [data-lost="'+a+'"]:visible')
const mystery=()=>p.locator('#lost-blend[open]')
const room=(page=p)=>page.locator('#rosas[open]')
const btn=(a,page=p)=>room(page).locator('[data-rosa="'+a+'"]:visible')
const phase=(name,page=p)=>page.locator('#rosas[open][data-phase="'+name+'"]').waitFor()
async function tap(a,page=p){
  if(TRACE)console.log(a)
  await btn(a,page).tap()
}
async function open(store={},legacyBuild=false){
  if(ctx)await ctx.close()
  oldBuild=legacyBuild
  storage={...store}
  ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(PORTABLE?60000:25000)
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
  await p.goto(site+(oldBuild?'#lost-blend':'#rosas'))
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
    await p.waitForTimeout(50)
    const fit=await root.evaluate((el,i)=>{
      const off=[]
      if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
        off.push('dialog overflow '+(el.scrollHeight-el.clientHeight)+'px')
      for(const b of el.querySelectorAll('button')){
        const r=b.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const id=b.dataset.rosa||b.dataset.lost||b.className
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
  await shot('v42')
  console.log('v42 remembered',g.name,g.samples.map(i=>recipe(g).casks[i].number),'bookings',bookings,'saved favourite',g.pin?.note||'none')
  return g
}

async function cafe(){
  const raw=await get(key)
  const g=readRosa(raw)
  assert.ok(g,'Invalid café save '+raw)
  return g
}
async function reload(expectedPhase){
  const raw=await get(key)
  assert.ok(raw,'Missing café')
  await p.reload()
  await phase(expectedPhase)
  assert.equal(await get(key),raw,'Reload overwrote '+expectedPhase)
  await preserved()
}
async function upgrade(label,guests){
  const old=await previous(label,guests)
  assert.equal(await get(key),null)
  assert.equal(await lost('rosa').count(),0)
  oldBuild=false
  await p.reload()
  await lost('rosa').waitFor()
  await layout('invitation',mystery())
  await preserved()
  assert.equal(await get(key),null,'Viewing an invitation started a campaign')
  await lost('rosa').tap()
  await phase('serve')
  const g=await cafe()
  assert.equal(g.turn,0)
  assert.deepEqual(g.orders,[])
  assert.equal(g.lot.name,old.name)
  assert.equal(g.lot.guests,guests)
  assert.equal(g.lot.partner,17)
  assert.equal(g.lot.parts,3)
  if(old.pin){
    const held=recipe(old).casks[old.pin.index]
    assert.equal(g.lot.number,held.number)
    assert.equal(g.lot.note,held.note)
  }else{
    assert.equal(g.lot.number,24)
    assert.equal(g.lot.note,label===3?'Lemon peel':'Wild honey')
  }
  await layout('first')
  await preserved()
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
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
  await p.goto(site+'#rosas')
  await phase('serve')
  assert.equal(await get(key),raw,'Rehearsal changed the order')
  console.log('Three rehearsal mornings left both the farm and the café alone')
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
  await p.goto(site+'#rosas')
  await phase('serve')
  assert.equal(await get(key),raw,'Drawing in the farm changed the café')
  await preserved()
  console.log('One late draw and prediction survived DST and a missed week, order intact')
}
async function courtesy(){
  const tab=await ctx.newPage()
  try{
    await tab.goto(site+'#rosas')
    await phase('serve',tab)
    await p.bringToFront()
    await tap('jeanne')
    const changed=await get(key)
    await tab.bringToFront()
    await phase('stale',tab)
    await tap('reload',tab)
    await phase('serve',tab)
    assert.equal(await get(key),changed,'Second tab overwrote the first pour')
  }finally{await tab.close();await p.bringToFront()}
  console.log('Stale tab caught up with Jeanne')
}
async function booked(){
  const g=await upgrade(4,3)
  await courtesy()
  await layout('jeanne')
  await reload('serve')
  const ordered=await cafe()
  assert.equal(ordered.orders.length,1)
  assert.equal(ordered.orders[0].id,0)
  assert.equal(ordered.orders[0].kind,'house')
  await tap('undo')
  assert.deepEqual((await cafe()).orders,[])
  await tap('jeanne')
  await rehearsal()
  await wake(dawn)
  const raw=await get(key)
  await tap('exit')
  await p.locator('#lost-blend[data-phase=result]').waitFor()
  await layout('dawn',mystery())
  assert.match(await mystery().innerText(),/Follow № 31/)
  await lost('rosa').tap()
  await phase('serve')
  assert.equal(await get(key),raw,'A new morning changed a started visit')
  await tap('jan')
  await phase('close')
  await layout('winter')
  await reload('close')
  await tap('next')
  await phase('serve')
  assert.equal((await cafe()).turn,1)
  await layout('second')
  await tap('return')
  await layout('reserve')
  await reload('serve')
  await tap('jeanne')
  assert.equal((await cafe()).orders[0].kind,'return')
  await realMorning()
  await tap('house')
  await tap('jan')
  await phase('close')
  await layout('winter2')
  await tap('next')
  await phase('serve')
  assert.equal((await cafe()).turn,2)
  await layout('third')
  await tap('return')
  await tap('jeanne')
  await tap('young')
  await layout('young')
  await tap('elise')
  await phase('result')
  await layout('supper')
  await reload('result')
  assert.equal((await cafe()).won,true)
  console.log('Both tables, two exchanges', (await room().innerText()).replaceAll('\n',' | '))
  await tap('again')
  await phase('serve')
  assert.deepEqual((await cafe()).lot,g.lot)
  assert.equal((await cafe()).turn,0)
  assert.deepEqual((await cafe()).orders,[])
  await preserved()
}
// A deliberate near miss crosses the threshold if Élise already brought
// a friend. Repeating a different house plan can rescue an empty café.
async function service(actions){
  let g=await cafe()
  for(const action of actions.split(' ')){
    const [kind,id]=action.split(':')
    if(id!==undefined&&g.kind!==kind){
      await tap(kind)
      g=await cafe()
      assert.equal(g.kind,kind)
    }
    const target=playRosa(g,action)
    assert.notEqual(target,g,'Planned action not legal '+action)
    await tap(id===undefined?action:['jeanne','elise','jan'][id])
    await phase(target.phase)
    g=await cafe()
    assert.deepEqual(g,target,action+' touch and rule output differ')
  }
  await preserved()
  return g
}
const sendTwice='house:1 house:2 next return:0 house:2 next return:0 young:1'
async function single(){
  const g=await upgrade(3,1)
  await tap('jeanne')
  await layout('partial')
  await reload('serve')
  assert.deepEqual((await cafe()).lot,g.lot)
  await service('young:1 seat')
  await layout('seated')
  const h=await service('house:0 young:1 next house:0 young:1')
  assert.equal(h.shared,0)
  assert.equal(h.won,false)
  await layout('busy')
  await reload('result')
  console.log('Greedy café served',h.seats,'people and neglected Jan',(await room().innerText()).replaceAll('\n',' | '))
  await tap('exit')
  await mystery().waitFor()
  await preserved()
}
async function alternate(){
  const g=await upgrade(4,2)
  const finish=await service(sendTwice)
  assert.deepEqual(finish.lot,g.lot)
  assert.ok(finish.won)
  await layout('last')
  await reload('result')
  console.log('Alternate Wild honey served',finish.seats,'people and shared',finish.shared)
}
async function empty(){
  const g=await upgrade(3,0)
  const near=await service(sendTwice)
  assert.deepEqual(near.lot,g.lot)
  assert.equal(near.won,false)
  await layout('short')
  await reload('result')
  // Change only how the apprentice trained. The empty café needs that
  // extra regular with Élise travelling in 1990.
  const rescue=await service('again '+sendTwice.replace('next','seat'))
  assert.deepEqual(rescue.lot,g.lot)
  assert.ok(rescue.won)
  await layout('rescue')
  assert.deepEqual(rescue.history.filter(x=>x.includes(':')),near.history.filter(x=>x.includes(':')))
  assert.equal(rescue.trip,near.trip)
  console.log('One apprentice choice moved an empty café from',near.seats,'to',rescue.seats,'with identical pours')
  const other=await service('new')
  assert.notEqual(other.trip,near.trip)
  assert.deepEqual(other.lot,g.lot)
  await reload('serve')
}
async function fresh(){
  await open()
  await phase('serve')
  await layout('fresh')
  await tap('jeanne')
  await reload('serve')
  const store=await p.evaluate(()=>({...localStorage}))
  for(const k of [...Object.keys(family),lostKey,shiftKey,barKey,quietKey])
    assert.ok(!(k in store),'Direct play created '+k)
  console.log('Direct play leaves older chapters unstarted')
  await open(legacy(4))
  await phase('serve')
  assert.equal((await cafe()).lot.name,'The Bridge')
  await tap('elise')
  await layout('bridge')
  await reload('serve')
  assert.equal(await get(lostKey),null,'Direct access created a mystery')
  console.log('Direct visit after selling Old Chapel honours The Bridge without starting a mystery')
}
async function changed(){
  await open()
  await phase('serve')
  await tap('jeanne')
  const raw=await get(key)
  await previous(4,3)
  await open({...storage,[key]:raw})
  delete storage[key]
  await phase('serve')
  assert.equal(await get(key),raw,'Another booking clobbered the café')
  await layout('new')
  await tap('fresh')
  await layout('switch')
  await tap('cancel')
  assert.equal(await get(key),raw,'Cancel lost the first visit')
  await tap('fresh')
  await tap('switch')
  const switched=await cafe()
  assert.equal(switched.lot.name,'The Bridge')
  assert.equal(switched.lot.guests,3)
  assert.deepEqual(switched.orders,[])
  await reload('serve')
  console.log('New lot optional, cancellation retained previous campaign')
  // Repeat Élise’s alternate recipe so Jeanne’s original drops out of
  // both recent glasses. Both tables and the cask remembered by Jeanne
  // must stay booked, with no extra switch suggestion in the café.
  await tap('jeanne')
  const partial=await get(key)
  await tap('exit')
  for(let i=0;i<2;i++){
    for(const action of ['again','sample','go2','sample','bench','a','b','b','b','serve'])
      await lost(action).tap()
    await lost('rosa').waitFor()
    const h=readLost(await get(lostKey))
    assert.ok(taste(h).friend)
    assert.equal(h.guests,3)
    assert.equal(h.pin.note,'Dried apricot')
  }
  storage[lostKey]=await get(lostKey)
  await lost('rosa').tap()
  await phase('serve')
  assert.equal(await get(key),partial)
  assert.equal(await btn('fresh').count(),0,'Repeating the same alternate glass dropped Jeanne’s favourite')
  await preserved()
  console.log('Revisiting an alternate blend keeps the booked favourite in the café')
}
try{
  if(BASELINE){
    for(const [n,b] of [[4,3],[3,1],[4,2],[3,0]]){
      path='baseline-'+b+'-'
      await previous(n,b)
    }
  }else{
    const paths={BOOKED:booked,SINGLE:single,ALT:alternate,EMPTY:empty,FRESH:fresh,CHANGED:changed}
    const only=Object.keys(paths).filter(id=>process.env[id+'_ONLY'])
    for(const id of only.length?only:Object.keys(paths)){
      path=id.toLowerCase()+'-'
      await paths[id]()
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(offsite,[])
  assert.deepEqual(bad,[])
  if(!BASELINE)console.log('Passed',layouts,'phone layout checks')
}catch(e){
  console.log(await room()?.innerText({timeout:600}).catch(()=>''),await get(key).catch(()=>''),errors)
  await shot('failure').catch(()=>{})
  throw e
}finally{await browser.close()}
