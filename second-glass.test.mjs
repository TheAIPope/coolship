// Run after a build. Test the actual static game without opening a server.
// The practice shortcut, including a new farm and an unfinished story, must
// not change either save even when a taste is retried or a mark is drawn.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {lastBottle} from './promise.js'

const dir='scratch/glass18'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const short=!!process.env.SHORT
const url='https://brew.test/#second-glass'
try {
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:short?'reduce':'no-preference'})
page.setDefaultTimeout(24500)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,180))})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,180));console.log(errors.at(-1))}})
await page.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.hostname!=='brew.test'||!/^[a-zA-Z0-9_.\/-]*$/.test(u.pathname))return r.abort()
 return r.fulfill({path:'dist/'+(u.pathname.slice(1)||'index.html')})
})
const original=lastBottle(17,2)
original.step='kettle'
await page.addInitScript(r=>{
 if(!localStorage.getItem('coolship-last-bottle-1')){
  localStorage.setItem('coolship-last-bottle-1',JSON.stringify(r))
  localStorage.setItem('coolship-v1',JSON.stringify({game:r.s,moving:true}))
 }
},original)
const read=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('coolship-tasting-rehearsal')))
const shot=async name=>{
 await page.waitForTimeout(330)
 const h=await page.locator('#heir').evaluate(e=>[e.clientHeight,e.scrollHeight])
 console.log(name,h.join('/'),(await read())?.step)
 await page.screenshot({path:dir+'/'+name+'.png'})
}
const act=(a,kind='story')=>page.locator('[data-'+kind+'="'+a+'"]:visible').tap()
const tap=k=>act(k,'tap')
const cdp=await page.context().newCDPSession(page)
const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]})
const point=async selector=>{
 const {x,y,width,height}=await page.locator(selector).boundingBox()
 return [x+width/2,y+height/2]
}
try{
 await page.goto(url)
 await page.waitForSelector('#scene.ready')
 await shot('empty')
 if(!short){
  const handle=await point('[data-tap=spigot]')
  await send('Start',...handle)
  await page.waitForTimeout(510)
  await send('End')
  await shot('partial')
  assert.equal((await read()).trial,undefined)
 }
 await tap('draw')
 await page.waitForSelector('[data-tap=mix1]')
 await shot('plain')
 await tap('mix3')
 if(!short)await shot('jug')
 await page.waitForSelector('[data-tap=remember]')
 await shot('blend')
 const [x,y]=await point('[data-tap=swirl]')
 await send('Start',x,y)
 await send('Move',x+37,y-4)
 await send('End')
 assert.match(await page.locator('.tap-reading').innerText(),/hay/i)
 assert.match(await page.locator('.tap-reading').innerText(),/loft/i)
 await tap('plain')
 await tap('mix1')
 await page.waitForSelector('[data-tap=remember]')
 await page.reload()
 await page.waitForSelector('#scene.ready')
 assert.deepEqual((await read()).trial.tasted,[3,1])
 assert.equal((await read()).trial.partner,1)
 assert.ok((await read()).s.barrels.slice(0,4).every(b=>b.liters===240))
 await shot('remember')
 for(const [width,height] of [[844,390],[568,320],[320,568],[1440,880],[390,844]]){
  await page.setViewportSize({width,height})
  await shot('mix-'+width)
  const space=await page.locator('.spigot-space').boundingBox()
  assert.ok(space.height>105&&space.width>width*.62,'Space for glass '+JSON.stringify(space))
  const b=await page.locator('[data-tap=remember]').boundingBox()
  assert.ok(b.x>=0&&b.y+b.height<=height+1&&b.x+b.width<=width+1,JSON.stringify(b))
 }
 await tap('remember')
 await shot('decision')
 await act('chalk')
 await act('pear','chalk')
 const [a,b]=await point('[data-chalk-pad]')
 await send('Start',a-24,b+25)
 await send('Move',a+32,b+28)
 await send('End')
 await shot('chalk')
 await act('save','chalk')
 assert.ok((await read()).s.barrels[3].chalk)
 await shot('marked')
 await act('retryGlass')
 await tap('remember')
 await act('keep')
 await page.waitForSelector('#heir[data-phase="kettle"]')
 assert.equal((await read()).s.firstGlass.partner,1)
 const current=()=>page.evaluate(()=>[JSON.parse(localStorage.getItem('coolship-last-bottle-1')),JSON.parse(localStorage.getItem('coolship-v1')).game])
 assert.deepEqual(await current(),[original,original.s])
 await act('pause')
 await act('leave')
 await page.waitForSelector('[data-welcome="resume"]')
 assert.deepEqual(await current(),[original,original.s])
 assert.deepEqual(errors,[])
 console.log('Second glass, tilt, save, chalk, retry and practice isolation passed')
}catch(e){
 console.log((await page.locator('body').innerText()).slice(-520))
 await page.screenshot({path:dir+'/error.png'})
 throw e
}
}finally{await browser.close()}
