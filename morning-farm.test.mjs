// Play a real saved farm with three independent dawn appointments. This
// timeline crosses spring daylight saving and includes the previous birthday.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {heirDemo,heirOffer,sealHeir} from './heirloom.js'
import {quoteCase,sellCase,settleCase} from './last-case.js'
import {advance} from './sim.js'
import {beginNight,bookKey,layDown,predict,drawDawn} from './night-watch.js'
import {lastBottle} from './promise.js'
import {demoBottle} from './pair-table.js'
import {pairOptions,startPair} from './night-pair.js'
import {invite,backGlass} from './mentor.js'

process.env.TZ='America/New_York'
const flat=!!process.env.FLAT,portable=!!process.env.PORTABLE
const base='https://coolship.test/',dir='scratch/v28/returns/'+(flat?'flat':'gl')+(portable?'-portable':'')
mkdirSync(dir,{recursive:true})
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
const start=Date.parse('2027-03-13T22:14:00-05:00'),due=Date.parse('2027-03-14T05:00:00-04:00'),week=7*86400000
const farm=heirDemo()
sealHeir(farm,heirOffer(farm).key,2,'twist',[0,1,1,0],start)
// In the same real evening, advance a year and sell the next mature lot.
for(let i=0;i<4;i++)advance(farm)
sellCase(farm,quoteCase(farm,0).ticket,true,start+120000)
farm.barrels[3].name='The Sparrow'
const night=beginNight(farm.barrels[3],112,start+240000)
assert.ok(layDown(night,1,start+241000))
assert.ok(predict(night,0,start+242000))
for(const record of [farm.heirloom,farm.lastCase,night.waiting])assert.equal(record.due,due)
const saved={
  [farmKey]:JSON.stringify({game:farm,moving:!flat}),
  [storyKey]:JSON.stringify(lastBottle(41,1)),
  [bookKey]:JSON.stringify({rev:72,shelf:[],active:night,count:0}),
  'coolship-journey-1':JSON.stringify({screen:'farm'})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},
  timezoneId:process.env.TZ,reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,440))})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
p.setDefaultTimeout(flat?6000:90000)
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==base.slice(0,-1)||!/^[\w./-]*$/.test(u.pathname)||portable&&u.pathname!=='/')return r.abort()
  return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
