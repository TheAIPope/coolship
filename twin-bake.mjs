// Regenerate the no-WebGL cellar and object cutouts from the moving models.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage()
  const site='https://twin.local/'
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
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    await document.fonts.load('500 80px Caveat')
    let ready
    const loaded=new Promise(r=>ready=r)
    T.DefaultLoadingManager.onLoad=ready
    const model=twinModel(()=>{}),{scene}=model
    await loaded
    const sheet=document.createElement('canvas')
    // One background plus detail strips, all shot with the walk
    // camera. Projection is 1024 px wide between the timber saddles.
    sheet.width=1536;sheet.height=2960
    const ctx=sheet.getContext('2d')
    renderer.setSize(1536,1728,false)
    const cam=new T.PerspectiveCamera(2*Math.atan(.497*1728/1024)*180/Math.PI,1536/1728,.045,36)
    cam.position.set(0,1.51,3.6)
    cam.rotation.set(-.035,0,0,'YXZ')
    cam.updateMatrixWorld()
    const photo=(view,x,y,w,h,tx,ty,only)=>{
      model.frame({numbers:['',''],sampled:[false,false],marks:[],filled:true,sold:-1,guest:-1,...view},0,cam,view.filled===false?0:1,[1,1])
      if(only){
        scene.background=null
        for(const obj of scene.children)obj.visible=obj===only
      }
      renderer.render(scene,cam)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('No scene')
      ctx.drawImage(renderer.domElement,x,y,w,h,tx,ty,w,h)
    }
    photo({},0,0,1536,1728,0,0)
    photo({sold:0,guest:1},256,640,1024,544,0,1728)
    photo({sold:1,guest:0},256,640,1024,544,0,2416)
    photo({sampled:[true,true]},444,992,648,144,0,2272)
    photo({filled:false},512,288,512,432,1024,1728,model.hoseRig)
    model.dispose()
    renderer.dispose()
    return sheet.toDataURL('image/webp',.86)
  })
  if(!encoded.startsWith('data:image/webp;base64,'))throw Error('Missing WebP')
  const bytes=Buffer.from(encoded.split(',')[1],'base64')
  writeFileSync('public/materials/twins.webp',bytes)
  console.log('Twin atlas',bytes.length)
}finally{await browser.close()}
