// Replay actual production gestures with an isolated local origin. Includes
// free look, walking, cask inspection, both guests and another vintage.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {lostKey,readLost,recipe,taste} from './lost-blend.js'
const {BUILD='dist',RUN='',FLAT,SKIP_GLASS}=process.env
const dir='scratch/v42/controls'+RUN
mkdirSync(dir,{recursive:true})
const origin='https://coolship.test'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[]
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
  timezoneId:'America/New_York',reducedMotion:FLAT?'reduce':'no-preference'})
const room=p.locator('#lost-blend')
const cdp=await p.context().newCDPSession(p)
const phase=ph=>p.locator('#lost-blend[data-phase="'+ph+'"]').waitFor()
const btn=a=>room.locator('[data-lost="'+a+'"]')
const tap=async a=>btn(a).tap({timeout:90000})
const shot=async tag=>p.screenshot({path:dir+'/'+tag+'.jpg',quality:91})
const current=async()=>readLost(await p.evaluate(k=>localStorage.getItem(k),lostKey))
const bounds=async()=>room.locator('.lb-view').boundingBox()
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
      if(this.canvas.closest?.('#lost-blend'))window.shots++
      return draw.apply(this,args)
    }
  }
})
const shots=()=>p.evaluate(()=>window.shots)
async function idle(){
  await sleep(1700)
  const count=await shots()
  await sleep(450)
  assert.equal(await shots(),count,'Idle draw calls')
}
async function aim(x,y,dx,dy,ms=50,cancel=false){
  const b=await bounds(),X=b.x+x*b.width,Y=b.y+y*b.height
  await touch('Start',X,Y)
  for(let u=1;u<=3;u++)await touch('Move',X+dx*u/3,Y+dy*u/3)
  await sleep(ms)
  await touch(cancel?'Cancel':'End')
}
async function blend(r,target,physical=false){
  const baseYoung=r.casks[r.base].age===1
  const a=baseYoung?(target-10)/20:(90-target)/20
  for(let i=0;i<4;i++){
    if(physical&&!FLAT&&!SKIP_GLASS&&i===0&&a>0){
      const b=await bounds()
      const u=Math.min(b.width/4.56,b.height/3.91)
      await p.touchscreen.tap(b.x+b.width/2+u*1.03,b.y+b.height/2+u*.66)
      assert.equal((await current()).pours[0],0,'Tap the left sample')
    }else await tap(i<a?'a':'b')
    if(i===0)await shot('pour')
  }
  assert.equal(taste(await current()).bright,target)
}
try{
  await p.goto(origin+'/#lost-blend')
  await phase('search')
  assert.equal(await room.getAttribute('data-render'),FLAT?'still':'three')
  const g=await current(),r=recipe(g)
  await idle()
  await shot('start')
  console.log('Opened',g.name,g.seed,'base',r.casks[g.index].number,'lost',r.casks[r.lost].number)
  await tap('audio')
  await aim(.42,.5,83,18)
  assert.equal((await current()).marks,1<<r.base)
  const b=await bounds()
  await p.touchscreen.tap(b.x+b.width*.5,b.y+b.height*.5)
  assert.equal((await current()).knocks,1<<r.base)
  await tap('sample')
  await shot('first')
  if(!FLAT){
    const count=await shots()
    await aim(.045,.145,130,0)
    await aim(46/b.width,1-46/b.height,31,-8,510,true)
    assert.ok(await shots()>count)
    await shot('walk')
    await idle()
  }
  await tap('go'+r.lost)
  await sleep(950)
  await tap('read')
  await tap('knock')
  await shot('clue')
  await tap('sample')
  assert.deepEqual((await current()).samples,[r.base,r.lost])
  await tap('bench')
  await phase('bench')
  assert.equal(await room.getAttribute('data-render'),FLAT?'still':'three')
  await shot('bench')
  await blend(r,r.target,true)
  await idle()
  await shot('full')
  const saved=await current()
  await p.setViewportSize({width:844,height:390})
  await p.reload()
  await phase('bench')
  assert.deepEqual(await current(),saved)
  await shot('wide')
  await tap('serve')
  await phase('result')
  assert.ok(taste(await current()).remembered)
  await shot('jeanne')
  console.log('Lamp, knock, draw, serve Jeanne, rotation, reload')
  await tap('history')
  await phase('search')
  assert.equal((await current()).choice,'give')
  await tap('sample')
  await shot('memory')
  await tap('go'+r.lost)
  await tap('sample')
  await tap('bench')
  await blend(r,r.target)
  await tap((r.friend>r.target)===(r.casks[r.base].age===1)?'a':'b')
  await tap('search')
  await phase('search')
  await tap('bench')
  await tap('serve')
  await phase('result')
  assert.ok(taste(await current()).friend)
  assert.equal((await current()).guests,3)
  await idle()
  await shot('elise')
  console.log('Same casks, different history, shift one measure, serve Élise')
  await tap('vintage')
  await phase('search')
  assert.notEqual((await current()).seed,g.seed)
  await p.setViewportSize({width:1440,height:900})
  await sleep(1200)
  await shot('desktop')
  await tap('exit')
  await p.locator('#bottling-night[open]').waitFor()
  assert.deepEqual(errors,[])
  console.log('Fresh row, exit to Bottling Night, idle draw and error checks passed')
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
