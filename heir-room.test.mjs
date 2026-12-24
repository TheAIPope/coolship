// Scripted touch play with a controlled local clock, across page loads.
process.env.TZ="America/New_York"
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame,advance,harvest} from "./sim.js"
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/v27/lesson'+(flat?'-flat':'')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},timezoneId:'America/New_York',reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,460))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.log(errors.at(-1))}})
p.setDefaultTimeout(flat?18000:90000)
const portable=!!process.env.PORTABLE
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.origin!==base.slice(0,-1)||!/^[a-zA-Z0-9_.\/-]*$/.test(u.pathname))return r.abort()
 if(portable&&u.pathname!=='/')return r.abort()
 return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
const farm=newGame(1903)
import {bookFruit} from './orchard-promise.js'
import {remembered} from './bottle-trial.js'
import {demoBottle} from './pair-table.js'
import {beginNight,layDown} from './night-watch.js'
for(let i=1;i<=5;i++){advance(farm);if(i===2)harvest(farm,2)}
farm.barrels[3].name='The Sparrow & <Deux>'
bookFruit(farm,remembered(demoBottle()),4)
const start=new Date('2026-12-19T23:14:00-05:00')
await p.clock.setFixedTime(start)
const old=demoBottle();delete old.origin;delete old.profile
const locked=beginNight(farm.barrels[0],112,+start-60000)
layDown(locked,1,+start-58000)
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
const empty=!!process.env.EMPTY
const saves=empty?{}:{[farmKey]:{game:farm,moving:!flat},[storyKey]:{s:{...farm,cash:11},protected:true},
 [bookKey]:{rev:72,shelf:[old],active:locked,count:1}}
await p.addInitScript(s=>{
  if(!localStorage.getItem('coolship-v1'))for(const [k,v] of Object.entries(s))localStorage.setItem(k,JSON.stringify(v))
  if(window.WebGL2RenderingContext){
    const gl=WebGL2RenderingContext.prototype
    const old=gl.drawElements
    window.draws=0
    gl.drawElements=function(...a){window.draws++;return old.apply(this,a)}
  }
},saves)
const raw=k=>p.evaluate(k=>localStorage.getItem(k),k)
const same=async()=>{
 if(empty)for(const k of [farmKey,storyKey,bookKey])assert.equal(await raw(k),null)
 for(const [k,v] of Object.entries(saves))assert.equal(await raw(k),JSON.stringify(v),k+' changed')}
const dialog=p.locator('#signature-room[open]')
const view=name=>p.locator('#signature-room[open][data-view="'+name+'"]').waitFor()
const action=id=>dialog.locator('[data-sig="'+id+'"]')
const tap=async(id,next)=>{
  await action(id).last().tap()
  if(next)await view(next)
}
const shot=async name=>{
  await p.waitForTimeout(await action("sign").isVisible()?850:flat?105:420)
  const shape=await dialog.evaluate(el=>{
    const box=el.querySelector('.sg-art').getBoundingClientRect()
    const panel=el.querySelector('.sg-panel')
    return {canvas:[box.width,box.height].map(Math.round),v:el.scrollHeight-el.clientHeight+panel.scrollHeight-panel.clientHeight,h:el.scrollWidth-el.clientWidth+panel.scrollWidth-panel.clientWidth}
  })
  console.log(name,JSON.stringify(shape))
  assert.equal(shape.h,0)
  assert.equal(shape.v,0,'Hidden controls at '+name)
  if(!await dialog.locator('.sg-keepsake').count())assert.ok(shape.canvas[1]>=80)
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:90})
}
const art=dialog.locator('.sg-art')
const pours=seq=>seq.reduce((after,k)=>after.then(()=>tap('pour-'+k)),Promise.resolve())
const startVisit=async()=>{
  await p.goto(base+'#second-signature')
  await view('letter')
  await p.evaluate(()=>document.fonts.ready)
}
const result=async success=>{
  await tap('sign','waiting')
  await tap('skip','ready')
  await tap('taste','done')
  assert.match(await dialog.innerText(),success?/Promise kept/i:/different finish/i)
}
try{
  await startVisit()
  await shot('01')
  await same()
  if(!flat)assert.ok(await art.evaluate(e=>!!e.getContext('webgl2')&&window.draws>0))
  await tap('heir-1','goal')
  await tap('letter','letter')
  await tap('heir-2','goal')
  await shot('02')
  await tap('twist','mix')
  await shot('03')
  await tap('help')
  await shot('04')
  const box=await art.boundingBox()
  await p.mouse.move(box.x+75,box.y+88)
  await p.mouse.down()
  await p.mouse.move(box.x+100,box.y+100,{steps:4})
  await p.mouse.up()
  assert.equal(await dialog.locator('.sg-pip.sg-side0').count(),0,'drag must not pour')
  const sample=async ratio=>{const {width,height}=await art.boundingBox();await art.tap({position:{x:width*ratio,y:height*.54}})}
  await sample(.2)
  assert.equal(await dialog.locator('.sg-pip.sg-side0').count(),1)
  await tap('clear')
  await pours([0,1,0])
  await shot('05')
  await tap('undo')
  await pours([0,1])
  await tap('swap-1')
  assert.match(await dialog.innerText(),/Below target/)
  await tap('swap-1')
  assert.match(await dialog.innerText(),/On the mark/)
  await shot('06')
  await tap('sign','waiting')
  await same()
  await shot('07')
  await tap('recipe')
  assert.match(await dialog.locator('.sg-keepsake').innerText(),/Last Leaves/)
  await p.keyboard.press('Escape')
  await view('waiting')
  await tap('skip','ready')
  await shot('08')
  await sample(.5)
  await view('done')
  await shot('09')
  await tap('recipe')
  assert.match(await dialog.locator('.sg-keepsake').innerText(),/Marie/)
  assert.match(await dialog.locator('.sg-keepsake').innerText(),/Henri/)
  await shot('label')
  await tap('recipe')
  assert.match(await dialog.innerText(),/Promise kept/i)
  await tap('compare')
  await shot('10')
  assert.match(await dialog.innerText(),/Henri’s glass/)
  await tap('retry','goal')
  await tap('twist')
  await pours([0,0,0,0])
  await result(false)
  await shot('11')
  await tap('compare')
  await shot('12')
  await tap('retry','goal')
  await tap('letter','letter')
  await tap('heir-1','goal')
  await tap('echo','mix')
  await pours([0,0,0,0])
  await result(true)
  assert.match(await dialog.innerText(),/Émile/)
  await same()
  if(flat){
    for(const [width,height] of [[320,568],[568,320],[844,390]]){
      await p.setViewportSize({width,height})
      await p.reload()
      await view('letter')
      await shot(width+'a')
      await tap('heir-2','goal')
      await shot(width+'b')
      await tap('twist','mix')
      await shot(width+'c')
      await pours([1,1,1,0])
      await shot(width+'d')
      await tap('sign','waiting')
      await shot(width+'e')
      await tap('skip','ready')
      await tap('taste','done')
      await tap('compare')
      await shot(width+'f')
      await tap('recipe')
      await shot(width+'g')
      await tap('recipe')
    }
  }
  await tap('close')
  await dialog.waitFor({state:'hidden'})
  await same()
  assert.deepEqual(errors,[])
  console.log('Second signature passed',flat?'fallback':'WebGL',empty?'new':'old saves',portable?'portable':'production')
}catch(e){
  console.log(await p.locator('body').innerText().then(t=>t.slice(-590)))
  await p.screenshot({path:dir+'/error.jpg'})
  throw e
}finally{await b.close()}
