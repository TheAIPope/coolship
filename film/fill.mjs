import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'vite'
import {resolve} from 'node:path'
import {writeFileSync as write,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const full=process.argv.includes('--render')
const frames=Number(process.env.FPS||12)
const duration=14
const count=duration*frames
const W=540,H=960
const folder='scratch/attic-demo/'
mkdirSync(folder,{recursive:true})
const entry=resolve('instrument-wort.js')
const built=await build({configFile:false,plugins:[{
  name:'hotwort-qa',
  resolveId(id){if(id===entry)return entry},
  load(id){if(id===entry)return `import * as T from 'three'
    import {attic} from './attic.js'
    import {nightAt} from './night-clock.js'
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.02
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.needsUpdate=true
    document.body.style.margin=0
    document.body.append(renderer.domElement)
    const env=document.createElement('canvas')
    env.width=256;env.height=128
    const g=env.getContext('2d')
    const grad=g.createLinearGradient(0,0,0,128)
    for(const [t,col] of [[0,'#211710'],[.14,'#644123'],[.34,'#ffa445'],[.48,'#9c5b32'],[.64,'#422313'],[1,'#301909']])grad.addColorStop(t,col)
    g.fillStyle=grad;g.fillRect(0,0,256,128)
    for(const [x,y,w,h,col] of [[0,30,24,46,'#ffc071'],[60,20,21,69,'#fff0c0'],[120,29,43,40,'#b3e2ff'],[208,33,26,39,'#ffd395']]){
      g.fillStyle=col;g.fillRect(x,y,w,h)
    }
    const sky=new T.CanvasTexture(env)
    sky.mapping=T.EquirectangularReflectionMapping
    sky.colorSpace=T.SRGBColorSpace
    const area=attic({environment:sky,software:false,invalidate:()=>{}})
    area.sync({turn:0})
    const camera=new T.PerspectiveCamera(80,1,.06,52)
    renderer.setSize(${W},${H})
    window.shoot=(seconds,t,fov,x,y,z,dx,dy,dz)=>{
      const night=nightAt(0,seconds*1000)
      area.setFill(night.filled,night.heat,night);area.tick(t)
      camera.position.set(x,y,z);camera.lookAt(dx,dy,dz)
      camera.fov=fov;camera.aspect=${W/H};camera.updateProjectionMatrix()

      renderer.render(area.scene,camera)
      return renderer.domElement.toDataURL('image/jpeg',.975)
    }`}
}],base:'/',logLevel:'error',build:{write:false,minify:false,rollupOptions:{input:entry}}})
const js=built.output.find(x=>x.type==='chunk').code
const doc='<html><body><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body></html>'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:400,height:844},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.log('ERROR',e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,1600))}})
await page.route('**/*',route=>{
 if(route.request().resourceType()==='document')return route.fulfill({body:doc,contentType:'text/html'})
 const url=new URL(route.request().url()); if(/^\/materials\/[a-zA-Z0-9_]+\.(png|webp|jpg)$/.test(url.pathname))return route.fulfill({path:'public'+url.pathname})
 return route.abort()
})
function sample(t){
  const clip=t=>Math.min(1,Math.max(0,t))
  const smooth=t=>clip(t)**2*(3-2*clip(t))
  // Compress the ceremony into the existing 14-second sound mix. Keep the
  // volume, valve, foam and heat on the same clock as the playable night.
  const seconds=Math.max(0,(t-.55)*122/11.96)
  const approach=smooth(t/6.4)
  const open=smooth((t-4.9)/8.6)
  const dx=-1.11+1.36*approach-.77*open
  const dy=1.85+.21*approach-.07*open
  const dz=4.36-.515*approach+.50*open
  const swing=smooth((t-4.7)/7.4)
  const yaw=Math.atan2(1.66-.12*approach-dx,dz-2.93+.25*approach)*(1-swing)+.09*swing
  const pitch=.236+.224*approach-.328*swing
  return [seconds,t*.86,67-14*approach+15*open,dx,dy,dz,dx+Math.sin(yaw),dy-Math.tan(pitch),dz-Math.cos(yaw)]
}
const start=Date.now()
try{
  await page.goto('http://game.test/',{waitUntil:'networkidle',timeout:60000})
  await page.evaluate(()=>document.fonts.ready)
  const ids=full?Array.from({length:count},(_,i)=>i).slice(Number(process.env.FROM||0)):[0,1.31,2.25,4,5.6,7.2,8.6,10,11.6,13.9].map(t=>Math.floor(t*frames))
  for(const [idx,id] of ids.entries()){
    const data=await page.evaluate(v=>window.shoot(...v),sample((id+.5)/frames))
    assert.deepEqual(errors,[])
    write(folder+(full?'capture':'sample')+String(full?id:idx).padStart(4,'0')+'.jpg',Buffer.from(data.split(',')[1],'base64'))
    if(!full||idx%16===0)console.log('frame',idx,'of',ids.length,Math.round((Date.now()-start)/100)/10)
  }
}finally{await browser.close()}
if(full)execFileSync('ffmpeg',['-v','error','-y','-framerate',String(frames),'-i',folder+'capture%04d.jpg','-i','film/fill-audio.wav','-frames:v',String(count),'-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-c:a','aac','-b:a','160k','-t','14','Coolship-fill.mp4'],{stdio:'inherit'})
console.log('total',Math.round((Date.now()-start)/100)/10)
