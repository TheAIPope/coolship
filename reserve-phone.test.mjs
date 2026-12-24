// Disposable Chromium touch profiles. All requests are served from built files.
// Regenerate the historical fixtures when needed with
// BASELINE=1 LEGACY=scratch/v48/v47 node feast-phone.test.mjs
// BASELINE=1 LEGACY=scratch/v49/v48 node reserve-phone.test.mjs
// REUSE=1 BUILD=dist node reserve-phone.test.mjs
// SAFE=1 tests insets, PORTABLE=1 the embedded file, TRACE=1 prints the displayed text.
// CASE=card exercises the inherited recipe and its morning copy alone.
// RUN= adds a suffix to the artifact directory so multiple tests can run in isolation.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bookKey} from './night-watch.js'
import {readSample as readRescueTag,dawnKey as rescueTagKey,glassNotes} from './rescue.js'
import {twinDawnKey,readTwinDawn,twinGlasses} from './twin.js'
import {groveKey,groveDawnKey,readGrove,readGroveDawn,groveGlasses} from './grove.js'
import {feastKey,feastDawnKey,score,readFeast,fromGrove,readFeastDawn,feastGlasses} from './feast.js'

import {reserveKey,reserveDawnKey as sampleKey,fromTable,readReserve,playReserve,sealReserve,readReserveDawn,reserveGlasses,result} from './reserve.js'

const {BUILD='dist',LEGACY='scratch/v49/v48',REUSE,BASELINE,SAFE,QUICK,PORTABLE,RUN='',TRACE,CASE}=process.env
const dir='scratch/v49/return'+RUN,fixture='scratch/v49/return-v48.json',site='https://coolship.test/'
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
    delete storage[reserveKey]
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
  // Real interactions on the previous bundle. Claim a seat for the missed
  // guest, host a perfect second gathering, and sell a different cask.
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v48/return-v47.json','utf8'))
  const records={}
  for(const [name,actions,oak,guest] of [
    ['bridge','012120i2200t',17,'Jan'],
    ['chapel','012210n012g012',31,'Nina'],
    ['other','001122n001g122',24,'Piet'],
    ['graft','012210n012g012',17,'Nina']
  ]){
    await open('#cherry-trees',old[name],true,name==='graft'?week+1000:dawn-1000)
    await chapter('grove','feast')
    const mode=m=>p.locator('#feast[open][data-mode="'+m+'"]').waitFor()
    await mode('yard')
    const act=[...actions].map(x=>({i:'invite',n:'next',t:'toast',g:'bottle0'}[x]??'pour'+x))
    await sequence('feast',['take','walk',...act])
    await mode('finish')
    const g=readFeast(await get(feastKey))
    assert.equal(g.won,true)
    assert.deepEqual(g.origin,fromGrove(readGrove(storage[groveKey])))
    assert.equal(g.origin.number,oak)
    assert.ok(g.origin.mark.length>=4)
    assert.match(await p.locator('#feast .fe-talk').innerText(),new RegExp(guest+' signs the guest book beside № '+oak))
    if(name!=='other')await chapter('feast','keep')
    await p.reload()
    await mode('finish')
    await preserved()
    records[name]=await live()
    assert.deepEqual(readFeast(records[name][feastKey]),g)
    await shot('v48-'+name)
    console.log('v48',g.origin.name,'№'+oak,g.origin.mark.length,'points',g.origin.tree,guest,score(g),'favourites')
    if(name==='bridge'){
      const held=readFeastDawn(records.bridge[feastDawnKey])
      assert.equal(held.choice,null)
      assert.equal(held.due,dawn)
      await sequence('feast',['new','take','walk','pour0'])
      await mode('serve')
      records.interrupted=await live()
      assert.equal(records.interrupted[feastDawnKey],records.bridge[feastDawnKey])
      await p.reload()
      await mode('serve')
      await preserved()
    }
  }
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}

