// The short story film. Run 'node film/prologue.mjs' for contact frames or
// 'node film/prologue.mjs --render' to rebuild Dawn.mp4 from the game world.
// The silent master leaves subtitles, language and the score to the player.
import {chromium} from 'playwright'
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const full=process.argv.includes('--render')
const encode=process.argv.includes('--encode')
const fps=Number(process.env.RATE||16),w=Number(process.env.WIDTH||868),h=w*6/7
const folder='scratch/prologue/'
mkdirSync(folder,{recursive:true})
const rail=[
 // An approach past the sign over the café, facing the family brewery.
 [3,[10.44,1.41,-.72],[7.45,1.72,-.35],[4.74,2.12,-.62],[4.80,2.22,-.82],63,72],
 // The taproom is empty. Cold sunlight falls through the front windows.
 [3,[-2.22,1.55,1.89],[-.65,1.41,.23],[-.78,1.85,-2.42],[-.32,1.79,-2.81],51,60],
 // Steam rising as the copper fills.
 [2,[-2.49,2.14,4.82],[.27,2.17,4.55],[.79,1.45,.19],[1.27,1.46,.88],55,60],
 // The casks waiting in the long cellar.
 [0,[.54,1.36,13.09],[-.48,1.58,18.88],[-.16,1.34,19.84],[.23,1.72,26.04],67,50],
 // Find the heart on Lucie's original label.
 [0,[.33,1.93,4.95],[-.18,1.75,4.34],[-.10,1.55,3],[-.17,1.45,2.95],40,38]
]
const frameCount=4.5*fps*rail.length
const entry=resolve('prologue-camera-entry.js')
const built=await build({configFile:false,base:'./',logLevel:'error',plugins:[{
  name:'prologue-camera',
  resolveId(id){if(id===entry)return id},
  transform(src,id){
    if(!id.endsWith('/cinema.js'))return
    return `
      const rail=${JSON.stringify(rail)}
      export function cameraShot(camera,t){
        const i=Math.floor(t/4.5),[room,from,to,aim,end,startFov,endFov]=rail[i]
        const p=t/4.5-i,blend=p*(.52+.48*p*(3-2*p))
        const at=(a,b)=>a.map((n,k)=>n+(b[k]-n)*blend)
        camera.position.set(...at(from,to))
        camera.lookAt(...at(aim,end))
        camera.fov=startFov+(endFov-startFov)*blend
        camera.updateProjectionMatrix();camera.updateMatrixWorld()
        return room
      }
    `
  },
  load(id){if(id===entry)return `
    import '@fontsource/caveat/latin-500.css'
    import '@fontsource/eb-garamond/latin-400.css'
    import '@fontsource/cormorant-garamond/latin-600.css'
    import '@fontsource/source-sans-3/latin-600.css'
    import {lastBottle} from './promise.js'
    import {nightAt} from './night-clock.js'
    import {renderShot,setScene,exhibit,focus,showLevel} from './scene.js'
    const {s}=lastBottle(42)
    document.querySelector('#casks').innerHTML=s.barrels.map((b,i)=>'<button class="cask" data-nick=""><span>'+['1 year','2 years','3 years','6 mo','Empty','Empty'][i]+'</span></button>').join('')
    setScene(s,false,false)
    for(const s of [1,10,15])renderShot(s)
    await Promise.all(['600 48px "Cormorant Garamond"','400 26px "EB Garamond"','600 14px "Source Sans 3"','500 93px Caveat'].map(f=>document.fonts.load(f)))
    exhibit({turn:-8,heirloom:true,sealed:true,name:'Lucie’s Vigil',sources:[]})
    window.shoot=t=>{
      focus(t>=18?7:0)
      if(t>=9&&t<13.5){
        const night=nightAt(0,(60+t-9)*1000)
        showLevel(night.filled,night.heat,night.elapsed,night)
      }
      return renderShot(t).toDataURL('image/jpeg',.962)
    }
    window.setupReady=true
  `}
}],build:{write:false,rollupOptions:{input:entry}}})
const assets=(built[0]||built).output
if(!encode){
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:w,height:h}})
  const js=assets.find(x=>x.type==='chunk').code
  const css=assets.find(x=>x.fileName.endsWith('.css')).source
  const html=readFileSync('index.html','utf8').replace('<script type="module" src="/main.js"></script>','<link rel="stylesheet" href="./assets/fonts.css"><script type="module" src="./prologue-shoot.js"></script>')
  page.on('pageerror',e=>console.error(e.message.slice(0,250)))
  page.on('console',m=>{if(m.type()==='error')console.warn(m.text().slice(0,150))})
  await page.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname.slice(1)
    if(!path)return r.fulfill({body:html,contentType:'text/html'})
    if(path==='prologue-shoot.js')return r.fulfill({body:js,contentType:'text/javascript'})
    if(path==='assets/fonts.css')return r.fulfill({body:css,contentType:'text/css'})
    const f=assets.find(x=>x.fileName===path)
    if(f)return r.fulfill({body:Buffer.from(f.source),contentType:'font/woff2'})
    if(/^materials\/[\w.-]+$/.test(path))return r.fulfill({path:'public/'+path})
    return r.abort()
  })
  await page.goto('http://dawn.test/',{waitUntil:'networkidle',timeout:85000})
  await page.waitForFunction(()=>window.setupReady,{},{timeout:85000})
  const ids=full?Array.from({length:frameCount},(_,i)=>i).slice(Number(process.env.FROM||0),Number(process.env.UNTIL||frameCount)):rail.flatMap((_,i)=>[0,2.25,4.5-1/fps].map(p=>Math.round((i*4.5+p)*fps)))
  const start=Date.now()
  for(const [i,id] of ids.entries()){
    const frame=await page.evaluate(t=>window.shoot(t),(id+.5)/fps)
    writeFileSync(folder+(full?'frame':'proof')+String(id).padStart(4,'0')+'.jpg',Buffer.from(frame.split(',')[1],'base64'))
    if(!full||i%20===0)console.log(id,(Date.now()-start)/1000)
  }
 }finally{await browser.close()}
}
if(full||encode)execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',folder+'frame%04d.jpg','-frames:v',String(frameCount),'-c:v','libx264','-preset','fast','-crf','19','-maxrate','2100k','-bufsize','4000k','-pix_fmt','yuv420p','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,eq=saturation=0.85:contrast=1.04','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','public/Dawn.mp4'],{stdio:'inherit'})
