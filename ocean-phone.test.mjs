// Disposable phone-sized Chromium profiles. Route every request to the archived
// bundles rather than relying on a server. Regenerate the previous fixtures by
// following reserve-phone.test.mjs, then run BASELINE=1 node ocean-phone.test.mjs.
// REUSE=1 BUILD=dist node ocean-phone.test.mjs uses the saved v49 phone profiles.
// SAFE=1 checks phone insets. QUICK=1 uses 390×844. PORTABLE=1 uses Coolship.html.
// CASE= selects scenarios. RUN= names the capture directory. TRACE=1 logs the UI.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bookKey} from './night-watch.js'
import {readSample as readRescueTag,dawnKey as rescueTagKey,glassNotes} from './rescue.js'
import {twinDawnKey,readTwinDawn,twinGlasses} from './twin.js'
import {groveDawnKey,readGroveDawn,groveGlasses} from './grove.js'
import {feastKey,feastDawnKey,readFeast,readFeastDawn,feastGlasses} from './feast.js'

import {reserveKey,reserveDawnKey,fromTable,readReserve,sealReserve,readReserveDawn,reserveGlasses,result} from './reserve.js'
import {oceanKey,oceanDawnKey as sampleKey,readOcean,readOceanDawn,sealOcean,target} from './ocean.js'

const {BUILD='dist',LEGACY='scratch/v50/v49',REUSE,BASELINE,SAFE,QUICK,PORTABLE,RUN='',TRACE,CASE}=process.env
const dir='scratch/v50/return'+RUN,fixture='scratch/v50/return-v49.json',site='https://coolship.test/'
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),week=dawn+7*86400000
const viewport={width:390,height:844}
const sizes=QUICK||PORTABLE?[[390,844]]:SAFE?[[844,338],[390,664],[844,390],[390,844]]:
  [[320,568],[568,320],[667,375],[844,338],[360,640],[844,390],[390,844]]
const chrome=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
let ctx,p,storage,edges,upgrade,layouts=0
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
  upgrade=()=>{old=false}
  storage={...store}
  if(!BASELINE){
    delete storage[oceanKey]
    delete storage[sampleKey]
  }
  ctx=await chrome.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(60000)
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
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v49/return-v48.json','utf8'))
  const records={}
  const select='look0 stamp look1 stamp ',share='share0 keys wait '
  const normal='pour0 pour0 pour1 pour1 pour1 pour2 serve'
  const sold='pour1 pour2 pour2 pour1 pour1 pour2 serve'
  const mark=async()=>{
    const board=p.locator('#reserve[open] .rs-sign canvas')
    const {x,y,width,height}=await board.boundingBox()
    const cdp=await ctx.newCDPSession(p)
    const send=(type,u,v)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,
      touchPoints:u==null?[]:[{x:x+width*u,y:y+height*v}]})
    await send('Start',.23,.78)
    for(const coords of [[.28,.54],[.37,.33],[.48,.46],[.61,.57],[.76,.28],[.89,.4]])await send('Move',...coords)
    await send('End')
    await cdp.detach()
  }
  const act=plan=>sequence('reserve',plan.split(' '))
  const mode=m=>p.locator('#reserve[open][data-mode="'+m+'"]').waitFor()
  const capture=async(name,m)=>{
    await mode(m)
    const g=readReserve(await get(reserveKey))
    await shot('v49-'+name)
    await p.reload()
    await mode(m)
    await preserved()
    records[name]=await live()
    assert.deepEqual(readReserve(records[name][reserveKey]),g)
    console.log('v49',name,g.origin.name,g.origin.number,g.origin.who,g.seed,g.won,g.fills)
    return g
  }
  await open('#long-table',old.bridge,true)
  await chapter('feast','reserve')
  await mode('keeper')
  await act('look0 stamp look1')
  await mark()
  await mode('offer')
  await act(share+normal+' keep')
  const first=await capture('bridge','finish')
  assert.ok(result(first).perfect)
  assert.deepEqual(first.origin,fromTable(readFeast(old.bridge[feastKey])))
  assert.ok(first.marks[0].length>4&&first.marks[1].length>4)
  const held=readReserveDawn(records.bridge[reserveDawnKey])
  assert.deepEqual(held,sealReserve(first,dawn-1000))
  assert.equal(held.due,dawn)
  await act('new look2 stamp')
  const paused=await capture('interrupted','heir')
  assert.deepEqual(paused.card.fills,first.fills)
  await act('undo undo '+select+share+'repeat serve')
  const lost=await capture('lost','finish')
  assert.equal(lost.won,false)
  assert.deepEqual(lost.card.fills,first.fills)
  await act('again '+select+share+'repeat trade trade2 trade2 serve')
  const later=await capture('latest','finish')
  assert.deepEqual(later.fills,[[0,0,2],[1,1,1]])
  assert.equal(later.won,true)
  await act('new')
  const next=await capture('next','keeper')
  assert.deepEqual(next.card.fills,later.fills)
  assert.deepEqual(readReserveDawn(records.next[reserveDawnKey]),held)
  await open('#family-reserve',old.chapel,true)
  await act(select+'sell0 keys wait '+sold)
  const miss=await capture('miss','finish')
  assert.equal(miss.won,false)
  assert.equal(miss.card,null)
  await act('rewind cool2 '+sold)
  const winner=await capture('sold','finish')
  assert.equal(winner.won,true)
  assert.equal(winner.sold,0)
  await open('#family-reserve',old.other,true)
  await act(select+share+'pour0')
  await capture('partial','bench')
  await act('pour0 pour1 pour1 pour1 pour2 serve')
  const other=await capture('other','finish')
  assert.ok(other.won&&other.origin.number===24)
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}

