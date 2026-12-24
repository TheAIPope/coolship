// Isolated phone simulation on built files, never a real save.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {newFeast,playFeast,readFeast,feastKey,feastDawnKey} from './feast.js'
const {BUILD='dist',FLAT,RUN='',DENSITY='1',REDUCE,FORWARD}=process.env
const dir='scratch/v48/yard-ui'+RUN
mkdirSync(dir,{recursive:true})
const base='https://coolship.test/'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:+DENSITY,
  timezoneId:'America/New_York',reducedMotion:REDUCE?'reduce':'no-preference'})
const errors=[],log=e=>{console.log(e);errors.push(e)}
p.on('pageerror',e=>log(e.stack))
p.on('console',m=>{if(m.type()==='error')log(m.text().slice(0,160))})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==base.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const cdp=await p.context().newCDPSession(p)
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y}]})
const d=p.locator('#feast[open]'), b=id=>d.locator('[data-feast="'+id+'"]')
const tap=id=>b(id).tap({timeout:60000})
const sleep=n=>p.waitForTimeout(n)
const shot=async id=>{
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  const stats=FLAT?'':await p.evaluate(()=>window.lastFeastFrame)
  console.log('Captured',id,stats)
}
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const now=async()=>readFeast(await get(feastKey))
const phase=mode=>p.locator('#feast[open][data-mode="'+mode+'"]').waitFor()
const center=async(el,fx=.5,fy=.5)=>{
  const r=await el.boundingBox()
  return [r.x+fx*r.width,r.y+fy*r.height]
}
await p.addInitScript(()=>{
  window.draws=0
  let frame=0
  const schedule=window.requestAnimationFrame
  window.requestAnimationFrame=cb=>schedule.call(window,t=>{frame=t;cb(t)})
  const proto=window.WebGL2RenderingContext?.prototype
  if(proto)for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const impl=proto[k]
    proto[k]=function(...args){
      if(this.canvas.closest?.('#feast')){
        window.draws++
        if(window.lastFeastFrame?.frame!==frame)window.lastFeastFrame={frame,calls:0,triangles:0}
        const row=window.lastFeastFrame
        row.calls++
        if(args[0]===this.TRIANGLES){
          const count=args[k.startsWith('drawArrays')?2:1]
          row.triangles+=count*(k.endsWith('Instanced')?args.at(-1):1)/3
        }
      }
      return impl.apply(this,args)
    }
  }
})
const count=()=>p.evaluate(()=>window.draws)
async function idle(){
  // Give the longest animation time to clear. A single 530 ms pause
  // can fall between two frames on the software renderer.
  const phase=await d.getAttribute('data-mode')
  await sleep(FLAT?125:1280)
  let n=await count(),stable=0
  for(let i=0;i<15;i++){
    await sleep(FLAT?80:465)
    const after=await count()
    stable=(n||FLAT)&&n===after ? stable+1 : 0
    if(stable===2)return
    n=after
  }
  assert.fail('Did not become idle in '+phase)
}
async function size(width,height){
  await p.setViewportSize({width,height})
  await sleep(150)
  assert.deepEqual(await d.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),[0,0],width+'×'+height)
}
const screen=d.locator('.fe-view > canvas:visible').first()
let g
async function move(a,gesture){
  const next=playFeast(g,a)
  assert.notEqual(g,next,'invalid move '+a)
  if(gesture)await gesture()
  else await tap(a)
  await phase(next.mode)
  assert.deepEqual(await now(),next,a+' did not advance')
  g=next
}
async function refresh(){
  await p.reload({waitUntil:'domcontentloaded'})
  await phase(g.mode)
  await idle()
  assert.deepEqual(await now(),g)
}
async function stroke(el,points){
  const [start,...rest]=points
  await touch('Start',...await center(el,...start))
  for(const point of rest)await touch('Move',...await center(el,...point))
  await touch('End')
}
async function seat(i){
  const {x,y,width,height}=await screen.boundingBox()
  const size=Math.min(width,height*1.24)
  await p.touchscreen.tap(x+width/2+(i-1)*size*.29,y+height/2+.06*size)
}
async function bottle(i){
  const {x,y,width,height}=await screen.boundingBox()
  const size=Math.min(width,height*1.24)
  await p.touchscreen.tap(x+width/2+(i?1:-1)*size*.213,y+height/2-.13*size)
}
const spot=(x,y)=>async()=>p.touchscreen.tap(...await center(screen,x,y))
try{
  p.setDefaultTimeout(110000)
  await p.goto(base+'#long-table',{waitUntil:'domcontentloaded'})
  await phase('yard')
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  g=await now()
  assert.ok(g&&g.mode==='yard')
  const dawn=await get(feastDawnKey)
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  await shot('start')
  // Direct tap on barrel and bottle case, without a menu shortcut.
  await move('take',spot(.239,.506))
  await idle();await shot('carry')
  if(!FLAT){
    const [x,y]=await center(d.locator('.fe-pad'))
    const before=await count()
    await touch('Start',x,y)
    await touch('Move',x+23,y-24)
    await sleep(670)
    await touch('End')
    await sleep(290)
    const shifted=await count()
    assert.ok(shifted>before)
    await shot('walk')
    await stroke(screen,[[.23,.53],[.53,.55],[.69,.56],[.84,.56]])
    await sleep(395)
    assert.ok(await count()>shifted)
    assert.deepEqual(await now(),g)
    await shot('turn')
    console.log('3D walking and drag to look passed')
  }
  await refresh()
  const canvas=await screen.elementHandle()
  await move('arrive',async()=>{
    if(FORWARD&&!FLAT){
      const [x,y]=await center(d.locator('.fe-pad'))
      await touch('Start',x,y)
      await touch('Move',x,y-25)
      await phase('serve')
      await touch('End')
      console.log('Holding straight from the gate enters the café')
      return
    }
    await spot(.587,.471)()
    if(!REDUCE){
      await sleep(FLAT?380:1085)
      await shot('threshold')
    }
  })
  assert.equal(await canvas.evaluate(el=>el.isConnected),true)
  await idle()
  await shot('table')
  await move('pour0',()=>seat(0))
  await idle()
  await shot('half')
  await size(844,390)
  await idle()
  await shot('wide')
  await move('pour0',()=>seat(0))
  await idle()
  await shot('lea')
  await move('bottle0',()=>bottle(0))
  await move('pour2',()=>seat(2))
  await move('bottle1',()=>bottle(1))
  await move('pour2',()=>seat(2))
  await idle()
  await shot('two')
  await move('toast')
  await idle()
  await shot('toast')
  await size(390,844)
  await move('next')
  await idle()
  assert.equal(g.year,2016)
  assert.notEqual(g.guests[1],'Rosa')
  await shot('friend')
  assert.equal(await get(feastDawnKey),dawn)
  assert.deepEqual(errors,[])
  console.log('Case, reload, door tap, single canvas, tap glass, rotate, both bottles, returning guest and idle checks passed',FLAT?'fallback':'WebGL',DENSITY)
}catch(e){
  console.log((await d.innerText({timeout:500}).catch(()=>'')),(await now())?.history)
  await shot('error').catch(()=>{})
  throw e
}finally{await browser.close()}
