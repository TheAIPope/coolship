// Render the supper and cellar settings for browsers without WebGL, preserving the
// projection used on the real bench. The player's bottle is drawn separately.
import {chromium} from 'playwright'
import {existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const p=await browser.newPage()
  const site='https://press.test/'
  await p.route('**/*',r=>{
    const u=r.request().url()
    if(u===site)return r.fulfill({contentType:'text/html',body:`<!doctype html>
      <script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>`})
    const file=resolve(u.slice(site.length))
    if(!u.startsWith(site)||!file.startsWith(process.cwd()+'/')||!file.endsWith('.js'))return r.abort()
    return r.fulfill({path:file,contentType:'text/javascript'})
  })
  await p.goto(site)
  for(const kind of ['give','keep']){
  const data=await p.evaluate(async kind=>{
    const T=await import('three')
    const {supperScene}=await import('./shift-supper.js')
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(1600,1040,false)
    const scene=new T.Scene()
    supperScene(scene,kind)
    const cam=new T.OrthographicCamera(-5,5,3.25,-3.25,.1,45)
    cam.position.set(0,1.88,8);cam.lookAt(0,1.65,0)
    renderer.render(scene,cam)
    if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('WebGL render failed')
    const url=renderer.domElement.toDataURL('image/webp',.93)
    renderer.dispose()
    return url
  },kind)
  if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoding failed')
  const bytes=Buffer.from(data.split(',')[1],'base64')
  writeFileSync('public/materials/shift-'+(kind==='give'?'table':'shelf')+'.webp',bytes,{mode:0o644})
  console.log(kind,bytes.length,'bytes')
  }
}finally{await browser.close()}
