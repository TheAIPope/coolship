// Run against npm run build, or PORTABLE=1 against the single-file game.
// FLAT=1 exercises the WebGL fallback. These are scripted touch interactions
// with the real brewery save and a controlled local clock, never #second-signature.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {heirDemo,heirOffer} from './heirloom.js'
import {quoteCase,sellCase} from './last-case.js'
import {birthdayCellar} from './last-case-demo.js'
import {newGame,advance,preview,release} from './sim.js'
import {serveSupper,supperMenu,trialSupper} from './second-order.js'
import {beginNight,bookKey,layDown} from './night-watch.js'

process.env.TZ='America/New_York'
const flat=!!process.env.FLAT,portable=!!process.env.PORTABLE
const base='https://coolship.test/',dir='scratch/v27/heir-farm'+(flat?'-flat':'')+(portable?'-portable':'')
mkdirSync(dir,{recursive:true})
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
const farm=heirDemo()
// Crossing a daylight-saving boundary catches accidental fixed-hour offsets.
const start=Date.parse('2027-03-13T22:14:00-05:00'),due=Date.parse('2027-03-14T05:00:00-04:00')
const night=beginNight(farm.barrels[0],112,start-60000)
assert.ok(layDown(night,1,start-58000))
assert.equal(night.waiting.due,due)
const saved={
  [farmKey]:JSON.stringify({game:farm,moving:!flat}),
  [storyKey]:JSON.stringify({s:{...farm,cash:11},protected:true}),
  [bookKey]:JSON.stringify({rev:72,shelf:[],active:night,count:0})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},
  timezoneId:process.env.TZ,reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,440))})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
p.setDefaultTimeout(flat?12000:90000)
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==base.slice(0,-1)||!/^[\w./-]*$/.test(u.pathname)||portable&&u.pathname!=='/')return r.abort()
  return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
