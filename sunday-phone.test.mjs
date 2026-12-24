// A full touch run on the packaged game. LEGACY=path/to/v30 starts the
// campaign on a previous build and loads its save with the new bundle.
// BUILD=dist (default), GL=1 tests WebGL, CASK=2 and MILL=0 swap the pair.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {leaseKey,readLease,leaseTurns} from './lease.js'

const {LEGACY,BUILD='dist',GL,MILL='1',CASK='1'}=process.env
const dir='scratch/v31/phone/'+(GL?'gl':'flat')+'-'+CASK+MILL
const url='https://coolship.test/'
let build=LEGACY||BUILD
mkdirSync(dir,{recursive:true})
const errors=[],overflow=[]
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(GL?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl'])]})
const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
context.setDefaultTimeout(GL?45000:8000)
context.on('weberror',e=>errors.push(e.error().message))
await context.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==url.slice(0,-1)||!/^[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:build+'/'+(u.pathname.slice(1)||'index.html')})
})
const p=await context.newPage()
const room=p.locator('#lease[open]')
const open=async page=>{await page.goto(url+'#save-the-farm');await page.waitForSelector('#lease[open] canvas')}
const raw=()=>p.evaluate(k=>localStorage.getItem(k),leaseKey)
async function state(){
  const g=readLease(await raw())
  assert.ok(g,'Unable to reconstruct campaign')
  return g
}
async function reload(view){
  const snapshot=await raw()
  await p.reload()
  await screen(view)
  assert.equal(await raw(),snapshot,'Resume changed '+view)
}
const el=(key,page=p)=>page.locator('#lease[open] [data-lease="'+key+'"]:visible')
const screen=name=>p.locator('#lease[open][data-screen="'+name+'"]').waitFor()
const tap=async(...keys)=>{for(const k of keys)await el(k).tap()}
async function snap(tag,width=390,height=844){
  if(p.viewportSize()?.width!==width)await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(GL?400:100)
  await p.screenshot({path:dir+'/'+tag+'-'+width+'.jpg',quality:88})
  const layout=await room.evaluate(d=>{
    const clipped=[]
    for(const button of d.querySelectorAll('[data-lease]')){
      const r=button.getBoundingClientRect()
      if(!r.width||!r.height)continue
      if(r.top< -1||r.left< -1||r.bottom>d.clientHeight+1||r.right>d.clientWidth+1)clipped.push(button.dataset.lease)
    }
    return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...clipped]
  })
  console.log(tag,width,height,layout)
  if(layout.some(n=>!(n<=1)))overflow.push([tag,width,layout])
}
async function sizes(tag){
  for(const [width,height] of GL?[[390,844]]:[[320,568],[568,320],[844,390],[390,844]])await snap(tag,width,height)
}
try{
  await open(p)
  await tap('keep','c1','c2','c2','commit')
  if(!LEGACY)await sizes('spring')
  await tap('c1','plan','pledge:3')
  if(LEGACY){
    const snapshot=await raw()
    build=BUILD
    await reload('season')
    assert.equal(await raw(),snapshot,'Old campaign lost')
    await sizes('resume')
  }
  const start=await state()
  assert.equal(start.s.turn,1)
  assert.equal(start.s.booking.turn,3)
  assert.deepEqual(start.draft,[1])
  await tap('sunday')
  await screen('sunday')
  await sizes('invitation')
  const stage=room.locator('canvas')
  assert.equal(await stage.evaluate(c=>!!c.getContext('webgl2')),!!GL)
  const rect=await stage.boundingBox()
  const barrel=i=>stage.tap({position:{x:rect.width*(i-.5)/4,y:rect.height/2}})
  await barrel(3)
  assert.ok(await el('share').isDisabled())
  await barrel(3-Number(CASK))
  await tap('mill'+(1-Number(MILL)))
  assert.ok(await el('share').isEnabled())
  await snap('other-pair')
  await tap('c'+CASK,'mill'+MILL)
  await sizes('pair')
  assert.deepEqual(await state(),start,'Trying pairs used stock')
  await tap('back')
  await screen('season')
  assert.deepEqual(await state(),start,'Leaving the tasting changed stock or draft')
  const q=await context.newPage()
  await open(q)
  for(const key of ['sunday','c2','mill1'])await el(key,q).tap()
  await p.bringToFront()
  await tap('sunday','c'+CASK,'mill'+MILL,'share')
  await screen('season')
  const shared=await state()
  assert.ok(shared.s.sunday)
  assert.equal(shared.s.sunday.id,+CASK)
  assert.equal(shared.s.sunday.mill,+MILL)
  assert.equal(shared.s.cash,start.s.cash)
  assert.equal(shared.s.turn,start.s.turn)
  assert.deepEqual(shared.s.barrels.map(b=>b.liters),CASK==='1'?[160,160,40,0]:[200,120,40,0])
  assert.deepEqual(shared.s.booking,start.s.booking)
  await snap('shared')
  await q.bringToFront()
  await el('share',q).tap()
  await q.locator('#lease [role=alert]').waitFor()
  assert.deepEqual(await state(),shared,'Stale tab overwrote the shared cask')
  await q.close()
  await p.bringToFront()
  await reload('season')
  assert.deepEqual(await state(),shared)
  assert.deepEqual(shared.draft,start.draft)
  await tap('sunday')
  await screen('sunday')
  assert.equal(await el('share').count(),0,'Another contribution available')
  assert.ok((await room.innerText()).includes(shared.s.sunday.kept))
  await sizes('revisit')
  await tap('back')
  assert.deepEqual(await state(),shared)
  await tap('c2','c2','commit','other','fruit:1','c1',CASK==='2'?'c1':'c2','c2','commit')
  const autumn=await state()
  assert.ok(autumn.s.booking.delivered)
  await snap('delivery')
  for(let t=autumn.s.turn;t<leaseTurns;t++){
    await tap('other','work')
    assert.equal((await state()).s.turn,t+1)
  }
  await screen('fair')
  assert.equal((await state()).s.barrels[4].name,shared.s.sunday.kept)
  await sizes('fair')
  await tap('c3','c5')
  assert.deepEqual((await state()).draft,[3,5])
  await reload('fair')
  await tap('c3','c5')
  await sizes('mix')
  await tap('commit')
  await screen('result')
  const end=await state()
  assert.deepEqual(end.s.result.recipe,[3,5,3,5])
  assert.ok(end.s.result.kept)
  await sizes('result')
  await reload('result')
  await tap('retry')
  await screen('offer')
  const replay=await state()
  assert.equal(replay.s.seed,start.s.seed)
  assert.ok(!replay.s.sunday)
  assert.equal(replay.s.actions.length,0)
  console.log('Shared 40 L, preserved a booking, delivered cherries, mixed',end.s.result.names,'to finish at',end.s.cash)
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[],'Some phone controls are off screen')
}catch(e){
  console.error((await room.innerText({timeout:1000}).catch(()=>'')),errors)
  await p.screenshot({path:dir+'/failed.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
