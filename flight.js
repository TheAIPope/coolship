import {seasons} from './sim.js'
import {gain} from './house.js'

// The clues compare actual cask traits in sim.traits order. The glasses show the
// same numbers the player sees when drawing a sample or making a trial blend.
const senses = [
  ['Tang', 'tartest sip', 'softest tang', 'more tang', 'less tang', 'Think of biting into a green apple. That little pucker is acidity.'],
  ['Funk', 'most funk', 'least funk', 'more funk', 'less funk', 'Old hay and leather are two aromas blenders call funk.'],
  ['Fruit', 'most fruit', 'least fruit', 'more fruit', 'less fruit', 'A lambic can smell of ripe pear even if it never touched fruit.'],
  ['Oak', 'most oak', 'least oak', 'more oak', 'less oak', 'Look for wood in the finish, like the grip of strong tea.'],
  ['Sweet', 'sweetest sip', 'least sweet sip', 'more sweetness', 'less sweetness', 'A honeyed note can soften the bite of a tart cask.'],
  ['Dry', 'driest finish', 'least dry finish', 'a drier finish', 'a less dry finish', 'A dry finish leaves very little sweetness behind.'],
  ['Depth', 'most depth', 'least depth', 'more depth', 'less depth', 'A layered beer keeps changing after the first sip.'],
]
const reminders = [
  'Think of a twist of lemon.', 'Think of hay in a warm barn.', 'Remember the scent of the orchard?',
  'Look for the taste of wood.', 'Think of honey on bread.', 'Notice what lingers after you swallow.',
  'Count the flavours as they unfold.'
]
const fmt = n => String(n).padStart(2,'0')
const letter = n => 'ABC'[n]
const when = turn => seasons[turn%4]+' '+(1900+Math.floor(turn/4))
const ready = b => b.liters > 0 && b.age > 0
const fee = s => 35 + Math.min(4,s.flight?.streak || 0)*5

function shuffled(items, key) {
  const out = [...items]
  for (let i=out.length-1;i>0;i--) {
    key = (Math.imul(key,1664525)+1013904223) >>> 0
    const j = Math.floor(key / 4294967296 * (i+1))
    ;[out[i],out[j]] = [out[j],out[i]]
  }
  return out
}

function contrast(glasses,indices,axis,high) {
  const value = i => glasses[i].profile[axis]
  const ranked = [...indices].sort((a,b)=>(high?1:-1)*(value(b)-value(a)))
  return {index:ranked[0],gap:Math.abs(value(ranked[0])-value(ranked[1]))}
}

// Prefer an obvious contrast. Only use fine distinctions when all pours are
// very similar. Two-part clues can only be drawn when both steps are unique.
export function flightQuestion(s) {
  const key = (Math.imul(s.turn+1,0x9e3779b9) ^ s.seed)
  const stock = shuffled(s.barrels.filter(ready), key)
  if(stock.length<2)return null
  const lineup = stock.slice(0,3)
  const differs = b => b.profile.some((v,i)=>v!==lineup[0].profile[i])
  if(!lineup.some(differs)) {
    if(!stock.some(differs))return null
    lineup[1] = stock.find(differs)
  }
  const glasses = lineup.map(({id,name,age,fruit,profile})=>({id,name,age,fruit,profile:[...profile]}))
  const all = glasses.map((_,i)=>i)
  const axes = shuffled(senses.flatMap((_,i)=>[2*i,2*i+1]), key ^ 0x9569282d)
  const double = glasses.length===3 && s.flight?.streak>0
  for(const minGap of [12,5,1]) {
    for(const x of axes) {
      const a=x>>1, low=x%2
      const first=contrast(glasses,all,a,!low)
      if(first.gap<minGap)continue
      const remaining=all.filter(i=>i!==first.index)
      const extremum=senses[a][1+low]
      for(const y of axes) {
        const b=y>>1, less=y%2
        if(a===b)continue
        if(!double || minGap===1) {
          return {glasses, axes:[a,b],answer:first.index,fee:fee(s),
            note:reminders[a]+' Mine had the '+extremum+'.',tip:senses[a][5]}
        }
        const second=contrast(glasses,remaining,b,!less)
        if(second.gap<minGap)continue
        const step=s.flight.streak%2===1
        // Alternate between elimination and finding the only glass that
        // meets two constraints. Never ask for two extremes in the same pour.
        if(!step) {
          const other=contrast(glasses,all,b,!less)
          if(other.gap<minGap || other.index===first.index)continue
          return {glasses,axes:[a,b],answer:remaining.find(i=>i!==other.index),fee:fee(s),
            note:'Rule out the glass with the '+extremum+' and the one with the '+senses[b][1+less]+'. Mine is the one left.',
            tip:senses[b][5]}
        }
        return {glasses,axes:[a,b],answer:second.index,fee:fee(s),
          note:'Set aside the glass with the '+extremum+'. Of the other two, mine had '+senses[b][3+less]+'.',
          tip:senses[b][5]}
      }
    }
  }
  return null
}

