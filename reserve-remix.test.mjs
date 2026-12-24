// Short phone route for a new player, pressing only controls that can be
// reached on the current screen. The second order has a one-swap solution.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readReserve,reserveKey,result} from './reserve.js'
import {mkdirSync} from 'node:fs'
const base='https://coolship.test/',{BUILD='dist',RUN=''}=process.env
const dest='scratch/v49/trade'+RUN
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl','--no-sandbox']})
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'America/New_York'})
const faults=[]
p.on('pageerror',e=>faults.push(e.message))
p.setDefaultTimeout(60000)
p.on('console',m=>{if(m.type()==='error')faults.push(m.text())})
await p.route('**/*',r=>{
  const target=new URL(r.request().url())
  if(target.protocol==='blob:')return r.continue()
  assert.equal(target.origin,base.slice(0,-1))
  return r.fulfill({path:BUILD+'/'+(target.pathname.slice(1)||'index.html')})
})
const d=p.locator('#reserve[open]')
const tap=async plan=>{
  for(const name of plan.split(' ')){
    const b=d.locator('[data-reserve="'+name+'"]')
    await b.waitFor()
    assert.ok(await b.isEnabled(),name)
    await b.tap()
  }
}
const read=async()=>readReserve(await p.evaluate(k=>localStorage.getItem(k),reserveKey))
const view=async name=>{
  await p.waitForTimeout(350)
  assert.deepEqual(await d.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]),[0,0])
  const text=await d.innerText()
  assert.doesNotMatch(text,/undefined|NaN|\bnull\b/)
  console.log(name,text.replaceAll('\n',' | '))
  await p.screenshot({path:dest+'/'+name+'.jpg',quality:93})
}
try{
  await p.goto(base+'#family-reserve',{waitUntil:'domcontentloaded'})
  await d.waitFor()
  assert.equal((await read()).origin.who,'Léa')
  const walk='look0 stamp look1 stamp share0 keys wait'
  await tap(walk+' pour0 pour1 pour1 pour0 pour1 pour2')
  await view('miss')
  const before=await read()
  assert.deepEqual(result(before).met,[false,false])
  await tap('trade trade1')
  await view('preview')
  assert.deepEqual(await read(),before)
  await tap('back trade trade1 trade0')
  await view('perfect')
  assert.ok(result(await read()).perfect)
  await tap('serve new '+walk+' repeat')
  await view('repeat')
  assert.ok(!result(await read()).won)
  await tap('trade trade2')
  await p.setViewportSize({width:844,height:390})
  await view('wide')
  await tap('trade2')
  const after=await read()
  assert.equal(result(after).won,true)
  await p.reload()
  await d.waitFor()
  assert.deepEqual(await read(),after)
  await tap('undo trade trade2 trade2 serve')
  assert.ok((await read()).won)
  await p.setViewportSize({width:320,height:568})
  await view('small')
  await tap('again '+walk+' repeat trade reset')
  assert.deepEqual((await read()).fills,[[],[]])
  await tap('exit')
  await p.locator('#feast[open]').waitFor()
  await p.locator('#feast[open] [data-feast=reserve]').tap()
  await d.waitFor()
  assert.deepEqual((await read()).fills,[[],[]])
  assert.deepEqual(faults,[])
  console.log('Two misses fixed in one trade, old formula tried, one change served both, small phone, undo, reset and return passed')
}finally{await browser.close()}
