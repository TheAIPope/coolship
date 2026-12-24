// Isolated phone simulation on built files, never a real save.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {newRescue,playRescue,readRescue,rescueKey,dawnKey} from './rescue.js'
const {BUILD='dist',FLAT,RUN='',DENSITY='1',QUICK}=process.env
const dir='scratch/v45/controls'+RUN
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
const d=p.locator('#rescue[open]'), b=id=>d.locator('[data-rescue="'+id+'"]')
const cell=n=>d.locator('[data-cell="'+n+'"]')
const tap=id=>b(id).tap({timeout:20000})
const sleep=n=>p.waitForTimeout(n)
const shot=id=>p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
const get=k=>p.evaluate(key=>localStorage.getItem(key),k)
const now=async()=>readRescue(await get(rescueKey))
const phase=mode=>p.locator('#rescue[open][data-mode="'+mode+'"]').waitFor()
const center=async(el,fx=.5,fy=.5)=>{
  const r=await el.boundingBox()
  return [r.x+fx*r.width,r.y+fy*r.height]
}
let g=newRescue()
async function action(id,manual){
  const next=playRescue(g,id)
  assert.notEqual(next,g,'illegal '+id)
  if(!manual)await tap(id==='find'?'look'+g.leak:id)
  await phase(next.mode)
  assert.deepEqual(await now(),next,id+' '+g.cart)
  g=next
}
async function route(...ids){for(const a of ids)await action(a)}
async function push(...cells){
  await touch('Start',...await center(cell(g.cart)))
  for(const n of cells){
    await touch('Move',...await center(cell(n)))
    await p.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).cart===n,[rescueKey,n],{timeout:9000})
    await action('go'+n,true)
  }
  await touch('End')
}
await p.addInitScript(()=>{
  window.draws=0
  const proto=window.WebGL2RenderingContext?.prototype
  if(proto)for(const k of ['drawArrays','drawElements','drawElementsInstanced']){
    const impl=proto[k]
    proto[k]=function(...args){
      if(this.canvas.closest?.('#rescue'))window.draws++
      return impl.apply(this,args)
    }
  }
})
const count=()=>p.evaluate(()=>window.draws)
async function idle(){
  for(let i=0;i<15;i++){
    const n=await count()
    await sleep(530)
    if((n||FLAT)&&n===await count())break
  }
  const n=await count()
  await sleep(400)
  assert.equal(n,await count(),'idle frames')
}
async function size(width,height){
  await p.setViewportSize({width,height})
  await sleep(150)
  assert.deepEqual(await d.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),[0,0],width+'×'+height)
}
try{
  p.setDefaultTimeout(45000)
  await p.goto(base+'#leaking-cask')
  await phase('search')
  await p.evaluate(()=>document.fonts.ready)
  await idle()
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  const screen=d.locator('canvas')
  await shot('start')
  if(!FLAT){
    const [x,y]=await center(d.locator('.rc-pad'))
    const before=await count()
    await touch('Start',x,y)
    await touch('Move',x,y-30)
    await sleep(1200)
    await touch('End')
    await touch('Start',...await center(screen))
    await touch('Move',...await center(screen,.71,.43))
    await touch('End')
    await sleep(390)
    assert.ok(await count()>before)
    await shot('turn')
    await p.reload()
    await phase('search')
    await idle()
    await p.touchscreen.tap(...await center(screen,.62,.46))
    await action('find',true)
  }else await action('find')
  await sleep(FLAT?100:1350)
  await shot('plan')
  await action('roll')
  await sleep(320)
  await shot('board')
  await touch('Start',...await center(cell(g.cart)))
  await touch('Move',...await center(cell(5)))
  await touch('Cancel')
  assert.deepEqual(await now(),g)
  await push(10,6,2)
  await sleep(650)
  await shot('hose')
  await action('rack')
  await sleep(650)
  await shot('transfer')
  await action('share')
  await sleep(350)
  await shot('short')
  assert.ok(g.litres===170&&g.won&&!g.patched)
  console.log('Fast 170 L path by dragging, two cafés, young lost')
  await action('again')
  await tap('look'+g.other)
  await action('find')
  await action('roll')
  await size(844,390)
  await shot('landscape')
  await tap('rules')
  await shot('guide')
  await tap('back')
  await push(8,4)
  await p.reload()
  await phase('roll')
  assert.deepEqual(await now(),g)
  await route('go0','go1','go2','rack','more','less','share')
  await size(390,844)
  await idle()
  await shot('winter')
  assert.ok(g.litres===150&&g.won&&g.patched&&!g.helper)
  console.log('Long 150 L path, two cafés, young saved and winter spare')
  if(!QUICK){
    await route('again','find','roll','lift5','go5','go1','go2','rack','share')
    assert.ok(g.litres===170&&g.won&&g.patched&&g.helper)
    await route('again','find','roll','patch','go10','go6','go2','rack','share')
    await tap('keep')
    const sample=await get(dawnKey)
    await route('new','find','roll')
    await size(320,568)
    await shot('small')
    await size(568,320)
    await shot('wide')
    await tap('exit')
    await p.locator('#valley[open]').waitFor()
    assert.equal(await get(dawnKey),sample)
    assert.deepEqual(await now(),g)
  }
  assert.deepEqual(errors,[])
  console.log('Controls passed',FLAT?'fallback':'WebGL',DENSITY)
}catch(e){
  console.log((await d.innerText({timeout:500}).catch(()=>'')),(await now())?.history)
  await shot('error').catch(()=>{})
  throw e
}finally{await browser.close()}
