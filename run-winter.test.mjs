// Play the last round from a resuming family, with either café as host.
// Loads real production files in an isolated Chromium profile with touch.
import {chromium} from 'playwright'
import {newRun,writeRun,readRun,runKey} from './bottle-run.js'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const {BUILD='dist',RUN='',FLAT}=process.env
const out='scratch/v40/feast'+RUN
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors=[],site='https://coolship.test'
let checks=0
try{
for(const [width,height,first] of (FLAT?[[320,568,'inn'],[568,320,'cafe'],[375,625,'inn'],[844,338,'cafe']]:[[844,390,'cafe'],[390,844,'inn']])){
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width,height},reducedMotion:'reduce'})
  p.setDefaultTimeout(FLAT?24000:90000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
  await p.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(u.origin!==site||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
  })
  await p.addInitScript(([key,value])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,value)
  },[runKey,writeRun(newRun(7,4))])
  const pub=first==='inn'?'cafe':'inn'
  const room=p.locator('#bottle-run')
  const wait=id=>p.locator('#bottle-run[data-phase="'+id+'"]').waitFor()
  const save=async()=>readRun(await p.evaluate(k=>localStorage.getItem(k),runKey))
  const button=id=>room.locator('[data-run="'+id+'"]')
  async function layout(id){
    const issues=await room.evaluate(el=>{
      const bad=[]
      for(const b of el.querySelectorAll('button,.vr-side,.vr-path,.vr-note')){
        const r=b.getBoundingClientRect()
        if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)bad.push(b.textContent)
        if(b.classList.contains('vr-pin')) {
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if(!b.contains(hit))bad.push('blocked '+b.textContent)
        }
      }
      return bad
    })
    if(issues.length||['drawn','toast','miss','home'].includes(id))
      await p.screenshot({path:out+'/'+width+'-'+id+'.jpg',quality:90})
    assert.deepEqual(issues,[],id+': '+width)
    checks++
  }
  async function tap(...ids){
    for(const id of ids){
      await button(id).waitFor()
      await layout(id)
      await button(id).tap()
    }
  }
  await p.goto(site+'/#bottle-run')
  await wait('plan')
  assert.equal(await room.getAttribute('data-render'),FLAT?'still':'three')
  await p.evaluate(()=>document.fonts.ready)
  await tap(first,pub,'go')
  await wait('pickup')
  await tap('take2')
  await wait('pickup')
  await tap('take1')
  await wait('turn')
  await layout('home')
  await tap('next','jan',first,pub,'go')
  await wait('result')
  assert.equal((await save()).won,false)
  assert.match(await room.innerText(),/Jan needed glass/)
  await layout('miss')
  await tap('redo',first,'jan')
  const before=await save()
  await p.reload()
  await wait('plan')
  assert.deepEqual(await save(),before)
  await tap(pub)
  await layout('drawn')
  await tap('go')
  await wait('result')
  const done=await save()
  assert.ok(done.won&&done.finale&&done.bank>done.stowed)
  assert.match(await room.innerText(),/The Bridge/)
  assert.match(await room.innerText(),pub==='inn'?/At the Inn/:/At the Café/)
  await layout('toast')
  await p.reload()
  await wait('result')
  assert.deepEqual(await save(),done)
  await tap('new')
  await wait('plan')
  assert.equal((await save()).seed%8,0)
  console.log(width,height,'lost with six, traded one, toast at',pub,'and started next winter')
  await p.close()
}
assert.deepEqual(errors,[])
console.log(checks,'winter feast layouts passed',FLAT?'fallback':'WebGL')
}finally{await browser.close()}