await p.clock.setFixedTime(start)
await p.addInitScript(saves=>{
  if(!sessionStorage.getItem('fixture')){
    sessionStorage.setItem('fixture','seeded')
    for(const [key,value] of Object.entries(saves))localStorage.setItem(key,value)
  }
},saved)
const raw=(k=farmKey)=>p.evaluate(k=>localStorage.getItem(k),k)
const replace=value=>p.evaluate(([k,v])=>localStorage.setItem(k,v),[farmKey,value])
async function protectedSaves(){
  for(const key of [storyKey,bookKey])assert.equal(await raw(key),saved[key],key+' changed')
}
const dialog=p.locator('#signature-room[open]')
const act=id=>dialog.locator('[data-sig="'+id+'"]').tap()
const view=id=>p.locator('#signature-room[open][data-view="'+id+'"]').waitFor()
const app=id=>p.locator('#commands nav [data-a="'+id+'"]').tap()
const panel=id=>p.locator('#panel[open] [data-a="'+id+'"]').tap()
const week=7*86400000
const label=async()=>dialog.innerText()
const game=async()=>JSON.parse(await raw()).game
const entry=async when=>{
  await p.clock.setFixedTime(when)
  await p.reload()
  await p.locator('#commands nav [data-a="journal"]').waitFor()
  await protectedSaves()
}
const open=async mode=>{
  await app('journal')
  await panel(mode==='letter'?'signature-start':'signature-open')
  await view(mode)
  assert.equal(await dialog.locator('[data-sig="skip"]').count(),0,'A real recipe cannot skip time')
}
async function shot(file){
  await p.waitForTimeout(flat?100:420)
  await p.screenshot({path:dir+'/'+file+'.jpg',quality:89})
  if(!await dialog.count())return
  const size=await dialog.evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight])
  assert.ok(size[0]>=size[1]-1,'Unexpected horizontal scroll '+file)
}
async function draft(){
  await open('letter')
  assert.match(await label(),/Red Bell/)
  await act('heir-2')
  await view('goal')
  await act('twist')
  await view('mix')
  await act('help')
  await act('pour-0')
  await act('pour-1')
  await act('pour-1')
  await act('undo')
  await act('pour-0')
  await act('pour-1')
}
async function sign(){
  await act('sign')
  await view('waiting')
  const t=await game()
  assert.equal(t.heirloom.due,due)
  assert.deepEqual(t.heirloom.pours,[0,1,0,1])
  assert.equal(t.heirloom.heir,'Marie')
  assert.equal(t.heirloom.maker,'Henri')
  assert.equal(t.heirloom.goal,'twist')
  assert.equal(t.heirloom.label,'Red Bell')
  assert.deepEqual(t.barrels,farm.barrels)
  assert.deepEqual(t.house,farm.house)
  assert.deepEqual(t.lastCase,farm.lastCase)
  assert.deepEqual(t.releases,farm.releases)
  assert.equal(t.cash,farm.cash)
  await protectedSaves()
}
async function collect(when){
  await act('taste')
  await view('done')
  const t=await game()
  assert.ok(t.heirloom.success)
  assert.equal(t.heirloom.xp,2)
  assert.equal(t.heirloom.settled,when)
  assert.equal(t.house.people[2].xp,farm.house.people[2].xp+2)
  assert.match(t.house.people[0].journal.join(' '),/Red Bell.*Marie/)
  assert.match(t.house.people[2].journal.join(' '),/Red Bell.*Henri/)
  assert.equal(t.house.active,farm.house.active)
  assert.deepEqual(t.barrels,farm.barrels)
  assert.deepEqual(t.lastCase,farm.lastCase)
  assert.equal(t.cash,farm.cash)
  assert.equal(t.releases[0].heirloom.heir,'Marie')
  await protectedSaves()
  return t
}
async function review(){
  await act('bench')
  await p.locator('#panel[open] [data-a="release"]').waitFor()
  const rows=await p.locator('.deduction').allTextContents()
  const signed=(await game()).heirloom
  assert.ok((await p.locator('#panel[open]').innerText()).includes(signed.trial.fit+'%'),'The match changed on the bench')
  assert.equal(rows.length,2)
  for(const row of rows)assert.match(row,/20 L/)
}
try{
  await p.goto(base+'#brewery')
  await draft()
  assert.equal(await raw(),saved[farmKey])
  await dialog.locator('[data-sig="sign"]:enabled').waitFor()
  await shot('01-for-marie')
  const stale=JSON.parse(saved[farmKey])
  stale.game.cash+=30
  await replace(JSON.stringify(stale))
  await act('sign')
  assert.match(await dialog.locator('[role="alert"]').innerText(),/reload/i)
  assert.equal(await raw(),JSON.stringify(stale))
  await replace(saved[farmKey])
  await entry(start)
  await draft()
  await sign()
  const waiting=await raw()
  await shot('02-waiting')
  await entry(due-1000)
  await open('waiting')
  assert.equal(await dialog.locator('[data-sig=taste]').count(),0)
  assert.equal(await raw(),waiting)
  await p.clock.setFixedTime(due)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await view('ready')
  await shot('03-dawn')
  const original=await collect(due)
  const complete=await raw()
  await shot('04-signed')
  await act('compare')
  await shot('05-compare')
  await act('compare')
  assert.equal(await raw(),complete)
  console.log('Journal, four pours, stale choice, DST, 4:59:59 and 05:00, journals and saves passed')
  await entry(due+1000)
  await open('done')
  assert.equal(await dialog.locator('[data-sig=taste]').count(),0)
  await review()
  await shot('06-bench')
  assert.equal(await raw(),complete)
  // Test both types of adjustment before committing any stock. Enlarging
  // the joint recipe preserves the two signatures, rewriting it does not.
  const by=async()=>(await p.locator('#panel[open]').innerText()).split('By ')[1]?.split('\n')[0]
  assert.match(await by(),/Marie/)
  await panel('adjust')
  await panel('plus:1')
  await panel('bottle')
  assert.doesNotMatch(await by(),/Marie/)
  await panel('adjust')
  await panel('plus:4')
  await panel('bottle')
  assert.match(await by(),/Marie/)
  assert.match(await by(),/Henri/)
  assert.equal(await raw(),complete)
  const staleOffer=JSON.parse(complete)
  staleOffer.game.cash+=30
  await replace(JSON.stringify(staleOffer))
  await panel('release')
  assert.equal(await raw(),JSON.stringify(staleOffer),'A stale bench sold an old recipe')
  await replace(complete)
  await entry(due+2000)
  await open('done')
  await review()
  assert.equal(await raw(),complete)
  await panel('release')
  const sold=await game()
  const amounts=original.heirloom.trial.amounts
  const quote=preview(original,amounts)
  assert.equal(sold.cash,original.cash+quote.price)
  assert.deepEqual(sold.barrels.map(b=>b.liters),farm.barrels.map(b=>b.liters-(amounts[b.id]||0)))
  assert.equal(sold.releases.length,original.releases.length+1)
  assert.deepEqual(sold.releases[1],original.releases[0])
  assert.equal(sold.releases[0].bottles,53)
  assert.equal(sold.releases[0].inspiration?.label,'Red Bell')
  assert.equal(sold.releases[0].inspiration.fit,original.heirloom.trial.fit)
  assert.match(sold.releases[0].signature,/Marie/)
  assert.match(sold.releases[0].signature,/Henri/)
  await protectedSaves()
  await shot('07-release')
  const receipt=await raw()
  await panel('journal:1')
  await panel('archive:0')
  const byline=await by()
  assert.match(byline,/Marie/)
  assert.match(byline,/Henri/)
  await p.locator('#panel[open] header [data-a="close"]').tap()
  await app('journal')
  await panel('journal:1')
  await panel('archive:1')
  await panel('signature-archive:1')
  await view('done')
  await act('compare')
  assert.match(await label(),/Henri/)
  assert.match(await label(),/Marie/)
  assert.match(await label(),/Red Bell/)
  assert.equal(await raw(),receipt,'Reopening an archived recipe changed the sale')
  console.log('Reload signature, review without charge, stale bench refused, one 40 L sale with attribution passed')
  await replace(waiting)
  await entry(due+week)
  await open('ready')
  const late=await collect(due+week)
  assert.deepEqual(late.house,original.house)
  assert.deepEqual(late.heirloom.trial,original.heirloom.trial)
  await replace(waiting)
  await entry(due+week)
  await open('ready')
  await replace(complete)
  await act('taste')
  assert.match(await dialog.locator('[role=alert]').innerText(),/reload/i)
  assert.equal(await raw(),complete)
  const old=JSON.parse(saved[farmKey])
  delete old.game.family
  delete old.game.house
  delete old.game.currency
  for(const r of old.game.releases)for(const src of r.sources)delete src.oakId
  await replace(JSON.stringify(old))
  await entry(start)
  await draft()
  assert.equal(await raw(),JSON.stringify(old))
  await act('sign')
  await view('waiting')
  assert.equal((await game()).heirloom.number,4)
  const missing=JSON.parse(waiting)
  release(missing.game,{4:missing.game.barrels[3].liters},'After Marie')
  advance(missing.game)
  await replace(JSON.stringify(missing))
  await entry(due+week)
  await open('ready')
  await act('taste')
  await view('done')
  assert.equal(await dialog.locator('[data-sig="bench"]').count(),0)
  assert.deepEqual((await game()).barrels,missing.game.barrels)
  await shot('08-missing-oak')
  await act('recipe')
  const card=dialog.locator('.sg-keepsake')
  assert.match(await card.innerText(),/Last Leaves/)
  assert.match(await card.innerText(),/42 months/)
  assert.match(await card.innerText(),/First Light/)
  assert.match(await card.innerText(),/48 months/)
  await card.tap()
  await protectedSaves()
  // A family with a pre-birthday supper can also inherit a recipe.
  const supper=newGame(112)
  release(supper,{1:10,3:10},'The original')
  for(let i=0;i<4;i++)advance(supper)
  const menu=supperMenu(supper)
  const path=menu.partners.find(p=>p.good)
  const extra=path.trials.find(menu.wins).extra
  serveSupper(supper,trialSupper(supper,path.b.id,extra).ticket,'At the stove')
  while(supper.turn<supper.releases[0].supper.due)advance(supper)
  const meal=JSON.stringify({game:supper,moving:!flat})
  await replace(meal)
  await entry(start)
  await open('letter')
  assert.match(await label(),/At the stove/)
  await act('heir-1')
  await act('echo')
  for(let i=0;i<4;i++)await act('pour-0')
  await act('sign')
  await view('waiting')
  assert.equal((await game()).heirloom.source,'supper')
  assert.equal((await game()).heirloom.heir,'Émile')
  const pending=birthdayCellar()
  sellCase(pending,quoteCase(pending,1).ticket,true,start)
  assert.equal(heirOffer(pending),null)
  const unresolved=JSON.stringify({game:pending,moving:!flat})
  await replace(unresolved)
  await entry(due+week)
  await app('journal')
  assert.equal(await p.locator('#panel[open] [data-a="signature-start"]').count(),0)
  assert.equal(await raw(),unresolved)
  await protectedSaves()
  assert.deepEqual(errors,[])
  console.log('Week late, duplicate, old save, missing oak and unresolved case passed')
}catch(e){
  console.log(await p.evaluate(()=>[document.body.className,document.body.innerText.slice(-480)]))
  await p.screenshot({path:dir+'/failure.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
