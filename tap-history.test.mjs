// Independent returning-player test. BASELINE=1 captures real v52 touch play
// over the v51 phone profiles from heritage-phone.test.mjs. Then run
// REUSE=1 node tap-history.test.mjs on the production build (BUILD=dist).
// Requests intercepted at local files. No production traffic or live saves.
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {timberKey,timberDawnKey,readTimber,readTimberDawn} from './timber.js'
import {frostKey,frostDawnKey,readFrost,readFrostDawn} from './frost.js'

process.env.TZ='America/New_York'
const {BUILD='dist',LEGACY='scratch/v53/v52',BASELINE,REUSE,PORTABLE,STANDALONE='Coolship.html',
  TRACE,WAIT=60000,CASE,RUN='current'}=process.env
const prefix='scratch/v53/regular',dir=prefix+'/'+(BASELINE?'baseline':RUN)
const file=prefix+'/v52.json'
mkdirSync(dir,{recursive:true})
const base='https://coolship.test/',cellar='#behind-the-barn',house='#open-house',barn='#first-frost'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),before=dawn-1000,late=dawn+11*86400000
const errors=[],blocked=[]
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl','--no-sandbox']})
let p,ctx,cdp,storage
const room=(page=p)=>page.locator('#frost[open]')
const button=(id,page=p)=>room(page).locator('[data-frost="'+id+'"]:visible').last()
const live=(page=p)=>page.evaluate(()=>({...localStorage}))
const show=(page=p)=>room(page).innerText({timeout:1600}).catch(()=>'No open barn')
const save=(id,page=p)=>page.screenshot({path:dir+'/'+id+'.jpg',quality:90})
const tap=async(sequence,page=p)=>{
  for(const id of sequence.split(' ')){
    if(TRACE)console.log('tap',id)
    if(!await button(id,page).count())assert.fail('Missing '+id+' in '+await show(page))
    await button(id,page).tap()
  }
}
const tick=async(time,page=p)=>{
  await page.clock.setFixedTime(time)
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
}
async function checkStorage(saved=storage,page=p){
  const current=await live(page)
  for(const [k,v] of Object.entries(saved))assert.ok(current[k]===v,k+' changed')
}
async function enter(hash,store,old=false,time=before){
  if(ctx)await ctx.close()
  storage={...store}
  ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(+WAIT)
  ctx.on('weberror',e=>{errors.push(e.error().message);console.log(e.error().stack?.slice(0,500))})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&!old&&r.request().resourceType()==='document')
      return r.fulfill({path:STANDALONE,contentType:'text/html'})
    if(PORTABLE&&!old||u.origin+'/'!==base||!/^\/[\w./-]*$/.test(u.pathname)){
      blocked.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:(old?LEGACY:BUILD)+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  cdp=await ctx.newCDPSession(p)
  await p.clock.setFixedTime(time)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.seeded)return
    sessionStorage.seeded='yes'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  await p.goto(base+hash)
  await room().waitFor()
  await checkStorage()
}
async function reload(hash,expected){
  if(!expected)expected=await live()
  assert.equal(new URL(p.url()).hash,hash)
  await p.reload()
  await room().waitFor()
  await checkStorage(expected)
}
async function baseline(){
  if(REUSE)return JSON.parse(readFileSync(file,'utf8'))
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v52/fixtures-v51.json','utf8'))
  const records={}
  async function keep(name,mode,won){
    await checkStorage()
    await reload(cellar)
    const store=await live()
    const t=readTimber(store[timberKey]),s=readTimberDawn(store[timberDawnKey]),w=readFrost(store[frostKey])
    assert.equal(t.mode,mode)
    assert.equal(t.won,won)
    assert.deepEqual(t.origin,w.origin)
    if(name==='noDawn')assert.equal(s,null)
    else{
      assert.equal(s.due,dawn)
      assert.equal(s.choice,null)
    }
    assert.equal(readFrostDawn(store[frostDawnKey]).choice,null)
    const clocks=Object.entries(store).filter(([k])=>k.includes('dawn')||k==='coolship-night-cellar-1')
    assert(clocks.length>=3)
    for(const [k,v] of clocks){
      const data=JSON.parse(v)
      assert.equal(data.due??data.active?.waiting?.due,dawn,k)
    }
    console.log('v52',name,t.origin.who,t.origin.name,t.origin.number,'watch',w.mode,'supper',t.seed,t.mode,t.first,t.seals,'clocks',clocks.length)
    records[name]=store
    await save(name)
    return t
  }
  const first='a b teachA a b serve teachB a b serve seal'
  const single='a b teachA a a serve teachB a b serve seal'
  await enter(cellar,old.guest,true)
  await tap(single)
  const guest=await keep('guest','finish',true)
  assert.equal(guest.seals[0],7)
  await tap('again b a teachA a b serve teachB a b serve')
  const changed=await keep('changed','finish',true)
  assert.equal(changed.seals[0],7)
  assert.deepEqual(changed.first,[0,1,0])
  await enter(cellar,old.pupil,true)
  await tap(first)
  assert.equal((await keep('pupil','finish',true)).seals[0],3)
  await tap('nextSupper a b teachB b b serve a a serve nextSupper a b teachB a a serve a serve remind b serve')
  const ferry=await keep('ferry','finish',true)
  assert(ferry.seals.slice(0,3).every(Boolean))
  await enter(cellar,old.pupil,true)
  await tap('a b teachA a b serve teachB a b serve nextSupper a b teachB b b serve a a serve nextSupper')
  const unlabelled=await keep('noDawn','draw',false)
  assert.deepEqual(unlabelled.seals,[3,7,0,0])
  await enter(cellar,old.mid,true)
  await tap(first+' again b a teachA a')
  assert.equal((await keep('mid','mix',false)).pours.length,1)
  await enter(cellar,old.sold,true)
  await tap(single)
  assert.equal((await keep('sold','finish',true)).origin.who,'Nina')
  await enter(cellar,old.piet,true)
  await tap(first)
  assert.equal((await keep('piet','finish',true)).origin.who,'Piet')
  await enter(cellar,old.lost,true)
  await tap('b a teachB b b serve seal')
  assert.equal((await keep('lost','finish',false)).first,null)
  if(BASELINE)writeFileSync(file,JSON.stringify(records))
  return records
}

