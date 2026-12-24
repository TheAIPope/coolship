// Isolated phone simulation on built files, never a real save.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {playTwin,readTwin,twinKey,twinDawnKey} from './twin.js'
const {BUILD='dist',FLAT,RUN='',DENSITY='1'}=process.env
const dir='scratch/v46/art-ui'+RUN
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
const d=p.locator('#twins[open]'), b=id=>d.locator('[data-twin="'+id+'"]')
const tap=id=>b(id).tap({timeout:20000})
const sleep=n=>p.waitForTimeout(n)
const shot=async id=>{
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  console.log('Captured',id)
}
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const now=async()=>readTwin(await get(twinKey))
const phase=mode=>p.locator('#twins[open][data-mode="'+mode+'"]').waitFor()
const center=async(el,fx=.5,fy=.5)=>{
  const r=await el.boundingBox()
  return [r.x+fx*r.width,r.y+fy*r.height]
}
await p.addInitScript(()=>{
  window.draws=0
  const proto=window.WebGL2RenderingContext?.prototype
  if(proto)for(const k of ['drawArrays','drawElements','drawElementsInstanced']){
    const impl=proto[k]
    proto[k]=function(...args){
      if(this.canvas.closest?.('#twins'))window.draws++
      return impl.apply(this,args)
    }
  }
})
const count=()=>p.evaluate(()=>window.draws)
async function idle(){
  // Give the longest animation time to clear. A single 530 ms pause
  // can fall between two frames on the software renderer.
  const phase=await d.getAttribute('data-mode')
  await sleep(FLAT?120:phase==='mark'?2320:phase==='bench'||phase==='result'?1250:1520)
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
const screen=d.locator('.tw-view > canvas:visible').first()
const sign=d.locator('.tw-write > canvas')
let g
async function move(a,gesture){
  const next=playTwin(g,a)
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
async function pour(i){
  const {x,y,width,height}=await screen.boundingBox()
  const fit=Math.min(width/4.56,height/3.91)
  await p.touchscreen.tap(x+width/2+fit*(i?1.747:.934),y+height/2+fit*(i?.676:.745))
}
async function guest(){
  const {x,y,width,height}=await screen.boundingBox()
  await p.touchscreen.tap(x+width*.77,y+height/2+width*.23)
}
try{
  p.setDefaultTimeout(60000)
  await p.goto(base+'#two-barrels',{waitUntil:'domcontentloaded'})
  await phase('fill')
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  g=await now()
  assert.ok(g&&g.mode==='fill')
  const dawn=await get(twinDawnKey)
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  await shot('start')
  if(!FLAT){
    const [x,y]=await center(d.locator('.tw-pad'))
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
  await move('fill')
  await sleep(370)
  await shot('flow')
  await idle()
  await shot('write')
  await stroke(sign,[[.12,.46],[.23,.24],[.37,.12],[.45,.33],[.57,.64],[.71,.77],[.88,.86]])
  await sleep(240)
  const signed=await now()
  assert.ok(Array.isArray(signed.history[1]),'Chalk gesture did not persist')
  assert.ok(signed.history[1].length>=3)
  assert.deepEqual(signed,playTwin(g,signed.history[1]))
  g=signed
  await refresh()
  await shot('signed')
  await move('stamp')
  await idle()
  await shot('both')
  console.log('Chalk survived reload with',g.marks[0].length,'points')
  await move('age')
  await idle()
  await move('taste0',async()=>p.touchscreen.tap(...await center(screen,.25,.53)))
  await sleep(638)
  await shot('drawing')
  await idle()
  await shot('sample')
  await size(844,390)
  await shot('sample-wide')
  await size(390,844)
  await move('taste1')
  await idle()
  await shot('bill')
  await move('jan1')
  await idle()
  await shot('tag')
  await move('taste1',guest)
  await idle()
  await shot('visit')
  await move('taste0')
  await idle()
  await shot('decide')
  console.log('Tapped cask and Jan’s tag, sampled both winters')
  await move('bench')
  await idle()
  await shot('bench')
  await move('a',()=>pour(0))
  await idle()
  await shot('pour')
  await size(844,390)
  await move('b',()=>pour(1))
  await idle()
  await shot('bench-wide')
  await size(390,844)
  await refresh()
  await move('a')
  await move('b')
  await move('serve')
  await idle()
  await shot('result')
  assert.equal(await get(twinDawnKey),dawn)
  assert.deepEqual(errors,[])
  console.log('Portrait and landscape tap pour, reload, serve and idle passed',FLAT?'fallback':'WebGL',DENSITY)
}catch(e){
  console.log((await d.innerText({timeout:500}).catch(()=>'')),(await now())?.history)
  await shot('error').catch(()=>{})
  throw e
}finally{await browser.close()}
