// Landscape, start from the ordinary menu, retry the vintage and leave for
// the real cellar. Use only the release HTML and normal browser input.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const {BUILD='dist',RUN='quick',FLAT}=process.env
const root='scratch/v39/'+RUN
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390},reducedMotion:'reduce'})
const errors=[],url='https://sunday.test/'
p.setDefaultTimeout(35000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!==url.slice(0,-1))return r.abort()
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const d=p.locator('#quiet-visit')
const raw=()=>p.evaluate(()=>localStorage.getItem('coolship-quiet-years-1'))
const tap=async(...ids)=>{for(const a of ids)await d.locator('[data-q='+a+']').tap()}
async function check(phase,file=phase){
  await p.locator('#quiet-visit[data-phase='+phase+']').waitFor()
  await p.waitForTimeout(320)
  await p.screenshot({path:root+'/'+file+'.jpg',quality:85})
  const off=await d.evaluate(node=>Array.from(node.querySelectorAll('button')).filter(b=>{
    const r=b.getBoundingClientRect()
    return r.bottom>innerHeight+.5||r.right>innerWidth+.5||r.left<0||r.top<0||r.height<39||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }).map(b=>b.dataset.q))
  console.log(phase,off)
  assert.deepEqual(off,[])
}
const jump=async a=>{await tap(a);if(!FLAT)await tap('jump')}
try{
  await p.goto(url+'#games')
  await p.locator('[data-road=quiet]').tap()
  await check('door')
  if(!FLAT)await p.locator('body.walking:not(.fallback) #world:visible').waitFor()
  await tap('open')
  await check('choose')
  await jump('cellar')
  await check('cellar')
  await tap('step','step','step')
  const half=await raw()
  await p.reload()
  await check('cellar','half')
  assert.equal(await raw(),half)
  await tap('step','step','step','serve')
  await check('report')
  await jump('next')
  await check('attic')
  await tap('more','more')
  await check('attic','raised')
  await tap('test','finish')
  await check('result')
  await tap('letter')
  await check('letter')
  await tap('back','new','open')
  await jump('attic')
  await tap('test','retry','more','more','more','more','more','test')
  await jump('next')
  await tap('step','serve','retry','step','step','step','step','step','step','step','step','serve','finish')
  await check('result','lost')
  await tap('letter')
  await check('letter','note')
  const lost=await raw()
  await tap('back','exit')
  await p.locator('#road[open] [data-road=walk]').tap()
  if(!FLAT)await p.locator('body.walking:not(.sunday):not(.legacy) #world:visible').waitFor()
  else await p.locator('#panel[open]').waitFor()
  assert.equal(await raw(),lost)
  assert.deepEqual(errors,[])
  console.log('Menu, two shortcuts, partial glass reload, letter, two misses, replay and cellar exit passed')
}catch(e){
  console.error(errors)
  await p.screenshot({path:root+'/failed.jpg'})
  throw e
}finally{await browser.close()}
