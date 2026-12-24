// Disposable phone-sized Chromium profiles. Route every request to the archived
// bundles rather than relying on a server. Regenerate the previous fixtures by
// following ocean-phone.test.mjs, then run BASELINE=1 node frost-phone.test.mjs.
// REUSE=1 BUILD=dist node frost-phone.test.mjs uses the saved v50 phone profiles.
// SAFE=1 checks phone insets. MIX=1 combines regular and inset sizes in each pass.
// QUICK=1 uses 390×844. PORTABLE=1 uses Coolship.html.
// CASE= selects scenarios. RUN= names the capture directory. TRACE=1 logs the UI.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bookKey} from './night-watch.js'
import {readSample as readRescueTag,dawnKey as rescueTagKey,glassNotes} from './rescue.js'
import {twinDawnKey,readTwinDawn,twinGlasses} from './twin.js'
import {groveDawnKey,readGroveDawn,groveGlasses} from './grove.js'
import {feastKey,feastDawnKey,readFeast,readFeastDawn,feastGlasses} from './feast.js'

import {reserveKey,reserveDawnKey,readReserve,readReserveDawn,reserveGlasses} from './reserve.js'
import {oceanKey,oceanDawnKey,readOcean,readOceanDawn,sealOcean} from './ocean.js'

const {BUILD='dist',LEGACY='scratch/v51/v50',REUSE,BASELINE,SAFE,MIX,QUICK,PORTABLE,RUN='',TRACE,CASE}=process.env
const {frostKey,frostDawnKey:sampleKey,readFrost,readFrostDawn,sealFrost,season,samples,askNell}=BASELINE?{}:await import('./frost.js')
const dir='scratch/v51/return'+RUN,fixture='scratch/v51/return-v50.json',site='https://coolship.test/'
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),week=dawn+7*86400000
const viewport={width:390,height:844}
const regular=[[320,568],[568,320],[667,375],[844,338],[360,640],[844,390],[390,844]]
const inset=[[844,338,1],[390,664,1],[844,390,1],[390,844,1]]
const sizes=QUICK||PORTABLE?[[390,844,SAFE]]:MIX?[...regular,...inset]:SAFE?inset:regular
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
  ctx=await chrome.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(Number(process.env.WAIT)||20000)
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
  if(SAFE||MIX)edges=await ctx.newCDPSession(p)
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
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v50/return-v49.json','utf8'))
  const records={}
  const act=plan=>sequence('ocean',plan.split(' '))
  const pour=async ml=>{
    for(let n=0;n<ml;n+=5)await chapter('ocean','more')
    await chapter('ocean','serve')
  }
  const mode=m=>p.locator('#ocean[open][data-mode="'+m+'"]').waitFor()
  const capture=async(name,m)=>{
    await mode(m)
    const g=readOcean(await get(oceanKey))
    assert.equal(g.mode,m)
    await shot('v50-'+name)
    await p.reload()
    await mode(m)
    await preserved()
    records[name]=await live()
    assert.deepEqual(readOcean(records[name][oceanKey]),g)
    console.log('v50',name,g.origin.name,g.origin.number,g.origin.who,g.seed,g.won,g.origin.fills[0],g.picks)
    return g
  }
  const first='pick0 pick2 send open pick0 pour'
  await open('#family-reserve',old.bridge,true)
  await chapter('reserve','ocean')
  await mode('pack')
  await act(first)
  await pour(50)
  await chapter('ocean','keep')
  const jan=await capture('bridge','finish')
  assert.ok(jan.won&&jan.origin.marks[0].length>4&&jan.origin.marks[1].length>4)
  assert.deepEqual(jan.origin.marks,readReserve(old.bridge[reserveKey]).marks)
  const tag=readOceanDawn(records.bridge[oceanDawnKey])
  assert.deepEqual(tag,sealOcean(jan,dawn-1000))
  assert.equal(tag.due,dawn)
  await act('next pick2')
  const packed=await capture('packed','pack')
  assert.deepEqual(packed.picks,[2])
  await act('pick0 send open pick2 pour')
  await pour(40)
  await mode('finish')
  await act('next pick1 pick2 send open pick2 pour')
  await pour(40)
  await mode('finish')
  await act('next pick0 pick1 send open pick1 pour')
  await pour(60)
  const half=await capture('half','pour')
  assert.deepEqual(half.seals,[3,3,3,0,0,0])
  assert.equal(half.first.level,60)
  await pour(35)
  const four=await capture('double','finish')
  assert.equal(four.won,true)
  assert.deepEqual(readOceanDawn(records.double[oceanDawnKey]),tag)
  await open('#across-the-ocean',old.sold,true)
  await act(first)
  await pour(50)
  await chapter('ocean','keep')
  const nina=await capture('sold','finish')
  assert.ok(nina.won&&!nina.origin.fills[0].includes(0))
  await open('#across-the-ocean',old.other,true)
  await act('pick0 pick1 send open pick0 pour')
  await pour(50)
  const piet=await capture('miss','finish')
  assert.ok(!piet.won)
  await open('#across-the-ocean',old.latest,true)
  await act(first)
  await pour(40)
  const latest=await capture('latest','finish')
  assert.equal(latest.won,true)
  assert.deepEqual(latest.origin.fills[0],[0,0,2])
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}

