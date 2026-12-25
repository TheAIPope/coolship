// Weekend upgrade check. Touch recordings from v57 use existing synthetic
// ferry, orchard and brewery profiles. Only dessert and table deltas are
// archived. Optional BASELINE=1 uses LEGACY, REUSE=1 uses the recordings.
// Browser requests are fulfilled from disk in a clean, phone-sized context.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {tableKey,toastKey,readTable,readToast,wish,menu,original,dominant,tally,samples} from './supper.js'
import {caseKey,trialKey,readCase,readTrial} from './winter-case.js'
import {cherryKey as key,pairKey as pair,readCherry,readPair} from './cherry-call.js'
import {runKey,letterKey,readRun,readLetter,load} from './crossing.js'

const {BASELINE,REUSE,BUILD='dist',LEGACY='scratch/v58/return57',RUN='current',PORTABLE,TRACE,WEBGL,SIZE='390x844',WAIT=35000}=process.env
const prefix='scratch/v58/return',file=prefix+'/v57.json',out=prefix+'/'+(BASELINE?'baseline':RUN)
mkdirSync(out,{recursive:true})
const cellar='#open-cellar',table='#supper-table'
const base='https://coolship.test/',zone='America/New_York'
process.env.TZ=zone
const dawn=Date.parse('2027-11-07T05:00:00-05:00'),before=Date.parse('2027-11-06T23:30:00-04:00')
const late=dawn+13*86400000
const errors=[],blocked=[],issues=[]
const [width,height]=SIZE.split('x').map(Number)
const args=WEBGL?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:[...args,'--no-sandbox']})
let ctx,p,stored,shots=0,taps=0
const room=(page=p)=>page.locator('#frost[open]')
const text=(page=p)=>room(page).innerText({timeout:1200}).catch(()=>'No room '+page.url())
const btn=(id,page=p)=>room(page).locator('[data-frost="'+id+'"]:visible').last()
const wait=(id,page=p)=>btn(id,page).waitFor()
const live=(page=p)=>page.evaluate(()=>({...localStorage}))
const capture=async(id,page=p)=>{
  ++shots
  await page.evaluate(()=>document.fonts.ready)
  const bad=await room(page).evaluate(async el=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    // Chrome can keep :active on the control replacing a tapped button
    // for a few frames. Its 98% pressed scale isn't its resting touch size.
    const until=performance.now()+400
    while(el.querySelector('button:active')&&performance.now()<until)
      await new Promise(resolve=>requestAnimationFrame(resolve))
    const bad=[]
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push('viewport overflow')
    if(/undefined|\bnull\b|NaN/.test(el.innerText))bad.push('missing data')
    for(const b of el.querySelectorAll('button:not([hidden])')){
      const r=b.getBoundingClientRect(),id=b.dataset.frost||b.className
      if(!r.width||!r.height)continue
      if(r.top< -1||r.left< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(id+' outside')
      else if(!b.disabled&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(id+' blocked')
      else if(Math.min(r.width,r.height)<43.9)bad.push(id+' '+r.width+'×'+r.height+' small, scale '+getComputedStyle(b).scale)
      else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)bad.push(id+' clipped')
    }
    return bad
  })
  if(bad.length){issues.push([id,...bad]);console.error('Layout',issues.at(-1))}
  if(TRACE)console.log(id,(await text(page)).replaceAll('\n',' · '))
  await page.screenshot({path:out+'/'+id+'.jpg',quality:90})
}
async function tap(ids,page=p){
  for(const id of ids.split(' ')){
    if(TRACE)console.log(id)
    if(!await btn(id,page).count())assert.fail('No '+id+' in '+await text(page))
    await btn(id,page).tap()
    ++taps
  }
}
async function verify(store=stored,page=p){
  const current=await live(page)
  for(const [k,v] of Object.entries(store))assert.ok(current[k]===v,k+' changed')
  return current
}
async function tick(time,page=p){
  await page.clock.setFixedTime(time)
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
}
async function open(hash,store,old=false,time=before){
  if(ctx)await ctx.close()
  stored={...store}
  ctx=await browser.newContext({isMobile:true,viewport:{width,height},hasTouch:true,reducedMotion:'reduce',timezoneId:zone})
  ctx.setDefaultTimeout(+WAIT)
  ctx.on('weberror',e=>{console.error(e.error());errors.push(e.error().message)})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&!old&&r.request().resourceType()==='document')return r.fulfill({path:PORTABLE==='1'?'Coolship.html':PORTABLE,contentType:'text/html'})
    if(PORTABLE&&!old||u.origin+'/'!==base||!/^\/[\w./-]*$/.test(u.pathname)){
      blocked.push(u.href.slice(0,90));return r.abort()
    }
    return r.fulfill({path:(old?LEGACY:BUILD)+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  await p.clock.setFixedTime(time)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.seeded)return
    sessionStorage.seeded='yes'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  await p.goto(base+hash)
  await room().waitFor()
  await verify()
}
async function reload(hash){
  if(hash)assert.equal(new URL(p.url()).hash,hash)
  const memo=await live()
  await p.reload()
  await room().waitFor()
  await verify(memo)
}
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const old=json('scratch/v54/return/v53.json')
const reunions=json('scratch/v55/return/v54.json')
const orchards=json('scratch/v56/return/v55.json')
const crossings=json('scratch/v57/return/v56.json')
function prior(name){
  const {source:fruit,...trip}=crossings[name]
  const {source,...delta}=orchards[fruit]
  const {source:first,...order}=reunions[source]
  const saved={...old[first],...order,...delta,...trip}
  assert.ok(readCase(saved[caseKey]))
  assert.equal(readTrial(saved[trialKey]).due,dawn)
  assert.ok(readCherry(saved[key]))
  if(saved[pair])assert.equal(readPair(saved[pair]).due,dawn)
  assert.ok(readRun(saved[runKey]))
  if(saved[letterKey])assert.equal(readLetter(saved[letterKey]).due,dawn)
  return saved
}

