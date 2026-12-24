// Production touch replay for the actual bench and the optional bell.
// These profiles have no external access and only contain test fixtures.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {shiftKey,readShift,writeShift,startShift,advanceTimer,operate,medallion} from './bottling.js'
const {BUILD='dist',RUN='',FLAT}=process.env
const dir='scratch/v41/controls'+RUN
mkdirSync(dir,{recursive:true})
const origin='https://coolship.test'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[]
const id='bottling-night'
let p,room,cdp
const phase=ph=>p.locator('#'+id+'[data-phase="'+ph+'"]').waitFor()
const btn=a=>room.locator('[data-press="'+a+'"]')
const tap=async a=>btn(a).tap()
const shot=async tag=>p.screenshot({path:dir+'/'+tag+'.jpg',quality:90})
const current=async()=>readShift(await p.evaluate(k=>localStorage.getItem(k),shiftKey))
const bounds=async()=>p.locator('.bn-view').boundingBox()
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y}]})
async function boot(g,wide=false){
  if(p)await p.close()
  p=await browser.newPage({viewport:wide?{width:844,height:390}:{width:390,height:844},isMobile:true,
    hasTouch:true,reducedMotion:FLAT?'reduce':'no-preference'})
  cdp=await p.context().newCDPSession(p)
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(u.origin!==origin||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
  })
  await p.addInitScript(([key,value])=>{
    if(value&&!localStorage.getItem(key))localStorage.setItem(key,value)
    window.shots=0
    const pr=window.WebGL2RenderingContext?.prototype
    if(pr)for(const id of ['drawElements','drawArrays','drawElementsInstanced']){
      const draw=pr[id]
      pr[id]=function(...args){
        if(this.canvas.closest?.('#bottling-night'))window.shots++
        return draw.apply(this,args)
      }
    }
  },[shiftKey,g?writeShift(g):null])
  room=p.locator('#'+id)
  await p.goto(origin+'/#'+id)
  await phase(g?.rush&&g.elapsed?'paused':g?.phase||'slide')
  assert.equal(await room.getAttribute('data-render'),FLAT?'still':'three')
}
async function drag(verb,cancel=false,ratio=1){
  const r=await bounds(),u=Math.min(r.width/4.04,r.height/4.36),slide=verb==='set'
  const x=r.x+r.width/2+(slide?-.73:1.065)*u
  const y=r.y+r.height/2+(slide?.74:-1.24)*u
  await touch('Start',x,y)
  for(let i=1;i<=6;i++)await touch('Move',x+(slide?1.45:0)*ratio*i*u/6,y+(slide?0:1.57)*ratio*i*u/6)
  await touch(cancel?'Cancel':'End')
}
async function hold(ms,cancel=false){
  const r=await btn('fill').boundingBox()
  await touch('Start',r.x+r.width/2,r.y+r.height/2)
  await p.waitForTimeout(ms)
  await touch(cancel?'Cancel':'End')
}
const act=(v,...as)=>as.reduce((s,a)=>typeof a==='number'?operate(s,'pour',a):operate(s,a),v)
try{
  await boot(undefined,true)
  await drag('set',true)
  await drag('set',false,.2)
  assert.deepEqual(await current(),startShift())
  await drag('set')
  await phase('fill')
  await hold(430,true)
  assert.equal((await current()).level,0)
  await hold(800)
  await btn('small').waitFor()
  await p.waitForFunction(()=>document.querySelector('[data-press=small]:enabled'))
  const partial=await current()
  assert.ok(partial.level>0&&partial.level<2000)
  await shot('partial')
  await p.reload()
  await phase('fill')
  assert.deepEqual(await current(),partial)
  while((await current()).phase==='fill')await tap('small')
  await phase('cork')
  await drag('cork',true)
  assert.equal((await current()).phase,'cork')
  await drag('cork')
  await phase('slide')
  assert.deepEqual((await current()).seals,['topped'])
  await shot('second')
  console.log('Landscape canceled gestures, short slide, hold and top off, reload, corker drag')
  // The third bottle is ready for the last handle pull. Verify the physical
  // decoration is present in both places and the bell unlocks afterward.
  const third=act(startShift(),'set',2800,'cork','set',2600,'cork','set',2450)
  await boot(third)
  await tap('cork')
  await phase('gift')
  await shot('seal')
  assert.ok(medallion(await current()))
  await tap('give')
  await phase('result')
  await p.waitForTimeout(330)
  await shot('jeanne')
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(550)
  await shot('supper')
  if(!FLAT){
    const count=await p.evaluate(()=>window.shots)
    assert.ok(count>0)
    await p.waitForTimeout(800)
    assert.equal(await p.evaluate(()=>window.shots),count)
  }
  await tap('rush')
  await phase('slide')
  await p.waitForTimeout(425)
  assert.equal((await current()).elapsed,0)
  await tap('set')
  await phase('fill')
  await p.waitForTimeout(250)
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  const paused=await current()
  assert.ok(paused.rush&&paused.elapsed>300&&paused.elapsed<9000)
  await p.waitForTimeout(1400)
  assert.deepEqual(await current(),paused)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await phase('paused')
  await p.waitForTimeout(830)
  assert.deepEqual(await current(),paused)
  await tap('resume')
  await p.waitForTimeout(920)
  assert.ok((await current()).elapsed>paused.elapsed+500)
  console.log('Perfect bottle and seal at supper, rotate, idle, pause and resume')
  const due=advanceTimer(operate(startShift(undefined,true),'set'),16500)
  await boot(due,true)
  await p.waitForTimeout(2800)
  assert.deepEqual(await current(),due)
  await shot('paused')
  await tap('resume')
  await phase('late')
  await shot('missed')
  assert.equal((await current()).phase,'late')
  await tap('rush')
  await phase('slide')
  assert.ok((await current()).rush)
  await tap('exit')
  await p.locator('#bottle-run[open]').waitFor()
  assert.equal(await p.evaluate(()=>location.hash),'#bottle-run')
  assert.deepEqual(errors,[])
  console.log('Supper bell missed, retry and van exit passed',FLAT?'fallback':'WebGL')
} catch(error) {
  if(p){console.log((await room.innerText({timeout:750}).catch(()=>'' )).slice(0,180));await shot('error').catch(()=>{})}
  throw error
}finally{await browser.close()}
