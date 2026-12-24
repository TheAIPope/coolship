import {test} from 'node:test'
import assert from 'node:assert/strict'
import {askNell,readFrost,playFrost,season,sealFrost,pickFrost,readFrostDawn,sceneView,newFrost,
  ready,forecast,band,limit,draft,samples,morningRun,nights} from './frost.js'
import {routes} from './frost-players.mjs'
const asJSON=g=>JSON.stringify(g)
const reload=g=>readFrost(asJSON(g))
const act=(g,actions)=>{
  for(const a of actions.split(' ')){
    const h=playFrost(g,a)
    assert.notStrictEqual(g,h,'unavailable '+a)
    assert.deepEqual(h,reload(h))
    g=h
  }
  return g
}
const shared='share right wait wait right wait rack partner wait wait wait rack'
const full='full right wait wait right wait wait wait wait rack'
const lost='share right wait wait wait'

test('First Frost lets Jules see how the wind changes before passing a watch',()=>{
  const first=newFrost(),both=act(first,'right')
  assert.equal(draft(first).gain,3)
  assert.equal(forecast(both),4)
  assert.deepEqual(both.history,[])
  assert(sceneView(first).steam>sceneView(both).steam)
  assert.deepEqual(act(both,'right'),first)
  assert(sceneView(act(first,'full')).fill>sceneView(first).fill)
  const open=act(first,'share right')
  const second=act(open,'wait')
  assert.equal(draft(second).wind,1)
  assert.deepEqual(act(second,'undo'),open)
  assert.strictEqual(playFrost(second,'rack'),second)
  assert.equal(second.cool,forecast(open))
  assert.equal(sealFrost(second,Date.now()),null)
})
test('Two distinct half-pans with an empty pan and fresh hot wort between them',()=>{
  const readyForOak=act(newFrost(),'share right wait wait right wait')
  assert(ready(readyForOak))
  const empty=act(readyForOak,'rack'),hot=act(empty,'partner')
  assert.equal(sceneView(empty).fill,0)
  assert.equal(hot.cool,0)
  assert.equal(hot.turn,3)
  assert.equal(hot.first,10)
  assert(sceneView(hot).fill>0&&sceneView(hot).heat>sceneView(readyForOak).heat)
  assert.deepEqual(act(hot,'undo undo'),readyForOak)
  const win=act(hot,'wait wait wait rack')
  assert(win.won)
  assert.equal(sceneView(win).fill,0)
  assert.strictEqual(playFrost(win,'undo'),win)
  assert.deepEqual(season(win),{own:1,share:1,done:1,won:false})
  assert.equal(askNell(win),null)
})
test('A gust on the later nights pins only the exposed shutter for one watch',()=>{
  const gust=act(newFrost(),'night2 full right')
  assert.equal(draft(gust).lock,'left')
  const pinned=act(gust,'wait')
  assert(!pinned.left&&pinned.right)
  assert.strictEqual(playFrost(pinned,'left'),pinned)
  assert.deepEqual(act(pinned,'undo'),gust)
  const clear=act(pinned,'wait left')
  assert(clear.left&&clear.right&&!clear.lock)
  assert.equal(reload({...pinned,left:true}),null)
})
test('Deliveries replace on a win, never on a retry or failure. Neither café can carry winter alone',()=>{
  let g=act(newFrost(),full)
  g=act(g,'retry '+lost)
  assert.equal(season(g).own,2)
  g=act(g,'retry '+shared)
  assert.equal(season(g).own,1)
  for(let i=1;i<6;i++){
    g=act(g,'next full')
    g=act(g,routes(g).steps.join(' '))
  }
  assert.equal(season(g).won,false)
  for(const seed of [3,2,1,5]){
    g=act(g,'night'+seed+' share')
    g=act(g,routes(g).steps.join(' '))
    assert.equal(season(g).won,[2,1].includes(seed))
  }
  assert.deepEqual(season(g),{own:7,share:5,done:6,won:false})
})
test('Ask Nell rewinds a watch that can still change the ending, including a lost first batch',()=>{
  const over=act(newFrost(),lost)
  const redo=askNell(over)
  assert.deepEqual(reload(redo),redo)
  assert.equal(redo.turn,2)
  assert.equal(redo.cool,8)
  assert(ready(act(redo,'wait')))
  const slow=act(newFrost(),'share left wait wait wait wait wait wait')
  const hint=askNell(slow)
  assert(hint.turn<5)
  assert.deepEqual(hint.history,slow.history.slice(0,hint.history.length))
  assert(act(act(hint,'wait'),routes(act(hint,'wait')).steps.join(' ')).won)
})
test('Nell never suggests a dead end, through both lengths of all six forecasts',()=>{
  let hints=0
  for(const seed of nights.keys())for(const bonus of [false,true])for(const plan of ['share','full']){
    const start=act(newFrost(undefined,seed,bonus),plan)
    for(const play of ['shut','open','one']){
      let g=start
      while(g.mode!=='finish'){
        if(g.mode==='handoff')g=playFrost(g,'partner')
        else if(ready(g))g=playFrost(g,'rack')
        else {
          if(play!=='one')for(const k of ['left','right'])if(g[k]!== (play==='open'))g=playFrost(g,k)
          g=playFrost(g,'wait')
        }
      }
      if(g.won)continue
      const h=askNell(g)
      if(seed===4&&!bonus&&plan==='share'){assert.equal(h,null);continue}
      hints++
      assert(h&&h.turn<g.turn&&h.plan===g.plan)
      assert.deepEqual(h.ledger,g.ledger)
      const next=act(h,'wait')
      assert(routes(next).n)
    }
  }
  assert(hints>30)
})
test('A spring morning can be missed, answered once, and used for a different outcome in Still water',()=>{
  const before=process.env.TZ
  process.env.TZ='America/New_York'
  try{
    const now=new Date(2027,2,13,21).getTime()
    const g=act(newFrost(),'night4 share right wait wait wait right wait rack partner right wait wait')
    assert(!g.won&&g.mode==='finish')
    assert.equal(g.first,11)
    assert.equal(band(g).low,8)
    const s=sealFrost(g,now)
    assert.equal(s.due,new Date(2027,2,14,5).getTime())
    assert.deepEqual(readFrostDawn(asJSON(s)),s)
    assert.equal(morningRun(s,g),null)
    assert.equal(s.due-now,7*3600000)
    assert.strictEqual(pickFrost(s,0,s.due-1),s)
    const {oak,answer,tastes}=samples(s)
    assert(tastes[answer].includes(oak.toLowerCase()))
    for(const i of [0,1]){
      const tagged=pickFrost(s,i,s.due+i*864000000)
      assert.equal(tagged.choice,i)
      assert.strictEqual(pickFrost(tagged,1-i,s.due+1728000000),tagged)
      assert.deepEqual(readFrostDawn(asJSON(tagged)),tagged)
      const more=morningRun(tagged,act(g,'night0 '+full))
      assert.equal(limit(more),7)
      assert.equal(more.seed,4)
      const win=act(more,'share right wait wait wait right wait rack partner right wait wait left wait rack')
      assert.deepEqual(season(win),{own:3,share:1,done:2,won:false})
      assert.equal(limit(act(win,'next')),6)
    }
  }finally{if(before)process.env.TZ=before;else delete process.env.TZ}
})
test('Malformed actions, ledger values and invalid chalk are rejected',()=>{
  const g=act(newFrost(),full)
  for(const p of [{cool:999},{history:[[1,'rack']]},{history:[[7,'wait']]},{ledger:[]},{turn:-1},
    {seed:6},{won:false},{origin:{...g.origin,name:'<div>'}},{history:[...g.history,[1,'wait']]}])
    assert.equal(reload({...g,...p}),null)
  const s=sealFrost(g,Date.now())
  for(const p of [{due:s.sealed},{choice:4},{run:newFrost()}])assert.equal(readFrostDawn(asJSON({...s,...p})),null)
})
test('The family cask keeps its older oak note against changing samples for all six nights',()=>{
  for(const number of [17,24,31]){
    const family=newFrost().origin
    const notes=nights.map((_,seed)=>samples({sealed:1000,run:newFrost({...family,number},seed)}))
    for(const {answer,oak,tastes} of notes){
      assert.equal(oak,notes[0].oak)
      assert(tastes[answer].includes(oak.toLowerCase()))
      assert(!tastes[1-answer].includes(oak.toLowerCase()))
    }
    assert.equal(new Set(notes.map(note=>note.tastes[1-note.answer])).size,5)
  }
  assert(sceneView(newFrost(undefined,0,false,['share','share','share','full','full','full'])).signed)
  assert(!sceneView(newFrost()).signed)
})