export function answerFlight(s,index) {
  if(s.flight?.turn===s.turn)throw new Error('One tasting per season.')
  const q = flightQuestion(s)
  if(!Number.isInteger(index) || !q?.glasses[index])throw new Error('Choose a glass in this flight.')
  const won = index===q.answer
  const prize = won?q.fee:0
  const streak = won?(s.flight?.streak||0)+1:0
  s.flight = {...q, turn:s.turn, index, prize, streak,
    played:(s.flight?.played||0)+1, wins:(s.flight?.wins||0)+Number(won)}
  s.cash += prize
  const target = '#'+fmt(q.glasses[q.answer].id)
  if(s.house)gain(s,'blind',won?2:1,won?'Picked out '+target+' blind.':'Missed '+target+' in the blind tasting.')
  s.log.unshift(when(s.turn)+' · '+(won?'Recognized '+target+' in the café’s blind tasting. Won Fr '+prize+'.'
    :'The café hid '+target+' in glass '+letter(q.answer)+'. I picked '+letter(index)+'.'))
  return s.flight
}

function unavailable(s) {
  return s.barrels.filter(ready).length<2 ? 'You need two casks aged at least one season.'
    : 'These glasses taste alike. Try again next season.'
}

export function flightStatus(s) {
  if(s.flight?.turn===s.turn)return s.flight.prize?
    'Won Fr '+s.flight.prize+' · '+s.flight.streak+' in a row':'See this season’s answer'
  if(!flightQuestion(s))return unavailable(s)
  return 'Café prize · Fr '+fee(s)+' this season'
}

// A short faceted tasting tumbler. Still cask samples have a meniscus and a
// few flecks around the rim. The red harvests colour the entire pour.
function tumbler(b,i) {
  const [shadow,body,glow] = /cherries|raspberries/i.test(b.fruit) ? ['#370712','#a1212c','#ff9672']
    : /plums/i.test(b.fruit) ? ['#481610','#bc5121','#ffd07b']
    : b.age>10 || b.profile[3]>45 ? ['#361209','#a8540d','#ffc54e']
    : b.age>5 ? ['#462006','#c67810','#ffdb6a'] : ['#60350e','#d89c19','#ffeb93']
  const id = 'fl-'+i
  return `<svg viewBox="0 0 110 126" aria-hidden="true" class="flight-cup">
    <defs>
      <linearGradient id="${id}-glass">
        <stop stop-color="#fff3d0" stop-opacity=".56"/><stop offset=".045" stop-color="#2f241d" stop-opacity=".42"/>
        <stop offset=".10" stop-color="#f0dcc0" stop-opacity=".32"/><stop offset=".24" stop-color="#bfad90" stop-opacity=".09"/>
        <stop offset=".58" stop-color="#302925" stop-opacity=".17"/><stop offset=".81" stop-color="#b1a287" stop-opacity=".2"/>
        <stop offset=".92" stop-color="#281f15" stop-opacity=".67"/><stop offset="1" stop-color="#f3e5ce" stop-opacity=".6"/>
      </linearGradient>
      <radialGradient id="${id}-pour" cx=".38" cy=".86" r=".8">
        <stop stop-color="${glow}"/><stop offset=".52" stop-color="${body}"/><stop offset="1" stop-color="${shadow}"/>
      </radialGradient>
      <linearGradient id="${id}-head" x2="0" y2="1">
        <stop stop-color="${body}"/><stop offset=".68" stop-color="${shadow}"/><stop offset="1" stop-color="${body}"/>
      </linearGradient>
      <radialGradient id="${id}-shadow">
        <stop stop-color="#090400"/><stop offset="1" stop-color="#090400" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="55" cy="111" rx="54" ry="14" fill="url(#${id}-shadow)"/>
    <path d="M12 14a43 8 0 0 1 86 0L86 108a31 9 0 0 1-62 0Z" fill="url(#${id}-glass)" stroke="#fff1d6" stroke-opacity=".59" stroke-width=".9"/>
    <ellipse cx="55" cy="14" rx="43" ry="8" stroke="#fff0d6" stroke-width="1"/>
    <ellipse cx="55" cy="14" rx="41.5" ry="6.6" stroke="#d7c7a6" stroke-width=".6" opacity=".5"/>
    <path d="M18 41L26 98a29 8 0 0 0 58 0L92 41Z" fill="url(#${id}-pour)"/>
    <ellipse cx="55" cy="41" rx="37" ry="6.6" fill="url(#${id}-head)" stroke="${glow}" stroke-width=".8"/>
    <path d="M21 42Q24 46 47 47M30 36.6Q54 33 77 36" stroke="#fff9da" stroke-opacity=".7" stroke-width=".7"/>
    <path d="M39 47h1m3 0h1m27-.4h.6m1-.3h1m2 0h.3m5-1.3h1" stroke="#ffebc9" stroke-width="1.3" opacity=".65"/>
    <path d="M18 41L26 98q2 3 7 4l-7-57zM72 47l-3 57 8-2 4-57z" fill="${shadow}" opacity=".48"/>
    <path d="M15 17l4 2 10 88-3-2zM80 20l8-2-10 86-5 2z" fill="#fffce4" opacity=".26"/>
    <path d="M25 23l6 1 2.6 25-5-2zM29 51l5 .8 3.5 37-4.2-3.5z" fill="#fff4d7" opacity=".35"/>
    <path d="M18 17l8 68m5-60 2 15m53-17-3 26m9-32-4 22M25 106q4 5 15 6m20 2q18-1 23-6" stroke="#fff8df" stroke-width="1.3" opacity=".83"/>
    <path d="M36 61l4 3 3 39-4-1zM49 63l8-3-2 43h-5zM65 60l7 2-3 40-6 1z" fill="#ffeda3" opacity=".15"/>
    <path d="M45 65l-5-4 3 40 4 2zM61 61l-3 3-1 40 3-1zM75 61l-3 5-2 36 3-1z" fill="${shadow}" opacity=".23"/>
    <path d="M27 98q4 8 28 8t28-8l-1 9q-8 6-27 6t-27-6z" fill="url(#${id}-glass)"/>
    <path d="M32 102q18 8 44 1M37 114q15 3 34 0" stroke="${glow}" stroke-width="1.2" opacity=".85"/>
    <path d="M25 8q14-2 25-2M59 22q22-1 29-3M30 103l3 5m5-2 2 4m27-3-1 3m10-5-2 3" stroke="#fff6db" stroke-width="1.5"/>
  </svg>`
}

