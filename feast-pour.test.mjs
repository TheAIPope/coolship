// Production phone replay. Begin at the table so the walk can be tested
// independently. Use touch on the glass and bottle geometry for every pour.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {feastKey,feastDawnKey,newFeast,playFeast,readFeast,readFeastDawn,feastGlasses,score} from './feast.js'
const {BUILD='dist',RUN='',FLAT,DENSITY='1',QUICK}=process.env
const dir='scratch/v48/glasses-'+RUN+(FLAT?'flat':'gl')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const site='https://coolship.test/'
const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:+DENSITY,
  timezoneId:'America/New_York',reducedMotion:'no-preference'})
const game=p.locator('#feast[open]')
const canvas=game.locator('.fe-view canvas')
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.setDefaultTimeout(150000)
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const sleep=ms=>p.waitForTimeout(ms)
const mode=m=>p.locator('#feast[open][data-mode="'+m+'"]').waitFor()
const tap=a=>game.locator('[data-feast="'+a+'"]').tap()
const shot=async id=>{
  if(QUICK&&!['blind','error'].includes(id))return
  await p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  console.log('Captured',id)
}
const saved=k=>p.evaluate(k=>localStorage.getItem(k),k)
const read=async()=>readFeast(await saved(feastKey))
const tasting=async()=>readFeastDawn(await saved(feastDawnKey))
const count=()=>p.evaluate(()=>window.framesDrawn)
async function idle(id){
  await sleep(1200)
  let n=await count()
  for(let i=0;i<14;i++){
    await sleep(290)
    const after=await count()
    if(n&&after===n)return
    n=after
  }
  assert.fail('No idle state after '+id)
}
const point=async id=>{
  const {x,y,width:w,height:h}=await canvas.boundingBox()
  const unit=Math.min(w,h*1.24)
  const bottle=id.startsWith('bottle'),i=+id.at(-1)
  return [x+w/2+(bottle?(i?.213:-.213):.29*(i-1))*unit,y+h/2+(bottle?-.135:.064)*unit]
}
// Quick renderer pass can start from a legal, partially served dinner.
const early=['take','arrive','pour0','pour0','bottle0','pour1','bottle1','pour1','pour2','pour2']
let g=(QUICK?[...early,'invite','pour0']:early.slice(0,2)).reduce(playFeast,newFeast())
await p.addInitScript(({g,k})=>{
  if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(g))
  window.framesDrawn=0
  for(const [proto,name] of [[window.WebGL2RenderingContext?.prototype,'drawElements'],[CanvasRenderingContext2D.prototype,'drawImage']]){
    if(!proto)continue
    const func=proto[name]
    proto[name]=function(...args){
      if(this.canvas?.closest?.('#feast'))window.framesDrawn++
      return func.apply(this,args)
    }
  }
},{g,k:feastKey})
async function move(a,still=false){
  const next=playFeast(g,a)
  assert.equal(g===next,still,'Unexpected model step '+a+' at '+g.history)
  if(a.startsWith('pour')||a.startsWith('bottle'))await p.touchscreen.tap(...await point(a))
  else await tap(a)
  await mode(next.mode)
  assert.deepEqual(await read(),next,'Unexpected touch '+a+' at '+g.history)
  g=next
  console.log(g.year,a,still?'blocked':g.mode)
}
async function landscape(width,height){
  await p.setViewportSize({width,height})
  await sleep(550)
  assert.deepEqual(await game.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),[0,0])
}
try{
  const clock=Date.parse('2027-11-07T04:59:59-05:00')
  await p.clock.setFixedTime(clock)
  await p.goto(site+'#long-table',{waitUntil:'domcontentloaded'})
  await mode('serve')
  await idle('initial')
  assert.equal(await game.getAttribute('data-render'),FLAT?'still':'three')
  if(QUICK){
    assert.equal(g.guests[2],'Léa')
    await landscape(844,390)
  }else{
    await shot('opening')
    await move('pour2',true)
    await move('bottle0')
    await move('bottle1')
    await move('pour0')
    await sleep(455)
    await shot('first-pour')
    await idle('first')
    await move('pour0')
    await move('pour0',true)
    await move('bottle0')
    await move('pour1')
    await move('bottle1')
    await move('pour1')
    await idle('mixed')
    await shot('mixed')
    await landscape(844,390)
    await move('pour2')
    await move('pour2')
    assert.equal(score(g),2)
    await idle('night')
    await shot('first-night')
    await move(process.env.INVITE?'invite':'next')
    assert.equal(g.guests[2],process.env.INVITE?'Léa':'Rosa')
    await move('pour0')
  }
  await move('pour0')
  await move('pour1')
  await move('bottle0')
  await move('pour1')
  await move('pour2')
  await move('bottle1')
  await move('pour2')
  await idle('finish')
  assert.ok(g.won)
  assert.equal(score(g),5)
  await shot('second-night')
  await tap('keep')
  const tag=await tasting()
  assert.equal(tag.due,clock+1000)
  assert.equal(tag.choice,null)
  await p.clock.setFixedTime(tag.due+86400000*8)
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await tap('taste')
  await mode('dawn')
  await idle('dawn')
  await shot('blind')
  await landscape(390,844)
  await idle('rotate')
  const {answer}=feastGlasses(tag)
  await p.touchscreen.tap(...await point('pour'+answer))
  assert.deepEqual(await tasting(),{...tag,choice:answer})
  assert.deepEqual(await read(),g)
  await shot('resolved')
  assert.deepEqual(errors,[])
  console.log(FLAT?'fallback':'WebGL',QUICK?'Second night, both bottles, all glasses, rotated late tasting and idle passed':'Both bottles, all glasses, early and full seat blocked, two nights, rotated late tasting and idle passed')
}catch(e){
  console.log(errors)
  await shot('error')
  throw e
}finally{await browser.close()}
