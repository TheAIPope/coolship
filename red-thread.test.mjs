// Scripted touch play with a controlled local clock, across page loads.
process.env.TZ="America/New_York"
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame,advance,harvest} from "./sim.js"
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/thread25'+(flat?'-flat':'')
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
const read=async k=>JSON.parse(await raw(k))
const put=(k,v)=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[k,v])
const same=async()=>{
 if(empty)for(const k of [farmKey,storyKey,bookKey])assert.equal(await raw(k),null)
 for(const [k,v] of Object.entries(saves))assert.equal(await raw(k),JSON.stringify(v),k+' changed')}
const loc=(id,kind='a')=>p.locator('[data-'+kind+'="'+id+'"]:visible').last()
const app=id=>loc(id).tap()
const little=id=>loc(id,'little').tap()
const lea=id=>little('lea:'+id)
const tag=()=>p.locator('#oak-tag')
const modal=()=>p.locator('#panel[open]')
const tagState=async phase=>{
 await p.locator('#oak-tag[data-phase="'+phase+'"]').waitFor()
 await p.waitForTimeout(flat?60:530)
 const r=await tag().boundingBox(),{width,height}=p.viewportSize()
 assert.ok(r&&r.width>43&&r.x+r.width/2>0&&r.x+r.width/2<width&&r.y+r.height/2>0&&r.y+r.height/2<height,'position '+JSON.stringify(r))
}
const shot=async n=>{
 await p.waitForTimeout(flat?85:440)
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('dialog[open]')].flatMap(e=>e.getAnimations().map(a=>a.finished.catch(()=>{})))))
 const dims=await p.evaluate(()=>{
   const c=document.querySelector('#panel[open] section')
   return c?[c.clientHeight,c.scrollHeight,c.clientWidth,c.scrollWidth]:[]
 })
 console.log(n,dims.join('/'))
 if(dims.length)assert.ok(dims[3]<=dims[2]+2,'width')
 await p.screenshot({path:dir+'/'+n+'.jpg',quality:89})
}
const openTag=async phase=>{await tagState(phase);await tag().tap();await p.locator('#panel[open],#thread-tap[open]').waitFor()}
const visit=async (state,next)=>{
 await openTag(state)
 await app('visit-thread')
 await p.locator('#little-cellar[open][data-lea="'+next+'"]').waitFor()
}
const resize=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(420)}
const testTag=async()=>{
 await p.goto(base+'#red-thread')
 await tagState('waiting')
 assert.equal(await p.locator('body').evaluate(b=>b.classList.contains('fallback')),flat)
 await shot('01-rack')
 console.log('target',await tag().boundingBox())
 const wrong=await p.locator('.cask[data-id="5"]').boundingBox()
 if(wrong&&wrong.x<375){
   await p.touchscreen.tap(Math.round(wrong.x+Math.min(360-wrong.x,wrong.width*.5)),Math.round(wrong.y+wrong.height/2))
   await p.locator('#notice.active').waitFor()
   assert.match(await p.locator('#notice').innerText(),/04/)
 }
 if(!flat){
   const r=await tag().boundingBox()
   await p.mouse.move(192,311);await p.mouse.down()
   await p.mouse.move(247,330,{steps:6});await p.mouse.up()
   await p.waitForTimeout(500)
   const end=await tag().boundingBox()
   assert.ok(!end||Math.abs(end.x-r.x)>12,'turn')
   await app('thread-near')
   await tagState('waiting');await shot('02-near')
   const before=await p.evaluate(()=>window.draws)
   await p.waitForTimeout(840)
   console.log('WebGL idle drawElements in 840 ms',await p.evaluate(()=>window.draws)-before)
 }
 if(flat)await openTag('waiting')
 else{
   const tie=await tag().boundingBox()
   await p.touchscreen.tap(tie.x+tie.width*.44,tie.y-tie.height*.45)
   await modal().waitFor()
 }
 await shot('03-read')
 await app('thread-summer')
 await tagState('ready')
 await shot('04-ready')
 await openTag('ready')
 await shot('05-choice')
 await app('thread-saved')
 await shot('06-resting')
 await app('thread-autumn')
 await tagState('taste')
 await shot('07-wax')
 await openTag('taste')
 await shot('07-tap')
 await p.locator('.thread-touch').tap()
 await loc('thread-sip').waitFor()
 await shot('07-glass')
 await p.locator('.thread-touch').tap()
 await shot('08-cherries')
 assert.match(await modal().innerText(),/89%/)
 await app('thread-retry')
 await app('thread-market')
 await app('thread-autumn')
 await openTag('taste')
 await app('thread-pour');await app('thread-sip')
 await shot('09-both')
 const results=await modal().innerText()
 for(const v of ['89%','84/100','71%','90/100'])assert.ok(results.includes(v),results)
 for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]]){
   await resize(w,h);await shot('10-result-'+w)
 }
 await same()
 await app('thread-exit')
 await same()
 if(empty){
   await p.locator('#welcome[data-stage="select"]').waitFor()
   console.log('Rehearsal from empty storage returned to character selection, no writes')
   return
 }
 await p.goto(base+'#red-thread');await p.reload()
 await tagState('waiting');await same()
 await p.goto(base+'#brewery');await p.reload()
 await tagState('waiting');await same()
 console.log('Both crops, turn, touch, reuse, save isolation and reload passed')
}
async function sideways(){
 await p.goto(base+'#brewery')
 await tagState('waiting')
 await p.locator('.cask[data-id="4"]').tap()
 await loc('oak-tag').waitFor()
 await loc('oak-tag').tap()
 await loc('visit-thread').waitFor()
 await app('close')
 await app('cellar')
 await app('thread-demo')
 await resize(568,320)
 await tagState('waiting')
 await shot('side-01')
 await openTag('waiting');await app('thread-summer')
 await openTag('ready');await shot('side-02')
 await app('thread-market');await app('thread-autumn')
 await openTag('taste')
 await shot('side-03')
 await app('thread-pour')
 await app('thread-back')
 await tagState('taste')
 await same()
 await openTag('taste');await app('thread-pour')
 await loc('thread-sip').waitFor()
 await shot('side-04')
 await app('thread-sip');await shot('side-05')
 await app('thread-exit')
 await same()
 await tagState('waiting')
 await p.goto(base+'#red-thread')
 await tagState('waiting')
 await p.goto(base+'#leas-promise')
 await p.locator('#little-cellar[open][data-lea="choose"]').waitFor()
 assert.equal(await p.locator('.thread-play').count(),0)
 await same()
 console.log('Cask and Cellar shortcuts, landscape, interrupt, raspberry first, route change passed')
}
try{
 if(process.env.SIDE)await sideways()
 else await testTag()
 if(!empty&&!process.env.DEMO&&!process.env.SIDE){
 await put(bookKey,{...saves[bookKey],active:null,rev:73})
 await p.reload()
 await shot('11-live')
 await openTag('waiting');await shot('12-promise')
 assert.match(await modal().innerText(),/Sparrow & <Deux>/)
 await app('visit-thread')
 await shot('13-wait')
 if(!flat){
   await lea('walk')
   await tagState('waiting')
   await shot('14-found')
   await visit('waiting','waiting')
 }
 await lea('calendar');await app('next')
 await visit('ready','ready')
 await lea('buy')
 await lea('close')
 await openTag('resting')
 await shot('15-stain')
 await app('visit-thread')
 await lea('calendar');await app('next')
 await p.goto(base+'#brewery');await p.reload()
 await visit('taste','taste')
 await lea('taste')
 await lea('close')
 await visit('memory','result')
 await lea('night');await little('oak:0')
 await little('close')
 await tagState('night')
 const locked=await read(bookKey),due=locked.active.waiting.due
 assert.ok(locked.active.source)
 assert.equal(due,+new Date('2026-12-20T05:00:00-05:00'))
 await p.clock.setFixedTime(due-1000);await p.reload()
 await tagState('night')
 await openTag('night')
 await shot('16-night')
 await p.clock.setFixedTime(due)
 await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 assert.match(await modal().innerText(),/First light/)
 await app('close')
 await tagState('dawn')
 await shot('17-sun')
 await p.clock.setFixedTime(due+86400000*7);await p.reload()
 await openTag('dawn')
 await shot('18-late')
 assert.deepEqual(await read(bookKey),locked)
 await app('visit-thread');await little('draw')
 await p.locator('#little-cellar[data-mode=reading]').waitFor()
 await little('close')
 const tasted=await read(bookKey)
 assert.equal(tasted.active.reveals.length,1)
 await tagState('dawn')
 const changed=await read(farmKey)
 changed.game.barrels[3].fills++
 await put(farmKey,changed)
 await p.reload()
 await p.locator('.cask[data-id="4"]').waitFor()
 assert.equal(await tag().isVisible(),false)
 assert.deepEqual(await read(bookKey),tasted)
 assert.equal(await raw(storyKey),JSON.stringify(saves[storyKey]))
 console.log('Early tap, live crop, full seasonal loop, next real 05:00 local, late week, new fill and old save passed')
 }
 assert.deepEqual(errors,[])
}catch(e){
 console.log('Failed at',p.url(),await p.evaluate(()=>[document.body.className,document.querySelector('#oak-tag')?.outerHTML.slice(0,220),document.body.innerText.slice(-440)]))
 await shot('failure').catch(()=>{})
 throw e
}finally{await b.close()}
