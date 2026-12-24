// Regenerate the no-WebGL cellar and object cutouts from the moving models.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage()
  const site='https://rescue.local/'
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
    const {rescueModel}=await import('/rescue-model.js')
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    await document.fonts.load('500 80px Caveat')
    let ready
    const loaded=new Promise(r=>ready=r)
    T.DefaultLoadingManager.onLoad=ready
    const model=rescueModel(()=>{}),{scene}=model
    await loaded
    const sheet=document.createElement('canvas')
    sheet.width=1440;sheet.height=1168
    const ctx=sheet.getContext('2d')
    const draw=(w,h,y,left,top,group)=>{
      renderer.setSize(w,h,false)
      const cam=new T.OrthographicCamera(-w/240,w/240,y/120,(y-h)/120,.1,64)
      cam.position.set(0,15,20)
      cam.lookAt(0,0,0)
      cam.updateMatrixWorld()
      model.frame({numbers:['','','',''],leak:1,other:2,blocks:[],wet:0,patched:false,saved:false},0,cam,0,0,4)
      model.carts.value.set(40,40)
      model.spill.value.w=10
      for(const m of scene.children){
        m.visible=group?m===group:m.material?.isShaderMaterial===true
        if(m.visible&&!group){
          const mat=m.material
          mat.fragmentShader=mat.fragmentShader.replace('void main(){','void main(){if(p.z>6.96||p.y>3.35)discard;')
          mat.uniforms.lamp.value.copy(cam.position)
          mat.uniforms.beam.value.set(0,-.6,-.8)
        }
      }
      scene.background=group?null:new T.Color(0x21180f)
      renderer.render(scene,cam)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('No scene')
      ctx.drawImage(renderer.domElement,left,top)
    }
    draw(1440,944,460,0,0)
    scene.add(model.stack)
    draw(224,224,153,0,944,model.stack)
    draw(224,224,153,224,944,model.cart)
    model.dispose()
    renderer.dispose()
    return sheet.toDataURL('image/webp',.86)
  })
  if(!encoded.startsWith('data:image/webp;base64,'))throw Error('Missing WebP')
  const bytes=Buffer.from(encoded.split(',')[1],'base64')
  writeFileSync('public/materials/rescue.webp',bytes)
  console.log('Rescue atlas',bytes.length)
}finally{await browser.close()}
