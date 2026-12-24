// Play the self-contained build. No network requests or backend state.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {serveable} from './service.js'
import {vote} from './winters.js'
const gl=!!process.env.GL,back=!!process.env.RETURNING
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(gl?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl'])]})
const page=await browser.newPage({viewport:process.env.WIDE?{width:844,height:390}:process.env.SMALL?{width:320,height:568}:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:back?'reduce':'no-preference'})
const errors=[]
page.setDefaultTimeout(30000)
page.on('pageerror',e=>{errors.push(e);console.log(e)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const button=(attr,a)=>page.locator('[data-'+attr+'="'+a+'"]:visible').last()
const tap=a=>button('inn',a).tap()
const act=a=>button('a',a).tap()
const pour=async digits=>{for(const n of digits)await tap('tap-'+n)}
const raw=(key='coolship-v1')=>page.evaluate(k=>localStorage.getItem(k),key)
const read=async()=>JSON.parse(await raw('coolship-three-winters'))
const saved=async key=>JSON.parse(await raw(key)).game
const shown=async stage=>{
  await page.locator('#inn:not([hidden])[data-stage="'+stage+'"]').waitFor()
  const scroll=await page.locator('#inn').evaluate(el=>el.scrollHeight-el.clientHeight)
  if(scroll>2)console.log('Scroll in',stage,scroll)
  if(process.env.SHOTS){
    await page.waitForTimeout(400)
    await page.screenshot({path:'/tmp/'+process.env.SHOTS+'-'+stage+'.png'})
  }
}
await page.route('**/*',route=>{
  if(route.request().resourceType()==='document')return route.fulfill({path:'Coolship.html',contentType:'text/html'})
  errors.push(route.request().url().slice(0,100))
  return route.abort()
})
try{
  await page.goto('http://game.test/'+(back?'#brewery':'#opening-night'),{waitUntil:'networkidle'})
  if(back){
    await act('letter')
    await act('serve')
    await shown('fair')
    await pour('33333')
    await tap('judge')
    assert.ok(await button('inn','fix').isVisible())
    await tap('exit')
    assert.equal(await raw(),null)
    await act('letter')
    await act('serve')
    await pour('11113')
    await tap('judge')
    await page.fill('.inn-name input','Fox & Oak')
    await tap('bottle')
    assert.equal(await page.locator('#name').inputValue(),'Fox & Oak')
    assert.equal(await raw(),null)
    await act('deliver')
    assert.ok((await saved()).releases[0].commission)
    assert.equal(serveable(await saved()),null)
    await page.goto('http://game.test/#opening-night')
  }
  const before=await raw()
  await shown('inn')
  await tap('audio')
  if(back){
    await pour('133')
    await tap('fix')
    await page.reload({waitUntil:'networkidle'})
    assert.deepEqual((await read()).winters.taps,[1,3])
  }else await pour('13')
  await pour('1')
  await page.fill('.inn-name input','Fox <and> "friends"')
  await tap('bottle')
  await shown('sold')
  assert.equal((await read()).releases[0].name,'Fox <and> "friends"')
  assert.equal(await raw(),before)
  await tap('fork')
  await shown('fork')
  await tap(back?'sell':'keep')
  await shown('roof')
  await tap(back?'brew0':'brew2')
  const wind=a=>button('wind',a).tap()
  if(back)await wind('continue')
  else {await wind('step');await wind('step');await wind('open')}
  await shown('wager')
  assert.equal((await read()).winters.breeze,!back)
  const shuffle=a=>button('shuffle',a).tap()
  await shuffle('start')
  if(back){
    await shuffle('5')
    await shuffle('retry')
    await page.reload({waitUntil:'networkidle'})
    await shuffle('start')
  }
  await shuffle('3')
  await shown('cooper')
  assert.deepEqual((await read()).winters.marks,[!back,!back])
  await tap('summer')
  await shown('orchard')
  await tap(back?'late':'pick')
  await shown('reveal')
  await tap('discover')
  await tap('fair')
  await shown('fair')
  await pour('55555')
  await tap('judge')
  for(let i=0;i<5&&!await button('inn','bottle').count();i++){
    const notes=await page.locator('.inn-votes b').allInnerTexts()
    const ids=back?[1,2,5]:[1,4,5]
    const w=(await read()).winters
    const votes=notes.map(t=>t.startsWith('↑')?1:t.startsWith('↓')?-1:0)
    assert.deepEqual(votes,vote(ids,w.taps,w.goal))
    await tap('fix')
    await pour([ids[votes.indexOf(1)]])
    await tap('judge')
  }
  await tap('bottle')
  await shown('finale')
  assert.equal(await raw(),before)
  if(gl){
    await tap('walk')
    for(let n=0;n<2;n++){
      await act('day-near')
      await page.waitForSelector('.reachable')
      await act('day-touch')
      if(!n)await act('day-ace')
    }
    await act('close')
    await act('return')
  }else await tap('continue')
  const key=back?'coolship-second-farm':'coolship-v1'
  const game=await saved(key)
  assert.equal(game.turn,8)
  assert.ok(!game.winters)
  assert.equal(game.releases.length,3)
  if(gl)assert.equal(game.keepsakes.taproom,8)
  if(back){
    assert.equal(await raw(),before)
    await act('settings')
    await act('switch-farm')
    assert.equal((await saved()).turn,0)
    assert.equal((await saved()).releases[0].name,'Fox & Oak')
    assert.deepEqual(game,await saved(key))
    await act('settings')
    await act('opening')
    await shown('inn')
    assert.equal((await read()).turn,0)
  }
  assert.deepEqual(errors,[])
  console.log('Three winters passed',gl?'3D':'fallback',back?'returning player, second slot, quick letter, cold restart':'fresh career',game.firstWinters)
}finally{await browser.close()}
