// Campaign entry, native taps and drags, retake and full linked tour.
import {valleyPoint} from './valley-stage.js'
import {newValley,playValley,readValley,valleyKey,tourSlot} from './valley.js'
import {valleyTour} from './valley-tour.js'
import {doorsKey,readDoors} from './doors.js'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const {BUILD='dist',RUN='',FLAT,QUICK,DENSITY='1'}=process.env
const dir='scratch/v44/controls'+RUN
mkdirSync(dir,{recursive:true})
const origin='https://coolship.test'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[]
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:Number(DENSITY),
  timezoneId:'America/New_York',reducedMotion:FLAT?'reduce':'no-preference'})
const room=p.locator('#valley')
const cdp=await p.context().newCDPSession(p)
const phase=ph=>p.locator('#valley[data-phase="'+ph+'"]').waitFor()
const btn=a=>room.locator('[data-valley="'+a+'"]')
const tap=async a=>btn(a).last().tap({timeout:30000})
const shot=async tag=>p.screenshot({path:dir+'/'+tag+'.jpg',quality:91})
const current=async()=>readValley(await p.evaluate(k=>localStorage.getItem(k),valleyKey))
const bounds=async()=>room.locator('.vl-view').boundingBox()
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
      if(this.canvas.closest?.('#valley'))window.shots++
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
async function point(id){
  const b=await bounds()
  const [x,y]=valleyPoint(id,b.width,b.height)
  return [x+b.x,y+b.y]
}
async function drag(a,b,cancel=false){
  const [x,y]=await point(a),[endX,endY]=await point(b)
  await touch('Start',x,y)
  for(let i=1;i<=5;i++)await touch('Move',x+(endX-x)*i/5,y+(endY-y)*i/5)
  await touch(cancel?'Cancel':'End')
}
let g=newValley()
async function act(a,type){
  const before=g
  g=playValley(g,a)
  assert.notEqual(g,before,a)
  if(type==='drive')await drag(before.at,a)
  else if(type==='map')await p.touchscreen.tap(...await point(a))
  else await tap(a)
  assert.deepEqual(await current(),g,a+' by '+(type||'button'))
}
async function rotate(width,height){
  await p.setViewportSize({width,height})
  await sleep(300)
  const overflow=await room.evaluate(e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth])
  assert.ok(Math.max(...overflow)<=1,'excess '+width+'×'+height+' '+overflow)
}
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const d=p.locator('#doors[open]')
const od=a=>d.locator('[data-doors="'+a+'"]').last().tap()
const waitView=view=>d.locator('xpath=self::*[@data-view="'+view+'"]').waitFor()
async function tour(){
  assert.ok(g.won&&g.bottle)
  const slot=tourSlot(g)
  const branch=valleyTour(g)
  assert.equal(slot,branch.key)
  await tap('tour')
  await waitView('choose')
  assert.match(await d.innerText(),/1991/)
  await od('plan')
  await waitView('plan')
  await shot('guest-list')
  await od('back')
  const record=async()=>readDoors(await get(slot),branch.create)
  let n=0
  for(const a of [0,0,'send',1,1,'send',2,2]){
    await waitView('choose')
    if(a==='send')await od('send')
    else{
      await od('pick'+a)
      await od('serve')
    }
    await waitView('reaction')
    const state=await record()
    assert.equal(state.s.actions.length,++n)
    if(n===3){
      await p.reload()
      await waitView('reaction')
      assert.deepEqual(await record(),state)
    }
    await od('next')
  }
  await waitView('result')
  await shot('success')
  const s=(await record()).s
  assert.equal(s.result.win,true)
  assert.equal(s.result.served,6)
  assert.equal(await get(doorsKey),null)
  console.log('Linked tour retained after reload. Six served, orders',s.orders)
  await od('fresh')
  await phase('result')
  assert.deepEqual(await current(),g)
  await tap('tour')
  await waitView('result')
  await od('quit')
  await phase('result')
}
try{
  await p.goto(origin+(FLAT?'/#games':'/#valley'))
  if(FLAT){
    await p.locator('[data-road=valley]').waitFor()
    await shot('menu')
    await p.locator('[data-road=valley]').tap()
  }
  await phase('drive')
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  await shot('start')
  assert.equal(await room.getAttribute('data-render'),FLAT?'still':'three')
  assert.deepEqual(await current(),g)
  await tap('guide')
  await phase('guide')
  await shot('guide')
  await tap('back')
  await phase('drive')
  await tap('audio')
  await drag('cross','rosa',true)
  await drag('cross','orchard')
  assert.deepEqual(await current(),g)
  await act('rosa','drive')
  await idle()
  await shot('detour')
  await act('cellar','drive')
  await phase('night')
  await shot('cellar')
  await act('next')
  await rotate(844,390)
  await p.reload()
  await phase('drive')
  await idle()
  assert.deepEqual(await current(),g)
  await shot('summer')
  await act('rosa','map')
  await act('home')
  await act('next')
  await act('jan','drive')
  await act('home')
  assert.deepEqual([g.rosa,g.jan,g.won],[5,3,false])
  await shot('loss')
  console.log('Undoable loss, lesson',g.rosa,g.jan,'rotated, drag and tap with reload')
  await act('again')
  await rotate(390,844)
  await act('rosa','drive')
  await act('orchard','drive')
  await idle()
  await shot('harvest')
  await act('next')
  await act('rosa','map')
  await act('home')
  await act('next')
  await act('jan','drive')
  await act('home')
  await idle()
  await shot('sealed')
  assert.deepEqual([g.rosa,g.jan,g.won],[6,4,true])
  console.log('Only changed first detour, orchard',g.rosa,g.jan)
  await act('undo')
  await act('home')
  if(!QUICK)await tour()
  await act('new')
  await rotate(320,568)
  await act('jan','drive')
  await rotate(568,320)
  await shot('small')
  await tap('exit')
  await p.locator('#rosas[open]').waitFor({timeout:25000})
  assert.equal(await get(doorsKey),null)
  assert.deepEqual(errors,[])
  console.log('Controls, notebook, cancelled drive and new trip passed',FLAT?'fallback':'WebGL')
}catch(e){
  console.log((await p.locator('dialog[open]').last().innerText({timeout:700}).catch(()=>'')),(await current()))
  await shot('error').catch(()=>{})
  throw e
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
