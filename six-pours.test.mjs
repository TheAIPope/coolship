// Scripted touch play with a controlled local clock, across page loads.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {fairCellar} from "./trial-recipe.js"
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/pours23'+(flat?'-flat':'')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},timezoneId:'America/New_York',reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,460))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.log(errors.at(-1))}})
p.setDefaultTimeout(45000)
const portable=!!process.env.PORTABLE
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.origin!==base.slice(0,-1)||!/^[a-zA-Z0-9_.\/-]*$/.test(u.pathname))return r.abort()
 if(portable&&u.pathname!=='/')return r.abort()
 return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
const farm=fairCellar()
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
import {demoBottle} from './pair-table.js'
import {beginNight,layDown} from './night-watch.js'
const resize=async (width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(260)}
const visible=async key=>{
 const target=await p.locator('[data-little="'+key+'"]').boundingBox()
 assert.ok(target&&target.y>=0&&target.y+target.height<=p.viewportSize().height+1,key+' outside phone '+JSON.stringify(target))
}
const launch=async(hash,mode)=>{await p.goto(base+hash);await phase(mode)}
const txt=()=>p.locator('.little-content').innerText()
const put=async state=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[bookKey,state])
const renew=async mode=>{await p.reload();await phase(mode)}
const stamp=+start
const jsonCopy=o=>JSON.parse(JSON.stringify(o))
const old=jsonCopy(demoBottle())
import {drawDawn,seal} from './night-watch.js'
import {startPair,pairOptions} from './night-pair.js'
old.label='Cherry & Oak <Jules>'
old.mark=[[.1,.2],[.6,.4],[.3,.5]]
old.sealed=stamp-86400000*3
old.started=stamp-86400000*6
const twin=startPair(old,pairOptions(old)[1],stamp-86400000*2)
drawDawn(twin,twin.waiting.due)
seal(twin,'The Wild One',twin.reveals[0].time||stamp-86400000)
twin.favorite='old'
const locked=beginNight(farm.barrels[2],991,stamp-3600000)
layDown(locked,1,stamp-3500000)
const legacy=jsonCopy(old)
delete legacy.origin;delete legacy.profile
legacy.label='An older brew'
const state=jsonCopy({rev:78,active:locked,count:2,shelf:[twin,legacy]})
const pours=async(...ids)=>{for(const n of ids)await tap('mix:add-'+n)}
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
const story={s:{...farm,cash:3},protected:true}
const set=(k,v)=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[k,v])
const stable=async()=>{
 assert.deepEqual(await book(),state)
 assert.deepEqual(await read(storyKey),story)
}
const access=async(i=0)=>{
 await tap('shelf');await tap('item:'+i);await phase('kept')
 await tap('trial');await phase('mix')
}
const capture=async name=>{
 await p.waitForTimeout(340)
 await p.screenshot({path:dir+'/'+name+'.jpg',quality:89})
}
try{
 await launch('#six-pours','mix')
 await put(state);await set(storyKey,story)
 await shot('01-arrive')
 await tap('mix:tip')
 await shot('02-suggest')
 await pours(4,3);await tap('mix:undo');await tap('mix:clear')
 await pours(1,2,2,4)
 await shot('03-part')
 await pours(4,4)
 assert.match(await txt(),/94%/)
 await shot('04-full')
 for(const [x,y] of [[320,568],[844,390],[568,320],[1260,810],[390,844]]){
   await resize(x,y)
   await shot('full-'+x)
   await visible('mix:add-4')
 }
 await tap('mix:compare')
 await shot('05-compare')
 await tap('mix:fair')
 assert.match(await txt(),/last cherry/i)
 await shot('06-fair')
 await tap('mix:edit');await tap('mix:compare');await tap('mix:swap')
 assert.match(await txt(),/91%/)
 await shot('07-saved')
 await tap('mix:swap');await tap('mix:swap');await tap('mix:fair')
 assert.match(await txt(),/10 L left/)
 await shot('08-win')
 await tap('mix:clear')
 for(let i=0;i<6;i++){
   await tap('mix:tip')
   await p.locator('.mix-cask.advised').tap()
 }
 await tap('mix:compare')
 assert.match(await txt(),/Both goals/)
 await stable()
 assert.equal(await read('coolship-trials-1'),null)
 assert.deepEqual(await read(farmKey),initial)
 await launch('#night-cellar','resting')
 await access()
 const caption=()=>p.locator('.little-caption').innerText()
 assert.ok((await caption()).includes(old.label))
 await shot('09-production')
 await pours(1,2,2,4,4,4)
 await tap('mix:compare')
 await tap('mix:swap');await tap('mix:save')
 assert.match(await txt(),/Recipe saved/)
 await shot('10-page')
 await renew('resting');await access()
 await tap('mix:recall')
 await shot('11-recall')
 assert.match(await txt(),/91%/)
 await tap('mix:compare')
 await stable()
 assert.deepEqual(await read(farmKey),initial)
 await tap('mix:review')
 await capture('12-review')
 assert.match(await p.locator('.deduction').last().innerText(),/The Sparrow/)
 await tap('adjust','a')
 await tap('plus:2','a')
 await capture('13-adjust')
 // The nested shelf can be cancelled without spending or replacing the mix.
 await tap('match-bottle','a');await phase('shelf')
 await tap('item:0');await phase('mix')
 await tap('mix:back');await phase('shelf')
 await tap('close')
 assert.match(await p.locator('#shelf-fit').innerText(),/88%/)
 const fit=p.locator('#shelf-fit')
 assert.match(await fit.innerText(),/Cherry/)
 await tap('minus:2','a')
 assert.match(await fit.innerText(),/91%/)
 await tap('bottle','a')
 await tap('release','a')
 await capture('14-released')
 const saved=(await read(farmKey)).game
 assert.deepEqual(saved.barrels.map(b=>b.liters),farm.barrels.map((b,i)=>b.liters-([0,1,3].includes(i)?20:0)))
 assert.equal(saved.cash,farm.cash+364)
 assert.equal(saved.releases[0].inspiration.label,old.label)
 assert.equal(saved.releases[0].inspiration.fit,91)
 await stable()
 await p.reload()
 await launch('#night-cellar','resting')
 await access(1)
 assert.match(await caption(),/An older brew/)
 await pours(2);await tap('mix:compare')
 await set(farmKey,{game:{...saved,cash:1000},moving:false})
 await tap('mix:review')
 assert.match(await txt(),/Reload/)
 await stable()
 await renew('resting')
 await access()
 assert.equal(await p.locator('[data-little="mix:recall"]').count(),0)
 await shot('15-unavailable')
 assert.match(await txt(),/needs 20 L from 04. Only 10 L left/)
 const recipe=await read('coolship-trials-1')
 await tap('mix:half');await tap('mix:compare')
 assert.match(await txt(),/91% match · 40 bottles/)
 await shot('15-half')
 assert.deepEqual(await read('coolship-trials-1'),recipe)
 await tap('mix:back');await phase('kept')
 await shot('16-return')
 await tap('close')
 await stable()
 if(flat){
   await launch('#night-rehearsal','choose')
   await tap('fair')
   await phase('mix')
   await pours(3,3,3,3,3,4)
   await tap('mix:compare');await tap('mix:fair')
   assert.match(await txt(),/leaving 03 out/)
   await stable()
   await launch('#night-cellar','resting')
   await access(1);await pours(1,1)
   await tap('mix:compare');await tap('mix:review')
   const changed={game:{...saved,cash:1001},moving:false}
   await set(farmKey,changed)
   await tap('release','a')
   assert.match(await p.locator('#notice').innerText(),/Reload/)
   assert.deepEqual(await read(farmKey),changed)
   // A story resume must not export those barrels to a free-play brewery.
   await set('coolship-journey-1',{screen:'story',hero:1})
   await launch('#night-cellar','resting')
   await access(1);await pours(2)
   await tap('mix:compare')
   await shot('17-story')
   assert.equal(await p.locator('[data-little="mix:review"]').count(),0)
   assert.equal(await p.locator('[data-little="mix:save"]').count(),0)
   await p.clock.setFixedTime(locked.waiting.due-60000)
   await p.reload();await phase('resting')
   await access(1);await pours(1,2,3)
   await p.clock.setFixedTime(locked.waiting.due)
   await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
   await phase('mix')
   assert.match(await txt(),/3 of 6/)
   await tap('mix:back');await tap('home');await phase('ready')
   await p.clock.setFixedTime(locked.waiting.due+7*86400000)
   await renew('ready')
   await stable()
   assert.deepEqual(await read(farmKey),changed)
   console.log('OK · rehearsal entry, old oak, stale sale, isolated story, 5 a.m., week late')
 }
 assert.deepEqual(errors,[])
 console.log('OK · fair, guidance, prior favourite, save, recall, review, adjust, sale, legacy, stale tabs, missing stock')
}finally{await b.close()}
