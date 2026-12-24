// Tap through the shipped build. The clock and touchscreen are controlled,
// the app is unchanged. No prepared saves, game calls or internet requests.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {readFrost,readFrostDawn,frostKey,frostDawnKey,season,samples} from './frost.js'
const {BUILD='dist',RUN=''}=process.env
const dir='scratch/v51/season'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'America/New_York'})
const base='https://coolship.test/'
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  assert.equal(u.origin+'/',base)
  return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const frost=p.locator('#frost[open]'), menu=p.locator('#road[open]')
const tap=async ids=>{for(const id of ids.split(' '))await frost.locator('[data-frost="'+id+'"]').tap({timeout:8000})}
const text=()=>frost.innerText()
const read=async()=>readFrost(await p.evaluate(k=>localStorage.getItem(k),frostKey))
const tag=async()=>readFrostDawn(await p.evaluate(k=>localStorage.getItem(k),frostDawnKey))
let checks=0
async function layouts(id,el=frost,all=false){
  for(const [width,height] of all?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]]){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>document.fonts.ready)
    await p.clock.runFor(64)
    if(el===frost){
      const painted=await el.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(c.width>>1,c.height>>1,1,1).data[3])
      assert.equal(painted,255,'frame missing '+id)
    }
    const sizes=await el.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,...[...d.querySelectorAll('button')].filter(b=>b.clientWidth>0).map(b=>b.getBoundingClientRect().height)])
    await p.screenshot({path:dir+'/'+id+'-'+width+'.jpg',quality:91})
    assert.equal(sizes[0],0,id+' horizontal '+width)
    if(el===frost)assert.equal(sizes[1],0,id+' vertical '+width)
    assert(Math.min(...sizes.slice(2))>=43.9,id+' controls '+width)
    checks++
  }
  console.log(id,(await el.innerText()).replaceAll('\n',' ').slice(0,192))
}
const reload=async()=>{
  const [prev,held]=await Promise.all([read(),tag()])
  await p.reload()
  await frost.waitFor()
  assert.deepEqual(await read(),prev)
  assert.deepEqual(await tag(),held)
}
try{
  const morning=Date.parse('2027-02-17T05:00:00-05:00')
  await p.clock.install({time:new Date(morning-90000)})
  await p.clock.pauseAt(new Date(morning-60000))
  await p.goto(base+'#games')
  await menu.waitFor()
  await layouts('modes',menu,true)
  await menu.locator('[data-road=frost]').tap()
  await frost.waitFor()
  await layouts('entry',frost,true)
  await tap('share right wait wait')
  assert.equal((await read()).cool,8)
  await layouts('gust')
  await tap('wait help')
  await layouts('rewind',frost,true)
  assert.match(await text(),/only Bay open/)
  await tap('back help rewind')
  await reload()
  assert.equal((await read()).turn,2)
  await tap('wait rack partner wait wait wait rack keep')
  assert.equal((await tag()).due,morning)
  await layouts('kept',frost,true)
  assert.match((await text()).toLowerCase(),/vanilla/)
  await tap('next full right wait wait wait wait wait rack')
  await tap('next full wait right wait wait wait wait wait rack')
  await tap('next share wait wait right wait rack partner wait wait wait rack')
  await reload()
  await tap('next full right wait wait wait wait wait wait rack')
  await tap('next share right wait wait wait rack partner wait right wait wait rack')
  await layouts('finish')
  await tap('barrel')
  await layouts('signature')
  assert.match(await text(),/Two names/)
  await tap('back')
  assert.deepEqual(season(await read()),{own:9,share:3,won:true,done:6})
  await tap('book')
  await layouts('winter')
  await tap('night1 share wait right wait wait rack partner wait wait wait rack')
  assert.deepEqual(season(await read()),{own:8,share:4,won:true,done:6})
  await layouts('apprentice')
  assert.match(await text(),/young brewer/)
  await tap('next full')
  await reload()
  const pending=await read()
  await p.clock.fastForward(60000+8*86400000)
  await tap('taste')
  await layouts('blind',frost,true)
  assert.doesNotMatch(await text(),/I remember/)
  await tap('remember')
  await layouts('recall')
  assert.match(await text(),/I remember vanilla/)
  await tap('glass'+(1-samples(await tag()).answer))
  await layouts('wrong')
  await tap('visit cancel back')
  assert.deepEqual(await read(),pending)
  await tap('taste visit switch')
  assert.equal((await read()).bonus,true)
  assert.deepEqual((await read()).ledger,pending.ledger)
  await reload()
  await tap('share left wait wait wait wait wait wait wait help')
  await layouts('slow')
  await tap('rewind')
  assert((await read()).turn<6)
  await reload()
  assert.deepEqual(errors,[])
  console.log('Passed',checks,'checks. Two full season wins, last viable watch twice, missed week, hint and incorrect answer retained the ledger.')
}finally{await browser.close()}
