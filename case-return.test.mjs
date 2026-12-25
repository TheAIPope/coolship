// Synthetic v53 → current phone regression. BASELINE=1 records real taps on
// LEGACY (the v53 production files). REUSE=1 replays those saved profiles.
// Every request is fulfilled from the local build. No live session is used.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {tapKey,tapDawnKey,readTap,readTapDawn,orders} from './tap.js'
import {timberKey,timberDawnKey,readTimberDawn} from './timber.js'
import {frostDawnKey,readFrostDawn} from './frost.js'
import {caseKey,trialKey,ticket,readCase,readTrial,evaluate} from './winter-case.js'

const {BASELINE,REUSE,BUILD='dist',LEGACY='scratch/v54/return53',RUN='current',PORTABLE,TRACE,WAIT=20000}=process.env
const prefix='scratch/v54/return',file=prefix+'/v53.json',out=prefix+'/'+(BASELINE?'baseline':RUN)
mkdirSync(out,{recursive:true})
const house='#open-house',cellar='#behind-the-barn',barn='#first-frost'
const base='https://coolship.test/',zone='America/New_York'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),before=Date.parse('2027-03-13T23:30:00-05:00')
const late=dawn+13*86400000
const errors=[],blocked=[],issues=[]
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl','--no-sandbox']})
let ctx,p,stored,shots=0,taps=0
const room=(page=p)=>page.locator('#frost[open]')
const text=(page=p)=>room(page).innerText({timeout:1200}).catch(()=>'No barn '+page.url())
const btn=(id,page=p)=>room(page).locator('[data-frost="'+id+'"]:visible').last()
const wait=(id,page=p)=>btn(id,page).waitFor()
const live=(page=p)=>page.evaluate(()=>({...localStorage}))
const capture=async(id,page=p)=>{
  ++shots
  await page.evaluate(()=>document.fonts.ready)
  const bad=await room(page).evaluate(async el=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const bad=[]
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push('viewport overflow')
    if(/undefined|\bnull\b|NaN/.test(el.innerText))bad.push('missing data')
    for(const b of el.querySelectorAll('button')){
      const r=b.getBoundingClientRect(),id=b.dataset.frost||b.className
      if(!r.width||!r.height)continue
      if(r.top< -1||r.left< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(id+' outside')
      else if(!b.disabled&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(id+' blocked')
      else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)bad.push(id+' clipped')
      else if(Math.min(r.width,r.height)<43.9)bad.push(id+' small')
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
  ctx=await browser.newContext({isMobile:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',timezoneId:zone})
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
const service=async()=>readTap((await live())[tapKey])
const visit=async()=>readTapDawn((await live())[tapDawnKey])
async function table(){
  const g=(await visit()).run
  for(const [i,o] of orders(g).entries()){
    if(o.active)await tap(Array(o.size/20).fill(o.beer?'lantern':'family').join(' ')+' guest'+i)
  }
}
async function record(){
  if(REUSE)return JSON.parse(readFileSync(file,'utf8'))
  const v52=JSON.parse(readFileSync('scratch/v53/regular/v52.json','utf8')),records={}
  async function begin(name,route){
    await open(house,v52[name],true)
    await tap('uncork family family guest0 assist family family family family guest2 '+route)
    assert.equal((await visit()).due,dawn)
    await tap('quiet '+(route==='ferry'?'family':'lantern'))
    assert.equal((await service()).level,20)
    await verify()
  }
  async function keep(name){
    await reload(house)
    records[name]=await verify()
    await capture(name)
    const free=await service(),tag=await visit()
    const {source:{origin:o,recipe},path,mode,wave}=tag.run
    console.log(name,o.who,o.number,o.name,'service',free.source.recipe,free.level,'return',recipe,path,mode,wave)
  }
  await begin('guest','ferry')
  await keep('pour')
  // Change the beer at supper. Sunday's invitation keeps the single.
  await tap('pubDoor')
  await wait('again')
  await tap('again a b teachA a b serve teachB a b serve')
  stored[timberKey]=(await live())[timberKey]
  await tap('pubDoor')
  await wait('newBottle')
  await tap('newBottle accept uncork family')
  assert.equal((await service()).source.recipe,2)
  assert.equal((await visit()).run.source.recipe,3)
  await keep('changed')
  await tick(dawn)
  await tap('morning quiet')
  await table()
  await keep('part')
  await table()
  await table()
  assert.equal((await visit()).run.mode,'complete')
  await keep('crew')
  await begin('sold','neighbour')
  await keep('sold')
  await tick(late)
  await tap('morning quiet')
  for(let i=0;i<3;i++)await table()
  assert.equal((await visit()).run.mode,'complete')
  await keep('growers')
  await begin('piet','neighbour')
  await keep('lemon')
  await begin('lost','ferry')
  assert.equal((await service()).source.known,false)
  await keep('unknown')
  if(BASELINE)writeFileSync(file,JSON.stringify(records))
  return records
}
try{
  const records=await record()
  if(!BASELINE)await replay(records)
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);assert.deepEqual(issues,[])
  console.log('Passed',process.env.CASE||'all',taps,'touch actions,',shots,'returning-phone captures')
}catch(e){
  if(p&&!p.isClosed()){
    console.error(await text())
    await capture('failure').catch(()=>{})
  }
  throw e
}finally{await browser.close()}

// Read back earlier saves with every new campaign step, including other
// 5 a.m. invitations and the farm. Vary the guest, recipe and funding path.
async function oldGuests(records){
  for(const [name,store] of Object.entries(records)){
    const ready=['crew','growers','part'].includes(name)
    await open(house,store,false,ready?late:before)
    assert.equal((await service()).level,20)
    assert.equal((await visit()).due,dawn)
    assert.equal(Boolean(await btn('morning').count()),ready,name+' expiry')
    await reload(house)
    await verify()
  }
  await open(house,records.changed)
  await tick(dawn-1)
  assert.equal(await btn('morning').count(),0)
  await tick(dawn)
  await wait('morning')
  await tick(late)
  await reload(house)
  await tap('morning')
  assert.equal((await visit()).run.source.recipe,3)
  assert.equal((await service()).source.recipe,2)
  await verify()
  console.log('Spring forward on v53. Jan kept the single while service changed to a blend, even thirteen days later.')
}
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
  console.log('Three rehearsal jumps and sealing changed no saves.')
}
async function tasteOlder(hash){
  const memo=await live()
  await p.goto(base+barn)
  await wait('taste')
  await tap('taste glass0')
  const frost=readFrostDawn(memo[frostDawnKey])
  assert.equal(frost.choice,null)
  stored[frostDawnKey]=memo[frostDawnKey]=(await live())[frostDawnKey]
  assert.deepEqual(readFrostDawn(memo[frostDawnKey]),{...frost,choice:0})
  await verify(memo)
  await tap('back cellar')
  await wait('compare')
  await tap('compare choose1')
  const jo=readTimberDawn(memo[timberDawnKey])
  assert.equal(jo.choice,null)
  stored[timberDawnKey]=memo[timberDawnKey]=(await live())[timberDawnKey]
  assert.deepEqual(readTimberDawn(memo[timberDawnKey]),{...jo,choice:1})
  await tap('later')
  await reload(cellar)
  await p.goto(base+hash)
  await room().waitFor()
  await verify(memo)
  console.log('First Frost and Jo remained independently tasteable.')
}

async function replay(records){
  const route='#next-winter',key=caseKey,seal=trialKey
  const game=async(page=p)=>readCase((await live(page))[key])
  const trial=async(page=p)=>readTrial((await live(page))[seal])
  async function start(profile,who,viaShift=false,time=late){
    await open(viaShift?house:route,records[profile],false,time)
    if(viaShift){
      await wait('morning')
      await tap('morning')
      await wait('caseStart')
      await capture('invite-'+profile)
      await tap('caseStart')
    }
    await wait('takeCase')
    const body=await text()
    assert.ok(body.includes(who),profile+' expected '+who+', saw '+body)
    await capture('offer-'+profile)
    await tap('takeCase')
    await wait('a')
    await verify()
    const accepted=await game()
    assert.equal(accepted.phase,'mark')
    const plan=ticket(accepted)
    assert.equal(plan.who,who)
    const wanted={crew:[6,'Supper',17],growers:[0,'Lantern',31],part:[4,'Supper',17],pour:[6,'Supper',17],lemon:[4,'Supper',24]}
    if(wanted[profile])assert.deepEqual([plan.target,plan.name,accepted.order.source.origin.number],wanted[profile])
    await capture('chalk-'+profile)
    await reload(route)
    await wait('a')
    console.log(profile,who,'took deposit and returned with shift intact')
  }
  async function mark(id,plan){
    await tap(id)
    await wait(plan)
    assert.equal((await game()).marked,id==='a'?0:1)
    await capture('barn-'+plan)
    await tap(plan)
    if(plan==='rackSpace')await tap('a b a')
    await wait('a')
    const first=await game()
    assert.equal(first.phase,'taste')
    assert.deepEqual(first.stock,plan==='rackSpace'?[5,4]:id==='a'?[6,3]:[3,6])
    await capture('young-'+plan)
    await verify()
  }
  async function taste(plan,bill){
    await tap('a b')
    await wait(bill)
    await capture('bill-'+plan)
    await reload(route)
    await wait(bill)
    await tap(bill)
    await wait('a')
    const third=await game()
    assert.equal(third.bill,bill)
    assert.equal(third.phase,'blend')
    await capture('blend-'+plan)
    await verify()
  }
  async function finish(id,recipe){
    await tap(recipe)
    await capture('six-'+id)
    await reload(route)
    await wait('bottleCase')
    await tap('bottleCase')
    await wait('serveCase')
    await capture('ready-'+id)
    await tap('serveCase')
    await wait('tryAgain')
    const result=await game()
    assert.equal(result.phase,'result')
    assert.deepEqual(result.blend,['a','b'].map(k=>recipe.split(' ').filter(v=>v===k).length))
    console.log('Order',id,result.blend,evaluate(result).result)
    await capture('served-'+id)
    await verify()
    await reload(route)
    await wait('tryAgain')
  }
  async function crew(){
    await start('crew','Rémi',true)
    await mark('a','rackSpace')
    await rehearsal(route)
    await taste('rackSpace','borrow')
    await finish('crew','a b a b a a')
    const delivered=await game()
    assert.equal(delivered.order.party,'ferry')
    await tasteOlder(route)
    assert.deepEqual(await game(),delivered)
    await tap('caseReturn')
    await wait('morning')
    await verify()
    const free=await service(),guest=await visit()
    assert.equal(free.level,20)
    assert.equal(free.source.recipe,2)
    assert.equal(guest.run.source.recipe,3)
    assert.equal(guest.run.mode,'complete')
    console.log('Rémi returned to the original single and a separate 5 cl blended order.')
  }
  async function growers(){
    await start('growers','Anouk')
    await mark('b','nellSpace')
    await taste('nellSpace','shareBill')
    await finish('growers','b a b a b b')
    const first=await game()
    await tap('tryAgain')
    await verify()
    const retry=await game()
    assert.notDeepEqual(retry,first)
    assert.deepEqual(retry.order,first.order)
    assert.equal(retry.seed,first.seed)
    await capture('same-night')
    console.log('Anouk remembered the comparison glass after the owner sold the earlier vintage.')
  }
  async function repeat(){
    await start('crew','Rémi')
    await mark('a','rackSpace')
    await taste('rackSpace','borrow')
    await finish('first','a a a a b b')
    const first=await game()
    assert.equal(evaluate(first).repeat,false)
    await tap('swapA setTrial')
    const marked=await trial()
    assert.equal(marked.choice,null)
    await tap('tryAgain takeCase')
    await wait('a')
    await mark('a','nellSpace')
    await taste('nellSpace','sellB')
    await tap('copyLabel bottleCase')
    await wait('serveCase')
    await tap('serveCase')
    await wait('newWinter')
    await capture('kept')
    const second=await game()
    assert.deepEqual(second.order,first.order)
    assert.equal(second.seed,first.seed)
    assert.equal(evaluate(second).repeat,true)
    assert.deepEqual(await trial(),marked)
    await tap('newWinter')
    const third=await game()
    assert.notEqual(third.seed,first.seed)
    await tap('takeCase')
    await wait('a')
    await reload(route)
    const saved=await game()
    assert.deepEqual(await trial(),marked)
    await tick(marked.due)
    await wait('openTrial')
    await tap('openTrial')
    await capture('old-pair')
    await tap('glassL caseBack')
    assert.equal((await trial()).choice,0)
    assert.deepEqual((await trial()).game,first)
    assert.deepEqual(await game(),saved)
    await verify()
    console.log('Rémi got a standing order on the same night with Nell. The first trial stayed in place into the next weather.')
  }
  async function interrupted(){
    await start('part','Jan')
    await mark('b','rackSpace')
    const last=await game()
    await tap('caseReturn')
    await wait('morning')
    await verify()
    const free=await service(),guest=await visit()
    assert.equal(free.level,20)
    assert.equal(guest.run.wave,1)
    await wait('caseStart')
    await capture('tray')
    await tap('caseStart')
    await wait('a')
    assert.deepEqual(await game(),last)
    await tap('caseReturn')
    await wait('morning')
    await tap('morning')
    await wait('guest0')
    await table()
    assert.equal((await visit()).run.wave,2)
    await table()
    assert.equal((await visit()).run.mode,'complete')
    assert.deepEqual(await game(),last)
    assert.equal(ticket(last).who,'Jan')
    stored[tapDawnKey]=(await live())[tapDawnKey]
    await tap('caseStart')
    await wait('a')
    assert.deepEqual(await game(),last)
    await verify()
    console.log('Completed Rémi’s visit. Jan kept the same chalked order and deposit.')
  }
  async function stale(){
    await start('lemon','Piet')
    const other=await ctx.newPage()
    try{
      await other.clock.setFixedTime(late)
      await other.goto(base+route)
      await wait('a',other)
      await p.bringToFront()
      await tap('a')
      await wait('rackSpace')
      const saved=await game()
      await other.bringToFront()
      await capture('second-tab',other)
      if(await btn('b',other).count())await tap('b',other)
      assert.deepEqual(await game(other),saved,'A stale tab overwrote the promised cask')
      await verify(stored,other)
      await wait('caseSync',other)
      await tap('caseSync',other)
      await wait('rackSpace',other)
      assert.deepEqual(await game(other),saved)
    }finally{await other.close();await p.bringToFront()}
    console.log('One cask chosen for Piet after two tabs tried to chalk.')
  }
  async function denied(){
    await open(route,records.pour)
    await wait('takeCase')
    await p.evaluate(id=>{
      const put=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k===id)throw new DOMException('No room','QuotaExceededError')
        return put.call(this,k,v)
      }
    },key)
    await tap('takeCase')
    await capture('quota')
    assert.match(await text(),/unsaved|not saved|couldn’t save|could not save|this tab|no space|failed/i)
    await verify()
    await reload(route)
    await wait('takeCase')
    console.log('No room for an order. Deposit stays unclaimed and all older saves stay readable.')
  }
  async function compare(autumn=false){
    const due=autumn?Date.parse('2027-11-07T05:00:00-05:00'):dawn
    const begin=autumn?Date.parse('2027-11-06T23:30:00-04:00'):before
    await start('pour','Jan',false,begin)
    await mark('a','rackSpace')
    await taste('rackSpace','borrow')
    await finish('classic','a a a a b b')
    await tap('swapA')
    await wait('setTrial')
    await capture('alternate')
    await tap('setTrial')
    const sealed=await trial()
    assert.ok(sealed)
    assert.deepEqual(sealed.game,await game())
    assert.equal(sealed.change,1)
    assert.equal(sealed.choice,null)
    assert.equal(sealed.due,due)
    await capture('waiting')
    await reload(route)
    await verify()
    if(!autumn)await rehearsal(route)
    const campaign=await game()
    for(const t of autumn?[Date.parse('2027-11-07T01:30:00-04:00'),Date.parse('2027-11-07T01:30:00-05:00'),due-1]:[due-1]){
      await tick(t)
      assert.equal(await btn('openTrial').count(),0,'A dawn comparison appeared early')
      assert.deepEqual(await trial(),sealed)
      await verify()
    }
    await tick(due)
    await wait('openTrial')
    assert.deepEqual(await trial(),sealed)
    await tick(due+13*86400000)
    await reload(route)
    if(!autumn){
      await tap('caseReturn')
      await wait('caseStart')
      await capture('tray-ready')
      await verify()
      assert.equal((await service()).level,20)
      await tap('caseStart')
    }
    if(!await btn('glassL').count())await tap('openTrial')
    await wait('glassL')
    await capture('two-glasses')
    const clues=await Promise.all(['glassL','glassR'].map(i=>btn(i).innerText()))
    assert.notEqual(clues[0].replace('Left','').trim(),clues[1].replace('Right','').trim(),'A blind choice needs distinct tasting notes')
    console.log('Trial',clues.map(v=>v.replaceAll('\n',' · ')))
    const other=await ctx.newPage()
    try{
      await other.clock.setFixedTime(due+13*86400000)
      await other.goto(base+route)
      if(!await btn('glassL',other).count())await tap('openTrial',other)
      await wait('glassL',other)
      await p.bringToFront()
      await tap(autumn?'glassR':'glassL')
      const chosen=await trial()
      assert.deepEqual(chosen,{...sealed,choice:autumn?1:0})
      await capture('chosen')
      await other.bringToFront()
      await wait('caseSync',other)
      await tap('caseSync',other)
      assert.equal(await btn('glassL',other).count(),0)
      assert.deepEqual(await trial(other),chosen)
      await verify(stored,other)
    }finally{await other.close();await p.bringToFront()}
    await tap('caseBack')
    await reload(route)
    assert.deepEqual(await game(),campaign)
    await verify()
    console.log(autumn?'Both repeated 01:30 hours':'The missing hour in March','then 04:59:59.999, 05:00, thirteen days late and simultaneous answers.')
  }
  const cases={upgrade:()=>oldGuests(records),crew,growers,repeat,interrupted,stale,denied,spring:()=>compare(),autumn:()=>compare(true)}
  for(const id of process.env.CASE?.split(',')||Object.keys(cases))await cases[id]()
}
