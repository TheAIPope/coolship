import test from 'node:test'
import assert from 'node:assert/strict'
import {demoBottle} from './pair-table.js'
import {pairOptions,startPair} from './night-pair.js'
import {bookKey,readBook,storeBook,drawDawn,nextDawn,seal,familyReply} from './night-watch.js'
import {invite,backGlass,validLesson,lessonLetter} from './mentor.js'

const evening=+new Date(2026,11,19,22)
const copy=v=>JSON.parse(JSON.stringify(v))
function cellar(){
  const data=new Map()
  const db={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  assert.ok(storeBook(db,readBook(db),demoBottle()))
  return db
}
function plan(db,person,time){
  const book=readBook(db),original=book.shelf[0]
  const w=startPair(original,pairOptions(original)[0],time)
  assert.ok(invite(w,original,person,book.family))
  assert.ok(backGlass(w,'new',time))
  assert.ok(validLesson(w))
  assert.ok(storeBook(db,book,w))
  return w
}
function bottle(db,person,time,name,favorite='new'){
  plan(db,person,time)
  const book=readBook(db),w=book.active
  const due=w.waiting.due
  assert.ok(drawDawn(w,due))
  w.favorite=favorite
  assert.ok(seal(w,name,due))
  assert.ok(storeBook(db,book,w))
  return readBook(db).shelf[0]
}

test('A prediction survives a late return and learns only once when the bottle is sealed',()=>{
  const db=cellar(),w=plan(db,0,evening)
  const original=readBook(db),morning=readBook(db)
  assert.deepEqual(morning.active.lesson,copy(w.lesson))
  assert.equal(morning.family,undefined)
  const due=w.waiting.due
  assert.equal(backGlass(morning.active,'old',due),false)
  assert.equal(drawDawn(morning.active,due-1),false)
  const late=due+7*86400000
  assert.ok(drawDawn(morning.active,late))
  morning.active.favorite='old'
  assert.ok(storeBook(db,morning,morning.active))
  const tasted=readBook(db)
  assert.equal(tasted.family,undefined)
  assert.ok(validLesson(tasted.active))
  assert.ok(seal(tasted.active,'Snowfall',late))
  assert.ok(storeBook(db,tasted,tasted.active))
  const sealed=readBook(db),kept=sealed.shelf[0]
  assert.equal(sealed.family[0].label,w.pair.label)
  assert.equal(sealed.family[0].count,1)
  assert.deepEqual(sealed.shelf[1],original.shelf[0])
  assert.equal(storeBook(db,original,original.active),null)
  assert.equal(storeBook(db,sealed,kept),null)
  assert.deepEqual(readBook(db),sealed)
  const letter=nextDawn(late)
  assert.deepEqual(familyReply(kept,letter-1),{person:0,due:letter})
  assert.deepEqual(familyReply(kept,letter),{...lessonLetter(kept),due:letter})
})

test('Changing partners keeps their memories separate across other bottles and shelf eviction',()=>{
  const db=cellar()
  const first=bottle(db,2,evening,'Winter pear')
  const marie=readBook(db).family[2]
  assert.equal(marie.label,first.label)
  const second=bottle(db,1,first.sealed,'Abbey lane','old')
  const pair=readBook(db).family
  assert.deepEqual(pair[2],marie)
  assert.equal(pair[1].label,first.label)
  assert.equal(pair[0],undefined)
  const third=bottle(db,2,second.sealed,'Sunday lunch')
  const family=readBook(db).family
  assert.equal(family[2].count,2)
  assert.equal(family[2].label,third.label)
  assert.deepEqual(family[1],pair[1])
  const plain=demoBottle()
  for(let i=0;i<48;i++){
    const started=third.sealed+i*4*86400000
    assert.ok(storeBook(db,readBook(db),{...plain,started,sealed:started+3*86400000}))
  }
  const book=readBook(db)
  assert.equal(book.shelf.length,48)
  assert.ok(book.shelf.every(w=>!w.lesson))
  assert.deepEqual(book.family,family)
})

test('A lost wager changes only that relative’s hunch on a later repeat of the same experiment',()=>{
  const db=cellar(),original=readBook(db).shelf[0]
  const change=pairOptions(original).find(o=>o.stage===1)
  const first=startPair(original,change,evening)
  assert.ok(invite(first,original,2))
  assert.equal(first.lesson.guest,'new')
  assert.ok(backGlass(first,'old',evening))
  const due=first.waiting.due
  assert.ok(drawDawn(first,due))
  // The fruitier glass and the glass we choose to serve can differ.
  first.favorite='new'
  assert.ok(seal(first,'A plainer Sunday',due))
  assert.ok(storeBook(db,readBook(db),first))
  const {family}=readBook(db)
  assert.equal(family[2].taught,true)
  const repeat=startPair(original,change,due)
  assert.ok(invite(repeat,original,2,family))
  assert.equal(repeat.lesson.guest,'old')
  assert.equal(repeat.lesson.memory.label,first.label)
  const saved=copy(repeat.lesson)
  assert.ok(invite(repeat,original,0,family))
  assert.equal(repeat.lesson.memory,undefined)
  assert.ok(invite(repeat,original,2,family))
  assert.deepEqual(repeat.lesson,saved)
  assert.deepEqual(readBook(db).family,family)
})

test('A failed write leaves both the lesson and the bottle available for one clean retry',()=>{
  const db=cellar()
  plan(db,1,evening)
  const book=readBook(db),before=copy(book),w=book.active
  const due=w.waiting.due
  assert.ok(drawDawn(w,due))
  w.favorite='new'
  assert.ok(seal(w,'Last shelf',due))
  const full={...db,setItem(){throw new Error('No room')}}
  assert.throws(()=>storeBook(full,book,w),/No room/)
  assert.deepEqual(readBook(db),before)
  assert.ok(storeBook(db,book,w))
  assert.equal(readBook(db).family[1].count,1)
  assert.equal(readBook(db).shelf.length,2)
})

test('Broken optional lessons and family data do not cost beer or another person’s memory',()=>{
  const db=cellar()
  const first=bottle(db,2,evening,'Pear snow')
  plan(db,0,first.sealed)
  const saved=readBook(db)
  const {lesson:before,...active}=saved.active
  const {lesson:after,...bottleOnly}=saved.shelf[0]
  assert.ok(before&&after)
  for(const bad of [null,19,'oops',{},[],{person:17}]){
    const broken=copy(saved)
    broken.active.lesson=bad
    broken.shelf[0].lesson=bad
    broken.family[1]=bad
    db.setItem(bookKey,JSON.stringify(broken))
    const book=readBook(db)
    assert.deepEqual(book.active,active)
    assert.deepEqual(book.shelf[0],bottleOnly)
    assert.deepEqual(book.family,saved.family)
    assert.equal(book.count,saved.count)
  }
})

test('Previewing a relative without backing a glass leaves no wager or family record',()=>{
  const db=cellar(),book=readBook(db),b=book.shelf[0]
  const w=startPair(b,pairOptions(b)[0],evening)
  assert.ok(invite(w,b,0))
  assert.equal(w.lesson.player,null)
  const next=storeBook(db,book,w)
  assert.ok(w.lesson,'Saving mutated the local draft')
  assert.equal(next.active.lesson,undefined)
  assert.equal(JSON.parse(db.getItem(bookKey)).active.lesson,undefined)
  const saved=copy(next)
  saved.active.lesson=w.lesson
  db.setItem(bookKey,JSON.stringify(saved))
  assert.deepEqual(readBook(db),copy(next))
  const due=w.waiting.due
  assert.ok(drawDawn(w,due))
  assert.ok(seal(w,'Old friend',due))
  const archived=storeBook(db,next,w)
  assert.equal(archived.shelf[0].lesson,undefined)
  assert.equal(archived.family,undefined)
  const old=copy(archived)
  old.shelf[0].lesson=w.lesson
  db.setItem(bookKey,JSON.stringify(old))
  assert.deepEqual(readBook(db),copy(archived))
  assert.deepEqual(familyReply(w,nextDawn(due)),familyReply(archived.shelf[0],nextDawn(due)))
})

test('A pre-lesson comparison survives without a new field or a retroactive letter',()=>{
  const db=cellar(),book=readBook(db)
  const old=book.shelf[0]
  delete old.origin
  old.reveals=[]
  const w=startPair(old,pairOptions(old)[0],evening)
  const prior=copy({...book,active:w})
  db.setItem(bookKey,JSON.stringify(prior))
  const resumed=readBook(db)
  assert.deepEqual(resumed,prior)
  const due=resumed.active.waiting.due
  assert.ok(drawDawn(resumed.active,due))
  assert.ok(seal(resumed.active,'Early winter',due))
  assert.ok(storeBook(db,resumed,resumed.active))
  const current=readBook(db)
  assert.equal(current.family,undefined)
  assert.equal(current.shelf[0].lesson,undefined)
  assert.deepEqual(current.shelf[1],old)
  assert.ok(familyReply(current.shelf[0],nextDawn(due)).memory)
})
