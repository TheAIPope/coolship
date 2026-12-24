// A fresh touch player. No seeded storage or scene calls. Touch durations
// and phone time are controlled. Use PORTABLE=1 for the embedded game.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {readTimber,readTimberDawn,timberKey,timberDawnKey,reminded,pair} from './timber.js'
import {frostKey,frostDawnKey} from './frost.js'
const {BUILD='dist',RUN='',PORTABLE,STANDALONE='Coolship.html'}=process.env
const dir='scratch/v52/jo'+RUN+(PORTABLE?'single':'')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl','--no-sandbox']})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'America/New_York'})
p.setDefaultTimeout(45000)
const base='https://coolship.test/',errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin+'/'!==base||PORTABLE&&r.request().resourceType()!=='document'){
    errors.push(u.href.slice(0,120));return r.abort()
  }
  return r.fulfill(PORTABLE?{path:STANDALONE,contentType:'text/html'}:{path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const d=p.locator('#frost[open][data-inside=true]')
const b=id=>d.locator('[data-frost="'+id+'"]')
const tap=async ids=>{for(const id of ids.split(' ')){
  if(!await b(id).count())throw Error('No '+id+' in '+await d.innerText())
  await b(id).tap()
}}
const cdp=await p.context().newCDPSession(p)
const hold=async(id,ms)=>{
  const {x,y,width,height}=await b(id).boundingBox()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width*.5,y:y+height*.5}]})
  await p.clock.runFor(ms)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.clock.runFor(50)
}
const get=k=>p.evaluate(k=>localStorage.getItem(k),k)
const now=async()=>readTimber(await get(timberKey)),tag=async()=>readTimberDawn(await get(timberDawnKey))
const reload=async()=>{
  const expected=await now(),promise=await tag()
  await p.reload()
  await d.waitFor()
  assert.deepEqual(await now(),expected)
  assert.deepEqual(await tag(),promise)
}
let checks=0
async function snap(id,small=false){
  for(const [width,height] of small?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]]){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>document.fonts.ready)
    await p.clock.runFor(80)
    const info=await d.evaluate(el=>{
      const c=el.querySelector('canvas'),ctx=c.getContext('2d')
      return [el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,ctx.getImageData(c.width>>1,c.height>>1,1,1).data[3]]
    })
    await p.screenshot({path:dir+'/'+id+'-'+width+'.jpg',quality:91})
    assert.deepEqual(info,[0,0,255],id+' '+width)
    checks++
  }
  console.log(id,(await d.innerText()).replaceAll('\n',' ').slice(0,155))
}
try{
  const dawn=Date.parse('2027-03-14T05:00:00-04:00')
  await p.clock.install({time:new Date(dawn-180000)})
  await p.clock.pauseAt(new Date(dawn-90000))
  await p.goto(base+'#behind-the-barn')
  await d.waitFor()
  await snap('start')
  await tap('a b teachA')
  await hold('b',300)
  assert.deepEqual((await now()).pours,[1])
  await tap('a serve teachB a b serve')
  await snap('stored')
  assert((await now()).won)
  await tap('nextSupper a b teachB a b serve')
  await snap('memory')
  await hold('a',1200)
  assert.deepEqual((await now()).pours,[0,0])
  await tap('serve nextSupper b a teachB')
  await hold('a',1200)
  await tap('serve')
  await snap('mistake',true)
  await reload()
  await tap('a serve')
  await snap('need-lesson')
  await tap('remind')
  assert(reminded(await now()))
  await snap('recognition',true)
  await tap('a serve retryGlass')
  await reload()
  assert(reminded(await now()))
  await tap('b serve seal')
  await snap('keys',true)
  const g=await now()
  assert(g.won&&g.seals.slice(0,3).every(Boolean))
  const s=await tag()
  assert.equal(s.due,dawn)
  await tap('again a')
  const started=await now()
  await p.clock.fastForward(86400000*9)
  await reload()
  assert.deepEqual(await now(),started)
  await tap('compare')
  await snap('blind')
  await tap('choose'+(1-pair(s).answer))
  await snap('reveal')
  await tap('blind keepOak later')
  assert.deepEqual(await now(),started)
  await tap('compare blind switchOak')
  await reload()
  assert.equal((await now()).secret,1)
  await tap('a b teachB a b serve teachA b a serve')
  assert((await now()).won)
  await snap('jo')
  assert.equal(await get(frostKey),null)
  assert.equal(await get(frostDawnKey),null)
  assert.deepEqual(errors,[])
  console.log('PASS',checks,'views including two hold durations, relayed lesson, recovery, all suppers, week late and blind replay')
}finally{await browser.close()}
