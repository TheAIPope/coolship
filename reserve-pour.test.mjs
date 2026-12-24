// Isolated production phone replay. Keep Claire's choices and exercise
// Margot's physical bottles and glasses, including a new session at dawn.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {newReserve,playReserve,reserveKey,readReserve,reserveDawnKey,readReserveDawn,
  reserveGlasses,result,inherited,trade} from './reserve.js'
const {FLAT,QUICK,RECIPE,BUILD='dist',RUN='',DENSITY='1'}=process.env
const dir='scratch/v49/bench-'+RUN+(FLAT?'flat':'gl')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
  timezoneId:'America/New_York',deviceScaleFactor:+DENSITY,reducedMotion:'no-preference'})
p.setDefaultTimeout(160000)
const base='https://coolship.test/',errors=[]
const error=e=>{errors.push(e);console.error(e)}
p.on('pageerror',e=>error(e.message))
p.on('console',m=>{if(m.type()==='error')error(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==base.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const root=p.locator('#reserve[open]'),canvas=root.locator('.rs-view canvas:visible').first()
const tap=id=>root.locator('[data-reserve="'+id+'"]').last().tap()
const mode=m=>p.locator('#reserve[open][data-mode="'+m+'"]').waitFor()
const saved=k=>p.evaluate(k=>localStorage.getItem(k),k)
const read=async()=>readReserve(await saved(reserveKey))
const sample=async()=>readReserveDawn(await saved(reserveDawnKey))
const sleep=n=>p.waitForTimeout(n)
const shot=async id=>{
  if(QUICK&&id!=='error'&&id!=='blind')return
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:93})
}
const cdp=await p.context().newCDPSession(p)
const dispatch=(kind,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:x==null?[]:[{x,y}]})
async function point(id){
  const {x,y,width:w,height:h}=await canvas.boundingBox()
  const size=Math.min(w,h*1.26)
  const i=+id.at(-1),glass=id.startsWith('cup')||id.startsWith('glass'),dawn=id.startsWith('glass')
  return [x+w*.5+size*(glass?(i?.2:-.2):(i-1)*.265),y+h*.5+size*(glass?dawn?.022:.127:-.09)]
}
async function drag(src,dst,cancel){
  const [a,b]=await point('pour'+src),[x,y]=await point('cup'+dst)
  await dispatch('Start',a,b)
  await dispatch('Move',(a+x)/2,(b+y)/2)
  await dispatch('Move',x,y)
  if(!cancel)await shot('drag')
  await dispatch(cancel?'Cancel':'End')
}
async function idle(){
  await sleep(1150)
  let n=await p.evaluate(()=>window.reserveDraws)
  for(let k=0;k<15;k++){
    await sleep(265)
    const m=await p.evaluate(()=>window.reserveDraws)
    if(n&&m===n)return
    n=m
  }
  throw Error('Room did not become idle')
}
async function size(width,height){
  await p.setViewportSize({width,height})
  await sleep(565)
  assert.deepEqual(await root.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]),[0,0])
}
const start='look0 stamp look1 stamp share0 keys wait'.split(' ')
let g=start.reduce(playReserve,newReserve())
if(RECIPE){
  const first='pour0 pour0 pour1 pour1 pour1 pour2 serve'.split(' ').reduce(playReserve,g)
  g=start.reduce(playReserve,playReserve(first,'again'))
  assert.deepEqual(g.card,inherited(first))
}
await p.addInitScript(({g,k})=>{
  if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(g))
  window.reserveDraws=0
  for(const [proto,id] of [[window.WebGL2RenderingContext?.prototype,'drawElements'],[CanvasRenderingContext2D.prototype,'drawImage']]){
    if(!proto)continue
    const orig=proto[id]
    proto[id]=function(...args){
      if(this.canvas?.closest?.('#reserve .rs-view'))window.reserveDraws++
      return orig.apply(this,args)
    }
  }
},{g,k:reserveKey})
async function move(a,blocked=false){
  const h=playReserve(g,a)
  assert.equal(h===g,blocked,'Illegal move '+a)
  if(a.startsWith('to'))await drag(+a[3],+a[2])
  else if(a.startsWith('cup')||a.startsWith('pour'))await p.touchscreen.tap(...await point(a))
  else await tap(a)
  await mode(h.mode)
  const now=await read()
  assert.deepEqual(now,h,'Unexpected '+a+' after '+g.history+' got '+now?.history)
  g=now
  console.log(a,blocked?'blocked':g.fills)
}
try{
  const t=Date.parse('2027-11-07T04:59:59-05:00')
  await p.clock.setFixedTime(t)
  await p.goto(base+'#family-reserve',{waitUntil:'domcontentloaded'})
  await mode('bench')
  await idle()
  assert.equal(await canvas.evaluate(c=>!!c.getContext('webgl2')),!FLAT)
  await shot('ready')
  if(RECIPE){
    await move('repeat')
    assert.ok(result(g).perfect)
    await idle()
    await shot('recipe')
    await tap('trade')
    await mode('trade')
    await tap('trade0')
    await tap('trade0')
    await mode('bench')
    g=trade(g,0,0)
    assert.deepEqual(await read(),g)
    assert.equal(result(g).won,false)
    await idle()
    await shot('swap')
    await move('undo')
    assert.ok(result(g).perfect)
    console.log('Returned recipe, trade and Undo passed')
    if(!QUICK)await move('undo')
  }
  if(!QUICK){
    await drag(1,1,true)
    assert.deepEqual(await read(),g)
    await move('cup1')
    await move('cup0')
    await move('to11')
    await move('undo')
    await move('to12')
    await move('pour2',true)
    await move('cup0')
    await move('pour0')
    await sleep(337)
    await shot('flow')
    await move('pour0')
    await move('pour0',true)
    await move('pour1')
    await idle()
    await shot('mixed')
    await p.reload({waitUntil:'domcontentloaded'})
    await mode('bench')
    assert.deepEqual(await read(),g)
    await size(844,390)
    await move('pour1')
    await move('pour1')
  }else if(!RECIPE){
    await size(844,390)
    for(const a of ['to12','cup0','pour0','pour0','pour1','pour1','pour1'])await move(a)
  }
  assert.ok(result(g).perfect)
  await idle()
  await shot('full')
  await move('serve')
  await tap('keep')
  const tag=await sample()
  assert.equal(tag.due,t+1000)
  assert.equal(tag.choice,null)
  await p.clock.setFixedTime(tag.due+86400000*8)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await tap('taste')
  await mode('dawn')
  await idle()
  await shot('blind')
  await size(390,844)
  await idle()
  const {answer}=reserveGlasses(tag)
  await p.touchscreen.tap(...await point('glass'+answer))
  assert.deepEqual(await sample(),{...tag,choice:answer})
  assert.deepEqual(await read(),g)
  await shot('morning')
  await tap('visit')
  await mode('confirm')
  await tap('switch')
  await mode('keeper')
  assert.deepEqual(await read(),newReserve(g.origin,g.seed,true,g.marks,inherited(g)))
  assert.deepEqual(await sample(),{...tag,choice:answer})
  assert.deepEqual(errors,[])
  console.log(FLAT?'fallback':'WebGL',QUICK&&RECIPE?'Remembered recipe':'Bottle drag and taps','two exact blends, late comparison, replay and idle passed')
}catch(e){
  console.log(errors)
  await shot('error')
  throw e
}finally{await browser.close()}
