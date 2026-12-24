// Offscreen WebGL captures using the actual loft and night clock. Compare the
// wall away from the pan, near fittings, and the long view through the room.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'vite'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'

const folder='scratch/loft-air'
mkdirSync(folder,{recursive:true})
const entry=resolve('loft-air-check.js')
const built=await build({configFile:false,plugins:[{
  name:'loft-air-check',
  resolveId(id){if(id===entry)return id},
  load(id){if(id===entry)return `
    import * as T from 'three'
    import {attic} from './attic.js'
    import {nightAt} from './night-clock.js'
    import {connection} from './connected.js'
    import {hall} from './hall.js'
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.02
    renderer.shadowMap.enabled=true
    renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.needsUpdate=true
    const area=attic({software:false,invalidate(){}})
    const opts={software:true,invalidate(){}}
    const brew=hall(opts)
    const throughDoor=connection(renderer,opts,i=>i===1?brew:area)
    throughDoor.preload()
    area.sync({turn:0})
    const camera=new T.PerspectiveCamera(60,1,.06,52)
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    window.shoot=({view,t,phone})=>{
      const p=nightAt(0,1000*t)
      area.setFill(p.filled,p.heat,p)
      area.tick(t)
      const [x,y,z,dx,dy,dz]=view
      camera.position.set(x,y,z);camera.lookAt(dx,dy,dz)
      const w=canvas.width=phone?390:720, h=canvas.height=phone?844:420
      renderer.setSize(w,h)
      camera.fov=phone?80:57
      camera.aspect=w/h; camera.updateProjectionMatrix()
      renderer.render(area.scene,camera)
      throughDoor(camera,2,t)
      ctx.drawImage(renderer.domElement,0,0)
      const pix=ctx.getImageData(0,0,w,h).data
      let contrast=0, sum=0
      for(let i=4;i<pix.length;i+=4){
        contrast+=Math.abs(pix[i+1]-pix[i-3])
        sum+=pix[i+1]
      }
      return {contrast:contrast/(w*h),luma:sum/(w*h),calls:renderer.info.render.calls,
        frame:canvas.toDataURL('image/jpeg',.955).split(',')[1]}
    }
  `}
}],base:'/',logLevel:'error',build:{write:false,rollupOptions:{input:entry}}})
const js=built.output.find(x=>x.type==='chunk').code
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))})
await page.route('**/*',r=>{
  const path=new URL(r.request().url()).pathname.slice(1)
  if(!path)return r.fulfill({body:'<script type="module" src="/game.js"></script>',contentType:'text/html'})
  if(path==='game.js')return r.fulfill({body:js,contentType:'text/javascript'})
  if(/^materials\/[\w.-]+$/.test(path))return r.fulfill({path:'public/'+path})
  return r.abort()
})
const views={
  pan:[-.28,1.78,4.53,.1,1,-2.46],
  aisle:[3.45,1.78,5.19,3.54,1.93,-3],
  wall:[.51,1.78,3.86,1.4,1.96,8],
  inlet:[-1.11,1.85,4.36,1.23,.99,2.73],
  phone:[-.28,1.78,4.53,.1,1,-2.46],
  close:[2.67,1.73,4.18,1.8,1.19,3]
}
const results={}
try{
  await page.goto('http://loft.test/',{waitUntil:'networkidle',timeout:60000})
  for(const [key,view] of Object.entries(views)){
    const row=results[key]={}
    for(const t of key==='pan'?[2,35,60,90,125,145,165,180]:[3,90,145,180]){
      const {frame,...r}=await page.evaluate(opt=>window.shoot(opt),{view,t,phone:key==='phone'})
      assert.deepEqual(errors,[])
      row[t]=r
      console.log(key,t,r.contrast.toFixed(2),r.luma.toFixed(1),r.calls)
      writeFileSync(folder+'/'+key+'-'+t+'.jpg',Buffer.from(frame,'base64'))
    }
  }
}finally{await browser.close()}

// Texture contrast must drop even when the pan is behind the player. The
// valve remains legible, and the same rooms clear again by dawn.
for(const key of ['wall','aisle','pan','inlet','phone','close']){
  const row=results[key]
  const cold=row[3]??row[2],peak=row[90]
  assert.ok(peak.luma-cold.luma>42,key+' stayed dark')
  assert.ok(peak.contrast<cold.contrast*.8,key+' air stayed clear')
  assert.ok(row[145].luma-cold.luma>34,key+' cleared too soon')
  assert.ok(row[180].contrast>peak.contrast*1.2,key+' failed to clear')
}
assert.ok(results.close[90].contrast>results.close[3].contrast*.38,'valve lost in haze')
assert.ok(results.pan[60].luma<results.pan[90].luma,'peak came too early')
assert.ok(results.pan[165].luma<results.pan[145].luma,'heat did not dissipate')
