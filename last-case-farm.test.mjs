// Run against npm run build, or PORTABLE=1 against the single-file game.
// FLAT=1 exercises the WebGL fallback. These are scripted touch interactions
// with the real brewery save and a controlled local clock, never #last-case.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {birthdayCellar} from './last-case-demo.js'
import {advance} from './sim.js'
import {beginNight,bookKey,layDown} from './night-watch.js'

process.env.TZ='America/New_York'
const flat=!!process.env.FLAT,portable=!!process.env.PORTABLE
const base='https://coolship.test/',dir='scratch/v26/farm'+(flat?'-flat':'')+(portable?'-portable':'')
mkdirSync(dir,{recursive:true})
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
const farm=birthdayCellar()
// Crossing a daylight-saving boundary catches accidental fixed-hour offsets.
const start=Date.parse('2026-03-07T22:14:00-05:00'),due=Date.parse('2026-03-08T05:00:00-04:00')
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
const dialog=p.locator('#last-case[open]')
const act=id=>dialog.locator('[data-case="'+id+'"]').tap()
const view=id=>p.locator('#last-case[open][data-view="'+id+'"]').waitFor()
const app=id=>p.locator('#commands nav [data-a="'+id+'"]').tap()
const panel=id=>p.locator('#panel[open] [data-a="'+id+'"]').tap()
async function letterContrast(){
  const contrast=await dialog.locator('.lc-paper p').evaluate(p=>{
    // A global rule once made the note as pale as the parchment.
    const ink=getComputedStyle(p).color
    const paper=getComputedStyle(p.closest('.lc-paper'))
    const stops=paper.backgroundImage.match(/rgb\([^)]+\)/g)??[paper.backgroundColor]
    const value=color=>{
      const [r,g,b]=color.match(/\d+/g).slice(0,3).map(n=>n/255)
        .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
      return .2126*r+.7152*g+.0722*b+.05
    }
    return Math.min(...stops.map(stop=>value(stop)/value(ink)))
  })
  assert.ok(contrast>=4.5,'Unreadable letter. Worst ink contrast '+contrast.toFixed(2))
}
async function visit(phase,place='market'){
  await app(place)
  await panel(phase==='letter'?'case-offer':'case-visit')
  await view(phase)
  assert.equal(await dialog.locator('[data-case="dawn"]').count(),0,'No rehearsal shortcut')
}
async function shot(name){
  await p.waitForTimeout(flat?100:420)
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:89})
  const dims=await dialog.evaluate(el=>[el.scrollWidth,el.clientWidth])
  assert.ok(dims[0]<=dims[1]+1,'Dialog width '+dims)
}
async function reload(when){
  await p.clock.setFixedTime(when)
  await p.reload()
  await p.locator('#commands nav [data-a="market"]').waitFor()
  await protectedSaves()
}
async function offer(){
  await visit('letter')
  assert.match(await dialog.innerText(),/Cherry Sunday/)
  await letterContrast()
  await act('cork')
  await view('choose')
  await act('pick-1')
  await view('decide')
  assert.match(await dialog.innerText(),/Red Bell/)
  await act('hold')
  await view('check')
  assert.match(await dialog.innerText(),/74/)
}
async function collect(when){
  await letterContrast()
  await act('give')
  await view('done')
  assert.match(await dialog.innerText(),/caf[ée]/i)
  await letterContrast()
  const final=await raw(),s=JSON.parse(final).game
  assert.equal(s.lastCase.settled,when)
  assert.equal(s.cash,587)
  assert.equal(s.rep,10)
  assert.equal(s.milestone,10)
  assert.equal(s.releases.length,2)
  assert.equal(s.releases[0].bottles,80)
  assert.equal(s.releases[0].price,537)
  assert.deepEqual(s.lots,[farm.lots[0]])
  assert.deepEqual(s.barrels,farm.barrels)
  await protectedSaves()
  return final
}
async function idleCase(){
  // Count WebGL calls on the actual case. Software WebGL timings do not
  // predict frame rates on a phone, but no idle calls should be necessary.
  const measure=()=>p.evaluate(()=>window.caseDraws)
  await p.waitForTimeout(450)
  const before=await measure()
  assert.ok(before>0,'the case did not draw')
  await p.waitForTimeout(550)
  assert.equal(await measure(),before,'the case kept rendering when still')
  const canvas=await dialog.locator('.lc-still').evaluate(el=>[el.width,el.height])
  console.log('Still bottle room, zero idle calls. Case canvas',canvas)
}
if(!flat)await p.addInitScript(()=>{
  window.caseDraws=0
  const proto=WebGL2RenderingContext.prototype
  for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const original=proto[method]
    proto[method]=function(...args){
      if(this.canvas.classList?.contains('lc-still'))window.caseDraws++
      return original.apply(this,args)
    }
  }
})
try{
  await p.goto(base+'#brewery')
  if(!flat&&process.env.IDLE){
    await app('cellar')
    await panel('racks')
    await panel('case-demo')
    await view('letter')
    await idleCase()
    await act('close')
    assert.equal(await raw(),saved[farmKey])
    await panel('case-offer')
    await view('letter')
    await act('turn')
    await act('pick-1')
    await act('hold')
    await act('confirm')
    await view('waiting')
    await idleCase()
    await p.clock.setFixedTime(due)
    await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
    await view('ready')
    await collect(due)
    await idleCase()
    assert.deepEqual(errors,[])
    console.log('3D rehearsal to actual sale, dawn and settlement passed')
  }else{
  await offer()
  assert.equal(await raw(),saved[farmKey])
  assert.equal(await p.locator('body').evaluate(e=>e.classList.contains('fallback')),flat)
  await shot('01-confirm')
  // Another tab changed the balance while this confirmation was visible.
  const stale=JSON.parse(saved[farmKey])
  stale.game.cash++
  await replace(JSON.stringify(stale))
  await act('confirm')
  await view('check')
  assert.match(await dialog.locator('[role="alert"]').innerText(),/reload/i)
  assert.equal(await raw(),JSON.stringify(stale))
  await replace(saved[farmKey])
  await reload(start)
  await offer()
  await act('confirm')
  await view('waiting')
  await shot('02-waiting')
  const waiting=await raw(),s=JSON.parse(waiting).game
  assert.equal(s.lastCase.due,due)
  assert.equal(s.lastCase.hold,true)
  assert.equal(s.lastCase.number,4)
  assert.equal(s.cash,562)
  assert.equal(s.rep,8)
  assert.equal(s.releases[0].bottles,74)
  assert.equal(s.releases[0].price,512)
  assert.deepEqual(s.lots,[farm.lots[0]])
  assert.deepEqual(s.barrels,farm.barrels)
  await protectedSaves()
  await reload(due-1000)
  await visit('waiting')
  assert.equal(await dialog.locator('[data-case="give"]').count(),0)
  assert.equal(await raw(),waiting)
  await p.clock.setFixedTime(due)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await view('ready')
  await shot('03-at-five')
  assert.equal(await raw(),waiting)
  const settled=await collect(due)
  await shot('04-cafe')
  await act('table')
  assert.match(await p.locator('#panel[open]').innerText(),/Adèle kept the cork from .Red Bell/)
  await panel('close')
  await app('market')
  assert.equal(await p.locator('#panel[open] [data-a="case-offer"]').count(),0,'Only one birthday per year')
  await reload(due+1000)
  await visit('done','journal')
  assert.equal(await dialog.locator('[data-case="give"]').count(),0)
  assert.equal(await raw(),settled)
  await act('heir')
  const lesson=p.locator('#signature-room[open]')
  await lesson.waitFor()
  assert.match(await lesson.innerText(),/Red Bell/)
  await lesson.locator('button[data-sig="heir-2"]').tap()
  await lesson.locator('button[data-sig="close"]').tap()
  assert.equal(await raw(),settled)
  console.log('Birthday handoff to the maker and heir passed')
  console.log('Market, stale confirmation, held sale, reload before 05:00, exact DST dawn and journal receipt passed')

  // Fork the very same waiting save. A late player receives the same case.
  const weekLater=due+7*86400000
  await replace(waiting)
  await reload(weekLater)
  await visit('ready')
  assert.equal(await raw(),waiting)
  const late=await collect(weekLater)
  const earlyGame=JSON.parse(settled).game,lateGame=JSON.parse(late).game
  for(const game of [earlyGame,lateGame]){
    delete game.lastCase.settled
    delete game.releases[0].louise.settled
  }
  assert.deepEqual(lateGame,earlyGame)
  // A delayed tab tries to collect a case already accepted elsewhere.
  await replace(waiting)
  await reload(weekLater)
  await visit('ready')
  await replace(late)
  await act('give')
  assert.match(await dialog.locator('[role="alert"]').innerText(),/reload/i)
  assert.equal(await raw(),late)
  await protectedSaves()
  console.log('Week-late payment identical, duplicate payout blocked, night cask and story unchanged',dir)

  // A second player returns to an older save. No new oak or family fields
  // are present. Sell the entire vintage through the bottle room instead.
  const legacy=JSON.parse(saved[farmKey])
  delete legacy.game.family
  delete legacy.game.house
  delete legacy.game.currency
  for(const lot of [...legacy.game.lots,...legacy.game.releases]){
    for(const source of lot.sources)delete source.oakId
  }
  await replace(JSON.stringify(legacy))
  await reload(start)
  await app('cellar')
  await panel('racks')
  assert.equal(await p.locator('#panel[open] [data-a="case-offer"]').count(),1)
  await panel('inspect-lot:0')
  await panel('case-lot:0')
  await view('letter')
  await act('turn')
  await act('pick-0')
  await act('sell')
  await view('check')
  assert.equal(await raw(),JSON.stringify(legacy))
  await act('confirm')
  await view('waiting')
  const sold=JSON.parse(await raw()).game
  assert.equal(sold.lastCase.hold,false)
  assert.equal(sold.lastCase.number,1)
  assert.equal(sold.lastCase.guestNumber,4)
  assert.equal(sold.lastCase.connection,false)
  assert.equal(sold.lastCase.due,due)
  assert.equal(sold.releases[0].bottles,80)
  assert.equal(sold.releases[0].price,601)
  assert.equal(sold.cash,651)
  assert.equal(sold.rep,8)
  await reload(due)
  await visit('ready')
  await act('give')
  await view('done')
  await letterContrast()
  const read=JSON.parse(await raw()).game
  assert.equal(read.lastCase.settled,due)
  assert.equal(read.cash,sold.cash)
  assert.equal(read.rep,sold.rep)
  assert.equal(read.releases.length,sold.releases.length)
  assert.deepEqual(read.lots,[legacy.game.lots[1]])
  await act('table')
  assert.match(await p.locator('#panel[open]').innerText(),/Sunday Lace.*merchant/)
  await protectedSaves()
  // Another brewery year, and this time the original cork is the one
  // we actually sent to the table. Keep the real Night Cellar untouched.
  const next=JSON.parse(settled)
  for(let i=0;i<4;i++)advance(next.game)
  await replace(JSON.stringify(next))
  await reload(weekLater)
  await visit('letter')
  assert.match(await dialog.innerText(),/Adèle still has the cork from .Red Bell/)
  await act('turn')
  assert.match(await dialog.innerText(),/missing from the rack/)
  await act('close')
  assert.equal(await raw(),JSON.stringify(next))

  // A blended source can share only the smaller oak. Its stamped cork
  // still shows 01 even though the shared source in the new lot is 04.
  const mixed=JSON.parse(saved[farmKey])
  const source=mixed.game.releases[0]
  source.sources[0].liters=5
  source.sources.unshift({...source.sources[0],id:1,oakId:1,liters:15})
  await replace(JSON.stringify(mixed))
  await reload(start)
  await visit('letter')
  await act('turn')
  assert.match(await dialog.innerText(),/Oaks 01 · 04/)
  await act('pick-1')
  assert.equal(await dialog.locator('.lc-cork').getAttribute('aria-label'),'Cork from oak 01')
  await act('hold')
  await act('confirm')
  await reload(due)
  await visit('ready')
  await act('give')
  assert.match(await dialog.innerText(),/She found 04 in the margin/)
  await protectedSaves()
  assert.deepEqual(errors,[])
  console.log('Birthday recall, mixed oak and stable cork passed')
  console.log('Legacy bottle room, sell all, dawn letter without a second payout passed')
  }
}catch(e){
  console.error(await p.evaluate(()=>[document.body.className,document.body.innerText.slice(-660)]))
  await p.screenshot({path:dir+'/failure.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
