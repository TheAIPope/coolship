// Actual v46 production bundle and disposable phone profiles. No remote requests.
// Regenerate the older reader history first if needed with
// BASELINE=1 LEGACY=scratch/v46/v45 node twin-phone.test.mjs
// BASELINE=1 LEGACY=scratch/v47/v46 node grove-phone.test.mjs
// REUSE=1 BUILD=dist node grove-phone.test.mjs
// SAFE=1 for simulated notch, QUICK=1 PORTABLE=1 for single-file.
// RUN= adds a suffix for parallel runs. TRACE=1 logs player-facing copy.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bookKey} from './night-watch.js'
import {readSample as readRescueTag,dawnKey as rescueTagKey,glassNotes} from './rescue.js'
import {readTwin,twinKey,twinDawnKey,readTwinDawn,twinGlasses} from './twin.js'

import {groveKey,groveDawnKey as sampleKey,newGrove,readGrove,options,playGrove,fromTwins,groveGlasses} from './grove.js'

const {BUILD='dist',LEGACY='scratch/v47/v46',REUSE,BASELINE,SAFE,QUICK,PORTABLE,RUN='',TRACE}=process.env
const dir='scratch/v47/return'+RUN,fixture='scratch/v47/return-v46.json',site='https://coolship.test/'
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),week=dawn+7*86400000
const viewport={width:390,height:844}
const sizes=QUICK?[[390,844]]:SAFE?[[844,338],[390,664],[844,390],[390,844]]:
  [[320,568],[568,320],[667,375],[844,338],[360,640],[844,390],[390,844]]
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

