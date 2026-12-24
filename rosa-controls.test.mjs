// Native touch sequences on the real, isolated production chapter. The
// same deliveries with only Claire's choice changed should alter the outcome.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {rosaKey,readRosa,newRosa,playRosa} from './rosa.js'
const {BUILD='dist',RUN='',FLAT,QUICK,DENSITY='1'}=process.env
const dir='scratch/v43/controls'+RUN
mkdirSync(dir,{recursive:true})
const origin='https://coolship.test'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[]
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:Number(DENSITY),
  timezoneId:'America/New_York',reducedMotion:FLAT?'reduce':'no-preference'})
const room=p.locator('#rosas')
const cdp=await p.context().newCDPSession(p)
const phase=ph=>p.locator('#rosas[data-phase="'+ph+'"]').waitFor()
const btn=a=>room.locator('[data-rosa="'+a+'"]')
const tap=async a=>btn(a).tap({timeout:90000})
const shot=async tag=>p.screenshot({path:dir+'/'+tag+'.jpg',quality:91})
const current=async()=>readRosa(await p.evaluate(k=>localStorage.getItem(k),rosaKey))
const bounds=async()=>room.locator('.rs-view').boundingBox()
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y}]})
const sleep=n=>p.waitForTimeout(n)
p.setDefaultTimeout(90000)
p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==origin||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
await p.addInitScript(()=>{
  window.shots=0
  const pr=window.WebGL2RenderingContext?.prototype
  if(pr)for(const id of ['drawElements','drawArrays','drawElementsInstanced']){
    const draw=pr[id]
    pr[id]=function(...args){
      if(this.canvas.closest?.('#rosas'))window.shots++
      return draw.apply(this,args)
    }
  }
})
const shots=()=>p.evaluate(()=>window.shots)
async function idle(){
  // A texture finishing its first decode can legitimately paint a new frame.
  await sleep(1150)
  for(let i=0;i<15;i++){
    const previous=await shots()
    await sleep(500)
    if((previous||FLAT)&&previous===await shots())break
  }
  const count=await shots()
  await sleep(450)
  assert.equal(await shots(),count,'Idle draw calls')
}
const spot=async id=>{
  const b=await bounds(),u=Math.min(b.width/6.38,b.height/6.88)
  return [b.x+b.width*.5+[-1.66,1.66,0,0][id]*u,b.y+Math.max(b.height*.5,3.79*u)-[.12,.12,2.07,-2][id]*u]
}
async function drag(id,cancel=false){
  const [x,y]=await spot(3),[x2,y2]=await spot(id)
  await touch('Start',x,y)
  for(let i=1;i<=4;i++)await touch('Move',x+(x2-x)*i/4,y+(y2-y)*i/4)
  await touch(cancel?'Cancel':'End')
}
let expected=newRosa()
async function play(key,gesture=false){
  const before=expected
  expected=playRosa(expected,key)
  if(key.includes(':')){
    const id=Number(key.at(-1))
    if(gesture)await drag(id)
    else await p.touchscreen.tap(...await spot(id))
  }else await tap(key)
  const g=await current()
  assert.deepEqual(g,expected,key+' in '+(1989+before.turn)+' with '+before.kind)
  return g
}
async function rotate(width,height){
  await p.setViewportSize({width,height})
  await sleep(230)
  const fits=await room.evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth])
  assert.ok(Math.max(...fits)<=1,width+' × '+height+' overflow '+fits)
}
async function visit(lesson,repeat=false){
  await play('house:1',true)
  if(!repeat){
    await shot('first')
    await sleep(1180)
    await shot('elise')
    await p.touchscreen.tap(...await spot(1))
    assert.deepEqual(await current(),expected)
  }
  await play('house:2',true)
  await sleep(1150)
  await shot(lesson+'-lesson')
  await play(lesson)
  await play('return')
  if(!repeat){
    await rotate(844,390)
    await p.reload()
    await phase('serve')
    await p.evaluate(()=>document.fonts.ready)
    await idle()
    assert.deepEqual(await current(),expected)
    await shot('visitor')
  }
  await play('return:0',true)
  await play('house')
  await play('house:2')
  if(!repeat)await shot('handover')
  await play('next')
  await play('return')
  await play('return:0')
  await play('young')
  await play('young:1',true)
  await phase('result')
  await idle()
  await shot(lesson+'-result')
  const g=await current()
  assert.equal(g.shared,2)
  assert.equal(g.seats,repeat?9:8)
  assert.equal(g.won,repeat)
  console.log('Only changed lesson',lesson,{seats:g.seats,shared:g.shared,won:g.won})
}
try{
  if(process.env.TRACE){
    p.on('console',m=>console.log(m.text().slice(0,150)))
    await p.addInitScript(()=>{for(const k of ['pointerdown','pointerup','pointercancel','touchend','click'])addEventListener(k,e=>console.log(performance.now().toFixed(1),k,e.target.tagName,e.target.closest('button')?.dataset.rosa,e.detail,e.clientX,e.clientY,e.isPrimary),true)})
  }
  await p.goto(origin+'/#rosas')
  await phase('serve')
  assert.equal(await room.getAttribute('data-render'),FLAT?'still':'three')
  assert.deepEqual(await current(),expected)
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  await shot('start')
  const size=await room.locator('canvas').evaluate(c=>[c.width,c.height,devicePixelRatio])
  assert.ok(size[0]<=1344&&size[1]<=1344)
  console.log('Café canvas dimensions and simulated pixel ratio',size)
  const old=await shots()
  const b=await btn('jeanne').boundingBox()
  await touch('Start',b.x+10,b.y+10)
  await touch('Move',b.x+10,b.y-40)
  await touch('End')
  assert.deepEqual(await current(),expected,'A release outside the button should cancel')
  await tap('audio')
  await drag(0,true)
  await drag(2)
  await p.touchscreen.tap(...await spot(2))
  assert.deepEqual(await current(),expected)
  if(!FLAT)assert.ok(await shots()>old)
  console.log('Start, no idle redraw, cancelled gesture and invalid initial drop passed')
  await visit('next')
  await play('again')
  await rotate(390,844)
  await visit('seat',true)
  await play('new')
  assert.notEqual(expected.trip,newRosa().trip)
  if(!QUICK){
    await rotate(1366,768)
    await idle()
    await shot('desktop')
    await play('house:0',true)
    await play('young')
    await play('young:1')
    await play('undo')
    await play('undo')
    await rotate(320,568)
    await shot('small')
    await play('house:0',true)
    await rotate(568,320)
    await shot('small-wide')
  }
  await tap('exit')
  await p.locator('#lost-blend[open]').waitFor({timeout:25000})
  assert.deepEqual(errors,[])
  console.log('New trip, motion and touch controls, exit, reload and browser checks passed',FLAT?'fallback':'WebGL')
}catch(e){
  console.log((await room.innerText({timeout:600}).catch(()=>'')),(await current()))
  await shot('error').catch(()=>{})
  throw e
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
