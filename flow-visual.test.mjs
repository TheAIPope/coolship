// In-memory WebGL inspection of a transfer under the in-game clock.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {build} from 'vite'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const base='.'
const folder='scratch/flow-visual/'
mkdirSync(folder,{recursive:true})
const entry=resolve(base,'flow-test-window.js')
const compiled=await build({configFile:false,base:'./',logLevel:'error',plugins:[{
  name:'flow-test',resolveId(id){if(id===entry)return id},
  transform(src,id){
    if(id.endsWith('/cinema.js'))return `export function cameraShot(camera){
      const [fov,x,y,z,dx,dy,dz]=window.pose
      camera.position.set(x,y,z)
      camera.lookAt(dx,dy,dz)
      camera.fov=fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      return 2
    }`
    if(id.endsWith('/scene.js'))return src+'\n export {renderer}'
    if(id.endsWith('/wort-feed.js'))return src.replace('options.scene.add(spray)','options.scene.add(spray);window.testParts={jet,rain,spray,head,uniforms}')
    if(id.endsWith('/attic.js'))return src.replace('const steam=vapour','window.testParts.liquid=liquid; const steam=vapour')
  },
  load(id){if(id===entry)return `import {nightAt} from './night-clock.js'
    import {lastBottle} from './promise.js'
    import * as T from 'three'
    import {setScene,showLevel,renderShot,renderer} from './scene.js'
    const {s}=lastBottle(42)
    document.querySelector('#casks').innerHTML=s.barrels.map((b,i)=>'<button class="cask" data-nick=""><span>Age</span></button>').join('')
    setScene(s,false,false)
    // A separate top-down pass isolates the live surface, including its
    // fragment discards, so the rafters and strainer cannot hide dry patches.
    const top=new T.OrthographicCamera(-2.155,2.155,3.2,-3.2,.01,5)
    top.position.set(0,3,0);top.up.set(0,0,-1);top.lookAt(0,0,0)
    const target=new T.WebGLRenderTarget(108,160)
    const pixels=new Uint8Array(108*160*4)
    const stage=new T.Scene()
    stage.background=new T.Color(0xff00ff)
    let mask
    function coverage(mesh){
      if(!mesh.visible)return {wet:0,foam:0,center:0,far:0,minimum:0}
      const plane=mesh.clone()
      stage.add(plane)
      renderer.setRenderTarget(target)
      renderer.render(stage,top)
      renderer.readRenderTargetPixels(target,0,0,108,160,pixels)
      let wet=0
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+1]>0||pixels[i]!==255||pixels[i+2]!==255)wet++
      // Inspect the actual coefficient that blends the foam over the wort
      // without counting bright reflections or mist as foam. This second
      // pass uses a separate material with the live shader and uniforms.
      if(!mask){
        const {uniforms,vertexShader,fragmentShader}=mesh.material
        const mixLine='col=mix(col,milk,cover);'
        if(!fragmentShader.includes(mixLine))throw Error('Missing foam blend in surface shader')
        mask=new T.ShaderMaterial({uniforms,vertexShader,
          fragmentShader:fragmentShader.replace(mixLine,'gl_FragColor=vec4(cover,0.,0.,1.);return;')})
      }
      plane.material=mask
      renderer.render(stage,top)
      renderer.readRenderTargetPixels(target,0,0,108,160,pixels)
      renderer.setRenderTarget(null)
      stage.remove(plane)
      // The readback starts at the bottom left. With the camera looking
      // down, the farthest corner from the feed is top left (-x, -z).
      let foam=0,center=0,far=0,minimum=1
      for(let y=0;y<160;y++)for(let x=0;x<108;x++){
        const i=(y*108+x)*4
        const fraction=pixels[i+2]===255?0:pixels[i]/255
        minimum=Math.min(minimum,fraction)
        foam+=fraction
        if(x>=45&&x<63&&y>=68&&y<92)center+=fraction
        if(x<18&&y>=136)far+=fraction
      }
      return {wet:wet/(108*160),foam:foam/(108*160),center:center/(18*24),far:far/(18*24),minimum}
    }
    window.capture=({t,pose,picture=true})=>{
      const {filled,heat,elapsed}=nightAt(0,t*1000)
      if(pose)window.pose=pose
      showLevel(filled,heat,elapsed)
      const source=picture?renderShot(elapsed):null
      const {jet,rain,head,liquid,spray,uniforms}=window.testParts
      return {t,filled,heat,level:liquid.position.y,pan:liquid.visible,
        jet:jet.visible,drips:rain.visible,spray:spray.visible,pool:head.position.y,
        flow:jet.material.uniforms.flow?.value,impact:uniforms.impact.value,
        image:picture?source.toDataURL('image/jpeg',.965):null,
        ...(picture?coverage(liquid):{})}
    }
    window.capture({t:0,pose:[53,-1,2,4,1.45,1,2.4]})
  `}
}],build:{write:false,rollupOptions:{input:entry}}})
const html=readFileSync('index.html','utf8').replace('/main.js','/measure.js')
const js=compiled.output.find(o=>o.type==='chunk').code
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:840,height:512}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,250));console.log(m.text().slice(0,250))}})
  await page.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname.slice(1)
    if(!path)return r.fulfill({body:html,contentType:'text/html'})
    if(path==='measure.js')return r.fulfill({body:js,contentType:'text/javascript'})
    if(/^materials\/[\w.-]+$/.test(path))return r.fulfill({path:'public/'+path})
    return r.abort()
  })
  await page.goto('http://flow.test/',{waitUntil:'networkidle',timeout:75000})
  assert.deepEqual(errors,[])
  const views={oblique:[47,-.75,1.93,3.88,1.2,1.06,2.4],wide:[53,-2.11,2.2,4.28,.52,1.05,1.25],phone:[80,-1.11,1.85,4.36,1.23,.99,2.73]}
  const rows=[]
  for(const [key,pose] of Object.entries(views)){
    if(key==='phone'){
      await page.setViewportSize({width:390,height:844})
      await page.waitForFunction(()=>document.querySelector('#world').width===390)
    }
    const stages=key==='oblique'?[0,1,2,5,8,11,15,31,61,94,110,116,119,120,121,121.5,122,128,143,170,180]:[2,5,12,31,61,110,122,143,180]
    for(const t of stages){
      const {image,...r}=await page.evaluate(opt=>window.capture(opt),{t,pose})
      assert.deepEqual(errors,[])
      writeFileSync(folder+key+'-'+String(t).padStart(3,'0')+'.jpg',Buffer.from(image.split(',')[1],'base64'))
      if(key==='oblique'){
        rows.push(r)
        console.log(t,'fill',r.filled.toFixed(3),'level',r.level.toFixed(3),'jet',r.jet,'drips',r.drips,'flow',r.flow?.toFixed(3),'pool',r.pool.toFixed(3),'wet',r.wet.toFixed(3),'foam',r.foam.toFixed(3),'center',r.center.toFixed(3),'far',r.far.toFixed(3))
      }
    }
  }
  const data=await page.evaluate(()=>Array.from({length:1801},(_,i)=>window.capture({t:i/10,picture:false})))
  assert.deepEqual(errors,[])
  writeFileSync(folder+'results.json',JSON.stringify(data))
  writeFileSync(folder+'frames.json',JSON.stringify(rows))
  assert.equal(data[0].pan,false)
  assert.equal(data[0].jet,false)
  assert.equal(data[600].jet,true)
  assert.equal(data.at(-1).jet,false)
  assert.ok(data.every((d,i)=>!i||d.level>=data[i-1].level-1e-8))
  assert.ok(data.every(d=>!d.jet||d.level<data.at(-1).level))
  assert.ok(data.every(d=>!d.jet||d.flow>0))
  console.log('Last active jet',data.findLast(d=>d.jet)?.t,'last drops',data.findLast(d=>d.drips)?.t,'first full level',data.find(d=>d.level===data.at(-1).level).t)
  {
    // Check what was drawn, not just the timer's numeric fill fraction.
    // Compare average depth at 108×160 pixel sampling with the clock volume.
    const errors=rows.map(r=>Math.abs(r.wet*(r.level-.755)-r.filled*.18))
    console.log('Max difference from expected average depth',Math.max(...errors)*1000,'mm')
    assert.ok(Math.max(...errors)<.0005)
    assert.ok(rows.filter(r=>r.t>=11).every(r=>r.wet>.999))
    const at=t=>rows.find(r=>r.t===t)
    assert.ok(rows.every(r=>r.foam<=r.wet))
    assert.ok(at(11).foam>0&&at(11).foam<.30)
    assert.ok(at(31).foam>at(11).foam&&at(31).center<.25)
    assert.ok(at(61).foam>.58&&at(61).center>.95&&at(61).far<.15)
    assert.ok(at(94).foam>.94&&at(94).far>.40)
    for(const r of rows.filter(r=>r.t>=116&&r.t<=143))
      assert.ok(r.minimum>.99,'Uncovered area at '+r.t+' seconds')
    assert.ok(at(170).foam<.5)
    assert.equal(at(180).foam,0)
    assert.ok(data.every(d=>d.level<1.028))
    assert.ok(Math.abs(data.at(-1).level-.935)<1e-7)
    assert.ok(data[1215].drips&&!data[1215].jet)
    assert.equal(data.find(d=>d.level===data.at(-1).level).t,122)
    assert.ok(data.filter(d=>d.t>=121).every(d=>!d.jet))
    assert.ok(data.filter(d=>d.t>=122).every(d=>!d.drips&&!d.jet&&!d.spray))
    assert.ok(data.filter(d=>d.t>1&&d.t<122).every(d=>d.level>data[Math.round(10*d.t)-1].level))
  }
}finally{await browser.close()}