const readDinner=async()=>readTable((await live())[tableKey])
const readBottle=async()=>readToast((await live())[toastKey])
const dinnerHost=s=>wish(s.game)[s.seat].who
const exists=async(id,page=p)=>!!(await btn(id,page).count())
const noWrite=/unsaved|not saved|cannot save|could not save|couldn’t save|this tab|no space|failed|storage|couldn’t keep/i
async function record(){
  const deltas={}
  async function snap(name,source){
    const saved=await verify(),g=await readDinner(),s=await readBottle()
    assert.ok(g)
    const c=load(g.source)
    deltas[name]={source,[tableKey]:saved[tableKey]}
    if(s){
      assert.equal(s.due,dawn)
      deltas[name][toastKey]=saved[toastKey]
    }
    await capture('v57-'+name)
    console.log('v57',name,c.who,c.number,c.second,'·',g.phase,s?dinnerHost(s)+' “'+s.name+'”':'no bottle',s?.choice==null?'':samples(s)[s.choice])
  }
  // Follow both favourites in course three. The glass we keep can be
  // the second guest's even if someone else took delivery on the ferry.
  async function host(){
    await wait('pour1')
    await tap('pour1 swap serve next')
    for(let course=1;course<=2;course++){
      const g=await readDinner(),pair=wish(g),{need}=menu(g)
      for(const seat of pair){
        const glass=course===1&&dominant(seat.ideal)!==need?seat.alt:seat.ideal
        for(const [i,n] of glass.entries())for(let j=0;j<n;j++)await tap('pour'+i)
      }
      await tap(course===1?'serve next':'serve')
    }
    const g=await readDinner()
    assert.ok(tally(g).perfect)
    return g
  }
  for(const [source,label,seat,change,trial] of [
    ['mailed','Nell & Jo’s last cherry',0,1,true],
    ['jan','After the sale',0,2,false],
    ['visiting','Bottle №48 & “Lemon”',1,0,false],
    ['cart','Winter by the Cove',0,1,true],
    ['served','Fog on the Bridge',0,2,false]
  ]){
    await open(table,prior(source),true)
    const g=await host()
    if(source==='cart')await snap('dinner',source)
    await tap('keep'+seat+' change'+change)
    const input=p.locator('#supper-name')
    await input.fill(label)
    await input.blur()
    await tap('seal')
    const s=await readBottle()
    assert.equal(s.name,label)
    assert.deepEqual(s.game,g)
    if(source==='mailed'){
      await snap('sealed',source)
      await tap('again pour1')
      await snap('paused',source)
    }
    await tick(dawn-1)
    assert.equal(await exists('morning'),false)
    await tick(dawn)
    await wait('morning')
    await tap('morning vote'+(trial?1-original(s):original(s)))
    const voted=await readBottle()
    assert.equal(voted.choice,trial?1-original(s):original(s))
    await snap(source,source)
    if(source==='cart'){
      await tap('again pour1 swap serve next')
      await snap('returning',source)
    }
  }
  // Nell's Dry can be poured straight even when Old Chapel was sold.
  // Anouk's meal supplied three dry measures. Keep the unusual pour.
  await open(table,prior('mailed'),true)
  await host()
  await tap('retry pour0 pour1 pour1 pour2 pour2 pour2 serve')
  const unusual=await readDinner()
  assert.deepEqual(unusual.cups[1],[0,0,3])
  await tap('keep1 change1')
  await p.locator('#supper-name').fill('Nell’s Borrowed Pin')
  await tap('seal')
  const dry=await readBottle()
  await tick(dawn)
  await tap('morning vote'+original(dry))
  await snap('dry','mailed')
  await open(table,prior('sailing'),true)
  await wait('pour1')
  await tap('pour1')
  await snap('sailing','sailing')
  if(BASELINE)writeFileSync(file,JSON.stringify(deltas))
  return deltas
}
try{
  const deltas=REUSE?json(file):await record()
  const records=Object.fromEntries(Object.entries(deltas).map(([name,{source,...delta}])=>[name,{...prior(source),...delta}]))
  if(!BASELINE)await replay(records)
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
  assert.deepEqual(issues,[])
  console.log('PASS',process.env.CASE||'all',taps,'touches',shots,'captured',SIZE,'views')
}catch(e){
  if(p&&!p.isClosed()){
    console.error((await text()).replaceAll('\n',' · '))
    await capture('failure').catch(()=>{})
  }
  throw e
}finally{await browser.close()}

