// Scripted touch play with a controlled local clock, across page loads.
process.env.TZ="America/New_York"
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame,advance,harvest} from "./sim.js"
import {bookKey} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT
const dir='scratch/harvest24'+(flat?'-flat':'')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},timezoneId:'America/New_York',reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,460))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.log(errors.at(-1))}})
p.setDefaultTimeout(flat?9000:45000)
const portable=!!process.env.PORTABLE
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.origin!==base.slice(0,-1)||!/^[a-zA-Z0-9_.\/-]*$/.test(u.pathname))return r.abort()
 if(portable&&u.pathname!=='/')return r.abort()
 return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
const farm=newGame(1903)
for(let i=1;i<=5;i++){advance(farm);if(i===2)harvest(farm,2)}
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
old.started=stamp-86400000*5
old.sealed=stamp-86400000*2
delete old.origin
delete old.profile
const locked=beginNight(farm.barrels[2],991,stamp-3600000)
layDown(locked,1,stamp-3500000)
const baseBook=jsonCopy({rev:78,active:locked,count:1,shelf:[old]})
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
const story={s:{...farm,cash:3},protected:true}
const set=(k,v)=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[k,v])
const status=k=>p.locator('#little-cellar[open][data-lea="'+k+'"]').waitFor()
const lea=id=>tap('lea:'+id)
const app=id=>tap(id,'a')
const game=async()=>(await read(farmKey)).game
const stable=async()=>{
 assert.deepEqual(await book(),baseBook)
 assert.deepEqual(await read(storyKey),story)
}
const capture=async n=>{
 await p.waitForTimeout(250)
 await p.screenshot({path:dir+'/'+n+'.jpg',quality:89})
}
const plan=async id=>{
 await lea('oak-'+id)
 await status('plan')
 await lea('book')
}
const ready=async (id,other=false)=>{
 await plan(id)
 await status('ready')
 if(other)await lea('stall')
 await lea('buy')
 await status('resting')
 await lea('autumn')
 await status('taste')
 await lea('taste')
 await status('result')
}
const verify=async(pct,score)=>{
 const t=await txt()
 assert.match(t,new RegExp(pct+'% match'))
 assert.ok(t.includes(score+'/100'),t)
}
async function promisesAndAlternatives(){
 const load=async (s,w=baseBook)=>{
  await put(w);await set(farmKey,{game:s,moving:false})
  await p.goto(base+'#brewery');await p.reload()
  await app('market');await app('lea')
 }
 const oldFarm=jsonCopy(farm)
 const pear=demoBottle()
 pear.label='A pear for Henri';pear.fruit='Orchard pears';pear.vat.fruit=pear.fruit
 const both={...baseBook,shelf:[pear,old],count:2}
 await load(oldFarm,both)
 await status('shelf');await lea('ref-0');await plan(1)
 await status('waiting')
 assert.match(await txt(),/Autumn 1901/)
 await lea('forget')
 assert.equal((await game()).orchardPromise,undefined)
 await load(oldFarm)
 await plan(4)
 await lea('calendar');await app('next')
 await app('market');await app('lea');await status('ready')
 const readyFarm=await game()
 const stale={game:{...readyFarm,cash:20},moving:false}
 await set(farmKey,stale)
 await lea('buy')
 assert.match(await p.locator('.little-error').innerText(),/Reload/)
 assert.deepEqual(await read(farmKey),stale)
 await load(stale.game)
 await status('ready')
 assert.equal(await p.locator('[data-little="lea:buy"]').isDisabled(),true)
 await lea('market');await app('work');await app('lea')
 assert.equal(await p.locator('[data-little="lea:buy"]').isDisabled(),false)
 // Assign a different barrel this harvest. The price and date are unchanged.
 await lea('change');await plan(1);await status('ready')
 assert.equal((await game()).orchardPromise.id,1)
 await lea('stall');await lea('buy');await status('resting')
 assert.equal((await game()).barrels[0].fruit,'Wild raspberries')
 assert.equal((await game()).cash,10)
 await load(readyFarm)
 await lea('market')
 await app('orchard')
 for(let i=0;i<3;i++){
   await app('pick-hint');await p.locator('.pick-hint').tap()
 }
 await app('pick-weigh')
 await app('pick-review:4')
 assert.match(await p.locator('#panel').innerText(),/giving up the sour cherries for The Sparrow/)
 await app('lea')
 await status('ready')
 assert.match(await txt(),/Buy sour cherries · Fr 150/)
 await lea('stall')
 assert.match(await txt(),/Buy wild raspberries · Fr 150/)
 await lea('market')
 await app('orchard');await app('pick-review:4');await app('pick-buy:4')
 assert.equal((await game()).cash,readyFarm.cash-150)
 assert.equal((await game()).barrels[3].fruit,'Wild raspberries')
 assert.equal((await game()).orchardPromise.pick.fruit,'Wild raspberries')
 await app('close')
 await app('advance');await app('next');await app('market');await app('lea')
 await status('taste');await lea('taste');await verify(65,92)
 const missed=jsonCopy(readyFarm);advance(missed)
 await load(missed);await status('missed')
 await lea('change');await plan(4);await status('waiting')
 assert.equal((await game()).orchardPromise.due,10)
 assert.equal((await game()).cash,missed.cash)
 const gone=jsonCopy(readyFarm)
 gone.barrels[3].liters=0
 await load(gone);await status('ready')
 assert.match(await txt(),/left the cellar/)
 await lea('change');await plan(3);await status('ready')
 assert.equal((await game()).orchardPromise.id,3)
 await stable()
 console.log('Pears, stale farm, low cash, change of cask, stall, picking tray, missed harvest and missing fill passed')
}

