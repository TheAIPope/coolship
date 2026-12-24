// Production touch test with an unrelated night cask already in progress.
// Run FLAT=1 for the canvas fallback at four sizes, PORTABLE=1 for standalone.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {newGame} from './sim.js'
import {bookKey,beginNight,layDown} from './night-watch.js'
const base='https://coolship.test/',flat=!!process.env.FLAT,portable=!!process.env.PORTABLE,empty=!!process.env.EMPTY
const dir='scratch/v28/demo-'+(flat?'flat':'gl')+(portable?'-portable':'')+(empty?'-empty':'')
mkdirSync(dir,{recursive:true})
const now=+new Date('2027-03-13T21:30:00-05:00')
const farm=newGame(388)
farm.barrels[3].name='Real cherries'
const night=beginNight(farm.barrels[3],171,now-10000)
layDown(night,0,now-1000)
const saved=empty?{}:{
  'coolship-v1':JSON.stringify({game:farm,moving:!flat}),
  'coolship-journey-1':JSON.stringify({screen:'farm'}),
  'coolship-last-bottle-1':JSON.stringify({s:newGame(989),keep:true}),
  [bookKey]:JSON.stringify({rev:75,active:night,shelf:[],count:0})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},timezoneId:'America/New_York',reducedMotion:flat?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,280))})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
