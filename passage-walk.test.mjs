// Replay the walk from the current production files in a disposable
// Chromium phone profile. All URLs resolve locally. FLAT=1 forces the CPU
// painter, REDUCE=1 disables animated shortcuts. Set PATHS=1 for paths only.
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {walkable,passagePath} from './frost-stage.js'
import {frostKey} from './frost.js'
import {timberKey,readTimber} from './timber.js'

const targets=[[0,3.36],[-1.47,-1.72],[1.47,-1.72],[2.63,.06],[-2.76,-.15],[.25,2.44],
  [0,5.24],[1.25,6.95],[-1.25,6.95],[-5.29,6.6]].map(([x,z])=>({x,z}))
// The only ways between rooms are the two thresholds in succession.
const zone=(x,z)=>x<=-4.24?2:z>=4.26?1:0
function check(a,b){
  const path=passagePath(a,b)
  assert(path.length>1)
  assert.equal(path.at(-1),b)
  let inside=zone(a.x,a.z),cross=0
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i]
    for(let j=1;j<=128;j++){
      const x=p.x+(q.x-p.x)*j/128,z=p.z+(q.z-p.z)*j/128
      if(!walkable(x,z))throw new Error(JSON.stringify({path,x,z}))
      const next=zone(x,z)
      if(next!==inside){
        assert.equal(Math.abs(next-inside),1)
        if(next===2||inside===2)assert(z>5.72&&z<7.48)
        else assert(Math.abs(x)<.95)
        inside=next
        cross++
      }
    }
  }
  assert.equal(cross,Math.abs(zone(a.x,a.z)-zone(b.x,b.z)))
}
for(const a of targets)for(const b of targets)check(a,b)
if(process.env.PATHS){
  let n=0
  for(let x=-7.49;x<3.87;x+=.12)for(let z=-3.57;z<10.4;z+=.12){
    if(walkable(x,z))for(const b of targets){check({x,z},b);n++}
  }
  console.log(targets.length**2,'preset arrivals and',n,'arbitrary routes passed. 128 samples per segment.')
  process.exit(0)
}

const {BUILD='dist',RUN='',FLAT,REDUCE}=process.env
const dir='scratch/v53/walk'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
  deviceScaleFactor:1,reducedMotion:REDUCE?'reduce':'no-preference'})
