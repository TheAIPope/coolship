// Save the Farm, scripted touch play with real browser storage.
// npm run standalone, then node farm-phone.test.mjs or FLAT=1 node farm-phone.test.mjs.
// PORTABLE=1 checks the bundled HTML. BUILD=... selects a frozen production build.
// SEED=... changes the vintage used for the three strategy comparisons.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {fresh,options,play,leaseKey as farmKey} from './lease.js'
import {newGame} from './sim.js'
import {lastBottle} from './promise.js'
import {bookKey,beginNight,layDown,predict} from './night-watch.js'
import {newRoad,roadKey,beginShift,train,startPull,flow,releaseTap} from './fair.js'

const flat=!!process.env.FLAT,portable=!!process.env.PORTABLE
const vintage=Number(process.env.SEED??3603229339)
const base='https://coolship.test/',route=base+'#save-the-farm'
const dir='scratch/v30/phone/'+(flat?'flat':'gl')+(portable?'-portable':'')
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const due=Date.parse('2027-03-14T05:00:00-04:00'),week=7*86400000
const farm=newGame(184)
farm.barrels[3].name='Millhouse'
const night=beginNight(farm.barrels[3],684,due-35600000)
assert.ok(layDown(night,0,due-35500000))
assert.ok(predict(night,1,due-35400000))
assert.equal(night.waiting.due,due)
delete farm.family
delete farm.house
delete farm.currency
const road={...newRoad(),open:1,stars:[3,0,0,0,0]}
train(road,'steady')
beginShift(road,1,490)
startPull(road,1)
flow(road,.25)
assert.equal(releaseTap(road).kind,'low')
const unrelated={
  'coolship-v1':JSON.stringify({game:farm,moving:!flat}),
  'coolship-second-farm':JSON.stringify({game:newGame(86),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:1}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(803,1)),
  [roadKey]:JSON.stringify(road),
  [bookKey]:JSON.stringify({rev:8,shelf:[],count:0,active:night})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const portrait={width:390,height:844}
const errors=[]
let page,room
async function phone(saved=true){
  const context=await browser.newContext({viewport:portrait,isMobile:true,hasTouch:true,timezoneId:process.env.TZ,reducedMotion:flat?'reduce':'no-preference'})
  page=await context.newPage()
  page.setDefaultTimeout(flat?9000:60000)
  context.on('weberror',e=>{errors.push(e.error().message);console.log(e.error().stack?.slice(0,460))})
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await context.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==base.slice(0,-1)||!/^[\w./-]*$/.test(u.pathname)||portable&&u.pathname!=='/')return r.abort()
    return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
  })
  if(saved){
    await page.clock.setFixedTime(due-1000)
    await page.addInitScript(saves=>{
      if(!sessionStorage.getItem('seeded')){
        sessionStorage.setItem('seeded','1')
        for(const [k,v] of Object.entries(saves))localStorage.setItem(k,v)
      }
    },{...unrelated,[farmKey]:JSON.stringify({seed:vintage,actions:[],draft:[],comparison:null})})
  }
  room=page.locator('#lease[open]')
}
const stable=async()=>{
  const stored=await page.evaluate(()=>({...localStorage}))
  for(const [k,v] of Object.entries(unrelated))
    assert.equal(stored[k],v,k+' changed')
}
const action=id=>room.locator('[data-lease="'+id+'"]:visible')
const tap=id=>action(id).tap()
const state=()=>room.evaluate(e=>({...e.dataset}))
const raw=k=>page.evaluate(k=>localStorage.getItem(k),k)
const image=name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:88})
async function fit(name){
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(flat?90:450)
  const layout=await room.evaluate(el=>{
    const {width,height}=el.getBoundingClientRect()
    const off=[]
    for(const b of el.querySelectorAll('[data-lease]')){
      const box=b.getBoundingClientRect()
      if(!box.width||!box.height)continue
      if(box.left< -1||box.right>width+1||box.top< -1||box.bottom>height+1)off.push(b.dataset.lease)
    }
    return {width,height,dx:el.scrollWidth-el.clientWidth,dy:el.scrollHeight-el.clientHeight,off}
  })
  await image(name)
  console.log(name,layout.width+'×'+layout.height,layout.dx+'/'+layout.dy,layout.off.join(' '))
  assert.ok(layout.dx<=1,'Horizontal overflow '+name)
  if(layout.width===390||layout.width===844)assert.deepEqual(layout.off,[],'Off-screen buttons '+name)
}
async function sizes(tag){
  for(const [width,height] of flat?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]]){
    await page.setViewportSize({width,height})
    await fit(tag+'-'+width)
  }
}
async function wake(at){
  await page.clock.setFixedTime(at)
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await page.waitForFunction(()=>/Cask 04 is ready/.test(document.title))
  await room.waitFor()
  await stable()
}

