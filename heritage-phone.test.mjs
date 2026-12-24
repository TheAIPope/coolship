// Behind the barn door. Build the six historical v51 phone profiles with
// BASELINE=1 node heritage-phone.test.mjs after frost-phone.test.mjs has
// archived the v50 profiles. Then REUSE=1 node heritage-phone.test.mjs.
// Locally intercepted production bundles only. No direct game calls.
import {chromium} from 'playwright'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {frostKey,frostDawnKey,readFrost,readFrostDawn,season} from './frost.js'

process.env.TZ='America/New_York'
const {BUILD='dist',LEGACY='scratch/v52/v51',REUSE,BASELINE,QUICK,PORTABLE,RUN='',TRACE,CASE}=process.env
const source='scratch/v52/fixtures-v51.json',dir='scratch/v52/fixtures'+RUN
mkdirSync(dir,{recursive:true})
const site='https://coolship.test/',barn='#first-frost',door='#behind-the-barn'
const dawn=Date.parse('2027-03-14T05:00:00-04:00'),week=dawn+7*86400000
const viewport={width:390,height:844}
const chrome=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
let ctx,p,edges,layouts=0,storage
const errors=[],bad=[],offsite=[]
const room=(page=p)=>page.locator('#frost[open]')
const get=(k,page=p)=>page.evaluate(k=>localStorage.getItem(k),k)
const live=(page=p)=>page.evaluate(()=>({...localStorage}))
const shot=tag=>p.screenshot({path:dir+'/'+tag+'.jpg',quality:92})
const btn=(id,page=p)=>room(page).locator('[data-frost="'+id+'"]:visible').last()
const mode=(m,page=p)=>page.locator('#frost[open][data-mode="'+m+'"]').waitFor()
const tap=async(ids,page=p)=>{
  for(const id of ids.split(' ')){
    if(TRACE)console.log('tap',id)
    if(!await btn(id,page).count())assert.fail('Missing '+id+' in '+await room(page).innerText())
    await btn(id,page).tap()
  }
}
async function preserved(){
  const current=await live()
  for(const [k,v] of Object.entries(storage))assert.ok(current[k]===v,k+' changed')
}
async function open(hash,store={},old=false,time=dawn-1000){
  if(ctx)await ctx.close()
  storage={...store}
  ctx=await chrome.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:process.env.TZ})
  ctx.setDefaultTimeout(Number(process.env.WAIT)||30000)
  ctx.on('weberror',e=>{errors.push(e.error().message);console.log(e.error().stack?.slice(0,500))})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&!old&&r.request().resourceType()==='document')
      return r.fulfill({path:process.env.STANDALONE||'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&!old||u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname)){
      offsite.push(u.href.slice(0,120))
      return r.abort()
    }
    return r.fulfill({path:(old?LEGACY:BUILD)+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  edges=await ctx.newCDPSession(p)
  await p.clock.setFixedTime(time)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.loaded)return
    sessionStorage.loaded='1'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  await p.goto(site+hash)
  await room().waitFor()
}

async function baseline(){
  if(REUSE)return JSON.parse(readFileSync(source,'utf8'))
  const old=JSON.parse(readFileSync(process.env.EARLIER||'scratch/v51/return-v50.json','utf8'))
  const saves={}
  async function capture(name,state){
    await mode(state)
    const g=readFrost(await get(frostKey)),tag=readFrostDawn(await get(frostDawnKey))
    assert.equal(g.mode,state)
    assert.equal(tag?.due,dawn)
    assert.equal(tag.choice,null)
    await shot('v51-'+name)
    await p.reload()
    await mode(state)
    await preserved()
    const save=saves[name]=await live()
    assert.deepEqual(readFrost(save[frostKey]),g)
    assert.deepEqual(readFrostDawn(save[frostDawnKey]),tag)
    console.log('v51',name,g.origin.name,g.origin.number,g.origin.who,g.mode,season(g))
    return g
  }
  await open(barn,old.bridge,true)
  await tap('share right wait wait wait keep')
  const lost=await capture('lost','finish')
  assert.equal(lost.won,false)
  assert.equal(lost.origin.who,'Jan')
  assert(lost.origin.marks[0]?.length>4)
  await tap('help rewind')
  const mid=await capture('mid','watch')
  assert(mid.turn===2&&mid.cool===8)
  await tap('wait rack partner wait wait wait rack')
  await tap('next full right wait wait wait wait wait rack')
  await tap('next full wait right wait wait wait wait wait rack')
  await tap('next share wait wait right wait rack partner wait wait wait rack')
  await tap('next full right wait wait wait wait wait wait rack')
  await tap('next share right wait wait wait rack partner wait right wait wait rack')
  const guest=await capture('guest','finish')
  assert.deepEqual(season(guest),{own:9,share:3,done:6,won:true})
  await tap('book night1 share wait right wait wait rack partner wait wait wait rack')
  const pupil=await capture('pupil','finish')
  assert.deepEqual(season(pupil),{own:8,share:4,done:6,won:true})
  await open(barn,old.sold,true)
  await tap('full right wait wait right wait wait wait wait rack keep')
  const nina=await capture('sold','finish')
  assert.equal(nina.origin.who,'Nina')
  assert.equal(nina.origin.number,31)
  assert(!nina.origin.fills[0].includes(0))
  await open(barn,old.miss,true)
  await tap('share right wait wait right wait rack partner wait wait wait rack keep next share wait right wait wait rack')
  const piet=await capture('piet','handoff')
  assert.equal(piet.origin.who,'Piet')
  assert.equal(piet.origin.number,24)
  if(BASELINE)writeFileSync(source,JSON.stringify(saves))
  return saves
}
try{
  const records=await baseline()
  if(!BASELINE)await replay(records)
  assert.deepEqual(errors,[])
  assert.deepEqual(offsite,[])
  assert.deepEqual(bad,[])
  if(!BASELINE)console.log('Passed',layouts,'layout checks')
}catch(e){
  console.log(await p?.locator('dialog[open]').last().innerText({timeout:700}).catch(()=>''))
  if(p)await shot('failure').catch(()=>{})
  throw e
}finally{await chrome.close()}

async function replay(records){
  const {timberKey:key,timberDawnKey:label,readTimber,readTimberDawn}=await import('./timber.js')
  assert.equal(key,'coolship-barn-door-1')
  assert.equal(label,'coolship-barn-door-dawn-1')
  const read=async()=>readTimber(await get(key))
  const held=async()=>readTimberDawn(await get(label))
  const place=(inside=true,page=p)=>page.locator('#frost[open][data-inside="'+inside+'"]').waitFor()
  const frozen=async()=>[await get(key),await get(label)]
  const start=async(store={},time=dawn-1000)=>{
    await open(door,store,false,time)
    await place()
    await mode('draw')
    await preserved()
  }
  async function reload(inside=true){
    const before=await frozen()
    assert.equal(new URL(p.url()).hash,inside?door:barn)
    await p.reload()
    await place(inside)
    assert.deepEqual(await frozen(),before,'Reload changed the chapter')
    await preserved()
  }
  async function wake(time,page=p){
    await page.clock.setFixedTime(time)
    await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
    await preserved()
  }
  async function previous(){
    const raw=await frozen()
    await p.goto(site+'#night-rehearsal')
    for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read'])
      await p.locator('#little-cellar[open] [data-little="'+a+'"]:visible').last().tap()
    await p.locator('#little-cellar[open] [data-little=seal]').tap()
    await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
    await preserved()
    await p.goto(site+barn)
    await btn('taste').waitFor()
    await tap('taste')
    await mode('dawn')
    await tap('glass0')
    const prior=readFrostDawn(storage[frostDawnKey])
    assert.equal(prior.choice,null)
    storage[frostDawnKey]=await get(frostDawnKey)
    assert.deepEqual(readFrostDawn(storage[frostDawnKey]),{...prior,choice:0})
    await tap('back')
    await tap('cellar')
    await place()
    await reload()
    assert.deepEqual(await frozen(),raw)
    console.log('Rehearsal kept nine clocks apart and a late visit to First Frost touched only that tasting.')
  }
  async function layout(name,all=true){
    const full=[[320,568],[568,320],[667,375],[360,640],[844,390],[844,338,1],[390,664,1],[844,390,1],[390,844,1],[390,844]]
    const sizes=QUICK||PORTABLE||!all?[[390,844]]:process.env.THREE?[[320,568],[844,338,1],[390,844]]:process.env.SMALL?[[320,568],[568,320],[844,338,1],[390,664,1],[390,844,1],[390,844]]:full
    await p.evaluate(()=>document.fonts.ready)
    const copy=await room().innerText()
    assert.doesNotMatch(copy,/undefined|NaN|\bnull\b/)
    if(TRACE)console.log(name,copy.replaceAll('\n',' | '))
    for(const [width,height,safe] of sizes){
      await p.setViewportSize({width,height})
      const insets=!safe?{top:0,bottom:0,left:0,right:0}:width>height?
        {top:0,bottom:21,left:47,right:47}:{top:47,bottom:34,left:0,right:0}
      await edges.send('Emulation.setSafeAreaInsetsOverride',{insets})
      const fit=await room().evaluate(async(el,i)=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const off=[]
        if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)
          off.push('dialog overflow '+(el.scrollHeight-el.clientHeight)+' px')
        for(const b of el.querySelectorAll('button')){
          const r=b.getBoundingClientRect()
          if(!r.width||!r.height)continue
          const id=b.dataset.frost||b.className
          const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
          if(r.top<i.top-1||r.left<i.left-1||r.right>innerWidth+1-i.right||r.bottom>innerHeight+1-i.bottom)
            off.push(id+' offscreen')
          else if(!b.disabled&&!b.contains(hit))off.push(id+' covered')
          else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)off.push(id+' clipped')
          else if(r.width<43.9||r.height<43.9)off.push(id+' too small at '+r.width+'x'+r.height)
        }
        const scene=el.querySelector('.fe-view canvas')
        if(scene&&innerWidth===390&&innerHeight===844&&scene.clientWidth){
          const c=scene.getContext('2d')
          if(c){
            const w=scene.width,h=scene.height,shades=new Set()
            const data=c.getImageData(0,0,w,h).data
            for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7)shades.add(data[4*(x+w*y)])
            if(shades.size<10)off.push('empty scene')
          }
        }
        return off
      },insets)
      layouts++
      if(fit.length){bad.push([name,width,height,...fit]);console.log('Layout',bad.at(-1))}
      if(process.env.SHOTS||width===390&&height===844&&!safe||fit.length)
        await shot(name+'-'+width+'x'+height+(safe?'-safe':''))
    }
  }
  async function origin(name){
    const g=await read()
    assert.ok(g,'No valid tasting after the tap')
    assert.equal(g.v,1)
    if(name){
      const winter=readFrost(records[name][frostKey])
      assert.deepEqual(g.origin,winter.origin,'Same chalk, guest and family record')
      assert.equal(g.spare,name==='guest'?'guest':name==='pupil'?'apprentice':'')
    }else{
      assert.equal(g.spare,'')
      assert.equal(g.origin.number,31)
      assert.equal(await get(frostKey),null,'Direct visit created a winter')
      assert.equal(await get(frostDawnKey),null)
    }
    await preserved()
    return g
  }
  async function stale(){
    const page=await ctx.newPage()
    try{
      await page.clock.setFixedTime(dawn-1000)
      await page.goto(site+door)
      await mode('draw',page)
      await p.bringToFront()
      await tap('a')
      const one=await frozen()
      await page.bringToFront()
      await btn('catchup',page).waitFor()
      await tap('catchup',page)
      assert.deepEqual(await frozen(),one)
      await btn('b',page).waitFor()
    }finally{await page.close();await p.bringToFront()}
    console.log('A stale tab accepted the first tap without replacing it')
  }
  async function race(tag){
    const other=await ctx.newPage()
    const state=await get(key)
    try{
      await other.clock.setFixedTime(week)
      await other.goto(site+door)
      await btn('compare',other).waitFor()
      await tap('compare',other)
      const target=await btn('choose1',other).boundingBox()
      await p.bringToFront()
      await tap('choose0')
      await other.bringToFront()
      await other.touchscreen.tap(target.x+target.width/2,target.y+target.height/2)
      await p.bringToFront()
    }finally{await other.close();await p.bringToFront()}
    assert.deepEqual(await held(),{...tag,choice:0})
    assert.equal(await get(key),state)
    await preserved()
    console.log('Only the first of two dawn choices counted')
  }
  async function serve(){
    await tap('a b')
    await layout('teach')
    await tap('teachA a b')
    await layout('mixed')
    await tap('serve')
    assert.deepEqual((await read()).first,[0,1,0])
    await layout('first-order')
    await tap('teachB a b serve')
    assert.equal((await read()).won,true)
    await layout('result')
  }
  async function direct(){
    const autumn=Date.parse('2027-11-07T05:00:00-05:00')
    await start({},Date.parse('2027-11-06T23:30:00-04:00'))
    assert.equal(await get(key),null)
    assert.equal(await get(frostKey),null)
    await layout('fresh')
    await serve()
    await tap('seal')
    const tag=await held()
    assert.equal(tag.due,autumn)
    assert.equal(tag.choice,null)
    await origin()
    await layout('saved')
    await reload()
    for(const moment of ['01:30:00-04:00','01:30:00-05:00','04:59:59-05:00','05:00:00-05:00']){
      await wake(Date.parse('2027-11-07T'+moment))
      assert.equal(!!(await btn('compare').count()),moment.startsWith('05:00'))
    }
    await tap('compare')
    await layout('blind')
    await tap('later')
    assert.deepEqual(await held(),tag)
    await tap('compare choose1')
    await layout('response')
    assert.deepEqual(await held(),{...tag,choice:1})
    await tap('blind')
    await layout('replace')
    await tap('keepOak later')
    await reload()
    const won=await origin()
    assert(won.won)
    await tap('compare blind switchOak')
    const flight=await origin()
    assert.equal(flight.seed,3)
    assert.equal(flight.secret,2)
    await tap('a b teachA a b serve teachB a b serve')
    assert((await origin()).won)
    await layout('changed-order')
    await reload()
    console.log('No winter, two autumn 01:30 hours and a first draw at exactly 5 am')
  }
  async function inherited(){
    await start(records.pupil)
    await layout('apprentice')
    await stale()
    const first=await origin('pupil')
    await layout('first-tap')
    await reload()
    assert.deepEqual(await read(),first)
    await tap('b teachA a')
    await layout('lesson')
    await reload()
    await tap('b serve teachB a b serve')
    await origin('pupil')
    await layout('apprentice-result')
    await tap('seal')
    const tag=await held()
    assert.equal(tag.due,dawn)
    assert.equal(tag.choice,null)
    const appointments=Object.entries(await live()).filter(([k])=>k.includes('dawn')||k==='coolship-night-cellar-1')
    assert.equal(appointments.length,9)
    for(const [k,v] of appointments){
      const active=JSON.parse(v)
      assert.equal(active.due??active.active?.waiting?.due,dawn,k)
    }
    await reload()
    await tap('again')
    await mode('draw')
    await tap('b')
    const interrupted=await origin('pupil')
    await layout('replay')
    await wake(dawn-1)
    assert.equal(await btn('compare').count(),0)
    await wake(dawn)
    await btn('compare').waitFor()
    await layout('morning')
    await wake(week)
    await reload()
    await previous()
    await tap('compare')
    await layout('week-late')
    await race(tag)
    await layout('answered')
    await tap('later')
    await reload()
    assert.deepEqual(await read(),interrupted)
    console.log('Jan kept both chalk marks from a 4-shared winter. A late dawn answer preserved the current tasting.')
  }
  async function change(next){
    await p.evaluate(data=>{
      for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
      window.dispatchEvent(new Event('pageshow'))
    },next)
    storage={...next}
    await preserved()
  }
  async function changed(){
    await start(records.guest)
    await tap('a')
    await origin('guest')
    await layout('guest')
    await tap('b teachA a b serve teachB a b serve seal')
    const tag=await held()
    await tap('again b')
    const earlier=await read()
    await change(records.pupil)
    await tap('newOak')
    await layout('same-family-new-winter')
    await tap('keepOak')
    await reload()
    assert.deepEqual(await read(),earlier)
    await tap('newOak switchOak')
    await mode('draw')
    await tap('b')
    await origin('pupil')
    await change(records.sold)
    await tap('newOak switchOak')
    await mode('draw')
    await tap('a')
    const sold=await origin('sold')
    assert.equal(sold.origin.who,'Nina')
    assert.equal(sold.origin.number,31)
    assert.equal(sold.seals[0]&2,0,'Jan’s saved № 17 must not become Nina’s № 31')
    await layout('sold')
    await wake(week)
    await reload()
    await tap('compare')
    await layout('older-glass')
    await tap('clue')
    await layout('clue')
    await tap('choose1')
    assert.match(await room().innerText(),/17/)
    await tap('later')
    await reload()
    assert.deepEqual(await held(),{...tag,choice:1})
    assert.deepEqual(await read(),sold)
    console.log('Confirmed the same cask’s different spare and a different guest, preserved Jan’s older tasting')
  }
  async function entrances(){
    for(const name of ['lost','mid','piet']){
      const old=records[name]
      await open(barn,old)
      const m=readFrost(old[frostKey]).mode
      await mode(m)
      await layout(name+'-winter',false)
      await tap('cellar')
      await place()
      await mode('draw')
      await tap('a')
      await origin(name)
      await layout(name,false)
      await reload()
      await tap('barn')
      await mode(m)
      assert.equal(new URL(p.url()).hash,barn)
      await preserved()
      await p.reload()
      await mode(m)
      await tap('cellar')
      await place()
      await origin(name)
      await preserved()
    }
    console.log('Missed night, half-cooled batch and Piet’s empty pan each survived the complete passage')
  }
  async function fail(){
    await start(records.mid)
    await p.addInitScript(({key,label})=>{
      const save=Storage.prototype.setItem
      Storage.prototype.setItem=function(name,val){
        if(name===key||name===label)throw new DOMException('No space','QuotaExceededError')
        save.call(this,name,val)
      }
    },{key,label})
    await p.reload()
    await mode('draw')
    await tap('a')
    await layout('quota')
    assert.match(await room().innerText(),/unsaved|not saved|this tab/i)
    assert.deepEqual(await frozen(),[null,null])
    await preserved()
    console.log('Denied storage left the historical profile untouched')
  }
  async function stock(){
    const first='a b teachA a b serve teachB a b serve'
    const lantern='nextSupper a b teachB b b serve'
    const ferry='nextSupper a b teachA a a serve'
    async function makeTwo(){
      const g=await read()
      assert.equal(g.mode,'mix')
      assert.equal(g.lesson,g.first[2],'Jo must remember her first taste')
      assert.deepEqual(g.pours,g.seed===2?[g.lesson]:[],'Jo leads at the ferry')
      const a=[g.lesson,...g.pours].filter(i=>!i).length
      const b=1+g.pours.length-a
      assert(a<=2&&b<=1,'There must be a route to a 2:1 second order')
      for(let i=a;i<2;i++)await tap('a')
      if(!b)await tap('b')
      await tap('serve')
    }
    await start(records.pupil)
    await tap(first)
    await tap('nextSupper a b orders')
    await layout('spare-pupil')
    await tap('back teachB b b serve')
    await makeTwo()
    const held=await origin('pupil')
    assert(held.won&&held.seals[1]===7)
    await layout('pupil-lantern',false)
    await tap(ferry)
    await makeTwo()
    assert(!(await origin('pupil')).won)
    await layout('too-short')
    await tap('redo teachA b a serve')
    await makeTwo()
    assert((await origin('pupil')).won)
    await start(records.guest)
    await tap(first)
    await tap(lantern)
    await makeTwo()
    assert(!(await origin('guest')).won)
    await tap('redo teachB a b serve')
    await makeTwo()
    await tap('nextSupper a b orders')
    await layout('spare-guest')
    await tap('back teachB a a')
    await layout('learner-trap')
    await tap('serve')
    await layout('learner-leads')
    await reload()
    await tap('a serve')
    await layout('learner-miss')
    assert.equal((await read()).won,false)
    await tap('remind')
    const reminder=await origin('guest')
    assert.deepEqual(reminder.pours,[0])
    assert.equal(reminder.lesson,0)
    assert.equal(reminder.first[2],1)
    await layout('reminded')
    await reload()
    await tap('a serve retryGlass')
    assert.deepEqual(await read(),reminder,'Retry lost the kept sample')
    await tap('b serve')
    assert.equal((await origin('guest')).won,true)
    await layout('remembered')
    await tap('again a b teachA a a serve')
    await makeTwo()
    const result=await origin('guest')
    assert(result.won&&result.seals[2]===7)
    await layout('guest-ferry',false)
    await reload()
    console.log('Both single-cask paths, complementary stock shortages and full recoveries passed.')
  }
  async function spent(){
    await start(records.pupil)
    await tap('b a teachA a a serve teachB b a serve')
    assert.equal((await origin('pupil')).seals[0],5)
    await tap('nextSupper b a teachB b a serve a a serve')
    await tap('nextSupper a b teachB a a serve')
    assert.equal(await btn('remind').count(),0)
    await reload()
    await tap('a serve')
    await layout('spent')
    assert.equal(await btn('remind').count(),0)
    await tap('redo teachA a b serve b serve')
    assert((await origin('pupil')).won)
    await reload()
    console.log('A vintage with no sample gave no reminder. Teaching again still won the ferry.')
  }
  async function inset(){
    await start(records.pupil)
    await layout('intro')
    await tap('a b orders')
    await layout('requests')
    await tap('back teachA a')
    await layout('half')
    await tap('b')
    await layout('ready')
    await tap('serve')
    await layout('second')
    await tap('teachB a b serve seal')
    await layout('saved')
    await wake(week)
    await change(records.piet)
    await layout('older')
    await tap('compare')
    await layout('compare')
    await tap('clue')
    await layout('note')
    await tap('choose1')
    await layout('reveal')
    await tap('later newOak switchOak a b')
    await layout('citrus')
    assert.match(await room().innerText(),/lemon peel with a little green apple/i)
    await tap('orders')
    await layout('citrus-orders')
    await tap('back teachA')
    await layout('citrus-mix')
    await tap('a b serve')
    await layout('citrus-second')
    await tap('teachA a a serve')
    await layout('citrus-miss')
    await preserved()
  }
  async function returns(){
    // Keep a miss, retry immediately, then compare the old miss after a
    // week's absence. Today's success must start a fresh local 5 am cycle.
    await start(records.lost)
    await tap('b a teachB b b serve seal')
    const miss=await held()
    assert.equal(miss.run.won,false)
    assert.equal(miss.due,dawn)
    await layout('held-miss')
    await reload()
    await tap('retryGlass teachA b a serve teachB b a serve')
    const success=await origin('lost')
    assert(success.won)
    assert.equal(await btn('seal').count(),0)
    await wake(week)
    await reload()
    assert.equal(await btn('seal').count(),0)
    assert.deepEqual(await held(),miss)
    await tap('compare clue')
    await layout('lost-recipe')
    await tap('choose1 later')
    assert.deepEqual(await read(),success)
    await tap('seal')
    const fresh=await held()
    assert.deepEqual(fresh.run,success)
    assert.equal(fresh.due,week+86400000)
    await reload()
    await wake(fresh.due-1)
    assert.equal(await btn('compare').count(),0)
    await wake(fresh.due)
    await tap('compare choose0 blind switchOak')
    assert.equal((await origin('lost')).secret,2)
    console.log('A miss survived a successful retry. The next 5 am held that success even when saved exactly at dawn.')
  }
  const tests={direct,inherited,changed,entrances,fail,stock,spent,inset,returns}
  for(const id of CASE?.split(',')||(PORTABLE?['direct']:Object.keys(tests))){
    console.log('Run',id)
    await tests[id]()
  }
}