const room=(page=p)=>page.locator('#ocean[open]')
const btn=(a,page=p)=>room(page).locator('[data-ocean="'+a+'"]:visible').last()
const mode=(m,page=p)=>page.locator('#ocean[open][data-mode="'+m+'"]').waitFor()
const tap=async(a,page=p)=>{
  if(TRACE)console.log('tap',a)
  if(!await btn(a,page).count())assert.fail('Missing '+a+' in '+await room(page).innerText())
  await btn(a,page).tap()
}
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
    const fit=await root.evaluate(async(el,i)=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const off=[]
      if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
        off.push('dialog overflow '+(el.scrollHeight-el.clientHeight)+' px')
      for(const b of el.querySelectorAll('button')){
        const r=b.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const id=b.dataset.ocean||b.dataset.reserve||b.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top<i.top-1||r.left<i.left-1||r.right>innerWidth+1-i.right||r.bottom>innerHeight+1-i.bottom)
          off.push(id+' offscreen')
        else if(!b.disabled&&!b.contains(hit))off.push(id+' covered')
        else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)off.push(id+' clipped')
      }
      const scene=el.querySelector('.fe-view canvas')
      if(scene&&innerWidth===390&&innerHeight===844&&scene.clientWidth){
        const ctx=scene.getContext('2d')
        if(ctx){
          const w=scene.width,h=scene.height,shades=new Set()
          const data=ctx.getImageData(0,0,w,h).data
          for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7)shades.add(data[4*(x+w*y)])
          if(shades.size<10)off.push('empty scene')
        }
      }
      return off
    },insets)
    layouts++
    if(fit.length){bad.push([name,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(name+'-'+width+'x'+height)
  }
}

const held=async()=>readOceanDawn(await get(sampleKey))
async function read(){
  const g=readOcean(await get(oceanKey))
  assert.ok(g,'No valid ocean case in this tab')
  return g
}
async function reload(){
  const g=await read(),raw=await get(oceanKey),sample=await get(sampleKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(oceanKey),raw,'Reload changed the current case')
  assert.equal(await get(sampleKey),sample,'Reload changed the sealed glass')
  await preserved()
  return g
}
async function wake(time){
  const raw=await get(oceanKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  assert.equal(await get(oceanKey),raw)
  await preserved()
}
async function rehearsal(tag){
  const raw=await get(oceanKey)
  await p.goto(site+'#night-rehearsal')
  for(let i=0;i<3;i++)await sequence('little',['oak:0','jump','draw','read'])
  await chapter('little','seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#across-the-ocean')
  await room().waitFor()
  assert.deepEqual(await held(),tag)
  assert.equal(await get(oceanKey),raw,'Rehearsal touched the case')
  console.log('Rehearsal left seven independent appointments, the story and family farms unchanged')
}
async function legacyVisits(tag){
  const raw=await get(oceanKey)
  const waiting=JSON.parse(storage[bookKey]).active.waiting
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
  assert.equal(opened[0].guess,waiting.guess)
  await p.reload()
  await nightMode('reading')
  await preserved()
  for(const [path,id,key,decode,glasses] of [
    ['leaking-cask','rescue',rescueTagKey,readRescueTag,glassNotes],
    ['two-barrels','twin',twinDawnKey,readTwinDawn,twinGlasses],
    ['cherry-trees','grove',groveDawnKey,readGroveDawn,groveGlasses],
    ['long-table','feast',feastDawnKey,readFeastDawn,feastGlasses],
    ['family-reserve','reserve',reserveDawnKey,readReserveDawn,reserveGlasses]
  ]){
    await p.goto(site+'#'+path)
    if(id==='reserve')await layout('two-mornings',p.locator('#reserve[open]'))
    await chapter(id,'taste')
    const old=decode(storage[key])
    assert.equal(old.choice,null)
    assert.equal(old.due,dawn)
    const {answer}=glasses(old)
    await chapter(id,'glass'+answer)
    storage[key]=await get(key)
    assert.deepEqual(decode(storage[key]),{...old,choice:answer})
    await chapter(id,'back')
    await p.reload()
    await p.locator('#'+(id==='twin'?'twins':id)+'[open]').waitFor()
    await preserved()
    assert.deepEqual(await held(),tag)
  }
  await layout('also-ready',p.locator('#reserve[open]'))
  await chapter('reserve','ocean')
  await room().waitFor()
  assert.equal(await get(oceanKey),raw,'Tasting a previous sample changed the case')
  await preserved()
  assert.deepEqual(await held(),tag)
  console.log('Farm opened once. Rescue, buyer, orchard, café and family tastings opened independently a week late')
}

const route='#across-the-ocean'
const link=()=>p.locator('#reserve[open] [data-reserve=ocean]')
async function move(actions,m){
  for(const a of actions.split(' '))await tap(a)
  await mode(m)
  const g=await read()
  assert.equal(g.mode,m)
  return g
}
async function pour(ml){
  const before=(await read()).level
  assert.ok(ml>=before&&Number.isInteger((ml-before)/5))
  for(let i=before;i<ml;i+=5)await tap('more')
  const g=await read()
  assert.equal(g.level,ml,'A measure was lost')
  return g
}
function sameRecipe(g,expected){
  assert.equal(g.origin.name,expected.origin.name)
  assert.equal(g.origin.number,expected.origin.number)
  assert.equal(g.origin.who,expected.origin.who)
  const card=expected.won?expected:expected.card
  assert.equal(g.origin.own,!!card)
  if(card)assert.deepEqual(g.origin.fills,card.fills)
}

async function stale(){
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(dawn-1000)
    await tab.goto(site+route)
    await mode('pack',tab)
    await p.bringToFront()
    await move('pick0','pack')
    const raw=await get(oceanKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('pack',tab)
    assert.equal(await get(oceanKey),raw)
    assert.deepEqual((await read()).picks,[0])
  }finally{await tab.close();await p.bringToFront()}
  console.log('Stale pack tab caught up without erasing the first pick')
}
async function swapAtDawn(tag){
  const before=await read()
  await tap('taste')
  await mode('dawn')
  await layout('open-dawn')
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+route)
    await mode('pack',tab)
    await tap('taste',tab)
    await mode('dawn',tab)
    const other=await btn('pick2',tab).boundingBox()
    await p.bringToFront()
    await tap('pick0')
    await tab.bringToFront()
    await tab.touchscreen.tap(other.x+other.width/2,other.y+other.height/2)
    await p.bringToFront()
  }finally{await tab.close()}
  assert.deepEqual(await held(),{...tag,choice:0})
  const after=await read()
  assert.deepEqual(after.picks,before.picks,'Late answer on a second tab changed the active case')
  assert.deepEqual(after,before)
  await layout('swap')
  await tap('back')
  const ongoing=await reload()
  await tap('taste')
  await mode('dawn')
  await tap('visit')
  await mode('confirm')
  await layout('confirm')
  await tap('cancel')
  assert.deepEqual(await read(),ongoing,'Cancel replaced the active case')
  assert.deepEqual(await held(),{...tag,choice:0})
  await reload()
  await tap('taste')
  await tap('visit')
  const replay=await move('switch','ship')
  assert.deepEqual(replay.origin,tag.run.origin)
  assert.deepEqual([...replay.picks].sort(),[1,2])
  assert.equal(replay.dawn,true)
  await layout('return-trip')
  await reload()
  const now=await move('open pick1 pour','pour')
  assert.equal(now.selected,1)
  await layout('return-glass')
  await pour(50)
  const win=await move('serve','finish')
  await layout('return-finish')
  assert.equal(win.won,true)
  assert.deepEqual(await held(),{...tag,choice:0})
  await preserved()
  console.log('Late swap was recorded once, confirmed before replacing newer pack. A changed bottle reached both goals.')
}
async function race({bridge}){
  await open(route,bridge)
  await mode('pack')
  await move('pick0 pick2 send open pick0 pour','pour')
  await pour(50)
  await move('serve','finish')
  await tap('keep')
  const tag=await held()
  await move('next pick2','pack')
  await wake(week)
  await swapAtDawn(tag)
}
async function inherited({bridge}){
  await open('#family-reserve',bridge,true)
  const bench=p.locator('#reserve[open][data-mode=finish]')
  await bench.waitFor()
  assert.equal(await link().count(),0)
  await preserved()
  upgrade()
  await p.reload()
  await link().waitFor()
  await layout('reserve-link',bench)
  await link().tap()
  await mode('pack')
  const start=await read()
  sameRecipe(start,readReserve(bridge[reserveKey]))
  assert.equal(start.origin.who,'Jan')
  assert.equal(start.origin.number,17)
  assert.deepEqual(start.origin.marks,readReserve(bridge[reserveKey]).marks)
  assert.deepEqual(start.origin.fills[0],[0,0,1])
  await layout('pack')
  await tap('exit')
  await link().tap()
  await mode('pack')
  assert.deepEqual(await read(),start)
  await stale()
  await layout('one')
  await reload()
  const full=await move('pick2','pack')
  assert.deepEqual(full.picks,[0,2])
  await layout('two')
  await move('pick2','pack')
  assert.deepEqual(await move('pick2','pack'),full)
  await move('send','ship')
  await layout('shipped')
  await reload()
  await move('open','pick')
  await layout('open')
  await move('pick0','pick')
  await layout('selected')
  await reload()
  const trial=await move('pour','pour')
  assert.equal(trial.selected,0)
  await layout('trial')
  const measured=await pour(15)
  await layout('short')
  assert.deepEqual(await reload(),measured)
  const reset=await move('empty','pour')
  assert.equal(reset.level,0)
  const spot=await pour(50)
  assert.equal(target(spot).aim,50)
  await layout('measured')
  const winner=await move('serve','finish')
  await layout('success')
  assert.equal(winner.won,true)
  await reload()
  await tap('keep')
  const tag=await held()
  assert.deepEqual(tag,sealOcean(winner,dawn-1000))
  assert.equal(tag.due,dawn)
  assert.equal(await btn('taste').count(),0)
  await layout('saved')
  console.log('v49 Jan and № 17 retained the exact blend, reload survived each side of the ocean, 50 ml satisfied both partners')
  await rehearsal(tag)
  const next=await move('next pick2','pack')
  await layout('another')
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(dawn)
  await btn('taste').waitFor()
  await layout('ready')
  assert.deepEqual(await held(),tag)
  await wake(week)
  assert.deepEqual(await reload(),next)
  await legacyVisits(tag)
  await swapAtDawn(tag)
}

