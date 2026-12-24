// Phone-sized rush, tap vs hold, swipe to hand over, timer, reload, physical door
// and real local day. The app is unmodified. Intercept only local build files.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {readTap,readTapDawn,tapKey,tapDawnKey,orders,served} from './tap.js'
const {BUILD='dist',RUN='',PORTABLE,STANDALONE='Coolship.html',GL,QUICK}=process.env
const dir='scratch/v53/shift'+RUN+(PORTABLE?'single':'')+(GL?'gl':'')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(GL?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'America/New_York'})
const base='https://coolship.test/',errors=[]
p.setDefaultTimeout(35000)
p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.stack)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin+'/'!==base||PORTABLE&&r.request().resourceType()!=='document'){
    errors.push(u.href.slice(0,120));return r.abort()
  }
  return r.fulfill(PORTABLE?{path:STANDALONE,contentType:'text/html'}:{path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const d=p.locator('#frost[open][data-inside=taproom]')
const b=id=>d.locator('[data-frost="'+id+'"]')
const tap=async seq=>{for(const id of seq.split(' ')){
  if(!await b(id).count())throw Error('No '+id+' in '+await d.innerText())
  await b(id).tap()
}}
const cdp=await p.context().newCDPSession(p)
const center=async id=>{
  const {x,y,width,height}=await b(id).boundingBox()
  return {x:x+width/2,y:y+height/2}
}
const hold=async(id,ms,to)=>{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await center(id)]})
  await p.clock.runFor(ms)
  if(to&&to!=='cancel'){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[await center(to)]})
    await p.clock.runFor(16)
  }
  await cdp.send('Input.dispatchTouchEvent',{type:to==='cancel'?'touchCancel':'touchEnd',touchPoints:[]})
  await p.clock.runFor(16)
}
const get=k=>p.evaluate(k=>localStorage.getItem(k),k)
const bar=async()=>readTap(await get(tapKey)),tag=async()=>readTapDawn(await get(tapDawnKey))
const reload=async()=>{
  const a=await bar(),s=await tag()
  await p.reload();await d.waitFor()
  assert.deepEqual(await bar(),a)
  assert.deepEqual(await tag(),s)
}
let checks=0
async function snap(id,small=false){
  for(const [width,height] of small&&!QUICK?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]]){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>document.fonts.ready)
    await p.clock.runFor(60)
    const info=await d.evaluate(el=>{
      const c=el.querySelector('canvas'),ctx=c.getContext('2d')
      const pixels=ctx?ctx.getImageData(c.width>>1,c.height>>1,1,1).data[3]:255
      return [el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,pixels,
        [...el.querySelectorAll('button')].filter(x=>x.getBoundingClientRect().height<43.99).map(x=>x.dataset.frost)]
    })
    await p.screenshot({path:dir+'/'+id+'-'+width+'.jpg',quality:91})
    assert.deepEqual(info,[0,0,255,[]],id+' '+width)
    checks++
  }
  console.log(id,(await d.innerText()).replaceAll('\n',' ').slice(0,148))
}
const finish=async(getGame)=>{
  for(let i=0;i<14;i++){
    const g=await getGame()
    if(g.mode!=='serve')return g.mode
    const seats=orders(g)
    let idx=seats.findIndex(o=>o.active&&o.beer!==g.helper)
    if(idx===-1)idx=seats.findIndex(o=>o.active)
    const {beer,size}=seats[idx]
    const bottle=beer?'lantern':'family'
    await tap((bottle+' ').repeat((size-g.level)/20)+'guest'+idx)
    await p.clock.runFor(510)
  }
  throw Error('No finish')
}
try{
  const dawn=Date.parse('2027-03-14T05:00:00-04:00')
  await p.clock.install({time:new Date(dawn-200000)})
  await p.clock.pauseAt(new Date(dawn-100000))
  await p.goto(base+'#open-house')
  await d.waitFor()
  await snap('welcome',true)
  await tap('uncork');await snap('first',true)
  await hold('family',620,'cancel')
  assert.equal((await bar()).level,0)
  await hold('family',790,'guest0')
  assert.equal(served(await bar()),1)
  await snap('first-glass')
  await hold('lantern',2280)
  assert.equal((await bar()).level,100)
  await tap('guest2 family')
  assert.equal((await bar()).level,100)
  await tap('share lantern guest1')
  assert.equal(served(await bar()),2)
  await tap('family')
  await reload()
  assert.equal((await bar()).level,20)
  await tap('family family family guest2')
  await snap('last',true)
  await tap('ferry')
  await snap('return',true)
  assert.equal((await tag()).due,dawn)
  await tap('jo')
  await p.clock.runFor(3480)
  await snap('rush')
  assert.equal((await bar()).helped,1)
  await tap('lantern pause')
  const saved=await bar()
  await p.clock.runFor(29000)
  await reload()
  await snap('pause')
  assert.deepEqual(await bar(),saved)
  await tap('resume')
  await p.clock.runFor(16000)
  await snap('late')
  await tap('again nell')
  assert.equal(await finish(bar),'bottle')
  await snap('won')
  const pending=await tag()
  await tap('neighbour')
  assert.deepEqual(await tag(),pending)
  await tap('quiet')
  await tap('lantern lantern guest0 assist')
  assert.equal((await bar()).helped,1)
  assert.equal(await finish(bar),'bottle')
  await tap('neighbour')
  assert.equal(await b('morning').count(),0)
  await p.clock.fastForward(1000*3600*24*8)
  await reload();await tap('morning')
  await snap('morning',true)
  const before=await bar()
  await tap('quiet family')
  await reload()
  assert.equal((await tag()).run.level,20)
  await tap('morning')
  await tap('morning')
  assert.equal(await finish(async()=>(await tag()).run),'complete')
  await snap('final',true)
  assert.deepEqual(before,await bar())
  await tap('morning')
  assert.equal((await bar()).path,'neighbour')
  assert.deepEqual(errors,[])
  console.log('PASS',checks,'views, touch hold/drop, split, pause, two teams, retries, saved guest and week-late shift')
}finally{await browser.close()}
