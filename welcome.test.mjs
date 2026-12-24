// Run after npm run standalone. The default checks the actual publishing files.
// Set PORTABLE=1 to use the single HTML file, or ONLY=phone|wide|desktop for one run.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {brews,newGame} from './sim.js'

const portable=!!process.env.PORTABLE
const out='scratch/welcome-'+(portable?'portable':'dist')
mkdirSync(out,{recursive:true})
const url='https://coolship.test/'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const scenarios=[
  {id:'desktop',width:1440,height:900,hero:0},
  {id:'wide',width:844,height:390,hero:2,hash:'#start'},
  {id:'phone',width:390,height:844,hero:1}
]
const farmKey='coolship-v1',storyKey='coolship-last-bottle-1'
async function play({id,width,height,hero,hash=''}){
  const desktop=id==='desktop'
  const page=await browser.newPage({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,reducedMotion:id==='phone'?'reduce':'no-preference'})
  page.setDefaultTimeout(50000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,240)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  // Intercept every request. No WebGL, clock, media or game-state mocks.
  await page.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url()),file=u.pathname.slice(1)||'index.html'
    if(u.origin+'/'!==url||file.includes('..')||!/^[\w./-]+$/.test(file)||portable&&file!=='index.html'){
      errors.push('Unexpected request '+req.url().slice(0,96))
      return route.abort()
    }
    if(portable)return route.fulfill({path:'Coolship.html',contentType:'text/html'})
    const path='dist/'+file
    const range=req.headers().range
    if(!range)return route.fulfill({path})
    const data=readFileSync(path)
    const [first,last]=range.slice(6).split('-')
    const start=Number(first),end=Math.min(last?Number(last):data.length-1,data.length-1)
    return route.fulfill({status:206,headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+data.length},
      contentType:file.endsWith('.mp4')?'video/mp4':'audio/mpeg',body:data.subarray(start,end+1)})
  })
  const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const shot=stage=>page.screenshot({path:out+'/'+id+'-'+stage+'.png'})
  const hit=selector=>page.locator(selector+':visible')[desktop?'click':'tap']()
  const action=(key,group='story')=>hit('[data-'+group+'="'+key+'"]')
  const welcome=key=>'#welcome [data-welcome="'+key+'"]'
  const noDesk=async()=>{
    assert.equal(await page.locator('#hud button:visible,#commands button:visible,#panel[open]').count(),0,'Management controls leaked into the introduction')
  }
  const checkMarker=async marker=>{
    assert.equal(await marker.count(),1,'Expected a single clickable object')
    assert.equal(await marker.locator('i').count(),0,'The old exclamation marker is still attached')
    const copy=await marker.evaluate(el=>[el.textContent,...[el,...el.querySelectorAll('*')].flatMap(node=>
      ['::before','::after'].map(pseudo=>getComputedStyle(node,pseudo).content))].join(' '))
    assert.doesNotMatch(copy,/!/)
  }
  const fits=async selector=>{
    const el=page.locator(selector)
    await el.waitFor()
    const b=await el.boundingBox()
    assert.ok(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,selector+' outside the viewport '+JSON.stringify(b))
  }
  const choose=async()=>{
    await page.locator(welcome('start')).waitFor()
    await page.evaluate(()=>document.fonts.ready)
    await noDesk()
    for(let i=0;i<3;i++)await fits(welcome('hero:'+i))
    await fits(welcome('start'))
  }
  const phase=async step=>{
    await page.locator('#heir[data-phase="'+step+'"][data-hero="'+hero+'"]').waitFor()
    await noDesk()
    assert.equal(await page.locator('#welcome').isVisible(),false,'The menu is still covering the playable cellar')
    console.log(id,step)
  }
  const walk=async(room,next)=>{
    await action('follow')
    await page.locator('[data-story="follow"].gold').waitFor({timeout:145000})
    assert.equal(await page.locator('body').getAttribute('data-room'),room)
    await action('follow')
    if(next)await phase(next)
  }
  const transfer=page.locator('section.transfer')
  const skipNight=async()=>{
    await action('skip','night')
    await transfer.waitFor({state:'hidden'})
    assert.ok(!(await read(storyKey)).night,'Dawn should clear the running clock')
  }
  const oldSave=desktop?{game:newGame(449),moving:true}:null
  // Inspect the very first painted controls as well as the settled page.
  // The full rack must never flash first while the portraits are loading.
  await page.addInitScript(()=>{
    window.firstControls=new Promise(resolve=>{
      function frame(){
        const visible=Array.from(document.querySelectorAll('button')).filter(b=>b.checkVisibility({visibilityProperty:true,opacityProperty:true}))
        if(!visible.length)return requestAnimationFrame(frame)
        resolve(visible.filter(b=>b.closest('#hud,#commands')).map(b=>b.dataset.a))
      }
      requestAnimationFrame(frame)
    })
  })
  if(desktop)await page.addInitScript(({key,save})=>{
    if(!sessionStorage.seeded){
      localStorage.setItem(key,JSON.stringify(save))
      sessionStorage.seeded='yes'
    }
  },{key:farmKey,save:oldSave})
  try{
    await page.goto(url+hash,{waitUntil:'domcontentloaded'})
    await choose()
    assert.deepEqual(await page.evaluate(()=>window.firstControls),[],'First frame showed management commands')
    await shot('choose')
    await page.keyboard.press('m')
    await noDesk()
    assert.deepEqual(await read(farmKey),oldSave)
    if(desktop){
      await hit(welcome('farm'))
      await action('settings','a')
      await action('restart','a')
      await choose()
      assert.deepEqual(await read(farmKey),oldSave)
    }
    await hit(welcome('hero:'+hero))
    assert.equal(await page.locator(welcome('hero:'+hero)).getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator(welcome('start')).textContent(),'Play as '+['Henri','Émile','Marie'][hero])
    await hit(welcome('start'))
    await page.locator('#prologue').waitFor()
    const relation=['wife','mother','grandmother'][hero]
    assert.ok((await page.locator('#prologue .dawn-text').textContent()).includes('my '+relation),'Film did not match the selected family member')
    await noDesk()
    if(!portable)await page.waitForFunction(()=>document.querySelector('#prologue video')?.currentTime>.15)
    if(id==='phone'){
      await action('pause','dawn')
      if(!portable)assert.equal(await page.locator('#prologue video').evaluate(v=>v.paused),true)
      await shot('cinema')
      await action('pause','dawn')
    }else await action('skip','dawn')
    await fits(welcome('bottle'))
    await checkMarker(page.locator('.quest-beacon:visible'))
    assert.ok(await page.locator(welcome('bottle')).evaluate(el=>document.activeElement===el),'The bottle must be ready to open from the keyboard')
    await noDesk()
    await shot('bottle')
    if(desktop)await page.keyboard.press('Enter')
    else await hit(welcome('bottle'))
    await phase('bottle')
    assert.equal((await read(storyKey)).s.house.active,hero)
    await action('uncork')
    await phase('search')
    const markers=page.locator('[data-story].quest-beacon:visible')
    await markers.first().waitFor()
    // Let the entrance fade finish while the waypoint itself keeps moving.
    await page.waitForTimeout(500)
    await checkMarker(markers)
    await shot('search')
    if(desktop){
      await action('pause')
      await action('leave')
      await page.locator(welcome('farm')).waitFor()
      const chapter=await read(storyKey)
      await hit(welcome('hero:2'))
      await hit(welcome('start'))
      await fits(welcome('film'))
      assert.deepEqual(await read(storyKey),chapter)
      await hit(welcome('resume'))
      await phase('search')
      assert.equal((await read(storyKey)).s.seed,chapter.s.seed)
      await action('pause')
      await action('leave')
      await hit(welcome('farm'))
      assert.deepEqual(await read(farmKey),oldSave)
    }
    if(id!=='phone'){
      assert.deepEqual(errors,[])
      return
    }

    // Follow the physical route, keep Lucie's cask and play the entire fair.
    if(await page.locator('[data-story="face"]').isVisible())await action('face')
    await action('target')
    await page.locator('[data-story="follow"].gold:visible,[data-tap="draw"]:visible').first().waitFor()
    if(!await page.locator('[data-tap="draw"]').isVisible())await action('target')
    await phase('decision')
    await action('draw','tap')
    await action('mix1','tap')
    await action('remember','tap')
    await action('keep')
    await phase('kettle')
    await walk('hall','recipe')
    await action('brew0')
    await phase('attic')
    await walk('attic')

    // Leave the running pan, reload while in the cellar and return to the
    // same night. This uses the wall clock and the real persisted chapter.
    await transfer.waitFor()
    await fits('[data-night=skip]')
    await fits('[data-night=visit]')
    const beginning=await read(storyKey)
    assert.ok(beginning.night.start>0)
    await shot('night')
    await action('visit','night')
    await page.locator('body.walking[data-room=cellar]').waitFor({state:'attached'})
    await page.waitForFunction(()=>Number(document.querySelector('section.transfer')?.dataset.elapsed)>=3)
    await noDesk()
    await shot('night-cellar')
    const elapsed=Number(await transfer.getAttribute('data-elapsed'))
    assert.ok(elapsed>0&&elapsed<180)
    await page.reload({waitUntil:'domcontentloaded'})
    await transfer.waitFor()
    assert.equal(await page.locator('body').getAttribute('data-room'),'cellar','Reload moved us away from our saved room')
    const night=await read(storyKey)
    assert.equal(night.night.start,beginning.night.start)
    assert.deepEqual(night.s,beginning.s)
    assert.ok(Number(await transfer.getAttribute('data-elapsed'))>=elapsed,'Reload restarted the fill')
    await action('visit','night')
    await page.locator('body.walking[data-room=attic]').waitFor({state:'attached'})
    await page.waitForFunction(t=>Number(document.querySelector('section.transfer')?.dataset.elapsed)>t,elapsed)
    assert.ok(Number(await transfer.getAttribute('data-filled'))>0)
    await shot('night-back')
    await skipNight()
    await phase('wind')
    await action('step','wind')
    await action('step','wind')
    await action('open','wind')
    await action('split')
    await phase('wait')
    const run=await read(storyKey)
    assert.equal(run.caught,true)
    assert.equal(run.s.barrels[4].brewer,'Émile')
    assert.equal(run.s.barrels[5].liters,0)
    assert.equal(await read(farmKey),null)
    await action('year')
    await phase('summer')
    assert.equal((await read(storyKey)).s.turn,2)
    await shot('summer')
    await action('sip')
    await phase('summerNote')
    await shot('summer-note')
    await action('winter')
    await phase('midway')
    const winter=await read(storyKey)
    assert.equal(winter.s.turn,4)
    assert.equal(winter.s.barrels[4].age,4)
    assert.deepEqual(winter.s.barrels[4].tastings.map(t=>t.turn),[2])
    await action('sip')
    await phase('winterNote')
    assert.deepEqual((await read(storyKey)).s.barrels[4].tastings.map(t=>t.turn),[2,4])
    await shot('winter-note')
    await action('plan')
    await phase('plan')
    await shot('plan')
    await action('options')
    await action('pick2')
    const chosen=await read(storyKey)
    assert.equal(chosen.choice,2)
    assert.equal(chosen.s.cash,winter.s.cash)
    assert.equal(chosen.s.barrels[5].liters,0,'Planning a brew filled 06 before confirmation')
    await page.reload({waitUntil:'domcontentloaded'})
    await phase('plan')
    const resumed=await read(storyKey)
    assert.equal(resumed.s.seed,run.s.seed)
    assert.equal(resumed.s.cash,chosen.s.cash)
    assert.equal(resumed.choice,chosen.choice)
    await shot('plan-resumed')
    await action('confirm')
    await transfer.waitFor()
    const paid=await read(storyKey)
    assert.ok(paid.night.start>night.night.start)
    await shot('night-two')
    await skipNight()
    await phase('waitAgain')
    const brewed=await read(storyKey)
    assert.deepEqual(brewed.s,paid.s,'The second night repeated a charge or filled a second barrel')
    assert.equal(brewed.s.cash,chosen.s.cash-brews[2].cost,'Should pay for one brew when confirming')
    assert.equal(brewed.s.barrels[5].recipe,2,'Lost the selected recipe after reload')
    assert.equal(brewed.s.barrels[5].brewer,'Émile')
    await action('year')
    await phase('summerFair')
    const beforeMix=await read(storyKey)
    assert.equal(beforeMix.s.turn,6)
    await shot('summer-fair')
    await action('mix')
    const afterMix=await read(storyKey)
    assert.equal(afterMix.mixed,true)
    assert.equal(afterMix.s.cash,beforeMix.s.cash)
    assert.deepEqual(afterMix.s.barrels.map(b=>b.liters),beforeMix.s.barrels.map(b=>b.liters),'A summer sample consumed stock')
    await shot('summer-mix')
    await action('fair')
    await phase('ready')
    const ready=await read(storyKey)
    assert.equal(ready.s.turn,8)
    assert.deepEqual(ready.s.barrels.slice(4).map(b=>b.age),[8,4])
    await action('taste')
    await action('walkTable')
    await phase('table')
    await walk('taproom','bench')
    // Two guided pours should survive a reload without taking stock.
    const pours=page.locator('[data-tribute^="pour-"]:visible')
    const notes=page.locator('.tribute .tr-note:visible')
    assert.equal(await pours.count(),1)
    assert.equal(await notes.count(),0)
    await shot('first-pour')
    const starter=await pours.getAttribute('data-tribute')
    assert.match(starter,/^pour-[56]$/)
    await action(starter,'tribute')
    const first=await read(storyKey)
    assert.deepEqual(first.glass.taps,[Number(starter.at(-1))])
    assert.equal(first.glass.guided,true)
    const suggestion=await pours.getAttribute('data-tribute')
    assert.match(suggestion,/^pour-[123456]$/);assert.notEqual(starter,suggestion)
    await page.reload({waitUntil:'domcontentloaded'})
    await phase('bench')
    assert.equal(await pours.count(),1)
    assert.equal(await notes.count(),1)
    assert.equal(await pours.getAttribute('data-tribute'),suggestion)
    await shot('second-pour')
    await action(suggestion,'tribute')
    assert.equal(await pours.count(),2)
    assert.equal(await notes.count(),2)
    await shot('first-fork')
    await action('all','tribute')
    assert.equal(await pours.count(),6)
    assert.equal(await notes.count(),4)
    assert.deepEqual((await read(storyKey)).glass.taps,[Number(starter.at(-1)),Number(suggestion.at(-1))])
    for(const n of [1,5,6])await action('pour-'+n,'tribute')
    const trial=await read(storyKey)
    assert.deepEqual(trial.s.barrels.map(b=>b.liters),ready.s.barrels.map(b=>b.liters))
    await shot('blend')
    await action('bottle','tribute')
    await action('large','tribute')
    await page.locator('[name=tribute]').fill('Night Train')
    await action('seal','tribute')
    await action('release','tribute')
    await phase('ending')
    await shot('ending')
    await action('carry')
    await page.waitForFunction(key=>!!localStorage.getItem(key),farmKey)
    const {game}=await read(farmKey)
    assert.equal(game.house.active,hero)
    assert.equal(game.turn,8)
    assert.equal(game.firstGlass.partner,1)
    assert.ok(game.releases[0].familySeal)
    assert.equal(game.releases[0].name,'Night Train')
    assert.equal(game.releases[0].signature,'Émile & Marie')
    assert.equal(await read(storyKey),null)
    await action('learn-choice:4','a')
    await noDesk()
    await shot('skill')
    await action('learn-apply','a')
    const earned=(await read(farmKey)).game
    assert.ok(earned.house.people[hero].skills.includes(4))
    assert.equal(earned.guidance,'guest')
    await fits('[data-a="ad-pour:0"]')
    assert.match(await page.locator('#handover').innerText(),/Night Train/)
    assert.equal(await page.locator('#handover .quest-beacon').count(),0)
    await noDesk()
    await shot('guest')
    await action('ad-pour:0','a')
    await page.locator('#panel[open] #ad-slide').waitFor()
    await shot('regular')
    assert.equal((await read(farmKey)).game.releases.length,1)
    assert.deepEqual(errors,[])
  }catch(error){
    await shot('error')
    console.error(errors,(await page.locator('body').innerText()).slice(0,560))
    throw error
  }finally{await page.close()}
}
try{
  const runs=scenarios.filter(x=>!process.env.ONLY||process.env.ONLY===x.id)
  assert.ok(runs.length,'Use ONLY=phone, wide or desktop')
  for(const options of runs)await play(options)
  console.log('Welcome passed',runs.map(r=>r.id))
}finally{await browser.close()}
