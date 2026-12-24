// Touch replay in a fresh profile. All resources come from the selected build.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {oceanKey,readOcean,readOceanDawn,oceanDawnKey} from './ocean.js'
const {BUILD='dist',FLAT,QUICK,RUN='',DENSITY='1'}=process.env
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const site='https://coolship.test/',path='scratch/v50/case-'+(FLAT?'flat':'gl')+RUN
mkdirSync(path,{recursive:true})
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
  deviceScaleFactor:+DENSITY,timezoneId:'America/New_York'})
const errors=[]
p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
p.setDefaultTimeout(110000)
await p.addInitScript(()=>{
  window.caseDraws=0
  for(const [proto,id] of [[window.WebGL2RenderingContext?.prototype,'drawElements'],[CanvasRenderingContext2D.prototype,'drawImage']]){
    const old=proto?.[id]
    if(old)proto[id]=function(...args){
      if(this.canvas?.closest?.('#ocean .fe-view'))window.caseDraws++
      return old.apply(this,args)
    }
  }
})
const d=p.locator('#ocean[open]'),canvas=d.locator('.fe-view canvas')
const read=async()=>readOcean(await p.evaluate(k=>localStorage.getItem(k),oceanKey))
const sample=async()=>readOceanDawn(await p.evaluate(k=>localStorage.getItem(k),oceanDawnKey))
const wait=ms=>p.waitForTimeout(ms)
const button=k=>d.locator('[data-ocean="'+k+'"]').tap()
const mode=k=>p.locator('#ocean[open][data-mode="'+k+'"]').waitFor()
async function point(where){
  const m=await canvas.evaluate(c=>{
    const {left,top,width:w,height:h}=c.getBoundingClientRect()
    const hd=document.querySelector('#ocean header'),r=hd.getBoundingClientRect()
    const tags=document.querySelector('#ocean .fe-tags').getBoundingClientRect()
    const head=r.left<left+w-3?Math.max(0,Math.min(h*.34,r.bottom-top-parseFloat(getComputedStyle(hd).paddingBottom))):0
    const foot=tags.height&&tags.top<top+h?Math.min(h*.22,h+top-tags.top):0
    return {w,hei:h-head-foot,x:left+w/2,y:top+(h+head-foot)/2}
  })
  const {w,hei,x,y}=m
  if((await d.getAttribute('data-mode'))!=='pack'){
    return [x+Math.min(w,hei)*({left:-.18,right:.18,crate:0}[where]),y+hei*.052]
  }
  const side=w/hei>1.27,s=side?Math.min(w/.77,hei/.365):Math.min(w/.479,hei/.629)
  if(typeof where==='number')return [x+(side?-.168+.124*(where-1):.152*(where-1))*s,y+(side?.044:-.101)*s]
  return [x+s*((side?.202:0)+({left:-.072,right:.072,crate:0}[where])),y+(side?.035:.157)*s]
}
const tap=async where=>{await p.touchscreen.tap(...await point(where));await wait(110)}
const cdp=await p.context().newCDPSession(p)
async function drag(from,to,cancel=false){
  const [x,y]=await point(from),[u,v]=await point(to)
  const send=(kind,a,b)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:a===undefined?[]:[{x:a,y:b}]})
  await send('Start',x,y)
  await send('Move',(x+u)/2,(y+v)/2)
  await send('Move',u,v)
  await send(cancel?'Cancel':'End')
  await wait(180)
}
const picks=async a=>assert.deepEqual((await read()).picks,a)
async function idle(){
  await wait(845)
  let n=await p.evaluate(()=>window.caseDraws)
  for(let i=0;i<30;i++){
    await wait(275)
    const x=await p.evaluate(()=>window.caseDraws)
    if(n===x&&n>0)return
    n=x
  }
  assert.fail('Drawing did not settle')
}
async function shot(label){
  await idle()
  if(!QUICK||label==='pick')await p.screenshot({path:path+'/'+label+'.jpg',quality:94})
  assert.deepEqual(await d.evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]),[0,0])
  console.log(label,(await d.locator('.fe-panel').innerText()).replaceAll('\n',' | '))
}
try{
  await p.clock.setFixedTime(Date.parse('2027-11-07T04:59:58-05:00'))
  await p.goto(site+'#across-the-ocean',{waitUntil:'domcontentloaded'})
  await mode('pack');await shot('letter')
  assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
  if(!QUICK){
    await drag(0,'crate',true);await picks([])
    await drag(0,2);await picks([])
  }
  await drag(0,'crate');await picks([0]);await shot('first')
  if(!QUICK){
    await p.reload({waitUntil:'domcontentloaded'})
    await mode('pack');await idle();await picks([0])
    await drag('left',0);await picks([])
    await p.setViewportSize({width:844,height:390});await shot('wide')
    await tap(1);await picks([1])
    await tap(0);await picks([1,0]);await shot('mistake')
    await tap('left');await picks([0])
    await p.setViewportSize({width:390,height:844});await idle()
  }
  await tap(2);await picks([0,2]);await shot('cafe')
  await tap(1);await picks([0,2])
  await button('send');await mode('ship');await shot('arrived')
  await tap('crate');await mode('pick');await shot('open')
  await tap('right');assert.equal((await read()).selected,2)
  await tap('left');assert.equal((await read()).selected,0);await shot('pick')
  if(!QUICK){
    await button('pour');await mode('pour')
    for(let n=0;n<10;n++)await button('more')
    await button('serve');await mode('finish')
    assert.ok((await read()).won)
    await button('keep')
    const s=await sample()
    await p.clock.setFixedTime(s.due+86400000*8)
    await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
    await button('taste');await mode('dawn');await shot('dawn')
    await tap('right');assert.equal((await sample()).choice,2)
    await shot('trade')
    await tap('left');assert.equal((await sample()).choice,2)
    await button('visit');await button('switch')
    await mode('ship');await picks([0,1])
    await idle();await tap('crate');await mode('pick');await shot('new-pair')
    await tap('right');assert.equal((await read()).selected,1)
  }
  assert.deepEqual(errors,[])
  console.log(FLAT?'Fallback':'WebGL','parcel taps, drag, crate opening, selection and idle passed',QUICK?'quick':'including cancellation, rotation, reload and a week-late trade')
}catch(e){
  console.log((await d.innerText({timeout:1000}).catch(()=>'')))
  await p.screenshot({path:path+'/error.jpg'})
  throw e
}finally{await browser.close()}
