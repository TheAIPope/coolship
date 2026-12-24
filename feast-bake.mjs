// Regenerate the no-WebGL orchard and café from the moving models.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage()
  const site='https://feast.local/'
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
    const {feastYard,yardStart,doorStep,tableEnd}=await import('/feast-yard.js')
    const {feastPour}=await import('/feast-pour.js')
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    await document.fonts.load('500 80px Caveat')
    let ready
    const loaded=new Promise(r=>ready=r)
    T.DefaultLoadingManager.onLoad=ready
    const model=feastYard(()=>{}),{scene}=model
    const pour=feastPour({canvas:renderer.domElement,real:true,ask(){},moving:()=>false})
    pour.group.position.set(0,.82,-4);scene.add(pour.group)
    await loaded
    const w=1280,h=1380,f=685
    const sheet=document.createElement('canvas')
    sheet.width=w*2;sheet.height=h*2
    const ctx=sheet.getContext('2d')
    const cam=new T.PerspectiveCamera(2*Math.atan(h/(2*f))*180/Math.PI,w/h,.029,90)
    renderer.setSize(w,h,false)
    const view={number:null,mark:null,name:'Old Chapel',year:2015,tree:'Chapel',
      bottle:1,fills:[[],[],[]],guests:['Jan','Rosa','Léa'],active:[true,true,false],choice:null,remaining:[3,3]}
    const photos=[]
    for(const [i,p] of [yardStart,yardStart,doorStep,tableEnd].entries()){
      view.mode=i?'carry':'yard'
      cam.position.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,p.yaw,0,'YXZ')
      cam.updateMatrixWorld()
      pour.draw(view,performance.now())
      model.frame(view,cam,i>0&&i<3,false)
      renderer.render(scene,cam)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('No scene')
      console.log('feast view',i,renderer.info.render.calls,renderer.info.render.triangles)
      ctx.drawImage(renderer.domElement,i%2*w,Math.floor(i/2)*h)
      const preview=document.createElement('canvas')
      preview.width=390;preview.height=540
      const f2=390/(2*.68),scale=f2/f
      preview.getContext('2d').drawImage(renderer.domElement,195-scale*w/2,270-scale*h/2,w*scale,h*scale)
      photos.push(preview.toDataURL('image/jpeg',.92))
    }
    model.dispose();pour.dispose();renderer.dispose()
    return [sheet.toDataURL('image/webp',.84),...photos]
  })
  const [atlas,...previews]=encoded
  if(!atlas.startsWith('data:image/webp;base64,'))throw Error('Missing WebP')
  const bytes=Buffer.from(atlas.split(',')[1],'base64')
  writeFileSync('public/materials/feast.webp',bytes)
  for(const [i,frame] of previews.entries())writeFileSync('scratch/v48/yard'+i+'.jpg',Buffer.from(frame.split(',')[1],'base64'))
  console.log('Feast atlas',bytes.length)
}finally{await browser.close()}
