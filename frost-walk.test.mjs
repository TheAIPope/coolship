// Isolated phone simulation on built files, never a real save.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {newFrost,playFrost,readFrost,frostKey,frostDawnKey} from './frost.js'
const {BUILD='dist',FLAT,RUN='',DENSITY='1',REDUCE}=process.env
const dir='scratch/v51/barn-ui'+RUN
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
const d=p.locator('#frost[open]'), b=id=>d.locator('[data-frost="'+id+'"]')
const tap=id=>b(id).tap({timeout:60000})
const sleep=n=>p.waitForTimeout(n)
const shot=async id=>{
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  const stats=FLAT?'':await p.evaluate(()=>window.lastFrostFrame)
  console.log('Captured',id,stats)
}
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const now=async()=>readFrost(await get(frostKey))
const phase=mode=>p.locator('#frost[open][data-mode="'+mode+'"]').waitFor()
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
      if(this.canvas.closest?.('#frost')){
        window.draws++
        if(window.lastFrostFrame?.frame!==frame)window.lastFrostFrame={frame,calls:0,triangles:0}
        const row=window.lastFrostFrame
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

const screen=d.locator('.fe-view > canvas')
const pause=async(ms=1500)=>sleep(REDUCE?130:ms)
const physical=async(fx,fy)=>p.touchscreen.tap(...await center(screen,fx,fy))
const target=async(id)=>{
  // Project the centres of the shutter slats from the initial viewpoint.
  const r=await screen.boundingBox(),f=Math.min(r.width/1.36,r.height/.91)
  const dx=(id==='left'?-1:1)*1.47*f/7.3
  await p.touchscreen.tap(r.x+r.width/2+dx,r.y+r.height/2-.21*f)
}
const gesture=async(el,dx,dy,hold=0,start=[.5,.5])=>{
  const [x,y]=await center(el,...start)
  await touch('Start',x,y)
  await touch('Move',x+dx,y+dy)
  if(hold)await sleep(hold)
  await touch('End')
}
async function action(a,touch){
  const g=await now(),h=playFrost(g,a)
  assert.notEqual(h,g,'invalid move '+a)
  if(touch)await touch()
  else await tap(a)
  await phase(h.mode)
  assert.deepEqual(await now(),h,'failed '+a)
  console.log(a,h.left,h.right,h.turn,h.mode)
}
async function reload(){
  const g=await now()
  await p.reload({waitUntil:'domcontentloaded'})
  await phase(g.mode)
  await pause(500)
  assert.deepEqual(await now(),g)
}
try{
  p.setDefaultTimeout(150000)
  await p.goto(base+'#first-frost',{waitUntil:'domcontentloaded'})
  await phase('offer')
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  await pause(660);await shot('arrival')
  assert.deepEqual(await now(),newFrost())
  await action('left',()=>target('left'))
  await pause(500);await shot('closed')
  await action('left',()=>target('left'))
  await action('right',()=>target('right'))
  await action('right',()=>target('right'))
  await reload()
  for(const id of ['barrel','crate','left','right','pan','room']){
    await tap('view')
    await pause(1660)
    await shot(id)
    if(id==='left'||id==='right'){
      await action(id,()=>physical(.5,.5))
      await action(id,()=>physical(.5,.5))
    }else if(id!=='room'){
      await physical(.5,.5)
      await phase(id)
      await physical(.5,.5)
      await phase(id)
      await tap('back')
    }
  }
  const initial=await now()
  await gesture(d.locator('.fr-pad'),-23,-17,520)
  await pause(160);await shot('walk')
  await gesture(screen,135,-28)
  await p.keyboard.down('ArrowLeft')
  await p.keyboard.down('w')
  await sleep(500)
  await p.keyboard.up('w')
  await p.keyboard.up('ArrowLeft')
  await pause(150);await shot('turn')
  assert.deepEqual(await now(),initial)
  await action('share');await pause(1500)
  await action('right',()=>target('right'))
  await action('wait')
  await reload()
  await action('wait')
  await action('right',()=>target('right'))
  await action('wait')
  await action('rack')
  await phase('handoff')
  await shot('handoff')
  await action('partner')
  await pause(500);await shot('refill')
  for(const id of ['wait','wait','wait','rack'])await action(id)
  assert.equal((await now()).won,true)
  await tap('keep')
  const saved=await get(frostDawnKey)
  assert.ok(saved)
  await reload()
  assert.equal(await get(frostDawnKey),saved)
  await idle()
  await shot('won')
  await size(844,390)
  await shot('landscape')
  await size(390,844)
  await tap('exit')
  assert.equal(await d.count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS',FLAT?'CPU':'Three.js',REDUCE?'reduced':'motion')
}finally{await browser.close()}
