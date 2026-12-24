// Check the delivered game, including the actual Pause and Settings UI.
// A fixed manual mode is reproducible even on software WebGL.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {lastBottle} from './promise.js'

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const errors=[]
const testURL='http://game.test/'
const story='coolship-last-bottle-1'
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,reducedMotion:'reduce'})
  p.setDefaultTimeout(34000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,160))})
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({path:'Coolship.html',contentType:'text/html'}):r.abort())
  const run=lastBottle(42,0)
  run.step='search'
  await p.addInitScript(({run,story})=>{
    if(!localStorage.getItem(story)){
      localStorage.setItem(story,JSON.stringify(run))
      localStorage.setItem('coolship-journey-1',JSON.stringify({screen:'story',hero:0}))
    }
  },{run,story})
  const size=async ratio=>p.waitForFunction(r=>{
    const c=document.getElementById('world')
    return c.width===Math.floor(innerWidth*r)&&c.height===Math.floor(innerHeight*r)
  },ratio)
  const action=name=>p.locator('[data-story="'+name+'"]:visible').tap()
  const select=p.locator('[data-quality]:visible')
  const saved=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),story)
  await p.goto(testURL)
  await p.waitForSelector('#scene.ready')
  await action('pause')
  assert.equal(await select.inputValue(),'auto')
  const first=await saved()
  await select.selectOption('smooth')
  await action('resume')
  await size(.86)
  await p.reload()
  await p.waitForSelector('#scene.ready')
  await size(.86)
  await p.setViewportSize({width:844,height:390})
  await size(.86)
  await action('pause')
  assert.equal(await select.inputValue(),'smooth')
  assert.equal((await saved()).step,first.step)
  assert.deepEqual((await saved()).s,first.s)
  await action('resume')
  console.log('Story graphics persisted across reload and rotation with progress retained')
  await p.setViewportSize({width:390,height:844})
  await p.goto(testURL+'#brewery')
  await p.reload()
  await p.waitForSelector('#scene.ready')
  await p.locator('[data-a="settings"]:visible').tap()
  assert.equal(await select.inputValue(),'smooth')
  await select.selectOption('detail')
  await p.getByRole('button',{name:'Close',exact:true}).tap()
  await p.locator('[data-a="walk"]:visible').tap()
  await p.locator('body.walking').waitFor({state:'attached'})
  await size(1.65)
  assert.deepEqual(errors,[])
  console.log('Brewery graphics setting changed the same preference and full-resolution walk works')
} finally {await browser.close()}