async function direct({bridge}){
  const autumn=Date.parse('2027-11-06T05:00:00-04:00')
  await open(route,{},false,autumn)
  await mode('pack')
  assert.equal((await read()).origin.number,31)
  await layout('fresh')
  await move('pick0 pick2 send','ship')
  assert.deepEqual((await move('repack','pack')).picks,[])
  await move('pick0 pick2 send open','pick')
  assert.deepEqual((await move('repack','pack')).picks,[])
  await move('pick0 pick2 send open pick0 pour','pour')
  await pour(15)
  const miss=await move('serve','finish')
  await layout('missed')
  assert.equal(miss.won,false)
  await reload()
  const retry=await move('retry','pour')
  assert.equal(retry.level,0)
  assert.deepEqual(retry.picks,miss.picks)
  await pour(50)
  const hit=await move('serve','finish')
  assert.equal(hit.won,true)
  await tap('keep')
  const pending=await held()
  assert.equal(pending.due,autumn+25*3600000)
  for(const hour of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
    await wake(Date.parse('2027-11-07T'+hour))
    await reload()
    assert.equal(!!await btn('taste').count(),hour.startsWith('05:00:00'))
    assert.deepEqual(await held(),pending)
  }
  await tap('taste')
  await mode('dawn')
  await tap('pick2')
  assert.deepEqual(await held(),{...pending,choice:2})
  const store=await live()
  for(const k of Object.keys(bridge))assert.ok(!(k in store),'Direct visit created '+k)
  console.log('Miss, retry and win at the same case. Autumn’s repeated 01:30 hour never unlocked anything early.')
}

