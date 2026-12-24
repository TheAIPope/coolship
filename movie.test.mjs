// Verify the Wi-Fi package from local files, including the portrait MP4 track.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
// Check the WebKit download path in Chromium against a host with no ranges.
const fullFile=!!process.env.FULL_FILE
if(fullFile)await page.addInitScript(()=>Object.defineProperty(navigator,'vendor',{value:'Apple Computer, Inc.'}))
const errors=[]
page.on('pageerror',e=>errors.push(e))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const types={html:'text/html',js:'text/javascript',jpg:'image/jpeg',webp:'image/webp',png:'image/png',css:'text/css',woff2:'font/woff2',mp4:'video/mp4',mp3:'audio/mpeg'}
await page.route('**/*',r=>{
 const p=new URL(r.request().url()).pathname.slice(1)||'index.html'
 if(!/^[a-zA-Z0-9._/-]+$/.test(p)||p.includes('..'))return r.abort()
 const data=readFileSync('dist/'+p)
 const type=types[p.split('.').pop()]
 const range=r.request().headers()['range']
 if(range&&!fullFile){
   const [start,end]=range.slice(6).split('-')
   const from=Number(start),to=end?Number(end):data.length-1
   return r.fulfill({status:206,headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+from+'-'+to+'/'+data.length},contentType:type,body:data.subarray(from,to+1)})
 }
 return r.fulfill({body:data,contentType:type})
})
try{
  await page.goto('https://game.test/#film',{waitUntil:'domcontentloaded'})
  await page.screenshot({path:'/tmp/phone-first.png'})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.3)
  const stats=await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.muted])
  assert.deepEqual(stats,[720,1280,25,true])
  assert.equal(await page.locator('video').evaluate(v=>v.currentSrc.startsWith('blob:')),fullFile)
  await page.locator('#pause-film').tap()
  assert.equal(await page.locator('video').evaluate(v=>v.paused),true)
  await page.locator('#film-sound').tap()
  assert.equal(await page.locator('video').evaluate(v=>v.muted),false)
  await page.locator('#pause-film').tap()
  await page.screenshot({path:'/tmp/phone-playback.png'})
  await page.waitForSelector('body:not(.watching)',{state:'attached',timeout:47000})
  assert.equal(await page.locator('video').evaluate(v=>v.paused && v.currentTime>24.95),true)
  await page.locator('[data-a=walk]').tap()
  await page.waitForSelector('body.walking',{state:'attached'})
  await page.locator('[data-a=return]').tap()
  await page.locator('[data-a=settings]').tap()
  await page.locator('[data-a=tour]').tap()
  await page.waitForFunction(()=>{
    const v=document.querySelector('video')
    return !v.paused&&v.currentTime>.25&&v.currentTime<10
  })
  await page.locator('#skip').tap()
  await page.waitForSelector('body:not(.watching)',{state:'attached'})
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('#scene.ready')
  assert.ok(!await page.locator('#skip').isVisible())
  assert.deepEqual(errors,[])
  console.log('Portrait autoplay, audio, pause, end, entry, replay, skip, reload passed')
}finally{console.log(errors);await browser.close()}