function card(q,i,done) {
  const b=q.glasses[i]
  const result=!done?'':i===q.answer?'right':i===q.index?'miss':''
  const tag=done?'div':'button'
  const action=done?'':`data-a="guess:${i}"`
  return `<${tag} ${action} class="flight-place ${result}" style="--seat:${i}">
    ${tumbler(b,i)}
    <span class="flight-letter">${letter(i)}${done?' · #'+fmt(b.id):''}</span>
    ${q.axes.map(axis=>`<span class="flight-reading"><span>${senses[axis][0]}</span> <b>${b.profile[axis]}</b></span>
      <span class="flight-bar"><i style="width:${b.profile[axis]}%"></i></span>`).join('')}
    ${result?'<strong>'+(result==='right'?(q.prize?'Correct':'Answer'):'Your pick')+'</strong>':''}
  </${tag}>`
}

export function flight(s,ui) {
  const {show,act,foot,esc} = ui
  const options={art:'blend',back:'cellar'}
  const done = s.flight?.turn===s.turn
  const q = done?s.flight:flightQuestion(s)
  if(!q)return show('Blind tasting','<p>'+unavailable(s)+'</p>'+foot(act('cellar','See the cellar','gold')),options)
  const b=q.glasses[q.answer]
  const tally=s.flight
  const target='barrel '+fmt(b.id)+(b.name?' · '+esc(b.name):'')
  const title = done?(q.prize?'Right on the nose!':'It was glass '+letter(q.answer)+'.'):'Find the pour from '+target
  show('Blind tasting',`
    <div class="flight-heading"><small>Village café · ${when(s.turn)}</small><small>${tally?.streak?tally.streak+' in a row':''}</small></div>
    <h2 aria-live="polite">${title}</h2>
    <blockquote class="flight-note">${q.note}</blockquote>
    <div class="flight-tray ${done?'revealed':''}">
      ${q.glasses.map((_,i)=>card(q,i,done)).join('')}
    </div>
    ${done?`
      <p class="flight-payoff"><b>${q.prize?'You won Fr '+q.prize+'. ':''}</b>Glass ${letter(q.answer)} came from ${target}.</p>
      <p>${q.tip}</p>
      <small>${tally.wins} of ${tally.played} correct · Next tasting in ${when(s.turn+1)}</small>
      ${foot(act('cellar','Cellar'),act('cask:'+b.id,'Barrel '+fmt(b.id),'gold'))}`:
    `<p>Tap a glass to choose it. Higher numbers mean a stronger note.</p>
      <div class="flight-heading"><small>One guess this season</small><b>Prize · Fr ${q.fee}</b></div>`}
  `,options)
}

export function guess(s,index,ui) {
  const result=answerFlight(s,index)
  ui.commit()
  flight(s,ui)
  ui.play(result.prize?'release':'open')
}
