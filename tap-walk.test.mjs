// Touch replay of a first visit from the production bundle. All requests
// resolve from disk, and the session and clock are disposable.
// FLAT=1 exercises the fallback. REDUCE=1 disables camera shortcuts' motion.
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {timberKey,timberDawnKey} from './timber.js'
import {frostKey,frostDawnKey} from './frost.js'
import {tapKey,readTap} from './tap.js'

const {BUILD='dist',RUN='',FLAT,REDUCE}=process.env
const dir='scratch/v53/tapwalk'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
  deviceScaleFactor:1,reducedMotion:REDUCE?'reduce':'no-preference'})
const base='https://coolship.test/',errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  assert.equal(u.origin+'/',base)
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const cdp=await p.context().newCDPSession(p)
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y}]})
const tick=async(ms=80)=>p.clock.fastForward(ms)
const steps=async n=>{for(let i=0;i<n;i++)await tick(65)}
const d=p.locator('#frost[open]'),canvas=d.locator('.fe-view > canvas')
const pad=d.locator('.fr-pad'),button=id=>d.locator('[data-frost="'+id+'"]:visible').last()
const tap=async id=>{await button(id).tap({timeout:12000});await tick(2400);await tick()}
const read=k=>p.evaluate(key=>localStorage.getItem(key),k)
const previous=()=>Promise.all([frostKey,frostDawnKey,timberKey,timberDawnKey].map(read))
let same
const place=async inside=>{
  assert.equal(await d.getAttribute('data-inside'),String(inside))
  assert.equal(new URL(p.url()).hash,inside==='taproom'?'#open-house':inside?'#behind-the-barn':'#first-frost')
  assert(await same.evaluate(c=>c.isConnected))
}
async function shot(name){
  await tick()
  assert.deepEqual(await d.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),[0,0],name+' layout')
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
  console.log(name,(await d.innerText()).replaceAll('\n',' ').slice(0,122))
}
async function turn(radians){
  const r=await canvas.boundingBox(),dx=Math.max(r.width,r.height)*radians/2.71
  const n=Math.ceil(Math.abs(dx)/(r.width*.68))
  for(let i=0;i<n;i++){
    const x=r.x+r.width/2-dx/(2*n),y=r.y+r.height/2
    await touch('Start',x,y)
    await touch('Move',x+dx/n,y)
    await tick()
    await touch('End');await tick()
  }
}
async function startWalk(side=0,fore=1){
  const r=await pad.boundingBox()
  await touch('Start',r.x+r.width/2+26*side,r.y+r.height/2-26*fore)
}
async function walk(n,side=0,fore=1){
  await startWalk(side,fore);await steps(n)
  await touch('End');await tick()
}
// Aiming at props from a known position. Scale to the same field of view
// as the player, without reaching into the scene or dispatching game calls.
async function aim(side=0,up=0){
  const r=await canvas.boundingBox(),f=Math.min(r.width/1.36,r.height/.91)
  await p.touchscreen.tap(r.x+r.width/2+f*side,r.y+r.height/2-f*up)
  await tick()
}
async function ready(){
  await canvas.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await tick(2400);await tick()
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  same=await canvas.elementHandle()
}
try{
  p.setDefaultTimeout(60000)
  const now=Date.parse('2027-01-17T11:00:00Z')
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
  await p.goto(base+'#first-frost',{waitUntil:'domcontentloaded'})
  await ready()
  await tap('share');await tap('wait')
  await tap('cellar')
  await tap('a')
  const held=await previous()
  assert.equal(JSON.parse(held[0]).turn,1)
  assert.deepEqual(JSON.parse(held[2]).seen,[0])
  await place(true);await shot('01-cellar')
  // Try to walk through the wall first, then find the opening.
  await walk(27,1,0)
  await place(true)
  await tap('barn');await place(false)
  await tap('cellar');await place(true)
  await walk(7);await turn(-Math.PI/2)
  await shot('02-door')
  await startWalk()
  await steps(22);await place(true);await shot('03-sill')
  await steps(2);await place('taproom');await shot('04-enter')
  await steps(4);await touch('End')
  await shot('05-taproom')
  await turn(Math.PI)
  await shot('06-return')
  await walk(29);await place(true)
  await turn(Math.PI)
  await shot('07-sign')
  await aim(0,.485);await tick(2400)
  await place('taproom')
  await turn(Math.PI)
  await aim();await tick(2400)
  await place(true)
  assert.deepEqual(await previous(),held)
  await button('pubDoor').tap()
  if(!REDUCE){
    await tick(760);await shot('08-shortcut')
    await tick(348);await shot('09-pass')
  }
  await tick(2400);await place('taproom')
  await shot('10-bar')
  // The visitor door is also the departure board. Open it and return to
  // the bar without advancing an order or disturbing the earlier trials.
  await turn(-Math.PI/2)
  await shot('10b-ferry')
  await aim(-.30,.05);await tick()
  assert.equal(await d.getAttribute('data-mode'),'schedule')
  await shot('10c-departures')
  await tap('resume')
  await turn(Math.PI/2)
  await p.setViewportSize({width:844,height:390})
  await tick();await tick();await shot('11-landscape')
  await p.reload({waitUntil:'domcontentloaded'});await ready()
  await place('taproom')
  await p.setViewportSize({width:390,height:844});await tick();await tick()
  await shot('12-resume')
  await button('pubDoor').tap()
  if(!REDUCE){
    await tick(749);await shot('13-back')
    await tick(409);await shot('14-back-sill')
  }
  await tick(2400);await place(true)
  await shot('15-cellar')
  assert.deepEqual(await previous(),held)
  await tap('pubDoor');await place('taproom')
  await serve()
  await tap('ferry')
  await button('jo').tap();await tick(550)
  await shot('18-timed')
  await tap('pubDoor');await place(true)
  const paused=await read(tapKey)
  assert(readTap(paused).left>0)
  await tick(60000)
  await tap('pubDoor');await place('taproom')
  await shot('19-paused')
  assert.equal(await d.getAttribute('data-mode'),'pause')
  assert.equal(await read(tapKey),paused)
  await tap('pubDoor');await place(true)
  await tap('barn');await place(false)
  assert.deepEqual(await previous(),held)
  await tap('exit')
  assert.deepEqual(errors,[])
  console.log('PASS',FLAT?'CPU':'Three.js',REDUCE?'reduced':'motion',
    'wall, continuous walk both ways, both physical doors, same canvas, shortcuts, reload, rotation and active watch + cellar trial')
}catch(e){
  console.log('Errors',errors,'url',p.url(),'state',await d.innerText({timeout:1400}).catch(()=>''));throw e
}finally{await browser.close()}
async function serve(){
  const pour=async()=>readTap(await read(tapKey))
  await tap('uncork')
  assert.equal((await pour()).mode,'serve')
  for(const [i,side,n] of [[0,-1,2],[1,1,4],[2,-1,4]]){
    for(let j=1;j<=n;j++){
      // Include a tap on the wax cap and one on the label.
      await aim(.177*side,j===1?.225:.06)
      const state=await pour()
      assert.equal(state.level,j*20)
      assert.equal(state.beer,Number(side>0))
    }
    await shot('16-glass'+i)
    // Two clipped tickets and the actual centre glass.
    await aim((i-1)*.364,i===1?.035:-.169)
    assert.equal((await pour()).served[i],1)
  }
  assert.equal((await pour()).mode,'bottle')
  await shot('17-last-bottle')
  console.log('PASS both 3D bottles and all three guests served directly in the scene')
}
