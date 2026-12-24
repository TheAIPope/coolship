// Run with FLAT=1 for the complete campaign and a timed casual playthrough,
// or without it for the 3D touch path. PORTABLE=1 tests the offline build.
// Chromium supplies actual touch events. Only the precision pass controls
// the clock. No game state is written after the unrelated save fixtures.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {newGame} from './sim.js'
import {lastBottle} from './promise.js'
import {bookKey,beginNight,layDown,predict} from './night-watch.js'

const flat=!!process.env.FLAT,portable=!!process.env.PORTABLE
const base='https://coolship.test/',url=base+'#brussels'
const dir='scratch/v29/phone/'+(flat?'flat':'gl')+(portable?'-portable':'')
mkdirSync(dir,{recursive:true})
process.env.TZ='America/New_York'
const now=Date.parse('2027-03-14T04:59:57-04:00')
const farm=newGame(294)
farm.barrels[3].name='Wild by the mill'
const sample=beginNight(farm.barrels[3],813,now-36000000)
layDown(sample,0,now-35900000)
predict(sample,1,now-35800000)
assert.equal(sample.waiting.due,now+3000)
delete farm.family
delete farm.house
delete farm.currency
const protectedSaves={
  'coolship-v1':JSON.stringify({game:farm,moving:!flat}),
  'coolship-second-farm':JSON.stringify({game:newGame(17),moving:false}),
  'coolship-journey-1':JSON.stringify({screen:'story',hero:1}),
  'coolship-last-bottle-1':JSON.stringify(lastBottle(781,1)),
  [bookKey]:JSON.stringify({rev:8,shelf:[],count:0,active:sample})
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
  ...(flat?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const roadKey='coolship-road-1'
const portrait={width:390,height:844}
const errors=[]
let page,driver,room,controlled
async function start(fixed){
  controlled=fixed
  page=await browser.newPage({viewport:portrait,isMobile:true,hasTouch:true,timezoneId:'America/New_York',reducedMotion:fixed&&flat?'reduce':'no-preference'})
  driver=await page.context().newCDPSession(page)
  page.setDefaultTimeout(flat?11000:75000)
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,470))})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await page.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.origin!==base.slice(0,-1)||!/^[\w./-]*$/.test(u.pathname)||portable&&u.pathname!=='/')return r.abort()
    return r.fulfill({path:portable?'Coolship.html':(process.env.BUILD||'dist')+'/'+(u.pathname.slice(1)||'index.html')})
  })
  if(fixed){
    await page.clock.install({time:now-60000})
    await page.clock.pauseAt(now)
  }
  await page.addInitScript(saves=>{
    if(!sessionStorage.getItem('seeded')){
      sessionStorage.setItem('seeded','1')
      for(const [k,v] of Object.entries(saves))localStorage.setItem(k,v)
    }
    window.roadTouches=[]
    for(const type of ['pointerdown','pointerup','pointercancel']){
      window.addEventListener(type,e=>{
        if(e.pointerType==='touch'&&e.isTrusted)roadTouches.push([type,e.timeStamp])
      },{capture:true})
    }
  },fixed?protectedSaves:{})
  room=page.locator('#road[open]')
  await page.goto(url)
  await room.waitFor()
  await page.evaluate(()=>document.fonts.ready)
}
const stable=async()=>{
  const stored=await page.evaluate(()=>({...localStorage}))
  for(const [k,v] of Object.entries(protectedSaves))
    assert.equal(stored[k],controlled?v:undefined,k+' changed')
}
const record=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),roadKey)
const state=()=>room.evaluate(e=>({...e.dataset}))
const action=id=>room.locator('[data-road="'+id+'"]:visible')
const touch=(what,point)=>driver.send('Input.dispatchTouchEvent',{type:'touch'+what,touchPoints:point?[{...point,id:1}]:[]})
const point=async id=>{
  const button=id==='quit'?action(id).filter({hasText:'Save and leave'}):action(id)
  await button.waitFor()
  const box=await button.boundingBox()
  const {x,y,width,height}=box
  const screen=page.viewportSize()
  assert.ok(x>=-1&&y>=-1&&x+width<=screen.width+1&&y+height<=screen.height+1,id+' outside screen '+JSON.stringify([box,screen]))
  return {x:x+width/2,y:y+height/2}
}
const tap=async id=>{
  const p=await point(id)
  await touch('Start',p)
  await touch('End')
}
async function shot(tag){
  await page.waitForTimeout(flat?100:450)
  const size=await room.evaluate(e=>[e.clientWidth,e.clientHeight,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
  console.log(tag,size.join('/'))
  await page.screenshot({path:dir+'/'+tag+'.jpg',quality:89})
  assert.ok(size[2]<=1,'horizontal overflow '+tag)
  assert.ok(size[3]<=1,'vertical overflow '+tag)
}

const view=async expected=>assert.equal((await state()).view,expected,'Expected '+expected+' screen')
const wait=async duration=>{
  let ms=Math.max(1,Math.round(duration))
  if(!controlled)return page.waitForTimeout(ms)
  if(flat)return page.clock.runFor(ms)
  // Software WebGL can take seconds per second of play. Step below the
  // integration cap while keeping genuine touch and rendered game frames.
  while(ms>0){
    const part=Math.min(64,ms)
    await page.clock.fastForward(part)
    ms-=part
  }
}
const holdLength=d=>Math.max(1,Math.round((+d.target-Number(d.fill||0))*1000/d.rate))
async function pour(fraction=1,{cancel=false,away=false,photo='',lever}={}){
  const d=await state()
  assert.equal(d.view,'bar')
  assert.equal(d.status,'ready')
  assert.ok(['gold','cherry'].includes(d.need))
  const id=lever||d.need
  const ms=holdLength(d)*fraction/(id==='cherry'&&d.need==='gold' ? .88 : 1)
  assert.ok(ms>0&&ms<18000,'Invalid duration '+ms+' from '+JSON.stringify(d))
  await touch('Start',await point(id))
  if(lever)assert.equal(await action(id).getAttribute('aria-pressed'),'true','Wrong lever engaged')
  if(photo){
    await wait(ms*.67)
    await shot(photo)
    await wait(ms*.33)
  }else await wait(ms)
  if(away)await touch('Move',{x:15,y:235})
  await touch(cancel?'Cancel':'End')
  return state()
}
async function advance(){
  for(let i=0;i<15;i++){
    const d=await state()
    if(d.view!=='bar'||d.status==='ready')return d
    // Once the finger is up, the timed slide has no bearing on fill.
    if(controlled)await page.clock.fastForward(1030)
    else await wait(90)
  }
  assert.fail('Customer did not leave '+JSON.stringify(await state()))
}
async function sizes(tag){
  const list=flat?[[320,568],[568,320],[844,390],[390,844]]:[[390,844]]
  for(const [width,height] of list){
    await page.setViewportSize({width,height})
    await wait(48)
    await shot(tag+'-'+width)
  }
}
async function reloadShift(){
  const saved=await record()
  await page.reload()
  await room.waitFor()
  await wait(64)
  await view('pause')
  await tap('resume')
  await view('bar')
  assert.deepEqual(await record(),saved,'Reload changed the tour')
  await stable()
}
async function ordinary(){
  await start(false)
  await shot('01-newcomer')
  await view('bar')
  const startOrder=+(await state()).order
  // A hesitant first press, then a correction and a confident single hold.
  // React to the visible band cue instead of looking up the release time.
  const partial=await pour(.25)
  assert.ok(+partial.fill>0&&+partial.fill<+partial.target,'Short pour unavailable')
  await shot('02-top-up')
  const traces=[]
  let served=0
  for(let i=0;i<5;i++){
    const d=await state()
    if(d.view!=='bar'||+d.order>=startOrder+2)break
    await touch('Start',await point(d.need))
    await page.waitForFunction(()=>/let go now/i.test(document.querySelector('#road .rd-call')?.innerText))
    const reaction=i?235:290
    await page.waitForTimeout(reaction)
    await touch('End')
    const ended=await state()
    traces.push([d.order,d.need,reaction,ended.status,ended.fill])
    if(ended.status==='served')served++
    await advance()
  }
  const touches=await page.evaluate(()=>roadTouches)
  const elapsed=[]
  for(let i=0;i+1<touches.length;i+=2)elapsed.push(Math.round(touches[i+1][1]-touches[i][1]))
  console.log('Wall-clock touch holds (ms)',elapsed,'outcomes',JSON.stringify(traces))
  assert.ok(elapsed.length>=3)
  assert.ok(+(await state()).order>=startOrder+2,'Two customers were unable to finish')
  assert.ok(served>=1,'Missed both ordinary pours')
  await stable()
  await tap('pause')
  const shift=await record()
  await tap('quit')
  const games=page.locator('[data-welcome=games]')
  await games.waitFor()
  await page.screenshot({path:dir+'/02-home.jpg',quality:88})
  await games.tap()
  await room.waitFor()
  await view('modes')
  await shot('02-modes')
  await tap('tour')
  await view('pause')
  await tap('resume')
  assert.deepEqual(await record(),shift,'Home menu discarded the active tour')
  await page.close()
}
async function safety(){
  await start(true)
  await wait(64)
  await sizes('03-first')
  await view('bar')
  const gl=await room.locator('.rd-stage canvas').evaluate(c=>!!c.getContext('webgl2'))
  assert.equal(gl,!flat,'The selected rendering path did not start')
  const d=await pour(.26,{photo:'04-hold'})
  assert.ok(d.status==='ready'&&+d.fill>0&&+d.fill<+d.target,'Topping up must be possible')
  await tap('pause')
  await view('pause')
  const frozen=await record()
  await wait(3200)
  assert.deepEqual(await record(),frozen,'Paused game changed at the 5 a.m. boundary')
  await stable()
  await tap('resume')
  await view('bar')
  assert.ok(Math.abs(+(await state()).fill-d.fill)<.01,'Pause lost a partial glass')
  await pour(.18,{cancel:true})
  await view('pause')
  await shot('05-cancel')
  await tap('resume')
  const served=await pour(1,{away:true})
  assert.equal(served.status,'served','Dragging away should still stop the pour')
  await advance()
  const second=await state()
  assert.equal(+second.order,1)
  await reloadShift()
  assert.equal(+(await state()).order,1,'Reload discarded a served glass')
  const before=await state()
  const over=await pour(1+(+before.margin+.035)/+before.target)
  assert.equal(over.status,'spill','Overfilling must matter')
  await shot('06-spill')
  await advance()
  if(flat){
    // Lose the rest of the first stop. A bad fair can be retried directly.
    for(let n=2;n<4;n++){
      const ticket=await state()
      const spill=await pour(1+(+ticket.margin+.02)/+ticket.target)
      assert.equal(spill.status,'spill')
      await advance()
    }
    await view('result')
    assert.equal((await record()).open,0)
    assert.equal((await record()).stars[0],0)
    await shot('07-lost')
  }else await tap('pause')
  await tap('retry')
  await view('bar')
  assert.equal(+(await state()).order,0)
  console.log('Tap, top up, cancel, drag release, pause, dawn, reload and spill passed')
}

async function campaign(){
  let blends=0,mistap=false
  for(let stop=0;stop<(flat?5:1);stop++){
    await view('bar')
    const first=await state()
    if(stop===1||stop===4)await sizes('10-stop'+(stop+1))
    if(stop===3){
      const normal=await state()
      await tap('toast')
      assert.ok(+(await state()).margin<+normal.margin,'Calling a toast should increase pressure')
      await tap('toast')
      assert.equal((await state()).margin,normal.margin)
      await tap('toast')
      await shot('12-toast')
    }
    let count=0
    for(let n=0;n<32;n++){
      const d=await state()
      if(d.view==='result')break
      assert.equal(+d.order,count)
      if(+d.leg>0){
        if(!blends)await sizes('12-blend')
        if(stop===4&&+d.order===4&&+d.leg===2)await sizes('12-triple')
        blends++
      }
      if(!mistap&&stop===1){
        const wrong=d.need==='cherry'?'gold':'cherry'
        await tap(wrong)
        await wait(100)
        const unchanged=await state()
        assert.equal(+unchanged.order,+d.order)
        assert.equal(+unchanged.fill,+d.fill)
        await shot('11-wrong-tap')
        mistap=true
      }
      if(stop<2&&+d.order===3){
        assert.equal(d.target,first.target,'The returning guest wanted their previous pour')
        assert.equal(d.need,first.need)
        assert.equal(d.blind,'true','Returning guest must start with a hidden band')
        assert.equal(await action('reveal').count(),1,'A returning guest should offer a hint')
        if(!stop)await shot('12-memory')
        else{
          await tap('reveal')
          await reloadShift()
          assert.equal((await state()).blind,'false')
          await shot('12-reveal')
        }
      }
      let released
      if(stop>=2&&+d.order===5){
        if(stop===2)await sizes('12-recipe')
        const ruby=+d.recipe
        assert.ok([.25,.5,.75].includes(ruby),'Unexpected Cherry fraction '+d.recipe)
        const half=await pour(1-ruby,{lever:'gold'})
        assert.equal(half.status,'ready')
        assert.equal(half.order,d.order)
        assert.equal(half.leg,d.leg)
        assert.ok(Math.abs(+half.fill-+d.target*(1-ruby))<.008,'Unexpected Gold volume')
        if(stop===2){
          await reloadShift()
          assert.equal((await state()).fill,half.fill,'Reload lost the first beer')
        }
        released=await pour(1,{lever:'cherry',photo:'12-recipe-hold-'+stop})
        assert.equal(released.status,'served')
        assert.match(await room.locator('.rd-flash').innerText(),/House blend/i)
        await shot('12-recipe-served-'+stop)
        console.log('Matched',ruby*100+'% Cherry request in stop',stop+1)
      }else released=await pour()
      if(stop<2&&+d.order===3){
        const bonus=(await room.locator('.rd-flash').innerText()).includes('+60')
        assert.equal(bonus,stop===0,'Revealing the band forfeits only the bonus')
      }
      assert.notEqual(released.status,'spill','A perfectly timed pour spilled')
      const next=await advance()
      if(next.view==='result'||+next.order>+d.order)count++
      else assert.ok(+next.leg>+d.leg,'Reached the band but stayed on the same leg '+JSON.stringify([d,next]))
      if(stop===3&&count===1&&!+next.leg){
        assert.equal((await record()).run.cheers,2,'A successful toast earns two cheers')
        assert.equal(await action('toast').count(),0,'Only one toast per fair')
      }
      await stable()
    }
    await view('result')
    assert.equal(count,4+stop)
    const save=await record()
    assert.equal(save.open,Math.min(4,stop+1))
    assert.ok(save.stars[stop]>0&&save.best[stop]>0)
    await shot('13-result-'+stop)
    console.log('Stop',stop+1,count+' served',save.stars[stop]+' stars',save.best[stop]+' points')
    if(stop===4){
      assert.ok(save.cup,'Brussels needs a trophy')
      break
    }
    await tap('next')
    if((await state()).view==='train'){
      if(!stop)await sizes('14-train')
      const skill=stop%2?'bold':'steady'
      await tap(skill)
      assert.equal((await record()).training.at(-1),skill)
    }
    await view('route')
    if(!stop){
      await sizes('15-route')
      await tap('place4')
      assert.equal(await action('start').count(),0,'Brussels should still be locked')
      await tap('current')
    }
    if(flat)await tap('start')
  }
  if(!flat)return
  assert.ok(blends>0&&mistap)
  const cup=await record()
  await page.reload()
  await room.waitFor()
  await wait(55)
  await view('route')
  assert.deepEqual(await record(),cup)
  await sizes('16-champion')
  await tap('skills')
  await tap('retrain')
  for(let i=0;i<4;i++)await tap('bold')
  await view('route')
  const retrained=await record()
  assert.deepEqual(retrained.stars,cup.stars)
  assert.deepEqual(retrained.training,['bold','bold','bold','bold'])
  await tap('last')
  await view('bar')
  await shot('17-last')
  let spills=0,served=0
  for(let i=0;i<30;i++){
    const d=await state()
    if(d.view!=='bar')break
    if(+d.order<9){
      const ended=await pour()
      if(ended.status==='served')served++
    }else{
      if(!spills)await shot('17-rush')
      // A short glass loses a life at rush hour. Then overfill twice.
      const ended=await pour(spills===0 ? .25 : 1+(+d.margin+.03)/+d.target)
      assert.equal(ended.status,'spill')
      if(!spills)await shot('17-short')
      spills++
    }
    await advance()
  }
  await view('result')
  await shot('18-last-result')
  assert.equal(served,9)
  assert.equal((await record()).longest,served)
  assert.equal(spills,3,'Last Call should allow three spilled orders')
  assert.ok((await record()).lastBest>0)
  await tap('retry')
  await view('bar')
  assert.equal(+(await state()).order,0)
  await stable()
  console.log('Full campaign, '+blends+' tap changes, trophy reload and Last Call retry passed')
}
try{
  if(flat&&!process.env.FIXED)await ordinary()
  await safety()
  await campaign()
  assert.deepEqual(errors,[])
  console.log('Road to Brussels passed',flat?'fallback':'WebGL',portable?'standalone':'production')
}catch(e){
  if(page&&!page.isClosed()){
    console.log(await page.evaluate(()=>[location.hash,document.querySelector('#road')?.dataset,document.body.innerText.slice(-620)]))
    await page.screenshot({path:dir+'/failure.jpg'}).catch(()=>{})
  }
  throw e
}finally{await browser.close()}
