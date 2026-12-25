// Scripted touch replay against the production bundle on disk. No server,
// test state injection or player storage needed. FLAT=1 tests CPU fallback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {tableKey,toastKey,readTable,readToast,newTable,tally,lesson,stock,wish,ordered} from './supper.js'

const {BUILD='dist',FLAT,RUN='one',SMALL}=process.env
const dir='scratch/v57/phone-'+RUN
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu-compositing',...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:'America/New_York'})
p.setDefaultTimeout(22000)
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
const read=async()=>readTable(await save(tableKey))||newTable()
async function shot(name,mode,rotate=false){
 await d.waitFor()
 const snapshot=async label=>{
   await tick(200)
   for(let j=0;j<10&&await d.locator('button:active').count();j++)await new Promise(r=>setTimeout(r,35))
   const problems=await d.evaluate(el=>{
     const issues=[]
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)issues.push('dialog '+el.scrollHeight+'/'+el.clientHeight)
     for(const b of el.querySelectorAll('button:not(:disabled)')){
       if(b.scrollHeight>b.clientHeight+2||b.scrollWidth>b.clientWidth+2)issues.push(b.dataset.frost+' clipped')
       const {left,right,bottom,top,width,height}=b.getBoundingClientRect()
       if(width&&height&&(left<0||right>innerWidth+1||top<0||bottom>innerHeight+1||height<43.99||width<43.99||
          !b.contains(document.elementFromPoint(left+width*.5,top+height*.5))))issues.push(b.dataset.frost+' '+[left,top,width,height])
     }
     return issues
   })
   await p.screenshot({path:dir+'/'+name+label+'.jpg',quality:86})
   if(problems.length)console.log('LAYOUT',name,label,problems)
   issues+=problems.length
 }
 console.log(name,await d.getAttribute('data-mode'),(await d.innerText()).replaceAll('\n',' ').slice(0,160))
 if(mode)assert.equal(await d.getAttribute('data-mode'),mode)
 assert.equal(new URL(p.url()).hash,'#supper-table')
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
   await button(id).tap({timeout:5000});await settle()
 }
}
async function ready(){
 await canvas.waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await settle()
 assert.equal(await d.getAttribute('data-render'),FLAT?'still':'three')
 same=await canvas.elementHandle()
}
let issues=0
async function drag(a,b,cancel=false){
 const cdp=await p.context().newCDPSession(p)
 const dots=await Promise.all([a,b].map(async id=>{
   const r=await button(id).boundingBox()
   return {x:r.x+r.width/2,y:r.y+r.height/2}
 }))
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 await send('Start',dots[0]);await send('Move',dots[1]);await tick(140)
 await send(cancel?'Cancel':'End');await cdp.detach();await settle()
}
async function reload(){
 const old=await p.evaluate(()=>({...localStorage}))
 await p.reload({waitUntil:'domcontentloaded'})
 await ready()
 assert.deepEqual(await p.evaluate(()=>({...localStorage})),old)
}
try{
 const now=Date.parse('2027-03-13T18:20:00-05:00')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(now+5000))
 await p.goto(base+'#supper-table',{waitUntil:'domcontentloaded'})
 await ready()
 await shot('01-welcome','pour',true)
 await tap('pour1')
 await shot('02-red','pour',true)
 const initial=await save(tableKey)
 await drag('cup1','cup0',true)
 assert.equal(await save(tableKey),initial)
 await drag('cup1','cup0')
 assert.deepEqual((await read()).cups,[[2,1,0],[3,0,0]])
 await shot('03-swap','pour')
 await tap('serve')
 await shot('04-supper','served',true)
 await tap('next')
 await shot('05-fork','pour',true)
 await drag('pour1','cup1')
 assert.deepEqual((await read()).cups[1],[0,1,0])
 await tap('undo cup0 pour0 pour0')
 await drag('pour1','cup0')
 await shot('06-shared','pour',true)
 await reload()
 await tap('pour2 pour2 pour0')
 await shot('07-two','pour',true)
 await tap('serve')
 await shot('08-gift','served',true)
 assert.equal((await read()).results[1].gift,0)
 await tap('next')
 await shot('09-dessert','pour',true)
 await tap('pour1 pour1 pour2 pour2 pour0 pour0 serve')
 await shot('10-miss','finish',true)
 assert.equal(tally(await read()).win,false)
 await tap('retry pour0 pour0 pour2 pour1 pour1 pour0 serve')
 await shot('11-house','finish',true)
 assert.equal(tally(await read()).perfect,true)
 await tap('keep0')
 await shot('12-trial','keep',true)
 await tap('change1')
 const input=p.locator('#supper-name')
 await input.fill('Bonfire at Bell Island')
 await input.blur()
 await shot('13-name','keep',true)
 await tap('seal')
 const s=readToast(await save(toastKey))
 assert.equal(s.name,'Bonfire at Bell Island')
 await shot('14-sealed','finish',true)
 await reload()
 await tick(s.due-await p.evaluate(()=>Date.now())-1)
 assert.equal(await button('morning').count(),0)
 await tick(10)
 await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 await shot('15-dawn','finish',true)
 await tap('morning')
 await shot('16-taste','morning',true)
 await tap('vote1')
 await shot('17-voted','voted',true)
 const before=await save(toastKey)
 await tap('again')
 await reload()
 assert.equal((await read()).lesson,lesson(readToast(before)))
 assert.equal((await read()).seed,1)
 assert.equal(before,await save(toastKey))
 await shot('18-new','pour')
 if(process.env.PIER){
   await tap('pier')
   await button('toSupper').waitFor()
   await tap('toSupper')
   await shot('19-back','pour')
 }
 await tap('pour1 swap serve next pour1 pour1 pour0 pour0 pour0 pour2 serve next')
 await shot('20-regular','pour',true)
 const available=stock(await read())
 await tap('special')
 await shot('21-same-again','pour',true)
 const repeated=await read()
 assert(ordered(repeated))
 assert.deepEqual(stock(repeated),available.map((n,i)=>n-repeated.special.cup[i]))
 await reload()
 const friend=wish(repeated)[1]
 const share=[friend.ideal,friend.alt].find(c=>c&&c.every((n,i)=>n<=stock(repeated)[i]))
 assert.ok(share)
 for(const [i,n] of share.entries())for(let j=0;j<n;j++)await tap('pour'+i)
 await tap('serve')
 await shot('22-menu','finish',true)
 assert.match(await d.innerText(),/Bonfire at Bell Island/)
 assert.equal(tally(await read()).win,true)
 assert.deepEqual(errors,[])
 assert.equal(issues,0)
 console.log('PASS fresh',FLAT?'fallback':'WebGL','slide, pour, recover, name, dawn and carry')
}catch(e){console.error((await d.innerText({timeout:1000}).catch(()=>'')),errors);throw e}
finally{await browser.close()}
