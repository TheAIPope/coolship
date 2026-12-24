import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'vite'
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {newGame} from './sim.js'
import {order,deliver} from './regular.js'
const entry=resolve('instrument-plates.js')
const built=await build({configFile:false,plugins:[{
  name:'photos-qa',
  resolveId(id){if(id===entry)return entry},
  load(id){if(id===entry)return `import './main.js'
    import {explore,station} from './scene.js'
    window.pose=(room,pose)=>explore(true,room,pose)
    window.eye=station`}
}],base:'/',logLevel:'error',build:{write:false,minify:false,assetsInlineLimit:9999999,cssCodeSplit:false,rollupOptions:{input:entry}}})
const out=(built.output||built[0].output)
const css=out.filter(x=>x.fileName.endsWith('.css')).map(x=>x.source).join('\n')
const js=out.find(x=>x.type==='chunk').code
const doc=read('index.html','utf-8').replace('</head>',()=>'<style>'+css+'</style></head>').replace('<script type="module" src="/main.js"></script>',()=>'<script>window.CELLAR_ASSETS={}</script><script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:812,height:705},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.log('ERR',e.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('ERR',m.text())}else if(m.text().includes('TOAST'))console.log(m.text())})
await page.route('**/*',route=>{
 if(route.request().resourceType()==='document')return route.fulfill({body:doc,contentType:'text/html'})
 const url=new URL(route.request().url()); if(/^\/materials\/[a-zA-Z0-9_]+\.(png|webp|jpg)$/.test(url.pathname))return route.fulfill({path:'public'+url.pathname})
 console.log('aborted',url.pathname.slice(0,72));return route.abort()
})
page.setDefaultTimeout(26000)
const act=k=>page.locator('[data-print="'+k+'"]:visible').tap()
const shot=async name=>{await page.screenshot({path:'/tmp/coolship-print-'+name+'.png'});console.log('shot',name)}
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('coolship-v1-photographs-1'))?.photos)
const play=key=>page.locator('[data-a="'+key+'"]:visible').last().tap()
const idle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
const game=newGame(597)
const {a,b,n}=order(game).best
deliver(game,{a,b,n,scale:1,index:0,turn:0,name:'Les sept vues'})
const original=JSON.stringify({game,moving:false})
await page.addInitScript(raw=>localStorage.setItem('coolship-v1',raw),original)
try{
 await page.goto('http://game.test/#brewery',{waitUntil:'networkidle',timeout:60000})
 await page.waitForSelector('#scene.ready')
 await play('walk')
 await play('camera')
 await page.keyboard.down('ArrowLeft')
 await page.waitForTimeout(360)
 await page.keyboard.up('ArrowLeft')
 assert.ok((await page.evaluate(()=>window.eye())).pose[2]>0)
 const poses=[
  [0,[.47,5.72,.1,-.047],'cellar'],
  [0,[.62,11.39,Math.PI-.07,-.076],'aisle'],
  [0,[-.45,39.62,Math.PI+.32,-.075],'bond'],
  [1,[-.3,3.49,-.035,.16],'hall'],
  [2,[-1.11,4.36,-.58,-.206],'attic'],
  [3,[.15,2.29,-.042,-.095],'taproom'],
  [3,[7.13,-.98,-2.83,-.17],'street']
 ]
 for(const [room,pose,id] of poses){
   await page.evaluate(([i,position])=>window.pose(i,position),[room,pose])
   await idle()
   await page.waitForTimeout(480)
   await idle()
   if(room===2)await shot('finder')
   await act('shutter')
   await page.locator('[name=print-title]').waitFor()
   if(id==='cellar')await page.locator('[name=print-title]').fill('Les fûts de Lucie')
   if(id==='street')await shot('street')
   await act('save')
   assert.equal((await saved())[0].room,id)
   if(id!=='street')await act('camera')
 }
 await idle()
 await shot('complete')
 const poster=page.waitForEvent('download')
 await act('poster')
 await (await poster).saveAs('/tmp/coolship-poster.jpg')
 await act('exit')
 assert.equal(await page.evaluate(()=>localStorage.getItem('coolship-v1')),original)
 await page.setViewportSize({width:390,height:844})
 await page.reload({waitUntil:'networkidle'})
 await play('journal')
 await play('album')
 await idle()
 await shot('phone')
 await act('view-6')
 await shot('single')
 const dl=page.waitForEvent('download')
 await act('download')
 await (await dl).saveAs('/tmp/coolship-photograph.jpg')
 await act('remove')
 await act('cancel')
 assert.equal((await saved()).length,7)
 await act('remove')
 await act('discard')
 assert.equal((await saved()).length,6)
 await act('camera')
 await act('zoom')
 await shot('zoom')
 await act('shutter')
 await shot('fresh')
 await act('again')
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('body.walking').count(),1)
 assert.equal(await page.locator('body.in-finder').count(),0)
 assert.equal(await page.evaluate(()=>localStorage.getItem('coolship-v1')),original)
 assert.deepEqual(errors,[])
 console.log('Print QA passed.')
}catch(e){
 await shot('error')
 console.log((await page.locator('body').innerText()).slice(0,280));throw e
}finally{await browser.close()}
