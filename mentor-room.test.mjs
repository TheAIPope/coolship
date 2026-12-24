// Scripted touch play with a controlled local clock, across page loads.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame} from './sim.js'
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/mentor22'+(flat?'-flat':'')+(process.env.ROUND||'')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},timezoneId:'America/New_York',reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,460))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.log(errors.at(-1))}})
p.setDefaultTimeout(48000)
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
old.label='Cherry & Oak <Jules>'
old.mark=[[.1,.2],[.6,.4],[.3,.5]]
old.sealed=stamp-86400000*3
old.started=stamp-86400000*6
const locked=beginNight(farm.barrels[2],991,stamp-3600000)
layDown(locked,1,stamp-3500000)
const baseline=jsonCopy({rev:78,active:locked,count:1,shelf:[old]})
const stage=p.locator('#little-cellar canvas')
const clickGlass=async left=>{
 const r=await stage.boundingBox()
 await stage.tap({position:{x:Math.round(r.width*(left?.27:.73)),y:Math.round(r.height*.58)}})
}
const isPressed=k=>p.locator('[data-little="'+k+'"]').getAttribute('aria-pressed')
const checkLayout=async (name,key)=>{
 for(const [x,y] of [[320,568],[568,320],[844,390],[1280,820],[390,844]]){
   await resize(x,y)
   await shot(name+'-'+x)
   await visible(key)
 }
}
const nameAndSeal=async label=>{
 await tap('serve');await phase('reading')
 await tap('pick:old')
 await tap('read');await phase('bottle')
 await p.locator('#little-cellar input').fill(label)
 await tap('seal');await phase('kept')
}
const expectMarie=async()=>assert.ok((await txt()).includes('Marie washes up!'))
try{
 await launch('#family-table','challenge')
 await shot('01-entry')
 assert.equal(await book(),null)
 assert.ok((await txt()).includes('fruitier'))
 await put(baseline)
 await tap('guest:0')
 assert.ok((await txt()).includes('drier'))
 await tap('plan')
 await phase('pair')
 assert.ok((await txt()).includes('Taste with Henri'))
 await tap('swap:0')
 await tap('invite')
 assert.ok((await txt()).includes('Toasted oak'))
 assert.equal(await isPressed('guest:0'),'true')
 await tap('plan')
 await tap('swap:1')
 await tap('invite')
 await tap('bet:new')
 await tap('guest:1')
 assert.equal(await isPressed('bet:new'),'false')
 assert.ok((await txt()).includes('oak'))
 await tap('guest:2')
 await clickGlass(true)
 assert.equal(await isPressed('bet:old'),'true')
 await shot('02-guess')
 await checkLayout('guess','commit')
 await tap('commit');await phase('ready')
 await shot('03-ready')
 assert.ok((await txt()).indexOf('You · Original')<(await txt()).indexOf('Marie · New pour'))
 await tap('draw');await phase('settle')
 await expectMarie()
 await shot('04-outcome')
 await visible('serve')
 await nameAndSeal('Linden')
 await shot('05-saved')
 await tap('rematch');await phase('challenge')
 await shot('06-rematch')
 assert.ok((await txt()).includes('You taught me a trick with Cherry Sunday'))
 assert.ok((await txt()).includes('Toasted oak'))
 await tap('hint')
 await shot('07-clue')
 assert.ok((await txt()).includes('Toast can mask the fruit'))
 await tap('guest:1')
 assert.equal(await p.locator('[data-little="hint"]').count(),0)
 await tap('guest:2')
 await tap('bet:new');await tap('commit')
 await tap('draw');await phase('settle')
 assert.ok((await txt()).includes('Your turn to wash up'))
 await nameAndSeal('Linden again')
 await tap('rematch');await phase('challenge')
 assert.ok((await txt()).includes('With young beer'))
 await tap('bet:old')
 await shot('08-blind')
 assert.ok((await txt()).includes('keep my guess'))
 await tap('commit');await phase('ready')
 assert.ok((await txt()).includes('Marie · Sealed'))
 await tap('draw');await phase('settle')
 assert.ok(!(await txt()).includes('Sealed'))
 assert.ok((await txt()).includes('Marie · New pour'))
 await shot('08-reveal')
 assert.deepEqual(await book(),baseline)
 await tap('live');await phase('resting')
 assert.deepEqual(await book(),baseline)
 await tap('close')
 console.log('Newcomer, returning partner, blind and rehearsal with in-progress cask passed.')
 if(!process.env.SHORT){
 await put({...baseline,rev:79,active:null})
 await launch('#night-cellar','kept')
 await tap('pair');await tap('swap:1');await tap('invite');await phase('challenge')
 await tap('bet:old')
 assert.equal((await book()).active,null)
 await tap('commit')
 await phase('resting')
 await shot('09-wait')
 const active=(await book()).active
 assert.equal(active.lesson.person,2)
 assert.equal(active.lesson.player,'old')
 assert.equal(active.lesson.guest,'new')
 const due=active.waiting.due
 assert.equal(new Date(due).toISOString(),'2026-12-20T10:00:00.000Z')
 await p.clock.setFixedTime(new Date(due-1000))
 await renew('resting')
 assert.deepEqual((await book()).active,active)
 await p.clock.setFixedTime(new Date(due))
 await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 await phase('ready')
 await p.clock.setFixedTime(new Date(due+7*86400000))
 await renew('ready')
 await clickGlass(false);await phase('settle')
 await expectMarie()
 await renew('settle')
 await expectMarie()
 await nameAndSeal('Old friends')
 assert.equal((await book()).family[2].count,1)
 assert.equal((await book()).family[2].label,old.label)
 assert.deepEqual((await book()).shelf[1],old)
 await tap('review');await tap('recount');await phase('recount')
 await expectMarie()
 await tap('review');await tap('back')
 await p.clock.setFixedTime(new Date(due+8*86400000))
 await renew('kept')
 await tap('post')
 await shot('10-letter')
 assert.ok((await txt()).includes(old.label))
 await tap('rematch')
 await phase('challenge')
 await tap('bet:new')
 await shot('11-learned')
 assert.ok((await txt()).includes('You taught me a trick with '+old.label))
 assert.ok((await txt()).includes('Toasted oak'))
 await tap('guest:1');await tap('bet:old');await tap('commit')
 assert.equal((await book()).active.lesson.person,1)
 assert.equal((await book()).family[2].count,1)
 console.log('Real cask, early, dawn, missed week, repeat reveal, letter and switching passed.')
 const b19=jsonCopy(old)
 delete b19.origin
 b19.reveals=[]
 await put({rev:99,active:null,count:1,shelf:[b19]})
 await renew('kept')
 await tap('pair');await tap('invite')
 await tap('guest:0')
 await tap('bet:new')
 await p.clock.setFixedTime(new Date('2027-01-01T09:59:59Z'))
 await tap('commit')
 const awaiting=(await book()).active
 assert.ok(awaiting.pair.legacy)
 await p.clock.setFixedTime(new Date(awaiting.waiting.due))
 await renew('ready')
 await tap('draw');await phase('settle')
 await shot('12-legacy')
 await nameAndSeal('One season more')
 assert.equal((await book()).family[0].count,1)
 assert.deepEqual((await book()).shelf[1],b19)
 console.log('Legacy comparison with no journal or original beer passed.')
 }
 assert.deepEqual(await read('coolship-v1'),jsonCopy(initial))
 assert.deepEqual(errors,[])
 console.log('Family wager passed')
} catch(e){
 console.log((await txt().catch(()=>'' )).slice(-460))
 await p.screenshot({path:dir+'/failed.jpg'})
 throw e
} finally {await b.close()}
