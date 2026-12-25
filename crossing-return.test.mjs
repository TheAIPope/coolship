// Synthetic v55 → current. Every orchard decision was recorded from a
// real v55 touch path on top of the v54 and v53 synthetic fixture chain.
// REUSE=1 replays the archived samples. BASELINE=1 needs LEGACY, the old build.
// Chromium reads local production files only. Optional WEBGL=1 uses SwiftShader.
// ZONES=1 checks saved dawns in six time zones without launching a browser.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {caseKey,trialKey,readCase,readTrial} from './winter-case.js'
import {cherryKey as key,pairKey as pair,newCall,readCherry,readPair,stepCherry,brief,judge,sealCherry,trialChange} from './cherry-call.js'

const {BASELINE,REUSE,BUILD='dist',LEGACY='scratch/v56/return55',RUN='current',PORTABLE,TRACE,WEBGL,SIZE='390x844',WAIT=35000}=process.env
const prefix='scratch/v56/return',file=prefix+'/v55.json',out=prefix+'/'+(BASELINE?'baseline':RUN)
mkdirSync(out,{recursive:true})
const orchard='#orchard-call',reunion='#next-winter'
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
const reunionSlots=json('scratch/v55/return/v54.json')
function prior(name){
  const {source,...delta}=reunionSlots[name]
  const saved={...old[source],...delta}
  assert.ok(readCase(saved[caseKey]))
  assert.equal(readTrial(saved[trialKey]).due,dawn)
  return saved
}
async function record(){
  const deltas={}
  async function captureOld(name,source,expected,s=null){
    const current=await verify()
    assert.deepEqual(readCherry(current[key]),expected)
    assert.deepEqual(readPair(current[pair]),s)
    deltas[name]={source,[key]:current[key]}
    if(s)deltas[name][pair]=current[pair]
    const g=expected,r=judge(g),c=brief(g)
    console.log(name,c.who,g.phase,c.numbers,c.reserved,g.draw,g.cover,r.market,r.protected,r.cash)
    await capture('old-'+name)
  }
  async function act(g,id){
    const h=stepCherry(g,id)
    assert.notEqual(h,g,'No rule for '+JSON.stringify(id)+' in '+g.phase)
    const names=Array.isArray(id)?id.map(i=>'fruit'+i).join(' ')+' pickFruit':id
    await tap(names)
    assert.deepEqual(readCherry((await verify())[key]),h)
    return h
  }
  const paths={
    hold:['joHold',[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0],[0,4,9,10],[1,5,6,3],[11]],
    pick:['joPick',[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0,4,9,10],[3,6,5]],
    quick:['joPick',[4],[0],[3],[0],[1]]
  }
  for(const [name,source,style,draw,deal,cash,stall,protect,alternate] of [
    ['split','growers','hold','b b','splitNell',30,true,true,true],
    ['trade','growers','hold','b b','tradeNell',40,false,true,false],
    ['poor','trade','quick','a a','payNell',4,false,true,false],
    ['lost','lost','pick','b b','useCase',48,true,false,true],
    ['standing','standing','pick','a a','payNell',20,true,true,false],
    ['spare','debt','pick','b b','',26,true,true,true],
    ['interrupted','split']
  ]){
    const old=prior(source)
    await open(orchard,old,true)
    let g=newCall(readCase(old[caseKey]))
    for(const cmd of [[0,1,2],...(style?paths[style]:['joHold',[4]])])g=await act(g,cmd)
    if(!style){
      await captureOld(name,source,g)
      continue
    }
    for(const cmd of ['goCellar',...draw.split(' '),...(deal?[deal]:[])])g=await act(g,cmd)
    const d=name==='poor'?2:judge(g).target
    for(const cmd of [...Array(6-d).fill('ruby'),...Array(d).fill('black'),'restFruit','tastePlain','tasteCherry','serveFruit'])g=await act(g,cmd)
    const r=judge(g)
    assert.deepEqual([r.cash,r.market,r.protected,r.fruitWin],[cash,stall,protect,name!=='poor'])
    const s=sealCherry(g,before,trialChange(g)*(alternate?-1:1))
    assert.equal(s.due,dawn)
    await tap(alternate?'saveAlt':'saveCherry')
    await captureOld(name,source,g,s)
    if(name==='standing'){
      await tap('sameTree')
      g=newCall(g.order)
      for(const cmd of [[0,1,2],'joHold',[4]])g=await act(g,cmd)
      await captureOld('pending',source,g,s)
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
  console.log('Rehearsal did not move any real cellar or ferry slot.')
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
  const {readRun,runKey,readLetter,letterKey,load,target,step,summary,patron,band,newRun,suggest,seal}=await import('./crossing.js')
  const quay='#last-crossing'
  const run=async(page=p)=>readRun((await live(page))[runKey])
  const letter=async(page=p)=>readLetter((await live(page))[letterKey])
  const mode=async(page=p)=>room(page).getAttribute('data-mode')
  const current=async(visit,page=p)=>visit?(await letter(page))?.trip:run(page)
  const exists=async(id,page=p)=>(await btn(id,page).count())>0
  const healthy=async(phase,visit=false,page=p)=>{
    const g=await current(visit,page)
    if(g?.phase!==phase)assert.fail('Expected '+phase+' in '+await text(page))
    await verify(stored,page)
    return g
  }
  async function start(id,via=true){
    await open(via?orchard:quay,records[id])
    if(via){
      await wait('toQuay')
      await capture('old-result-'+id)
      await tap('toQuay')
    }
    await wait('slot0')
    assert.equal(new URL(p.url()).hash,quay)
    assert.equal(await mode(),'pack')
    await capture('pack-'+id)
    await tap('slot0')
    const g=await healthy('pack')
    const old=readCherry(stored[key]),complete=old.phase==='result'
    assert.deepEqual(g.orchard,complete?old:null)
    if(complete){
      const cargo=load(g),c=brief(old),r=judge(old)
      assert.equal(cargo.who,c.who)
      assert.equal(cargo.market,r.market)
      assert.equal(cargo.cash,r.cash)
      assert.equal(cargo.protected,r.protected)
      assert.equal(cargo.fruitWin,r.fruitWin)
      console.log(id,cargo.who,cargo.number,'cash',cargo.cash,'stall',cargo.market,'case',cargo.protected)
    }
    return g
  }
  async function board(visit=false,memo=false){
    await tap('jo piece-ale slot6 piece-basket slot4')
    const g=await healthy('pack',visit)
    await tap('sail')
    assert.equal(await exists('sendShort'),false,'Unexpected missing cargo')
    const next=await healthy('roll',visit)
    assert.equal(next.hit.length,0)
    if(memo){
      await capture('roll')
      await reload(quay)
      assert.deepEqual(await healthy('roll',visit),next)
    }
    return g
  }
  async function shipOne(visit=false){
    await tap('sail')
    await wait('sendShort')
    await tap('sendShort')
    await healthy('roll',visit)
  }
  async function steady(visit=false){
    if(!await exists('left'))await tap('steady')
    let level=50
    for(let i=0;i<3;i++){
      const g=await healthy('roll',visit)
      assert.equal(g.hit.length,i)
      const aim=target(g)
      const n=Math.round((aim-level)/5)
      if(TRACE)console.log('Target',aim,'at',level,'move',n)
      assert.ok(Number.isFinite(n)&&Math.abs(n)<=20)
      if(visit||g.strap||g.laps){
        const gold=await room().locator('.q-track.steering i').boundingBox()
        await p.touchscreen.tap(gold.x+gold.width/2,gold.y+gold.height/2)
        ++taps
      }else{
        for(let j=0;j<Math.abs(n);j++)await tap(n>0?'right':'left')
      }
      level+=5*n
      await tap('brake')
    }
    const g=await healthy('arrive',visit)
    assert.deepEqual(g.hit,[true,true,true])
    if(TRACE)console.log('Landed',g.hit)
    return g
  }
  // Same 26-bunch orchard offer, same cherry recipe, same loading
  // plan and steering. Only Anouk's earlier arrangement with Nell changes.
  async function coast(id){
    await board(false,id==='split')
    if(!await exists('left'))await tap('steady')
    await tap('brake brake brake')
    const g=await healthy('arrive')
    await capture(id+'-arrive')
    assert.deepEqual(g.brakes,[50,50,50])
    assert.deepEqual(g.hit,[true,false,false])
    return g
  }
  async function compare(){
    const split=await start('split')
    await reload(quay)
    assert.deepEqual(await healthy('pack'),split)
    const helped=await coast('split')
    assert.equal(summary(helped).saved,true)
    assert.equal(summary(helped).first,true)
    await tap('retry')
    await wait('slot0')
    await tap('slot0')
    assert.deepEqual(await healthy('pack'),step(step(helped,'retry'),'put:case:0:0'))
    await tap('toOrchard')
    await wait('sameTree')
    await reload(orchard)
    assert.deepEqual(readCherry((await verify())[key]),split.orchard)
    const trade=await start('trade')
    assert.deepEqual(trade.orchard.mix,split.orchard.mix)
    assert.deepEqual(trade.orchard.draw,split.orchard.draw)
    assert.equal(load(split).number,load(trade).number)
    assert.equal(load(split).market,true)
    assert.equal(load(trade).market,false)
    await tap('hint')
    await capture('hint-jo')
    assert.deepEqual(await healthy('pack'),trade)
    const short=await coast('trade')
    assert.equal(summary(short).lost,'case')
    assert.deepEqual(summary(short).missing,['case'])
    await tap('again')
    await wait('slot0')
    const extra=await healthy('pack')
    assert.deepEqual(extra,step(short,'again'))
    await capture('trade-rescue')
    await reload(quay)
    await tap('slot0 sail')
    await healthy('roll')
    const delivered=await steady()
    assert.equal(summary(delivered).full,true)
    assert.equal(summary(delivered).first,false)
    await capture('trade-saved')
    await verify()
    console.log('Two misses. Split received help from Nell. Trade saved $10 but needed a second trip.')
  }
  async function changedOrchard(){
    const held=await start('split',false)
    const wanted=readCherry(records.trade[key])
    await tap('toOrchard')
    await wait('sameTree')
    await tap('sameTree')
    delete stored[key]
    for(const id of wanted.history){
      if(Array.isArray(id))await tap(id.map(i=>'fruit'+i).join(' ')+' pickFruit')
      else await tap(id)
    }
    stored[key]=(await live())[key]
    assert.deepEqual(readCherry(stored[key]),wanted)
    assert.deepEqual(await run(),held)
    await verify()
    await capture('replacement')
    await tap('toQuay')
    await wait('slot0')
    assert.deepEqual(await healthy('pack'),held)
    await reload(quay)
    assert.deepEqual(await healthy('pack'),held)
    const finished=await coast('parked')
    assert.equal(load(finished).cash,30)
    assert.equal(summary(finished).saved,true)
    await tap('giftCherry')
    const note=await letter()
    assert.equal(note.gift,'ale')
    assert.deepEqual(note.game.orchard,held.orchard)
    await tap('next')
    await wait('slot4')
    await tap('slot4')
    const second=await healthy('pack')
    assert.deepEqual(second.orchard,wanted)
    assert.equal(load(second).cash,40)
    assert.equal(load(second).market,false)
    assert.equal(load(second).nell,false)
    assert.deepEqual(await letter(),note)
    await capture('next-order')
    await tick(late)
    await reload(quay)
    await tap('letter takeTrip')
    await wait('slot4')
    await tap('slot4')
    const visit=await healthy('pack',true)
    assert.deepEqual(visit.orchard,held.orchard)
    assert.equal(visit.invite,'ale')
    assert.deepEqual(await run(),second)
    await capture('invited-from-original')
    console.log('Changing the orchard only affected the next crossing. The parked cart and mailed cherry bottle retained the original harvest.')
  }
  async function oldOrders(){
    for(const id of ['poor','lost','spare']){
      const g=await start(id,false)
      await reload(quay)
      assert.deepEqual(await healthy('pack'),g)
      if(id==='poor'){
        await shipOne()
        assert.ok(!await exists('strap')||!await btn('strap').isEnabled())
        await capture('low-funds')
        await tap('repack')
      }
      if(id==='lost'){
        const cargo=load(g)
        assert.equal(cargo.number,48,'Jan sold the Bridge and poured from Lantern.')
        await capture('lost-packed')
      }
      await tap('toOrchard')
      await wait('sameTree')
      await verify()
    }
  }
  async function interrupted(){
    for(const id of ['pending','interrupted']){
      const g=await start(id,false)
      await tap('toOrchard')
      await wait('fruit0')
      await verify()
      await capture('in-progress-'+id)
      const h=readCherry(stored[key])
      assert.equal(h.phase,'pick')
      await tap('fruit0 pickFruit')
      stored[key]=(await live())[key]
      assert.deepEqual(readCherry(stored[key]),stepCherry(h,[0]))
      await verify()
      await p.goto(base+quay)
      await wait('slot0')
      assert.deepEqual(await healthy('pack'),g)
      assert.equal(g.orchard,null)
    }
  }
  async function stale(){
    await start('spare',false)
    await otherTab(quay,async other=>{
      await wait('slot0',other)
      await p.bringToFront()
      await tap('jo')
      const expected=await healthy('pack')
      await other.bringToFront()
      await wait('catchUp',other)
      await capture('stale',other)
      assert.deepEqual(await run(other),expected)
      await tap('catchUp',other)
      await wait('slot0',other)
      await tap('piece-ale slot6',other)
      assert.notDeepEqual(await healthy('pack',false,other),expected)
      await verify(stored,other)
    })
    await reload(quay)
    await healthy('pack')
  }
  async function staleLetter(){
    // Two readers race to accept the same supper. The second must resume
    // the first one's placement without replacing the regular cart.
    const profile=records.lost
    let g=newRun(readCherry(profile[key]))
    for(const item of ['case','fruit','ale','basket'])g=step(g,suggest(g,item))
    g=step(g,'sail')
    for(let i=0;i<3;i++)g=step(g,'brake:'+target(g))
    assert.equal(summary(g).full,true)
    const sealed=seal(g,'case',before)
    const parked=step(g,'next')
    await open(quay,{...profile,[runKey]:JSON.stringify(parked),[letterKey]:JSON.stringify(sealed)},false,late)
    await wait('letter')
    await tap('letter')
    delete stored[letterKey]
    await otherTab(quay,async other=>{
      await wait('letter',other)
      await tap('letter',other)
      await wait('takeTrip',other)
      await p.bringToFront()
      await tap('takeTrip slot0')
      const current=await healthy('pack',true)
      assert.equal(load(current).number,48)
      await other.bringToFront()
      await wait('catchUp',other)
      await capture('stale-supper',other)
      await tap('catchUp letter takeTrip',other)
      assert.deepEqual(await healthy('pack',true,other),current)
      await tap('jo',other)
      const changed=await healthy('pack',true,other)
      assert.equal(changed.jo,'fruit')
    })
    await wait('catchUp')
    await tap('catchUp')
    assert.deepEqual(await healthy('pack'),parked)
    assert.equal((await letter()).trip.jo,'fruit')
    await verify()
  }
  async function denied(){
    await open(quay,records.standing)
    await wait('slot0')
    await refuse(runKey)
    await tap('slot0')
    assert.equal((await verify())[runKey],undefined)
    await capture('quota-run')
    assert.match(await text(),/unsaved|not saved|cannot save|could not save|couldn’t save|this tab|no space|failed/i)
    await reload(quay)
    await tap('slot0')
    await healthy('pack')
    const memo=await live()
    await otherTab(quay,async other=>{
      await wait('slot0',other)
      await tap('slot0',other)
      await capture('no-storage',other)
      assert.match(await text(other),/unsaved|not saved|cannot save|could not save|couldn’t save|this tab|no space|failed/i)
    },true)
    await verify(memo)
  }
  async function morning(){
    const pack=await start('standing')
    const oldCase=readTrial(stored[trialKey]),oldFruit=readPair(stored[pair])
    assert.equal(oldCase.due,dawn)
    assert.equal(oldFruit.due,dawn)
    assert.equal(oldCase.choice,null)
    assert.equal(oldFruit.choice,null)
    await board()
    const landed=await steady()
    await capture('landed')
    assert.equal(load(landed).number,17)
    await refuse(letterKey)
    await tap('giftHouse')
    assert.equal((await verify())[letterKey],undefined)
    await capture('quota-letter')
    assert.match(await text(),/unsaved|not saved|cannot save|could not save|couldn’t save|this tab|no space|failed/i)
    await reload(quay)
    assert.deepEqual(await healthy('arrive'),landed)
    await tap('giftHouse')
    const parcel=await letter()
    assert.equal(parcel.gift,'case')
    assert.equal(parcel.due,dawn)
    assert.deepEqual(parcel.game,landed)
    assert.deepEqual(parcel.game.orchard,pack.orchard)
    await capture('sent')
    await tap('next')
    await wait('slot4')
    await tap('slot4')
    const second=await healthy('pack')
    assert.deepEqual(second.orchard,landed.orchard)
    assert.deepEqual(await letter(),parcel)
    await reload(quay)
    await rehearsal(quay)
    for(const when of ['2027-11-07T01:30:00-04:00','2027-11-07T01:30:00-05:00',dawn-1]){
      await tick(typeof when==='number'?when:Date.parse(when))
      assert.equal(await exists('letter'),false)
      assert.deepEqual(await letter(),parcel)
      await verify()
    }
    await tick(dawn)
    await wait('letter')
    await capture('letter-ready')
    await tick(late)
    await reload(quay)
    await tap('letter')
    await wait('takeTrip')
    await capture('letter-open')
    await tap('takeTrip')
    await wait('slot0')
    await tap('slot0')
    const special=await healthy('pack',true)
    assert.deepEqual(await run(),second)
    assert.deepEqual(special.orchard,landed.orchard)
    await capture('letter-pack')
    await tap('letterBack')
    await wait('slot4')
    assert.deepEqual(await healthy('pack'),second)
    await tap('toOrchard')
    if(!await exists('cherryL'))await tap('openCherry')
    await wait('cherryL')
    await tap('cherryL')
    stored[pair]=(await live())[pair]
    assert.deepEqual(readPair(stored[pair]),{...oldFruit,choice:0})
    await tap('fruitBack leaveFruit')
    await wait('openTrial')
    await tap('openTrial glassR caseBack')
    stored[trialKey]=(await live())[trialKey]
    assert.deepEqual(readTrial(stored[trialKey]),{...oldCase,choice:1})
    await verify()
    await p.goto(base+quay)
    await wait('letter')
    await tap('letter')
    if(await exists('takeTrip'))await tap('takeTrip')
    await wait('slot0')
    assert.deepEqual(await healthy('pack',true),special)
    assert.deepEqual(await run(),second)
    await tap('piece-ale slot5 piece-fruit jo piece-basket hint')
    await capture('letter-hint')
    await tap('slot3 sail')
    await healthy('roll',true)
    const finish=await steady(true)
    assert.equal(summary(finish).full,true)
    assert.equal(await exists('retry'),false,'The supper reward must survive a replay.')
    await capture('letter-arrive')
    await tap('letterBack')
    await reload(quay)
    assert.deepEqual(await healthy('pack'),second)
    assert.equal((await letter()).trip.phase,'arrive')
    assert.deepEqual((await letter()).game,landed)
    console.log('Three separate mornings survived the autumn transition, 13 missed days and two interleaved crossings.')
    // Accept the supper family's help. Finish the regular order we
    // interrupted before supper, pay for straps, post the other bottle,
    // then verify the gift and bill carry over together on the next island.
    assert.equal(patron(await letter()),17)
    assert.equal(second.backer,null)
    await tap('reset slot8 jo piece-ale slot2 piece-basket slot4 sail')
    const plain=await healthy('roll')
    assert.equal(load(plain).cash,20)
    await tap('strap')
    const bought=await healthy('roll')
    assert.equal(bought.strap,true)
    assert.equal(band(bought),band(plain)+6)
    await capture('paid-straps')
    await reload(quay)
    assert.deepEqual(await healthy('roll'),bought)
    assert.equal(summary(await steady()).cash,12)
    await tap('giftCherry')
    const nextLetter=await letter()
    assert.equal(nextLetter.gift,'ale')
    assert.equal(nextLetter.memory,17)
    assert.equal(nextLetter.trip,null)
    assert.equal(nextLetter.due,late+86400000)
    await tap('next')
    await wait('slot0')
    const third=await healthy('pack')
    assert.equal(third.spent,8)
    assert.equal(load(third).cash,12)
    assert.equal(third.backer,17)
    assert.equal(band(third),band({...third,backer:null})+4)
    await capture('backer')
    await reload(quay)
    assert.deepEqual(await healthy('pack'),third)
    assert.deepEqual(await letter(),nextLetter)
    console.log('Serving №17 helped the next regular cart, even after a new invitation. Straps cost $8 once.')
  }
  const cases={compare,morning,changedOrchard,oldOrders,interrupted,stale,staleLetter,denied}
  for(const id of process.env.CASE?.split(',')||Object.keys(cases))await cases[id]()
}

// A change of browser zone must not move a sealed appointment. Try both
// sorts of parcel and restore in every destination, including a half-hour DST.
async function zoneReplay(profiles){
  const {readRun,newRun,options,step,readLetter,seal,invitation,target}=await import('./crossing.js')
  const zones=['America/New_York','America/Los_Angeles','Europe/Brussels','Asia/Singapore','Australia/Lord_Howe','Pacific/Auckland']
  const days=['2027-03-13','2027-11-06','2027-10-02','2027-10-30']
  let checked=0
  function check(g,read){
    assert.deepEqual(read(JSON.stringify(g)),g)
    checked++
    return g
  }
  for(const [id,raw] of Object.entries(profiles)){
    const sample=readCherry(raw[key]),pending=readPair(raw[pair])
    assert.ok(sample)
    if(id!=='interrupted')assert.ok(pending?.due)
    if(sample.phase==='result')assert.deepEqual(pending.game,sample)
    for(const home of zones){
      process.env.TZ=home
      for(let seed=0;seed<6;seed++)for(const gift of ['case','ale']){
        const start=check(newRun(sample,seed),readRun)
        const x=options(start,gift)[0]
        assert.ok(x)
        let g=check(step(start,'put:'+gift+':'+x.at+':'+x.turn),readRun)
        g=check(step(g,'sail'),readRun)
        for(let i=0;i<3;i++)g=check(step(g,'brake:'+target(g)),readRun)
        assert.deepEqual(g.hit,[true,true,true])
        for(const day of days){
          const when=Date.parse(day+'T05:00:00'),next=new Date(when)
          next.setDate(next.getDate()+1)
          const sent=check(seal(g,gift,when),readLetter)
          assert.equal(sent.due,+next)
          assert.equal(invitation(sent,sent.due-1),sent)
          const claimed=check(invitation(sent,sent.due+14*86400000),readLetter)
          assert.equal(claimed.trip.invite,gift)
          for(const zone of zones){
            process.env.TZ=zone
            check(sent,readLetter)
            check(claimed,readLetter)
          }
          process.env.TZ=home
        }
      }
    }
  }
  console.log(checked,'crossing and invitation restores in six time zones.')
}
