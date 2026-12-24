// Rendering workload in a phone-sized viewport. SwiftShader runs the same
// code path as hardware WebGL2 here. Work counts, not estimates of device FPS.
// Use PERF_ROOT=scratch/v16 to compare against a saved copy in this workspace.
// PERF_QUALITY=smooth or PERF_QUALITY=detail exercises a manual preference.
// PERF_FRAMES=1 writes the five WebGL views, without their HTML overlays.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'vite'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const root=resolve(process.env.PERF_ROOT||'.')
const quality=process.env.PERF_QUALITY||'auto'
assert.ok(['auto','smooth','detail'].includes(quality))
const variant=process.env.PERF_ROOT?'baseline':quality==='auto'?'current':quality
const frames=!!process.env.PERF_FRAMES
const tags=!!process.env.PERF_TAG
const folder='scratch/perf17-'+variant
mkdirSync(frames?folder:'scratch',{recursive:true})
const entry=resolve(root,'workload-entry.js')
const compiled=await build({configFile:false,root,base:'/',logLevel:'error',plugins:[{
  name:'draw-counts',
  resolveId(id){if(id===entry)return id},
  transform(src,id){
    if(!id.endsWith('/scene.js'))return
    // Drive the real draw routine one frame at a time, so each pose and
    // the time delta are identical on a software renderer and on a GPU.
    const code=src.replace(/const software=!!debug[^\n]*/,'const software=false').replaceAll('requestAnimationFrame(loop)','void 0')
    return code+'\n export {renderer,draw,software'+(tags?',state':'')+'}'
  },
  load(id){if(id===entry)return `import './main.js'
    import {renderer,draw,software,explore,station,showLevel${tags?',setRackTag,state':''}} from './scene.js'
    import {nightAt} from './night-clock.js'
    if(!renderer||software) throw Error('Expected hardware rendering path')
    const ctx=renderer.getContext()
    const setup={touch:matchMedia('(pointer:coarse)').matches,dpr:devicePixelRatio,
      width:innerWidth,height:innerHeight,samples:ctx.getParameter(ctx.SAMPLES)}
    renderer.info.autoReset=false
    let passes=0,t=performance.now()
    const render=renderer.render.bind(renderer)
    renderer.render=(...args)=>{passes++;return render(...args)}
    window.workload={
      setup,station,
      ${tags?`tag(id){setRackTag(state,id?{id,phase:'ready',name:'The Sparrow',fruit:'Sour cherries'}:null)},`:''}
      visit(room,pose){
        explore(true,room,pose)
        if(room===2){
          const night=nightAt(0,61000)
          showLevel(night.filled,night.heat,night.elapsed,night)
        }
        return station()
      },
      sample(ms=1000/60){
        renderer.info.reset()
        passes=0
        draw(t+=ms)
        const {calls,triangles,lines,points}=renderer.info.render
        const {width,height}=renderer.domElement
        const {room,pose}=station()
        return {width,height,pixels:width*height,calls,triangles,lines,points,passes,room,pose}
      }
    }`}
}],build:{write:false,cssCodeSplit:false,assetsInlineLimit:9999999,rollupOptions:{input:entry}}})
const out=(compiled.output||compiled[0].output)
const css=out.filter(o=>o.fileName.endsWith('.css')).map(o=>o.source).join('\n')
const js=out.find(o=>o.type==='chunk').code
const html=readFileSync(resolve(root,'index.html'),'utf8').replace('</head>',()=>'<style>'+css+'</style></head>').replace('/main.js','/meter.js')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true})
  if(quality!=='auto')await page.addInitScript(q=>localStorage.setItem('coolship-walking-graphics',q),quality)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message.slice(0,180))})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,280));console.log('ERROR',m.text().slice(0,280))}})
  await page.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/')return r.fulfill({body:html,contentType:'text/html'})
    if(path==='/meter.js')return r.fulfill({body:js,contentType:'text/javascript'})
    if(/^\/materials\/[\w.-]+$/.test(path))return r.fulfill({path:'public'+path})
    return r.abort()
  })
  await page.goto('http://game.test/#brewery',{waitUntil:'networkidle',timeout:90000})
  assert.deepEqual(errors,[])
  const setup=await page.evaluate(()=>window.workload.setup)
  console.log('Phone',setup)
  assert.ok(setup.touch&&setup.dpr===3&&setup.width===390&&setup.height===844)
  const result={setup,quality,views:{}}
  if(tags){
    const deltas=await page.evaluate(()=>{
      const w=window.workload
      w.tag(4)
      w.visit(0)
      w.tag(0)
      w.sample();w.sample()
      const base=w.sample(),rows=[]
      for(let i=1;i<=6;i++){
        w.tag(i);const next=w.sample()
        const el=document.getElementById('oak-tag'),r=el.getBoundingClientRect()
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        rows.push([i,next.calls-base.calls,next.triangles-base.triangles,next.passes-base.passes,
          Math.round(r.width),hit===el])
      }
      w.tag(0);w.sample()
      return rows
    })
    console.table(deltas)
    for(const [id,calls,triangles,passes,width,hit] of deltas){
      assert.ok(calls>0&&calls<=2&&triangles<4000&&passes===0,'Tag render cost on '+id)
      assert.ok(width>=44&&hit,'Tap the projected tag on '+id)
    }
    console.log('All six tag targets and draw budgets passed')
  }
  const cdp=await page.context().newCDPSession(page)
  const touch=async active=>{
    const touchPoints=[]
    if(active){
      for(const [id,x,y] of [['joystick',.5,.16],['look-stick',.8,.5]]){
        const b=await page.locator('#'+id).boundingBox()
        assert.ok(b&&b.width>0)
        touchPoints.push({id:touchPoints.length+1,x:b.x+x*b.width,y:b.y+y*b.height})
      }
    }
    await cdp.send('Input.dispatchTouchEvent',{type:active?'touchStart':'touchEnd',touchPoints})
  }
  for(const [name,room,pose] of [
    ['rack',0,[0,7.1,0,-.053]],
    ['aisle',0,[.15,13,Math.PI,-.05]],
    ['hall',1,[1.38,5.89,.244,.069]],
    ['door',1,[-3.8,4.65,Math.PI/2,-.12]],
    ['steam',2,[-1.11,4.36,-.96,-.29]],
  ]){
    const at=await page.evaluate(([room,pose])=>window.workload.visit(room,pose),[room,pose])
    assert.deepEqual(at,{room,pose})
    // Use two warm-up frames. Joining the adjacent spaces can mark the
    // next frame's shadow maps dirty even when that space is off screen.
    await page.evaluate(()=>{window.workload.sample();window.workload.sample()})
    await touch(true)
    const {sample,image}=await page.evaluate(save=>{
      const sample=window.workload.sample()
      const image=save?document.querySelector('#world').toDataURL('image/jpeg',.97):null
      return {sample,image}
    },frames)
    if(image)writeFileSync(folder+'/'+name+'.jpg',Buffer.from(image.split(',')[1],'base64'))
    await touch(false)
    assert.deepEqual(errors,[])
    assert.ok(sample.calls>0&&sample.triangles>0)
    assert.ok(Math.hypot(sample.pose[0]-pose[0],sample.pose[1]-pose[1])>0,'Walking stick did not advance')
    assert.notEqual(sample.pose[2],pose[2],'Look stick did not turn')
    result.views[name]=sample
    console.log(name,sample.width+'x'+sample.height,sample.pixels,'pixels',sample.passes,'passes',sample.calls,'calls',sample.triangles,'triangles')
  }
  writeFileSync(folder+'.json',JSON.stringify(result,null,2))
}finally{await browser.close()}
