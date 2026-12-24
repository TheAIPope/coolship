import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'vite'
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
const entry=resolve('instrument-walk.js')
const built=await build({configFile:false,plugins:[{
  name:'walk-qa',
  resolveId(id){if(id===entry)return entry},
  load(id){if(id===entry)return `import './main.js'
    import {explore,station,following} from './scene.js'
    window.portals=(n,pose)=>{explore(true,n,pose);return station()}
    window.eye=station
    window.striding=following`}
}],base:'/',logLevel:'error',build:{write:false,minify:false,assetsInlineLimit:9999999,cssCodeSplit:false,rollupOptions:{input:entry}}})
const out=(built.output||built[0].output)
const css=out.filter(x=>x.fileName.endsWith('.css')).map(x=>x.source).join('\n')
const js=out.find(x=>x.type==='chunk').code
const doc=read('index.html','utf-8').replace('</head>',()=>'<style>'+css+'</style></head>').replace('<script type="module" src="/main.js"></script>',()=>'<script>window.CELLAR_ASSETS={}</script><script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:350,height:725},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.route('**/*',route=>{
 if(route.request().resourceType()==='document')return route.fulfill({body:doc,contentType:'text/html'})
 const url=new URL(route.request().url()); if(/^\/materials\/[a-zA-Z0-9_]+\.(png|webp|jpg)$/.test(url.pathname))return route.fulfill({path:'public'+url.pathname})
 console.log('aborted',url.pathname.slice(0,72));return route.abort()
})
try{
await page.goto('http://game.test/#brewery',{waitUntil:'networkidle',timeout:60000})
await page.waitForSelector('#scene.ready')
const pi=Math.PI
const cdp=await page.context().newCDPSession(page)
page.setDefaultTimeout(50000)
const shot=name=>page.screenshot({path:'/tmp/farm-'+name+'.png'})
const action=a=>page.locator('[data-a="'+a+'"]:visible').last().tap()
const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
const book=()=>page.evaluate(()=>localStorage.getItem('coolship-v1'))
const beforeWalk=await book()
// A swipe starts with implicit capture on the canvas. Verify the second
// half still turns after capture transfers to the scene element.
await page.evaluate(()=>window.portals(0,[0,5,0,0]))
await settle()
for(const x of [85,105,125,145,165,185]){
  await cdp.send('Input.dispatchTouchEvent',{type:x===85?'touchStart':'touchMove',touchPoints:[{x,y:176}]})
}
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
const swipe=await page.evaluate(()=>window.eye().pose[2])
assert.ok(Math.abs(swipe-100*4.45/350)<.001,'Truncated swipe, turned '+swipe+' radians')
console.log('Full mobile swipe',swipe)
await action('return')
await page.goto('http://game.test/#taproom')
await page.locator('[data-a=spot-street]:visible').waitFor()
await settle()
await shot('door')
await action('spot-street')
await page.waitForSelector('[aria-label="Close front door"]')
await settle()
await shot('street')
await action('spot-street')
await page.waitForSelector('[aria-label="Open front door"]')
await action('map')
await shot('map')
await action('bottle-room')
await page.locator('body.in-bond').waitFor({state:'attached'})
await settle()
await shot('bottles')
assert.equal(await page.locator('.tour-heading span').innerText(),'Bottle room')
await action('spot-racks')
await shot('ledger')
await page.getByRole('button',{name:'Close',exact:true}).tap()
for(const [name,x,z,yaw,pitch] of [
  ['cases',.45,35.25,pi+.38,-.32],
  ['corker',-.08,40.67,pi+.84,-.14],
  ['archive',-.75,42.21,1.82,-.13],
  ['passage',0,36.52,pi,-.12]
]){
  await page.evaluate(pose=>window.portals(0,pose),[x,z,yaw,pitch])
  await settle()
  await shot(name)
}
for(const forward of [true,false]){
  const b=await page.locator('#joystick').boundingBox()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height*(forward?.10:.90)}]})
  try{await page.waitForFunction(go=>go?window.eye().pose[1]>39.15:window.eye().pose[1]<36.8,forward)}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  console.log('Through the bottle room door',await page.evaluate(()=>window.eye()))
}
assert.equal(await book(),beforeWalk)
assert.deepEqual(errors,[])
if(!process.env.DETAILS_ONLY){
const steps=[
 [1,3,-5.7,4.65,pi/2],
 [3,1,0,4.45,pi],
 [1,2,5.1,-2.735,-pi/2],
 [2,1,0,7.7,pi],
 [1,0,-.65,7.3,pi],
 [0,1,5.5,6,-pi/2],
 [1,1,5,2.87,0],
 [1,1,5,-2.735,pi],
]
for(const [room,goal,x,z,angle] of steps){
  const before=await page.evaluate(([n,pose])=>window.portals(n,pose),[room,[x,z,angle,0]])
  const box=await page.locator('#joystick').boundingBox()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height*.1}]})
  await page.waitForFunction(([room,goal,z])=>{
      const {room:r,pose:[a,b]}=window.eye()
      if(room===goal)return z>0?b<-2.03:b>2.29
      if(r!==goal)return false
      if(r===1)return room===2?a<6:room===3?a>-6:b<7.7
      return goal===0?a<6:goal===2?b<8:b<4.8
    },[room,goal,z],{timeout:35000})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  const after=await page.evaluate(()=>window.eye())
  console.log(JSON.stringify({before,goal,after}))
}
await page.evaluate(()=>window.portals(0,[0,5,0,0]))
for(const goal of [1,2,1,3,1,0]){
  await page.locator('[data-a="stroll:'+goal+'"]').tap()
  await page.waitForFunction(goal=>window.eye().room===goal&&!document.querySelector('.travel.underway')&&!window.striding(),goal,{timeout:70000})
  console.log('Arrived via Walk to',goal,await page.evaluate(()=>window.eye()))
}
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
