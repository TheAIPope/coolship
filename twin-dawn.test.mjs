// A sealed 2002 vintage and a different, unfinished brew on the same phone.
// All traffic is fulfilled from production files on disk.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {newTwin,playTwin,readTwin,twinKey,twinDawnKey,sealTwin,twinGlasses} from './twin.js'
const {BUILD='dist',FLAT,RUN=''}=process.env
const dir='scratch/v46/visit'+RUN+(FLAT?'flat':'gl')
mkdirSync(dir,{recursive:true})
const original=['fill',[[.3,.1],[.8,.3],[.5,.9]],'stamp','age','taste0','taste1','sell1','taste0',
  'age','taste0','bench','a','a','a','a','serve'].reduce(playTwin,newTwin())
const before=Date.parse('2027-11-07T04:59:59-05:00')
const tag=sealTwin(original,before)
const {answer}=twinGlasses(tag)
const fresh=playTwin(playTwin(original,'new'),'fill')
const errors=[],site='https://coolship.test/'
const chrome=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
try{
  const p=await chrome.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    timezoneId:'America/New_York',reducedMotion:FLAT?'reduce':'no-preference'})
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.setDefaultTimeout(60000)
  await p.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(u.origin!==site.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
  })
  await p.clock.setFixedTime(tag.due+7*86400000)
  await p.addInitScript(store=>{
    if(sessionStorage.seeded)return
    sessionStorage.seeded='1'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,JSON.stringify(v))
  },{[twinKey]:fresh,[twinDawnKey]:tag})
  const raw=k=>p.evaluate(k=>localStorage.getItem(k),k)
  const twin=a=>p.locator('#twins[open] [data-twin="'+a+'"]')
  const mode=m=>p.locator('#twins[open][data-mode='+m+']').waitFor()
  const snap=async name=>{
    await p.waitForTimeout(650)
    await p.screenshot({path:dir+'/'+name+'.jpg',quality:91})
  }
  await p.goto(site+'#games',{waitUntil:'domcontentloaded'})
  const entry=p.locator('#road[open] [data-road=twins]')
  await entry.waitFor()
  assert.match(await entry.innerText(),/Taste now/)
  await entry.tap()
  await mode('mark')
  await twin('taste').tap()
  await mode('dawn')
  assert.match(await p.locator('#twins header').innerText(),/2002/)
  assert.equal(await p.locator('#twins').getAttribute('data-render'),FLAT?'still':'three')
  await snap('trial')
  await p.setViewportSize({width:844,height:390})
  await snap('rotate')
  const c=await p.locator('#twins .tw-view canvas').boundingBox()
  const scale=Math.min(c.width/4.56,c.height/3.91)
  const x=FLAT?(answer?1.74:.935):(answer?1.04:-.42)
  await p.touchscreen.tap(c.x+c.width/2+x*scale,c.y+c.height/2+(FLAT?.7:.45)*scale)
  assert.equal(JSON.parse(await raw(twinDawnKey)).choice,answer)
  await p.setViewportSize({width:390,height:844})
  await snap('reveal')
  await twin('follow').tap()
  await mode('replay')
  await twin('cancel').tap()
  await mode('dawn')
  await twin('back').tap()
  await mode('mark')
  assert.deepEqual(readTwin(await raw(twinKey)),fresh)
  await twin('taste').tap()
  await twin('follow').tap()
  await twin('restore').tap()
  await mode('taste')
  assert.deepEqual(readTwin(await raw(twinKey)),playTwin(original,'again'))
  for(const a of ['taste0','taste1','sell0','taste1','age','taste1','bench','b','b','b','b','serve'])await twin(a).tap()
  await mode('result')
  assert.equal(readTwin(await raw(twinKey)).won,true)
  assert.match(await p.locator('#twins .tw-panel').innerText(),/Last · Sold № 31/)
  await snap('won')
  assert.deepEqual(JSON.parse(await raw(twinDawnKey)),{...tag,choice:answer})
  assert.deepEqual(errors,[])
  console.log(FLAT?'fallback':'WebGL','ready from Game modes, week-late 2002 glass tapped after rotation, kept newer brew on cancel, replayed from chalk to a win')
}finally{await chrome.close()}
