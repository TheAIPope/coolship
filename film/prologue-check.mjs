// Run from the source root after film/prologue.mjs --render. All routes are local.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'vite'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const dir='scratch/prologue'
mkdirSync(dir,{recursive:true})
const entry=resolve('prologue-test.js')
const built=await build({configFile:false,base:'./',logLevel:'error',plugins:[{
  name:'prologue-test',
  resolveId(id){if(id===entry)return id},
  load(id){
    if(id===entry)return `
      import '@fontsource/eb-garamond/latin-500.css'
      import '@fontsource/cormorant-garamond/latin-600.css'
      import '@fontsource/source-sans-3/latin-600.css'
      import './style.css'
      import {setScene} from './scene.js'
      import {lastBottle} from './promise.js'
      import {prologue} from './prologue.js'
      document.querySelector('#casks').innerHTML=Array.from({length:6},()=>'<button class="cask" data-nick=""><span></span></button>').join('')
      setScene(lastBottle(13).s,false,false)
      window.finished=0;window.sound=false;window.hero=2
      const ready=document.createElement('button')
      document.body.append(ready)
      ready.textContent='Begin'
      Object.assign(ready.style,{position:'absolute',top:'2px',left:'2px',zIndex:10})
      ready.onclick=()=>window.clean=prologue({hero:window.hero,sound:window.sound,toggleSound(){window.sound=!window.sound},done(){window.finished++}})
      window.started=true
    `
  }
}],build:{write:false,rollupOptions:{input:entry}}})
const assets=(built[0]||built).output
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 const script=assets.find(x=>x.type==='chunk').code
 const css=assets.find(x=>x.fileName.endsWith('.css')).source
 const html=readFileSync('index.html','utf8').replace('<script type="module" src="/main.js"></script>','<link rel="stylesheet" href="./assets/fonts.css"><script type="module" src="./prologue-check.js"></script>')
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message.slice(0,240));console.error(errors.at(-1))})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,150))})
 await page.route('**/*',r=>{
   const path=new URL(r.request().url()).pathname.slice(1)
   if(!path)return r.fulfill({body:html,contentType:'text/html'})
   if(path==='prologue-check.js')return r.fulfill({body:script,contentType:'text/javascript'})
   if(path==='assets/fonts.css')return r.fulfill({body:css,contentType:'text/css'})
   const f=assets.find(x=>x.fileName===path)
   if(f)return r.fulfill({body:Buffer.from(f.source),contentType:'font/woff2'})
   if(/^materials\/[\w.-]+$/.test(path)||path==='tour.mp3')return r.fulfill({path:'public/'+path})
   if(path==='Dawn.mp4')return r.fulfill({path:process.env.DAWN_PROOF||'public/Dawn.mp4',contentType:'video/mp4'})
   return r.abort()
 })
 const go=()=>page.getByRole('button',{name:'Begin'}).tap()
 const act=name=>page.locator('[data-dawn="'+name+'"]').tap()
 const shot=key=>page.screenshot({path:dir+'/'+key+'.png'})
 const elapsed=()=>page.locator('#prologue video').evaluate(v=>v.currentTime)
 await page.goto('http://dawn.test/',{waitUntil:'networkidle',timeout:65000})
 await page.waitForFunction(()=>window.started,{},{timeout:65000})
 await page.evaluate(()=>document.fonts.ready)
 await page.evaluate(()=>Object.defineProperty(navigator,'vendor',{value:'Apple Computer, Inc.',configurable:true}))
 await go()
 await page.waitForFunction(()=>document.querySelector('#prologue video')?.currentTime>0.2)
 await act('pause')
 let t=await elapsed()
 assert.match(await page.locator('.dawn-text p').innerText(),/grandmother/)
 await shot('marie')
 await act('sound')
 await page.waitForTimeout(280)
 assert.equal(await elapsed(),t)
 await act('pause')
 await page.waitForTimeout(430)
 assert.ok(await elapsed()>t)
 await act('skip')
 assert.deepEqual(await page.evaluate(()=>[window.sound,window.finished,document.getElementById('game').inert]),[true,1,false])
 console.log('Apple playback, pause, resume, skip and sound passed')
 await page.evaluate(()=>{window.hero=1;delete navigator.vendor})
 await page.setViewportSize({width:844,height:390})
 await go()
 await page.waitForFunction(()=>document.querySelector('#prologue video')?.currentTime>0.2)
 await act('pause')
 assert.match(await page.locator('.dawn-text p').innerText(),/my mother/)
 await shot('emile')
 await act('sound')
 await page.keyboard.press('Escape')
 assert.deepEqual(await page.evaluate(()=>[window.sound,window.finished]),[false,2])
 await page.evaluate(()=>{window.hero=0;window.CELLAR_ASSETS={}})
 await go()
 await page.waitForSelector('#prologue.dawn-live')
 await act('pause')
 await shot('live')
 assert.match(await page.locator('.dawn-text p').innerText(),/my wife/)
 await page.evaluate(()=>window.clean())
 assert.equal(await page.locator('#prologue').count(),0)
 assert.equal(await page.evaluate(()=>window.finished),2)
 console.log('Inline playback, Escape, live fallback, all family voices and cleanup passed')
 if(!process.env.DAWN_PROOF){
   await page.evaluate(()=>{delete window.CELLAR_ASSETS;window.sound=true})
   await page.setViewportSize({width:1440,height:810})
   await go()
   for(let n=0;n<5;n++){
     await page.waitForFunction(i=>document.querySelector('#prologue video')?.currentTime>i*4.5+.45,n)
     await shot('story'+n)
     if(n===1)await page.setViewportSize({width:340,height:670})
     if(n===3)await page.setViewportSize({width:1400,height:740})
   }
   await page.waitForFunction(()=>window.finished===3)
   assert.equal(await page.locator('#prologue').count(),0)
   console.log('Unattended cutscene passed. All shots and auto handoff.')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
