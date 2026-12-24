// Phone-only strategies. Read the visible cask, words on screen and actions.
// No game model, inspection of localStorage or advance knowledge of rolls.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const site='https://coolship.test/',path=process.env.BUILD||'dist'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
function decide(play,screen){
 const {open,title,cash,bill,year,shares}=screen
 const allowed=id=>open.includes(id)
 if(allowed('pay')){
   if(allowed('supper')&&(cash<bill||play==='supper'))return 'supper'
   if(allowed('trade')&&shares<2&&play==='trade')return 'trade'
   return 'pay'
 }
 if(allowed('share'))return 'share'
 if(!allowed('keep'))return 'sell'
 if(play==='sell')return 'sell'
 if(play==='supper'&&year===1962)return 'keep'
 if(title==='Old Chapel')return 'keep'
 if(title==='The Mill'&&play==='pair')return 'keep'
 return 'sell'
}
async function reader(play){
 const p=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}})
 p.setDefaultTimeout(9000)
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  return u.origin==='https://coolship.test'?r.fulfill({path:path+'/'+(u.pathname.slice(1)||'index.html')}):r.abort()
 })
 await p.goto(site+'#changing-bar')
 const game=p.locator('#bar-game[open]')
 await game.waitFor()
 let correction=false,done=false
 for(let n=1;n<=34;n++){
   const visible=await game.evaluate(d=>({text:d.innerText,title:d.querySelector('h2')?.textContent,
    cash:+d.querySelector('.cb-stats b').textContent.split(' ').at(-1),
    bill:+d.querySelectorAll('.cb-stats b')[1].textContent.split(' ').at(-1),
    shares:+d.querySelectorAll('.cb-stats b')[2].textContent.split(' ')[0],
    year:+d.querySelector('header small').textContent.match(/196[2-5]/)[0],open:[...d.querySelectorAll('[data-bar]:enabled')].filter(el=>!!el.offsetWidth).map(el=>el.dataset.bar)}))
   if(play==='review')console.log(visible.text.replaceAll('\n',' / '),visible.open.join(' '))
   if(visible.open.includes('retry')||visible.open.includes('next')){
     console.log(play,n,visible.text.replaceAll('\n',' / '))
     if(play==='relearn'&&!correction){
       assert.ok(visible.open.includes('rewind'))
       assert.match(visible.text,/1963 you could afford/)
       correction=true
       await game.locator('[data-bar=rewind]').tap()
       continue
     }
     if(play==='relearn'){
       assert.ok(correction)
       assert.equal(visible.title,'A full house')
     }
     if(play==='sell')assert.equal(visible.title,'Jan needed more')
     if(['pair','trade','supper'].includes(play))assert.equal(visible.title,'A full house')
     done=true
     break
   }
   const id=decide(correction?'trade':play,visible)
   assert.ok(visible.open.includes(id),JSON.stringify(visible))
   await game.locator('[data-bar='+id+']').tap()
 }
 assert.ok(done,'No result after 34 taps for '+play)
 await p.close()
}
try{
 const plans=process.argv.length>2?process.argv.slice(2):['sell','pair','supper','trade','relearn']
 for(const play of plans)await reader(play)
}finally{await browser.close()}
