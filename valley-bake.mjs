// Bake the Valley fallback from the same meshes, lights and camera. One
// summer landscape and two sets of 24 headings (empty bed, family bottle).
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
const site='https://coolship.test/'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage()
  const html='<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>'
  await page.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin+'/'!==site||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    if(u.pathname==='/')return r.fulfill({body:html,contentType:'text/html'})
    if(u.pathname==='/valley-stage.js')return r.fulfill({body:readFileSync('valley-stage.js','utf8')+
      '\nexport {village,light,look,plate,tile,angle,scale,deliveryVan,pose}',contentType:'text/javascript'})
    if(u.pathname.endsWith('.js'))return r.fulfill({path:u.pathname.slice(1),contentType:'text/javascript'})
    return r.abort()
  })
  await page.goto(site)
  const {webp,stats}=await page.evaluate(async()=>{
    const {village,light,look,plate,tile,angle,scale,deliveryVan,pose}=await import('./valley-stage.js')
    const T=await import('three')
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,6,-6,.1,55)
    const c=document.createElement('canvas').getContext('2d')
    const w=1360,n=w/8
    c.canvas.width=w;c.canvas.height=w+n*6
    const render=(side,px)=>{
      renderer.setSize(px,px,false)
      look(camera,side,side,angle)
      renderer.render(scene,camera)
      if(!renderer.info.render.triangles||renderer.getContext().isContextLost())throw Error('GL failed')
    }
    light(scene);village(scene)
    render(plate,w)
    c.drawImage(renderer.domElement,0,0)
    const stats={...renderer.info.render}
    scene.clear();light(scene)
    const car=deliveryVan()
    car.group.scale.setScalar(scale)
    scene.add(car.group)
    for(let i=0;i<48;i++){
      pose(car,{x:0,z:0,turn:i*Math.PI/12,travel:0},i>=24)
      render(tile,n)
      c.drawImage(renderer.domElement,n*(i%8),w+Math.floor(i/8)*n)
    }
    renderer.dispose()
    return {webp:c.canvas.toDataURL('image/webp',.807),stats}
  })
  if(!webp.startsWith('data:image/webp;base64,'))throw Error('WebP encoding unavailable')
  const bytes=Buffer.from(webp.split(',')[1],'base64')
  writeFileSync('public/materials/valley-drive.webp',bytes)
  console.log('Summer landscape and vehicle atlas',bytes.length,'bytes, ground',stats)
}finally{await browser.close()}
