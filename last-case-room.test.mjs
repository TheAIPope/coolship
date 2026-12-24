// Scripted touch play with a controlled local clock, across page loads.
process.env.TZ="America/New_York"
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame,advance,harvest} from "./sim.js"
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/v26/rehearsal'+(flat?'-flat':'')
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
const shot=async name=>{
  await p.waitForTimeout(flat?95:430)
  const shape=await p.evaluate(()=>{
    const frame=document.querySelector('#last-case')
    const zoom=frame.querySelector('.lc-still').getBoundingClientRect()
    const foot=frame.querySelector('.lc-bottom')
    const strip=frame.querySelector('.lc-body').getBoundingClientRect()
    return {desk:[Math.round(zoom.width),Math.round(zoom.height)],v:frame.scrollHeight-frame.clientHeight,h:frame.scrollWidth-frame.clientWidth,
      bottom:Math.round(strip.bottom),extra:foot.scrollHeight-foot.clientHeight}
  })
  console.log(name,JSON.stringify(shape))
  assert.equal(shape.h,0)
  assert.equal(shape.v+shape.extra,0,'No hidden rehearsal controls at ' + name)
  assert.ok(shape.desk[1]>=95)
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:88})
}
const view=name=>p.locator('#last-case[open][data-view="'+name+'"]').waitFor()
const tap=async(id,state)=>{
 await loc(id,'case').tap()
 if(state)await view(state)
}
const text=()=>p.locator('#last-case').innerText()
const resize=(width,height)=>p.setViewportSize({width,height})
try{
 await p.goto(base+'#last-case')
 await view('letter')
 await p.evaluate(()=>document.fonts.ready)
 await shot('01')
 await same()
 if(!flat)assert.ok(await p.evaluate(()=>window.draws>0&&!!document.querySelector('.lc-still').getContext('webgl2')))
 const stage=p.locator('.lc-still')
 const bounds=await stage.boundingBox()
 await p.mouse.move(bounds.x+80,bounds.y+77)
 await p.mouse.down()
 await p.mouse.move(bounds.x+125,bounds.y+75,{steps:4})
 await p.mouse.up()
 await view('letter')
 await tap('cork','choose')
 assert.match(await stage.getAttribute('aria-label'),/Cherry Sunday/)
 await tap('cork','letter')
 await tap('turn','choose')
 await shot('02')
 await tap('pick-1','decide')
 assert.match(await stage.getAttribute('aria-label'),/Red Bell/)
 assert.match(await text(),/Sour cherries/)
 await shot('03')
 await tap('hold','check')
 await shot('04')
 await tap('back','decide')
 await tap('choose','choose')
 await tap('pick-0','decide')
 await tap('hold','check')
 await tap('confirm','waiting')
 await tap('dawn','ready')
 await tap('give','done')
 assert.match(await text(),/633/)
 await tap('retry','choose')
 await tap('pick-1','decide')
 await tap('hold','check')
 await tap('confirm','waiting')
 await shot('05')
 await tap('dawn','ready')
 await shot('06')
 await tap('give','done')
 assert.match(await text(),/587/)
 assert.match(await text(),/café/)
 await shot('07')
 await same()
 await tap('retry','choose')
 await tap('pick-1','decide')
 await tap('sell','check')
 await tap('confirm','waiting')
 await tap('dawn','ready')
 await tap('give','done')
 await shot('08')
 assert.match(await text(),/603/)
 assert.match(await text(),/587/)
 await same()
 if(flat){
   for(const [w,h] of [[320,568],[568,320],[844,390]]){
     await resize(w,h)
     await p.reload()
     await view('letter')
     await shot(w+'a')
     await stage.tap()
     await view('choose')
     await tap('pick-1','decide')
     await shot(w+'b')
     await tap('hold','check')
     await shot(w+'c')
     await tap('confirm','waiting')
     await tap('dawn','ready')
     await tap('give','done')
     await shot(w+'d')
   }
 }
 await same()
 await tap('close')
 await p.locator('#last-case').waitFor({state:'hidden'})
 await same()
 assert.deepEqual(errors,[])
 console.log('Birthday · complete',flat?'flat':'3D',empty?'new':'returning',portable?'portable':'production')
} catch(e){console.log(await p.locator('body').innerText({timeout:1000}).then(t=>t.slice(-600)).catch(()=>''));throw e} finally{await b.close()}
