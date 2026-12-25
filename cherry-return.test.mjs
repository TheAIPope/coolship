// v54 → current. Restore the v53 synthetic saves and the additional
// two v54 slots recorded below from actual play. Offline resources only.
// BASELINE=1 captures against LEGACY. REUSE=1 tests existing profiles.
// SIZE=360x640 for compact viewports. Optional WEBGL=1 uses SwiftShader.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {tapKey,tapDawnKey,readTap,readTapDawn} from './tap.js'
import {timberDawnKey,readTimberDawn} from './timber.js'
import {frostDawnKey,readFrostDawn} from './frost.js'
import {caseKey,trialKey,ticket,readCase,readTrial,evaluate} from './winter-case.js'
import {cherryKey as key,pairKey as pair,newCall,readCherry,readPair,stepCherry,brief,judge,learned,glasses} from './cherry-call.js'

const {BASELINE,REUSE,BUILD='dist',LEGACY='scratch/v55/return54',RUN='current',PORTABLE,TRACE,WEBGL,SIZE='390x844',WAIT=15000}=process.env
const prefix='scratch/v55/return',file=prefix+'/v54.json',out=prefix+'/'+(BASELINE?'baseline':RUN)
mkdirSync(out,{recursive:true})
const cellar='#behind-the-barn',barn='#first-frost'
const base='https://coolship.test/',zone='America/New_York'
const dawn=Date.parse('2027-11-07T05:00:00-05:00'),before=Date.parse('2027-11-06T23:30:00-04:00')
const late=dawn+13*86400000
const errors=[],blocked=[],issues=[]
const [width,height]=SIZE.split('x').map(Number)
const args=WEBGL?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:[...args,'--no-sandbox']})
let ctx,p,stored,shots=0,taps=0
const room=(page=p)=>page.locator('#frost[open]')
const text=(page=p)=>room(page).innerText({timeout:1200}).catch(()=>'No barn '+page.url())
const btn=(id,page=p)=>room(page).locator('[data-frost="'+id+'"]:visible').last()
const wait=(id,page=p)=>btn(id,page).waitFor()
const live=(page=p)=>page.evaluate(()=>({...localStorage}))
const capture=async(id,page=p)=>{
  ++shots
  await page.evaluate(()=>document.fonts.ready)
  const bad=await room(page).evaluate(async el=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const bad=[]
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push('viewport overflow')
    if(/undefined|\bnull\b|NaN/.test(el.innerText))bad.push('missing data')
    for(const b of el.querySelectorAll('button:not([hidden])')){
      const r=b.getBoundingClientRect(),id=b.dataset.frost||b.className
      if(!r.width||!r.height)continue
      if(r.top< -1||r.left< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(id+' outside')
      else if(!b.disabled&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(id+' blocked')
      else if(Math.min(r.width,r.height)<43.9)bad.push(id+' small')
      else if(b.classList.contains('ch-hit')){
        // Number badges straddle the gold ring. Check the badge itself.
        const badge=b.querySelector('i')?.getBoundingClientRect()
        if(badge&&(badge.top<0||badge.left<0||badge.right>innerWidth||badge.bottom>innerHeight))bad.push(id+' badge clipped')
      }else if(b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2)bad.push(id+' clipped')
    }
    return bad
  })
  if(bad.length){issues.push([id,...bad]);console.error('Layout',issues.at(-1))}
  if(TRACE)console.log(id,(await text(page)).replaceAll('\n',' · '))
  await page.screenshot({path:out+'/'+id+'.jpg',quality:90})
}
async function tap(ids,page=p){
  for(const id of ids.split(' ')){
    if(TRACE)console.log(id)
    if(!await btn(id,page).count())assert.fail('No '+id+' in '+await text(page))
    await btn(id,page).tap()
    ++taps
  }
}
async function verify(store=stored,page=p){
  const current=await live(page)
  for(const [k,v] of Object.entries(store))assert.ok(current[k]===v,k+' changed')
  return current
}
async function tick(time,page=p){
  await page.clock.setFixedTime(time)
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
}
async function open(hash,store,old=false,time=before){
  if(ctx)await ctx.close()
  stored={...store}
  ctx=await browser.newContext({isMobile:true,viewport:{width,height},hasTouch:true,reducedMotion:'reduce',timezoneId:zone})
  ctx.setDefaultTimeout(+WAIT)
  ctx.on('weberror',e=>{console.error(e.error());errors.push(e.error().message)})
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.protocol==='blob:')return r.continue()
    if(PORTABLE&&!old&&r.request().resourceType()==='document')return r.fulfill({path:'Coolship.html',contentType:'text/html'})
    if(PORTABLE&&!old||u.origin+'/'!==base||!/^\/[\w./-]*$/.test(u.pathname)){
      blocked.push(u.href.slice(0,90));return r.abort()
    }
    return r.fulfill({path:(old?LEGACY:BUILD)+'/'+(u.pathname.slice(1)||'index.html')})
  })
  p=await ctx.newPage()
  await p.clock.setFixedTime(time)
  await p.addInitScript(store=>{
    if(location.protocol!=='https:'||sessionStorage.seeded)return
    sessionStorage.seeded='yes'
    for(const [k,v] of Object.entries(store))localStorage.setItem(k,v)
  },store)
  await p.goto(base+hash)
  await room().waitFor()
  await verify()
}
async function reload(hash){
  if(hash)assert.equal(new URL(p.url()).hash,hash)
  const memo=await live()
  await p.reload()
  await room().waitFor()
  await verify(memo)
}
const old=JSON.parse(readFileSync('scratch/v54/return/v53.json','utf8'))
const reunion='#next-winter',orchard='#orchard-call'
const order=async()=>readCase((await live())[caseKey])
const tasting=async()=>readTrial((await live())[trialKey])
async function baseline(){
  const records={}
  async function keep(id,source){
    await reload(reunion)
    const current=await verify()
    assert.equal(readTap(current[tapKey]).level,20)
    const g=await order(),s=await tasting()
    assert.ok(g&&s)
    assert.equal(s.due,dawn)
    assert.equal(s.choice,null)
    records[id]={source,[caseKey]:current[caseKey],[trialKey]:current[trialKey]}
    const guest=ticket(g)
    await capture(id)
    console.log('Old',id,g.phase,g.order.source.origin.number,g.marked,guest.who,g.blend,g.phase==='result'?evaluate(g).result:'unfinished',evaluate(g).balance)
  }
  for(const [id,source,commands,swap,who,result,balance] of [
    ['standing','crew','a nellSpace a b sellB copyLabel','swapB','Rémi','repeat',40],
    ['growers','growers','b nellSpace b a sellA copyLabel','swapA','Anouk','repeat',40],
    ['debt','lemon','a rackSpace a b a a b borrow copyLabel swapA','swapB','Piet','repeat',26],
    ['lost','changed','a rackSpace b b b b a sellA b b b b b b','swapA','Jan','lost',48],
    ['trade','unknown','a rackSpace a a a a b sellB a a a a a a tradeBack','swapB','Jan','repeat',24]
  ]){
    await open(reunion,old[source],true)
    await tap('takeCase '+commands+' bottleCase serveCase '+swap+' setTrial')
    const g=await order()
    assert.equal(ticket(g).who,who)
    assert.equal(evaluate(g).result,result)
    assert.equal(evaluate(g).balance,balance)
    await keep(id,source)
    if(id==='standing'){
      await tap('newWinter takeCase a rackSpace a b')
      await keep('split',source)
      await tap('b a b borrow a a b')
      await keep('started',source)
    }
  }
  if(BASELINE)writeFileSync(file,JSON.stringify(records))
  return records
}
try{
  const deltas=REUSE?JSON.parse(readFileSync(file,'utf8')):await baseline()
  const records=Object.fromEntries(Object.entries(deltas).map(([id,{source,...delta}])=>[id,{...old[source],...delta}]))
  if(!BASELINE)await replay(records)
  assert.deepEqual(errors,[])
  assert.deepEqual(blocked,[])
  assert.deepEqual(issues,[])
  console.log('PASS',process.env.CASE||'all',taps,'touch actions',shots,'captured',SIZE,'views')
}catch(e){
  if(p&&!p.isClosed()){
    console.error((await text()).replaceAll('\n',' · '))
    await capture('failure').catch(()=>{})
  }
  throw e
}finally{await browser.close()}
async function rehearsal(hash){
  const memo=await live()
  await p.goto(base+'#night-rehearsal')
  const practice=p.locator('#little-cellar[open]')
  for(let i=0;i<3;i++)for(const a of ['oak:0','jump','draw','read']){
    await practice.locator('[data-little="'+a+'"]:visible').last().tap()
    taps++
  }
  await practice.locator('[data-little=seal]').tap()
  await p.locator('#little-cellar[open][data-mode=kept]').waitFor()
  await verify(memo)
  await p.goto(base+hash)
  await room().waitFor()
  await verify(memo)
  console.log('Three rehearsal jumps and sealing changed no saves.')
}
async function tasteOlder(hash){
  const memo=await live()
  await p.goto(base+barn)
  await wait('taste')
  await tap('taste glass0')
  const frost=readFrostDawn(memo[frostDawnKey])
  assert.equal(frost.choice,null)
  stored[frostDawnKey]=memo[frostDawnKey]=(await live())[frostDawnKey]
  assert.deepEqual(readFrostDawn(memo[frostDawnKey]),{...frost,choice:0})
  await verify(memo)
  await tap('back cellar')
  await wait('compare')
  await tap('compare choose1')
  const jo=readTimberDawn(memo[timberDawnKey])
  assert.equal(jo.choice,null)
  stored[timberDawnKey]=memo[timberDawnKey]=(await live())[timberDawnKey]
  assert.deepEqual(readTimberDawn(memo[timberDawnKey]),{...jo,choice:1})
  await tap('later')
  await reload(cellar)
  await p.goto(base+hash)
  await room().waitFor()
  await verify(memo)
  console.log('First Frost and Jo remained independently tasteable.')
}
async function replay(records){
  const game=async(page=p)=>readCherry((await live(page))[key])
  const pairState=async(page=p)=>readPair((await live(page))[pair])
  async function phase(expected){
    const g=await game()
    assert.equal(g?.phase,expected,'Expected '+expected+', got '+g?.phase+' in '+await text())
    await verify()
    return g
  }
  async function prior(){
    const {started,split}=records
    for(const [id,store,actions,next] of [
      ['split',split,'b a b borrow a a b','blend'],
      ['started',started,'a b b bottleCase serveCase','result']
    ]){
      await open(reunion,store)
      await reload(reunion)
      await wait(id==='split'?'b':'clearBlend')
      await capture('restored-'+id)
      assert.equal(await btn('orchardStart').count(),0)
      delete stored[caseKey]
      await tap(actions)
      await reload(reunion)
      assert.equal((await order()).phase,next)
      if(id==='split')assert.deepEqual(await order(),readCase(started[caseKey]))
      assert.equal(await game(),null)
      assert.equal(await pairState(),null)
      await verify()
    }
    assert.equal(readTap(stored[tapKey]).level,20)
    assert.ok(readTapDawn(stored[tapDawnKey]))
    await tick(dawn-1)
    assert.equal(await btn('openTrial').count(),0)
    await tick(late)
    await wait('openTrial')
    const initial=await tasting()
    const memo=await live()
    await tap('openTrial glassL caseBack')
    stored[trialKey]=memo[trialKey]=(await live())[trialKey]
    assert.deepEqual(await tasting(),{...initial,choice:0})
    await verify(memo)
    await rehearsal(reunion)
    await tasteOlder(reunion)
    console.log('Restored two interrupted old orders and three older dawn pairs.')
  }
  const fruitIds=path=>path.map(i=>'fruit'+i).join(' ')
  async function cut(path,page=p){
    await tap(fruitIds(path)+' pickFruit',page)
  }
  async function enter(id,via=true){
    await open(via?reunion:orchard,records[id])
    if(via){
      await wait('orchardStart')
      if(id==='standing'||id==='lost')await capture('receipt-'+id)
      await tap('orchardStart')
    }
    await wait('fruit0')
    assert.equal(new URL(p.url()).hash,orchard)
    assert.equal((await live())[key],undefined)
    await verify()
  }
  async function harvest(id,style='quick'){
    const long=style!=='quick'
    if(long)await capture('start-'+id)
    await cut([0,1,2])
    const orderCopy=await order()
    assert.deepEqual(await phase('jo'),stepCherry(newCall(orderCopy),[0,1,2]))
    if(long){
      await reload(orchard)
      await capture('choose-'+id)
    }
    await tap(style==='hold'?'joHold':'joPick')
    // A quick tapper takes singles. Other pickers tie across diagonals.
    const paths=style==='hold'?[[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0],[0,4,9,10],[1,5,6,3],[11]]:
      style==='pick'?[[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0,4,9,10],[3,6,5]]:
      [[4],[0],[3],[0],[1]]
    for(const path of paths){
      const prev=await phase('pick')
      await cut(path)
      assert.deepEqual(await game(),stepCherry(prev,path),'The saved harvest differs from the gesture '+path)
    }
    const g=await phase('basket'),card=brief(g)
    assert.deepEqual(g.fruitStock,style==='hold'?[11,15]:style==='pick'?[13,14]:[4,4])
    assert.deepEqual(card.reserved,orderCopy.blend)
    assert.deepEqual(card.stock,orderCopy.stock)
    assert.equal(card.cash,evaluate(orderCopy).balance)
    assert.equal(card.standing,evaluate(orderCopy).repeat)
    assert.equal(card.who,ticket(orderCopy).who)
    await capture('basket-'+id)
    console.log('Basket',id,card.who,card.numbers,g.fruitStock,card.stock,card.reserved,card.cash)
    return g
  }
  async function pour(id,draw,cover,undo=false){
    await tap('goCellar')
    await wait(draw[0])
    await phase('draw')
    await capture('pour-'+id)
    await tap(draw)
    async function choose(){
      if(cover){
        await phase('cover')
        await tap(cover)
      }
      return phase('mix')
    }
    if(cover)await capture('cover-'+id)
    const mixed=await choose()
    if(undo){
      await tap('ruby black')
      await reload(orchard)
      await tap('redraw')
      const undone=await phase('draw')
      assert.deepEqual(undone.mix,[0,0])
      assert.deepEqual(undone.draw,[0,0])
      assert.equal(undone.fruitStock[0]+undone.fruitStock[1],judge(mixed).harvest)
      await tap(draw)
      assert.deepEqual(await choose(),mixed)
    }
    await capture('mix-'+id)
    return mixed
  }
  async function serve(id,aim=true,restart=false){
    const mixing=await phase('mix')
    const d=aim?judge(mixing).target:2
    const recipe=[...Array(6-d).fill('ruby'),...Array(d).fill('black')]
    await tap(recipe.join(' '))
    const full=await phase('mix')
    assert.deepEqual(full.mix,[6-d,d])
    await tap('restFruit')
    await wait('tasteCherry')
    await tap('tasteCherry')
    if(restart){
      await reload(orchard)
      await capture('first-glass-'+id)
      assert.deepEqual((await phase('taste')).tasted,[false,true])
    }
    await tap('tastePlain')
    if(id==='lost'){
      // Jan's chalked cask 17 sold out. The retained beer was all 48.
      await capture('lost-label')
      assert.match(await btn('tastePlain').innerText(),/Lemon.*48/s)
    }
    await tap('serveFruit')
    const result=await phase('result')
    assert.equal(judge(result).fruitWin,aim)
    assert.equal(judge(result).win,aim&&result.cover!=='useCase')
    await capture('served-'+id)
    console.log('Served',id,result.mix,result.cover||'spare',judge(result))
    return result
  }
  async function trade(){
    const id='growers'
    await enter(id)
    await harvest(id,'hold')
    const g=await pour(id,'b b','tradeNell',true)
    assert.equal(judge(g).cash,40)
    assert.equal(judge(g).given,14)
    const result=await serve(id,true,true)
    await tap('leaveFruit')
    await wait('orchardStart')
    await reload(reunion)
    assert.deepEqual(await game(),result)
    await tap('orchardStart')
    await wait('sameTree')
    await reload(orchard)
    assert.deepEqual(await phase('result'),result)
    await tap('sameTree')
    assert.deepEqual(await phase('pick'),newCall(result.order))
    // The very same fruit and beer. Can we cover the case and keep the stall?
    const replayed='split-deal'
    const repeat=await harvest(replayed,'hold')
    assert.equal(judge(repeat).harvest,judge(result).harvest)
    await pour(replayed,'b b','splitNell')
    const better=await serve(replayed)
    assert.deepEqual(better.mix,result.mix)
    assert.equal(judge(result).market,false)
    assert.equal(judge(better).market,true)
    assert.equal(judge(better).cash,30)
    assert.equal(judge(better).given,7)
    assert.match(await text(),/Anouk.*tree/s)
  }
  async function spare(){
    const id='debt'
    await enter(id,false)
    await harvest(id)
    const g=await pour(id,'b b','')
    assert.equal(judge(g).shortage,0)
    assert.equal(judge(g).cash,26)
    await serve(id,false)
  }
  async function lost(){
    const id='lost'
    await enter(id)
    await harvest(id,'pick')
    const g=await pour(id,'b b','useCase')
    assert.equal(judge(g).protected,false)
    await serve(id,false)
  }
  async function secondPage(run,privateMode=false){
    const other=await ctx.newPage()
    try{
      await other.clock.setFixedTime(await p.evaluate(()=>Date.now()))
      if(privateMode)await other.addInitScript(()=>{
        Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage disabled','SecurityError')}})
      })
      await other.goto(base+orchard)
      await room(other).waitFor()
      await run(other)
    }finally{await other.close();await p.bringToFront()}
  }
  async function interrupted(){
    await enter('split',false)
    await cut([0,1,2])
    await tap('joPick')
    await cut([4])
    const pending=await phase('pick')
    assert.deepEqual(pending.order,await order())
    assert.equal(brief(pending).known,false)
    await tap('leaveFruit')
    await wait('b')
    await reload(reunion)
    await capture('back-to-split')
    delete stored[caseKey]
    await tap('b a b borrow a a b a b b bottleCase serveCase')
    await wait('orchardStart')
    stored[caseKey]=(await live())[caseKey]
    assert.equal((await order()).phase,'result')
    await tap('orchardStart')
    await reload(orchard)
    assert.deepEqual(await phase('pick'),pending)
    await cut([0])
    assert.deepEqual(await phase('pick'),stepCherry(pending,[0]))
    console.log('Finished the interrupted winter order between two orchard picks.')
  }
  async function stale(){
    await enter('trade',false)
    await secondPage(async other=>{
      await wait('fruit0',other)
      await tap('fruit2 fruit1',other)
      await p.bringToFront()
      await cut([0,1,2])
      await tap('joHold')
      const saved=await phase('pick')
      await other.bringToFront()
      await wait('fruitSync',other)
      await capture('stale',other)
      assert.deepEqual(await game(other),saved)
      await tap('fruitSync',other)
      await wait('fruit4',other)
      await cut([4],other)
      assert.deepEqual(await game(other),stepCherry(saved,[4]))
      await verify(stored,other)
    })
    await reload(orchard)
    assert.equal((await phase('pick')).branch,1)
    console.log('Partially selected fruit in a second tab could not overwrite a more recent basket.')
  }
  async function refuse(slot){
    await p.evaluate(id=>{
      const put=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k===id)throw new DOMException('No room','QuotaExceededError')
        return put.call(this,k,v)
      }
    },slot)
  }
  async function assertRefused(id,slot){
    await capture(id)
    assert.match(await text(),/unsaved|not saved|couldn’t save|could not save|this tab|no space|failed/i)
    assert.equal((await verify())[slot],undefined)
  }
  async function blockedReads(){
    await enter('started',false)
    const memo=await live()
    await secondPage(async other=>{
      await wait('fruit0',other)
      await cut([0,1,2],other)
      await capture('storage-disabled',other)
      assert.match(await text(other),/not saved|cannot save|could not save|this tab|no space|failed/i)
      assert.equal(await btn('joHold',other).count(),0)
    },true)
    assert.deepEqual(await verify(),memo)
    console.log('Blocking localStorage entirely did not alter the original browser saves.')
  }
  async function denied(){
    await enter('standing')
    await refuse(key)
    await cut([0,1,2])
    await assertRefused('quota',key)
    await reload(orchard)
    await cut([0,1,2])
    await phase('jo')
    console.log('A rejected first pick left all slots intact. Retry succeeded after reload.')
  }
  async function dawnRun(){
    const id='standing'
    await enter(id)
    await harvest(id)
    const g=await pour(id,'a a','payNell')
    assert.equal(judge(g).cash,20)
    const result=await serve(id,false,true)
    await refuse(pair)
    await tap('saveCherry')
    await assertRefused('quota-glasses',pair)
    await reload(orchard)
    assert.deepEqual(await phase('result'),result)
    await tap('saveCherry')
    const sealed=await pairState()
    assert.ok(sealed)
    assert.equal(sealed.due,dawn)
    assert.deepEqual(sealed.game,result)
    assert.equal(sealed.choice,null)
    await reload(orchard)
    await capture('sealed')
    await rehearsal(orchard)
    // Two 1:30s on the fall-back night. Neither is a new tasting day.
    for(const time of ['2027-11-07T01:30:00-04:00','2027-11-07T01:30:00-05:00',dawn-1]){
      await tick(typeof time==='string'?Date.parse(time):time)
      assert.equal(await btn('openCherry').count(),0)
      assert.deepEqual(await pairState(),sealed)
      await verify()
    }
    await tick(dawn)
    await wait('openCherry')
    await tap('leaveFruit')
    await wait('openTrial')
    await wait('orchardStart')
    await capture('two-dawns')
    assert.match(await btn('openTrial').innerText(),/case/i)
    assert.match(await btn('orchardStart').innerText(),/Jo/i)
    await tick(late)
    await reload(reunion)
    await tap('openTrial')
    await capture('old-glasses')
    const winter=await tasting()
    await tap('glassR caseBack')
    stored[trialKey]=(await live())[trialKey]
    assert.deepEqual(await tasting(),{...winter,choice:1})
    await verify()
    assert.deepEqual(await pairState(),sealed)
    await tap('orchardStart')
    if(!await btn('cherryL').count())await tap('openCherry')
    await wait('cherryL')
    await capture('orchard-glasses')
    const notes=await Promise.all(['cherryL','cherryR'].map(id=>btn(id).innerText()))
    assert.notEqual(notes[0].replace('Left','').trim(),notes[1].replace('Right','').trim())
    await secondPage(async other=>{
      if(!await btn('cherryL',other).count())await tap('openCherry',other)
      await wait('cherryL',other)
      await p.bringToFront()
      const {pours}=glasses(sealed)
      const choice=Number(pours[1]>pours[0])
      await tap(choice?'cherryR':'cherryL')
      const voted=await pairState()
      assert.deepEqual(voted,{...sealed,choice})
      assert.equal(learned(voted),'black')
      await capture('jo-learns')
      await other.bringToFront()
      await wait('fruitSync',other)
      await tap('fruitSync',other)
      assert.equal(await btn('cherryL',other).count(),0)
      assert.deepEqual(await pairState(other),voted)
      await verify(stored,other)
    })
    await tap('fruitBack')
    await reload(orchard)
    await tap('newTree')
    const next=await phase('pick')
    assert.equal(next.lesson,'black')
    assert.equal(next.seed,1)
    await capture('next-storm')
    await cut([0,1,2])
    await tap('joHold')
    await cut([4])
    await cut([0])
    await reload(orchard)
    const taught=await phase('pick')
    assert.equal(taught.saved,1)
    assert.deepEqual(taught.fruitStock,[3,3])
    await capture('jo-catches-one')
    console.log('Dawn',notes,'second harvest',taught.fruitStock,
      'old case resolved first, 13 days late, one answer across two tabs.')
  }
  const cases={prior,trade,spare,lost,interrupted,stale,denied,blockedReads,dawn:dawnRun}
  for(const id of process.env.CASE?.split(',')||Object.keys(cases))await cases[id]()
}
