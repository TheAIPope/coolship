// The real production dialog, isolated storage and touchscreen. The glass
// is controlled via its canvas, the hold button and five-millilitre taps.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {oceanKey,readOcean,score,target} from './ocean.js'

const {BUILD='dist',RUN='',FLAT,QUICK,EYE,DENSITY='1'}=process.env
const dir='scratch/v50/pour-'+RUN+(FLAT?'flat':'gl')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
  deviceScaleFactor:+DENSITY,timezoneId:'America/New_York',reducedMotion:'no-preference'})
p.setDefaultTimeout(150000)
const errors=[],base='https://coolship.test/'
const fail=reason=>{errors.push(reason);console.log(reason)}
p.on('pageerror',e=>fail(e.message))
p.on('console',m=>{if(m.type()==='error')fail(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==base.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
await p.addInitScript(()=>{
  window.benchDraws=0
  for(const [proto,key] of [[CanvasRenderingContext2D.prototype,'drawImage'],[window.WebGL2RenderingContext?.prototype,'drawElements']]){
    if(!proto)continue
    const draw=proto[key]
    proto[key]=function(...args){
      if(this.canvas?.closest?.('#ocean[data-mode=pour],#ocean[data-mode=finish]'))window.benchDraws++
      return draw.apply(this,args)
    }
  }
})
const root=p.locator('#ocean[open]'),canvas=root.locator('.fe-view canvas')
const control=name=>root.locator('[data-ocean="'+name+'"]')
const touch=await p.context().newCDPSession(p)
const point=async(button=false)=>{
  const r=await (button?control('hold'):canvas).boundingBox()
  return {x:r.x+r.width*.5,y:r.y+r.height*.59}
}
const finger=(event,pt)=>touch.send('Input.dispatchTouchEvent',{type:'touch'+event,touchPoints:pt?[pt]:[]})
const waitFor=mode=>p.locator('#ocean[open][data-mode="'+mode+'"]').waitFor()
const read=async()=>readOcean(await p.evaluate(k=>localStorage.getItem(k),oceanKey))
const delay=n=>p.waitForTimeout(n)
const tap=async moves=>{
  for(const move of moves.split(' '))await control(move).tap()
}
const shot=async name=>{
  if(QUICK&&name!=='winner'&&name!=='error')return
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:94})
}
const idle=async()=>{
  await delay(925)
  let n=await p.evaluate(()=>window.benchDraws)
  for(let i=0;i<15;i++){
    await delay(285)
    const m=await p.evaluate(()=>window.benchDraws)
    if(n&&m===n){
      assert.deepEqual(await root.evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]),[0,0])
      return
    }
    n=m
  }
  throw Error('Still drawing the resting bench')
}
const volume=v=>p.waitForFunction(n=>parseFloat(document.querySelector('#ocean .oc-gauge i')?.style.left)>=n,v)
// Optional visual player. All decisions use only the rendered glass pixels.
// Freeze between observations to keep software rendering speed out of it.
async function byEye(done){
  const {PNG}=await import('playwright-core/lib/utilsBundle')
  await tap('eye')
  await waitFor('eye')
  await delay(900)
  assert.equal(await root.locator('.oc-gauge').count(),0)
  const clip=await canvas.boundingBox()
  let goal
  const observe=async label=>{
    const bitmap=await p.screenshot({clip,path:dir+'/eye-'+label+'.png',scale:'css'})
    const {width:w,height:h,data}=PNG.sync.read(bitmap)
    const rows=(x0,x1,y0,y1,match,fraction=.35)=>{
      const hits=[]
      for(let y=Math.round(y0);y<y1;y++){
        let count=0
        for(let x=Math.round(x0);x<x1;x++){
          const i=4*(y*w+x)
          if(match(data[i],data[i+1],data[i+2]))count++
        }
        if(count>(x1-x0)*fraction)hits.push(y)
      }
      return hits
    }
    if(!goal){
      const band=rows(w*.58,w*.626,h*.49,h*.69,
        (r,g,b)=>r>180&&g>128&&g>r*.59&&b>38&&b<.88*g)
      // Ignore warm window reflections or amber glints on the liquid
      // below the marker. The collar is a contiguous stripe of brass.
      let run=0,length=0
      for(let i=0;i<band.length;i++){
        run=band[i-1]===band[i]-1?run+1:1
        if(run>length){length=run;goal=band[i]-(run-1)*.5}
      }
      assert.ok(length>=4,'No brass marker')
    }
    const foam=rows(w*.392,w*.508,goal-16,h*.75,
      (r,g,b)=>r>195&&g>170&&b>137)
    assert.ok(foam.length,'No meniscus')
    return foam.at(-1)-goal
  }
  const start=new Date()
  await p.clock.install({time:start})
  await p.clock.pauseAt(new Date(+start+2200))
  let gap=await observe(0)
  console.log('By eye. Brass centre at row',goal,'foam gap',gap)
  assert.ok(gap>10)
  await finger('Start',await point())
  for(let i=1;gap>2&&i<=18;i++){
    await p.clock.runFor(gap>18?355:110)
    gap=await observe(i)
    console.log('Foam gap',gap)
  }
  await finger('End')
  await p.clock.resume()
  await delay(455)
  const note=await root.innerText()
  console.log(note.replaceAll('\n',' | '))
  assert.match(note,/In the gold/)
  assert.deepEqual(await read(),done)
}
try{
  await p.goto(base+'#across-the-ocean',{waitUntil:'domcontentloaded'})
  await waitFor('pack')
  await tap('pick0 pick2 send open pick0 pour')
  await waitFor('pour')
  assert.equal(await root.getAttribute('data-render'),FLAT?'still':'three')
  await idle()
  await shot('ready')
  const original=await read()
  assert.equal(original.level,0)
  assert.equal(target(original).aim,50)
  assert.equal(await control('serve').isEnabled(),false)
  if(!QUICK){
    // Pull off the canvas. A platform touch cancellation must close the
    // bottle, persist the actual volume reached and return to idle.
    await finger('Start',await point())
    await volume(4)
    assert.equal(await control('serve').isEnabled(),false)
    await finger('Move',await point(true))
    await finger('Cancel')
    await control('serve').waitFor()
    const partial=await read()
    assert.ok(partial.level>0)
    await idle()
    assert.deepEqual(await read(),partial)
    console.log('Cancelled touch settled',partial.level)
    await p.reload({waitUntil:'domcontentloaded'})
    await waitFor('pour')
    assert.deepEqual(await read(),partial)
    await tap('empty change pick2 pour')
    const alternative=await read()
    assert.notEqual(target(alternative).aim,50)
    await p.setViewportSize({width:844,height:390})
    await idle()
    await shot('wide')
    await finger('Start',await point(true))
    await volume(18)
    await shot('flow')
    await volume(100)
    await finger('End')
    const over=await read()
    assert.equal(over.level,100)
    await tap('serve')
    await waitFor('finish')
    assert.ok(!(await read()).won)
    await idle()
    await shot('over')
    await tap('retry')
    assert.equal((await read()).level,0)
    const n=Math.round(target(alternative).aim/5)
    for(let i=0;i<n;i++)await tap('more')
    await tap('serve')
    assert.ok((await read()).won)
    console.log('Other bottle',target(alternative).aim,'ml. Overfill missed. Retry with',n*5,'ml won')
    await tap('retry change pick0 pour')
    await p.setViewportSize({width:390,height:844})
    await idle()
  }
  // The same case, this time by eye at the first brass band.
  await finger('Start',await point())
  await volume(49)
  await finger('End')
  const stopped=await read()
  await idle()
  assert.deepEqual(await read(),stopped)
  assert.ok(score(stopped).glass,'Stopped outside the visible band at '+stopped.level)
  await shot('winner')
  await tap('serve')
  await waitFor('finish')
  const done=await read()
  assert.equal(done.level,stopped.level)
  assert.equal(done.won,true)
  await idle()
  await shot('done')
  if(EYE)await byEye(done)
  assert.deepEqual(errors,[])
  console.log(FLAT?'Fallback':'WebGL','glass touch, gold band at',done.level,'ml, serve, fit and idle passed')
}catch(e){
  console.log((await root.innerText({timeout:1000}).catch(()=>'')),errors)
  await shot('error');throw e
}finally{await browser.close()}
