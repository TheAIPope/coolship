// A real pre-booked placement beside a house release. Visit the occupied
// bay at walking height, then tap the glass itself and return to the world.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {newGame,extend,layDown} from './sim.js'
import {book} from './rack-shift.js'
import {play} from './rack-players.mjs'
const farm=newGame(42)
extend(farm)
layDown(farm,{2:120},'Night Snow')
book(farm,play(0,'Plan with cart'))
const before=JSON.stringify({game:farm,moving:false})
const build=process.env.BUILD||'dist',base='https://rackwalk.test/'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const dir='scratch/v36/visit'
mkdirSync(dir,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(60000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.fulfill({path:build+'/'+(new URL(r.request().url()).pathname.slice(1)||'index.html')}))
 await p.addInitScript(saved=>localStorage.setItem('coolship-v1',saved),before)
 await p.goto(base+'#brewery')
 const tap=q=>p.locator(q).tap()
 const step=key=>tap('#rack-game[open] [data-rack="'+key+'"]')
 const room=p.locator('#rack-game[open][data-phase="packed"]')
 await tap('#commands nav [data-a=cellar]')
 await tap('#panel [data-a=racks]')
 await tap('#panel [data-a=rack-shift]')
 await room.waitFor()
 await step('focus')
 const label=p.locator('#landmarks [data-a=spot-racks]:visible')
 await label.waitFor()
 await p.waitForTimeout(900)
 await p.screenshot({path:dir+'/marked.jpg',quality:92})
 // Tap a crate on the left of the second rack. No marker under the tap.
 const what=await p.evaluate(()=>document.elementFromPoint(127,365).closest('[data-a]')?.dataset.a)
 assert.equal(what,undefined)
 await p.touchscreen.tap(127,365)
 await room.waitFor()
 console.log('Direct tap on the second rack opened the reserved cases')
 await step('focus')
 await label.tap()
 await tap('#panel [data-a=rack-shift]')
 await room.waitFor()
 await step('exit')
 await p.locator('#panel[open]').waitFor()
 await tap('#panel [data-a="inspect-lot:0"]')
 assert.match(await p.locator('#panel').innerText(),/Night Snow/)
 assert.equal(await p.evaluate(()=>localStorage.getItem('coolship-v1')),before)
 assert.deepEqual(errors,[])
 console.log('Marker, guest cases, named house lot and unchanged saved farm verified')
}finally{await browser.close()}