async function changed(records){
  for(const key of ['sold','lost','next','interrupted','miss','partial','other','latest']){
    const source=records[key],old=readReserve(source[reserveKey])
    await open(route,source)
    await mode('pack')
    const g=await read()
    sameRecipe(g,old)
    await layout('inherit-'+key)
    await preserved()
    console.log(key,g.origin.name,g.origin.number,g.origin.who,g.origin.fills[0])
  }
  // The same guest with one changed measure moves the centre down by 10 ml.
  const adjusted=await move('pick0 pick2 send open pick0 pour','pour')
  assert.equal(target(adjusted).aim,40)
  await pour(50)
  assert.equal((await move('serve','finish')).won,false)
  await layout('old-measure')
  await move('retry','pour')
  await pour(40)
  assert.equal((await move('serve','finish')).won,true)
  await layout('new-measure')
  console.log('17 + 17 + 68 missed at 50 ml. Serving the same guests at 40 ml earned both orders.')
  await open(route,records.bridge)
  await mode('pack')
  const draft=await move('pick0','pack')
  const fresh=readReserve(records.latest[reserveKey])
  // Another tab finishes a new order for the same guest and cask.
  await p.evaluate(data=>{
    for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
    window.dispatchEvent(new Event('pageshow'))
  },records.latest)
  storage={...records.latest}
  assert.deepEqual(await read(),draft)
  await tap('fresh')
  await mode('confirm')
  await layout('new-family')
  await tap('cancel')
  assert.deepEqual(await reload(),draft)
  await tap('fresh')
  const g=await move('switch','pack')
  sameRecipe(g,fresh)
  await preserved()
  console.log('New reserve card required confirmation before replacing the packed case')
}
async function cafe({bridge}){
  await open(route,bridge)
  await mode('pack')
  await move('pick0 pick1','pack')
  await layout('wrong-home')
  await move('send open pick1','pick')
  await layout('wrong-way')
  assert.ok(await btn('pour').isDisabled())
  await move('pick0 pour','pour')
  await pour(50)
  const away=await move('serve','finish')
  assert.equal(away.won,false)
  assert.equal(away.seals[0],0)
  assert.match(await room().innerText(),/café/i)
  assert.match(await room().innerText(),/Jan/)
  await layout('cafe-waits')
  await reload()
  await move('repack pick0 pick2 send open pick0 pour','pour')
  await pour(50)
  const both=await move('serve','finish')
  assert.equal(both.level,away.level)
  assert.equal(both.selected,away.selected)
  assert.equal(both.won,true)
  assert.equal(both.seals[0],3)
  await layout('cafe-served')
  await preserved()
  console.log('Packing № 52 starved Jan. Replacing it with № 68 gave the café its own beer. Same № 17 pour, two happy tables.')
}