async function rehearsal(hash){
  const memo=await live()
  await p.goto(base+'#night-rehearsal')
  const practice=p.locator('#little-cellar[open]')
  for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read']){
    await practice.locator('[data-little="'+a+'"]:visible').last().tap()
    taps++
  }
  await practice.locator('[data-little=seal]').tap()
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await verify(memo)
  await p.goto(base+hash)
  await room().waitFor()
  await verify(memo)
  console.log('Rehearsal did not move any real cellar or table slot.')
}
async function refuse(slot){
  await p.evaluate(id=>{
    const put=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k===id)throw new DOMException('No room','QuotaExceededError')
      return put.call(this,k,v)
    }
  },slot)
}
async function otherTab(hash,run,denyStorage=false){
  const other=await ctx.newPage()
  try{
    await other.clock.setFixedTime(await p.evaluate(()=>Date.now()))
    if(denyStorage)await other.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage disabled','SecurityError')}})
    })
    await other.goto(base+hash)
    await room(other).waitFor()
    await run(other)
  }finally{await other.close();await p.bringToFront()}
}

async function replay(records){
  const {newWeekend,request,weekendKey,readWeekend,stepWeekend}=await import('./weekend.js')
  const game=async(page=p)=>readWeekend((await live(page))[weekendKey])
  const sourceOf=({[tableKey]:raw,[toastKey]:mail})=>{
    const toast=readToast(mail)
    return toast?.choice!=null?{toast}:{table:readTable(raw)}
  }
  const start=(name,when=late)=>open(cellar,records[name],false,when)
  const cask=g=>['a','b'][request(g).target]
  async function reloadAt(g){
    await reload(cellar)
    assert.deepEqual(await game(),g)
    await verify()
  }
  async function move(g,id){
    const expected=stepWeekend(g,id)
    assert.notEqual(expected,g,'No move '+id+' in '+g.phase)
    await tap(id)
    assert.deepEqual(await game(),expected)
    await verify()
    return expected
  }
  async function draw(g){
    const q=request(g)
    g=await move(g,cask(g))
    assert.equal(g.phase,'tap')
    await tap('byHand measure')
    const carried=await game()
    assert.equal(carried.phase,'carry')
    assert.deepEqual(carried,stepWeekend(g,'draw'+q.goal))
    await verify()
    return carried
  }
  async function home(g){
    await tap('goBar')
    const next=await move(g,'serve')
    assert.equal(next.phase,g.round?'blend':'plan')
    return next
  }
  async function complete(g){
    let step=await home(g)
    const h=await move(step,request(step).need)
    const gift=await draw(h)
    step=await home(gift)
    const count=request(step).recipe
    for(let i=0;i<3;i++)step=await move(step,i<count?'addGift':'addYoung')
    step=await move(step,'finish')
    assert.equal(step.phase,'result')
    return step
  }
  // Replay named, mixed, sold and mid-flight histories. The dinner host
  // and the saved glass may belong to different people at the same table.
  async function orders(){
    for(const name of ['jan','visiting','dinner','cart','returning','sailing','mailed','served','sealed','dry']){
      await start(name)
      const src=sourceOf(stored),g=newWeekend(src),r=request(g)
      await wait('seek')
      await capture('order-'+name)
      const written=await text()
      assert.ok(written.includes(r.who),written)
      if(src.toast){
        assert.equal(r.who,dinnerHost(src.toast))
        assert.ok(written.includes(src.toast.name),written)
      }
      if(name==='sealed')assert.ok(!written.includes(readToast(stored[toastKey]).name),written)
      if(name==='jan'||name==='mailed'){
        assert.equal(r.names[r.sold],name==='jan'?'The Bridge':'Old Chapel')
        assert.equal(r.numbers[r.target],48)
        assert.doesNotMatch(written,/Old Chapel|The Bridge/)
      }
      if(name==='visiting'){
        assert.equal(r.who,'Anouk')
        assert.equal(r.numbers[r.target],48)
      }
      if(name==='dry'){
        assert.equal(r.who,'Nell')
        assert.equal(r.dry,true)
        assert.equal(r.oak,'Nell’s Dry')
      }
      const h=await move(g,'seek')
      await capture('find-'+name)
      if(name==='jan'||name==='visiting')await reloadAt(h)
      console.log(name,r.who,r.order,r.numbers[r.target])
    }
  }
  async function regular(){
    // At the table, the house label came in with Piet. Anouk ordered
    // mostly cherry and kept the glass. Her cask is the second one.
    await open(table,records.visiting,false,late)
    const src=sourceOf(stored)
    await tap('morning')
    await capture('bottle')
    const scene=await room().locator('.fe-view > canvas').elementHandle()
    await tap('toWeekend')
    await wait('seek')
    let g=newWeekend(src)
    assert.equal(request(g).home,48)
    assert.equal(request(g).who,'Anouk')
    g=await move(g,'seek')
    g=await move(g,cask(g)==='a'?'b':'a')
    assert.equal(g.phase,'find')
    await capture('other-cask')
    assert.equal(await scene.evaluate(c=>c.isConnected),true)
    await reloadAt(g)
    const same=await room().locator('.fe-view > canvas').elementHandle()
    g=await draw(g)
    await capture('named-carry')
    const win=await complete(g)
    assert.equal(win.lights,1)
    await capture('named-result')
    await tap('again')
    const next=await game()
    assert.deepEqual(next,newWeekend(src,1,1))
    await tap('toTable')
    await wait('morning')
    await tap('toWeekend')
    await wait('seek')
    assert.deepEqual(await game(),next)
    assert.equal(await same.evaluate(c=>c.isConnected),true)
    await verify()
    console.log('Anouk kept Piet’s cherry beer. The order used №48 instead of the house cask №24 and relit the same canvas.')
  }
  async function caskTap(){
    // The family has already found the cask. Tap the physical spigot
    // twice. The second tap should close it even with motion reduced.
    await start('jan')
    await wait('seek')
    const g=newWeekend(sourceOf(stored))
    await move(g,'seek')
    await tap(cask(g))
    await wait('flow')
    await capture('spigot')
    const canvas=room().locator('.fe-view > canvas')
    const pos=await canvas.boundingBox()
    const touch=async()=>{
      await p.touchscreen.tap(pos.x+pos.width/2,pos.y+pos.height/2)
      taps++
    }
    await touch()
    assert.equal(await btn('flow').textContent(),'Stop')
    await touch()
    const u=await game()
    console.log('Physical spigot',u.phase,u.level,u.adjusted)
    assert.ok(u.adjusted||u.phase==='carry','The second tap left the physical tap running')
    await verify()
    await reloadAt(u)
  }
  async function denied(){
    await start('served')
    await wait('seek')
    const memo=await live()
    await refuse(weekendKey)
    await tap('seek')
    await capture('quota')
    await verify(memo)
    assert.match(await text(),noWrite)
    await reload(cellar)
    await move(newWeekend(sourceOf(stored)),'seek')
    const saved=await live()
    await otherTab(cellar,async other=>{
      await wait('seek',other)
      await tap('seek',other)
      await capture('disabled',other)
      assert.match(await text(other),noWrite)
    },true)
    await verify(saved)
  }
  async function stale(){
    await start('returning')
    const g=newWeekend(sourceOf(stored))
    await otherTab(cellar,async other=>{
      await wait('seek',other)
      const h=await move(g,'seek')
      const memo=await live()
      if(!await exists('catchUp',other))await tap('seek',other)
      await wait('catchUp',other)
      await capture('stale',other)
      await verify(memo,other)
      await tap('catchUp',other)
      assert.deepEqual(await game(other),h)
      const id=cask(h)
      await capture('caught-up',other)
      assert.equal(await room(other).getAttribute('data-inside'),'true')
      await tap(id,other)
      assert.deepEqual(await game(other),stepWeekend(h,id))
      await verify(stored,other)
    })
  }
  async function interleaved(){
    await start('paused',before)
    const parked=await readDinner(),sealed=await readBottle()
    assert.equal(sealed.choice,null)
    assert.equal(sealed.due,dawn)
    assert.equal(parked.seed,1)
    let g=newWeekend(sourceOf(stored))
    await wait('seek')
    assert.ok(!(await text()).includes(sealed.name))
    g=await move(g,'seek')
    g=await draw(g)
    await capture('pending-carry')
    await reloadAt(g)
    await rehearsal(cellar)
    assert.deepEqual(await game(),g)
    await tap('toTable')
    await wait('swap')
    assert.equal(new URL(p.url()).hash,table)
    assert.deepEqual(await readDinner(),parked)
    for(const when of ['2027-11-07T01:30:00-04:00','2027-11-07T01:30:00-05:00',dawn-9000]){
      await tick(typeof when==='number'?when:Date.parse(when))
      assert.equal(await exists('morning'),false)
      assert.deepEqual(await readBottle(),sealed)
      await verify()
    }
    // setFixedTime freezes Date.now while browser timers keep running.
    // Cross before freezing the last ms, when the refresh timer repeats.
    await tap('toWeekend')
    await tick(dawn-1)
    assert.equal(await btn('toTable').textContent(),'Supper')
    await tick(dawn)
    assert.equal(await btn('toTable').textContent(),'Taste')
    assert.deepEqual(await game(),g)
    await capture('cellar-dawn')
    await tap('toTable')
    await wait('morning')
    await capture('table-dawn')
    await tick(late)
    await reload(table)
    await tap('morning')
    await capture('table-taste')
    assert.deepEqual(await readBottle(),sealed)
    const pick=1-original(sealed)
    await tap('vote'+pick)
    assert.deepEqual(await readBottle(),{...sealed,choice:pick})
    stored={...stored,[toastKey]:(await live())[toastKey]}
    await capture('table-voted')
    await tap('toWeekend')
    assert.equal(new URL(p.url()).hash,cellar)
    await verify()
    assert.deepEqual(await game(),g)
    assert.deepEqual(await readDinner(),parked)
    await capture('back-to-carry')
    await reloadAt(g)
    const win=await complete(g)
    await capture('previous-result')
    await reloadAt(win)
    await tap('again')
    const next=await game()
    assert.equal(next.phase,'welcome')
    assert.deepEqual(next.source,sourceOf(stored))
    assert.equal(request(next).order,sealed.name)
    await capture('new-regular')
    await verify()
    await tap('toTable')
    await wait('swap')
    assert.deepEqual(await readDinner(),parked)
    await verify()
    console.log('The old blind vote survived the DST fold, 13 missed days, a rehearsal and parked glasses. New bottle takes effect next weekend.')
  }
  async function both(){
    const {askJo,keyRing,readKeys,covered,teach,knows}=await import('./weekend.js')
    const keys=async()=>readKeys((await live())[keyRing])
    await start('paused',before)
    const sealed=await readBottle()
    await wait('seek')
    const g=await move(newWeekend(sourceOf(stored)),'seek')
    const win=await complete(await draw(g))
    await tap('giveKey')
    const key=await keys()
    assert.deepEqual(key,askJo(win,null,before))
    assert.equal(key.due,sealed.due)
    assert.equal(key.due,dawn)
    await tap('again seek')
    const carrying=await draw(await game())
    await reloadAt(carrying)
    await tick(dawn-1)
    assert.equal(await exists('visitJo'),false)
    assert.equal(await btn('toTable').textContent(),'Supper')
    await tick(dawn)
    await wait('visitJo')
    assert.equal(await btn('toTable').textContent(),'Taste')
    await capture('two-dawns')
    await tick(late)
    await reloadAt(carrying)
    const index=covered(key).target
    await tap('visitJo note'+(1-index))
    const wrong=teach(key,1-index,late)
    assert.deepEqual(await keys(),wrong)
    await capture('first-guess')
    await tap('backToShift toTable morning')
    await tap('vote'+original(sealed))
    const voted=await readBottle()
    assert.deepEqual(voted,{...sealed,choice:original(sealed)})
    stored={...stored,[toastKey]:(await live())[toastKey]}
    await tap('toWeekend')
    assert.deepEqual(await game(),carrying)
    assert.deepEqual(await keys(),wrong)
    await tap('visitJo')
    await otherTab(cellar,async other=>{
      await wait('visitJo',other)
      await tap('visitJo',other)
      await tap('note'+index)
      const learned=await keys()
      assert.deepEqual(learned,teach(wrong,index,late))
      assert.ok(knows(learned,carrying))
      await wait('catchUp',other)
      await capture('stale-lesson',other)
      await tap('catchUp',other)
      assert.deepEqual(await game(other),carrying)
      assert.equal(await exists('visitJo',other),false)
      await verify(stored,other)
    })
    await tap('backToShift')
    await reloadAt(carrying)
    assert.deepEqual(await readBottle(),voted)
    assert.ok(knows(await keys(),carrying))
    await capture('after-both')
    console.log('Jo and the blind bottle had the same real appointment. Wrong guess, vote, stale tab and correct guess left the glass intact.')
  }
  const cases={orders,regular,interleaved,stale,denied,caskTap,both}
  for(const name of process.env.CASE?.split(',')||Object.keys(cases))await cases[name]()
}