const room=(page=p)=>page.locator('#reserve[open]')
const btn=(a,page=p)=>room(page).locator('[data-reserve="'+a+'"]:visible').last()
const mode=(m,page=p)=>page.locator('#reserve[open][data-mode="'+m+'"]').waitFor()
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
        const id=b.dataset.reserve||b.dataset.feast||b.className
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top<i.top-1||r.left<i.left-1||r.right>innerWidth+1-i.right||r.bottom>innerHeight+1-i.bottom)
          off.push(id+' offscreen')
        else if(!b.disabled&&!b.contains(hit))off.push(id+' covered')
        else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)off.push(id+' clipped')
      }
      const scene=el.querySelector('.rs-view canvas')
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

const held=async()=>readReserveDawn(await get(sampleKey))
async function read(){
  const g=readReserve(await get(reserveKey))
  assert.ok(g,'No valid family reserve in this tab')
  return g
}
async function reload(){
  const g=await read(),raw=await get(reserveKey),sample=await get(sampleKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(reserveKey),raw,'Reload changed the current reserve')
  assert.equal(await get(sampleKey),sample,'Reload changed the sealed glass')
  await preserved()
  return g
}
async function act(a){
  const g=await read(),next=playReserve(g,a)
  assert.notEqual(next,g,'Illegal '+a+' at '+g.mode)
  await tap(a)
  await mode(next.mode)
  assert.deepEqual(await read(),next,'Unexpected state after '+a)
  await preserved()
  return next
}
async function play(plan){
  let g
  for(const a of plan.split(' '))g=await act(a)
  return g
}
async function compareNotes(name){
  const g=await read()
  await tap('book')
  await mode('book')
  await layout(name)
  assert.match(await room().innerText(),/Honey/i)
  await tap('back')
  await mode(g.mode)
  assert.deepEqual(await read(),g)
}
async function wake(time){
  const raw=await get(reserveKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  assert.equal(await get(reserveKey),raw)
  await preserved()
}
async function stale(){
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(dawn-1000)
    await tab.goto(site+'#family-reserve')
    await mode('keeper',tab)
    await p.bringToFront()
    await act('look0')
    const raw=await get(reserveKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('chalk',tab)
    assert.equal(await get(reserveKey),raw)
  }finally{await tab.close();await p.bringToFront()}
  console.log('Stale keeper tab caught up without erasing the barrel selection')
}
async function rehearsal(tag){
  const raw=await get(reserveKey)
  await p.goto(site+'#night-rehearsal')
  for(let i=0;i<3;i++)await sequence('little',['oak:0','jump','draw','read'])
  await chapter('little','seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#family-reserve')
  await room().waitFor()
  assert.deepEqual(await held(),tag)
  assert.equal(await get(reserveKey),raw,'Rehearsal touched the reserve')
  console.log('Rehearsal left six independent appointments, the story and family farms unchanged')
}
async function legacyVisits(tag){
  const raw=await get(reserveKey)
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
    ['long-table','feast',feastDawnKey,readFeastDawn,feastGlasses]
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
    await p.locator('#'+(id==='twin'?'twins':id)+'[open]').waitFor()
    await preserved()
    assert.deepEqual(await held(),tag)
  }
  await layout('also-ready',p.locator('#feast[open]'))
  await chapter('feast','reserve')
  await room().waitFor()
  assert.equal(await get(reserveKey),raw,'Tasting a previous sample changed the reserve')
  await preserved()
  assert.deepEqual(await held(),tag)
  console.log('Farm opened once. Rescue, buyer, orchard and café tastings opened independently a week late')
}
async function morning(tag){
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(dawn)
  await btn('taste').waitFor()
  await layout('ready')
  assert.deepEqual(await held(),tag)
  await wake(week)
  await reload()
  await legacyVisits(tag)
  await tap('taste')
  await mode('dawn')
  await layout('glasses')
  const {answer}=reserveGlasses(tag)
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#family-reserve')
    await room(tab).waitFor()
    await tap('taste',tab)
    await mode('dawn',tab)
    const other=await btn('glass'+(1-answer),tab).boundingBox()
    await p.bringToFront()
    await tap('glass'+answer)
    await tab.bringToFront()
    // Finger aimed at a different glass before the other tab refreshed.
    await tab.touchscreen.tap(other.x+other.width/2,other.y+other.height/2)
    await btn('glass'+(1-answer),tab).waitFor({state:'hidden'})
    await p.bringToFront()
  }finally{await tab.close()}
  const tasted=await held()
  assert.deepEqual(tasted,{...tag,choice:answer})
  await layout('reveal')
  await tap('back')
  await reload()
  await tap('taste')
  await mode('dawn')
  assert.deepEqual(await held(),tasted)
  await tap('back')
  await preserved()
  console.log('Second answer on a stale tab refused. A late tasting survives reload')
  return tasted
}

