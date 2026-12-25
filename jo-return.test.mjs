// Test v58 players returning for Jo's winter. Recordings are synthetic
// deltas over the v57 profiles. BASELINE=1 records with the old build.
// REUSE=1 replays from the fixture. All requests are routed from disk.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {tableKey,toastKey,readTable,readToast,original} from './supper.js'
import {caseKey,trialKey,readCase,readTrial} from './winter-case.js'
import {cherryKey as key,pairKey as pair,readCherry,readPair} from './cherry-call.js'
import {runKey,letterKey,readRun,readLetter} from './crossing.js'

import {weekendKey,keyRing,newWeekend,readWeekend,readKeys,request,stepWeekend,covered,knows,outcome} from './weekend.js'

const {BASELINE,REUSE,BUILD='dist',LEGACY='scratch/v59/return58',RUN='current',PORTABLE,TRACE,WEBGL,SIZE='390x844',WAIT=35000}=process.env
const prefix='scratch/v59/return',file=prefix+'/v58.json',out=prefix+'/'+(BASELINE?'baseline':RUN)
mkdirSync(out,{recursive:true})
const winter='#jos-winter',cellar='#open-cellar',table='#supper-table'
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
function ferry(name){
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
const suppers=json('scratch/v58/return/v57.json')
function prior(name){
  const {source,...delta}=suppers[name]
  const saved={...ferry(source),...delta}
  assert(readTable(saved[tableKey]))
  if(saved[toastKey])assert.equal(readToast(saved[toastKey]).due,dawn)
  return saved
}
const keys=async(page=p)=>readKeys((await live(page))[keyRing])
const weekend=async(page=p)=>readWeekend((await live(page))[weekendKey])
const cask=g=>['a','b'][request(g).target]
const exists=async(id,page=p)=>!!(await btn(id,page).count())
const noWrite=/unsaved|not saved|cannot save|could not save|couldn’t save|this tab|no space|failed|storage|couldn’t keep/i

async function record(){
  const deltas={}
  async function snap(name,source){
    const saved=await verify(),g=await weekend(),k=await keys()
    assert.ok(g)
    const r=request({...g,round:0})
    deltas[name]={source,[weekendKey]:saved[weekendKey]}
    if(k)deltas[name][keyRing]=saved[keyRing]
    await capture('v58-'+name)
    console.log('v58',name,r.who,r.order,r.home,r.nose,g.phase,k?.pending?'key pending':k?'learned':'no key')
  }
  async function draw(){
    const g=await weekend()
    await tap(cask(g)+' byHand measure')
    const s=await weekend()
    assert.deepEqual(s,stepWeekend(stepWeekend(g,cask(g)),'draw'+request(g).goal))
  }
  async function full(){
    await draw()
    await tap('goBar serve')
    const q=request(await weekend())
    await tap(q.need)
    await draw()
    await tap('goBar serve')
    for(let i=0;i<3;i++)await tap(i<q.recipe?'addGift':'addYoung')
    await tap('finish')
    assert(outcome(await weekend()).perfect)
  }
  // This regular was the second guest at a different family's table.
  // She picked the cherry beer. Her bottle points to №48, not №24.
  for(const source of ['visiting','jan','dry','returning','paused']){
    const time=source==='paused'?before:dawn+7200000
    await open(cellar,prior(source),true,time)
    const s=await readBottle(),t=await readDinner()
    const src=s?.choice!=null?{toast:s}:{table:t}
    await tap('seek')
    const g=await weekend()
    assert.deepEqual(g,stepWeekend(newWeekend(src),'seek'))
    if(source==='jan'){
      assert.equal(request(g).sold,0)
      await tap('a')
      assert.equal((await weekend()).miss,0)
      await snap('sold',source)
    }
    if(source==='dry')assert(request(g).dry)
    if(source==='visiting'){
      assert.equal(request(g).who,'Anouk')
      assert.equal(request(g).home,48)
    }
    await full()
    await snap(source,source)
    if(source==='dry'||source==='jan')continue
    await tap('giveKey')
    const k=await keys()
    assert(k.pending)
    if(source==='paused'){
      assert.equal(k.due,dawn)
      assert.equal(s.choice,null)
      await tap('again seek')
      await draw()
      await snap('overlap',source)
      continue
    }
    await tick(k.due)
    await wait('visitJo')
    await tap('visitJo note'+covered(k).target+' backToShift')
    assert(knows(await keys(),await weekend()))
    await snap(source==='visiting'?'keyed':'apricot',source)
    if(source==='visiting'){
      await tap('again seek')
      await draw()
      await tap('goBar serve share')
      await draw()
      await tap('goBar serve addYoung')
      assert.equal((await weekend()).phase,'blend')
      await snap('parked',source)
    }
  }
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
  const {joKey,inherit,brief,stepJo,trial,tally,readJo}=await import('./jo.js')
  const game=async(page=p)=>readJo((await live(page))[joKey])
  const expected=store=>{
    const toast=readToast(store[toastKey]),table=readTable(store[tableKey])
    const fallback=newWeekend(toast?.choice!=null?{toast}:{table})
    return inherit(readWeekend(store[weekendKey]),readKeys(store[keyRing]),fallback)
  }
  const wood=g=>brief(g).target?'b':'a'
  async function move(g,id,page=p){
    const h=stepJo(g,id)
    assert.notEqual(h,g,id+' must advance Jo')
    await tap(id,page)
    assert.deepEqual(await game(page),h)
    await verify(stored,page)
    return h
  }
  async function remix(g,n){
    for(let i=g.amount;i!==n;i+=Math.sign(n-i))await tap(i<n?'plus':'minus')
    const h=stepJo(g,'mix'+n)
    assert.deepEqual(await game(),h)
    return h
  }
  async function enter(save,time=late,throughService=false){
    await open(throughService?cellar:winter,save,false,time)
    if(throughService){
      await wait('takeShift')
      await tap('takeShift')
    }
    await wait('take')
    assert.equal(new URL(p.url()).hash,winter)
    assert.equal((await verify())[joKey],undefined,'The welcome screen wrote a handover')
    return expected(save)
  }
  async function resume(g){
    await reload(winter)
    assert.deepEqual(await game(),g)
    await verify()
  }
  async function leaveAndReturn(g,phase){
    await tap('backWeekend')
    await wait('takeShift')
    assert.equal(new URL(p.url()).hash,cellar)
    await verify()
    assert.equal((await weekend()).phase,phase)
    assert.deepEqual(await game(),g)
    await capture('restored-'+phase)
    await tap('takeShift')
    await wait('backWeekend')
    await resume(g)
  }
  async function regular(){
    let g=await enter(records.keyed,late,true)
    const r=brief(g)
    assert.equal(r.order,'Bottle №48 & “Lemon”')
    assert.equal(r.home,48)
    assert.equal(r.who,'Anouk')
    assert.equal(r.nose,'Green apple')
    assert(g.learned)
    assert((await text()).includes(r.order))
    assert.match(await text(),/three cases/i)
    assert(!(await text()).includes('“'+r.order+'”'))
    await capture('learnt')
    await tap('backWeekend takeShift')
    await wait('take')
    assert.equal((await verify())[joKey],undefined)
    g=await move(g,'take')
    await capture('find')
    g=await move(g,r.target?'a':'b')
    await resume(g)
    await capture('other-cask')
    for(let i=0;i<3;i++){
      const order=brief(g)
      assert.equal(order.home,r.home)
      assert.equal(order.order,r.order)
      g=await move(g,wood(g))
      await capture('sample-'+i)
      g=await move(g,'bench')
      if(i===0){
        g=await move(g,'swap')
        g=await remix(g,3)
        const prompt=await text()
        g=await move(g,'taste')
        assert(!trial(g).ok)
        const response=await text()
        assert.notEqual(response,prompt,'Jules gave no visible text feedback on a miss')
        assert.match(response,/more reserve/i)
        await capture('miss')
        await leaveAndReturn(g,'result')
        g=await move(g,'swap')
      }
      const side=order.lean
      if(side!==g.side)g=await move(g,side?'nell':'reserve')
      g=await remix(g,order.ideal[side])
      g=await move(g,'taste')
      assert(trial(g).canSend)
      await capture('exact-'+i)
      await resume(g)
      const commitment=g
      g=await move(g,'send')
      await capture('sent-'+i)
      if(i===2){
        assert.equal(g.phase,'end')
        assert(tally(g).perfect)
        await resume(g)
        const finished=g
        g=await move(g,'rewind')
        assert.deepEqual(g,commitment)
        await capture('reopen')
        g=await move(g,'send')
        assert.deepEqual(g,finished)
      }else{
        g=await move(g,i===0?'trade':'rack')
        await resume(g)
      }
    }
    await tap('backWeekend')
    await wait('takeShift')
    await verify()
    console.log('Anouk’s №48, learnt key, wrong turn, three winters, role switch, undo, all prior saves intact.',tally(g))
  }
  async function orders(){
    for(const name of ['parked','visiting','apricot','jan','sold','dry','noService','noKey','otherKey']){
      let store=records[name]
      if(name==='noService'){
        store={...records.keyed}
        delete store[weekendKey]
      }
      if(name==='noKey'){
        store={...records.visiting,[weekendKey]:'{',[keyRing]:'?'}
      }
      // Both Anouk and Jan ordered №48. The wood and its perfume differ.
      if(name==='otherKey')store={...records.jan,[keyRing]:records.keyed[keyRing]}
      let g=await enter(store,late,['apricot','visiting','parked'].includes(name))
      const r=brief(g)
      if(name==='noService')assert(g.learned)
      if(name==='noKey')assert(!g.learned)
      if(name==='otherKey')assert.equal(g.learned,false)
      if(name==='jan'||name==='sold'){
        assert.equal(r.sold,0)
        assert.equal(r.target,1)
        assert.equal(r.home,48)
      }
      if(name==='dry')assert(r.dry&&r.home===49&&r.oak==='Nell’s Dry')
      assert((await text()).includes(r.order))
      await capture(name+'-keys')
      g=await move(g,'take')
      await capture(name+'-find')
      if(name==='sold'){
        assert.match(await text(),/sold/i)
        g=await move(g,'a')
        assert(g.wrong)
        await capture('sold-try')
      }
      g=await move(g,wood(g))
      await capture(name+'-sample')
      if(name==='parked'){
        assert.equal((await weekend()).parts.length,1)
        await leaveAndReturn(g,'blend')
      }
      if(name==='sold')await leaveAndReturn(g,'find')
      await verify()
      console.log(name,r.order,r.nose,g.learned?'remembered':'unknown')
    }
  }
  async function stale(){
    let g=await enter(records.returning)
    g=await move(g,'take')
    g=await move(g,wood(g))
    g=await move(g,'bench')
    await otherTab(winter,async other=>{
      await wait('plus',other)
      g=await remix(g,2)
      const memo=await live()
      if(!await exists('catchUp',other))await tap('plus',other)
      await wait('catchUp',other)
      await capture('stale',other)
      await verify(memo,other)
      await tap('catchUp',other)
      assert.deepEqual(await game(other),g)
      await capture('caught-up',other)
      g=await move(g,'taste',other)
    })
    await resume(g)
    console.log('Another tab caught up with the partly blended case before tasting.')
  }
  async function denied(){
    let g=await enter(records.keyed)
    const memo=await live()
    await refuse(joKey)
    await tap('take')
    await capture('quota')
    assert.match(await text(),noWrite)
    assert.equal((await verify(memo))[joKey],undefined)
    await reload(winter)
    g=await move(g,'take')
    const saved=await live()
    await otherTab(winter,async other=>{
      await wait('take',other)
      await tap('take',other)
      await capture('disabled',other)
      assert.match(await text(other),noWrite)
    },true)
    await verify(saved)
    await resume(g)
    console.log('Quota rejection and disabled storage were visible. The saved case was protected.')
  }
  async function overlap(){
    let g=await enter(records.overlap,before)
    const k=await keys(),sealed=await readBottle(),parked=await weekend()
    assert(k.pending&&k.due===dawn)
    assert.equal(sealed.choice,null)
    assert.equal(sealed.due,dawn)
    assert.equal(parked.phase,'carry')
    assert(!(await text()).includes(sealed.name))
    g=await move(g,'take')
    g=await move(g,wood(g))
    g=await move(g,'bench')
    g=await remix(g,3)
    assert(!g.learned)
    await resume(g)
    await rehearsal(winter)
    assert.deepEqual(await game(),g)
    await tap('backWeekend')
    await wait('toTable')
    assert.deepEqual(await weekend(),parked)
    for(const when of ['2027-11-07T01:30:00-04:00','2027-11-07T01:30:00-05:00',dawn-1]){
      await tick(typeof when==='number'?when:Date.parse(when))
      assert.equal(await exists('visitJo'),false)
      assert.equal(await btn('toTable').textContent(),'Supper')
      await verify()
    }
    await tick(dawn)
    await wait('visitJo')
    assert.equal(await btn('toTable').textContent(),'Taste')
    await capture('two-at-dawn')
    await tick(late)
    await reload(cellar)
    await tap('visitJo note'+covered(k).target+' backToShift')
    const learned=await keys()
    assert(knows(learned,parked))
    stored[keyRing]=(await live())[keyRing]
    await verify()
    await tap('toTable')
    await wait('morning')
    await tap('morning vote'+original(sealed))
    assert.deepEqual(await readBottle(),{...sealed,choice:original(sealed)})
    stored[toastKey]=(await live())[toastKey]
    await tap('toWeekend')
    await wait('takeShift')
    await capture('held-glass')
    await verify()
    assert.deepEqual(await weekend(),parked)
    await tap('takeShift')
    await wait('plus')
    await capture('restored-trial')
    await resume(g)
    // Rehearsal never claimed the much older real night cask. Draw it
    // now, over eight months late, and keep Jo's trial parked across it.
    const watch='coolship-night-cellar-1',old=JSON.parse(stored[watch]).active
    assert.equal(old.waiting.due,Date.parse('2027-03-14T05:00:00-04:00'))
    await p.goto(base+'#night-cellar')
    await p.locator('#little-cellar[open][data-mode=ready] [data-little=draw]').tap()
    taps++
    await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
    const book=(await live())[watch],n=JSON.parse(book).active
    assert.equal(n.id,old.id)
    assert.equal(n.reveals.length,old.reveals.length+1)
    assert.equal(n.reveals.at(-1).due,old.waiting.due)
    assert.equal(n.reveals.at(-1).guess,old.waiting.guess)
    assert.equal(n.reveals.at(-1).opened,late)
    stored[watch]=book
    await p.goto(base+winter)
    await wait('plus')
    await resume(g)
    // The lesson arrived mid-batch. Preserve this allocation through the
    // third case, then let the next handover benefit from Jo's memory.
    assert.equal(g.learned,false)
    const beforeKey=g
    for(let i=0;i<3;i++){
      if(i){
        g=await move(g,wood(g))
        g=await move(g,'bench')
      }
      const r=brief(g)
      if(r.lean!==g.side)g=await move(g,r.lean?'nell':'reserve')
      g=await remix(g,r.ideal[r.lean])
      g=await move(g,'taste')
      g=await move(g,'send')
      if(i<2)g=await move(g,'trade')
    }
    assert.equal(g.learned,false)
    await tap('again')
    const next=await game()
    assert.equal(next.learned,true)
    assert.equal(next.stock[1],beforeKey.stock[1]+1)
    await capture('next-winter')
    await resume(next)
    console.log('Two 5 am returns waited 13 days across US fall-back. The older March cask still yielded one real sample.')
  }
  const cases={regular,orders,stale,denied,overlap}
  for(const name of process.env.CASE?.split(',')||Object.keys(cases)){
    console.log('Start',name)
    await cases[name]()
  }
}
