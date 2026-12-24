// Actual v47 production bundle and disposable phone profiles. No remote requests.
// Regenerate the older reader history first if needed with
// BASELINE=1 LEGACY=scratch/v47/v46 node grove-phone.test.mjs
// BASELINE=1 LEGACY=scratch/v48/v47 node feast-phone.test.mjs
// REUSE=1 BUILD=dist node feast-phone.test.mjs
// SAFE=1 for simulated notch, QUICK=1 PORTABLE=1 for single-file.
// RUN= adds a suffix for parallel runs. TRACE=1 logs player-facing copy.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bookKey} from './night-watch.js'
import {readSample as readRescueTag,dawnKey as rescueTagKey,glassNotes} from './rescue.js'
import {readTwin,twinKey,twinDawnKey,readTwinDawn,twinGlasses} from './twin.js'

import {groveKey,groveDawnKey,readGrove,readGroveDawn,fromTwins,groveGlasses,score as orchardScore} from './grove.js'

import {friends,feastKey,feastDawnKey as sampleKey,score,readFeast,options,playFeast,fromGrove,readFeastDawn,feastGlasses,sealFeast} from './feast.js'

const {BUILD='dist',LEGACY='scratch/v48/v47',REUSE,BASELINE,SAFE,QUICK,PORTABLE,RUN='',TRACE}=process.env
const dir='scratch/v48/return'+RUN,fixture='scratch/v48/return-v47.json',site='https://coolship.test/'
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),week=dawn+7*86400000
const viewport={width:390,height:844}
const sizes=QUICK?[[390,844]]:SAFE?[[844,338],[390,664],[844,390],[390,844]]:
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
  delete storage[feastKey]
  delete storage[sampleKey]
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
  // Continue the two farms, old generations, tour and genuinely marked oak from v46.
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v47/return-v46.json','utf8'))
  const records={}
  const perfect='start pick0 pick1 pick2 gift1 next pick0 pick0 pick1 gift1'.split(' ')
  const grove=async(...steps)=>sequence('grove',steps)
  const phase=m=>p.locator('#grove[open][data-mode="'+m+'"]').waitFor()
  for(const [name,plan,oak,tree,won] of [
    ['bridge',perfect,17,0,true],
    ['chapel','start pick1 pick0 pick2 plain next pick1 pick0 pick0 gift1'.split(' '),31,1,true],
    ['other','start pick2 pick0 pick0 plain next pick0 pick0 pick1 gift1'.split(' '),24,2,false]
  ]){
    await open('#two-barrels',old[name],true)
    await chapter('twin','grove')
    await phase('plan')
    const t=readTwin(old[name][twinKey])
    const oakRun=()=>get(groveKey).then(readGrove)
    assert.deepEqual((await oakRun()).origin,fromTwins(t))
    await grove(...plan)
    await phase('finish')
    const g=await oakRun()
    assert.equal(g.origin.number,oak)
    assert.equal(g.protected,tree)
    assert.equal(g.won,won)
    assert.ok(g.origin.mark.length>=4)
    if(name==='bridge')assert.equal(orchardScore(g),4)
    await preserved()
    if(name!=='other')await grove('keep')
    await p.reload()
    await phase('finish')
    await shot('v47-'+name)
    assert.deepEqual(await oakRun(),g)
    await preserved()
    records[name]=await live()
    console.log('v47',g.origin.name,'№'+oak,'chalk points',g.origin.mark.length,'ribbon',tree,'orders',orchardScore(g),'won',won)
    if(name==='bridge'){
      const pending=readGroveDawn(records.bridge[groveDawnKey])
      assert.equal(pending.choice,null)
      assert.equal(pending.due,dawn)
      await grove('new','start','pick1')
      await phase('pick')
      records.interrupted=await live()
      assert.equal(records.interrupted[groveDawnKey],records.bridge[groveDawnKey])
      await p.clock.setFixedTime(week)
      await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
      const {answer}=groveGlasses(pending)
      await grove('taste','glass'+answer,'visit','switch')
      await phase('plan')
      await grove('start','pick1','pick0','pick2','plain','next','pick0','pick0','pick1','gift1')
      await phase('finish')
      const graft=await oakRun()
      assert.ok(graft.won)
      assert.equal(graft.graft,0)
      assert.equal(graft.protected,1)
      assert.deepEqual(graft.origin,g.origin)
      await grove('keep')
      await p.reload()
      await phase('finish')
      await preserved()
      records.graft=await live()
      assert.equal(readGroveDawn(records.graft[groveDawnKey]).due,week+86400000)
      await shot('v47-graft')
      console.log('v47 The Bridge №17 interrupted harvest, old Chapel cutting, new Brook promise, next dawn protected')
    }
  }
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}

