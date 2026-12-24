// Render an offline copy of the same Three.js model for devices without
// WebGL2. Only the empty saddles need additional frames.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage()
  const site='https://reserve.local/'
  page.on('pageerror',console.error)
  await page.route('**/*',r=>{
    const url=r.request().url()
    if(url===site)return r.fulfill({contentType:'text/html',body:`<style>
      @font-face{font-family:Caveat;font-style:normal;font-weight:500;
        src:url(/node_modules/@fontsource/caveat/files/caveat-latin-500-normal.woff2)}
      </style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js",
        "three/addons/":"/node_modules/three/examples/jsm/"}}</script>`})
    if(!url.startsWith(site))return r.abort()
    const path=resolve(url.slice(site.length).replace(/^materials/,'public/materials'))
    return path.startsWith(process.cwd()+'/')?r.fulfill({path}):r.abort()
  })
  await page.goto(site)
  const encoded=await page.evaluate(async()=>{
    const T=await import('three')
    const {twinModel}=await import('/twin-model.js')
    const {reserveRack,atlas:a}=await import('/reserve-stage.js')
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    await document.fonts.load('500 80px Caveat')
    let ready
    const loaded=new Promise(r=>ready=r)
    T.DefaultLoadingManager.onLoad=ready
    const model=twinModel(()=>{},reserveRack)
    await loaded
    const sheet=document.createElement('canvas')
    sheet.width=a.w;sheet.height=a.h+544
    const c=sheet.getContext('2d')
    const p=reserveRack.pose(-1)
    renderer.setSize(a.w,a.h,false)
    const cam=new T.PerspectiveCamera(2*Math.atan(a.h/(2*p.z*a.scale))*180/Math.PI,a.w/a.h,.045,36)
    cam.position.set(p.x,p.y,p.z)
    cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
    cam.updateMatrixWorld()
    const view={numbers:['','',''],marks:[null,null,null],sold:-1,guest:-1,picks:[],age:0}
    for(const i of [-1,0,1,2]){
      model.frame({...view,sold:i},0,cam)
      renderer.render(model.scene,cam)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('No scene')
      if(i<0)c.drawImage(renderer.domElement,0,0)
      else c.drawImage(renderer.domElement,a.cx+(i-1)*a.px-240,936,480,544,480*i,a.h,480,544)
    }
    model.dispose()
    renderer.dispose()
    return sheet.toDataURL('image/webp',.865)
  })
  if(!encoded.startsWith('data:image/webp;base64,'))throw Error('Missing WebP')
  const bytes=Buffer.from(encoded.split(',')[1],'base64')
  writeFileSync('public/materials/reserve.webp',bytes)
  console.log('Family reserve atlas',bytes.length)
}finally{await browser.close()}
