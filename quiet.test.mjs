// Offline Chromium smoke test for WebGL-disabled devices. Build in memory,
// leave the hosted build untouched, and exercise all three family members.
import {chromium} from 'playwright'
import {build} from 'vite'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='scratch/quiet-check'
mkdirSync(out,{recursive:true})
const result=await build({configFile:false,base:'./',logLevel:'error',build:{write:false}})
const files=new Map((result[0]||result).output.map(o=>[o.fileName,o.code||o.source]))
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
try{
 for(const [width,height,hero] of process.env.WIDE?[[844,390,0]]:[[390,844,2],[844,390,0],[360,615,1],[1440,900,0]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:'reduce'})
  page.setDefaultTimeout(22000)
  const errors=[]
  // Exercise both first-night choices with either decision about cask 04.
  const split=width===844||width===1440,sell=width===844||hero===1
  const chapter=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('coolship-last-bottle-1')))
  page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,158))})
  page.on('console',m=>{if(m.type()==='error'){console.log('console',m.text().slice(0,146));errors.push(m.text().slice(0,154))}})
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    const name=url.pathname.slice(1)||'index.html'
    if(url.origin!=='http://game.test'||!/^[\w./-]+$/.test(name)||name.includes('..'))return route.abort()
    const ext=name.split('.').at(-1)
    const contentType=({css:'text/css',js:'application/javascript',html:'text/html',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',mp4:'video/mp4',woff2:'font/woff2',png:'image/png'})[ext]
    if(files.has(name))return route.fulfill({body:Buffer.from(files.get(name)),contentType})
    if(existsSync('public/'+name))return route.fulfill({path:'public/'+name})
    console.log('aborted',name.slice(0,144))
    return route.abort()
  })
  const shot=async label=>page.screenshot({path:out+'/'+width+'-'+label+'.png'})
  const tap=async (key,which='story')=>page.locator('[data-'+which+'="'+key+'"]:visible').tap()
  const phase=async name=>{
    console.log(width,name)
    await page.waitForSelector('body.fallback #heir[data-phase="'+name+'"]')
    await page.waitForTimeout(110)
    await shot(name)
    assert.equal(await page.locator('#hud button:visible,#commands button:visible').count(),0)
    if(['search','kettle','attic','table'].includes(name)){
      assert.equal(await page.locator('#heir .quest-beacon:visible').count(),1)
      assert.equal(await page.locator('#heir .quest-beacon i').count(),0)
      assert.ok((await chapter()).position.room>=0)
    }
  }
  try{
    await page.goto('http://game.test/')
    await tap('hero:'+hero,'welcome')
    await tap('start','welcome')
    await tap('skip','dawn')
    await shot('clue')
    await tap('bottle','welcome')
    await phase('bottle')
    await tap('uncork')
    await phase('search')
    await page.locator('.cask[data-id="2"]').tap()
    assert.deepEqual((await chapter()).seen,[2])
    await shot('wrong')
    if(width>500)await page.locator('.cask[data-id="4"]').tap()
    else await tap('target')
    await phase('decision')
    await tap('draw','tap')
    await tap('mix3','tap')
    await tap('remember','tap')
    await tap(sell?'sell':'keep')
    await phase('kettle')
    await tap('target')
    await phase('recipe')
    if(width===844)assert.ok(await page.locator('[data-story=brew2]').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight))
    await tap('brew0')
    await phase('attic')
    await tap('target')
    await phase('wind')
    assert.equal(await page.locator('section.transfer').count(),0,'The still view should go straight to the shutters')
    await tap('step','wind')
    await tap('step','wind')
    await tap('open','wind')
    await tap(split?'split':'twins')
    await phase('wait')
    const initial=await chapter()
    assert.equal(initial.s.barrels[4].brewer,['Henri','Émile','Marie'][hero])
    assert.equal(initial.caught,true)
    await page.reload()
    await phase('wait')
    assert.equal((await chapter()).s.seed,initial.s.seed)
    await tap('year')
    await phase('summer')
    assert.equal((await chapter()).s.turn,2)
    await tap('sip')
    await phase('summerNote')
    await tap('winter')
    await phase('midway')
    assert.equal((await chapter()).s.turn,4)
    await tap('sip')
    await phase('winterNote')
    if(split){
      await tap('plan')
      await phase('plan')
      if(sell){
        await tap('options')
        await tap('pick1')
      }
      await tap('confirm')
      if(sell)assert.equal((await chapter()).s.barrels[5].recipe,1)
    }else{
      await tap('compare')
      await phase('twinNote')
      await tap('another')
    }
    await phase('waitAgain')
    assert.equal(await page.locator('section.transfer').count(),0)
    if(sell){
      if(split){
        await tap('confirm')
        assert.equal((await chapter()).s.barrels[3].brewer,'Marie')
      }else{
        await tap('skip04')
        assert.equal((await chapter()).s.barrels[3].liters,0)
      }
    }
    assert.equal(await page.locator('section.transfer').count(),0)
    await tap('year')
    await phase('summerFair')
    await tap('mix')
    await shot('summer-mix')
    const even=await chapter()
    for(const [id,lean] of [['more5',5],['equal',0],['more6',6]]){
      await tap(id)
      assert.equal((await chapter()).lean,lean)
      assert.equal(await page.locator('.v-sips [aria-pressed=true]').getAttribute('data-story'),id)
    }
    const summer=await chapter()
    assert.equal(summer.s.turn,6)
    assert.equal(summer.mixed,true)
    assert.deepEqual(summer.s,even.s,'Free trial glasses must not touch the brewery')
    if(width===360){
      await page.reload()
      await phase('summerFair')
      assert.deepEqual((await chapter()).s,summer.s)
      assert.equal(await page.locator('.v-sips [aria-pressed=true]').getAttribute('data-story'),'more6')
      assert.equal(await page.locator('[data-story=mix]:visible').count(),0)
    }
    await tap('fair')
    await phase('ready')
    const ready=await chapter()
    assert.equal(ready.s.turn,8)
    assert.deepEqual(ready.s.barrels.slice(4).map(b=>b.age),[8,split?4:8])
    await tap('taste')
    await tap('walkTable')
    await phase('table')
    await tap('target')
    await phase('bench')
    assert.equal(await page.locator('[data-tribute^="pour-"]:visible').count(),1)
    if(split)await page.locator('[data-tribute^="pour-"]:visible').tap()
    await tap('all','tribute')
    assert.equal(await page.locator('[data-tribute="remove-0"]:visible').count(),Number(split))
    assert.equal(await page.locator('[data-tribute^="pour-"]:visible:enabled').count(),sell&&!split?5:6)
    for(const n of split?[1,1,5,6]:[1,1,5,5,6])await tap('pour-'+n,'tribute')
    await tap('bottle','tribute')
    await tap('large','tribute')
    await page.locator('[name=tribute]').fill('Copper & Pear')
    await tap('release','tribute')
    await phase('ending')
    assert.equal(await page.locator('.quiet-label span:nth-child(2)').textContent(),'Copper & Pear')
    await tap('carry')
    await shot('next')
    const game=await page.evaluate(()=>JSON.parse(localStorage['coolship-v1']).game)
    assert.equal(game.house.active,hero)
    assert.equal(game.releases[0].name,'Copper & Pear')
    assert.equal(game.turn,8)
    assert.equal(await chapter(),null)
    assert.deepEqual(errors,[])
  }catch(e){
    await shot('error')
    console.log((await page.locator('body').innerText()).slice(0,410))
    throw e
  }finally{await page.close()}
 }
}finally{await browser.close()}