p.setDefaultTimeout(flat?8000:50000)
await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==base.slice(0,-1)||!/^[\w.\/-]*$/.test(u.pathname)||portable&&u.pathname!=='/')return r.abort()
  return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
})
await p.clock.setFixedTime(now)
await p.addInitScript(s=>{
  if(!sessionStorage.getItem('fixture')){
    sessionStorage.setItem('fixture','seeded')
    for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)
  }
  window.morningCalls=0
  for(const key of ['drawElements','drawArrays']){
    const original=WebGL2RenderingContext.prototype[key]
    WebGL2RenderingContext.prototype[key]=function(...args){
      if(this.canvas.closest('#morning'))window.morningCalls++
      return original.apply(this,args)
    }
  }
},saved)
const same=async()=>{
  const actual=await p.evaluate(()=>({...localStorage}))
  for(const k of ['coolship-v1','coolship-last-bottle-1',bookKey,'coolship-journey-1'])assert.equal(actual[k],saved[k],k+' modified')
}
const table=p.locator('#morning[open]')
const show=async mode=>p.locator('#morning[open][data-mode="'+mode+'"]').waitFor()
const art=table.locator('canvas')
const tap=(id,key='morning')=>p.locator('[data-'+key+'="'+id+'"]:visible').last().tap()
const hit=async(x,y)=>{
  const r=await art.boundingBox()
  await art.tap({position:{x:r.width*x,y:r.height*y}})
}
const shot=async (name,room=table)=>{
  await p.waitForTimeout(flat?110:600)
  const dims=await room.evaluate(el=>[el.clientWidth,el.clientHeight,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,el.querySelector('canvas')?.clientHeight])
  console.log(name,dims.join('/'))
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:90})
  assert.ok(dims[2]<=1,name+' horizontal overflow')
  if(room===table)assert.ok(dims[3]<=1,name+' vertical overflow')
}
const little=p.locator('#little-cellar[open]')
const caseRoom=p.locator('#last-case[open]')
const signed=p.locator('#signature-room[open]')
const images=async()=>{
  const file=p.waitForEvent('download')
  await tap('save')
  const download=await file
  assert.match(download.suggestedFilename(),/Coolship-.*\.png$/)
  const data=readFileSync(await download.path())
  assert.equal(data.readUInt32BE(16),1280)
  assert.equal(data.readUInt32BE(20),1600)
}
try{
  await p.goto(base+'#morning')
  await show('table')
  await p.evaluate(()=>document.fonts.ready)
  await shot('01')
  await same()
  if(!flat){
    const count=await p.evaluate(()=>morningCalls)
    assert.ok(count>0)
    await p.waitForTimeout(460)
    assert.equal(await p.evaluate(()=>morningCalls),count,'table has a continuous rendering loop')
    console.log('WebGL calls stable at',count)
  }
  await tap('case')
  await caseRoom.waitFor()
  await tap('give','case')
  await tap('close','case')
  await show('table')
  assert.equal(await table.locator('[data-morning=case]').count(),0)
  await same()
  await p.reload()
  await show('table')
  await table.locator('[data-morning=case]').waitFor()
  const sizes=flat?[[390,844],[320,568],[568,320],[844,390]]:[[390,844]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await show('table')
    await shot('02-'+width)
    const rect=await art.boundingBox()
    await p.mouse.move(rect.x+rect.width*.3,rect.y+rect.height*.4)
    await p.mouse.down()
    await p.mouse.move(rect.x+rect.width*.49,rect.y+rect.height*.5)
    await p.mouse.up()
    await show('table')
    if(width===390){
      await hit(.77,.45)
      await signed.waitFor()
      await tap('close','sig')
      await show('table')
      await p.waitForTimeout(flat?120:650)
      await hit(.59,rect.width/rect.height<=1?.78:.81)
      await caseRoom.waitFor()
      await tap('close','case')
      await show('table')
      await p.waitForTimeout(flat?120:650)
      await hit(.30,.4)
    }else await tap('watch')
    await little.waitFor()
    await shot('03-'+width,little)
    await tap('hunch:'+(width===320?'0':'1'),'little')
    await tap('draw','little')
    await p.locator('#little-cellar[data-mode=reading]').waitFor()
    await shot('04-'+width,little)
    assert.match(await little.innerText(),width===320?/apple skin/i:/called it/i)
    await tap('close','little')
    await show('table')
    await shot('05-'+width)
    await tap('page')
    await show('page')
    await shot('06-'+width)
    assert.doesNotMatch(await art.getAttribute('aria-label'),/Sunday Lace|Red Bell/)
    await tap('back')
    await tap('case')
    await tap('give','case')
    await tap('close','case')
    await show('table')
    await shot('07-'+width)
    await tap('signature')
    await tap('taste','sig')
    await tap('compare','sig')
    await tap('close','sig')
    await show('page')
    await shot('08-'+width)
    for(const name of ['Last Leaves','Sunday Lace','Red Bell'])assert.ok((await art.getAttribute('aria-label')).includes(name))
    if(width===390||width===568){
      await tap('zoom')
      await p.locator('#morning[data-zoom=yes]').waitFor()
      assert.ok((await art.boundingBox()).width>=width-4)
      await p.keyboard.press('Escape')
      await p.locator('#morning[data-zoom=no]').waitFor()
    }
    if(width===390)await images()
    await same()
    if(width!==sizes.at(-1)[0])await tap('again')
  }
  await p.setViewportSize({width:390,height:844})
  await tap('own')
  await little.waitFor()
  assert.equal(await little.getAttribute('data-mode'),empty?'choose':'resting')
  await same()
  if(empty){
    await tap('oak:0','little')
    await tap('guess:1','little')
    const readNight=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),bookKey)
    const book=await readNight()
    assert.equal(book.active.waiting.due,+new Date('2027-03-14T05:00:00-04:00'))
    assert.equal(book.active.vat.step,0)
    await p.clock.setFixedTime(book.active.waiting.due+7*86400000)
    await p.reload()
    await p.locator('#little-cellar[open][data-mode=ready]').waitFor()
    await tap('draw','little')
    await tap('keepsake','little')
    await show('page')
    await shot('09-solo')
    const card=await art.getAttribute('aria-label')
    assert.ok(card.includes(book.active.batch))
    assert.doesNotMatch(card,/Sunday Lace|Red Bell|Rehearsal/)
    await tap('resume')
    await p.locator('#little-cellar[open][data-mode=reading]').waitFor()
    assert.equal((await readNight()).active.reveals.length,1)
    await tap('close','little')
    await p.locator('#welcome[data-stage=select]').waitFor()
  }
  else{
    assert.match(await little.innerText(),/Real cherries/)
    await tap('close','little')
    await p.locator('#commands nav [data-a=journal]').tap()
    await p.locator('#panel [data-a="journal:3"]').tap()
    await p.locator('#panel [data-a=morning-demo]').tap()
    await show('table')
    await tap('later')
    await p.locator('#panel[open] [data-a=morning-demo]').waitFor()
    await same()
  }
  assert.deepEqual(errors,[])
  console.log('Morning rounds passed',flat?'fallback':'WebGL',portable?'standalone':'production',empty?'newcomer':'active cask')
}catch(e){
  console.log(await p.evaluate(()=>[location.hash,document.body.className,document.body.innerText.slice(-470)]))
  await p.screenshot({path:dir+'/failure.jpg'}).catch(()=>{})
  throw e
}finally{await browser.close()}
