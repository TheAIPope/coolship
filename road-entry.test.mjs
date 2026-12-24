// Check entrances from a new phone and a legacy brewer with an unlocked tour.
import {chromium} from 'playwright'
import {newGame} from './sim.js'
import {newRoad,roadKey} from './fair.js'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='scratch/v29/entrances'
mkdirSync(dir,{recursive:true})
const base='https://coolship.test/'
const errors=[]
const chrome=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
const legacy=newGame(578)
delete legacy.house
const old=JSON.stringify({game:legacy,moving:false})
const freshRoad={...newRoad(),open:1,training:['steady'],stars:[3,0,0,0,0]}
async function phone(loaded=false){
  const p=await chrome.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(11000)
  p.on('pageerror',e=>{errors.push(e.stack);console.log(e.stack.slice(0,260))})
  if(loaded)await p.addInitScript(({old,key,b})=>{
    if(!localStorage.getItem(key)){
      localStorage.setItem('coolship-v1',old)
      localStorage.setItem(key,JSON.stringify(b))
    }
  },{old,key:roadKey,b:freshRoad})
  await p.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!=='https://coolship.test'||!/^[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:'dist/'+(u.pathname.slice(1)||'index.html')})
  })
  return p
}
const hit=(p,id)=>p.locator('#road [data-road="'+id+'"]:visible').last().tap()
const action=(p,id)=>p.locator('[data-a="'+id+'"]:visible').last().tap()
const where=(p,id)=>p.locator('#road[open][data-view="'+id+'"]').waitFor()
const fits=async(p,el)=>{
  const {x,y,width:w,height:h}=await p.locator(el).boundingBox()
  const {width,height}=p.viewportSize()
  assert.ok(x>=-1&&y>=-1&&x+w<=width+1&&y+h<=height+1,JSON.stringify({el,x,y,w,h,width,height}))
}
try{
 const p=await phone()
 await p.goto(base)
 for(const [width,height] of [[320,568],[375,667],[568,320],[844,390],[390,844],[1366,768]]){
   await p.setViewportSize({width,height})
   await p.locator('[data-welcome=games]').waitFor()
   await p.evaluate(()=>document.fonts.ready)
   for(const id of ['start','games','volume','watch'])await fits(p,'[data-welcome='+id+']')
   const touchTitle=await p.evaluate(()=>{
     const words=document.createRange()
     words.selectNodeContents(document.querySelector('.wc-intro h1'))
     const title=words.getBoundingClientRect()
     const btn=document.querySelector('.wc-games').getBoundingClientRect()
     return btn.top<title.bottom&&btn.bottom>title.top&&btn.left<title.right&&btn.right>title.left
   })
   assert.ok(!touchTitle,'Game modes covers title at '+width)
   await p.screenshot({path:dir+'/home-'+width+'.jpg'})
   await p.tap('[data-welcome=games]')
   await where(p,'modes')
   await fits(p,'[data-road=tour]')
   await fits(p,'[data-road=night]')
   await p.screenshot({path:dir+'/menu-'+width+'.jpg'})
   await hit(p,'story')
   console.log('Fresh opening and game menu',width,height)
 }
 await p.setViewportSize({width:390,height:844})
 await p.tap('[data-welcome=games]')
 await hit(p,'night')
 await p.locator('#little-cellar[open]').waitFor()
 await p.goto(base+'#games')
 await where(p,'modes')
 await hit(p,'walk')
 await p.locator('#panel[open]').waitFor()
 assert.match(await p.locator('#panel').innerText(),/3D walk/)
 await p.close()
 const l=await phone(true)
 await l.goto(base+'#games')
 await where(l,'modes')
 await l.screenshot({path:dir+'/classic.jpg'})
 await hit(l,'farm')
 await action(l,'market')
 await action(l,'brussels')
 await where(l,'route')
 await hit(l,'quit')
 await action(l,'settings')
 await action(l,'games')
 await hit(l,'tour')
 await hit(l,'place4')
 await hit(l,'last')
 await where(l,'bar')
 await hit(l,'audio')
 await l.keyboard.down('Space')
 await l.waitForTimeout(195)
 await l.keyboard.up('Space')
 await hit(l,'pause')
 await hit(l,'quit')
 const state=await l.evaluate(key=>JSON.parse(localStorage.getItem(key)),roadKey)
 assert.equal(state.run.last,true)
 await l.goto(base+'#last-call')
 await where(l,'pause')
 await hit(l,'resume')
 await where(l,'bar')
 assert.equal(await l.evaluate(()=>localStorage['coolship-v1']),old)
 console.log('Night cellar, walk fallback, brewery, market, settings, audio, keyboard, Last Call resume and legacy save passed')
 assert.deepEqual(errors,[])
}finally{await chrome.close()}
