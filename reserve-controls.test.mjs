// Isolated phone simulation on built files, never a real save.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {newReserve,playReserve,readReserve,reserveKey,reserveDawnKey} from './reserve.js'
const {BUILD='dist',FLAT,RUN='',DENSITY='1',REDUCE,QUICK}=process.env
const dir='scratch/v49/rack-ui'+RUN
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
const d=p.locator('#reserve[open]'), b=id=>d.locator('[data-reserve="'+id+'"]')
const tap=id=>b(id).tap({timeout:60000})
const sleep=n=>p.waitForTimeout(n)
const shot=async id=>{
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  const stats=FLAT?'':await p.evaluate(()=>window.lastReserveFrame)
  console.log('Captured',id,stats)
}
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const now=async()=>readReserve(await get(reserveKey))
const phase=mode=>p.locator('#reserve[open][data-mode="'+mode+'"]').waitFor()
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
      if(this.canvas.closest?.('#reserve')){
        window.draws++
        if(window.lastReserveFrame?.frame!==frame)window.lastReserveFrame={frame,calls:0,triangles:0}
        const row=window.lastReserveFrame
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
const screen=d.locator('.rs-view > canvas:visible').first()
let g
async function move(a,gesture){
  const next=playReserve(g,a)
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

// Full row in portrait or landscape. Calculate the Three.js projection
// independently. Tap through the DOM pointer handlers, never test hooks.
async function face(i){
  const {x,y,width:w,height:h}=await screen.boundingBox()
  const scale=Math.min(w/5.5237,h/4.132)
  await p.touchscreen.tap(x+w/2+(i-1)*1.76*scale,y+h/2+.087*scale)
}
async function chalk(){
  const panel=d.locator('.rs-panel canvas')
  await stroke(panel,[[.23,.72],[.34,.52],[.5,.22],[.59,.39],[.74,.71],[.25,.72]])
  await phase('heir')
  const h=await now()
  assert.ok(h.marks[0].length>2)
  assert.deepEqual(playReserve(g,h.marks[0]),h)
  g=h
}
async function playFirstWinters(){
  await phase('keeper')
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  g=await now()||newReserve()
  assert.equal(g.mode,'keeper')
  await shot('start')
  if(!FLAT){
    const [x,y]=await center(d.locator('.rs-pad'))
    const before=await count()
    await touch('Start',x,y)
    await touch('Move',x+23,y-24)
    await sleep(550)
    await touch('End')
    await sleep(250)
    const shifted=await count()
    assert.ok(shifted>before)
    await shot('walk')
    await stroke(screen,[[.23,.53],[.53,.55],[.69,.56],[.84,.56]])
    await sleep(395)
    assert.ok(await count()>shifted)
    assert.deepEqual(await now()||newReserve(),g)
    await shot('turn')
    console.log('3D walking and drag to look passed')
    await p.reload({waitUntil:'domcontentloaded'})
    await phase('keeper')
    await idle()
  }
  await move('look0',()=>face(0))
  await idle()
  await shot('chalk')
  await chalk()
  await idle()
  await shot('first')
  await refresh()
  await size(844,390)
  await idle()
  await shot('wide')
  await move('look1',()=>face(1))
  await move('stamp')
  await idle()
  await size(390,844)
  await idle()
  await shot('offer')
  await move('sell0')
  await idle()
  await shot('sold')
  await move('undo')
  await move('share0')
  await move('keys')
}
try{
  p.setDefaultTimeout(140000)
  // QUICK starts from the exact choices made on a full walk. This path
  // isolates the notebook without repeating the first two page reloads.
  if(QUICK){
    g='look0 stamp look1 stamp share0 keys'.split(' ').reduce(playReserve,newReserve())
    await p.addInitScript(({k,v})=>localStorage.setItem(k,v),{k:reserveKey,v:JSON.stringify(g)})
  }
  await p.goto(base+'#family-reserve',{waitUntil:'domcontentloaded'})
  await phase(QUICK?'decide':'keeper')
  const dawn=await get(reserveDawnKey)
  if(!QUICK)await playFirstWinters()
  await idle()
  await shot('shared')
  // Margot may inspect any of the three casks before making the
  // temperature decision. Just looking never spends her turn.
  await face(2)
  await phase('book')
  assert.deepEqual(await now(),g)
  await shot('notes')
  await tap('back')
  await phase('decide')
  await idle()
  // Back should put the opposite end of the rack within immediate reach,
  // even on the flat renderer where there is no thumbstick to back up.
  await shot('return')
  await face(0)
  await phase('book')
  await tap('back')
  await phase('decide')
  await idle()
  assert.deepEqual(await now(),g)
  assert.equal(await get(reserveDawnKey),dawn)
  assert.deepEqual(errors,[])
  console.log(QUICK?'Shared oak and physical cask notebook passed':'Three cask taps, chalk gesture, reload, rotation, sale, shared oak, notebook and idle passed',FLAT?'fallback':'WebGL',DENSITY)
}catch(e){
  console.log((await d.innerText({timeout:500}).catch(()=>'')),(await now())?.history)
  await shot('error').catch(()=>{})
  throw e
}finally{await browser.close()}
