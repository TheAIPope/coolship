// Charge conservation and direction cues in the real Three.js mesh. Optional
// BUILD=dist runs the phone test from a local production bundle, with every
// request intercepted. Add FLAT=1 for CPU fallback or MOTION=1 for effects.
import assert from 'node:assert/strict'
import * as T from 'three'
import {mkdirSync} from 'node:fs'
import {frostPan} from './frost-pan.js'
import {newFrost,playFrost,sceneView,readFrost,frostKey} from './frost.js'

function model(){
  const scene=new T.Scene()
  const pan=frostPan(scene)
  const [shell,wort,flags,stream,shadow,mist]=pan.group.children
  const u=shell.material.uniforms
  const draw=(g,t,motion=true)=>pan.draw(sceneView(g),t,motion)
  const volume=()=>u.depth.value
  const tips=flags.geometry.getAttribute('position')
  const x=()=>tips.getX(24)-tips.getX(0)
  const start=newFrost(),share=playFrost(start,'share'),full=playFrost(start,'full')
  draw(start,0)
  assert.ok(!stream.visible&&mist.visible&&shadow.visible&&wort.visible)
  assert.equal(volume(),.48)
  const y=wort.position.y
  assert.ok(x()>.08,'telltales blow right when Bay wind enters')
  draw(share,10)
  assert.equal(stream.visible,false)
  draw(full,200)
  draw(full,574)
  assert.ok(stream.visible&&volume()>.48&&volume()<.9)
  assert.ok(y<wort.position.y)
  const both=playFrost(full,'right')
  const was=volume()
  draw(both,574)
  assert.equal(volume(),was)
  let g=both
  for(let t=575;t<2050;t+=40){
    const v=volume()
    g=playFrost(g,'left')
    draw(g,t)
    assert.ok(volume()>=v)
  }
  assert.equal(volume(),.9)
  assert.equal(stream.visible,false,'toggle cannot extend inflow')
  assert.ok(wort.position.y<.92&&wort.position.y>.88)
  const reversed=playFrost(both,'wait')
  draw(reversed,2100)
  assert.equal(draw(reversed,7000),false,'no idle GPU work')
  assert.ok(x()<-.08,'Hill wind blows left')
  const play=(g,actions)=>actions.split(' ').reduce(playFrost,g)
  const first=play(share,'right wait wait right wait')
  draw(first,7650,false)
  const handoff=playFrost(first,'rack')
  draw(handoff,8000)
  draw(handoff,8230)
  assert.ok(!stream.visible&&volume()<.48&&volume()>0)
  const partner=playFrost(handoff,'partner')
  draw(partner,8240)
  assert.ok(!wort.visible,'first batch fully drained before second')
  draw(partner,9130)
  assert.ok(wort.visible&&stream.visible&&volume()<.48)
  draw(partner,10200)
  assert.ok(!stream.visible&&volume()===.48)
  const end=play(partner,'wait wait wait rack')
  assert.ok(end.won)
  const empty=draw(end,10210,false)
  assert.ok(!stream.visible&&!wort.visible&&!empty)
  pan.dispose()
  assert.equal(scene.children.length,0)
  const reload=frostPan(scene)
  reload.draw(sceneView(full),0,true)
  assert.ok(!reload.group.children[3].visible,'reload never feeds')
  assert.equal(reload.group.children[1].position.y,.674+.242*.9)
  reload.dispose()
  console.log('Pan trajectories, idle, wind, rapid hand-off, reduced motion and reload passed.')
}
model()

const {BUILD,FLAT,MOTION,DENSITY='1',RUN=''}=process.env
if(BUILD){
  const {chromium}=await import('playwright')
  const base='https://coolship.test/',dir='scratch/v51/pan-'+RUN+(FLAT?'flat':'gl')
  mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',
    ...(FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    deviceScaleFactor:+DENSITY,reducedMotion:MOTION?'no-preference':'reduce',timezoneId:'America/New_York'})
  p.setDefaultTimeout(150000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
  await p.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(u.origin!==base.slice(0,-1)||!/^\/[\w./-]*$/.test(u.pathname))return r.abort()
    return r.fulfill({path:BUILD+'/'+(u.pathname.slice(1)||'index.html')})
  })
  await p.addInitScript(()=>{
    window.panFrames=0
    for(const [proto,method] of [[CanvasRenderingContext2D.prototype,'drawImage'],[window.WebGL2RenderingContext?.prototype,'drawElementsInstanced']]){
      if(!proto)continue
      const draw=proto[method]
      proto[method]=function(...args){
        if(this.canvas?.closest?.('#frost'))window.panFrames++
        return draw.apply(this,args)
      }
    }
  })
  const root=p.locator('#frost[open]')
  const press=async actions=>{
    for(const action of actions.split(' '))await root.locator('[data-frost="'+action+'"]').tap()
  }
  const state=async()=>readFrost(await p.evaluate(k=>localStorage.getItem(k),frostKey))
  const check=async(mode,name)=>{
    await p.locator('#frost[open][data-mode="'+mode+'"]').waitFor()
    assert.deepEqual(await root.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]),[0,0])
    console.log(name,mode,(await root.locator('.fr-panel').innerText()).replace(/\n/g,' | '))
    await p.screenshot({path:dir+'/'+name+'.jpg',quality:93})
  }
  try{
    await p.goto(base+'#first-frost',{waitUntil:'domcontentloaded'})
    await check('offer','01-open')
    await press('share pan')
    await check('pan','02-draft')
    await press('back right wait wait')
    await check('watch','03-turn')
    await press('right wait')
    await check('watch','04-gold')
    await press('rack')
    await check('handoff','05-drain')
    await press('partner')
    await check('watch','06-nell')
    await press('wait wait wait rack')
    await check('finish','07-end')
    assert.ok((await state()).won)
    await press('retry full')
    await check('watch','08-full')
    const full=await state()
    await p.reload({waitUntil:'domcontentloaded'})
    await check('watch','09-full-again')
    assert.deepEqual(await state(),full)
    await press('right wait wait right wait wait wait wait rack')
    await check('finish','10-end')
    assert.ok((await state()).won)
    await p.waitForTimeout(MOTION?4900:700)
    const draws=await p.evaluate(()=>window.panFrames)
    assert.ok(draws>0)
    await p.waitForTimeout(850)
    assert.equal(await p.evaluate(()=>window.panFrames),draws)
    assert.deepEqual(errors,[])
    console.log('Both cooling strategies and phone reload passed, rendering stopped at rest.')
  }catch(e){await p.screenshot({path:dir+'/error.jpg'});throw e}
  finally{await browser.close()}
}
