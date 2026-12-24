// Play a whole joint vintage, bring it to the Saturday regulars, and bring
// a regular back to the same vintage. Use only UI input, no prior saves.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readHands,handsKey,archiveKey} from './hands.js'
import {readRush,rushKey} from './saturday.js'
const {BUILD='dist',PORTABLE}=process.env
const base='https://coolship.test/'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==base.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    if(PORTABLE)return u.pathname==='/'?r.fulfill({path:'Coolship.html'}):r.abort()
    return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
  })
  const tap=scope=>async(...keys)=>{
    for(const key of keys)await p.locator('['+'data-'+scope+'="'+key+'"]:visible:enabled').tap()
  }
  const raw=k=>p.evaluate(k=>localStorage.getItem(k),k)
  const h=tap('hands'),r=tap('rush'),menu=tap('road')
  const draw=async str=>{
    for(const i of str)await h(i==='f'?'favourite':'cask'+i)
  }
  const open=async()=>p.locator('#hands[open]').waitFor()
  const pair=async str=>{await draw(str);await h('serve')}
  await p.goto(base+'#many-hands')
  await open()
  await p.evaluate(()=>document.fonts.ready)
  if(PORTABLE)assert.ok(await p.locator('#hands').evaluate(el=>getComputedStyle(el).backgroundImage.includes('blob:')))
  await draw('000112')
  await h('bottle')
  await pair('01')
  await pair('12')
  await pair('22')
  await p.locator('[data-hands=retry]').waitFor()
  const original=await raw(archiveKey)
  assert.equal(original,await raw(handsKey))
  assert.equal(readHands(original).result.win,true)
  assert.equal(await raw(rushKey),null)
  await h('quit')
  await menu('rush')
  await r('cellar')
  const option=p.locator('.sr-bottle').filter({hasText:'Orchard Light'})
  assert.equal(await option.count(),1)
  await option.tap()
  assert.equal(readRush(await raw(rushKey)).sample.source,'valley')
  await p.reload()
  for(const round of ['210','102','210']){
    for(const [i,drink] of [...round].entries())await r('beer'+drink,'seat'+i)
    await r('next')
  }
  await p.locator('[data-rush=retry]').waitFor()
  const rush=await raw(rushKey)
  assert.equal(readRush(rush).result.win,true)
  assert.equal(await raw(handsKey),original)
  await r('quit')
  await menu('hands')
  await h('retry','orders','invite','back')
  const invitation=readHands(await raw(handsKey))
  assert.deepEqual(invitation.guest,{id:2,label:'Orchard Light'})
  await draw('000122')
  await h('bottle')
  await pair('0f')
  await p.reload()
  await open()
  await pair('11')
  await pair('22')
  assert.equal(readHands(await raw(handsKey)).result.win,true)
  const earned=await raw(archiveKey)
  assert.notEqual(earned,original)
  assert.equal(await raw(rushKey),rush)
  await h('retry')
  await draw('000122')
  await h('bottle')
  await pair('01')
  await pair('12')
  await h('cask2','wild','serve')
  const end=readHands(await raw(handsKey))
  assert.equal(end.result.archive,false)
  assert.equal(end.result.hits,3)
  assert.equal(await raw(archiveKey),earned,'A replay lost the previous signed blend')
  assert.equal(await raw(rushKey),rush)
  assert.deepEqual(errors,[])
  console.log('Win → Saturday sample → remembered regular → saved booking → replay with opened archive passed',PORTABLE?'portable':'production')
}finally{await browser.close()}
