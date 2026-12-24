// Scripted touch play with a controlled local clock, across page loads.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame} from './sim.js'
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/visit19'+(flat?'-flat':'')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},timezoneId:'America/New_York',reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,460))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.log(errors.at(-1))}})
p.setDefaultTimeout(27000)
const portable=!!process.env.PORTABLE
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.origin!==base.slice(0,-1)||!/^[a-zA-Z0-9_.\/-]*$/.test(u.pathname))return r.abort()
 if(portable&&u.pathname!=='/')return r.abort()
 return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
const farm=newGame(99)
farm.barrels[3].name='The Sparrow'
const initial={game:farm,moving:!flat}
await p.addInitScript(s=>{
  if(!localStorage.getItem('coolship-v1'))localStorage.setItem('coolship-v1',JSON.stringify(s))
},initial)
const start=new Date('2026-12-19T23:14:00-05:00')
await p.clock.setFixedTime(start)
const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const book=()=>read(bookKey)
const phase=m=>p.locator('#little-cellar[open][data-mode="'+m+'"]').waitFor()
const tap=(id,kind='little')=>p.locator('[data-'+kind+'="'+id+'"]:visible').last().tap()
const shot=async n=>{
 await p.waitForTimeout(flat?100:520)
 const dims=await p.locator('#little-cellar').evaluate(e=>[e.clientHeight,e.scrollHeight,e.clientWidth,e.scrollWidth,e.querySelector('canvas')?.clientHeight])
 console.log(n,dims.join('/'))
 await p.screenshot({path:dir+'/'+n+'.jpg',quality:89})
 assert.ok(dims[3]<=dims[2]+2,'overflow')
}
const testLive=async()=>{
 await p.goto(base+'#night-cellar')
 await phase('choose')
 await p.waitForTimeout(flat?100:1100)
 await shot('choose')
 await tap('sources')
 await shot('source')
 await tap('source:4')
 await tap('oak:1')
 await phase('resting')
 await tap('guess:0')
 await shot('wait')
 assert.ok((await book()).active.waiting.guess)
 const due=(await book()).active.waiting.due
 assert.equal(new Date(due).toISOString(),'2026-12-20T10:00:00.000Z')
 const download=p.waitForEvent('download')
 await tap('remind')
 assert.ok(readFileSync(await (await download).path(),'utf8').includes('20261220T100000Z'))
 const prev=await book()
 await tap('practice')
 for(let i=0;i<3;i++){
   await tap('oak:0');await tap('jump');await tap('draw');await tap('read')
 }
 await phase('bottle')
 await tap('seal')
 await phase('kept')
 await shot('practice')
 await tap('live')
 await phase('resting')
 assert.deepEqual(await book(),prev)
 await tap('close')
 await p.locator('#welcome[data-stage="select"]').waitFor()
 await shot('home')
 await tap('watch','welcome')
 await phase('resting')
 await p.clock.setFixedTime(new Date(due-60000))
 await p.reload()
 await tap('watch','welcome')
 await phase('resting')
 await p.clock.setFixedTime(new Date(due+500))
 await p.reload()
 await phase('ready')
 await shot('ready')
 for(let i=0;i<3;i++){
   if(i){
     await tap('oak:1');await tap('guess:1')
     const at=(await book()).active.waiting.due
     await p.clock.setFixedTime(new Date(at+(i===1?7*86400000:1)))
     if(i===1)await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
     else await p.reload()
     await phase('ready')
   }
   if(!i)await p.locator('#little-cellar canvas').tap()
   else await tap('draw')
   await phase('reading')
   await shot('taste'+i)
   if(i===0){
     await p.reload()
     await tap('watch','welcome')
     await phase('reading')
     assert.equal((await book()).active.reveals.length,1)
   }
   await tap('read')
 }
 await phase('bottle')
 await p.locator('#little-cellar input').fill('Wood & Wild <April>')
 await shot('name')
 await tap('seal')
 await phase('kept')
 await shot('sealed')
 assert.equal((await book()).shelf[0].label,'Wood & Wild <April>')
 assert.equal((await book()).count,1)
 assert.equal((await book()).active,null)
 await tap('book');await shot('notes');await tap('back')
 await tap('shelf');await shot('shelf');await tap('item:0')
 if(flat){
   const first=(await book()).shelf[0]
   assert.equal(await p.locator('[data-little="post"]').count(),0)
   await p.clock.setFixedTime(new Date(first.sealed+86400000))
   await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
   await tap('post')
   assert.match(await p.locator('.little-paper').innerText(),/pears by the cellar/)
   await shot('gift')
   await tap('back')
   await tap('sources')
   await tap('source:1')
   await tap('oak:0')
   await p.clock.setFixedTime(new Date((await book()).active.waiting.due))
   await p.reload()
   await phase('ready')
   await tap('draw');await tap('read')
   await shot('pears')
   await tap('post');await tap('back')
   await tap('oak:2')
   await p.reload()
   await tap('watch','welcome')
   await phase('resting')
   assert.equal((await book()).active.waiting.choice,2)
   await p.clock.setFixedTime(new Date((await book()).active.waiting.due))
   await p.reload()
   await phase('ready')
   await tap('draw');await phase('reading')
   await shot('peartaste')
   assert.equal((await book()).active.vat.fruit,'Orchard pears')
 }
 if(!flat){
   await tap('tray')
   await p.waitForSelector('body.walking[data-room=cellar]',{state:'attached'})
   await p.waitForTimeout(1200)
   await shot('tray')
   await tap('spot-shelf','a');await phase('shelf')
   await tap('item:0');await phase('kept')
   await tap('close')
 }else await tap('close')
 assert.deepEqual(await read('coolship-v1'),initial)
}
async function sizes(){
 await p.goto(base+'#night-rehearsal')
 await phase('choose')
 for(const [width,height] of [[1440,850],[844,390],[568,320],[320,568],[375,667],[390,844]]){
   await p.setViewportSize({width,height})
   await shot('width'+width)
 }
 await tap('oak:1')
 for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
   await p.setViewportSize({width,height})
   await shot('rest'+width)
 }
 assert.equal(await book(),null)
 await tap('live')
 await tap('oak:1')
 await phase('resting')
 await tap('close')
 await p.goto(base+'#brewery')
 await tap('cellar','a')
 await tap('watch','a');await phase('resting');await tap('close')
}
try{
 if(process.env.SIZES)await sizes()
 else await testLive()
 assert.deepEqual(errors,[])
 console.log('Night cellar passed')
}catch(e){
 console.log((await p.locator('body').innerText()).slice(-530))
 await p.screenshot({path:dir+'/failure.jpg'})
 throw e
}finally{await b.close()}