try{
 await launch('#leas-promise','orchard')
 await status('choose')
 await put(baseBook);await set(storyKey,story)
 if(process.env.EDGE){
   await promisesAndAlternatives()
 }else{
 if(!process.env.PROD){
 await shot('01-start')
 await lea('hint')
 await shot('02-hint')
 await lea('oak-4')
 await shot('03-plan')
 await lea('book')
 await status('ready')
 await shot('04-harvest')
 for(const [x,y] of [[320,568],[844,390],[568,320],[1280,820],[390,844]]){
   await resize(x,y)
   await shot('harvest-'+x)
   if(x!==568)await visible('lea:buy')
 }
 await lea('stall')
 await shot('05-stall')
 await lea('saved')
 await lea('buy')
 await status('resting')
 await shot('06-rest')
 await lea('autumn')
 await shot('07-draw')
 await p.locator('#little-cellar canvas').first().tap()
 await status('result')
 await verify(86,96)
 await p.waitForTimeout(550)
 await shot('08-cherry')
 await lea('flip')
 await shot('09-original')
 await lea('flip')
 await lea('other');await status('plan')
 assert.match(await txt(),/Last try · 04/)
 await lea('book');await lea('buy');await lea('autumn');await lea('taste');await status('result')
 await verify(79,86)
 await shot('10-pear')
 await lea('again')
 await ready(4,true)
 await verify(65,92)
 await shot('11-berry')
 await stable()
 assert.deepEqual(await read(farmKey),initial)
 }
 if(process.env.DEMO){console.log('Demo passed');process.exitCode=0}
 else {
 await launch('#night-cellar','resting')
 await tap('shelf'); await tap('item:0');await phase('kept')
 await shot('12-shelf')
 await tap('fruit')
 await status('choose')
 await shot('13-real')
 await plan(4)
 await status('waiting')
 await shot('14-wait')
 assert.match(await txt(),/Sparrow/)
 assert.equal((await game()).cash,initial.game.cash)
 assert.equal((await game()).orchardPromise?.id,4)
 await renew('resting')
 await tap('shelf');await tap('item:0');await tap('fruit')
 await status('waiting')
 await lea('calendar')
 await capture('15-calendar')
 assert.match(await p.locator('#panel').innerText(),/The Sparrow/)
 await app('next')
 await app('market')
 await capture('16-market')
 await app('fruit:4')
 assert.match(await p.locator('#panel').innerText(),/giving up the sour cherries for The Sparrow/)
 await app('lea')
 await status('ready')
 await shot('17-crop')
 await lea('stall');await lea('saved');await lea('buy')
 await status('resting')
 const summer=await game()
 assert.equal(summer.cash,initial.game.cash-110-150)
 assert.equal(summer.orchard,2)
 assert.equal(summer.barrels[3].fruit,'Sour cherries')
 assert.equal(summer.offer,null)
 await lea('calendar');await app('next')
 await app('market');await app('lea')
 await status('taste')
 await lea('taste');await status('result')
 await verify(86,96)
 await shot('18-taste')
 await stable()
 assert.equal(await p.locator('[data-little="lea:night"]').count(),0)
 assert.equal((await game()).orchardMemory.target.label,old.label)
 await lea('close');await app('close')
 await app('journal');await app('lea-memory')
 await status('result')
 await shot('19-journal')
 await stable()
 if(flat){
   await put({...baseBook,active:null,rev:79})
   await p.goto(base+'#brewery');await p.reload()
   await app('journal');await app('lea-memory')
   await status('result');await lea('night');await phase('choose')
   await tap('oak:0');await phase('resting')
   const actual=await book()
   assert.equal(actual.active.id,4)
   assert.equal(actual.active.vat.fruit,'Sour cherries')
   assert.equal(actual.active.waiting.due,locked.waiting.due)
   await p.clock.setFixedTime(locked.waiting.due-1000)
   await launch('#night-cellar','resting')
   await p.clock.setFixedTime(locked.waiting.due)
   await renew('ready')
   await p.clock.setFixedTime(locked.waiting.due+7*86400000)
   await renew('ready')
   await tap('draw');await phase('reading')
   assert.equal((await book()).active.reveals.length,1)
   assert.deepEqual(await read(storyKey),story)
   console.log('Sample from the harvest, 05:00 local, missed week and story passed')
 }
 console.log('Real shelf, choice, reload, harvest, calendar, charged once, tasting, archive and active sample passed')
 }
 }
 assert.deepEqual(errors,[])
}catch(error){
 console.log('Failed at',p.url(),await p.locator('#little-cellar').evaluate(d=>[d.dataset.mode,d.dataset.lea,d.innerText.slice(0,180)]))
 await capture('failure')
 throw error
}finally{await b.close()}
