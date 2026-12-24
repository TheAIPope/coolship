// Real v41 UI writes the last bottle, then an in-place upgrade into The Lost Blend.
// BUILD=dist LEGACY=scratch/v42/v41 node lost-phone.test.mjs
// SAFE=1 checks emulated iPhone insets. PORTABLE=1 upgrades to the bundled HTML.
// All requests intercepted in a fresh, disposable touch browser profile.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newGame,apprentice,brew,sample,release,advance,succeed} from './sim.js'
import {lastBottle} from './promise.js'
import {beginNight,bookKey,layDown,predict} from './night-watch.js'
import {newPass,playPass,practiceKey,writePass} from './pass-game.js'
import {newBar,playBar,writeBar,barKey} from './bar-game.js'
import {quietKey,labels,keepsake,sunday,visit} from './quiet-years.js'
import {shiftKey,startShift,work,writeShift,readShift,lastLabel,medallion} from './bottling.js'
import {lostKey as key,readLost,recipe,taste,morningSeed} from './lost-blend.js'

const {BUILD='dist',LEGACY='scratch/v42/v41',PORTABLE,QUICK,SAFE,TRACE,RUN=''}=process.env
const dir='scratch/v42/return'+RUN
mkdirSync(dir,{recursive:true})
const url='https://coolship.test/'
const viewport={width:390,height:844}
const sizes=QUICK?[[390,844]]:SAFE?[[844,338],[390,664],[844,390],[390,844]]:
  [[320,568],[568,320],[667,375],[844,338],[360,640],[844,390],[390,844]]
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),later=dawn+7*86400000

