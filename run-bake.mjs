// node run-bake.mjs • stills for the canvas fallback, from the actual meshes.
// Serve only local modules to a headless WebGL page. No development server.
import {chromium} from 'playwright'
import {writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage()
  const site='http://bake.local/'
  await page.route('**/*',route=>{
    const url=route.request().url()
    if(url===site)return route.fulfill({contentType:'text/html',body:`<!doctype html>
      <script type="importmap">{"imports":{
      "three":"/node_modules/three/build/three.module.js",
      "three/addons/":"/node_modules/three/examples/jsm/"
      }}</script>`})
    const file=resolve(url.slice(site.length))
    if(!url.startsWith(site)||!file.startsWith(process.cwd()+'/')||!file.endsWith('.js'))return route.abort()
    return route.fulfill({path:file,contentType:'text/javascript'})
  })
  await page.goto(site)
  const result=await page.evaluate(async()=>{
    const T=await import('three')
    const {buildValley,runLights}=await import('./run-stage.js')
    const {deliveryVan,crateTypes,patch}=await import('./run-van.js')
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
    const canvas=renderer.domElement
    const scene=new T.Scene()
    runLights(scene)
    scene.background=new T.Color(0x748495)
    buildValley(scene)
    function draw(span,y,z,target,px){
      renderer.setSize(px,px,false)
      const cam=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,65)
      cam.position.set(0,y+target,z)
      cam.lookAt(0,target,0)
      renderer.render(scene,cam)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('WebGL render failed')
    }
    draw(17,14,10,0,1536)
    const valley=canvas.toDataURL('image/webp',.8)
    scene.clear()
    scene.background=null
    runLights(scene)
    const vehicle=deliveryVan()
    scene.add(vehicle.group)
    vehicle.group.rotation.y=2.14
    const sheet=document.createElement('canvas')
    sheet.width=576
    sheet.height=1088
    const ctx=sheet.getContext('2d')
    const row=document.createElement('canvas')
    row.width=row.height=512
    const snapshot=row.getContext('2d',{willReadFrequently:true})
    snapshot.imageSmoothingQuality='high'
    function shot(load){
      vehicle.load(load)
      draw(5.32,6.5,10,.93,768)
      snapshot.clearRect(0,0,512,512)
      snapshot.drawImage(canvas,0,0,512,512)
      return snapshot.getImageData(0,0,512,512)
    }
    const empty=shot([])
    ctx.putImageData(empty,0,0)
    for(let i=0;i<3;i++)for(const type of crateTypes){
      const {x,y,sx,sy,size}=patch(i,type)
      const frame=shot([...Array(i),type]),pixels=frame.data
      // Keep only pixels changed by this crate, including occlusion by
      // the posts, side rails and tailgate. Leave the bed transparent.
      let count=0
      for(let p=0;p<pixels.length;p+=4){
        const same=pixels[p]===empty.data[p]&&pixels[p+1]===empty.data[p+1]&&
          pixels[p+2]===empty.data[p+2]&&pixels[p+3]===empty.data[p+3]
        if(same){pixels[p+3]=0;continue}
        const tx=(p/4)%512-x,ty=Math.floor(p/2048)-y
        if(tx<2||ty<2||tx>=size-2||ty>=size-2)throw Error('Crate '+i+' outside atlas tile')
        count++
      }
      if(count<800)throw Error('No crate in slot '+i)
      ctx.putImageData(frame,sx-x,sy-y,x,y,size,size)
    }
    renderer.dispose()
    return {valley,van:sheet.toDataURL('image/webp',.9)}
  })
  for(const [name,data] of Object.entries(result)){
    if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoding failed')
    const file='public/materials/run-'+name+'.webp'
    const bytes=Buffer.from(data.split(',')[1],'base64')
    console.log(file,bytes.length,'bytes')
    writeFileSync(file,bytes)
  }
}finally{await browser.close()}