await p.clock.setFixedTime(due)
await p.addInitScript(saves=>{
  if(!sessionStorage.getItem('fixture')){
    sessionStorage.setItem('fixture','seeded')
    for(const [key,value] of Object.entries(saves))localStorage.setItem(key,value)
  }
},saved)
const raw=(k=farmKey)=>p.evaluate(k=>localStorage.getItem(k),k)
const game=async()=>JSON.parse(await raw()).game
const nightView=mode=>p.locator('#little-cellar[open][data-mode="'+mode+'"]').waitFor()
const tap=(id,kind='little')=>p.locator('[data-'+kind+'="'+id+'"]:visible').last().tap()
async function shot(file){
  await p.waitForTimeout(flat?120:400)
  await p.screenshot({path:dir+'/'+file+'.jpg',quality:87})
}
const table=p.locator('#morning[open]')
const event=p.locator('#commands .event')
const buttons=['watch','case','signature']
const task=id=>table.locator('[data-morning="'+id+'"]')
const pick=id=>task(id).first().tap()
const primaryInk=async()=>{
  // The global b/small rules once printed cream text on the gold action.
  // Check both lines against every stop of the button's gradient.
  const ratio=await table.locator('.mr-stop.gold').evaluate(button=>{
    const lightness=color=>{
      const [r,g,b]=color.match(/[\d.]+/g).slice(0,3).map(n=>n/255)
        .map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
      return .05+.2126*r+.7152*g+.0722*b
    }
    const bg=getComputedStyle(button)
    const paper=(bg.backgroundImage.match(/rgb\([^)]+\)/g)||[bg.backgroundColor]).map(lightness)
    const ink=Array.from(button.querySelectorAll('b,small'),node=>lightness(getComputedStyle(node).color))
    const low=Math.min(...paper),high=Math.max(...paper)
    return Math.min(...ink.map(value=>value<low?low/value:value>high?value/high:1))
  })
  assert.ok(ratio>=4.5,'Pale text on the main choice, contrast '+ratio.toFixed(2))
}
const visible=async ids=>{
  await table.waitFor()
  for(const id of buttons){
    if(ids.includes(id))await task(id).waitFor()
    else assert.equal(await task(id).count(),0,'Already claimed '+id)
  }
  if(ids.length)await primaryInk()
}
const rawBook=async()=>JSON.parse(await raw(bookKey))
const untouched=async()=>{
  for(const key of [farmKey,storyKey,bookKey])assert.equal(await raw(key),saved[key],'Unexpected edit to '+key)
}
const room={
  watch:()=>nightView('ready'),
  case:()=>p.locator('#last-case[open][data-view=ready]').waitFor(),
  signature:()=>p.locator('#signature-room[open][data-view=ready]').waitFor()
}
const leave=id=>tap('close',({watch:'little',case:'case',signature:'sig'})[id])
const open=async(id)=>{
  await pick(id)
  await room[id]()
  assert.equal(await p.locator('[data-little="jump"]:visible,[data-case="dawn"]:visible,[data-sig="skip"]:visible').count(),0)
}
const draw=async()=>{
  await tap('draw')
  await nightView('reading')
}
const settle=async id=>{
  if(id==='watch')await draw()
  else if(id==='case'){
    await tap('give','case')
    await p.locator('#last-case[open][data-view=done]').waitFor()
  }else{
    await tap('taste','sig')
    await p.locator('#signature-room[open][data-view=done]').waitFor()
  }
}
const replace=async (farmData=saved[farmKey],nightData=saved[bookKey])=>{
  await p.evaluate(([farmKey,bookKey,farmData,nightData])=>{
    localStorage.setItem(farmKey,farmData)
    localStorage.setItem(bookKey,nightData)
  },[farmKey,bookKey,farmData,nightData])
}
const check=async(ids,when)=>{
  const g=await game(),book=await rawBook()
  const visits=ids.includes('case'),joint=ids.includes('signature'),poured=ids.includes('watch')
  assert.equal(g.turn,farm.turn)
  assert.deepEqual(g.barrels,farm.barrels)
  assert.equal(g.cash,farm.cash+(visits?farm.lastCase.thanks:0))
  assert.equal(g.rep,farm.rep+(visits?farm.lastCase.rep:0))
  assert.equal(g.lastCase.settled,visits?when:undefined)
  assert.equal(g.releases[0].louise.settled,g.lastCase.settled)
  assert.equal(g.releases[0].bottles,farm.releases[0].bottles+(visits?6:0))
  assert.equal(g.heirloom.settled,joint?when:undefined)
  assert.equal(g.releases[1].heirloom?.settled,g.heirloom.settled)
  assert.equal(g.heirloom.xp,joint?2:0)
  assert.equal(g.house.people[2].xp,farm.house.people[2].xp+(joint?2:0))
  assert.equal(book.active.reveals.length,poured?1:0)
  assert.equal(book.active.reveals[0]?.opened,poured?when:undefined)
  assert.equal(book.active.reveals[0]?.guess,poured?night.waiting.guess:undefined)
  assert.equal(book.active.batch,'The Sparrow')
  if(!poured)assert.equal(await raw(bookKey),saved[bookKey])
  if(!joint&&!visits)assert.equal(await raw(),saved[farmKey])
  assert.equal(await raw(storyKey),saved[storyKey])
}
const reopen=async()=>{
  await p.reload()
  await p.locator('#commands nav [data-a=journal]').waitFor({state:'attached'})
}
const completed=async()=>{
  await visible([])
  const record=await table.evaluate(el=>[el.textContent,...Array.from(el.querySelectorAll('[aria-label],img'),n=>n.getAttribute('aria-label')||n.alt)].join(' '))
  for(const name of ['The Sparrow','Sunday Lace','Red Bell'])assert.ok(record.includes(name),record)
  await shot('all-tasted')
  if(flat){
    // The finished journal leads back to the same tasting notes without
    // redrawing. Choose fruit there and commit exactly one new dawn.
    const first=await rawBook()
    await pick('resume')
    await nightView('reading')
    assert.deepEqual(await rawBook(),first)
    await tap('read')
    await nightView('choose')
    await tap('oak:1')
    await nightView('resting')
    const next=await rawBook()
    assert.equal(next.active.waiting.due,first.active.reveals[0].opened+86400000)
    assert.equal(next.active.batch,'The Sparrow')
    await leave('watch')
  }else await pick('close')
  const receipt=await raw(),sample=await raw(bookKey)
  await reopen()
  await event.waitFor()
  assert.ok(!await table.isVisible())
  assert.equal(await p.locator('[data-little="draw"]:visible,[data-case="give"]:visible,[data-sig="taste"]:visible').count(),0)
  assert.equal(await raw(),receipt)
  assert.equal(await raw(bookKey),sample)
  assert.equal(await raw(storyKey),saved[storyKey])
}
async function round(order,when){
  await p.clock.setFixedTime(when)
  if(flat){
    await replace()
    await reopen()
  }
  const done=[]
  for(const id of order){
    const pending=order.filter(x=>!done.includes(x))
    // A lone unclaimed night cask opens directly on a fresh visit.
    if(pending.length===1&&id==='watch')await room.watch()
    else{
      await visible(pending)
      await open(id)
    }
    await settle(id)
    done.push(id)
    await check(done,when)
    await leave(id)
    const remaining=order.filter(x=>!done.includes(x))
    if(remaining.length){
      await visible(remaining)
      await task('page').waitFor()
      if(flat&&done.length===1){
        await pick('page')
        const record=await table.locator('canvas').getAttribute('aria-label')
        for(const [key,name] of Object.entries({watch:'The Sparrow',case:'Sunday Lace',signature:'Red Bell'}))
          assert.equal(record.includes(name),key===id,'Unopened appointment shown in journal')
        await pick('back')
        await visible(remaining)
      }
      await shot(order[0]+'-after-'+id)
      if(flat)await reopen()
      await check(done,when)
    }
  }
  await completed()
  await check(done,when)
  console.log(order.join(', '),when===due?'05:00':'a week late','single settlement and interrupted returns passed')
}
async function onward(id,next){
  await replace()
  await reopen()
  await open(id)
  await settle(id)
  await check([id],due+week)
  const receipt=await raw()
  await tap(next,id==='case'?'case':'sig')
  const panel=p.locator('#panel[open]')
  await panel.waitFor()
  assert.ok(!await table.isVisible(),'Morning table behind '+next)
  if(next==='bench')assert.match(await panel.innerText(),/Red Bell/)
  else assert.match(await panel.innerText(),/Sunday Lace/)
  await panel.locator('header [data-a="close"]').tap()
  await p.locator('#commands .event[data-a=morning]').tap()
  await visible(buttons.filter(x=>x!==id))
  assert.equal(await raw(),receipt)
  assert.equal(await raw(bookKey),saved[bookKey])
  assert.equal(await raw(storyKey),saved[storyKey])
}
async function wager(){
  // An older bottle is named independently of its barrel. Reopening the
  // table should still offer the player's chosen bottle with a blind bet.
  const original=demoBottle()
  original.label='Cherry & Oak'
  original.started=start-week
  original.sealed=start-86400000
  const trial=startPair(original,pairOptions(original)[1],start)
  assert.ok(invite(trial,original,2))
  assert.ok(backGlass(trial,'new',start+1000))
  trial.lesson.blind=true
  await replace(saved[farmKey],JSON.stringify({rev:17,active:trial,count:1,shelf:[original]}))
  await reopen()
  await visible(buttons)
  assert.match(await table.innerText(),/Cherry & Oak/i)
  await open('watch')
  await tap('draw')
  await nightView('settle')
  await tap('serve')
  await nightView('reading')
  await tap('pick:new')
  await tap('read')
  await nightView('bottle')
  await p.locator('#little-cellar input').fill('Another Spring')
  await tap('seal')
  await nightView('kept')
  await leave('watch')
  await visible(['case','signature'])
  await task('page').waitFor()
  await reopen()
  await visible(['case','signature'])
  const book=await rawBook()
  assert.equal(book.active,null)
  assert.equal(book.shelf[0].favorite,'new')
  assert.equal(book.shelf[0].label,'Another Spring')
  assert.deepEqual(book.shelf[1],JSON.parse(JSON.stringify(original)))
  assert.equal(await raw(),saved[farmKey])
  assert.equal(await raw(storyKey),saved[storyKey])
  console.log('Shelf bottle, wager, favourite, new label and deferred farm activities passed')
}
try{
  // Waking a suspended tab at dawn should refresh its rack without ripping
  // the player out of an already-open room or skipping an actual tasting.
  await p.clock.setFixedTime(due-1000)
  await p.goto(base)
  await event.waitFor()
  assert.notEqual(await event.getAttribute('data-a'),'morning')
  assert.ok(!await table.isVisible())
  await untouched()
  await p.clock.setFixedTime(due)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await p.locator('#commands .event[data-a=morning]').waitFor()
  await shot('wake')
  await event.tap()
  await visible(buttons)
  await shot('fresh')
  const title=await table.innerText()
  for(const name of ['The Sparrow','Sunday Lace','Red Bell'])assert.ok(title.includes(name),title)
  await pick('close')
  await untouched()
  if(flat)await reopen()
  else await event.tap()
  await visible(buttons)
  // Looking is free. A player who closes an unopened tasting can return.
  for(const id of flat?buttons:['watch']){
    await open(id)
    if(id==='watch'&&!flat){
      await tap('draw')
      await p.keyboard.press('Escape')
      await p.waitForTimeout(1600)
    }else await leave(id)
    await visible(buttons)
    await untouched()
  }
  if(flat)await pick('close')
  await untouched()
  console.log('04:59:59, exact local 05:00 page wake, all previews left unpaid and undrawn')
  await round(buttons,due)
  if(flat){
    await round(['case','signature','watch'],due+week)
    await round(['signature','watch','case'],due+week)
    await onward('signature','bench')
    await onward('case','table')
    console.log('Explicit onward routes to the bench and supper passed')
    await wager()
    // A pre-signature farm still has a valid active birthday and night
    // cask. Do not migrate until a transaction actually occurs.
    const legacy=JSON.parse(saved[farmKey])
    for(const k of ['heirloom','currency','house','family'])delete legacy.game[k]
    for(const r of legacy.game.releases)for(const source of r.sources)delete source.oakId
    const previous=JSON.stringify(legacy)
    await replace(previous)
    await reopen()
    await visible(['watch','case'])
    await open('case')
    assert.equal(await raw(),previous)
    await settle('case')
    await leave('case')
    await visible(['watch'])
    assert.equal((await game()).cash,farm.cash+farm.lastCase.thanks)
    assert.equal(await raw(bookKey),saved[bookKey])
    assert.equal(await raw(storyKey),saved[storyKey])
    // The next tab has collected Louise's six while this visit was open.
    const received=await raw()
    await replace(previous)
    await reopen()
    await open('case')
    await replace(received)
    await tap('give','case')
    assert.match(await p.locator('#last-case [role=alert]').innerText(),/reload/i)
    assert.equal(await raw(),received)
    assert.equal(await raw(bookKey),saved[bookKey])
    assert.equal(await raw(storyKey),saved[storyKey])
    console.log('Older brewery, second-tab duplicate collection refused')

    // Closing the optional detour to the night cask from a completed page
    // should still return to the story the player had open before dawn.
    const current=JSON.parse(saved[farmKey]),book=JSON.parse(saved[bookKey])
    settleCase(current.game,farm.lastCase.ticket,due+week)
    drawDawn(book.active,due+week)
    await replace(JSON.stringify(current),JSON.stringify(book))
    await p.evaluate(()=>localStorage.setItem('coolship-journey-1',JSON.stringify({screen:'story',hero:1})))
    await reopen()
    await open('signature')
    await settle('signature')
    await leave('signature')
    await pick('resume')
    await nightView('reading')
    await leave('watch')
    await p.locator('#heir[data-phase=bottle][data-hero="1"]').waitFor()
    assert.deepEqual(JSON.parse(await raw(storyKey)).s,JSON.parse(saved[storyKey]).s)
    assert.equal(await raw(bookKey),JSON.stringify(book))
    console.log('Finishing a tasting returned to Émile’s story')
  }
  assert.deepEqual(errors,[])
}catch(e){
  console.log(await p.evaluate(()=>[location.hash,document.body.className,document.body.innerText.slice(-670)]))
  await p.screenshot({path:dir+'/failure.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
