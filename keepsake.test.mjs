// Walk the actual built game. Use the world positions of the bow and teeth,
// not the centre of the DOM glint, to reproduce tapping the brass itself.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,MathUtils} from 'three'
import {lastBottle} from './promise.js'
import {newGame} from './sim.js'
const base='https://coolship.test/',dir='scratch/key-playtest'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
p.setDefaultTimeout(150000)
await p.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.origin!==base.slice(0,-1)||!/^[a-zA-Z0-9_.\/-]*$/.test(url.pathname))return r.abort()
  return r.fulfill({path:(process.env.BUILD||'dist')+'/'+(url.pathname.slice(1)||'index.html')})
})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
const shot=label=>p.screenshot({path:dir+'/'+label+'.jpg',quality:85})
const action=id=>p.locator('[data-a="'+id+'"]:visible').last().tap()
const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const key='coolship-last-bottle-1',slot='coolship-v1'
const pose=[-1.94,9.45,Math.PI,0]
function metal(x,y){
  const {width:w,height:h}=p.viewportSize()
  const c=new PerspectiveCamera(w<h?80:63,w/h,.06,52)
  c.position.set(pose[0],2.14-.64*MathUtils.smoothstep(pose[1],7.15,11.4),pose[1])
  c.rotation.y=pose[2]
  c.updateMatrixWorld()
  const spot=new Vector3(x,y,0).applyAxisAngle(new Vector3(0,0,1),.12).add(new Vector3(-1.94,1.84,10.67)).project(c)
  return [Math.round(w*(1+spot.x)/2),Math.round(h*(1-spot.y)/2)]
}
const run=lastBottle(927,0)
run.position={room:0,pose}
run.step='search'
const farm={game:newGame(635),moving:false}
await p.addInitScript(({key,run,slot,farm})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(run))
  if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify(farm))
},{key,run,slot,farm})
const glint=p.locator('.glint.near[data-a="relic:0"]')
const teaser=async coords=>{
  const hit=await p.evaluate(([x,y])=>{
    // The hint is intentionally short lived. Catch it when it appears, even
    // when the next software-rendered frame arrives after the toast expires.
    const n=document.querySelector('#notice')
    window.seenHint=null
    const changes=new MutationObserver(()=>{
      if(n.classList.contains('active')){
        window.seenHint=n.innerText
        changes.disconnect()
      }
    })
    changes.observe(n,{attributes:true,childList:true})
    return document.elementFromPoint(x,y)?.closest('button')?.dataset.a
  },coords)
  assert.equal(hit,'relic:0','brass not tappable at '+coords)
  await p.touchscreen.tap(...coords)
  await p.waitForFunction(()=>window.seenHint,{},{timeout:15000})
  const words=await p.evaluate(()=>window.seenHint)
  console.log('Tap',coords,words)
  assert.match(words,/brass key.*after the fair/i)
  assert.doesNotMatch(words,/window|lamp|paper|Vigil/)
  assert.deepEqual((await read(key)).s,run.s)
  assert.deepEqual(await read(slot),farm)
}
try{
  await p.goto(base+'#last-bottle',{waitUntil:'commit'})
  await p.waitForFunction(()=>document.fonts.status==='loaded'&&document.querySelector('#scene.ready'))
  await glint.waitFor()
  console.log('Guided walk ready')
  await teaser(metal(.05,-.244))
  await shot('early')
  await p.locator('#notice.active').waitFor({state:'hidden'})
  await teaser(metal(0,.146))
  assert.equal((await read(key)).step,'search')
  await p.setViewportSize({width:844,height:390})
  await p.locator('#notice.active').waitFor({state:'hidden'})
  await glint.waitFor()
  await teaser(metal(.05,-.244))
  await shot('landscape')
  await p.locator('#notice.active').waitFor({state:'hidden'})
  await p.mouse.move(...metal(0,.146))
  await p.mouse.down()
  await p.mouse.move(675,188,{steps:4})
  await p.mouse.up()
  await glint.waitFor({state:'hidden'})
  assert.equal(await p.locator('#notice.active').count(),0,'looking around opened the key')
  console.log('Cord, bow, teeth and drag in the guided chapter')

  const leave=async()=>{
    await p.goto(base+'#brewery')
    await p.locator('body:not(.legacy):not(.pouring)').waitFor({state:'attached'})
  }
  await leave()
  await p.evaluate(k=>{
    const r=JSON.parse(localStorage.getItem(k))
    r.position={room:0,pose:[-1.94,9.45,Math.PI,0]}
    r.step='wind'
    r.recipe=0
    r.night={start:Date.now(),name:'Meadow Gold'}
    localStorage.setItem(k,JSON.stringify(r))
  },key)
  await p.goto(base+'#last-bottle')
  await p.locator('.transfer').waitFor()
  await glint.waitFor()
  await teaser(metal(0,.146))
  await shot('during-fill')
  console.log('Inspecting during the fill leaves the campaign untouched')

  await leave()
  await p.setViewportSize({width:390,height:844})
  await action('walk')
  await p.locator('body.walking[data-room=cellar]').waitFor({state:'attached'})
  await p.mouse.move(85,450)
  await p.mouse.down()
  await p.mouse.move(317,450,{steps:3})
  await p.mouse.up()
  const far=p.locator('.glint.distant[data-a="relic:0"]')
  await far.waitFor()
  await shot('far')
  await far.tap()
  await glint.waitFor()
  await p.waitForTimeout(350)
  await shot('found')
  await glint.tap()
  await p.locator('dialog[open] blockquote').waitFor()
  assert.match(await p.locator('dialog blockquote').innerText(),/lamp in the window/)
  const saved=await read(slot)
  assert.deepEqual(saved.game.keepsakes,{cellar:0})
  await action('close')
  await p.locator('.glint[aria-label*="Read again"]').waitFor()
  await shot('reread')
  await glint.click()
  await p.locator('dialog[open] blockquote').waitFor()
  assert.deepEqual(await read(slot),saved,'rereading charged a second discovery')
  console.log('Free play reveals the memory once, then allows rereading')
  await action('close')
  await p.goto(base+'#cellar-key')
  await glint.waitFor()
  assert.deepEqual(await read(slot),saved,'the shortcut changed progress')
  await glint.tap()
  await p.locator('dialog[open] blockquote').waitFor()
  assert.deepEqual(await read(slot),saved,'rereading from the shortcut changed progress')
  console.log('The key shortcut opens a walk and preserves the original discovery')
  assert.deepEqual(errors,[])
}catch(e){
  await shot('failure')
  console.log(errors)
  throw e
}finally{await b.close()}
