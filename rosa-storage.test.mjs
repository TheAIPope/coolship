import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {rosaKey} from './rosa.js'
const br=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
try{
 const p=await br.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:3,viewport:{width:390,height:844}})
 p.setDefaultTimeout(45000)
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.protocol==='blob:')return r.continue()
  if(u.origin!=='https://coolship.test'||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
  return r.fulfill({path:(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
 })
 await p.addInitScript(key=>{
   const set=Storage.prototype.setItem
   localStorage.setItem(key,'{"v":1,"history":["bad-entry"]}')
   Storage.prototype.setItem=function(k,v){
     if(k===key)throw new DOMException('No space','QuotaExceededError')
     return set.call(this,k,v)
   }
 },rosaKey)
 await p.goto('https://coolship.test/#rosas')
 const room=p.locator('#rosas[open]')
 const state=()=>room.innerText()
 const choose=a=>room.locator('[data-rosa="'+a+'"]').press('Enter')
 await room.waitFor()
 assert.match(await state(),/NOT SAVED/i)
 await choose('jeanne')
 assert.match(await state(),/Guests 3\/9/i)
 await choose('jan')
 await choose('next')
 await choose('jeanne')
 await choose('house')
 await choose('jan')
 await choose('next')
 await choose('jeanne')
 await choose('young')
 await choose('elise')
 assert.match(await state(),/Both cafés stay open/)
 await choose('undo')
 await choose('young')
 await choose('elise')
 assert.equal(await p.evaluate(key=>localStorage.getItem(key),rosaKey),'{"v":1,"history":["bad-entry"]}')
 await p.keyboard.press('Escape')
 await p.locator('#lost-blend[open]').waitFor()
 assert.deepEqual(errs,[])
 console.log('Quota failure with unreadable ledger, unsaved warning, all three winters by keyboard, Undo, Escape and no write passed')
}finally{await br.close()}