// A played farm with an heir, a practice handover and a real tasting
// whose overnight wait spans the spring daylight saving change.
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
const birthday=['c2','key','c1','c5','serve','c4','c3','serve'].reduce(playPass,newPass(0,3,true))
assert.ok(birthday.won)
const family={
  'coolship-v1':JSON.stringify({game:s,moving:false}),
  'coolship-second-farm':JSON.stringify({game:newGame(659),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [practiceKey]:writePass(birthday),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night})
}
function legacy(label,reserve){
  const bar=(label===3?['keep','sell','sell','pay','keep','sell','trade','pay','share','sell','pay','sell','pay']:
    ['sell','sell','sell','pay','keep','pay','keep','sell','trade','pay','share','sell','pay']).reduce(playBar,newBar())
  const tour=['open','cellar','jump','step','step','step','step','step','step','serve','next','jump','more','more','test','finish']
    .reduce((q,a)=>visit(q,a),sunday(0,keepsake(bar)))
  assert.equal(tour.phase,'result')
  assert.equal(tour.bottle.id,label)
  let g=startShift({label,route:0,jan:false},false,reserve?{label:4,choice:'keep'}:null)
  for(const ms of [2900,2630]){
    g=work(work(work(g,'set'),'pour',ms),'cork')
    assert.equal(g.phase,'slide')
  }
  g=work(work(g,'set'),'pour',reserve?5000:2450)
  assert.equal(g.phase,reserve?'spill':'cork')
  return {...family,[barKey]:writeBar(bar),[quietKey]:JSON.stringify(tour),[shiftKey]:writeShift(g)}
}

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
let ctx,p,d,storage,build,edges,layouts=0,path=''
const errors=[],bad=[],offsite=[]
const get=(k=key)=>p.evaluate(k=>localStorage.getItem(k),k)
const press=a=>p.locator('#bottling-night [data-press="'+a+'"]:visible').last()
const btn=(a,page=p)=>page.locator('#lost-blend [data-lost="'+a+'"]:visible').last()
const phase=(name,page=p)=>page.locator('#lost-blend[data-phase="'+name+'"]').waitFor()
async function tap(a,page=p){
  if(TRACE)console.log(a)
  await btn(a,page).tap()
}
async function state(){
  const raw=await get()
  assert.ok(raw,'Missing mystery save')
  const g=readLost(raw)
  assert.ok(g,'Bad mystery save '+raw)
  return g
}
async function open(store={},hash='lost-blend'){
  if(ctx)await ctx.close()
  storage=store
  ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport,reducedMotion:'reduce',
    timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(PORTABLE?55000:24000)
  ctx.on('weberror',e=>{errors.push(e.error().message);console.log(e.error().stack?.slice(0,500))})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&build===BUILD&&r.request().resourceType()==='document')
      return r.fulfill({path:process.env.STANDALONE||'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&build===BUILD||u.origin!==url.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname)){
      offsite.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  if(SAFE)edges=await ctx.newCDPSession(p)
  await p.clock.setFixedTime(dawn-1000)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.returnFixture)return
    sessionStorage.returnFixture='1'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  d=p.locator('#lost-blend')
  await p.goto(url+'#'+hash)
}
async function preserved(){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [k,v] of Object.entries(storage))assert.ok(v===live[k],k+' changed')
}
const shot=tag=>p.screenshot({path:dir+'/'+path+tag+'.jpg',quality:90})
async function layout(tag,root=d){
  await p.evaluate(()=>document.fonts.ready)
  const words=await root.innerText()
  assert.doesNotMatch(words,/undefined|NaN|\bnull\b/)
  if(TRACE)console.log(tag,words.replaceAll('\n',' | '),await get())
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
        const id=b.dataset.lost||b.dataset.press||b.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top<i.top-1||r.left<i.left-1||r.right>innerWidth+1-i.right||r.bottom>innerHeight+1-i.bottom)
          off.push(id+' offscreen')
        else if(!b.disabled&&!b.contains(hit))off.push(id+' covered')
        else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)off.push(id+' clipped')
      }
      return off
    },insets)
    layouts++
    if(fit.length){bad.push([tag,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(tag+'-'+width+'x'+height)
  }
}
async function upgrade(label,choice,reserve=false){
  build=LEGACY
  await open(legacy(label,reserve),'bottling-night')
  await press(reserve?'reserve':'cork').tap()
  await press(choice).tap()
  await p.locator('#bottling-night[data-phase=result]').waitFor()
  const gift=storage[shiftKey]=await get(shiftKey)
  const g=readShift(gift)
  assert.equal(g.choice,choice)
  assert.equal(lastLabel(g),reserve?4:label)
  assert.equal(medallion(g),!reserve)
  assert.equal(await press('lost').count(),0)
  assert.equal(await get(),null)
  await preserved()
  const name=labels[lastLabel(g)]
  console.log('v41 wrote',choice,name,reserve?'using a saved bottle after a spill':'with a golden hop')
  if(process.env.BASELINE)return
  build=BUILD
  await p.reload()
  await press('lost').waitFor()
  await layout('shift-'+choice,p.locator('#bottling-night'))
  await preserved()
  await press('lost').tap()
  await phase('search')
  assert.ok((await d.innerText()).includes(name))
  await preserved()
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/)
}
async function reload(id){
  const old=await get()
  assert.ok(old,'No save in '+id)
  await p.reload()
  await phase(id)
  assert.equal(await get(),old,id+' changed on reload')
  await preserved()
}
async function rehearsal(){
  const saved=await get()
  await p.goto(url+'#night-rehearsal')
  const step=a=>p.locator('#little-cellar[open] [data-little="'+a+'"]:visible').last().tap()
  for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read'])await step(a)
  await step('seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(url+'#lost-blend')
  await phase('search')
  assert.equal(await get(),saved,'Rehearsal changed the mystery')
  await preserved()
  console.log('Three rehearsal mornings sealed, first sample retained, real dawn untouched')
}
async function wake(time){
  const saved=await get()
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  assert.equal(await get(),saved)
  await preserved()
}
async function realMorning(){
  await wake(later)
  const saved=await get()
  await p.goto(url+'#night-cellar')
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
  await p.goto(url+'#lost-blend')
  await phase('bench')
  assert.equal(await get(),saved,'Drawing in the farm changed the blend')
  await preserved()
  console.log('Real 5 a.m. DST draw with prediction after a missed week, reloaded exactly once, recipe preserved')
}
async function courtesy(){
  const tab=await ctx.newPage()
  try{
    await tab.goto(url+'#lost-blend')
    await phase('search',tab)
    await p.bringToFront()
    await tap('knock')
    const changed=await get()
    await tab.bringToFront()
    await phase('stale',tab)
    await tap('reload',tab)
    await phase('search',tab)
    assert.equal(await get(),changed,'Stale tab replaced newer evidence')
  }finally{await tab.close();await p.bringToFront()}
  console.log('Second tab picked up the knock')
}
async function lantern(){
  const c=p.locator('#lost-blend canvas:visible').first()
  // Distinguish actual barrel art in a portable copy from a brown radial
  // gradient and the chalk digits that still render if the photo is absent.
  await p.waitForFunction(()=>{
    const canvas=document.querySelector('#lost-blend canvas')
    if(!canvas?.width)return false
    const tiny=document.createElement('canvas')
    tiny.width=tiny.height=40
    const context=tiny.getContext('2d')
    context.drawImage(canvas,0,0,40,40)
    return new Set(new Uint32Array(context.getImageData(0,0,40,40).data.buffer)).size>220
  })
  const r=await c.boundingBox()
  assert.ok(r.width>150&&r.height>115,'Cask is too small')
  const at={x:r.x+r.width*.5,y:r.y+r.height*.5}
  const cdp=await ctx.newCDPSession(p)
  try{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]})
    for(const dx of [15,32,50])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...at,x:at.x+dx}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }finally{await cdp.detach()}
  const before=await state()
  assert.equal(before.marks,1<<before.index)
  assert.equal(before.knocks,0,'A sweep also knocked')
  await p.touchscreen.tap(at.x,at.y)
  const after=await state()
  assert.equal(after.knocks,1<<after.index)
  assert.deepEqual(after.samples,[])
  console.log('Chalk sweep and tap on the cask worked separately in fallback')
}
async function samplePair(name,choice,medal,detail){
  await layout(choice+'-entry')
  await tap('read')
  const first=await state()
  assert.equal(first.seed,morningSeed(dawn-1000))
  assert.equal(first.choice,choice)
  assert.equal(first.name,name)
  assert.equal(first.medal,medal)
  assert.deepEqual(first.samples,[])
  if(detail)await courtesy()
  else await tap('knock')
  await layout(choice+'-clue')
  await tap('sample')
  await layout(choice+'-first')
  assert.deepEqual((await state()).samples,[first.index])
  await reload('search')
  if(detail){
    await rehearsal()
    await wake(dawn)
    const raw=await get()
    await tap('exit')
    await press('lost').tap()
    await phase('search')
    assert.equal(await get(),raw,'Checking last winter lost the first sample')
  }
  await tap('move')
  const second=(await state()).index
  assert.notEqual(second,first.index)
  await tap('prev')
  assert.equal((await state()).index,first.index)
  await tap('next')
  await tap('knock')
  await tap('read')
  await tap('sample')
  assert.deepEqual((await state()).samples,[first.index,second])
  await layout(choice+'-second')
  // At the 04:59 fixture, The Bridge has the right partner two
  // places down the aisle. The closest neighbour is a near miss.
  if(name==='The Bridge'){
    await tap('next')
    const third=await state()
    assert.equal(third.index,recipe(first).lost)
    await layout(choice+'-third')
    if(medal){
      await tap('swap')
      const after=await state()
      assert.ok(after.bonus)
      assert.deepEqual(after.samples,[first.index,third.index])
      await reload('search')
      await tap('prev')
    }
    assert.equal(await p.locator('#lost-blend [data-lost=swap]:visible:enabled').count(),0)
  }
  await tap('bench')
  await phase('bench')
  await layout(choice+'-bench')
  if(name==='Old Chapel'){
    assert.match(await d.innerText(),/both tastes are young/i)
    if(medal)assert.match(await d.innerText(),/golden hop/i)
  }
  await tap('b')
  await tap('empty')
  assert.deepEqual((await state()).pours,[])
  await tap('a')
  await tap('b')
  await reload('bench')
  assert.deepEqual((await state()).pours,[0,1])
  if(detail)await realMorning()
  await tap('b')
  await tap('b')
  assert.deepEqual((await state()).pours,[0,1,1,1])
  await layout(choice+'-serve')
  await tap('serve')
  await phase('result')
  await layout(choice+'-result')
  await reload('result')
  const same=await state()
  assert.equal(first.seed,same.seed)
  assert.equal(same.name,name)
  assert.equal(same.choice,choice)
  if(name==='The Bridge'){
    assert.equal(taste(same).remembered,medal)
    assert.equal(taste(same).friend,!medal)
    assert.match(await d.innerText(),medal?/Jeanne remembers/:/Élise comes back/)
  }
  assert.match(await d.innerText(),/Original/)
  console.log(name,choice,'1:3 result',(await d.innerText()).replaceAll('\n',' | ').slice(0,260))
}
async function returning(){
  await upgrade(4,'give')
  await samplePair('The Bridge','give',true,true)
  const old=await state()
  await tap('again')
  await phase('search')
  const fresh=await state()
  assert.equal(fresh.seed,old.seed)
  assert.deepEqual(fresh.samples,[])
  assert.deepEqual(fresh.pours,[])
  assert.equal(fresh.name,old.name)
  assert.deepEqual(recipe(fresh),recipe(old))
  assert.deepEqual(fresh.last.samples,old.samples)
  await reload('search')
  for(const id of ['sample','next','next','sample','bench','a','b','b','b','a','serve'])await tap(id)
  await phase('result')
  const replay=await state()
  assert.deepEqual(replay.samples,old.samples)
  assert.equal(taste(replay).friend,true)
  assert.equal(taste(replay).remembered,false)
  await layout('same-guest')
  console.log('Same Bridge after missed week, 1:3 recalled Jeanne and 2:2 won her friend')
  await tap('today')
  await phase('search')
  assert.equal((await state()).seed,morningSeed(later))
  await preserved()
}
async function spare(){
  await upgrade(3,'keep',true)
  await samplePair('The Bridge','keep',false,false)
  const old=await state()
  await tap('again')
  await phase('search')
  for(const id of ['sample','next','next','sample','bench','a','b','b','b','serve'])await tap(id)
  await phase('result')
  assert.equal(taste(await state()).remembered,true)
  console.log('Reserve without a medal won Élise, then won Jeanne on the same row')
  await tap('vintage')
  await phase('search')
  const fresh=await state()
  assert.notEqual(fresh.seed,old.seed)
  assert.deepEqual(fresh.samples,[])
  assert.equal(fresh.name,'The Bridge')
  await reload('search')
  assert.equal(fresh.seed>=50000000,true)
  const stored=recipe(old).casks[fresh.pin.index]
  assert.equal(stored.number,31)
  for(const id of ['sample','next','sample','bench','a','a','b','b','serve'])await tap(id)
  assert.equal(await d.locator('[data-lost=today]').count(),0)
  await wake(dawn)
  await layout('follow')
  assert.match(await d.innerText(),/Follow № 31/)
  await tap('today')
  await phase('search')
  await reload('search')
  const chapter=await state(),r=recipe(chapter)
  assert.deepEqual(r.casks[r.base],stored)
  assert.notEqual(r.lost,fresh.pin.partner)
  assert.equal(chapter.seed,morningSeed(dawn))
  assert.equal(chapter.pin,null)
  await layout('familiar')
  await tap('sample')
  await preserved()
  console.log('Free replay, sleep until 5 am, followed the same 31 to a new partner after reload')
}
async function chapel(){
  await upgrade(3,'keep')
  await samplePair('Old Chapel','keep',true,false)
  const old=await state()
  await tap('history')
  await phase('search')
  const fresh=await state()
  assert.equal(fresh.seed,old.seed)
  assert.equal(fresh.choice,'give')
  assert.equal(fresh.name,old.name)
  await reload('search')
}
async function fresh(){
  build=BUILD
  await open()
  await phase('search')
  await lantern()
  await samplePair('Old Chapel','keep',false,false)
  const store=await p.evaluate(()=>({...localStorage}))
  for(const k of [...Object.keys(family),shiftKey,barKey,quietKey])
    assert.ok(!(k in store),'Direct play created '+k)
  console.log('Direct link kept other stories, including Bottling Night, unstarted')
}
async function changed(){
  build=BUILD
  await open()
  await phase('search')
  await tap('sample')
  const pending=await get()
  const next=legacy(4,false)
  next[shiftKey]=writeShift(work(work(readShift(next[shiftKey]),'cork'),'give'))
  await open({...next,[key]:pending})
  delete storage[key]
  await phase('search')
  assert.equal(await get(),pending,'Later shift replaced a pending sample')
  await layout('new-shift')
  await tap('fresh')
  await layout('switch')
  await tap('cancel')
  assert.equal(await get(),pending,'Cancel discarded the first sample')
  await tap('fresh')
  await tap('switch')
  const switched=await state()
  assert.equal(switched.name,'The Bridge')
  assert.equal(switched.choice,'give')
  assert.ok(switched.medal)
  assert.deepEqual(switched.samples,[])
  await reload('search')
  console.log('Pending Old Chapel protected until choosing The Bridge')
}
try{
  if(process.env.BASELINE){
    await upgrade(4,'give')
    await upgrade(3,'keep',true)
    await upgrade(3,'keep')
  }else{
    const paths={RETURN:returning,SPARE:spare,CHAPEL:chapel,FRESH:fresh,CHANGED:changed}
    const only=Object.keys(paths).filter(id=>process.env[id+'_ONLY'])
    for(const id of only.length?only:Object.keys(paths)){
      path=id.toLowerCase()+'-'
      await paths[id]()
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(offsite,[])
  assert.deepEqual(bad,[])
  console.log('Passed',layouts,'phone layout checks')
}catch(e){
  console.log(await d?.innerText({timeout:600}).catch(()=>''),await get().catch(()=>''),errors)
  await shot('failure').catch(()=>{})
  throw e
}finally{await browser.close()}