const record=async()=>JSON.parse(await raw(farmKey))
const screen=name=>page.locator('#lease[open][data-screen="'+name+'"]').waitFor()
async function firstBarrel(id){
  const stage=room.locator('.lf-stage canvas')
  await stage.waitFor()
  const box=await stage.boundingBox()
  await stage.tap({position:{x:box.width*(id-.5)/4,y:box.height/2}})
}
async function reload(name){
  const before=await record()
  await page.reload()
  await screen(name)
  assert.deepEqual(await record(),before,'Reload altered '+name)
  await stable()
}
async function frontDoor(){
  await phone(false)
  await page.goto(base)
  await page.locator('[data-welcome=games]').tap()
  await page.locator('[data-road=lease]').waitFor()
  await image('00-games')
  await page.locator('[data-road=lease]').tap()
  await screen('offer')
  await tap('sell')
  await screen('season')
  await tap('quit')
  await room.waitFor({state:'hidden'})
  const sold=await record()
  assert.ok(sold)
  await page.goto(base+'#games')
  await page.locator('[data-road=lease]').tap()
  await screen('season')
  assert.deepEqual(await record(),sold)
  const second=await page.context().newPage()
  await second.goto(route)
  await second.locator('#lease [data-lease=c1]').tap()
  const advanced=await record()
  assert.deepEqual(advanced.draft,[1])
  await second.close()
  await page.bringToFront()
  await firstBarrel(2)
  assert.deepEqual(await record(),advanced,'A stale tab overwrote the other tab’s game')
  await page.reload()
  await screen('season')
  assert.deepEqual(await record(),advanced)
  for(const k of ['coolship-v1','coolship-last-bottle-1',roadKey,bookKey])assert.equal(await raw(k),null)
  await page.context().close()
  console.log('Game modes, standalone campaign resume, and stale tab protection passed')
}
async function opening(){
  await phone(true)
  await page.goto(route)
  await screen('offer')
  await sizes('01-offer')
  await tap('keep')
  await screen('season')
  const first=await record()
  assert.equal(first.seed,vintage)
  assert.equal(+(await state()).turn,0)
  await sizes('02-season')
  assert.equal(await room.locator('.lf-stage canvas').evaluate(c=>!!c.getContext('webgl2')),!flat)
  assert.ok(await action('commit').isDisabled())
  await firstBarrel(3)
  assert.equal((await record()).draft.length,0)
  assert.match(await room.locator('.lf-tip').innerText(),/sealed|fair/i)
  await firstBarrel(1)
  assert.equal((await record()).draft.join(''),'1','Tap the first cask to add one pour')
  await fit('03-first')
  await tap('undo')
  assert.equal((await record()).draft.length,0)
  await firstBarrel(1)
  await tap('c2')
  const draft=await record()
  assert.equal(draft.draft.join(''),'12')
  await wake(due)
  assert.deepEqual(await record(),draft,'The 5 a.m. wake changed the unfinished glass')
  await reload('season')
  await tap('c2')
  assert.equal((await record()).draft.join(''),'122')
  await tap('remove1')
  assert.equal((await record()).draft.join(''),'12')
  await tap('c2')
  await sizes('04-trial')
  await tap('commit')
  await screen('season')
  assert.equal(+(await state()).turn,1)
  await fit('05-spring')
  await tap('other')
  await screen('other')
  await sizes('06-work')
  const next=await record()
  await tap('back')
  await screen('season')
  assert.deepEqual(await record(),next,'Browsing a workday should be free')
  await wake(due+week)
  await reload('season')
  assert.deepEqual(await record(),next,'A week away changed the season')
  console.log('Kept first reserve, 01 + 02 + 02, undo, local 05:00, draft reload, one week away passed.')
  return first.seed
}
async function takeChoice(id){
  if(id.startsWith('pour:')){
    for(const cask of id.slice(5))await tap('c'+cask)
    await tap('commit')
  }else if(id==='pass'){
    await tap('pass')
  }else{
    await tap('other')
    await screen('other')
    await tap(id)
  }
}
// The first attempt follows the visible tap order. Keep filling from the
// first available barrel, do chores if there is too little beer to pour.
async function blindTurn(){
  for(let i=0;i<3;i++){
    const candidate=room.locator('button[data-lease^=c]:enabled:visible')
    const ids=await candidate.evaluateAll(bs=>bs.map(b=>b.dataset.lease).filter(s=>/^c[1-4]$/.test(s)))
    if(ids.length===0)break
    await tap(ids[0])
  }
  if(await action('commit').count()&&await action('commit').isEnabled()){
    await tap('commit')
  }else{
    for(let n=0;n<3&&await action('undo').count()&&await action('undo').isEnabled();n++)await tap('undo')
    await takeChoice('work')
  }
}

