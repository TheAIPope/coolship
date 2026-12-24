// Isolated phone simulation on built files, never a real save.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {newGrove,playGrove,readGrove,groveKey,groveDawnKey} from './grove.js'
const {BUILD='dist',FLAT,RUN='',DENSITY='1'}=process.env
const dir='scratch/v47/art-ui'+RUN
mkdirSync(dir,{recursive:true})
const base='https://coolship.test/'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:+DENSITY,
  timezoneId:'America/New_York',reducedMotion:FLAT?'reduce':'no-preference'})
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
const d=p.locator('#grove[open]'), b=id=>d.locator('[data-grove="'+id+'"]')
const tap=id=>b(id).tap({timeout:60000})
const sleep=n=>p.waitForTimeout(n)
const shot=async id=>{
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  const stats=FLAT?'':await p.evaluate(()=>window.lastGroveFrame)
  console.log('Captured',id,stats)
}
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const now=async()=>readGrove(await get(groveKey))
const phase=mode=>p.locator('#grove[open][data-mode="'+mode+'"]').waitFor()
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
      if(this.canvas.closest?.('#grove')){
        window.draws++
        if(window.lastGroveFrame?.frame!==frame)window.lastGroveFrame={frame,calls:0,triangles:0}
        const row=window.lastGroveFrame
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
const screen=d.locator('.gr-view > canvas:visible').first()
let g
async function move(a,gesture){
  const next=playGrove(g,a)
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
async function barrel(){
  const {x,y,width,height}=await screen.boundingBox()
  const k=cameraScale(width,height)
  await p.touchscreen.tap(x+width/2-(FLAT?232:.326)*k,y+height/2+(FLAT?180:.26)*k)
  await phase('forecast')
  await shot('cask')
  assert.deepEqual(await now(),g)
  await tap('back')
  await phase('plan')
}

const cameraScale=(w,h)=>FLAT?Math.max(w/1440,h/1632,Math.min(w/1060,h/700)):Math.min(w/1.52,h/1.14)
async function tree(i){
  await idle()
  const {x,y,width,height}=await screen.boundingBox()
  const k=cameraScale(width,height)
  const px=x+width/2+(i-1)*(FLAT?k*320:k*2.3/5.02)
  const py=y+height/2+(FLAT?86*k:k*.115)
  await p.touchscreen.tap(px,py)
  await idle()
}
async function pull(){
  await stroke(screen,[[.50,.48],[.51,.53],[.51,.63],[.51,.74],[.51,.85]])
}
try{
  // Software WebGL can spend over a minute in initial shader compilation
  // when several suites share the same four CPU cores.
  p.setDefaultTimeout(150000)
  await p.goto(base+'#cherry-trees',{waitUntil:'domcontentloaded'})
  await phase('plan')
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  g=await now()
  assert.ok(g&&g.mode==='plan')
  const dawn=await get(groveDawnKey)
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  await shot('start')
  await barrel()
  if(!FLAT){
    const [x,y]=await center(d.locator('.gr-pad'))
    const before=await count()
    await touch('Start',x,y)
    await touch('Move',x,y-28)
    await sleep(595)
    await touch('End')
    await sleep(280)
    const shifted=await count()
    assert.ok(shifted>before)
    await shot('walk')
    await stroke(screen,[[.23,.53],[.53,.55],[.69,.56],[.84,.56]])
    await sleep(395)
    assert.ok(await count()>shifted)
    assert.deepEqual(await now(),g)
    await shot('turn')
    await refresh()
    console.log('3D walking and drag to look passed')
  }
  await move('start')
  await tree(0)
  await shot('chapel')
  await move('pick0',pull)
  await idle()
  await shot('first')
  await refresh()
  await shot('reload')
  await move('pick1')
  await move('pick2')
  await idle()
  await shot('divide')
  await move('gift1')
  await idle()
  await shot('winter')
  await move('next')
  await idle()
  assert.equal(g.protected,0)
  assert.equal(g.year,2004)
  await shot('next')
  await tree(0)
  await size(844,390)
  await idle()
  await shot('wide')
  await move('pick0',async()=>p.touchscreen.tap(...await center(screen,.50,.48)))
  await size(390,844)
  await idle()
  await move('pick0')
  await move('pick1')
  await move('gift1')
  await idle()
  await shot('finish')
  assert.ok(g.won)
  assert.equal(await get(groveDawnKey),dawn)
  // A separate, synthetic 2013 orchard with a marked cask. Loading
  // this save must work without writing or replacing the dawn tasting.
  const mark=[[.04,.88],[.5,.12],[.94,.88],[.04,.88]]
  g=newGrove({...g.origin,mark},g.seed,g.protected)
  await p.evaluate(([k,g])=>localStorage.setItem(k,JSON.stringify(g)),[groveKey,g])
  await refresh()
  await shot('graft')
  await barrel()
  assert.equal(await get(groveDawnKey),dawn)
  assert.deepEqual(errors,[])
  console.log('Cask, branch pull, reload, 2004, rotated tap, perfect finish, graft and idle checks passed',FLAT?'fallback':'WebGL',DENSITY)
}catch(e){
  console.log((await d.innerText({timeout:500}).catch(()=>'')),(await now())?.history)
  await shot('error').catch(()=>{})
  throw e
}finally{await browser.close()}