const picks='look0 stamp look1 stamp',offer='share0 keys wait'
const blend='pour0 pour0 pour1 pour1 pour1 pour2 serve'
const win=[picks,offer,blend].join(' ')
async function mark(){
  const board=room().locator('.rs-sign canvas')
  const {x,y,width,height}=await board.boundingBox()
  const cdp=await ctx.newCDPSession(p)
  const send=(type,u,v)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,
    touchPoints:u==null?[]:[{x:x+width*u,y:y+height*v}]})
  await send('Start',.23,.78)
  await send('Move',.37,.33)
  await send('Cancel')
  const before=await read()
  assert.equal(before.mode,'chalk')
  await send('Start',.23,.78)
  for(const coords of [[.28,.54],[.37,.33],[.48,.46],[.61,.57],[.76,.28],[.89,.4]])await send('Move',...coords)
  await send('End')
  await cdp.detach()
  const g=await read()
  assert.equal(g.mode,'offer')
  assert.ok(g.marks[1].length>=4,'Custom drawing missing')
  assert.deepEqual(g.origin,before.origin)
  return g
}
async function inherited({bridge}){
  await open('#long-table',bridge,true)
  const door=p.locator('#feast[open] [data-feast=reserve]')
  await p.locator('#feast[open][data-mode=finish]').waitFor()
  assert.equal(await door.count(),0)
  await preserved()
  upgrade()
  await p.reload()
  await door.waitFor()
  await layout('table',p.locator('#feast[open]'))
  await door.tap()
  await mode('keeper')
  const start=await read()
  assert.deepEqual(start.origin,fromTable(readFeast(bridge[feastKey])))
  assert.equal(start.origin.who,'Jan')
  assert.equal(start.origin.number,17)
  assert.equal(start.origin.name,'The Bridge')
  assert.deepEqual(start.origin.mark,readFeast(bridge[feastKey]).origin.mark)
  assert.match(await room().innerText(),/Jan/)
  await layout('keeper')
  await tap('exit')
  await door.tap()
  await mode('keeper')
  assert.deepEqual(await read(),start)
  await stale()
  await layout('chalk')
  await reload()
  await act('stamp')
  await layout('heir')
  await act('look1')
  await layout('draw')
  const chalked=await mark()
  assert.deepEqual(chalked.marks[0],start.origin.mark)
  await layout('offer')
  await compareNotes('rent-notes')
  assert.deepEqual(await reload(),chalked)
  await act('share0')
  await layout('hand')
  await reload()
  await act('keys')
  await layout('decide')
  await compareNotes('cellar-notes')
  const bench=await act('wait')
  await layout('bench')
  await compareNotes('last-notes')
  await reload()
  assert.deepEqual(bench.origin,start.origin)
  assert.deepEqual(bench.marks,chalked.marks)
  console.log('v48 Jan followed The Bridge № 17 to the rack. Cancelled stroke refused, second custom sign survived the handover and reload.')
  // Reverse the active glass, then compare the result to a normal service.
  await act('cup1')
  await act('pour2')
  await layout('cafe')
  await reload()
  await act('undo')
  await act('cup0')
  await act('pour1')
  assert.deepEqual(await act('reset'),bench)
  await play('pour0 pour0 pour1')
  await layout('anniversary')
  await reload()
  await play('pour1 pour1 pour2')
  await layout('both')
  const result=await act('serve')
  assert.equal(result.won,true)
  assert.match(await room().innerText(),/I’d know № 17/)
  await layout('success')
  await reload()
  await tap('keep')
  const pending=await held()
  assert.deepEqual(pending,sealReserve(result,dawn-1000))
  assert.equal(pending.due,dawn)
  assert.equal(await btn('taste').count(),0)
  await layout('held')
  await rehearsal(pending)
  await reload()
  await play('new look2 stamp')
  assert.deepEqual(await held(),pending)
  const raw=await get(reserveKey)
  const tasted=await morning(pending)
  assert.equal(raw,await get(reserveKey))
  await tap('taste')
  await tap('visit')
  await mode('confirm')
  await layout('visit')
  await tap('cancel')
  await mode('dawn')
  assert.equal(raw,await get(reserveKey),'Declining a visit erased the new vintage')
  await tap('visit')
  await tap('switch')
  await mode('keeper')
  const restored=await reload()
  assert.equal(restored.seed,result.seed)
  assert.deepEqual(restored.origin,result.origin)
  assert.equal(restored.bonus,true)
  assert.deepEqual(await held(),tasted)
  await layout('bonus')
  const again=await play(win)
  assert.equal(again.won,true)
  assert.deepEqual(again.marks,chalked.marks)
  await layout('bonus-finish')
  console.log('Original guest and marks restored only on confirmation. Replay won with the morning bonus.')
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#family-reserve')
    await mode('finish',tab)
    await tap('taste',tab)
    await tap('visit',tab)
    await mode('confirm',tab)
    const raw=await get(reserveKey)
    await p.bringToFront()
    await tap('keep')
    await tab.bringToFront()
    await btn('switch',tab).waitFor({state:'hidden'})
    assert.equal(await get(reserveKey),raw)
  }finally{
    await tab.close()
    await p.bringToFront()
  }
  const next=await held()
  assert.equal(next.choice,null)
  assert.equal(next.due,week+86400000)
  await wake(next.due-1)
  await reload()
  assert.equal(await btn('taste').count(),0)
  assert.deepEqual(await held(),next)
  await preserved()
}
async function changes({interrupted,graft,chapel,other}){
  await open('#family-reserve',interrupted)
  await mode('keeper')
  const saved=readFeastDawn(interrupted[feastDawnKey]).run
  assert.deepEqual((await read()).origin,fromTable(saved))
  await play('look0 stamp')
  const middle=await get(reserveKey)
  await open('#family-reserve',{...graft,[reserveKey]:middle},false,week+1000)
  await mode('heir')
  assert.equal(await get(reserveKey),middle)
  await layout('new-invitation')
  await tap('fresh')
  await mode('confirm')
  await layout('switch')
  await tap('cancel')
  await mode('heir')
  assert.equal(await get(reserveKey),middle)
  await tap('fresh')
  await tap('switch')
  await mode('keeper')
  const changed=await reload()
  assert.deepEqual(changed.origin,fromTable(readFeast(graft[feastKey])))
  assert.equal(changed.origin.tree,'Brook')
  assert.equal(changed.origin.number,17)
  assert.equal(changed.origin.who,'Nina')
  console.log('Held Jan dinner survived an interrupted return. Only confirmation let Nina replace Jan at the same cask.')
  await open('#family-reserve',other)
  await mode('keeper')
  assert.equal((await read()).origin.number,24)
  assert.equal((await read()).origin.who,'Piet')
  await preserved()
  await open('#family-reserve',chapel,false,Date.parse('2027-03-13T22:00:00-05:00'))
  await mode('keeper')
  const old=await read()
  assert.equal(old.origin.name,'Old Chapel')
  assert.equal(old.origin.number,31)
  assert.equal(old.origin.who,'Nina')
  await play(win)
  await tap('keep')
  const pending=await held()
  assert.equal(pending.due,dawn)
  await wake(dawn-1)
  await reload()
  assert.equal(await btn('taste').count(),0)
  await wake(dawn)
  await tap('taste')
  await mode('dawn')
  const wrong=1-reserveGlasses(pending).answer
  await tap('glass'+wrong)
  assert.deepEqual(await held(),{...pending,choice:wrong})
  await tap('back')
  await reload()
  await tap('taste')
  await tap('visit')
  await tap('switch')
  await mode('keeper')
  assert.equal((await read()).bonus,true)
  await preserved()
  console.log('Piet on Old Chapel № 24, Nina on № 31, short March night and other dawn answer passed')
}
const sale='sell0 keys wait'
const noOld='pour1 pour2 pour2 pour1 pour1 pour2 serve'
const restored='pour0 pour2 pour2 pour1 pour1 pour2 serve'

