// Exercise the real touch controls against an in-memory production build.
// GL=1 also runs the 3D room. No live site or saved brewery is touched.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from 'vite'
import {newGame,advance,release} from './sim.js'

const out='scratch/supper19',origin='https://supper.test',key='coolship-v1'
mkdirSync(out,{recursive:true})
const result=await build({configFile:false,base:'./',logLevel:'error',build:{write:false}})
const files=new Map((result[0]||result).output.map(o=>[o.fileName,o.code||o.source]))
const args=process.env.GL?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...args]})
const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
page.setDefaultTimeout(28000)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,220))})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
const shot=async name=>{
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:out+'/'+name+'.jpg',quality:85})
  const size=await page.locator('#panel section').evaluate(el=>({
    height:el.clientHeight,content:el.scrollHeight,width:el.clientWidth,across:el.scrollWidth
  }))
  console.log(name,size)
  assert.ok(size.across<=size.width+1,'Dialog requires sideways scrolling')
  if(name==='invite-wide'||name.startsWith('hit-'))assert.ok(size.content<=size.height+1,'Choices obscured on '+name)
}
const btn=name=>page.locator('#panel[open] [data-a="'+name+'"]:visible').first()
const tap=name=>btn(name).tap()
const game=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).game,key)
const volumes=s=>s.barrels.map(b=>b.liters)
const market=async()=>{
  await page.locator('#hud [data-a=tools]').tap()
  await tap('market')
  await tap('supper')
}
try{
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1)||'index.html'
    if(url.origin!==origin||!/^[\w./-]+$/.test(file)||file.includes('..'))return route.abort()
    const ext=file.split('.').at(-1)
    const contentType=({css:'text/css',js:'application/javascript',html:'text/html',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',mp4:'video/mp4',woff2:'font/woff2',png:'image/png'})[ext]
    if(files.has(file))return route.fulfill({body:Buffer.from(files.get(file)),contentType})
    if(existsSync('public/'+file))return route.fulfill({path:'public/'+file})
    return route.abort()
  })
  const s=newGame(28)
  release(s,{1:10,2:10},'First Rain')
  advance(s)
  s.guided=true
  await page.addInitScript(({s,key})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({game:s,moving:false}))
  },{s,key})
  await page.goto(origin+'/#brewery')
  if(process.env.GL)await page.waitForSelector('#scene.ready')
  await market()
  await shot('invitation')
  assert.match(await page.locator('.supper').innerText(),/First Rain/)
  await page.setViewportSize({width:844,height:390})
  await shot('invite-wide')
  await page.setViewportSize({width:390,height:844})
  await tap('supper-pair:2')
  await shot('pair')
  await tap('supper-pour:21')
  assert.ok(await btn('supper-check').isDisabled())
  await shot('miss')
  await tap('supper-pour:22')
  await shot('hit')
  for(const [width,height] of [[320,568],[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await shot('hit-'+width)
    const r=await btn('supper-check').boundingBox()
    assert.ok(r.y+r.height<=height,'Review button clipped at '+width)
  }
  await tap('supper-check')
  await tap('supper-review')
  await tap('supper-check')
  assert.deepEqual(volumes(await game()),volumes(s))
  assert.equal((await game()).cash,s.cash)
  const name='Sundays & Rain'
  await page.locator('#supper-label').fill(name)
  await shot('checkout')
  await tap('supper-send')
  await shot('receipt')
  assert.match(await page.locator('.supper .ad-earned').innerText(),/Craft point earned/)
  const delivered=await game(),r=delivered.releases[0]
  assert.equal(r.name,name)
  assert.equal(r.bottles,40)
  assert.equal(delivered.cash,s.cash+r.price)
  assert.deepEqual(volumes(delivered),volumes(s).map((v,i)=>v-(r.amounts[i+1]||0)))
  await tap('supper-book')
  assert.ok(!(await page.locator('.supper').innerText()).includes(r.supper.reply))
  await page.reload()
  await market()
  await shot('waiting')
  await tap('advance')
  await tap('next')
  await page.waitForSelector('#panel[open]',{state:'hidden'})
  assert.equal((await game()).turn,s.turn+1)
  await market()
  await shot('return')
  assert.ok((await page.locator('.supper').innerText()).includes(r.supper.reply))
  await tap('supper-book')
  await shot('book')
  const chapter=await page.locator('.supper').innerText()
  assert.ok(chapter.includes(name)&&chapter.includes(r.supper.reply))
  await tap('archive:0')
  assert.ok((await page.locator('#panel').innerText()).includes(name))
  assert.equal((await game()).releases.length,2)
  assert.deepEqual(errors,[])
  console.log('Louise’s table passed')
}catch(e){
  console.error((await page.locator('body').innerText()).slice(-520))
  await page.screenshot({path:out+'/error.jpg'})
  throw e
}finally{await browser.close()}
