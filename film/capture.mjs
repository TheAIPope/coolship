import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {build} from 'vite'
const {FRAMES,MODE,START=0,END=25}=process.env
const FPS=Number(FRAMES)||20
const w=Number(process.env.RES)||720,h=Math.round(w*16/9)
const folder='scratch/film'+(MODE||'')+'/'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const result=await build({configFile:false,base:'./',logLevel:'error',build:{write:false,rollupOptions:{input:'film/movie-entry.js'}}})
  const code=(result[0]||result).output.find(o=>o.type==='chunk').code
  const css=(result[0]||result).output.find(o=>o.fileName.endsWith('.css')).source
  const page=await browser.newPage({viewport:{width:w,height:h}})
  page.on('pageerror',e=>console.log('error',e))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,600))})
  const html=readFileSync('index.html','utf8').replace('<script type="module" src="/main.js"></script>','<link rel="stylesheet" href="./assets/fonts.css"><script type="module" src="/movie.js"></script>')
  const assets=Object.fromEntries((result[0]||result).output.map(o=>[o.fileName,o.source]))
  await page.route('**/*',r=>{
    const p=new URL(r.request().url()).pathname.slice(1)
    if(!p)return r.fulfill({body:html,contentType:'text/html'})
    if(p==='movie.js')return r.fulfill({body:code,contentType:'text/javascript'})
    if(p==='assets/fonts.css')return r.fulfill({body:css,contentType:'text/css'})
    if(assets[p])return r.fulfill({body:Buffer.from(assets[p]),contentType:'font/woff2'})
    if(p.startsWith('materials/'))return r.fulfill({path:'public/'+p})
    return r.abort()
  })
  await page.goto('https://movie.test/',{waitUntil:'networkidle'})
  await page.waitForFunction(()=>window.setupReady)
  await page.evaluate(()=>document.fonts.ready)
  const ids=FRAMES?Array.from({length:(END-START)*FPS},(_,i)=>i+START*FPS):[1,4,6,9,11,14,16,19,21,24].map(v=>v*FPS)
  const start=Date.now()
  for(const [i,id] of ids.entries()){
    const frame=await page.evaluate(t=>window.shoot(t),(id+.5)/FPS)
    writeFileSync(folder+String(id).padStart(4,'0')+'.jpg',Buffer.from(frame.split(',')[1],'base64'))
    if(!FRAMES||i%40===0)console.log(id,(Date.now()-start)/1000)
  }
}finally{await browser.close()}
