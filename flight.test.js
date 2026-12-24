import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, brew, drain, harvest, newGame, restore } from './sim.js'
import { answerFlight, flight, flightQuestion, flightStatus, guess } from './flight.js'

test('a seasonal flight uses current beer with no stock changes, and one payment survives reload',()=>{
  const s=newGame(123)
  const copy=structuredClone(s)
  const q=flightQuestion(s)
  assert.equal(q.glasses.length,3)
  assert.equal(new Set(q.glasses.map(g=>g.id)).size,3)
  assert.deepEqual(q,flightQuestion(restore(JSON.parse(JSON.stringify(s)))))
  assert.deepEqual(copy,s)
  for(const glass of q.glasses) assert.deepEqual(glass.profile,s.barrels[glass.id-1].profile)
  for(const bad of [-1,3,NaN,1.5,null]) assert.throws(()=>answerFlight(s,bad))
  assert.deepEqual(copy,s)
  answerFlight(s,q.answer)
  assert.equal(s.flight.prize,35)
  assert.deepEqual(copy.barrels,s.barrels)
  assert.equal(s.log.length,copy.log.length+1)
  assert.equal(s.cash,copy.cash+35)
  const saved=restore(JSON.parse(JSON.stringify(s)))
  assert.throws(()=>answerFlight(saved,q.answer))
  assert.deepEqual(saved,s)
})

test('new fills sit out, two-glass games work and the reveal stays after a cask is drained',()=>{
  const s=newGame(1919)
  drain(s,1)
  drain(s,3)
  brew(s,[5,6],0)
  const q=flightQuestion(s)
  assert.deepEqual(q.glasses.map(g=>g.id).sort(),[2,4])
  const previous=s.cash
  answerFlight(s,1-q.answer)
  assert.equal(s.cash,previous)
  assert.equal(s.flight.streak,0)
  assert.throws(()=>answerFlight(s,q.answer))
  for(const id of [2,4])drain(s,id)
  assert.equal(flightQuestion(s),null)
  assert.match(flightStatus(s),/answer/)
  advance(s)
  assert.equal(flightQuestion(s).glasses.length,2)
  drain(s,5)
  assert.equal(flightQuestion(s),null)
  assert.throws(()=>answerFlight(s,0))
  assert.match(flightStatus(s),/two casks/)
})

test('the displayed clue always has one answer, even with ties and changing fruit',()=>{
  const modes=new Set()
  for(let seed=0;seed<40;seed++) {
    const s=newGame(seed)
    brew(s,[5,6],seed%3)
    for(let turn=0;turn<28;turn++){
      if(turn===2)harvest(s,1)
      const q=flightQuestion(s)
      if(q){
        const all=q.glasses.map((_,i)=>i)
        const extreme=(indices,axis,phrase)=>{
          const nums=indices.map(i=>q.glasses[i].profile[axis])
          const fn=/least|less|softest/.test(phrase)?Math.min:Math.max
          const found=indices.filter((_,i)=>nums[i]===fn(...nums))
          assert.equal(found.length,1)
          return found[0]
        }
        const [first,second]=q.note.split(/ and the one|\. Of the/)
        const i=extreme(all,q.axes[0],first)
        const rest=all.filter(index=>i!==index)
        const exclude=first.startsWith('Rule out')
        const expected=!second?i:exclude?
          rest.find(idx=>idx!==extreme(all,q.axes[1],second)):extreme(rest,q.axes[1],second)
        assert.equal(q.answer,expected,q.note)
        modes.add(!second?'simple':exclude?'exclude':'compare')
        answerFlight(s,expected)
        assert.equal(s.flight.prize,Math.min(55,30+s.flight.streak*5))
      }
      advance(s)
    }
  }
  assert.equal(modes.size,3)
})

test('identical glasses cannot force a guess, even when just one point separates a fourth pour',()=>{
  const s=newGame(548)
  for(const b of s.barrels)b.profile.fill(50)
  assert.equal(flightQuestion(s),null)
  assert.throws(()=>answerFlight(s,1))
  s.barrels[3].profile[5]=51
  const q=flightQuestion(s)
  assert.equal(q.glasses[q.answer].id,4)
  assert.match(q.note,/driest/)
})

test('the modal reveals labels and commits one answer via the shared actions',()=>{
  const s=newGame(175)
  const q=flightQuestion(s)
  const target=q.glasses[q.answer].id
  s.barrels[target-1].name='<Wren>'
  let view, saved=0, sound=''
  const ui={
    esc:t=>t.replaceAll('<','&lt;'), commit:()=>saved++,play:cue=>sound=cue,
    show:(title,html)=>view=html, act:(action,label)=>label,foot:(...buttons)=>buttons.join('')
  }
  flight(s,ui)
  assert.match(view,/&lt;Wren/)
  assert.equal(view.match(/data-a="guess:/g).length,3)
  guess(s,q.answer,ui)
  assert.equal(saved,1)
  assert.equal(sound,'release')
  assert.doesNotMatch(view,/data-a="guess:/)
  assert.match(view,/Fr 35/)
  assert.doesNotMatch(view,/<Wren>/)
  assert.match(flightStatus(s),/Won Fr 35/)
  advance(s)
  assert.match(flightStatus(s),/Fr 40/)
  answerFlight(s,(flightQuestion(s).answer+1)%3)
  assert.equal(s.flight.streak,0)
  assert.equal(s.flight.wins,1)
  assert.equal(s.flight.played,2)
})
