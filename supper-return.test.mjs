// Synthetic v56 → current. Ferry saves recorded via touch in Chrome.
// The orchard, case and old career are existing synthetic profiles.
// REUSE=1 replays the archived samples. BASELINE=1 needs LEGACY, the old build.
// Chromium reads local production files only. Optional WEBGL=1 uses SwiftShader.
// ZONES=1 checks saved dawns in six time zones without launching a browser.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {caseKey,trialKey,readCase,readTrial} from './winter-case.js'
import {cherryKey as key,pairKey as pair,readCherry,readPair} from './cherry-call.js'
import {runKey,letterKey,readRun,readLetter,load,summary} from './crossing.js'

const {BASELINE,REUSE,BUILD='dist',LEGACY='scratch/v57/return56',RUN='current',PORTABLE,TRACE,WEBGL,SIZE='390x844',WAIT=35000}=process.env
const prefix='scratch/v57/return',file=prefix+'/v56.json',out=prefix+'/'+(BASELINE?'baseline':RUN)
mkdirSync(out,{recursive:true})
const quay='#last-crossing',table='#supper-table'
const base='https://coolship.test/',zone='America/New_York'
process.env.TZ=zone
const dawn=Date.parse('2027-11-07T05:00:00-05:00'),before=Date.parse('2027-11-06T23:30:00-04:00')
const late=dawn+13*86400000
const errors=[],blocked=[],issues=[]
const [width,height]=SIZE.split('x').map(Number)
const args=WEBGL?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']
if(process.env.ZONES){
  await zoneReplay(JSON.parse(readFileSync(file,'utf8')))
  process.exit(0)
}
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
      else if(b.classList.contains('ch-hit')){
        // Number badges straddle the gold ring. Check the badge itself.
        const badge=b.querySelector('i')?.getBoundingClientRect()
        if(badge&&(badge.top<0||badge.left<0||badge.right>innerWidth||badge.bottom>innerHeight))bad.push(id+' badge clipped')
      }else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)bad.push(id+' clipped')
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
    if(PORTABLE&&!old&&r.request().resourceType()==='document')return r.fulfill({path:'Coolship.html',contentType:'text/html'})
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
function prior(name){
  const {source,...delta}=orchards[name]
  const {source:first,...order}=reunions[source]
  const saved={...old[first],...order,...delta}
  assert.ok(readCase(saved[caseKey]))
  assert.equal(readTrial(saved[trialKey]).due,dawn)
  assert.ok(readCherry(saved[key]))
  if(saved[pair])assert.equal(readPair(saved[pair]).due,dawn)
  return saved
}
async function record(){
  const deltas={}
  async function snap(name,source,phase,gift,visit){
    const saved=await verify()
    const g=readRun(saved[runKey]),s=readLetter(saved[letterKey])
    assert.equal(g.phase,phase)
    assert.equal(s?.gift,gift)
    assert.equal(s?.trip?.phase,visit)
    if(s)assert.equal(s.due,dawn)
    if(visit==='arrive')assert.equal(summary(s.trip).full,true)
    deltas[name]={source,[runKey]:saved[runKey]}
    if(s)deltas[name][letterKey]=saved[letterKey]
    console.log('v56',name,load(g).who,load(g).number,load(g).second,phase,gift,visit)
    await capture('v56-'+name)
  }
  async function sail(){
    await tap('sail')
    for(let i=0;i<3;i++){
      const gold=await room().locator('.q-track.steering i').boundingBox()
      await p.touchscreen.tap(gold.x+gold.width/2,gold.y+gold.height/2)
      ++taps
      await tap('brake')
    }
  }
  for(const source of ['standing','lost','split','spare','poor','pending']){
    await open(quay,prior(source),true)
    await wait('slot0')
    await tap('slot0')
    if(source==='pending'){
      await snap('cart',source,'pack')
      continue
    }
    await tap('jo piece-ale slot6 piece-basket slot4')
    if(source==='poor'){
      await tap('sail brake')
      await snap('sailing',source,'roll')
      continue
    }
    await sail()
    assert.ok(summary(readRun((await verify())[runKey])).clean)
    if(source==='lost'){
      await snap('jan',source,'arrive')
      continue
    }
    if(source==='split'){
      await tap('giftCherry next slot4')
      await snap('mailed',source,'pack','ale')
      continue
    }
    await tap('giftHouse next slot4')
    await tick(dawn+1)
    await wait('letter')
    await tap('letter takeTrip slot0')
    if(source==='spare'){
      await snap('visiting',source,'pack','case','pack')
      continue
    }
    await tap('piece-ale slot5 piece-fruit jo piece-basket slot3')
    await sail()
    await tap('letterBack')
    await snap('served',source,'pack','case','arrive')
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
  const {tableKey,toastKey,readTable,readToast,stepTable,newTable,wish,lesson,stock}=await import('./supper.js')
  const openTable=(name,when=before)=>open(table,records[name],false,when)
  const game=async(page=p)=>readTable((await live(page))[tableKey])
  const toast=async(page=p)=>readToast((await live(page))[toastKey])
  const exists=async(id,page=p)=>!!(await btn(id,page).count())
  const due=async()=>readLetter((await live())[letterKey])?.due
  const fresh=()=>{
    const s=readLetter(stored[letterKey]),g=readRun(stored[runKey])
    return newTable(s?.trip?.phase==='arrive'&&summary(s.trip).full?s.game:g)
  }
  async function step(g,id){
    const h=stepTable(g,id)
    assert.notEqual(h,g,'Expected a move for '+id+' in '+g.phase)
    await tap(id)
    assert.deepEqual(await game(),h)
    await verify()
    return h
  }
  async function opening(g=fresh()){
    await wait('pour1')
    g=await step(g,'pour1')
    g=await step(g,'swap')
    g=await step(g,'serve')
    assert.deepEqual(g.results.at(-1).scores,[2,2])
    return g
  }
  async function pour(g){
    const demands=wish(g)
    for(const a of [demands[0].ideal,demands[0].alt]){
      if(!a)continue
      for(const b of [demands[1].ideal,demands[1].alt]){
        if(!b)continue
        let h=g,moves=[]
        for(const [side,target] of [a,b].entries()){
          if(h.active!==side){h=stepTable(h,'cup'+side);moves.push('cup'+side)}
          for(let k=0;k<3;k++)for(let j=h.cups[side][k];j<target[k];j++){
            h=stepTable(h,'pour'+k)
            moves.push('pour'+k)
          }
        }
        if(h.cups.some((cup,i)=>cup.some((n,j)=>n!==[a,b][i][j])))continue
        for(const id of moves)g=await step(g,id)
        g=await step(g,'serve')
        assert.ok(g.results.at(-1).scores.every(x=>x>=1))
        return g
      }
    }
    assert.fail('Could not satisfy both households in course '+g.round)
  }
  const noWrite=/unsaved|not saved|cannot save|could not save|couldn’t save|this tab|no space|failed|storage|couldn’t keep/i
  async function oldOrders(){
    for(const [name,number] of [['jan',48],['visiting',24],['sailing',17],['served',17],['cart',31]]){
      const route=name==='jan'||name==='served'
      await open(route?quay:table,records[name],false,late)
      if(route){
        if(name==='served')await tap('letter takeTrip')
        await wait('toSupper')
        await capture('v57-pier-'+name)
        await tap('toSupper')
      }
      await wait('pour1')
      assert.equal(new URL(p.url()).hash,table)
      const g=fresh()
      await capture('v57-'+name)
      const h=await step(g,'pour1')
      assert.equal(load(h.source).number,number)
      if(name==='jan')assert.doesNotMatch(await text(),/The Bridge|Old Chapel/)
      if(name==='visiting')assert.equal(load(h.source).second,48)
      await reload(table)
      assert.deepEqual(await game(),h)
      await tap('pier')
      assert.equal(new URL(p.url()).hash,quay)
      await capture('v57-return-'+name)
      await tap('toSupper')
      await wait('swap')
      assert.deepEqual(await game(),h)
      await verify()
      console.log(name,load(h.source).who,number,'from',h.source.phase)
    }
  }
  async function stale(){
    await openTable('mailed')
    await otherTab(table,async other=>{
      const h=await step(fresh(),'pour1')
      const memo=await live()
      if(!await exists('catchUp',other))await tap('pour1',other)
      await wait('catchUp',other)
      await capture('stale',other)
      await verify(memo,other)
      await tap('catchUp',other)
      assert.deepEqual(await game(other),h)
      await tap('swap',other)
      const j=stepTable(h,'swap')
      assert.deepEqual(await game(other),j)
      await verify(stored,other)
    })
  }
  async function denied(){
    await openTable('cart')
    const memo=await live()
    await refuse(tableKey)
    await tap('pour1')
    await capture('quota')
    await verify(memo)
    assert.match(await text(),noWrite)
    await reload(table)
    await step(fresh(),'pour1')
    const saved=await live()
    await otherTab(table,async other=>{
      await tap('pour1',other)
      await capture('disabled',other)
      assert.match(await text(other),noWrite)
    },true)
    await verify(saved)
  }
  // The same old orchard and ferry saves. On the first pass the first
  // guest gets the scarce pour. Rewind and favour the neighbour instead.
  async function finish(){
    const roundTwo=await step(await opening(),'next')
    const first=await pour(roundTwo)
    await capture('first-decision')
    await reload(table)
    assert.deepEqual(await game(),first)
    const firstEnd=await pour(await step(first,'next'))
    await capture('first-result')
    const rewind=await step(firstEnd,'rewind')
    assert.deepEqual(rewind,roundTwo)
    const [l,r]=wish(rewind)
    let g=rewind
    for(const recipe of [l.alt,r.ideal]){
      for(const [i,n] of recipe.entries())for(let j=0;j<n;j++)g=await step(g,'pour'+i)
    }
    g=await step(g,'serve')
    assert.notEqual(g.results[1].gift,first.results[1].gift)
    await capture('other-decision')
    g=await pour(await step(g,'next'))
    await capture('other-result')
    const loves=h=>h.results.flatMap(({scores})=>scores).filter(s=>s===2).length
    console.log('Same casks, first guest gets the last pour',loves(firstEnd),'versus neighbour',loves(g))
    assert.equal(loves(g),5)
    assert.equal(loves(firstEnd),4)
    return g
  }
  async function morning(){
    await openTable('mailed')
    assert.equal(await due(),dawn)
    const g=await finish()
    const name=process.env.NAME||'Lantern Rain'
    await tap('keep0')
    await capture('keep')
    await tap('change1')
    const input=p.locator('#supper-name')
    await input.fill(name)
    await input.blur()
    await capture('write')
    await refuse(toastKey)
    await tap('seal')
    assert.equal(await toast(),null)
    assert.match(await text(),noWrite)
    await reload(table)
    assert.deepEqual(await game(),g)
    await tap('keep0 change1')
    await input.fill(name)
    await input.blur()
    await tap('seal')
    await capture('sealed')
    const s=await toast()
    assert.equal(s.due,dawn)
    assert.equal(s.name,name)
    await verify()
    await rehearsal(table)
    assert.deepEqual(await toast(),s)
    for(const when of ['2027-11-07T01:30:00-04:00','2027-11-07T01:30:00-05:00',dawn-1]){
      await tick(typeof when==='number'?when:Date.parse(when))
      assert.equal(await exists('morning'),false)
      assert.deepEqual(await toast(),s)
      await verify()
    }
    await tick(dawn)
    await wait('morning')
    await capture('dawn')
    await tick(late)
    await reload(table)
    await tap('morning')
    await capture('taste')
    assert.deepEqual(await toast(),s)
    await otherTab(table,async other=>{
      await tap('morning',other)
      await tap('vote1')
      const kept=await toast()
      assert.notDeepEqual(kept,s)
      const memo=await verify()
      if(!await exists('catchUp',other))await tap('vote0',other)
      await wait('catchUp',other)
      await capture('stale-vote',other)
      await verify(memo,other)
      await tap('catchUp',other)
      assert.deepEqual(await toast(other),kept)
    })
    await capture('voted')
    const memo=await verify()
    await reload(table)
    await verify(memo)
    await tap('pier')
    await wait('letter')
    await tap('letter')
    await wait('takeTrip')
    await capture('same-letter')
    await verify(memo)
    await tap('letterBack')
    await tap('toSupper')
    await wait('morning')
    await tap('morning again')
    const voted=await toast()
    const remembered=lesson(voted)
    assert.ok(remembered>=0)
    assert.equal((await game()).lesson,remembered)
    const first=await opening(await game())
    const second=await pour(await step(first,'next'))
    const dessert=await step(second,'next')
    const beforeLesson=stock({...dessert,lesson:-1})
    assert.deepEqual(stock(dessert),beforeLesson.map((q,i)=>q+Number(i===remembered)))
    await capture('return-lesson')
    await reload(table)
    assert.deepEqual(await game(),dessert)
    assert.deepEqual(await toast(),voted)
    await verify()
    console.log('Jo brought an extra', ['house','cherry','dry'][remembered], 'at dessert from',name)
    console.log('Real watch, prior reunion, orchard, crossing and table survived fall DST, 13 missed days, rehearsal and contested votes.')
  }
  async function interrupted(){
    await openTable('mailed')
    let g=await opening()
    for(let i=0;i<2;i++)g=await pour(await step(g,'next'))
    await tap('keep1 change0')
    const input=p.locator('#supper-name')
    const title='47 & “The Last Glass”'
    await input.fill(title)
    // A tab returning to the foreground must not wipe a half-edited label.
    await tick(before+1)
    assert.equal(await input.inputValue(),title)
    await tap('seal again pour1')
    const parked=await game(),s=await toast()
    assert.ok(parked.phase==='pour'&&parked.seed===1)
    assert.equal(s.name,title)
    assert.equal(s.choice,null)
    assert.equal(s.due,dawn)
    await tap('pier')
    await tick(dawn)
    await capture('two-appointments')
    assert.equal(await exists('letter'),true)
    await tap('toSupper')
    await wait('morning')
    await tap('morning')
    await capture('interrupted')
    await tap('later')
    assert.deepEqual(await game(),parked)
    assert.deepEqual(await toast(),s)
    await reload(table)
    await tap('morning vote0')
    assert.equal((await toast()).choice,0)
    await tap('later')
    await capture('back-to-glasses')
    assert.deepEqual(await game(),parked)
    await tap('swap serve')
    assert.deepEqual((await game()).results[0].scores,[2,2])
    await verify()
    console.log('Picked the other blind glass in the middle of a new supper. Returned to two glasses in their exact places.')
  }
  const cases={oldOrders,stale,denied,morning,interrupted}
  for(const name of process.env.CASE?.split(',')||Object.keys(cases))await cases[name]()
}

// Check the actual instant, including time changes and a later visit from
// another region. The appointment belongs to the place it was sealed.
async function zoneReplay(records){
  const {newTable,stepTable,stock,sealToast,readTable,readToast,lesson,original,vote,dominant,samples}=await import('./supper.js')
  const zones=['America/New_York','America/Los_Angeles','Europe/Brussels','Asia/Singapore','Australia/Lord_Howe','Pacific/Auckland']
  const days=['2027-03-13','2027-03-27','2027-04-03','2027-10-02','2027-10-30','2027-11-06']
  let restored=0,appointments=0
  for(const raw of Object.values(records)){
    const s=readLetter(raw[letterKey]),src=s?.trip?.phase==='arrive'?s.game:readRun(raw[runKey])
    let g=newTable(src)
    const move=id=>{
      const h=stepTable(g,id)
      assert.notEqual(g,h)
      assert.deepEqual(readTable(JSON.stringify(h)),h)
      g=h
    }
    for(const id of ['swap','pour1','serve'])move(id)
    for(let course=1;course<=2;course++){
      move('next')
      for(let i=0;i<6;i++)move('pour'+stock(g).findIndex(n=>n>0))
      move('serve')
    }
    assert.equal(g.phase,'finish')
    for(const home of zones)for(const day of days)for(const seat of [0,1]){
      process.env.TZ=home
      const now=Date.parse(day+'T05:00:00'),next=new Date(now)
      next.setDate(next.getDate()+1)
      const from=dominant(g.cups[seat])
      for(const change of [(from+1)%3,(from+2)%3]){
        const t=sealToast(g,seat,change,'Lanterne',now)
        assert.equal(t.due,+next)
        assert.equal(vote(t,0,t.due-1),t)
        assert.equal(lesson(t),-1)
        const pair=samples(t)
        assert.deepEqual(pair[original(t)],g.cups[seat])
        ++appointments
        for(const region of zones){
          process.env.TZ=region
          const local=readToast(JSON.stringify(t))
          assert.deepEqual(local,t)
          for(const [i,v] of [[0,t.due],[1,t.due+15*86400000]]){
            const voted=vote(local,i,v)
            assert.equal(voted.choice,i)
            assert.equal(lesson(voted),i===original(t)?from:change)
            assert.equal(vote(voted,1-i,v+1000),voted)
            assert.deepEqual(readToast(JSON.stringify(voted)),voted)
          }
          restored+=3
        }
        process.env.TZ=home
      }
    }
  }
  console.log(appointments,'supper appointments and',restored,'profile restores in six zones including DST.')
}
