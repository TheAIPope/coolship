// Scripted touch replay against the production bundle on disk. No server,
// test state injection or player storage needed. FLAT=1 tests CPU fallback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {caseKey,trialKey,evaluate,readCase} from './winter-case.js'

const {BUILD='dist',FLAT,RUN='one',SMALL}=process.env
const dir='scratch/v54/phone-'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'America/New_York'})
p.setDefaultTimeout(14000)
const errors=[],base='https://coolship.test/'
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.protocol==='blob:')return r.continue()
 assert.equal(u.origin+'/',base)
 return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
})
const d=p.locator('#frost[open]'),button=id=>d.locator('[data-frost="'+id+'"]:visible').last(),canvas=d.locator('canvas').first()
const tick=ms=>p.clock.fastForward(ms)
async function settle(){await tick(1250);await tick(2400);await tick(100)}
const view=(width,height)=>p.setViewportSize({width,height})
let same
const save=async key=>await p.evaluate(k=>localStorage.getItem(k),key)
const read=async()=>readCase(await save(caseKey))
async function shot(name,mode,rotate=false){
 await d.waitFor()
 const snapshot=async label=>{
   await tick(200)
   const problems=await d.evaluate(el=>{
     const issues=[]
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)issues.push('dialog '+el.scrollHeight+'/'+el.clientHeight)
     for(const b of el.querySelectorAll('button:not(:disabled)')){
       const {left,right,bottom,top,width,height}=b.getBoundingClientRect()
       if(width&&height&&(left<0||right>innerWidth+1||top<0||bottom>innerHeight+1||height<43.99||width<43.99||
          !b.contains(document.elementFromPoint(left+width*.5,top+height*.5))))issues.push(b.dataset.frost+' '+[left,top,width,height])
     }
     return issues
   })
   await p.screenshot({path:dir+'/'+name+label+'.jpg',quality:86})
   if(problems.length)console.log('LAYOUT',name,label,problems)
   assert.deepEqual(problems,[])
 }
 console.log(name,await d.getAttribute('data-mode'),(await d.innerText()).replaceAll('\n',' ').slice(0,160))
 if(mode)assert.equal(await d.getAttribute('data-mode'),mode)
 assert.equal(new URL(p.url()).hash,'#next-winter')
 assert(await same.evaluate(el=>el.isConnected))
 await snapshot('')
 if(rotate&&SMALL){
   for(const [w,h] of [[320,568],[844,390],[568,320]]){
     await view(w,h);await settle();await snapshot('-'+w)
   }
   await view(390,844);await settle()
 }
}
async function tap(ids){
 for(const id of ids.split(' ')){
   await button(id).tap();await settle()
 }
}
async function hit(x,y){
 const r=await canvas.boundingBox()
 const f=Math.min(r.width/1.36,r.height/.91)
 await p.touchscreen.tap(r.x+r.width/2+f*x,r.y+r.height/2+f*y)
 await settle()
}
async function slide(direction){
 const r=await d.locator('.wc-slide').boundingBox()
 const cdp=await p.context().newCDPSession(p)
 const touch=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:dx==null?[]:[{x:r.x+r.width*(.5+dx),y:r.y+r.height*.4}]})
 await touch('Start',0);await touch('Move',direction*.1);await tick(100);await touch('End');await settle()
 await cdp.detach()
}
async function ready(){
 await canvas.waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await settle()
 assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
 same=await canvas.elementHandle()
}
try{
 const now=Date.parse('2027-01-17T11:00:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
 await p.goto(base+'#next-winter',{waitUntil:'domcontentloaded'})
 await ready()
 await shot('01-offer','offer',true)
 await tap('takeCase')
 await shot('02-mark','mark',true)
 await hit(-.325,.012)
 await shot('03-barn','plan',true)
 await tap('rackSpace a a')
 await shot('04-split','split',true)
 await tap('b')
 await shot('05-winter','taste',true)
 await hit(.325,.012)
 await shot('06-sample','taste')
 await hit(-.325,.012)
 await shot('07-bill','bill',true)
 await tap('borrow')
 await shot('08-bench','blend',true)
 await tap('copyLabel')
 await shot('09-memory','blend',true)
 assert(!evaluate(await read()).repeat)
 await hit(-.325,.012)
 await shot('10-correct','blend',true)
 assert(evaluate(await read()).repeat)
 await slide(-1)
 assert.equal((await read()).blend[0],4)
 await slide(1)
 assert.equal((await read()).blend[0],5)
 const g=await read()
 await p.reload({waitUntil:'domcontentloaded'})
 await ready()
 assert.deepEqual(await read(),g)
 await tap('bottleCase')
 await shot('11-bottles','deliver',true)
 await hit(0,-.09)
 await shot('12-result','result',true)
 await tap('swapB')
 await shot('13-swap','variant',true)
 await tap('setTrial')
 const sealed=JSON.parse(await save(trialKey))
 assert(sealed)
 await tap('tryAgain takeCase a rackSpace a a a b a sellB a a a a a a')
 await shot('13b-cafe','blend',true)
 await tap('tradeBack')
 assert.equal(evaluate(await read()).balance,24)
 await tap('bottleCase serveCase')
 assert(evaluate(await read()).repeat)
 await tap('tryAgain takeCase b nellSpace b a shareBill b a b b b a bottleCase serveCase')
 await shot('14-nell','result')
 assert.deepEqual(JSON.parse(await save(trialKey)),sealed)
 await p.clock.fastForward(86400000*4)
 await tap('openTrial')
 await shot('15-trial','trial',true)
 await tap('glassR')
 await shot('16-picked','trial',true)
 await tap('caseBack newWinter')
 await shot('17-new-night','offer')
 assert.equal((await read()).seed,1)
 await tap('caseReturn')
 await button('uncork').waitFor()
 await tap('caseStart')
 await shot('18-regular','offer')
 assert.deepEqual(errors,[])
 console.log('PASS shared walk, 3D hit targets, taps, reload, same winter, changed winter, two bills, preserved tasting and late return')
}catch(e){
 console.error(await d.innerText({timeout:1500}).catch(()=>''),errors)
 await p.screenshot({path:dir+'/error.jpg'});throw e
}finally{await browser.close()}