const base='https://coolship.test/'
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  assert.equal(u.origin+'/',base)
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const cdp=await p.context().newCDPSession(p)
const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y}]})
const tick=async(ms=80)=>p.clock.fastForward(ms)
const steps=async n=>{for(let i=0;i<n;i++)await tick(65)}
const d=p.locator('#frost[open]'),canvas=d.locator('.fe-view > canvas')
const pad=d.locator('.fr-pad'),button=id=>d.locator('[data-frost="'+id+'"]:visible').last()
const tap=async id=>{await button(id).tap({timeout:15000});await tick(2450);await tick()}
const read=k=>p.evaluate(key=>localStorage.getItem(key),k)
const glass=async()=>readTimber(await read(timberKey))
async function shot(name){
  await tick()
  assert.deepEqual(await d.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),[0,0],name+' layout')
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
  console.log(name,(await d.innerText()).replaceAll('\n',' ').slice(0,128))
}
const place=async inside=>{
  assert.equal(await d.getAttribute('data-inside'),String(inside))
  assert.equal(new URL(p.url()).hash,inside?'#behind-the-barn':'#first-frost')
}
const drag=async(dx,dy=0)=>{
  const r=await canvas.boundingBox(),x=r.x+r.width*.5-dx*.5,y=r.y+r.height*.5
  await finger('Start',x,y)
  await finger('Move',x+dx,y+dy)
  await tick()
  await finger('End')
  await tick()
}
const turnBack=async()=>{
  const {width,height}=await canvas.boundingBox()
  const distance=Math.max(width,height)*Math.PI/2.71
  const n=Math.ceil(distance/(width*.75))
  for(let i=0;i<n;i++)await drag(distance/n)
}
async function key(k,n){
  await p.keyboard.down(k);await steps(n);await p.keyboard.up(k);await tick()
}
async function walk(n,dir){
  const r=await pad.boundingBox()
  await finger('Start',r.x+r.width/2,r.y+r.height/2-26*dir)
  await steps(n)
  await finger('End');await tick()
}
async function spigot(i,style='tap'){
  const r=await canvas.boundingBox(),f=Math.min(r.width/1.36,r.height/.91)
  const x=r.x+r.width/2+(i?1:-1)*.335*f,y=r.y+r.height/2+f*.079
  await finger('Start',x,y)
  await tick(style==='tap'?35:315)
  if(style==='drag'){
    await finger('Move',x+47,y);await tick()
    await finger('Move',x,y);await tick()
  }
  await finger(style==='cancel'?'Cancel':'End');await tick(2220);await tick()
}
async function wide(){
  if(await button('wide').count())await tap('wide')
}
async function ready(){
  await canvas.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await tick(2400);await tick()
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
}
try{
  p.setDefaultTimeout(60000)
  const now=Date.parse('2027-01-17T11:00:00Z')
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
  await p.goto(base+'#first-frost',{waitUntil:'domcontentloaded'})
  await ready()
  await tap('share');await tap('wait')
  const frost=await read(frostKey)
  assert.equal(JSON.parse(frost).turn,1)
  await place(false);await shot('01-barn')
  const same=await canvas.elementHandle()
  await turnBack()
  await shot('02-door')
  // Walking into solid timber beside the open door may not change rooms.
  await key('d',8);await key('w',7)
  await place(false)
  await key('a',8)
  await walk(9,1)
  await place(true);await shot('03-enter')
  assert(await same.evaluate(c=>c.isConnected))
  assert.equal(await read(frostKey),frost)
  await turnBack()
  const r=await canvas.boundingBox()
  await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
  await tick(2300);await tick()
  await place(false)
  assert.equal(await read(frostKey),frost)
  if(REDUCE)await tap('cellar')
  else{
    await button('cellar').tap()
    await tick(755)
    await shot('03b-entrance')
    await place(false)
    const rect=await canvas.boundingBox()
    // Give the physical plaque a tap before the crossing completes.
    const f=Math.min(rect.width/1.36,rect.height/.91)
    await p.touchscreen.tap(rect.x+rect.width*.5,rect.y+rect.height*.5-f*.56)
    await tick(2400);await tick()
  }
  await place(true)
  assert(await same.evaluate(c=>c.isConnected))
  const before=await read(timberKey)
  await spigot(0,'drag')
  assert.equal(await read(timberKey),before)
  await spigot(1,'cancel')
  assert.equal(await read(timberKey),before)
  await shot('04-overview')
  await spigot(0,'hold')
  assert.deepEqual((await glass()).seen,[0])
  await shot('05-first')
  await p.reload({waitUntil:'domcontentloaded'});await ready()
  await place(true)
  assert.deepEqual((await glass()).seen,[0])
  await p.setViewportSize({width:844,height:390})
  await tick();await tick();await shot('06-landscape')
  await spigot(1)
  assert.deepEqual((await glass()).seen,[0,1])
  assert.equal((await glass()).mode,'teach')
  await p.setViewportSize({width:390,height:844})
  await tick();await tick()
  await tap('teachA');await wide()
  await spigot(0)
  assert.deepEqual((await glass()).pours,[0])
  await wide();await spigot(1)
  assert.deepEqual((await glass()).pours,[0,1])
  await shot('07-mix')
  const held=await read(timberKey)
  await tap('barn')
  await place(false)
  assert.equal(await read(frostKey),frost)
  await key('s',9)
  await place(true)
  assert.equal(await read(timberKey),held)
  await key('w',9)
  await place(false)
  await shot('08-return')
  assert.equal(await read(frostKey),frost)
  const frame=await canvas.boundingBox(),f=Math.min(frame.width/1.36,frame.height/.91)
  const left=async()=>{
    await p.touchscreen.tap(frame.x+frame.width/2-1.47*f/7.3,frame.y+frame.height/2-.21*f)
    await tick(720)
  }
  await left()
  assert.equal(JSON.parse(await read(frostKey)).left,false)
  await left()
  assert.equal(await read(frostKey),frost)
  // Margot's crate straddles the X coordinate of the taproom threshold.
  // The new west wing must leave the old barn's interactions reachable.
  await p.touchscreen.tap(frame.x+frame.width/2-.46*f,frame.y+frame.height/2-.05*f)
  await tick(1450)
  assert.equal(await d.getAttribute('data-mode'),'crate')
  await tap('back')
  assert.equal(await read(frostKey),frost)
  await tap('exit')
  assert.equal(await d.count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS',FLAT?'CPU':'Three.js',REDUCE?'reduced':'motion',
    'manual passage both ways, wall collision, door, taps and holds, cancelled gestures, blend, reload, rotation and active watch')
}catch(e){
  console.log('Errors',errors,'url',p.url(),'state',await d.innerText({timeout:1400}).catch(()=>''));throw e
}finally{await browser.close()}
