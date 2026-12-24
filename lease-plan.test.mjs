// Direct touch play with a saved farm in a second tab and no game state injection.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {leaseKey,readLease,deposit,payment,tasting} from './lease.js'
const dir='scratch/v30/plans',base='https://coolship.test/'
mkdirSync(dir,{recursive:true})
const errors=[]
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
await context.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!=='https://coolship.test'||!/^[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
context.setDefaultTimeout(10000)
const p=await context.newPage()
const open=async page=>{await page.goto(base+'#save-the-farm');await page.waitForSelector('#lease[open] canvas')}
const raw=()=>p.evaluate(k=>localStorage[k],leaseKey)
const grab=async()=>readLease(await raw())
const press=async(...ids)=>{for(const k of ids)await p.locator('#lease [data-lease="'+k+'"]').tap()}
async function snap(tag,w=390,h=844){
  await p.setViewportSize({width:w,height:h})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(120)
  await p.screenshot({path:dir+'/'+tag+'-'+w+'.jpg',quality:88})
  const extra=await p.locator('#lease').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
  console.log(tag,w,h,extra)
  assert.ok(extra.every(d=>d<=1))
}
try{
  await open(p)
  await p.locator('#lease canvas').tap({position:{x:44,y:60}})
  assert.match(await p.locator('.lf-log').innerText(),/First Light/)
  await press('keep','c1','c2','c2','commit','c1','plan')
  for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]])await snap('plan',w,h)
  const before=await grab()
  await press('pledge:3')
  const after=await grab()
  assert.equal(after.s.cash,before.s.cash-deposit)
  assert.deepEqual(after.draft,[1])
  assert.equal(after.s.turn,1)
  await p.reload()
  await p.waitForSelector('#lease[open] .lf-trial')
  assert.deepEqual(await grab(),after)
  await press('c2','c2','commit')
  await snap('summer')
  await press('other','fruit:1','c1','c2','c2')
  const autumn=await grab()
  assert.ok(tasting(autumn.s,autumn.draft).delivery)
  await snap('autumn')
  const q=await context.newPage()
  await open(q)
  await p.bringToFront()
  await press('commit')
  const settled=await grab()
  assert.equal(settled.s.cash,autumn.s.cash+tasting(autumn.s,autumn.draft).income)
  assert.equal(settled.s.booking.delivered,true)
  assert.ok(settled.s.history.at(-1).income>payment)
  await snap('promise')
  await q.bringToFront()
  await q.locator('[data-lease=commit]').tap()
  await q.locator('#lease [role=alert]').waitFor()
  assert.deepEqual(await grab(),settled)
  await q.close()
  await p.reload()
  await p.waitForSelector('#lease[open] .lf-trial')
  assert.deepEqual(await grab(),settled)
  assert.deepEqual(errors,[])
  console.log('Three orders, booking, draft, reload, fruit, collection, stale second tab passed.')
}finally{await browser.close()}