try{
  const records=await baseline()
  if(!BASELINE)await replay(records)
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
}catch(e){
  console.log(await show())
  await save('failure').catch(()=>{})
  throw e
}finally{await browser.close()}

async function replay(records){
  const {tapKey:key,tapDawnKey:label,readTap,readTapDawn,orders}=await import('./tap.js')
  const app=async(page=p)=>readTap((await live(page))[key])
  const kept=async(page=p)=>readTapDawn((await live(page))[label])
  const failures=[]
  let screens=0
  async function layout(name,all=false){
    const regular=[[390,844]]
    const sizes=all&&!process.env.QUICK?[[320,568],[568,320],[844,338,true],[390,664,true],[844,390,true],[390,844,true],...regular]:regular
    await p.evaluate(()=>document.fonts.ready)
    const body=(await show()).replaceAll('\n',' | ')
    if(TRACE)console.log(name,body)
    assert.doesNotMatch(body,/undefined|\bnull\b|NaN/)
    for(const [width,height,safe] of sizes){
      const insets=!safe?{top:0,left:0,bottom:0,right:0}:width>height?
        {top:0,left:47,bottom:21,right:47}:{top:47,left:0,bottom:34,right:0}
      await p.setViewportSize({width,height})
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets})
      const bad=await room().evaluate(async(el,edge)=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
        const errors=[]
        if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
          errors.push('dialog exceeds screen by '+(el.scrollHeight-el.clientHeight))
        for(const b of el.querySelectorAll('button')){
          const r=b.getBoundingClientRect(),id=b.dataset.frost||b.className
          if(!r.width||!r.height)continue
          const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
          if(r.left<edge.left-1||r.top<edge.top-1||r.right>innerWidth-edge.right+1||r.bottom>innerHeight-edge.bottom+1)
            errors.push(id+' outside')
          else if(!b.disabled&&!b.contains(hit))errors.push(id+' hidden')
          else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)errors.push(id+' clipped')
          else if(Math.min(r.height,r.width)<43.9)errors.push(id+' small '+r.width+' × '+r.height)
        }
        const canvas=el.querySelector('canvas')
        if(canvas?.clientWidth&&innerWidth===390&&innerHeight===844){
          const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
          if(ctx){
            const data=ctx.getImageData(0,0,w,h).data,shades=new Set()
            for(let y=0;y<h;y+=9)for(let x=0;x<w;x+=9)shades.add(data[4*(x+w*y)])
            if(shades.size<10)errors.push('empty scene')
          }
        }
        return errors
      },insets)
      screens++
      if(bad.length){failures.push([name,width,height,...bad]);console.log('Layout',failures.at(-1))}
      if(bad.length||process.env.SHOTS||width===390&&height===844&&!safe)
        await save(name+'-'+width+'x'+height+(safe?'-safe':''))
    }
  }
  async function load(name,time=before){
    const store=records[name]
    await enter(house,store,false,time)
    await button('uncork').waitFor()
    await checkStorage()
  }
  async function tonight(name,full=false){
    const old=readTimber(records[name][timberKey])
    const actual=await app()
    assert.ok(actual,'First action was not resumable')
    assert.deepEqual(actual.source.origin,old.origin,'Same guest and cask')
    const expected={guest:3,pupil:2,sold:3,piet:2,changed:2,mid:2,ferry:2,noDawn:2}
    if(name in expected){
      assert.equal(actual.source.recipe,expected[name],name+' should retain the last accepted recipe')
      assert.equal(actual.source.known,true)
    }else if(name==='lost')assert.equal(actual.source.known,false,'An unserved guest cannot have a favourite')
    const covers=orders(actual)
    assert.equal(covers[0].name,old.origin.who)
    if(full)console.log(name,actual.source.recipe,actual.source.known,covers.map(x=>[x.name,x.beer,x.size,x.active]))
    await checkStorage()
  }
  async function upgrade(){
    for(const name of ['guest','changed','pupil','ferry','sold','piet','lost','mid','noDawn']){
      await load(name)
      await layout(name)
      await tap('uncork')
      await tonight(name,true)
      await tap('family')
      await reload(house)
      await tonight(name)
      await layout(name+'-first')
      console.log('Upgrade',name,'saved and resumed')
    }
  }
  async function supper(name,inspect=false,time=before){
    await load(name,time)
    if(inspect)await layout('welcome',true)
    await tap('uncork')
    await tonight(name)
    if(inspect)await layout('serve',true)
    await tap('family family guest0')
    if(inspect)await layout('cover-two',true)
    await tap('lantern lantern lantern lantern guest1')
    await checkStorage()
    await reload(house)
    await tap('family family family family guest2')
    if(inspect)await layout('last',true)
    await button('ferry').waitFor()
    await button('neighbour').waitFor()
    await checkStorage()
  }
  async function previous(){
    const current=await live()
    await p.goto(base+'#night-rehearsal')
    const rehearsal=p.locator('#little-cellar[open]')
    for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read'])
      await rehearsal.locator('[data-little="'+a+'"]:visible').last().tap()
    await rehearsal.locator('[data-little=seal]').tap()
    await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
    await checkStorage(current)
    await p.goto(base+barn)
    await button('taste').waitFor()
    await tap('taste glass0')
    const frost=readFrostDawn(storage[frostDawnKey])
    assert.equal(frost.choice,null)
    storage[frostDawnKey]=current[frostDawnKey]=(await live())[frostDawnKey]
    assert.deepEqual(readFrostDawn(current[frostDawnKey]),{...frost,choice:0})
    await checkStorage(current)
    await tap('back cellar')
    await button('compare').waitFor()
    await tap('compare choose1')
    const jo=readTimberDawn(storage[timberDawnKey])
    assert.equal(jo.choice,null)
    storage[timberDawnKey]=current[timberDawnKey]=(await live())[timberDawnKey]
    assert.deepEqual(readTimberDawn(current[timberDawnKey]),{...jo,choice:1})
    await tap('later')
    await reload(cellar,current)
    await p.goto(base+house)
    await room().waitFor()
    await checkStorage(current)
    console.log('Rehearsal independent. Winter and Jo answered without changing any other appointment.')
  }
  async function wake(route,inspect){
    const name=route==='ferry'?'mid':'sold'
    await supper(name,inspect)
    await tap(route)
    const tag=await kept()
    assert.equal(tag.due,dawn)
    assert.equal((await app()).mode,'brief')
    assert.equal((await app()).path,route)
    assert.equal(tag.run.path,route)
    assert.equal(tag.run.special,true)
    if(inspect)await layout('brief',true)
    await reload(house)
    // Leave an ordinary order partly poured before the 5 am threshold.
    await tap('quiet')
    const pour=route==='ferry'?'family':'lantern'
    await tap(pour)
    const unfinished=await app()
    assert.equal(unfinished.level,20)
    await reload(house)
    await tick(dawn-1)
    await checkStorage()
    assert.equal(await button('morning').count(),0,'Visitor arrived before local dawn')
    await tick(dawn)
    await button('morning').waitFor()
    assert.deepEqual(await kept(),tag)
    if(inspect)await layout('due',true)
    await tick(late)
    await reload(house)
    assert.deepEqual(await kept(),tag)
    if(inspect)await previous()
    await button('morning').waitFor()
    await tap('morning')
    await layout('visitor-'+route,inspect)
    await checkStorage()
    assert.deepEqual(await app(),unfinished)
    await tap('quiet')
    const seats=async()=>orders((await kept()).run)
    for(let group=0;group<3;group++){
      const visit=(await kept()).run
      assert.equal(visit.wave,group)
      if(inspect)await layout('visit-'+group,group===2)
      if(group===2){
        assert.equal((await seats())[2].memory,true)
        assert.equal((await seats())[2].name,route==='ferry'?'Rémi':'Anouk')
      }
      if(group===1){
        // Return to the open shift with a tray still in hand.
        await tap('morning')
        assert.deepEqual(await app(),unfinished)
        await reload(house)
        await tap('morning')
        assert.deepEqual((await kept()).run,visit)
      }
      for(const [i,o] of (await seats()).entries()){
        if(!o.active)continue
        const key=o.beer?'lantern':'family'
        await tap(Array(o.size/20).fill(key).join(' ')+' guest'+i)
      }
    }
    const done=await kept()
    assert.equal(done.run.mode,'complete')
    assert.deepEqual(await app(),unfinished)
    await checkStorage()
    if(inspect)await layout('answered',true)
    await reload(house)
    assert.deepEqual(await kept(),done)
    assert.deepEqual(await app(),unfinished)
    console.log('On time, then eleven days late',route,(await show()).replaceAll('\n',' ').slice(0,210))
  }
  async function pending(){
    await supper('pupil')
    await tap('ferry quiet')
    const tag=await kept()
    assert.equal(tag.run.path,'ferry')
    await tap('family family family family guest0 assist family family guest1')
    await tap('lantern lantern lantern lantern guest0 family family family family guest1 family family guest2')
    await layout('pending')
    await tap('neighbour')
    assert.equal((await app()).path,'neighbour')
    assert.deepEqual(await kept(),tag)
    await tick(late)
    await reload(house)
    await tap('morning')
    await layout('held-ferry')
    await tap('quiet')
    assert.equal((await kept()).run.path,'ferry')
    assert.equal((await app()).path,'neighbour')
    await checkStorage()
    console.log('New service for Nell preserved the original ferry group for dawn')
  }
  async function swap(){
    await supper('guest')
    await tap('ferry quiet family')
    const unfinished=await app(),first=await kept()
    assert.equal(unfinished.source.recipe,3)
    await tap('pubDoor')
    await button('again').waitFor()
    await tap('again a b teachA a b serve teachB a b serve')
    storage[timberKey]=(await live())[timberKey]
    assert.equal(readTimber(storage[timberKey]).won,true)
    await checkStorage()
    await tap('pubDoor')
    await button('newBottle').waitFor()
    await layout('new-recipe',true)
    await tap('newBottle')
    await layout('new-table',true)
    await tap('resume')
    assert.deepEqual(await app(),unfinished)
    await reload(house)
    await tap('newBottle accept uncork')
    assert.equal((await app()).source.recipe,2)
    assert.deepEqual(await kept(),first)
    await tick(late)
    await tap('morning quiet')
    assert.equal((await kept()).run.source.recipe,3)
    assert.equal((await app()).source.recipe,2)
    await checkStorage()
    console.log('After a change at supper, the new blend kept the original single for the ferry return')
  }
  async function stale(){
    await load('piet')
    await tap('uncork family')
    const other=await ctx.newPage()
    try{
      await other.clock.setFixedTime(before)
      await other.goto(base+house)
      await button('family',other).waitFor()
      await p.bringToFront()
      await tap('family guest0')
      const current=await app()
      await other.bringToFront()
      await button('catchup',other).waitFor()
      await tap('catchup',other)
      assert.deepEqual(await app(other),current)
      await tap('assist',other)
      await p.bringToFront()
      await button('catchup').waitFor()
      await tap('catchup')
      assert.equal((await app()).helped,1)
      await checkStorage()
    }finally{await other.close();await p.bringToFront()}
    console.log('Only one glass for Piet when a second phone tab woke up')
  }
  async function autumn(){
    const autumnDawn=Date.parse('2027-11-07T05:00:00-05:00')
    await supper('piet',false,Date.parse('2027-11-06T23:30:00-04:00'))
    await tap('neighbour')
    const expected=await kept()
    assert.equal(expected.due,autumnDawn)
    await reload(house)
    for(const local of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
      await tick(Date.parse('2027-11-07T'+local))
      assert.equal(!!await button('morning').count(),local.startsWith('05:00'))
      assert.deepEqual(await kept(),expected)
    }
    await tap('morning')
    await layout('autumn')
    await checkStorage()
    console.log('Two 01:30 hours and 04:59:59 held the visit until local 05:00')
  }
  async function quota(){
    await supper('piet')
    // A new morning record needs more space than replacing an existing shift.
    // Exercise this partial failure while leaving all old storage accessible.
    await p.evaluate(k=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(id,value){
        if(id===k)throw new DOMException('No room','QuotaExceededError')
        return write.call(this,id,value)
      }
    },label)
    await tap('neighbour')
    assert.equal((await app()).path,'neighbour')
    assert.equal(await kept(),null)
    await checkStorage()
    await layout('denied')
    assert.match(await show(),/unsaved|not saved|couldn’t save|could not save|this tab/i)
    console.log('Blocked invitation showed a warning and left every earlier record intact')
  }
  const cases={upgrade,pending,swap,stale,autumn,quota,ferry:()=>wake('ferry',true),neighbour:()=>wake('neighbour',false)}
  for(const id of CASE?.split(',')||Object.keys(cases))await cases[id]()
  assert.deepEqual(failures,[])
  console.log('Passed',screens,'returning-player phone checks')
}