const room=(page=p)=>page.locator('#frost[open]')
const btn=(a,page=p)=>room(page).locator('[data-frost="'+a+'"]:visible').last()
const mode=(m,page=p)=>page.locator('#frost[open][data-mode="'+m+'"]').waitFor()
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
  for(const [width,height,safe] of sizes){
    await p.setViewportSize({width,height})
    const insets=!safe?{top:0,bottom:0,left:0,right:0}:width>height?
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
        const id=b.dataset.frost||b.dataset.ocean||b.dataset.reserve||b.className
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
    if(process.env.SHOTS||width===390&&height===844&&!safe||fit.length)await shot(name+'-'+width+'x'+height+(safe?'-safe':''))
  }
}

const held=async()=>readFrostDawn(await get(sampleKey))
async function read(){
  const g=readFrost(await get(frostKey))
  assert.ok(g,'No valid coolship night in this tab')
  return g
}
async function reload(){
  const g=await read(),raw=await get(frostKey),sample=await get(sampleKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(frostKey),raw,'Reload changed the current night')
  assert.equal(await get(sampleKey),sample,'Reload changed the sealed glass')
  await preserved()
  return g
}
async function wake(time){
  const raw=await get(frostKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  assert.equal(await get(frostKey),raw)
  await preserved()
}
async function rehearsal(tag){
  const raw=await get(frostKey)
  await p.goto(site+'#night-rehearsal')
  for(let i=0;i<3;i++)await sequence('little',['oak:0','jump','draw','read'])
  await chapter('little','seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+route)
  await room().waitFor()
  assert.deepEqual(await held(),tag)
  assert.equal(await get(frostKey),raw,'Rehearsal touched the night')
  console.log('Rehearsal left eight independent appointments, the story and family farms unchanged')
}
async function legacyVisits(tag){
  const raw=await get(frostKey)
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
    if(id==='reserve')await layout('reserve-morning',p.locator('#reserve[open]'))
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

  await chapter('reserve','ocean')
  const table=p.locator('#ocean[open]')
  await table.waitFor()
  await layout('two-mornings',table)
  const old=readOceanDawn(storage[oceanDawnKey])
  assert.equal(old.due,dawn)
  assert.equal(old.choice,null)
  await chapter('ocean','taste')
  await chapter('ocean','pick0')
  storage[oceanDawnKey]=await get(oceanDawnKey)
  assert.deepEqual(readOceanDawn(storage[oceanDawnKey]),{...old,choice:0})
  await chapter('ocean','back')
  await p.reload()
  await table.waitFor()
  await layout('also-ready',table)
  await link().tap()
  await room().waitFor()
  assert.equal(await get(frostKey),raw,'Previous tastings changed the night')
  await preserved()
  assert.deepEqual(await held(),tag)
  console.log('Farm, rescue, buyer, orchard, café, reserve and Maine parcel all opened independently a week late')
}

const route='#first-frost'
const link=()=>p.locator('#ocean[open] [data-ocean=frost]')
const shared='share right wait wait right wait rack partner wait wait wait rack'
const full='full right wait wait right wait wait wait wait rack'
const badNight='share right wait wait wait'
async function move(actions,m){
  for(const a of actions.split(' '))await tap(a)
  await mode(m)
  const g=await read()
  assert.equal(g.mode,m)
  return g
}
function sameRecipe(g,expected){
  for(const k of ['name','number','who','fills','marks'])assert.deepEqual(g.origin[k],expected.origin[k],k)
}
async function stale(){
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(dawn-1000)
    await tab.goto(site+route)
    await mode('offer',tab)
    await p.bringToFront()
    const opened=await move('right','offer')
    assert.equal(opened.right,true)
    const raw=await get(frostKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('offer',tab)
    assert.equal(await get(frostKey),raw)
    assert.equal((await read()).right,true)
  }finally{await tab.close();await p.bringToFront()}
  console.log('Stale tab caught up without overwriting the shutter')
}
async function compare(tag,m='watch'){
  const before=await read()
  await tap('taste')
  await mode('dawn')
  await layout('open-dawn')
  await remember(tag)
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+route)
    await mode(m,tab)
    await tap('taste',tab)
    await mode('dawn',tab)
    const other=await btn('glass1',tab).boundingBox()
    await p.bringToFront()
    await tap('glass0')
    await tab.bringToFront()
    await tab.touchscreen.tap(other.x+other.width/2,other.y+other.height/2)
    await p.bringToFront()
  }finally{await tab.close();await p.bringToFront()}
  assert.deepEqual(await held(),{...tag,choice:0})
  assert.deepEqual(await read(),before,'A late answer touched another night')
  await layout('comparison')
  await tap('back')
  assert.deepEqual(await reload(),before)
  await tap('taste')
  await mode('dawn')
  await tap('visit')
  await mode('confirm')
  await layout('confirm')
  await tap('cancel')
  assert.deepEqual(await read(),before,'Cancel changed the active night')
  assert.deepEqual(await held(),{...tag,choice:0})
  await reload()
  await tap('taste')
  await tap('visit')
  const replay=await move('switch','offer')
  assert.deepEqual(replay.origin,tag.run.origin)
  assert.equal(replay.bonus,true)
  await layout('return')
  assert.deepEqual(await reload(),replay)
  assert.deepEqual(await held(),{...tag,choice:0})
  await preserved()
  console.log('One answer from two tabs and a late comparison. Kept the current watch until confirming replay with the same signs.')
}
async function inherited({bridge}){
  await open('#across-the-ocean',bridge,true)
  const bench=p.locator('#ocean[open][data-mode=finish]')
  await bench.waitFor()
  assert.equal(await link().count(),0)
  await preserved()
  upgrade()
  await p.reload()
  await link().waitFor()
  await layout('ocean-link',bench)
  await link().tap()
  await mode('offer')
  const g=await read()
  assert.equal(g.origin.who,'Jan')
  assert.equal(g.origin.number,17)
  sameRecipe(g,readOcean(bridge[oceanKey]))
  assert.ok(g.left&&!g.right)
  await preserved()
  await layout('invite')
  await tap('exit')
  await link().waitFor()
  await preserved()
  await link().tap()
  await mode('offer')
  await stale()
  const toggled=await move('right','offer')
  assert.equal(toggled.right,false)
  assert.equal(toggled.turn,g.turn)
  const sharedGlass=await move('share','watch')
  await layout('first-watch')
  await tap('pan')
  await mode('pan')
  await layout('wind-map')
  await tap('back')
  assert.deepEqual(await read(),sharedGlass)
  const both=await move('right','watch')
  assert.equal(both.turn,sharedGlass.turn)
  assert.ok(both.right&&both.left)
  await layout('both-open')
  assert.deepEqual(await reload(),both)
  const one=await move('wait','watch')
  await layout('breeze')
  assert.equal(one.turn,1)
  const second=await move('wait','watch')
  assert.equal(second.turn,2)
  const ready=await move('right wait','watch')
  assert.equal(ready.turn,3)
  await layout('ready')
  const sent=await move('rack','handoff')
  await layout('handoff')
  assert.deepEqual(await reload(),sent)
  const partner=await move('partner','watch')
  await layout('partner')
  assert.deepEqual(await reload(),partner)
  await move('wait wait wait','watch')
  await layout('dawn-rack')
  const finish=await move('rack','finish')
  assert.equal(finish.won,true)
  assert.deepEqual(await reload(),finish)
  await layout('two')
  await tap('barrel')
  await mode('barrel')
  await layout('family-oak')
  assert.match(await room().innerText(),/The Bridge/)
  assert.match(await room().innerText(),/Jan/)
  await tap('back')
  await tap('keep')
  const tag=await held()
  assert.deepEqual(tag,sealFrost(finish,dawn-1000))
  assert.equal(tag.due,dawn)
  assert.equal(await btn('taste').count(),0)
  await layout('saved')
  assert.ok((await room().innerText()).includes(samples(tag).oak.toLowerCase()))
  await tap('crate')
  await mode('crate')
  await layout('family-case')
  assert.ok((await room().innerText()).includes(g.origin.fills[0].map(i=>[17,52,68][i]).join(' + ')))
  await tap('back')
  console.log('v50 Jan and both hand-drawn signs carried forward. Two batches cooled through reloads and a turn in the wind.')
  await rehearsal(tag)
  const draft=await move('next share right wait','watch')
  await layout('draft')
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(dawn)
  await btn('taste').waitFor()
  await layout('ready-morning')
  assert.deepEqual(await held(),tag)
  await wake(week)
  assert.deepEqual(await reload(),draft)
  await legacyVisits(tag)
  await compare(tag)
}
async function remember(tag){
  const oak=samples(tag).oak.toLowerCase()
  assert.ok(!(await room().locator('.fr-panel p').innerText()).toLowerCase().includes(oak))
  await tap('remember')
  await layout('recall')
  assert.ok((await room().locator('.fr-panel p').innerText()).toLowerCase().includes(oak))
  assert.deepEqual(await held(),tag)
}
async function direct(){
  const due=Date.parse('2027-11-07T05:00:00-05:00')
  await open(route,{},false,Date.parse('2027-11-06T23:30:00-04:00'))
  await mode('offer')
  assert.equal((await read()).origin.number,31)
  await layout('fresh')
  const miss=await move(badNight,'finish')
  assert.equal(miss.won,false)
  await layout('miss')
  assert.deepEqual(await reload(),miss)
  const last=await move('undo','watch')
  assert.equal(last.cool,8)
  assert.equal(last.turn,2)
  assert.deepEqual(await move('wait','finish'),miss)
  await tap('keep')
  const tag=await held()
  assert.equal(tag.due,due)
  await layout('saved-miss')
  await tap('help')
  await mode('help')
  await layout('lesson')
  await tap('back')
  assert.deepEqual(await read(),miss)
  const advice=await move('help rewind','watch')
  assert.deepEqual(advice,askNell(miss))
  assert.deepEqual(await reload(),advice)
  const rescued=await move('wait rack partner wait wait wait rack','finish')
  assert.equal(rescued.won,true)
  assert.deepEqual(await held(),tag)
  const replay=await move('retry','offer')
  assert.equal(replay.turn,0)
  const batch=await move(full,'finish')
  assert.ok(batch.won)
  await layout('large')
  await reload()
  assert.deepEqual(await held(),tag)
  for(const hour of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
    await wake(Date.parse('2027-11-07T'+hour))
    assert.equal(!!await btn('taste').count(),hour.startsWith('05:00:00'))
  }
  await tap('taste')
  await mode('dawn')
  const wrong=1-samples(tag).answer
  await tap('glass'+wrong)
  assert.deepEqual(await held(),{...tag,choice:wrong})
  assert.equal(await btn('visit').count(),1)
  await layout('other-glass')
  await tap('back')
  assert.deepEqual(await reload(),batch)
  assert.equal(await get(oceanKey),null)
  assert.equal(await get(reserveKey),null)
  console.log('A failed share, new large fill and older tasting coexist. Both autumn 01:30 hours remained pending. Unplayed chapters untouched.')
}
async function changed(records){
  for(const key of ['packed','half','double','sold','miss','latest','bridge']){
    const data=records[key],old=readOcean(data[oceanKey])
    if(key==='packed'){
      await open('#across-the-ocean',data)
      await link().waitFor()
      await layout('half-packed',p.locator('#ocean[open]'))
      await link().tap()
    }else await open(route,data)
    await mode('offer')
    const g=await read()
    sameRecipe(g,old)
    if(['sold','miss','half'].includes(key))await layout('inherit-'+key)
    if(key==='half'){
      await move(shared,'finish')
      await tap('keep')
      const tag=await held()
      await wake(week)
      await tap('exit')
      const pouring=p.locator('#ocean[open][data-mode=pour]')
      await pouring.waitFor()
      await link().waitFor()
      await layout('half-poured',pouring)
      await link().tap()
      await mode('finish')
      await tap('taste')
      await mode('dawn')
      await tap('back')
      await tap('exit')
      await pouring.waitFor()
      await p.reload()
      await pouring.waitFor()
      assert.deepEqual(await held(),tag)
      assert.deepEqual(readOcean(await get(oceanKey)),old)
    }
    await preserved()
    console.log(key,g.origin.name,g.origin.number,g.origin.who,g.origin.fills[0])
  }
  await move(shared,'finish')
  await tap('keep')
  const tag=await held()
  const draft=await move('next share right wait','watch')
  await wake(week)
  await p.evaluate(data=>{
    for(const [k,v]of Object.entries(data))localStorage.setItem(k,v)
    window.dispatchEvent(new Event('pageshow'))
  },records.sold)
  storage={...records.sold}
  assert.deepEqual(await read(),draft)
  await layout('same-dawn')
  await tap('fresh')
  await mode('confirm')
  await layout('new-case')
  await tap('cancel')
  assert.deepEqual(await reload(),draft)
  await tap('fresh')
  const fresh=await move('switch','offer')
  sameRecipe(fresh,readOcean(records.sold[oceanKey]))
  assert.deepEqual(await held(),tag)
  await tap('taste')
  await mode('dawn')
  await layout('older-name')
  assert.match(await room().innerText(),/17/)
  await tap('back')
  assert.deepEqual(await reload(),fresh)
  await tap('exit')
  await link().waitFor()
  await layout('older-return',p.locator('#ocean[open]'))
  await preserved()
  console.log('Changing the family case from Jan’s 17 to Nina’s 31 required confirmation.')
}
async function entry(){
  await open('#games')
  await p.locator('#road[open] [data-road=grove]').tap()
  await chapter('grove','feast')
  await chapter('feast','reserve')
  await chapter('reserve','ocean')
  await link().waitFor()
  await layout('direct-link',p.locator('#ocean[open]'))
  await link().tap()
  await mode('offer')
  const finish=await move(shared,'finish')
  assert.equal(finish.won,true)
  await tap('keep')
  const tag=await held()
  await tap('exit')
  await link().waitFor()
  await wake(week)
  await layout('link-late',p.locator('#ocean[open]'))
  await link().tap()
  await mode('finish')
  await tap('taste')
  await mode('dawn')
  assert.deepEqual(await held(),tag)
  console.log('Game modes to the ready case several days later. Previous chapters remain accessible.')
}
async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open(route)
  await mode('offer')
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:frostKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('offer')
  assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
  const choose=a=>btn(a).press('Enter')
  for(const a of shared.split(' '))await choose(a)
  await mode('finish')
  if(await btn('keep').count()&&await btn('keep').isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(frostKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#ocean[open]').waitFor()
  console.log('Keyboard route, unsaved warning, quota failure, no phantom tasting, Escape')
}
async function race({bridge}){
  await open(route,bridge)
  await mode('offer')
  await move(shared,'finish')
  await tap('keep')
  const tag=await held()
  await move('next share wait','watch')
  await wake(week)
  await compare(tag)
}
async function ledger({double}){
  await open(route,double)
  await mode('offer')
  await tap('book')
  await mode('book')
  await layout('open-book')
  const setup='share right wait wait wait right wait rack partner right wait wait'
  const short=await move('night4 '+setup,'finish')
  assert.equal(short.seed,4)
  assert.equal(short.won,false)
  assert.equal(short.turn,6)
  assert.equal(short.first,11)
  assert.equal(short.cool,6)
  await layout('still-water')
  await tap('keep')
  const tag=await held()
  assert.deepEqual(tag,sealFrost(short,dawn-1000))
  assert.deepEqual(await reload(),short)
  const locked=await move('book night2 full right wait','watch')
  assert.equal(locked.lock,'left')
  assert.equal(locked.left,false)
  await layout('gust')
  assert.deepEqual(await reload(),locked)
  const previous=await move('undo','watch')
  assert.ok(previous.left&&previous.right&&!previous.lock)
  assert.deepEqual(await move('wait','watch'),locked)
  const sent=await move('wait wait wait wait wait','finish')
  assert.ok(!sent.won)
  const one=await move('retry full wait right wait wait wait wait wait rack','finish')
  assert.ok(one.won)
  assert.deepEqual(season(one),{own:2,share:0,done:1,won:false})
  assert.deepEqual(await held(),tag)
  await wake(week)
  await tap('taste')
  await mode('dawn')
  const {answer}=samples(tag)
  await remember(tag)
  await tap('glass'+answer)
  assert.deepEqual(await held(),{...tag,choice:answer})
  await layout('dawn-bonus')
  const offer=await move('visit switch','offer')
  assert.equal(offer.bonus,true)
  assert.equal(offer.seed,4)
  assert.deepEqual(offer.ledger,one.ledger)
  const extra=await move(setup,'watch')
  assert.equal(extra.turn,6)
  await layout('last-chance')
  assert.deepEqual(await reload(),extra)
  const rescued=await move('left wait rack','finish')
  assert.ok(rescued.won&&rescued.first===11&&rescued.cool===9)
  await layout('saved-by-dawn')
  const recipes=[
    [0,shared],
    [1,'share wait right wait wait rack partner wait wait wait rack'],
    [3,'full right wait wait wait left wait wait rack'],
    [5,'share right wait wait wait rack partner wait right wait wait rack']
  ]
  for(const [n,plan] of recipes){
    const result=await move('book night'+n+' '+plan,'finish')
    assert.equal(result.seed,n)
    assert.ok(result.won&&!result.bonus)
    assert.equal(season(result).won,n===5)
  }
  assert.deepEqual(season(await reload()),{own:8,share:4,done:6,won:true})
  await layout('season')
  await tap('book')
  await mode('book')
  await layout('last-page')
  assert.deepEqual(await held(),{...tag,choice:answer})
  await preserved()
  console.log('Replayed a gust, opened a 7th watch at dawn to save two fills, finished six nights with four shared and two full.')
}
async function replay(records){
  const tests={inherited,direct,entry,changed,storageFailure,race,ledger}
  for(const key of CASE?.split(',')||(PORTABLE?['direct']:['inherited','direct','entry','changed','storageFailure','ledger'])){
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