// First solve three independent letters. Letter four then asks for both
// drinks without changing the case. Save that service, finish the season,
// and see if a dawn exchange can keep an earlier case and the later seals.
async function season({bridge}){
  await open(route,bridge)
  await mode('pack')
  const plans=[
    [0,2,0,50],[0,2,2,40],[1,2,2,40],
    [0,1,1,60,35],[0,2,2,65,50],[1,2,2,65,35]
  ]
  let last,tag
  for(let i=0;i<plans.length;i++){
    const [a,b,chosen,ml,second]=plans[i]
    if(i)await move('next','pack')
    if(i===3)await layout('double-intro')
    const order=await move('pick'+a+' pick'+b+' send open pick'+chosen+' pour','pour')
    assert.equal(order.seed,i)
    await pour(ml)
    if(second){
      const other=await move('serve','pour')
      assert.ok(other.first)
      assert.notEqual(other.selected,chosen)
      if(i===3){
        await layout('other-glass')
        assert.deepEqual(await reload(),other)
        await pour(10)
        const missed=await move('serve','finish')
        assert.equal(missed.won,false)
        await layout('second-miss')
        assert.deepEqual(await move('retry','pour'),other)
      }
      await pour(second)
    }
    last=await move('serve','finish')
    assert.ok(last.won&&last.seals[i]===3)
    if(i===2||i===3||i===5)await layout('letter-'+(i+1))
    if(i===3){
      await tap('keep')
      tag=await held()
    }
  }
  assert.deepEqual(last.seals,[3,3,3,3,3,3])
  await wake(week)
  assert.deepEqual(await reload(),last)
  assert.deepEqual(await held(),tag)
  await tap('taste')
  await mode('dawn')
  // The wrong swap leaves two bottles pulling the same way.
  await tap('pick1')
  await tap('visit')
  const replay=await move('switch','ship')
  assert.deepEqual(replay.seals,last.seals)
  assert.equal(replay.seed,3)
  assert.deepEqual([...replay.picks].sort(),[0,2])
  await move('open','pick')
  await layout('same-direction')
  const fixed=await move('exchange','pick')
  assert.ok(fixed.picks.includes(1))
  assert.deepEqual(await reload(),fixed)
  const adjust=fixed.picks.find(i=>i!==1)
  const first=await move('pick'+adjust+' pour','pour')
  await pour(Math.round(target(first).aim/5)*5)
  const other=await move('serve','pour')
  assert.equal(other.selected,1)
  await pour(Math.round(target(other).aim/5)*5)
  const finished=await move('serve','finish')
  assert.equal(finished.won,true)
  assert.deepEqual(finished.seals,[3,3,3,7,3,3])
  assert.deepEqual(await reload(),finished)
  await layout('double-at-dawn')
  console.log('Six exact letters, a second-glass retry, and a dawn exchange after the final supper. All seals intact.')
}

