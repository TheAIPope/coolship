import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import * as chapter from './promise.js'
import {sign} from './tribute-rules.js'
import {newGame,overhead} from './sim.js'
import {order} from './regular.js'

// Seed the actual fair outcome and two existing farms. Adopting a third
// career must preserve both and must not spend craft points on its own.
const run=chapter.lastBottle(175,1)
run.step='search'
chapter.tasteCask(run,4)
chapter.resolve(run,true)
run.step='recipe'
chapter.choose(run,0)
run.step='wind'
run.caught=false
chapter.fill(run,true)
chapter.age(run)
chapter.nextBrew(run,1)
chapter.age(run)
run.step='bench'
sign(run.s,[1,1,5,5,6],'Oaks & Embers',true)
chapter.finish(run)
const original={'coolship-v1':{game:newGame(1)},'coolship-second-farm':{game:newGame(2)}}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox',...(process.env.FLAT?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
const key='coolship-farm-2'
const game=()=>read(key).then(x=>x.game)
const read=k=>page.evaluate(name=>JSON.parse(localStorage.getItem(name)),k)
const shot=async label=>{console.log(label);await page.screenshot({path:'scratch/pass-'+label+'.png'})}
const tap=async(k,f='a')=>page.locator('[data-'+f+'="'+k+'"]:visible').last().tap()
page.setDefaultTimeout(65000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,200)))
await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({path:'Coolship.html',contentType:'text/html'}):r.abort())
await page.addInitScript(s=>{
  if(!localStorage.seeded){
    for(const [key,v] of Object.entries(s))localStorage.setItem(key,JSON.stringify(v))
    localStorage.seeded=1
  }
},{...original,'coolship-last-bottle-1':run,'coolship-journey-1':{screen:'story',hero:1}})
try{
  await page.goto('http://game.test/',{waitUntil:'domcontentloaded'})
  await tap('carry','story')
  await page.locator('[data-a=learn-apply]').waitFor()
  await shot('skill')
  assert.equal((await game()).guidance,'skill')
  assert.equal(await page.locator('#hud button:visible,#commands button:visible').count(),0)
  await tap('learn-choice:4')
  await tap('learn-apply')
  await shot('guest')
  assert.deepEqual((await game()).house.people[1].skills,[4])
  assert.match(await page.locator('#handover').innerText(),/Oaks & Embers/)
  await page.reload({waitUntil:'domcontentloaded'})
  await tap('ad-pour:0')
  await shot('glass')
  const {a,b,n}=order(await game()).best
  const choose=async(index,x)=>{
    await tap('ad-side:'+index)
    await tap('ad-cask:'+x)
  }
  const first=await page.locator('.ad-pair b').first().textContent()
  const last=await page.locator('.ad-pair b').last().textContent()
  const swap=Number(first)===b||Number(last)===a
  await choose(0,swap?b:a)
  await choose(1,swap?a:b)
  await page.locator('#ad-slide').evaluate((el,n)=>{el.value=n; el.dispatchEvent(new Event('input',{bubbles:true}))},swap?6-n:n)
  await tap('ad-check')
  await tap('ad-send')
  const sale=await game()
  assert.ok(sale.regular)
  assert.equal(sale.guidance,'season')
  if(!process.env.FLAT){
    await tap('camera')
    await page.locator('[data-print=shutter]').waitFor()
    await shot('camera')
    await tap('exit','print')
  }else await tap('close')
  await shot('spring')
  await tap('learn-next')
  const spring=await game()
  assert.equal(spring.cash,sale.cash-overhead)
  assert.equal(spring.turn,9)
  await page.waitForTimeout(2200)
  await shot('rack')
  await tap('tools')
  await shot('tools')
  await tap('settings')
  await tap('layout')
  await page.locator('#commands nav').waitFor()
  await tap('settings')
  await tap('switch-farm')
  assert.equal(await page.evaluate(()=>localStorage.getItem('coolship-current')),'coolship-v1')
  assert.deepEqual(await read('coolship-second-farm'),original['coolship-second-farm'])
  assert.equal((await read('coolship-v1')).game.seed,1)
  assert.equal((await game()).seed,175)
  assert.deepEqual(errors,[])
  console.log('Fair, first skill, first regular, upkeep, simplified rack and three careers passed.')
}catch(e){await shot('error');console.log((await page.locator('body').innerText()).slice(0,280),errors);throw e}finally{await browser.close()}
