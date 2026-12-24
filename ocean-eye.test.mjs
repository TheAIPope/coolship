// Serve three glasses by eye in the deployed files, controlling only the
// browser clock and touch input. Neither the old recipe nor the current
// appointment should change on a win, a miss, an interruption or quitting.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {readOcean,oceanKey,oceanDawnKey} from './ocean.js'
const {BUILD='dist',RUN=''}=process.env
const dir='scratch/v50/eye'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,timezoneId:'America/New_York'})
const cdp=await p.context().newCDPSession(p)
const base='https://coolship.test/'
const failures=[]
p.on('pageerror',e=>failures.push(e.message))
p.on('console',m=>{if(m.type()==='error')failures.push(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  assert.equal(u.origin+'/',base)
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const d=p.locator('#ocean[open]')
const button=id=>d.locator('[data-ocean="'+id+'"]')
const tap=async plan=>{for(const k of plan.split(' '))await button(k).tap()}
const read=k=>p.evaluate(k=>localStorage.getItem(k),k)
const storage=()=>p.evaluate(()=>({...localStorage}))
const snap=async(name)=>{
  await p.clock.runFor(40)
  const over=await d.evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth])
  assert.deepEqual(over,[0,0])
  const text=await d.innerText()
  console.log(name,text.replaceAll('\n',' | '))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:93})
  return text
}
const finger=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pt?[pt]:[]})
async function hold(ms,glass=false){
  const loc=glass?d.locator('canvas'):button('hold')
  const rect=await loc.boundingBox()
  await finger('Start',{x:rect.x+rect.width/2,y:rect.y+rect.height*.63})
  await p.clock.runFor(ms)
  await finger('End')
  await p.clock.runFor(40)
}
try{
  const day=new Date('2027-01-03T18:00:00Z')
  await p.clock.install({time:day})
  await p.goto(base+'#across-the-ocean')
  await tap('pick0 pick2 send open pick0 pour')
  for(let i=0;i<10;i++)await tap('more')
  await tap('serve keep eye')
  const before=await storage()
  assert.ok(readOcean(before[oceanKey]).won&&before[oceanDawnKey])
  await p.clock.pauseAt(new Date(+day+360000))
  await p.clock.runFor(1200)
  await snap('one')
  assert.equal(await d.locator('.oc-gauge').count(),0)
  await hold(2100,true)
  assert.match(await snap('landed'),/Score 2\/6/)
  await tap('glass')
  await p.setViewportSize({width:844,height:390})
  await p.clock.runFor(100)
  await snap('two')
  await hold(1220)
  assert.match(await snap('landed-two'),/Score 4\/6/)
  await tap('glass')
  await p.setViewportSize({width:320,height:568})
  await p.clock.runFor(200)
  await hold(2740,true)
  assert.match(await snap('three'),/Score 6\/6 · Best 6\/6/)
  await tap('eye')
  await hold(4600)
  assert.match(await snap('spill'),/Too much/)
  await tap('back')
  const later=await storage()
  for(const [k,v] of Object.entries(before))assert.equal(later[k],v,k)
  await tap('eye')
  await hold(390)
  await p.reload()
  await d.waitFor()
  assert.equal(await d.getAttribute('data-mode'),'finish')
  assert.equal(await read(oceanKey),before[oceanKey])
  assert.equal(await read(oceanDawnKey),before[oceanDawnKey])
  assert.deepEqual(failures,[])
  console.log('Three by eye, rotation, spill, personal best, exit and reload passed')
}finally{await browser.close()}