async function chalk(){
  const cdp=await ctx.newCDPSession(p)
  try{
    const sign=p.locator('#twins .tw-write canvas')
    const r=await sign.boundingBox()
    const points=[[.18,.85],[.28,.43],[.46,.21],[.6,.37],[.7,.6],[.82,.78],[.3,.56]]
    for(const [i,[x,y]] of points.entries())await cdp.send('Input.dispatchTouchEvent',{
      type:i?'touchMove':'touchStart',touchPoints:[{x:r.x+x*r.width,y:r.y+y*r.height}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await p.locator('#twins[data-mode=hold]').waitFor()
    assert.ok(readTwin(await get(twinKey)).marks[1].length>=3)
  }finally{await cdp.detach()}
}
async function baseline(){
  if(REUSE)return JSON.parse(readFileSync(fixture,'utf8'))
  // This earlier-stage fixture carries a taught second-generation brewer,
  // the 1978 family appointment, the 1997 tour and both unclaimed drinks.
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v46/return-v45.json','utf8'))
  const records={}
  for(const [name,store,plan,finish] of [
    ['bridge',old.bridge,'sell0','bbbb'],
    ['chapel',old.borrowed,'credit','bbbb'],
    ['other',old.borrowed,'sell1','aaaa']
  ]){
    await open('#two-barrels',store,true)
    await p.locator('#twins[open][data-mode=fill]').waitFor()
    await sequence('twin',['fill','stamp'])
    if(name==='bridge')await chalk()
    else await chapter('twin','stamp')
    await sequence('twin',['age','taste1','taste0',plan])
    const half=await live()
    if(name==='chapel')records.half=half
    const tastes=['taste0','taste1'].filter((_,i)=>plan!=='sell'+i)
    await sequence('twin',[...tastes,'age',...tastes,'bench',...finish,'serve'])
    await p.locator('#twins[open][data-mode=result]').waitFor()
    const game=readTwin(await get(twinKey))
    assert.equal(game.lot.name,name==='bridge'?'The Bridge':'Old Chapel')
    assert.equal(game.plan,plan)
    assert.equal(game.won,plan!=='sell1')
    await chapter('twin','keep')
    const tag=readTwinDawn(await get(twinDawnKey))
    assert.equal(tag.due,dawn)
    assert.deepEqual(tag.run,game)
    assert.equal(tag.choice,null)
    await p.reload()
    await p.locator('#twins[open][data-mode=result]').waitFor()
    await preserved()
    await shot('v46-'+name)
    records[name]=await live()
    console.log('v46',game.lot.name,[game.lot.number,game.lot.partner],game.plan,game.won?'favourite':'sold the wrong cask',
      'chalk lengths',game.marks.map(x=>x.length))
    if(name==='bridge'){
      assert.equal(game.lot.partner,17)
      await sequence('twin',['new','fill','stamp'])
      const active=readTwin(await get(twinKey))
      assert.equal(active.mode,'mark')
      records.interrupted=await live()
      assert.equal(records.interrupted[twinDawnKey],records.bridge[twinDawnKey])
      await preserved()
    }
  }
  await open('#two-barrels',records.bridge,true)
  await p.clock.setFixedTime(dawn)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await chapter('twin','taste')
  await p.locator('#twins[open][data-mode=dawn]').waitFor()
  await preserved()
  await p.goto(site+'#leaking-cask')
  await chapter('rescue','taste')
  await p.locator('#rescue[open][data-mode=dawn]').waitFor()
  await preserved()
  await p.goto(site+'#night-cellar')
  await p.locator('#little-cellar[open][data-mode=ready]').waitFor()
  await preserved()
  console.log('v46 old farm, rescue and buyer sample all ready at 5 am, all three untouched')
  if(BASELINE)writeFileSync(fixture,JSON.stringify(records))
  return records
}
const room=(page=p)=>page.locator('#grove[open]')
const btn=(a,page=p)=>room(page).locator('[data-grove="'+a+'"]:visible')
const mode=(m,page=p)=>page.locator('#grove[open][data-mode="'+m+'"]').waitFor()
const tap=async(a,page=p)=>{
  if(TRACE)console.log('tap',a)
  if(!await btn(a,page).count())console.log('Waiting for',a,'in',await room(page).innerText())
  await btn(a,page).last().tap()
}
const getSample=async()=>JSON.parse(await get(sampleKey))
const checkSample=async expected=>assert.deepEqual(await getSample(),expected,'Orchard sample changed')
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
        const id=b.dataset.grove||b.dataset.twin||b.className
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
      if(!visible)fit.push('empty orchard canvas')
    }
    layouts++
    if(fit.length){bad.push([name,width,height,...fit]);console.log('Layout',bad.at(-1))}
    if(process.env.SHOTS||width===390&&height===844||fit.length)await shot(name+'-'+width+'x'+height)
  }
}
async function read(){
  const g=readGrove(await get(groveKey))
  assert.ok(g,'Missing or invalid orchard')
  return g
}
async function reload(){
  const g=await read(),raw=await get(groveKey),s=await get(sampleKey)
  await p.reload()
  await mode(g.mode)
  assert.equal(await get(groveKey),raw,'Reload changed the current summer')
  assert.equal(await get(sampleKey),s,'Reload changed the sealed glass')
  await preserved()
  return g
}
async function act(a){
  const g=await read(),next=playGrove(g,a)
  assert.notEqual(next,g,'Illegal '+a+' at '+g.mode)
  await tap(a)
  await mode(next.mode)
  const result=await read()
  assert.deepEqual(result,next,'Unexpected state after '+a)
  await preserved()
  return result
}
// Both a misplaced basket and a cancelled touch should leave the crop
// alone. Only a release over Jan's order should split the harvest.
async function dragGift(a){
  assert.match(a,/^gift[012]$/)
  const before=await read(),after=playGrove(before,a)
  assert.equal(before.mode,'divide')
  const cdp=await ctx.newCDPSession(p)
  const center=async locator=>{
    const {x,y,width,height}=await locator.boundingBox()
    return {x:x+width/2,y:y+height/2}
  }
  try{
    for(const [order,cancel] of [[1,false],[0,true],[0,false]]){
      const source=await center(btn(a)),target=await center(room().locator('.gr-orders>div').nth(order))
      for(let i=0;i<=5;i++){
        const x=source.x+i*(target.x-source.x)/5,y=source.y+i*(target.y-source.y)/5
        await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]})
      }
      await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
      const expected=cancel||order?before:after
      await mode(expected.mode)
      assert.deepEqual(await read(),expected,'Only Jan should receive an intentional delivery')
      await preserved()
    }
  }finally{await cdp.detach()}
  console.log('Dragged a basket to Rosa, cancelled a second touch, delivered once to Jan')
  return after
}
async function win(plan){
  let g
  for(const a of plan)g=await act(a)
  return g
}
// A local solver finds one route before the player takes it. This does
// not skip the UI. Every action, including wrong guesses, uses a touch.
function solve(g,goal,keep=()=>true){
  const route=[]
  const seen=new Set()
  function find(h){
    if(h.mode==='finish')return goal(h,route)
    const id=JSON.stringify([h.mode,h.year,h.picked,h.stock,h.protected,h.winters])
    if(seen.has(id)||route.length>12)return false
    seen.add(id)
    for(const a of options(h)){
      if(!/^(start|pick[012]|plain|gift[012]|next)$/.test(a)||!keep(h,a))continue
      const t=playGrove(h,a)
      if(t===h)continue
      route.push(a)
      if(find(t))return true
      route.pop()
    }
    return false
  }
  assert.ok(find(g),'No route from '+g.mode+' for '+goal)
  return route
}
async function courtesy(first){
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(dawn-1000)
    await tab.goto(site+'#cherry-trees')
    await mode((await read()).mode,tab)
    await p.bringToFront()
    await act(first)
    const raw=await get(groveKey)
    await tab.bringToFront()
    await mode('stale',tab)
    await tap('reload',tab)
    await mode('pick',tab)
    assert.equal(await get(groveKey),raw)
  }finally{await tab.close();await p.bringToFront()}
  console.log('Parallel tab catches up without overwriting the current promise')
}
async function rehearsal(tag){
  const raw=await get(groveKey)
  await p.goto(site+'#night-rehearsal')
  for(let i=0;i<3;i++)await sequence('little',['oak:0','jump','draw','read'])
  await chapter('little','seal')
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await preserved()
  await p.goto(site+'#cherry-trees')
  await room().waitFor()
  await checkSample(tag)
  assert.equal(await get(groveKey),raw,'Rehearsal touched the orchard')
  console.log('Rehearsal left all four real appointments, saves and current harvest unchanged')
}
async function wake(time,check=false){
  const raw=await get(groveKey)
  await p.clock.setFixedTime(time)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  if(check)await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  assert.equal(await get(groveKey),raw)
  await preserved()
}
async function oldDrinks(tag){
  const raw=await get(groveKey)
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
    ['two-barrels','twin',twinDawnKey,readTwinDawn,twinGlasses]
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
  await chapter('twin','grove')
  await room().waitFor()
  assert.equal(await get(groveKey),raw,'Tasting an older appointment changed the orchard')
  await preserved()
  await checkSample(tag)
  console.log('Second-generation farm drew once. v45 rescue and v46 buyer sample opened independently a week late')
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
  const {answer}=groveGlasses(tag)
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#cherry-trees')
    await tap('taste',tab)
    await mode('dawn',tab)
    const other=await btn('glass'+(1-answer),tab).first().boundingBox()
    await p.bringToFront()
    await tap('glass'+answer)
    await tab.bringToFront()
    // The older tab may have redrawn already. Tap the original
    // position to replay the gesture as a user's finger would.
    await tab.touchscreen.tap(other.x+other.width/2,other.y+other.height/2)
    await btn('glass'+(1-answer),tab).first().waitFor({state:'hidden'})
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
async function inherited({bridge}){
  await open('#two-barrels',bridge)
  const original=readTwin(bridge[twinKey])
  await p.locator('#twins[open][data-mode=result]').waitFor()
  await layout('result',p.locator('#twins[open]'))
  assert.equal(await get(groveKey),null)
  await chapter('twin','grove')
  await mode('plan')
  const first=await read()
  assert.deepEqual(first.origin,fromTwins(original))
  assert.equal(first.origin.name,'The Bridge')
  assert.equal(first.origin.number,17,'Reusing a barrel already sold')
  assert.deepEqual(first.origin.mark,original.marks[1])
  await layout('promise')
  await tap('exit')
  await p.locator('#twins[open][data-mode=result]').waitFor()
  await chapter('twin','grove')
  await mode('plan')
  const path=solve(first,h=>h.won&&h.winters.every(w=>w.rosa&&w.jan))
  console.log('Trying gifted harvest on The Bridge',path.join(' '))
  await courtesy(path.shift())
  await layout('pick')
  const beforeNotes=await get(groveKey)
  await tap('forecast')
  await layout('notes')
  assert.match(await room().innerText(),/The Bridge\s*№\s*17/)
  assert.match(await room().innerText(),/apricot/i)
  await tap('back')
  await mode('pick')
  assert.equal(await get(groveKey),beforeNotes)
  const one=await act(path.shift())
  await layout('first')
  assert.ok([0,1,2].includes(one.protected))
  await reload()
  await act(path.shift())
  await layout('second')
  await act(path.shift())
  await layout('basket')
  const winter=await dragGift(path.shift())
  await layout('winter')
  assert.equal(winter.mode,'winter')
  await reload()
  const back=await act(path.shift())
  assert.equal(back.year,2004)
  assert.equal(back.protected,one.protected)
  await layout('return')
  await tap('forecast')
  await layout('notes-later')
  await tap('back')
  await mode('pick')
  await act(path.shift())
  await reload()
  await act(path.shift())
  await act(path.shift())
  await layout('second-basket')
  const result=await act(path.shift())
  assert.equal(result.mode,'finish')
  assert.equal(result.won,true)
  await layout('win')
  await reload()
  await tap('keep')
  const tag=await getSample()
  assert.equal(tag.sealed,dawn-1000)
  assert.equal(tag.due,dawn)
  assert.equal(tag.choice,null)
  assert.deepEqual(tag.run,result)
  assert.equal(await btn('taste').count(),0)
  await layout('held')
  await rehearsal(tag)
  await reload()
  const next=await act('again')
  const miss=solve(next,h=>!h.won)
  const lost=await win(miss)
  assert.equal(lost.won,false)
  await layout('loss')
  assert.equal(await btn('keep').count(),0,'Pending sample can be overwritten')
  await checkSample(tag)
  await act('new')
  await checkSample(tag)
  const saved=await morning(tag)
  await graft(saved)
  const another=solve(await read(),g=>g.won)
  await win(another)
  const tab=await ctx.newPage()
  try{
    await tab.clock.setFixedTime(week)
    await tab.goto(site+'#cherry-trees')
    await mode('finish',tab)
    await tap('taste',tab)
    await mode('dawn',tab)
    await p.bringToFront()
    await tap('keep')
    const s=await getSample()
    assert.equal(s.choice,null)
    assert.equal(s.due,week+86400000)
    await tab.bringToFront()
    await p.waitForTimeout(150)
    assert.equal(await btn('glass1',tab).count(),0,'New sample in an old tab')
    await checkSample(s)
    await preserved()
  }finally{await tab.close();await p.bringToFront()}
  console.log('Yesterday’s comparison tab hides the newly sealed glass')
}

async function graft(tag){
  const parked=await get(groveKey)
  await tap('taste')
  await mode('dawn')
  await tap('visit')
  await mode('confirm')
  await layout('graft-prompt')
  await tap('cancel')
  await mode('dawn')
  assert.equal(await get(groveKey),parked,'Graft invitation replaced a later orchard after cancellation')
  await tap('visit')
  await tap('switch')
  await mode('plan')
  const g=await reload()
  await layout('grafted')
  assert.deepEqual(g.origin,tag.run.origin)
  assert.equal(g.graft,tag.run.protected)
  assert.match(await room().innerText(),/2013/)
  const improved=stock=>stock.map((x,i)=>i===g.graft?Math.min(3,x+1):x)
  const ordinary=newGrove(g.origin,g.seed)
  assert.deepEqual(g.stock,improved(ordinary.stock))
  // Leave the first cask plain. Both runs would normally return three
  // trees with 2 baskets each. The graft should produce a third basket.
  const plan=solve(g,h=>h.winters[0].plain)
  const half=plan.indexOf('next')+1
  assert.ok(half)
  await win(plan.slice(0,half))
  const second=await reload()
  await layout('graft-second')
  assert.match(await room().innerText(),/2014/)
  assert.deepEqual(second.stock,improved([2,2,2]))
  await win(plan.slice(half))
  await checkSample(tag)
  const n=await act('new')
  assert.equal(n.graft,g.graft)
  await win(solve(n,h=>!h.won))
  const r=await act('again')
  assert.equal(r.graft,g.graft)
  await checkSample(tag)
  console.log('Cancelled a graft then accepted. Ten-year jump retained chalk and bonus stock through 2013/14, retry and new weather')
}
async function changes({interrupted,bridge,half,other,chapel}){
  await open('#cherry-trees',interrupted)
  await mode('plan')
  const completed=readTwin(bridge[twinKey])
  const current=readTwin(interrupted[twinKey])
  assert.equal(current.mode,'mark')
  assert.deepEqual((await read()).origin,fromTwins(completed))
  await act('start')
  const wing=solve(await read(),h=>h.won)
  await act(wing.shift())
  await reload()
  const raw=await get(groveKey)
  await win(wing)
  await tap('keep')
  const pending=await getSample()
  await tap('exit')
  await p.locator('#twins[open][data-mode=mark]').waitFor()
  assert.equal(await get(twinKey),interrupted[twinKey])
  await preserved()
  await wake(dawn)
  await layout('twin-morning',p.locator('#twins[open]'))
  await chapter('twin','grove')
  await mode('finish')
  await tap('taste')
  await mode('dawn')
  await tap('back')
  await checkSample(pending)
  await preserved()
  console.log('The Bridge provided a cask. Its dawn tasting was accessible with a later brew still being chalked')
  await open('#cherry-trees',{...other,[groveKey]:raw,[sampleKey]:JSON.stringify(pending)},false,week)
  delete storage[groveKey]
  await mode('pick')
  assert.equal(await get(groveKey),raw,'A different lot reset an active harvest')
  await layout('changed')
  await act('pick1')
  await layout('three-tags')
  assert.doesNotMatch(await room().innerText(),/Two Brook baskets/i,'That substitution would spend Jan’s only basket')
  await act('undo')
  assert.equal(await get(groveKey),raw)
  await tap('fresh')
  await mode('confirm')
  await layout('switch')
  await tap('cancel')
  await mode('pick')
  assert.equal(await get(groveKey),raw)
  await preserved()
  await tap('fresh')
  await tap('switch')
  await mode('plan')
  const fresh=await reload()
  assert.deepEqual(fresh.origin,fromTwins(readTwin(other[twinKey])))
  assert.equal(fresh.origin.name,'Old Chapel')
  assert.equal(fresh.origin.number,24)
  assert.notEqual(fresh.origin.number,47,'A borrowed trial glass became a fruit cask')
  console.log('A different lost vintage stayed intact until confirmation. Old Chapel retained its #24 oak')
  await open('#cherry-trees',half)
  await mode('plan')
  await reload()
  await preserved()
  await tap('exit')
  await p.locator('#twins[open][data-mode=taste]').waitFor()
  await preserved()
  await open('#two-barrels',chapel,false,Date.parse('2027-03-13T22:00:00-05:00'))
  await chapter('twin','grove')
  await mode('plan')
  const fromCredit=await read()
  assert.equal(fromCredit.origin.name,'Old Chapel')
  assert.equal(fromCredit.origin.number,31,'Most-used cask failed to follow a credit release')
  const plan=solve(fromCredit,h=>h.won)
  await win(plan)
  await tap('keep')
  const tag=await getSample()
  assert.equal(tag.sealed,Date.parse('2027-03-13T22:00:00-05:00'))
  assert.equal(tag.due,dawn)
  await reload()
  await wake(dawn-1)
  assert.equal(await btn('taste').count(),0)
  await wake(dawn,true)
  await tap('taste')
  await mode('dawn')
  const wrong=1-groveGlasses(tag).answer
  await tap('glass'+wrong)
  await layout('other')
  await tap('back')
  await reload()
  assert.deepEqual(await getSample(),{...tag,choice:wrong})
  await tap('taste')
  await tap('visit')
  await mode('confirm')
  await tap('switch')
  await mode('plan')
  assert.equal((await read()).graft,tag.run.protected)
  console.log('Old Chapel kept #31 on credit across short March night and the other tasting choice after reload')
}
async function direct({bridge}){
  await open('#cherry-trees')
  await mode('plan')
  const first=await read()
  assert.deepEqual(first.origin,fromTwins(null))
  // Only the first two taps change. Café decisions, yields and total
  // baskets picked remain alike. A broken promise alone costs the win.
  const missed='start pick2 pick0 pick0 plain next pick0 pick0 pick1 gift1'.split(' ')
  const outcome=await win(missed)
  assert.equal(outcome.won,false)
  assert.equal(outcome.protected,2)
  await layout('forgot')
  await reload()
  await act('undo')
  await act(missed.at(-1))
  await act('again')
  const retried=missed.slice()
  retried[1]='pick0';retried[2]='pick2'
  const success=await win(retried)
  assert.equal(success.won,true)
  assert.equal(success.protected,0)
  assert.deepEqual(outcome.winters,success.winters)
  await layout('remembered')
  await reload()
  const autumn=Date.parse('2027-11-07T05:00:00-05:00')
  await p.clock.setFixedTime(Date.parse('2027-11-06T22:00:00-04:00'))
  await tap('keep')
  assert.equal((await getSample()).due,autumn)
  for(const hour of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
    await wake(Date.parse('2027-11-07T'+hour))
    await reload()
    assert.equal(!!await btn('taste').count(),hour.startsWith('05:00:00'))
    assert.equal((await getSample()).choice,null)
  }
  await tap('taste')
  await mode('dawn')
  await tap('glass0')
  assert.equal((await getSample()).choice,0)
  console.log('Both 01:30 hours remained pending on the long November night. Only 05:00 opened it')
  const store=await live()
  for(const k of Object.keys(bridge))assert.ok(!(k in store),'Direct visit created '+k)
  console.log('Direct route lost, undid, retried to win, older chapters unstarted',missed.join(' '),retried.join(' '))
  await open('#two-barrels')
  await p.locator('#twins[open][data-mode=fill]').waitFor()
  const raw=await get(twinKey)
  await chapter('twin','grove')
  await mode('plan')
  assert.equal(await get(twinKey),raw,'Twins fill changed during first visit')
}
async function modes({bridge}){
  const item=()=>p.locator('#road[open] [data-road=grove]')
  async function choose(caption,stage){
    await item().waitFor()
    assert.match(await item().innerText(),caption)
    const fits=await item().evaluate(el=>{
      const box=el.getBoundingClientRect()
      return box.top>=0&&box.bottom<=innerHeight&&box.height>=44&&
        el.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))
    })
    assert.ok(fits,'The orchard is off screen in the game menu')
    await shot('menu-'+stage)
    await item().tap()
    await mode(stage)
    await preserved()
  }
  await open('#games',bridge)
  await choose(/Save Léa/i,'plan')
  await act('start')
  await act('pick0')
  const raw=await get(groveKey)
  await p.goto(site+'#games')
  await choose(/The Bridge.+2003/i,'pick')
  assert.equal(await get(groveKey),raw)
  await win(solve(await read(),h=>h.won))
  await tap('keep')
  const pending=await getSample()
  await p.goto(site+'#games')
  await item().waitFor()
  assert.match(await item().innerText(),/Chapel.+5 am/i)
  await shot('menu-held')
  await wake(week)
  assert.match(await item().innerText(),/Chapel.+Taste now/i,'A sleeping menu still reads 5 am')
  await p.reload()
  await choose(/Chapel.+Taste now/i,'finish')
  await tap('taste')
  await mode('dawn')
  await checkSample(pending)
  await preserved()
  console.log('Game modes found the orchard, resumed a pick and opened last week’s dawn tasting')
}
async function storageFailure(){
  const broken='{"v":1,"history":["missing"]}'
  await open('#cherry-trees')
  await mode('plan')
  const g=await read()
  await p.addInitScript(({key,dawn,broken})=>{
    localStorage.setItem(key,broken)
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===key||k===dawn)throw new DOMException('No space','QuotaExceededError')
      return set.call(this,k,v)
    }
  },{key:groveKey,dawn:sampleKey,broken})
  await p.reload()
  await mode('plan')
  assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
  const plan=solve(g,h=>h.won)
  const choose=a=>btn(a).last().press('Enter')
  for(const a of plan)await choose(a)
  await mode('finish')
  assert.equal(await get(groveKey),broken)
  await choose('undo')
  await mode('divide')
  await choose(plan.at(-1))
  await mode('finish')
  if(await btn('keep').count()&&await btn('keep').first().isEnabled())await choose('keep')
  assert.equal(await get(sampleKey),null)
  assert.equal(await get(groveKey),broken)
  await p.keyboard.press('Escape')
  await p.locator('#twins[open]').waitFor()
  console.log('Keyboard-only route, unsaved status, quota failure, undo, repeat and Escape')
}
async function replay(records){
  const tests={inherited,changes,direct,modes,storageFailure}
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