async function entry(){
  await open('#games')
  await p.locator('#road[open] [data-road=grove]').tap()
  await chapter('grove','feast')
  await chapter('feast','reserve')
  await link().waitFor()
  await layout('keeper-link',p.locator('#reserve[open]'))
  await link().tap()
  await mode('pack')
  const start=await read()
  await move('pick0 pick2 send open pick0 pour','pour')
  await pour(15)
  const finish=await move('serve','finish')
  assert.equal(finish.won,false)
  await tap('keep')
  const tag=await held()
  await tap('exit')
  await link().waitFor()
  await wake(week)
  await layout('keeper-late',p.locator('#reserve[open]'))
  await link().tap()
  await mode('finish')
  await tap('taste')
  await mode('dawn')
  assert.deepEqual(await held(),tag)
  assert.deepEqual(tag.run.origin,start.origin)
  console.log('A new player reached the case via the orchard, table and reserve. A missed order still had a dawn sample.')
}
async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open(route)
  await mode('pack')
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:oceanKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('pack')
  assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
  const choose=a=>btn(a).press('Enter')
  for(const a of 'pick0 pick2 send open pick0 pour'.split(' '))await choose(a)
  for(let i=0;i<10;i++)await choose('more')
  await choose('serve')
  await mode('finish')
  if(await btn('keep').count()&&await btn('keep').isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(oceanKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#reserve[open]').waitFor()
  console.log('Keyboard route, quota warnings, no phantom appointments, Escape')
}
async function replay(records){
  const tests={inherited,direct,changed,entry,storageFailure,season,cafe,race}
  for(const key of CASE?.split(',')||(PORTABLE?['direct']:Object.keys(tests).filter(k=>k!=='race'))){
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
  console.log(await p?.locator('dialog[open]').last().innerText({timeout:700}).catch(()=>''))
  if(p)await shot('failure').catch(()=>{})
  throw e
}finally{await chrome.close()}