const room=(page=p)=>page.locator('#feast[open]')
const btn=(a,page=p)=>room(page).locator('[data-feast="'+a+'"]:visible')
const mode=(m,page=p)=>page.locator('#feast[open][data-mode="'+m+'"]').waitFor()
const tap=async(a,page=p)=>{
  if(TRACE)console.log('tap',a)
  if(!await btn(a,page).count())console.log('Waiting for',a,'in',await room(page).innerText())
  await btn(a,page).last().tap()
}
const getSample=async()=>JSON.parse(await get(sampleKey))
const checkSample=async expected=>{
  const actual=await get(sampleKey)
  assert.deepEqual(JSON.parse(actual),expected,'Table sample changed')
  assert.deepEqual(readFeastDawn(actual),expected,'Table sample failed to restore')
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
    await p.waitForTimeout(70)
    const fit=await root.evaluate((el,i)=>{
      const off=[]
      if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
        off.push('dialog overflow '+(el.scrollHeight-el.clientHeight)+' px')
      for(const b of el.querySelectorAll('button')){
        const r=b.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const id=b.dataset.feast||b.dataset.grove||b.className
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
      if(!visible)fit.push('empty table canvas')
    }
    layouts++
    if(fit.length){bad.push([name,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(name+'-'+width+'x'+height)
  }
}
async function read(){
  const g=readFeast(await get(feastKey))
  assert.ok(g,'Missing or invalid long table')
  return g
}
async function reload(){
  const g=await read(),raw=await get(feastKey),s=await get(sampleKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(feastKey),raw,'Reload changed the current evening')
  assert.equal(await get(sampleKey),s,'Reload changed the sealed glass')
  await preserved()
  return g
}
async function act(a){
  const g=await read(),next=playFeast(g,a)
  assert.notEqual(next,g,'Illegal '+a+' at '+g.mode)
  await tap(a==='arrive'?'walk':a)
  await mode(next.mode)
  const result=await read()
  assert.deepEqual(result,next,'Unexpected state after '+a)
  await preserved()
  return result
}
async function win(plan){
  let g
  for(const a of plan)g=await act(a)
  return g
}
async function courtesy(first){
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(dawn-1000)
    await tab.goto(site+'#long-table')
    await mode((await read()).mode,tab)
    await p.bringToFront()
    await act(first)
    const raw=await get(feastKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('carry',tab)
    assert.equal(await get(feastKey),raw)
  }finally{await tab.close();await p.bringToFront()}
  console.log('Parallel tab catches up without overwriting the current case')
}
async function rehearsal(tag){
  const raw=await get(feastKey)
  await p.goto(site+'#night-rehearsal')
  for(let i=0;i<3;i++)await sequence('little',['oak:0','jump','draw','read'])
  await chapter('little','seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#long-table')
  await room().waitFor()
  await checkSample(tag)
  assert.equal(await get(feastKey),raw,'Rehearsal touched the table')
  console.log('Rehearsal left all five independent real appointments, saves and current table unchanged')
}
async function wake(time,check=false){
  const raw=await get(feastKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  if(check)await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  assert.equal(await get(feastKey),raw)
  await preserved()
}
async function oldDrinks(tag){
  const raw=await get(feastKey)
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
  await checkSample(tag)
  for(const [path,id,key,decode,glasses] of [
    ['leaking-cask','rescue',rescueTagKey,readRescueTag,glassNotes],
    ['two-barrels','twin',twinDawnKey,readTwinDawn,twinGlasses],
    ['cherry-trees','grove',groveDawnKey,readGroveDawn,groveGlasses]
  ]){
    await p.goto(site+'#'+path)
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
    await preserved()
    await checkSample(tag)
  }
  await chapter('grove','feast')
  await room().waitFor()
  assert.equal(await get(feastKey),raw,'Tasting an older appointment changed the table')
  await preserved()
  await checkSample(tag)
  console.log('Second-generation farm drew once. v45 rescue, v46 buyer and v47 orchard samples opened independently a week late')
}
async function morning(tag){
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(dawn,true)
  await layout('ready')
  assert.ok(await btn('taste').count())
  await checkSample(tag)
  await wake(week,true)
  await reload()
  await oldDrinks(tag)
  await tap('taste')
  await mode('dawn')
  await layout('glasses')
  await checkSample(tag)
  const {answer}=feastGlasses(tag)
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#long-table')
    await tap('taste',tab)
    await mode('dawn',tab)
    const other=await btn('glass'+((answer+1)%3),tab).first().boundingBox()
    await p.bringToFront()
    await tap('glass'+answer)
    await tab.bringToFront()
    // The older tab may have redrawn already. Tap the original
    // position to replay the gesture as a user's finger would.
    await tab.touchscreen.tap(other.x+other.width/2,other.y+other.height/2)
    await btn('glass'+((answer+1)%3),tab).first().waitFor({state:'hidden'})
    await p.bringToFront()
  }finally{await tab.close()}
  const tasted=await getSample()
  assert.deepEqual(tasted,{...tag,choice:answer})
  await layout('reveal')
  await tap('back')
  await reload()
  await tap('taste')
  await mode('dawn')
  await checkSample(tasted)
  await tap('back')
  await preserved()
  console.log('Second-tap conflict blocked. Missed-week tasting retained after reload')
  return tasted
}


// Find short legal dinners using the exported choices, then take every
// action through the phone UI. Consecutive bottle switches cancel.
function solve(g,goal){
  const path=[],seen=new Set()
  function next(t){
    if(t.mode==='finish')return goal(t)
    const key=JSON.stringify([t.mode,t.year,t.fills,t.bottle,t.guests,t.first?.hits,t.order,t.history.at(-1)?.startsWith('bottle')])
    if(seen.has(key)||path.length>29)return false
    seen.add(key)
    for(const a of options(t)){
      if(a.startsWith('bottle')&&t.history.at(-1)?.startsWith('bottle'))continue
      const h=playFeast(t,a)
      if(h===t)continue
      path.push(a)
      if(next(h))return true
      path.pop()
    }
    return false
  }
  assert.ok(next(g),'No path to '+goal)
  return path
}
async function janSigns(g){
  assert.equal(g.won,true)
  assert.equal(score(g),4)
  assert.deepEqual(g.fills,[[1,0],[],[1,1]])
  const words=await room().locator('.fe-talk').innerText()
  assert.match(words,/You remembered this time[.]/)
  assert.match(words,/Jan signs the guest book beside № 17[.]/)
  assert.doesNotMatch(words,/Ella signs/)
}
async function playBoth(){
  const table=await read()
  assert.equal(table.mode,'serve')
  assert.equal(table.seed,0)
  assert.equal(table.bottle,1)
  assert.ok(!options(table).includes('pour2'))
  assert.equal(await btn('pour2').isDisabled(),true,'Léa not seated yet')
  const swapped=await act('bottle0')
  assert.equal(swapped.bottle,0)
  await reload()
  assert.deepEqual(await act('bottle1'),table,'Switching back should cancel across reload')
  // Each guest gets exactly one of each. Reverse the order of two gold pours.
  const first=await act('pour0')
  await layout('one')
  assert.ok(!options(first).includes('pour2'))
  await act('pour1')
  await layout('lea')
  await act('pour2')
  await layout('gold')
  assert.equal(await btn('bottle1').isDisabled(),true,'Empty bottle still selectable')
  await reload()
  await win(['pour1','pour2'])
  await layout('toast')
  const opened=await act('toast')
  assert.equal(opened.mode,'night')
  assert.equal(score(opened),2)
  assert.equal(await btn('invite').count(),0,'A short pour offered an unearned second chance')
  await reload()
  await act('undo')
  const night=await act('pour0')
  await layout('first-night')
  assert.equal(night.mode,'night')
  assert.equal(score(night),2)
  assert.match(await btn('invite').innerText(),/Jan.*Léa/)
  const secondChance=await act('invite')
  assert.deepEqual(secondChance.guests,['Rosa',friends[1],'Jan'])
  assert.equal(secondChance.first.invite,true)
  assert.equal(secondChance.wants[2],night.wants[0])
  assert.equal(score(secondChance),2)
  await layout('second-chance')
  await reload()
  const rescued=await win(['pour2','pour2','pour0','pour0','toast'])
  await janSigns(rescued)
  await layout('redeemed')
  assert.deepEqual(await win(Array(5).fill('undo')),secondChance)
  assert.deepEqual(await act('undo'),night,'Undo should restore the exact first night and both invitation choices')
  const withRosa=await act('next')
  assert.deepEqual(withRosa.guests,['Rosa',friends[1],'Léa'])
  assert.equal(withRosa.first.invite,false)
  assert.deepEqual(withRosa.remaining,secondChance.remaining)
  console.log('Short toast kept the original seating. Sharing the last pour let Jan return for two reds, earning a win. Reload and undo retained both options.')
  await layout('rosa-first')
  await reload()
  const missed=await win(solve(withRosa,g=>!g.won))
  assert.equal(missed.won,false)
  await act('again')
  const alternate=await win(['pour0','pour1','pour2','pour2','pour1','pour0'])
  assert.deepEqual(alternate.fills,night.fills)
  assert.equal(score(alternate),score(night))
  const withLea=await act('next')
  assert.deepEqual(withLea.guests,['Léa',friends[2],'Rosa'])
  assert.notDeepEqual(withLea.remaining,withRosa.remaining)
  await layout('lea-first')
  await tap('notes')
  await mode('notes')
  await layout('friends')
  await tap('back')
  await act('pour0')
  await act('bottle0')
  await layout('change')
  const mixed=await act('pour0')
  await reload()
  const done=await win(solve(mixed,g=>g.won&&score(g)===5))
  assert.equal(score(done),5)
  console.log('Same six pours handed to Rosa first or Léa first.',friends[1],'brought lambic.',friends[2],'brought kriek and enabled all five.')
  return done
}
async function inherited({bridge}){
  // Upgrade the exact tab from production, with all previous clocks pending.
  await open('#cherry-trees',bridge,true)
  const doorway=p.locator('#grove[open] [data-grove=feast]')
  await p.locator('#grove[open][data-mode=finish]').waitFor()
  assert.equal(await doorway.count(),0)
  await preserved()
  upgrade()
  await p.reload()
  await doorway.waitFor()
  await layout('orchard',p.locator('#grove[open]'))
  await doorway.tap()
  await mode('yard')
  const start=await read()
  const grove=readGrove(bridge[groveKey])
  assert.deepEqual(start.origin,fromGrove(grove))
  assert.equal(start.origin.number,17)
  assert.equal(start.origin.name,'The Bridge')
  assert.equal(start.origin.tree,'Chapel')
  assert.deepEqual(start.origin.mark,grove.origin.mark)
  await preserved()
  await layout('yard')
  await tap('exit')
  await doorway.waitFor()
  await doorway.tap()
  await mode('yard')
  assert.deepEqual(await read(),start)
  await courtesy('take')
  await layout('carry')
  await reload()
  await act('arrive')
  await layout('serve')
  await tap('notes')
  await mode('notes')
  await layout('guest-book')
  assert.match(await room().innerText(),/apricot/i)
  await tap('back')
  await mode('serve')
  await reload()
  console.log('v47 reload, case, stale delivery and café. The marked oak and all prior clocks survived.')
  const outcome=await playBoth()
  assert.equal(outcome.won,true)
  await layout('winner')
  await reload()
  await tap('keep')
  const pending=await getSample()
  assert.deepEqual(pending,sealFeast(outcome,dawn-1000))
  assert.equal(pending.due,dawn)
  assert.equal(await btn('taste').count(),0)
  await layout('held')
  await rehearsal(pending)
  await reload()
  await act('new')
  await act('take')
  await act('arrive')
  await checkSample(pending)
  const raw=await get(feastKey)
  const tasted=await morning(pending)
  assert.equal(raw,await get(feastKey))
  await tap('taste')
  await tap('visit')
  await mode('confirm')
  await layout('visit')
  await tap('cancel')
  await mode('dawn')
  assert.equal(raw,await get(feastKey),'Declining a return replaced a different evening')
  await tap('visit')
  await tap('switch')
  await mode('serve')
  const later=await reload()
  assert.equal(later.seed,outcome.seed)
  assert.deepEqual(later.origin,outcome.origin)
  assert.equal(later.extra,true)
  await checkSample(tasted)
  await layout('extra')
  await win(solve(await read(),h=>h.won&&score(h)===6))
  await mode('finish')
  await layout('extra-finish')
  await checkSample(tasted)
  assert.equal((await read()).won,true)
  assert.equal(score(await read()),6)
  console.log('Original bottle regained only on confirmation. Extra measure unlocked six favourites.')
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#long-table')
    await tap('taste',tab)
    await tap('visit',tab)
    await mode('confirm',tab)
    const raw=await get(feastKey)
    await p.bringToFront()
    await tap('keep')
    await tab.bringToFront()
    await btn('switch',tab).waitFor({state:'hidden'})
    assert.equal(await get(feastKey),raw)
  }finally{
    await tab.close()
    await p.bringToFront()
  }
  const next=await getSample()
  assert.equal(next.choice,null)
  assert.equal(next.due,week+86400000)
  await wake(week+86400000-1)
  await reload()
  assert.equal(await btn('taste').count(),0)
  await checkSample(next)
  await preserved()
}
async function changes({interrupted,graft,chapel,other}){
  const before=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v47/return-v46.json','utf8')).bridge
  await open('#long-table',before)
  await mode('yard')
  const inherited=fromTwins(readTwin(before[twinKey]))
  assert.deepEqual((await read()).origin,{...inherited,tree:'Chapel'})
  assert.equal(await get(groveKey),null)
  await preserved()
  await open('#cherry-trees',other,true)
  await sequence('grove',['new','start','pick1'])
  storage[groveKey]=await get(groveKey)
  assert.equal(await get(groveDawnKey),null)
  upgrade()
  await p.reload()
  await p.locator('#grove[open][data-mode=pick]').waitFor()
  await p.goto(site+'#long-table')
  await mode('yard')
  assert.deepEqual((await read()).origin,fromGrove(readGrove(storage[groveKey])))
  assert.equal((await read()).origin.tree,'Brook')
  await preserved()
  console.log('A v46 visit kept the old oak. With no tasting held, a paused v47 harvest passed its ribbon on.')
  const offer=readGroveDawn(interrupted[groveDawnKey])
  await open('#long-table',interrupted)
  await mode('yard')
  assert.deepEqual((await read()).origin,fromGrove(offer.run))
  const raw=await get(groveKey)
  await win(['take','arrive','pour0'])
  assert.equal(await get(groveKey),raw)
  const half=await get(feastKey)
  console.log('Paused harvest retained. The finished tasting supplies its cask.')
  await open('#long-table',{...graft,[feastKey]:half},false,week)
  await mode('serve')
  assert.equal(await get(feastKey),half)
  await layout('new-source')
  await tap('fresh')
  await mode('confirm')
  await tap('cancel')
  await mode('serve')
  assert.equal(await get(feastKey),half)
  await tap('fresh')
  await tap('switch')
  await mode('yard')
  const changed=await reload()
  assert.deepEqual(changed.origin,fromGrove(readGrove(graft[groveKey])))
  assert.equal(changed.origin.tree,'Brook')
  assert.equal(changed.origin.number,17)
  console.log('Brook follows Chapel on the same chalk-marked cask, only after confirmation.')
  await open('#long-table',other)
  await mode('yard')
  assert.equal((await read()).origin.number,24)
  await preserved()
  await open('#long-table',chapel,false,Date.parse('2027-03-13T22:00:00-05:00'))
  await mode('yard')
  const old=await read()
  assert.equal(old.origin.name,'Old Chapel')
  assert.equal(old.origin.number,31)
  await win(solve(old,h=>h.won))
  await tap('keep')
  const pending=await getSample()
  assert.equal(pending.due,dawn)
  await wake(dawn-1)
  await reload()
  assert.equal(await btn('taste').count(),0)
  await wake(dawn)
  await tap('taste')
  await mode('dawn')
  const wrong=(feastGlasses(pending).answer+1)%3
  await tap('glass'+wrong)
  await checkSample({...pending,choice:wrong})
  await tap('back')
  await reload()
  await tap('taste')
  await tap('visit')
  await tap('switch')
  await mode('serve')
  assert.equal((await read()).extra,true)
  await preserved()
  console.log('Old Chapel №24 and №31, the short March night and the other tasting response passed.')
}
async function direct({bridge}){
  await open('#long-table')
  await mode('yard')
  const start=await read()
  assert.equal(start.origin.number,31)
  const miss=solve(start,h=>!h.won)
  const result=await win(miss)
  assert.equal(result.won,false)
  await layout('miss')
  await reload()
  await act('undo')
  await act(miss.at(-1))
  await act('again')
  const replay=await read()
  assert.deepEqual(replay.origin,start.origin)
  assert.equal(replay.seed,start.seed)
  const plan=solve(replay,h=>h.won)
  const won=await win(plan)
  assert.equal(won.won,true)
  await layout('retry')
  console.log('Lost, undid, retried the same invitation to win.',miss.join(' '),plan.join(' '))
  const autumn=Date.parse('2027-11-07T05:00:00-05:00')
  await p.clock.setFixedTime(Date.parse('2027-11-06T22:00:00-04:00'))
  await tap('keep')
  const pending=await getSample()
  assert.equal(pending.due,autumn)
  for(const hour of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
    await wake(Date.parse('2027-11-07T'+hour))
    await reload()
    assert.equal(!!await btn('taste').count(),hour.startsWith('05:00:00'))
    await checkSample(pending)
  }
  await tap('taste')
  await mode('dawn')
  await tap('glass0')
  await checkSample({...pending,choice:0})
  const store=await live()
  for(const k of Object.keys(bridge))assert.ok(!(k in store),'Direct visit created '+k)
  console.log('Both 01:30 hours remained pending. Only 05:00 opened the glass. Prior games unstarted.')
}

async function modes({interrupted,other}){
  // Finish an old grove and park the table while a second summer is still open.
  await open('#cherry-trees',other)
  await chapter('grove','feast')
  await mode('yard')
  await win(solve(await read(),g=>g.won))
  await tap('keep')
  const tag=await getSample()
  await checkSample(tag)
  const table=await get(feastKey)
  await p.goto(site+'#games')
  let menu=p.locator('#road[open] [data-road=grove]')
  await menu.waitFor()
  assert.match(await menu.innerText(),/Café.+5 am/i)
  await wake(week)
  assert.match(await menu.innerText(),/Café.+Taste now/i)
  await menu.tap()
  let cafe=p.locator('#grove[open] [data-grove=feast]')
  await cafe.waitFor()
  assert.match(await cafe.innerText(),/Café tasting/i)
  await cafe.tap()
  await mode('finish')
  await checkSample(tag)
  await preserved()
  await open('#games',{...interrupted,[feastKey]:table,[sampleKey]:JSON.stringify(tag)})
  menu=p.locator('#road[open] [data-road=grove]')
  cafe=p.locator('#grove[open] [data-grove=feast]')
  await menu.waitFor()
  assert.match(await menu.innerText(),/Chapel.+5 am/i)
  await menu.tap()
  await p.locator('#grove[open][data-mode=pick]').waitFor()
  assert.match(await cafe.innerText(),/The Long Table/i)
  await wake(week)
  assert.match(await cafe.innerText(),/Café tasting/i)
  await layout('dual-orders',p.locator('#grove[open]'))
  await cafe.tap()
  await mode('finish')
  await layout('mixed-return')
  await tap('taste')
  await mode('dawn')
  assert.match(await room().innerText(),/24/)
  await checkSample(tag)
  assert.equal(await get(feastKey),table)
  await preserved()
  console.log('Menu and paused harvest woke up with café tasting, while a competing orchard appointment kept its own flag.')
}

async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open('#long-table')
  await mode('yard')
  const plan=solve(await read(),h=>h.won)
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:feastKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('yard')
  assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
  const choose=a=>btn(a==='arrive'?'walk':a).last().press('Enter')
  for(const a of plan)await choose(a)
  await mode('finish')
  assert.equal(await get(feastKey),broken)
  await choose('undo')
  await mode('serve')
  await choose(plan.at(-1))
  await mode('finish')
  if(await btn('keep').count()&&await btn('keep').first().isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(feastKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#grove[open]').waitFor()
  console.log('Keyboard route, unsaved warning, quota failure, undo, repeat and Escape')
}
// A representative offline run without a network request. Explicit CASE
// selection also allows the full multi-profile suite on the one-file build.
async function secondChance({bridge}){
  await open('#long-table',bridge)
  await mode('yard')
  assert.deepEqual((await read()).origin,fromGrove(readGrove(bridge[groveKey])))
  await win(['take','arrive','pour0','pour1','pour2','pour1','pour2','pour0'])
  await layout('invitation')
  await act('invite')
  const second=await reload()
  assert.deepEqual(second.guests,['Rosa',friends[1],'Jan'])
  const redeemed=await win(['pour2','pour2','pour0','pour0','toast'])
  await janSigns(redeemed)
  await layout('redeemed')
  await tap('keep')
  const tag=await getSample()
  assert.equal(tag.due,dawn)
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(week)
  await reload()
  await tap('taste')
  const {answer}=feastGlasses(tag)
  await tap('glass'+answer)
  await checkSample({...tag,choice:answer})
  await tap('visit')
  await tap('switch')
  const extra=await reload()
  assert.equal(extra.extra,true)
  assert.equal(extra.origin.number,17)
  await layout('extra')
  await preserved()
  console.log('Returning guest, four favourites, saved dawn, late tasting and replay',PORTABLE?'in the single-file build':'in the production build')
}
async function replay(records){
  const tests={inherited,changes,direct,modes,storageFailure}
  if((PORTABLE&&!process.env.CASE)||process.env.CASE==='secondChance')return secondChance(records)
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