async function direct({bridge}){
  await open('#family-reserve')
  await mode('keeper')
  const start=await read()
  assert.equal(start.origin.number,31)
  assert.equal(start.origin.who,'Léa')
  await layout('direct')
  await play(picks+' sell0')
  await layout('sold')
  await act('keys')
  await layout('choice')
  await act('wait')
  await layout('short')
  const missed=await play(noOld)
  assert.equal(missed.won,false)
  await layout('lost')
  await reload()
  await act('undo')
  assert.deepEqual(await act('serve'),missed)
  const back=await act('rewind')
  assert.equal(back.mode,'decide')
  assert.equal(back.sold,0)
  assert.deepEqual(back.marks,missed.marks)
  await act('cool2')
  const recovered=await play(noOld)
  assert.equal(recovered.won,true)
  assert.deepEqual(recovered.fills,missed.fills)
  await layout('recovered')
  const retry=await act('again')
  assert.deepEqual(retry.origin,start.origin)
  assert.equal(retry.seed,start.seed)
  assert.equal((await play(win)).won,true)
  console.log('Starting fresh, sold № 31 and failed. Rewound to chill № 68. Both orders won with the same six pours.')
  const autumn=Date.parse('2027-11-07T05:00:00-05:00')
  await p.clock.setFixedTime(Date.parse('2027-11-06T22:00:00-04:00'))
  await tap('keep')
  const pending=await held()
  assert.equal(pending.due,autumn)
  for(const hour of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
    await wake(Date.parse('2027-11-07T'+hour))
    await reload()
    assert.equal(!!await btn('taste').count(),hour.startsWith('05:00:00'))
    assert.deepEqual(await held(),pending)
  }
  await tap('taste')
  await mode('dawn')
  await tap('glass0')
  assert.deepEqual(await held(),{...pending,choice:0})
  const store=await live()
  for(const k of Object.keys(bridge))assert.ok(!(k in store),'Direct visit created '+k)
  console.log('Both 01:30 hours remained pending. Only 05:00 opened the glass, without starting prior chapters.')
}
async function entry(){
  await open('#games')
  await p.locator('#road[open] [data-road=grove]').tap()
  await chapter('grove','feast')
  const door=p.locator('#feast[open] [data-feast=reserve]')
  await door.waitFor()
  await layout('yard',p.locator('#feast[open]'))
  await door.tap()
  await mode('keeper')
  await play(win)
  await tap('keep')
  const tag=await held()
  const raw=await get(reserveKey)
  await tap('exit')
  await door.waitFor()
  await wake(week)
  await layout('yard-late',p.locator('#feast[open]'))
  await door.tap()
  await mode('finish')
  await tap('taste')
  await mode('dawn')
  assert.deepEqual(await held(),tag)
  assert.equal(await get(reserveKey),raw)
  console.log('Reached a first reserve via the orchard and yard. A missed week left both glasses on hold.')
}
async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open('#family-reserve')
  await mode('keeper')
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:reserveKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('keeper')
  assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
  const choose=a=>btn(a).press('Enter')
  for(const a of win.split(' '))await choose(a)
  await mode('finish')
  assert.equal(await get(reserveKey),broken)
  await choose('undo')
  await mode('bench')
  await choose('serve')
  await mode('finish')
  if(await btn('keep').count()&&await btn('keep').isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(reserveKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#feast[open]').waitFor()
  console.log('Keyboard route, unsaved warning, quota failure, undo, repeat and Escape')
}
async function dawnSale({bridge}){
  await open('#family-reserve',bridge)
  await mode('keeper')
  const initial=await read()
  assert.equal(initial.origin.who,'Jan')
  await play(picks+' '+sale)
  await layout('sold-wait')
  const miss=await play(noOld)
  assert.equal(miss.won,false)
  await layout('missed-order')
  await tap('keep')
  const tag=await held()
  assert.equal(tag.due,dawn)
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(week)
  await reload()
  await tap('taste')
  const {answer}=reserveGlasses(tag)
  await tap('glass'+answer)
  assert.deepEqual(await held(),{...tag,choice:answer})
  await tap('visit')
  await tap('switch')
  const replay=await reload()
  assert.equal(replay.bonus,true)
  assert.deepEqual(replay.origin,initial.origin)
  await play(picks+' '+sale)
  await layout('second-sale')
  const served=await play(restored)
  assert.equal(served.won,true)
  assert.equal(served.sold,miss.sold)
  assert.equal(served.cold,miss.cold)
  assert.deepEqual(served.marks,miss.marks)
  assert.ok(result(served).perfect)
  await layout('both-exact')
  await preserved()
  console.log('Selling № 17 and waiting failed before dawn. Same plan a week later earned both exact targets.',PORTABLE?'Single file':'Production')
}
async function card({bridge}){
  await open('#family-reserve',bridge)
  await mode('keeper')
  const original=await play(win)
  assert.ok(result(original).perfect)
  await tap('keep')
  const pending=await held()
  const saved={seed:original.seed,fills:original.fills}
  const short=await play('new '+picks+' '+sale)
  assert.deepEqual(short.card,saved)
  assert.equal(short.seed,1)
  assert.equal(await btn('repeat').count(),0)
  assert.match(await room().innerText(),/Short on № 17/)
  await layout('card-short')
  await reload()
  // Review the rent agreement, this time retaining the family cask.
  const ready=await play('undo undo undo '+offer)
  assert.deepEqual(ready.card,saved)
  await layout('card-stocked')
  await reload()
  const repeated=await act('repeat')
  assert.deepEqual(repeated.fills,saved.fills)
  assert.equal(result(repeated).won,false)
  await layout('card-tried')
  await reload()
  assert.equal((await act('serve')).won,false)
  await act('again')
  assert.deepEqual((await reload()).card,saved,'Lost order erased the first recipe')
  await play(picks+' '+offer+' repeat')
  await tap('trade')
  await mode('trade')
  await layout('card-first')
  await tap('trade2')
  await layout('card-second')
  assert.equal(await btn('trade0').isEnabled(),false)
  await tap('trade2')
  await mode('bench')
  const exchanged=await reload()
  assert.ok(result(exchanged).won)
  assert.deepEqual(exchanged.fills,[[0,0,2],[1,1,1]])
  await layout('card-swap')
  assert.deepEqual(await act('undo'),repeated)
  await tap('trade')
  await tap('trade2')
  await tap('trade2')
  const winner=await act('serve')
  await layout('card-saved')
  assert.ok(winner.won)
  assert.deepEqual((await act('new')).card,{seed:1,fills:winner.fills})
  await reload()
  assert.deepEqual(await held(),pending)
  // One week later the saved tasting should restore the earlier measures,
  // without inheriting the more recent successful revision.
  await wake(week)
  await tap('taste')
  await tap('glass'+reserveGlasses(pending).answer)
  await tap('visit')
  await tap('switch')
  await mode('keeper')
  const comeback=await reload()
  assert.deepEqual(comeback.card,saved)
  assert.equal(comeback.bonus,true)
  assert.deepEqual((await play(picks+' '+offer+' repeat')).fills,original.fills)
  assert.ok(result(await act('serve')).perfect)
  console.log('Recipe unavailable after a sale, restored on rent change. Different vintage needed one exchange. Dawn replay recovered the earlier recipe.')
}
async function replay(records){
  const tests={inherited,changes,direct,entry,storageFailure,dawnSale,card}
  for(const key of CASE?.split(',')||(PORTABLE?['dawnSale']:Object.keys(tests))){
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
