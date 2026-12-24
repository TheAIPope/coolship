// Offline mobile interactions. Set BUILD to the candidate directory and LEGACY
// to a checkout of v34/dist. FLAT=1 also sweeps short phone layouts. Prior game
// states are the only fixtures. All changes to Many Hands come from gestures.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame,release} from './sim.js'
import {lastBottle} from './promise.js'
import {newRoad,roadKey} from './fair.js'
import {leaseKey,readLease} from './lease.js'
import {bookKey,beginNight,layDown,predict} from './night-watch.js'
import {doorsKey} from './doors.js'
import {rainKey,startRain,sortRain,saveRain} from './rain.js'
import {rushKey,newRush,actRush,saveRush} from './saturday.js'
import {handsKey,readHands} from './hands.js'

const {FLAT,BUILD='dist',LEGACY}=process.env
const folder='scratch/v35/phone/'+(FLAT?'flat':'gl')
mkdirSync(folder,{recursive:true})
const url='https://coolship.test/'
const screen={width:390,height:844}
const sizes=FLAT?[[320,568],[568,320],[844,390],[390,664],[844,338],[390,844]]:[[390,844]]
process.env.TZ='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const farm=newGame(184)
const label='Frost & <oak> · 1900'
release(farm,{1:10,2:10,3:10},label)
assert.equal(farm.releases[0].name,label)
delete farm.house
delete farm.currency
delete farm.family
const night=beginNight(farm.barrels[3],909,dawn-36000000)
assert.ok(layDown(night,0,dawn-36000000))
assert.ok(predict(night,1,dawn-35999999))
assert.equal(night.waiting.due,dawn)
const crop=startRain()
crop.storm=false
for(const pick of 'lrrllrrnlrlrlrr')assert.ok(sortRain(crop,{l:'left',r:'right',n:'next'}[pick]))
assert.ok(crop.results[1].gold&&crop.results[1].shared)
const rush=newRush(1907,{source:'release',name:label,note:'01 + 02 + 03 · Gueuze',copper:true})
for(const action of ['02','11','20','next','01','10','22','next','02','10','21','swap','next']){
  assert.ok(actRush(rush,action))
}
assert.equal(rush.result.hits,9)
const saved={
  'coolship-v1':JSON.stringify({game:farm,moving:false}),
  'coolship-second-farm':JSON.stringify({game:newGame(901),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:2}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(556,2)),
  [roadKey]:JSON.stringify({...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]}),
  [bookKey]:JSON.stringify({rev:4,shelf:[],count:0,active:night}),
  [doorsKey]:JSON.stringify({seed:2095,actions:['send','pour2'],selected:-1,feedback:true,previous:[3,2,1]}),
  [rainKey]:saveRain(crop),
  [rushKey]:saveRush(rush),
  [leaseKey]:JSON.stringify({seed:1900,actions:['keep','pour:122','pledge:3','share:11'],draft:[1,2],comparison:null})
}
assert.equal(readLease(saved[leaseKey]).s.sunday.kept,'May Bell')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[],overflow=[]
let build=LEGACY||BUILD,checked=0
async function phone(){
  const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:screen,
    timezoneId:process.env.TZ,reducedMotion:FLAT?'reduce':'no-preference'})
  context.on('weberror',e=>{errors.push(e.error().message);console.error(e.error().stack?.slice(0,500))})
  context.setDefaultTimeout(FLAT?12000:60000)
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==url.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
  })
  return context
}
const context=await phone()
const p=await context.newPage()
await p.clock.setFixedTime(dawn-1000)
if(process.env.TRACE){
  p.on('console',e=>{if(e.text().startsWith('touch trace'))console.log(e.text())})
  await p.addInitScript(()=>{
    for(const type of ['click','pointerdown','pointerup','pointercancel'])
      window.addEventListener(type,event=>{
        console.info('touch trace',Math.round(performance.now()),type,
          event.target.closest('[data-hands]')?.dataset.hands||event.target.tagName,
          event.clientX,event.clientY,event.defaultPrevented)
      },true)
  })
}
await p.addInitScript(store=>{
  if(sessionStorage.handsSetup)return
  sessionStorage.handsSetup='1'
  for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
},saved)
const room=p.locator('#hands[open]')
const button=(key,page=p)=>page.locator('#hands[open] [data-hands="'+key+'"]:visible')
const enabled=(key,page=p)=>page.locator('#hands[open] [data-hands="'+key+'"]:visible:enabled').waitFor()
async function tap(...keys){for(const k of keys)await button(k).tap()}
async function unchanged(){
  const live=await p.evaluate(()=>({...localStorage}))
  for(const [key,value] of Object.entries(saved))assert.equal(live[key]===value,true,key+' changed')
}
async function wake(at){
  await p.clock.setFixedTime(at)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  await room.waitFor()
  await unchanged()
}
async function layout(tag,box=room,attribute='hands'){
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of sizes){
    if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
    await p.waitForTimeout(FLAT?70:210)
    const fit=await box.evaluate((d,attr)=>{
      const off=[]
      for(const el of d.querySelectorAll('[data-'+attr+']')){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        const key=el.dataset[attr],hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)off.push(key)
        else if(!el.disabled&&!el.contains(hit))off.push(key+' covered')
        else if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)off.push(key+' clipped')
      }
      return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...off]
    },attribute)
    checked++
    if(fit.some(n=>!(n<=1))){
      overflow.push([tag,width,height,fit])
      console.log('Layout',tag,width,height,fit)
    }
    await p.screenshot({path:folder+'/'+tag+'-'+width+'x'+height+'.jpg',quality:87})
  }
}
async function enter(){
  await p.goto(url+'#games')
  if(LEGACY){
    await p.locator('[data-road=rush]').tap()
    const inn=p.locator('#rush[open]')
    await inn.locator('[data-rush=retry]').waitFor()
    assert.ok((await inn.innerText()).includes(label))
    await unchanged()
    await inn.locator('[data-rush=quit]').tap()
    await p.locator('[data-road=rush]').waitFor()
    build=BUILD
    await p.reload()
  }
  const launch=p.locator('[data-road=hands]')
  await launch.waitFor()
  await layout('menu',p.locator('#road[open]'),'road')
  await launch.tap()
  await room.waitFor()
  await p.waitForURL(url+'#many-hands')
  await unchanged()
  await layout('first')
  assert.doesNotMatch(await p.title(),/Cask 04 is ready/,'Cask opened before 5 a.m.')
}
async function drag(i,{page=p,cancel=false,toX=.5,toY=.78,fromLabel=false}={}){
  const input=await page.context().newCDPSession(page)
  try{
    const r=await page.locator('#hands canvas:visible').boundingBox()
    const tag=fromLabel&&await button('cask'+i,page).boundingBox()
    const fromX=(i+.5)/3,fromY=tag?(tag.y+tag.height/2-r.y)/r.height:.24
    const send=(type,f)=>input.send('Input.dispatchTouchEvent',{
      type:'touch'+type,touchPoints:f==null?[]:[
        {x:r.x+r.width*(fromX*(1-f)+toX*f),y:r.y+r.height*(fromY*(1-f)+toY*f),id:1}]
    })
    await send('Start',0)
    for(const f of [.2,.4,.6,.8,1]){
      await page.waitForTimeout(25)
      await send('Move',f)
    }
    await page.waitForTimeout(35)
    await send(cancel?'Cancel':'End')
  }finally{await input.detach()}
}
const raw=(page=p)=>page.evaluate(k=>localStorage.getItem(k),handsKey)
async function reload(key){
  const snapshot=await raw()
  await p.reload()
  await room.waitFor()
  await button(key).waitFor()
  assert.equal(await raw(),snapshot,'Reload changed Many Hands before '+key)
  await unchanged()
}
async function state(page=p){
  const s=readHands(await raw(page))
  assert.ok(s,'The saved vintage must re-open')
  return s
}
const cask=i=>'cask'+i
const same=(s,expected)=>assert.deepEqual(s.actions,expected,'Gesture spent a different number of measures')
async function draw(i,{swipe=false}={}){
  await enabled(cask(i))
  const before=await state()
  if(swipe)await drag(i,{fromLabel:swipe==='label'})
  else await tap(cask(i))
  const s=await state()
  same(s,[...before.actions,String(i)])
  assert.equal(s.parts[i],before.parts[i]+1)
  assert.equal(s.left[i],before.left[i]-1)
  await enabled(s.parts.reduce((t,n)=>t+n,0)===6?'bottle':'undo')
}
async function importBooking(){
  const canvas=room.locator('canvas:visible')
  assert.equal(await canvas.evaluate(c=>!!c.getContext('webgl2')),!FLAT,'Unexpected renderer')
  assert.equal((await state()).guest,null)
  await tap('orders')
  await layout('orders')
  await tap('invite')
  assert.equal((await state()).guest.label,label)
  await layout('invited')
  assert.equal(await room.locator('oak').count(),0)
  await tap('invite')
  assert.equal((await state()).guest,null)
  await tap('invite','back')
  await reload('cask0')
  assert.equal((await state()).guest.label,label)
}
async function interrupted(){
  const start=await raw()
  await drag(1,{cancel:true})
  assert.equal(await raw(),start,'Cancelled pour changed the jug')
  await drag(2,{toX:.27,toY:.29})
  assert.equal(await raw(),start,'A short drop used a cask')
  await draw(0,{swipe:true})
  await layout('first-draw')
  await wake(dawn)
  if(FLAT)await reload('undo')
  const q=await context.newPage()
  try{
    await q.goto(url+'#many-hands')
    await enabled('cask1',q)
    await p.bringToFront()
    const before=await state()
    await draw(1)
    const snapshot=await raw()
    await q.bringToFront()
    // A stale tab cannot overwrite a fresh draw.
    await drag(2,{page:q})
    await q.locator('#hands [role=alert]:visible').waitFor()
    assert.equal(await raw(),snapshot)
    await q.close()
    await p.bringToFront()
    await tap('undo')
    const after=await state()
    assert.deepEqual(after.parts,before.parts)
    assert.deepEqual(after.left,before.left)
    same(after,before.actions)
    await wake(dawn+7*86400000)
    await reload('undo')
    same(await state(),before.actions)
  }finally{if(!q.isClosed())await q.close()}
  console.log('Cancelled pour, short drag, stale tab, undo, dawn, week away and mix reload passed')
}
async function blend(recipe,first=false){
  for(let k=Number(first);k<recipe.length;k++)await draw(Number(recipe[k]),{swipe:first&&k===5?'label':false})
  const s=await state()
  same(s,recipe.split(''))
  assert.equal(s.phase,'mix')
  if(first){
    // Pull back one measure from the middle of a draft. Its cask
    // and no other cask should get the full amount back.
    await tap('take1')
    const reduced=await state()
    same(reduced,['0','0','0','1','2'])
    assert.deepEqual(reduced.left,[1,3,3])
    await tap('take2')
    await draw(1)
    await draw(2)
    assert.deepEqual((await state()).parts,s.parts)
    const draft=await raw()
    const note=await room.locator('[role=status]').innerText()
    await tap('compare')
    const trial=await state()
    assert.deepEqual(trial.parts,[3,1,2])
    assert.deepEqual(trial.left,[1,3,2])
    assert.notEqual(await room.locator('[role=status]').innerText(),note,'Trial glass left the tasting note unchanged')
    await layout('trial')
    if(FLAT)await reload('compare')
    await tap('compare')
    assert.equal(await raw(),draft,'Switching back should restore the exact original draft')
    await unchanged()
    console.log('Trial glass changed the balance, stock and tasting note, then returned the original draft')
  }
  if(first||FLAT)await layout('blend-'+recipe)
  await tap('bottle')
  await enabled('cask0')
  const ready=await state()
  assert.equal(ready.phase,'service')
  same(ready,[...s.actions,'bottle'])
  if(first){
    await layout('service')
    if(FLAT)await reload('cask0')
    assert.equal((await state()).guest.label,label)
    assert.equal(await room.locator('oak').count(),0)
    const r=await room.locator('canvas:visible').boundingBox()
    await p.touchscreen.tap(r.x+.325*r.width,r.y+.77*r.height)
    const opened=await state()
    assert.deepEqual(opened.pair,[3])
    assert.equal(opened.archive,false)
    assert.deepEqual(opened.left,ready.left)
    await tap('undo')
    assert.equal((await state()).archive,true)
    same(await state(),ready.actions)
    console.log('On-table bottle tapped for one archive pour, then restored by undo')
    await tap('favourite')
    const offered=await state()
    assert.deepEqual(offered.left,ready.left)
    assert.deepEqual(offered.pair,[4])
    await tap('undo')
    assert.deepEqual((await state()).left,ready.left)
    same(await state(),ready.actions)
  }
}
async function order(pair,{first=false,miss=false,final=false,rescue=false}={}){
  const before=await state()
  const actions=[...pair].map(k=>k==='*'?'wild':k==='f'?'favourite':k)
  const ids=actions.map(k=>k.length===1?cask(k):k)
  await tap(ids[0])
  if(first){
    await layout('partial')
    await reload(ids[1])
    same(await state(),[...before.actions,actions[0]])
  }
  await tap(ids[1])
  await enabled('serve')
  const expected=[...before.actions,...actions]
  const portion=await state()
  same(portion,expected)
  if(rescue){
    assert.ok(!portion.archive)
    await tap('undo')
    assert.ok((await state()).archive)
    await tap('wild')
    same(await state(),expected)
    await reload('serve')
    assert.equal((await state()).archive,false)
  }
  if(first||miss||rescue)await layout(miss?'wrong':rescue?'archive':'pair')
  await tap('serve')
  if(miss&&(await state()).phase==='service'){
    // A warning should let the player decide whether to spend the pair.
    await enabled('serve')
    await tap('serve')
  }
  if(final)await enabled('retry')
  const s=await state()
  same(s,[...expected,'serve'])
  assert.equal(s.phase,final?'end':'service')
  await unchanged()
  return s
}
async function finish(recipe,{first=false,miss=false,rescue=false,alternate=false,favourite=false}={}){
  await blend(recipe,first)
  await order(favourite?'0f':'01',{first})
  if(first)await layout('second')
  await order(alternate||favourite?'11':'12')
  if(first||miss)await layout(miss?'short':'last')
  const s=await order(miss?'12':rescue?'2*':'22',{miss,rescue,final:true})
  const tag=miss?'lost':rescue?'rescued':alternate?'alternate':favourite?'favourite':'won'
  console.log('Shift',tag,s.actions.join(','),s.result)
  assert.equal(s.result.hits,miss?2:3)
  assert.equal(s.result.archive,!rescue)
  await layout(tag)
  return s
}
async function replay(old){
  await tap('retry')
  await enabled('cask0')
  const s=await state()
  assert.equal(s.seed,old.seed)
  assert.deepEqual(s.guest,old.guest)
  same(s,[])
  assert.deepEqual(s.parts,[0,0,0])
  assert.deepEqual(s.left,[4,4,4])
}
async function fresh(old){
  await tap('fresh')
  await enabled('cask1')
  const s=await state()
  assert.notEqual(s.seed,old.seed)
  same(s,[])
  await draw(1)
  const pending=await raw()
  await tap('quit')
  await p.waitForURL(url+'#games')
  await p.locator('[data-road=hands]').tap()
  await room.waitFor()
  assert.equal(await raw(),pending)
  await unchanged()
}
async function newcomer(){
  const blank=await phone()
  try{
    const page=await blank.newPage()
    await page.goto(url+'#many-hands')
    await enabled('cask0',page)
    assert.equal((await state(page)).guest,null)
    await button('orders',page).tap()
    await enabled('back',page)
    assert.equal(await button('invite',page).count(),0)
    await button('back',page).tap()
    await page.screenshot({path:folder+'/new.jpg'})
    await button('cask0',page).tap()
    await enabled('undo',page)
    same(await state(page),['0'])
    await button('undo',page).press('Enter')
    same(await state(page),[])
    await button('cask2',page).press('Space')
    await enabled('undo',page)
    same(await state(page),['2'])
    await page.reload()
    await enabled('undo',page)
    same(await state(page),['2'])
    await button('undo',page).tap()
    // A natural first try is two equal parts per house. The warning should
    // leave the jug open. Fix one measure, then read the first listed orders.
    for(const i of [0,1,2,0,1,2])await button(cask(i),page).tap()
    const equal=await raw(page)
    await button('bottle',page).tap()
    assert.equal(await raw(page),equal,'Untested blend was locked on first tap')
    await page.screenshot({path:folder+'/equal.jpg'})
    await button('take2',page).tap()
    same(await state(page),['0','1','0','1','2'])
    console.log('First Oak removed in place, draft 01012')
    await button('cask0',page).tap()
    await button('bottle',page).tap()
    for(let i=0;i<3;i++){
      const first=(await state(page)).guests[i].orders[0]
      for(const k of first)await button(cask(k),page).tap()
      await button('serve',page).tap()
    }
    await enabled('retry',page)
    assert.ok((await state(page)).result.win)
    await page.screenshot({path:folder+'/new-win.jpg'})
    await button('quit',page).tap()
    await page.waitForURL(url+'#games')
    const live=await page.evaluate(()=>({...localStorage}))
    for(const k of Object.keys(saved))assert.ok(!(k in live),'Starting a vintage changed '+k)
    console.log('Newcomer deep link, tap, keyboard, reload, first orders and win passed')
  }finally{await blank.close()}
}
try{
  await enter()
  await importBooking()
  await interrupted()
  const win=await finish('000112',{first:true})
  assert.ok(win.result.win)
  if(FLAT)await reload('retry')
  await replay(win)
  const miss=await finish('000122',{miss:true})
  assert.ok(!miss.result.win)
  await replay(miss)
  const save=await finish('000122',{rescue:true})
  await replay(save)
  if(FLAT){
    const alt=await finish('000122',{alternate:true})
    assert.ok(alt.result.win)
    await replay(alt)
    const recall=await finish('000112',{favourite:true})
    assert.ok(recall.result.win)
    await fresh(recall)
    await newcomer()
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Some controls did not fit')
  console.log('Many Hands touch replay passed',FLAT?'fallback':'WebGL',checked,'layouts')
}catch(e){
  console.error(await room.innerText({timeout:1000}).catch(()=>''),await raw().catch(()=>''),errors)
  await p.screenshot({path:folder+'/failed.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
