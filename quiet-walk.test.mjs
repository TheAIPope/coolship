// BUILD=dist node quiet-walk.test.mjs
// REVERSE=1 RUN=reverse BUILD=dist node quiet-walk.test.mjs
// Play the production page through real touch events, with WebGL 2 enabled.
// No game imports, injected camera poses, saved fixture or skipped walks.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'

const {BUILD='dist',RUN='phone',REVERSE}=process.env
const dir='scratch/v39/walk/'+RUN
mkdirSync(dir,{recursive:true})
const base='https://quiet-walk.test'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const events=await p.context().newCDPSession(p)
const errors=[],start=Date.now()
const log=(...args)=>console.log(Math.round((Date.now()-start)/1000)+'s',...args)
p.setDefaultTimeout(120000)
p.on('pageerror',e=>{errors.push(e.message);log(e.message)})
await p.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.protocol==='blob:')return r.continue()
  if(url.origin!==base||!/^\/[\w./-]*$/.test(url.pathname)){
    errors.push(url.href.slice(0,100))
    return r.abort()
  }
  return r.fulfill({path:BUILD+'/'+(url.pathname.slice(1)||'index.html')})
})
const visit=p.locator('#quiet-visit')
const ctrl=k=>visit.locator('[data-q="'+k+'"]:visible')
const phase=k=>p.locator('#quiet-visit[data-phase="'+k+'"]')
const state=()=>visit.getAttribute('data-phase')
async function check(k){
  await phase(k).waitFor({timeout:30000})
  const {text,overflow,buttons}=await visit.evaluate(root=>{
    const buttons=[...root.querySelectorAll('button')].filter(b=>b.getClientRects().length)
    return {text:root.innerText.replace(/\s+/g,' '),
      overflow:Math.max(root.scrollWidth-root.clientWidth,document.documentElement.scrollWidth-innerWidth),
      buttons:buttons.filter(b=>!b.disabled).map(b=>{
        const {x,y,width:w,height:h}=b.getBoundingClientRect()
        return [b.dataset.q||b.innerText,Math.round(x),Math.round(y),Math.round(w),Math.round(h)]
      })}
  })
  log(k,text)
  if(overflow>1||buttons.some(([,x,y,w,h])=>x<0||y<0||x+w>391||y+h>845||w<40||h<40))
    log('layout review',overflow,JSON.stringify(buttons))
  await shot(k)
}
async function tap(k){
  const b=ctrl(k)
  await b.waitFor()
  log('Tap',await b.innerText())
  await b.tap()
}
const shot=async name=>{
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:91,timeout:20000})
}
// Observe the actual rendered scene rather than reading private camera state.
// The middle swath avoids both the route caption and the thumbsticks.
async function pixels(){
  const image=await p.screenshot({clip:{x:30,y:288,width:330,height:220}})
  return p.evaluate(async data=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
    const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
    const ctx=new OffscreenCanvas(30,20).getContext('2d')
    ctx.drawImage(bitmap,0,0,30,20)
    return Array.from(ctx.getImageData(0,0,30,20).data)
  },image.toString('base64'))
}
const touch=(type,x,y)=>events.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]})
async function drag(x,y,dx,dy){
  assert.ok(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('#scene')!=null,[x,y]),'can look around')
  await touch('touchStart',x,y)
  for(let i=1;i<=5;i++)await touch('touchMove',x+dx*i/5,y+dy*i/5)
  await touch('touchEnd')
}
async function stick(id,dx,dy){
  const pad=p.locator(id)
  await pad.waitFor()
  const {x,y,width,height}=await pad.boundingBox()
  await touch('touchStart',x+width*(.5+dx*.32),y+height*(.5+dy*.32))
  try {
    await p.waitForFunction(q=>!!document.querySelector(q+' i').style.transform,id,{timeout:5000})
    await p.waitForTimeout(450)
  }finally{await touch('touchEnd')}
}
async function world(){
  await p.locator('body.walking:not(.fallback) #scene.ready #world:visible').waitFor()
  assert.ok(await p.evaluate(()=>{
    const c=document.querySelector('#world'),gl=c.getContext('webgl2')
    return !!gl&&!gl.isContextLost()&&c.width>0&&c.height>0
  }))
}
async function walk(k,manual){
  if(await state()==='choose')await tap(k)
  await world()
  await check('walk')
  await shot('set-off-'+k)
  assert.equal(await visit.getAttribute('data-room'),'3')
  if(manual){
    const before=await pixels()
    await drag(90,315,104,28)
    await p.waitForTimeout(450)
    const after=await pixels()
    assert.ok(before.filter((v,i)=>Math.abs(after[i]-v)>8).length>before.length*.12,
      'drag should turn the view before any assisted movement')
    await stick('#look-stick',-1,0)
    await stick('#joystick',0,-1)
    await shot('steered')
    // A swipe during guidance should restore manual control.
    await tap('follow')
    await p.waitForTimeout(550)
    await drag(96,362,-75,36)
    await p.waitForTimeout(500)
    log('Interrupted',await visit.innerText())
  }
  await tap('follow')
  const room=id=>p.locator('#quiet-visit[data-phase="walk"][data-room="'+id+'"]')
  await room(1).waitFor()
  log('Crossed the hall towards',k)
  if(manual&&REVERSE){
    await tap('stop')
    await room(1).waitFor()
    await p.reload()
    await room(1).waitFor()
    await world()
    await shot('restored-hall')
    log('Resumed in hall',await visit.innerText())
    await tap('follow')
  }
  await shot('hall-'+k)
  await room(k==='cellar'?0:2).waitFor()
  await ctrl('start').waitFor()
  await p.waitForTimeout(650)
  await shot('arrived-'+k)
  log('Reached',k,await visit.innerText())
  if(REVERSE&&k==='cellar'){
    await p.waitForTimeout(1100)
    await shot('chalk')
    await p.touchscreen.tap(193,419)
    log('Tapped the chalk 03 directly')
  }else if(!REVERSE&&k==='attic'){
    await p.touchscreen.tap(204,368)
    log('Tapped the shutters directly')
  }else await tap('start')
  await check(k)
}
async function cellar(){
  const byTap=async()=>{
    // Aim for the middle of the painted gold band, without reading the save.
    const target=await visit.locator('[role=meter]').evaluate(m=>{
      const scale=m.getBoundingClientRect(),gold=m.querySelector('i').getBoundingClientRect()
      return ((gold.left+gold.right)/2-scale.left)/scale.width
    })
    for(let i=0;i<Math.round(target*10);i++)await tap('step')
    await shot('measure')
    await tap('serve')
  }
  if(REVERSE){await byTap();return check('report')}
  log('Hold the brass tap for 1.6s')
  p.on('console',msg=>{if(msg.text().startsWith('Hold duration'))log(msg.text())})
  await p.evaluate(()=>{
    window.addEventListener('pointerdown',down=>{
      const start=performance.now()
      window.addEventListener('pointerup',up=>console.debug('Hold duration in ms, gesture',
        Math.round(up.timeStamp-down.timeStamp),'handler',Math.round(performance.now()-start)),
      {once:true,capture:true})
    },{once:true,capture:true})
  })
  // Schedule the lift independently. Waiting for Chromium to finish the
  // first frame before timing the hold adds GPU latency to the gesture.
  await Promise.all([touch('touchStart',197,240),
    p.waitForTimeout(1600).then(()=>touch('touchEnd'))])
  await p.waitForTimeout(500)
  if(await state()==='cellar'&&await ctrl('serve').isVisible()&&await ctrl('serve').isEnabled())await tap('serve')
  if(await state()==='miss'){
    await check('miss')
    await tap('retry')
    await check('cellar')
    await byTap()
  }
  await check('report')
}
async function attic(retry=false){
  const good=async()=>/steady air/i.test(await visit.innerText())
  if(retry){
    await tap('test')
    await check('miss')
    await tap('retry')
    await check('attic')
  }
  if(await visit.locator('.q-slats').isVisible()){
    const dial=visit.locator('[role=meter]')
    const gold=await dial.locator('i').boundingBox(),bar=await dial.boundingBox()
    const x=gold.x+gold.width*.5
    if(REVERSE){
      // Lift the rendered shutters against the visible gauge, without
      // using the app's correct-answer flag.
      const s=await visit.locator('.q-slats').boundingBox()
      const px=s.x+s.width/2,py=s.y+s.height*.65
      await touch('touchStart',px,py)
      for(let i=1;i<=4;i++)await touch('touchMove',px,py-i*16)
      await touch('touchEnd')
    }else{
      const y=bar.y+bar.height*.5
      await touch('touchStart',bar.x+3,y)
      for(let i=1;i<=4;i++)await touch('touchMove',bar.x+i*(x-bar.x)/4,y)
      await touch('touchEnd')
    }
    log('Dragged '+(REVERSE?'shutters':'gauge'),await visit.innerText())
    assert.equal(await good(),true)
  }else for(let i=0;i<6&&!await good();i++)await tap('more')
  assert.equal(await good(),true)
  await p.waitForTimeout(850)
  await shot('vent')
  await tap('test')
  await check('report')
}
try{
  await p.goto(base+'/#quiet-years')
  await visit.waitFor()
  await check('door')
  if(REVERSE)await p.touchscreen.tap(194,396) // hanging sign
  else await tap('open')
  await check('choose')
  await walk(REVERSE?'attic':'cellar',true)
  if(REVERSE)await attic()
  else await cellar()
  const saved=await visit.innerText()
  await shot('first-report')
  await p.reload()
  await check('report')
  assert.equal(await visit.innerText(),saved)
  await tap('next')
  await walk(REVERSE?'cellar':'attic',false)
  if(REVERSE)await cellar()
  else await attic(/Fr 50/.test(saved))
  assert.equal(await ctrl('bottle').isVisible(),!REVERSE)
  await tap(REVERSE?'finish':'bottle')
  await check('result')
  const outcome=await visit.innerText()
  assert.match(outcome,/Fr 100/i)
  if(!REVERSE){
    await p.touchscreen.tap(194,448)
    log('Touched the red wax seal')
    await check('letter')
    const letter=await visit.innerText()
    assert.match(letter,/Old Chapel/)
    assert.match(letter,/1997/)
    assert.match(letter,/pear/)
    await tap('back')
    await check('result')
    assert.equal(await visit.innerText(),outcome)
  }
  await tap('again')
  await check('door')
  assert.deepEqual(errors,[])
  log('Two connected walks, touch steering, both rooms, reload and next visit passed')
}catch(e){
  log((await p.locator('body').innerText()).slice(0,700))
  await shot('failed').catch(()=>{})
  throw e
}finally{await browser.close()}
