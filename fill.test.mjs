import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
// REALTIME=1 observes the full 180 seconds without changing the clock.
// The ordinary smoke test checks the same live controls, then skips to dawn.
const realtime=process.env.REALTIME==='1'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',err=>{errors.push(err);console.log(err)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.setDefaultTimeout(45000)
await page.route('**/*',route=>route.request().resourceType()==='document'?route.fulfill({path:'Coolship.html',contentType:'text/html'}):route.abort())
const action=a=>page.locator('[data-a="'+a+'"]:visible').last().tap()
mkdirSync('scratch/loft',{recursive:true})
const shot=name=>page.screenshot({path:'scratch/loft/'+name+'.png'})
const book=()=>page.evaluate(()=>localStorage.getItem('coolship-v1'))
const fill=page.locator('section.transfer')
const night=id=>fill.locator('[data-night="'+id+'"]').tap()
async function observe(minimum,label){
  await page.waitForFunction(min=>Number(document.querySelector('section.transfer')?.dataset.elapsed)>=min,minimum,{timeout:115000})
  const state=await fill.evaluate(el=>{
    const {elapsed,filled,heat}=el.dataset,bar=el.querySelector('[role="progressbar"]')
    return {elapsed:Number(elapsed),filled:Number(filled),heat:Number(heat),
      progress:Number(bar.getAttribute('aria-valuenow')),duration:Number(bar.getAttribute('aria-valuemax'))}
  })
  assert.equal(state.duration,180)
  assert.equal(state.progress,state.elapsed)
  assert.ok(state.filled>=0&&state.filled<=1&&state.heat>=0&&state.heat<=1)
  console.log(label,state)
  await shot(label)
  return state
}
try{
  await page.goto('http://game.test/#coolship',{waitUntil:'networkidle',timeout:60000})
  await page.waitForSelector('#scene.ready')
  await page.waitForSelector('[data-a=spot-valve]:visible')
  await page.waitForTimeout(850)
  await shot('arrival')
  const initial=await book()
  await action('tour-audio')
  const started=Date.now()
  await action('spot-valve')
  await fill.waitFor()
  assert.equal(await fill.locator('[data-night=visit]').innerText(),'Visit cellar')
  const early=await observe(5,'early')
  assert.ok(early.filled>0&&early.filled<1)
  await night('visit')
  await page.locator('body.walking[data-room=cellar]').waitFor({state:'attached'})
  assert.equal(await page.locator('dialog[open]').count(),0)
  // The transfer must not intercept the walking controls.
  const pad=page.locator('#joystick')
  await pad.waitFor()
  const box=await pad.boundingBox()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/4)
  await page.mouse.down()
  try{
    await page.waitForTimeout(500)
    assert.match(await pad.locator('i').evaluate(el=>el.style.transform),/translate/)
  }finally{await page.mouse.up()}
  const away=await observe(early.elapsed+2,'away')
  assert.ok(away.filled>early.filled)
  assert.equal(await fill.locator('[data-night=visit]').innerText(),'Back to pan')
  await night('visit')
  await page.locator('body.walking[data-room=attic]').waitFor({state:'attached'})
  await night('view')
  await fill.locator('[data-night=view]').filter({hasText:'Inlet view'}).waitFor()
  const pouring=await observe(realtime?58:away.elapsed+2,'pour')
  assert.ok(pouring.filled>away.filled&&pouring.filled<1)
  if(realtime){
    const halfway=await observe(90,'halfway')
    assert.equal(halfway.heat,1)
    await night('visit')
    await page.locator('body.walking[data-room=cellar]').waitFor({state:'attached'})
    await observe(halfway.elapsed+3,'dry-cellar')
    await night('visit')
    await page.locator('body.walking[data-room=attic]').waitFor({state:'attached'})
    const back=await observe(halfway.elapsed+6,'back-in-steam')
    assert.ok(back.filled>halfway.filled&&back.heat===1)
    await night('view')
    const full=await observe(126,'steam')
    const cool=await observe(166,'cooling')
    assert.equal(full.filled,1)
    assert.equal(cool.filled,1)
    assert.ok(cool.heat<full.heat,'The full pan should lose heat before dawn')
  }else{
    await night('skip')
  }
  await fill.waitFor({state:'hidden'})
  if(realtime){
    const duration=(Date.now()-started)/1000
    assert.ok(duration>=179&&duration<215,'Unexpected duration '+duration+' seconds')
    console.log('Dawn after',duration,'seconds')
  }
  await shot('full')
  assert.equal(await book(),initial)
  console.log('Free replay leaves storage untouched')
  await page.setViewportSize({width:844,height:390})
  await page.goto('http://game.test/#taproom')
  await page.waitForSelector('[data-a=spot-street]:visible')
  await action('spot-street')
  await page.waitForTimeout(1200)
  await shot('street')
  await page.goto('http://game.test/#coolship')
  await page.waitForSelector('[data-a=spot-valve]:visible')
  await shot('wide')
  await action('spot-valve')
  await fill.waitFor()
  await page.keyboard.press('Escape')
  await fill.waitFor({state:'hidden'})
  assert.equal(await book(),initial)
  await action('map')
  await page.waitForTimeout(500)
  await shot('map')
  await action('visit:2')
  await page.waitForSelector('[data-a=spot-brew]:visible')
  await action('spot-brew')
  await action('toggle:5')
  await action('brewed')
  await fill.waitFor()
  const paid=JSON.parse(await book()).game
  await night('visit')
  await page.locator('body.walking[data-room=cellar]').waitFor({state:'attached'})
  await night('skip')
  await page.getByText('First light',{exact:true}).waitFor()
  const game=JSON.parse(await book()).game
  assert.equal(game.cash,paid.cash)
  assert.equal(game.turn,paid.turn)
  assert.equal(await page.locator('body').getAttribute('data-room'),'attic')
  const b=game.barrels
  assert.equal(b[4].liters,240)
  assert.equal(b[4].fills,1)
  assert.equal(b[5].liters,0)
  console.log('A single cellar fill survives the skip, both orientations')
  assert.deepEqual(errors,[])
}catch(err){
  await shot('error')
  console.log((await page.locator('body').innerText()).slice(0,660))
  throw err
}finally{await browser.close()}