function replay({seed,actions}){
  const model=fresh(seed)
  for(const choice of actions)play(model,choice)
  return model
}
// Compare visible offers to each other, without consulting future orders.
// Choose work when out of beer. This intentionally ignores brewing strategy.
function immediate(model){
  const choices=options(model)
  const bids=choices.filter(x=>x.action.startsWith('pour:'))
  return bids.sort((a,b)=>b.income-a.income)[0]?.action||(model.turn===12?'pass':'work')
}
// Compare selling for the cash and selling to create room for a winter
// split brew, training a brewer, and saving the final barrel for the fair.
function invest(model){
  const choices=options(model)
  const id=model.turn===0?'split':model.turn===1?'train':model.turn===2?'fruit:1':''
  if(id&&choices.some(c=>c.action===id))return id
  const liters=model.barrels.reduce((n,b)=>n+b.liters,0)
  if(liters<=120)return 'work'
  return immediate(model)
}
async function finish(kind){
  const trial=kind==='first'
  for(let i=trial?1:0;i<12;i++){
    await screen('season')
    assert.equal(+(await state()).turn,i)
    const model=replay(await record())
    assert.equal(model.turn,i)
    if(i===4||i===8)await fit(kind+'-winter-'+i)
    if(kind==='invest'&&i===0){
      await tap('other')
      await screen('other')
      await fit('10-split')
      await tap('back')
      await screen('season')
    }
    if(kind==='invest'&&i===2){
      await tap('other')
      await screen('other')
      await sizes('11-fruit')
      await tap('back')
      await screen('season')
    }
    if(trial&&i===11&&options(model).some(x=>x.action==='trade')){
      await fit('07-autumn')
      await tap('other')
      await screen('other')
      await fit('07-rescue')
      await tap('trade')
    }else if(trial)await blindTurn()
    else await takeChoice(kind==='invest'?invest(model):immediate(model))
    const saved=await record()
    assert.equal(saved.actions.length,i+2)
    assert.equal(replay(saved).turn,i+1)
    await stable()
    if(i===5)await reload('season')
  }
  await screen('fair')
  if(trial)await sizes('07-fair')
  else await fit(kind+'-fair')
  const final=replay(await record())
  const move=immediate(final)
  if(move==='pass')await tap('pass')
  else{
    assert.equal(move.length,9,'Expected four pours for the final')
    for(const [i,cask] of [...move.slice(5)].entries()){
      await tap('c'+cask)
      if(i===1&&trial)await reload('fair')
    }
    if(trial)await sizes('08-cup')
    else await fit(kind+'-cup')
    await tap('commit')
  }
  await screen('result')
  if(trial)await sizes('09-result')
  else await fit(kind+'-result')
  const sealed=await record()
  const model=replay(sealed)
  assert.ok(model.result)
  assert.equal(model.result.win,model.cash>=model.goal)
  console.log(kind,'seed',sealed.seed,sealed.actions.join(','),'cash/goal',model.cash,model.goal,model.result.win?'won':'missed')
  await reload('result')
  return model
}
async function differentOutcome(seed){
  await tap('retry')
  await screen('offer')
  await tap('sell')
  await screen('season')
  const second=await record()
  assert.equal(second.seed,seed,'Retry must retain the vintage')
  assert.deepEqual(second.actions,['sell'])
  assert.equal(second.comparison.choice,'keep')
  await fit('10-sold')
  const quick=await finish('sell')
  await tap('retry')
  await screen('offer')
  await tap('sell')
  await screen('season')
  assert.equal((await record()).seed,seed)
  const plan=await finish('invest')
  assert.equal(plan.actions[1],'split')
  console.log('Investing the opening payment earned Fr',plan.cash-quick.cash,'compared to pouring immediately')
  await tap('fresh')
  await screen('offer')
  await tap('keep')
  await screen('season')
  const third=await record()
  assert.notEqual(third.seed,seed,'Fresh vintage should change the offers')
  assert.deepEqual(third.actions,['keep'])
  assert.equal(third.comparison,null)
  await stable()
  console.log('Same-vintage and new-vintage replay verified')
}
async function collectDawn(){
  const progress=await raw(farmKey)
  await page.goto(base+'#night-cellar')
  await page.locator('#little-cellar[open][data-mode=ready]').waitFor()
  await stable()
  await page.locator('[data-little=draw]').tap()
  await page.locator('#little-cellar[open][data-mode=reading]').waitFor()
  const after=JSON.parse(await raw(bookKey)).active
  assert.equal(after.reveals.length,1)
  assert.equal(after.reveals[0].due,due)
  assert.equal(after.reveals[0].opened,due+week)
  assert.equal(await raw(farmKey),progress)
  console.log('The original dawn glass was available a full week later')
}
try{
  if(flat)await frontDoor()
  const first=await opening()
  if(flat){
    await finish('first')
    await differentOutcome(first)
    await collectDawn()
  }
  assert.deepEqual(errors,[])
  console.log('Save the Farm passed',flat?'fallback':'WebGL',portable?'portable':'production')
}catch(e){
  if(page&&!page.isClosed()){
    console.log((await page.locator('body').innerText()).slice(-970))
    console.log(errors)
    await image('failure')
  }
  throw e
}finally{await browser.close()}
