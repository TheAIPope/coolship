// Regenerate the no-WebGL orchard and object cutouts from the moving models.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage()
  const site='https://grove.local/'
  page.on('pageerror',console.error)
  page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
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
    const {groveModel}=await import('/grove-model.js')
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    await document.fonts.load('500 80px Caveat')
    let ready
    const loaded=new Promise(r=>ready=r)
    T.DefaultLoadingManager.onLoad=ready
    const model=groveModel(()=>{}),{scene}=model
    await loaded
    const sheet=document.createElement('canvas')
    sheet.width=2160;sheet.height=2784
    const ctx=sheet.getContext('2d')
    const cam=new T.PerspectiveCamera(68,1,.026,110)
    const zero=[0,0,0],all=[3,3,3]
    const view=(stock=zero,picked=zero)=>({stock,picked,protected:-1})
    const photo=(i,isClose,frame,layer=0)=>{
      const w=isClose?720:1440,h=isClose?1152:1632,f=isClose?490:704
      renderer.setSize(w,h,false)
      cam.aspect=w/h
      cam.fov=2*Math.atan(h/(2*f))*180/Math.PI
      cam.updateProjectionMatrix()
      if(!isClose)cam.position.set(0,1.57,5.35)
      else cam.position.set((i-1)*2.30,1.56,1.575)
      cam.rotation.set(isClose?.075:-.044,0,0,'YXZ')
      cam.updateMatrixWorld()
      cam.layers.set(layer)
      model.frame(frame,zero)
      renderer.render(scene,cam)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('No scene')
    }
    photo(1,false,view())
    const shot=renderer.domElement
    ctx.drawImage(shot,0,0)
    for(let i=0;i<3;i++){
      photo(i,true,view())
      ctx.drawImage(shot,720*i,1632)
    }
    photo(1,false,view(all,all))
    ctx.drawImage(shot,842,940,167,168,1710,948,167,168)
    // Separate alpha cutouts stop the edge of one fruit from lingering
    // in the next bunch after a pick.
    scene.background=null
    for(let i=0;i<3;i++){
      for(const [j,bunch] of model.clusters[i].entries())bunch.traverse(o=>o.layers.set(1+j))
    }
    for(let j=0;j<3;j++){
      photo(1,false,view(all),j+1)
      for(let i=0;i<3;i++)ctx.drawImage(shot,289+i*371,705,120,112,1440+i*120,1120+112*j,120,112)
      for(let i=0;i<3;i++){
        photo(i,true,view(all),j+1)
        ctx.drawImage(shot,[240,85,395][j],388,240,316,1440+j*240,316*i,240,316)
      }
    }
    model.graft.traverse(o=>o.layers.set(4))
    photo(1,false,{...view(),graft:1},4)
    ctx.drawImage(shot,739,685,206,339,1890,948,206,339)
    for(let i=0;i<3;i++){
      model.tags[i].layers.set(5)
      const tied={...view(),protected:i}
      photo(i,true,tied,5)
      ctx.drawImage(shot,248,679,224,176,1440+224*i,1456,224,176)
      photo(i,false,tied,5)
      ctx.drawImage(shot,373+i*304,795,86,94,1440+86*i,948,86,94)
    }
    model.dispose()
    renderer.dispose()
    return sheet.toDataURL('image/webp',.84)
  })
  if(!encoded.startsWith('data:image/webp;base64,'))throw Error('Missing WebP')
  const bytes=Buffer.from(encoded.split(',')[1],'base64')
  writeFileSync('public/materials/grove.webp',bytes)
  console.log('Grove atlas',bytes.length)
}finally{await browser.close()}
