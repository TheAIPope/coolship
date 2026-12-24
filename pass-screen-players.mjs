// Play by reading only on-screen cask labels, guest requests and serve button.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const path=process.env.BUILD||'dist',N=Number(process.env.NUM||12)
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
const site='https://coolship.test/'
const who=['Taste in rack order','Recall last winter','Ask about changes']
async function player(k){
 const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url())
   return u.origin!==site.slice(0,-1)?r.abort():r.fulfill({path:path+'/'+(u.pathname.slice(1)||'index.html')})
 })
 const p=await ctx.newPage()
 await p.goto(site+'#pass-it-on')
 const game=p.locator('#pass-game[open]')
 await game.waitFor()
 const tap=id=>game.locator('[data-pass="'+id+'"]').tap({timeout:3000})
 const labels=()=>game.evaluate(d=>[...d.querySelectorAll('.po-cask')].map((el,i)=>{
   const text=el.ariaLabel
   return {i,number:+text.slice(1,3),note:text.match(/Pear|Oak|Hay/)?.[0],spent:text.includes('Served')}
 }))
 const on=id=>game.locator('[data-pass="'+id+'"]').isVisible()
 let win=0,saved=0,attempts=0,perfect=0
 const bonus={played:0,won:0,perfect:0,attempts:0}
 for(let r=0;r<N;r++){
  if(r)await tap('next')
  const seen={},history=[],fresh={},missed=new Set()
  function remember(casks){for(const x of casks)if(x.note)seen[x.number]=fresh[x.number]=x.note}
  const initial=await labels()
  if(k)for(const x of initial)seen[x.number]=x.note
  await tap('c2')
  await tap('key')
  if(k===2)await tap('hint')
  const [[A,B],[_,C]]=await game.locator('.po-orders b').evaluateAll(els=>els.map(el=>el.textContent.split(' + ')))
  assert.equal(_,B)
  let served={Adèle:false,Victor:false},pairs=0
  while(await game.getAttribute('data-phase')==='hunt'&&pairs<4){
    const order=(await labels()).filter(x=>!x.spent)
    remember(order)
    const options=()=>[
      ...(served.Adèle?[]:[[A,C],[C,A]]),
      ...(served.Victor?[]:[[B,C],[C,B]])
    ]
    const fit=(x,n,notes)=>!notes[x.number]||notes[x.number]===n
    const pairId=(x,y)=>[x.number,y.number].sort().join('-')
    const allowed=(x,y)=>x!==y&&x.number!==3&&y.number!==3
    function top(remaining){
      return remaining.filter(([x,y])=>allowed(x,y)).sort(([x,y],[a,b])=>
        Number(!!seen[a.number])+Number(!!seen[b.number])-Number(!!seen[x.number])-Number(!!seen[y.number]))[0]
    }
    function choose(focus){
      const perms=(focus?[focus]:order).flatMap(x=>order.map(y=>[x,y]))
      const unexplored=perms.filter(([x,y])=>!missed.has(pairId(x,y)))
      const ranked=notes=>top(unexplored.filter(([x,y])=>options().some(([f,t])=>fit(x,f,notes)&&fit(y,t,notes))))
      return ranked(seen)||ranked(fresh)||top(unexplored)||top(perms)
    }
    let [x]=choose()
    await tap('c'+x.i)
    remember(await labels())
    let [,y]=choose(x)
    await tap('c'+y.i)
    remember(await labels())
    pairs++
    let guest=''
    if(await on('serve')){
      guest=(await game.locator('[data-pass="serve"]').innerText()).trim().split(' ').at(-1)
      if([seen[x.number],seen[y.number]].includes(B)&&guest==='Adèle')guest=''
      if(guest)served[guest]=true
    }
    if(!guest)missed.add(pairId(x,y))
    history.push(x.number+' '+y.number+' '+(guest||'-'))
    await tap(guest?'serve':'again')
  }
  assert.equal(await game.getAttribute('data-phase'),'result')
  if(served.Adèle&&served.Victor){
    win++
    if(pairs===2)perfect++
    if((await labels()).some(x=>x.number===3&&!x.spent))saved++
  }
  attempts+=pairs
  if(r<2||!served.Adèle||!served.Victor)console.log(k,r,history.join(', '))
  if(await on('birthday')){
    bonus.played++
    await tap('birthday')
    const clues={},seen=new Set()
    const winter=async()=>{
      const data=await labels()
      data.filter(x=>x.note).forEach(x=>{clues[x.number]=x.note})
      return data.filter(x=>!x.spent)
    }
    if(k)await winter()
    await tap('c2')
    await tap('key')
    if(k===2&&await on('hint'))await tap('hint')
    let waiting=true,met=false,pairs=0
    while(await game.getAttribute('data-phase')==='hunt'&&pairs<3){
      const list=await winter()
      const leader=waiting?list.find(x=>x.number===3):list.find(x=>clues[x.number]===B)||list.find(x=>!clues[x.number])||list[0]
      await tap('c'+leader.i)
      const all=(await winter()).filter(x=>x.number!==leader.number)
      const note=waiting?A:clues[leader.number]===C?B:C
      const other=all.filter(x=>!seen.has(x.number))
      const match=other.find(x=>clues[x.number]===note)||other.find(x=>!clues[x.number])||other[0]||all[0]
      await tap('c'+match.i)
      await winter()
      if(await on('serve')){
        await tap('serve')
        met=!waiting
        waiting=false
        seen.clear()
      }else{
        seen.add(match.number)
        await tap('again')
      }
      pairs++
    }
    if(met){bonus.won++;if(pairs===2)bonus.perfect++}
    bonus.attempts+=pairs
  }
 }
 await ctx.close()
 console.log(who[k],{N,win,saved,perfect,attempts},bonus)
}
try{await Promise.all(who.map((_,i)=>player(i)))}finally{await browser.close()}
