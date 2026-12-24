import {effect,identity} from './cooper.js'
import {guard} from './bequests.js'
import {household, passKeys, who, short, assignSeason, listen, gain, brewCost, fruitCost, premium, trained, glassKey} from './house.js'
import {complete} from './estate.js'
// A fictional flavor model. Each fill has a shared vintage and a private arc.
// All randomness after the first seed is keyed so tasting can't reroll a cask.
export const seasons = ['Winter', 'Spring', 'Summer', 'Autumn']
export const traits = ['Acidity', 'Funk', 'Fruit', 'Oak', 'Sweetness', 'Dryness', 'Complexity']
export const overhead = 110
export const brews = [
  { name: 'Meadow Gold', cost: 240, description: 'Soft, bright and fruity. A gentle counterpoint to older oak.' },
  { name: 'Old Rafters', cost: 300, description: 'Earthy and dry. Give it time to find its depth.' },
  { name: 'Wild Moon', cost: 360, description: 'A restless vintage. The biggest surprises, for better or worse.' },
  { name: 'Lucie’s Vigil', cost: 330, description: 'Our lost house brew. Pear, a thread of hay and a long, dry finish.' },
]
export const houseBrews=s=>complete(s)?brews:brews.slice(0,3)
const casks = [
  ['French oak', 'White wine',   [2, -4,  7, -4,  1,  0,  0]],
  ['Slavonian oak', 'Old ale',   [1,  4,  0, -3,  0,  3,  2]],
  ['French oak', 'Red wine',     [2,  1,  2,  8, -2,  3,  5]],
  ['Flemish oak', 'Brown ale',   [0,  6, -3,  1,  2, -1,  1]],
  ['American oak', 'Fortified wine',    [0, -2,  1, 10,  6, -4,  3]],
  ['Limousin oak', 'Orchard cider', [6,  1,  8, -6,  0,  2, -2]],
]
const harvests = [
  { name: 'Sour cherries', style: 'Kriek', cost: 160, effect: [9, -5, 31, -6, 10, -5, 6] },
  { name: 'Golden plums', style: 'Plum lambic', cost: 120, effect: [-5, -2, 23, -3, 16, -9, 5] },
  { name: 'Wild raspberries', style: 'Framboise', cost: 190, effect: [5, -8, 40, -7, 12, -6, 4] },
  { name: 'Orchard pears', style: 'Pear lambic', cost: 100, effect: [-4, -7, 18, -5, 9, -1, 3] },
]
const skies = [
  ['Clear frost', 'Soft snow', 'North wind'],
  ['First bloom', 'Gentle rain', 'Morning mist'],
  ['Golden sun', 'Dry heat', 'Thunderclouds'],
  ['Early frost', 'Amber haze', 'Long rain'],
]
const clamp = n => Math.min(100, Math.max(0, Math.round(n)))
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t))
const date = turn => `${seasons[(turn % 4 + 4) % 4]} ${1900 + Math.floor(turn / 4)}`
const stamp = s => date(s.turn)
const money = n => 'Fr ' + n.toLocaleString('en-US')
const number = id => '#' + String(id).padStart(2, '0')
function record(s, message, list = s.log) {
  list.unshift(`${stamp(s)} · ${message}`)
  return message
}
function random(seed, key) {
  let n = (seed ^ Math.imul(key, 0x9e3779b1)) >>> 0
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function barrel(s, id, filled = true) {
  const b = s.barrels.find(c => c.id === Number(id))
  if (!b) throw new Error('Choose a barrel from the cellar.')
  if (filled && !b.liters) throw new Error(`Barrel ${number(id)} is empty.`)
  return b
}

const lessons = ['Brew a vintage', 'Taste the same fill 2 years apart', 'Release an 85+ blend']
const tenure = 15 * 4
function family(master = 'Marie De Smet', generation = 1, started = 0) {
  return { master, generation, started, heir: '', earned: lessons.map(() => false), tastes: {} }
}

// Version one used two different calendars in the journal and the handwritten
// cask notes. Replace only generated dates, leaving players' prose untouched.
export function restore(s) {
  if (!s) return newGame()
  if (s.family && s.currency === 'BEF') return household(s)
  const calendar = (_, season, y) => `${season} ${1899 + Number(y)}`
  const batch = text => text.replace(/(Winter|Spring|Summer|Autumn) Y(\d+)(?=\.?$)/, calendar)
  function history(line) {
    line = line.replace(/^(Winter|Spring|Summer|Autumn) (?:Y|· Year )(\d+)(?= · )/, calendar)
      .replace(/^(\d+) months before handover · /, (_, months) => date(-months/3) + ' · ')
      .replace(/^Handover · /, 'Winter 1900 · ')
    if (/^\w+ \d+ · (#\d+ · )?Let go of /.test(line)) return batch(line)
    if (/^\w+ \d+ · (?:My note — |Named “)/.test(line)) return line
    const sale = /^\w+ \d+ · Released \d+ bottles/.test(line)
    return line.replace(sale ? /^(.*” for )€(\d+)/ : /(Spent |Earned |Paid |from Léa’s orchard, )€(\d+)/g,
      (_, prefix, amount) => prefix + money(Number(amount)))
  }
  s.log = s.log.map(history)
  for (const b of s.barrels) {
    b.batch = batch(b.batch)
    b.previous = batch(b.previous)
    b.history = b.history.map(history)
  }
  for (const r of s.releases) for (const source of r.sources) source.batch = batch(source.batch)
  s.family ??= family()
  s.currency = 'BEF'
  return household(s)
}

export function legacy(s) {
  const { generation, master, heir, earned, started, tastes } = s.family
  const training = Boolean(heir)
  const ready = earned.every(Boolean)
  const canPass = training && ready && s.turn >= started + tenure
  let status = 'Name an apprentice to share the cellar’s secrets.'
  if (training) {
    status = canPass ? 'The keys are yours to pass on whenever you like.'
      : ready ? `The lessons are complete. Pass on the keys from ${date(started + tenure)}.`
      : 'Finish all three lessons before passing on the keys.'
    const waiting = Object.values(tastes).sort((a, b) => a.turn - b.turn).find(t => {
      const b = s.barrels[t.id - 1]
      return b.liters && b.fills === t.fill
    })
    if (!earned[1] && waiting) {
      const due = waiting.turn + 8
      status = `Taste ${number(waiting.id)} again ${s.turn >= due ? 'now' : 'in ' + date(due)}.`
    }
  }
  return { generation, master, heir, training, lessons: [...lessons], earned: [...earned], status, canPass }
}
export function apprentice(s, name) {
  name = typeof name === 'string' ? name.trim() : ''
  if (!name) throw new Error('Give your apprentice a name.')
  if (Array.from(name).length > 32) throw new Error('Use a name of 32 characters or fewer.')
  const f = s.family
  const leader=s.house.people[s.house.leader].name
  if([leader,leader+' De Smet',f.master].some(other=>other.toLowerCase()===name.toLowerCase()))
    throw new Error('Choose someone other than the current head of the family.')
  const message = f.heir ? `The apprentice’s name in the family book now reads “${name}”.`
    : `${f.master} set a second glass on the bench. ${name} began an apprenticeship.`
  f.heir = name
  return record(s, message)
}
function learn(s, index, memory) {
  const f = s.family
  if (!f.heir || f.earned[index]) return
  f.earned[index] = true
  record(s, `${f.heir} ${memory}`)
}
function compare(s, b) {
  const f = s.family
  if (!f.heir || f.earned[1]) return
  const first = f.tastes[b.id]
  if (!first || first.fill !== b.fills) {
    f.tastes[b.id] = { id: b.id, fill: b.fills, turn: s.turn, notes: tasting(b) }
  } else if (s.turn - first.turn >= 8) {
    f.cask = b.id
    const memory = `returned to ${number(b.id)} and read the note from ${date(first.turn)} aloud. “${first.notes}”`
    learn(s, 1, memory)
    record(s, `${f.heir} ${memory}`, b.history)
  }
}
export function succeed(s) {
  const info = legacy(s)
  if (!info.canPass) throw new Error(info.status)
  const f = s.family
  s.family = family(f.heir, f.generation + 1, s.turn)
  passKeys(s,f.heir)
  return record(s, `${f.master} passed the keys to ${f.heir}. They carved their initials beside ${number(f.cask)}, where they learned to wait.`)
}

export function newGame(seed = Math.floor(Math.random() * 4294967296)) {
  const s = { seed, turn: 0, cash: 2400, currency: 'BEF', rep: 0, weather: 'Clear frost', offer: null,
    worked: false, orchard: 0, milestone: 0, log: [], releases: [], barrels: [], family: family('Henri De Smet') }
  s.barrels = casks.map(([wood, previous], i) => {
    const b = { id: i+1, wood, previous, name: '', liters: 0, age: 0, batch: '', fruit: '',
      history: [`Before handover · ${wood}, once home to ${previous.toLowerCase()}.`],
      sampled: -1, profile: traits.map(() => 0), fills: 0 }
    if (i < 4) {
      b.liters = 240
      b.age = startingAges[i]
      b.batch = ['First Light', 'Stone Lane', 'Old Chapel', 'Last Leaves'][i]
      b.history.unshift(`${date(-b.age)} · Filled with 240 L of ${b.batch}.`)
      const note = [
        'Bright as a cut pear. Save some for Old Chapel.',
        'There’s a little hay in this one. Reminds me of harvest.',
        'Three winters. I almost put my name on this one.',
        'So sharp I nearly poured it out. Give it another winter.',
      ][i]
      b.history.unshift(`${stamp(s)} · “${note}”`)
      b.profile = develop(b)
    }
    return b
  })
  record(s, 'You inherited four vintages and two empty casks. A clear night beckons.')
  return household(s)
}

// The first four are a small, hand-tuned opening puzzle with a late bloomer.
const startingAges = [4, 8, 12, 2]
const inheritance = [
  [45, 23, 75, 23, 38, 53, 43],
  [67, 42, 58, 28, 21, 77, 67],
  [64, 74, 35, 54, 14, 87, 92],
  [78, 19, 24, 23, 59, 31, 21],
]
const lateBloom = [59, 51, 54, 38, 23, 76, 96]
const stages = [
  [16, 10, 35,  9, 76, 13, 13],
  [48, 29, 61, 24, 38, 54, 43],
  [58, 45, 54, 33, 25, 70, 66],
  [62, 57, 44, 43, 17, 82, 79],
  [70, 69, 32, 56, 13, 87, 74],
  [85, 83, 20, 74,  8, 95, 48],
]
const signatures = [
  [-5, -7, 12, -5,  7, -6, 0],
  [ 1,  9, -4,  3, -4,  6, 7],
  [ 1,  3,  2,  1, -1,  1, 9],
  [-3,  3,  9, -3, -5,  7, 7],
]
function develop(b) {
  const { age, id, lot, vintage, recipe } = b
  const fruit = harvests.find(h => h.name === b.fruit)
  const time = b.fills ? age * (.86 + .28 * random(lot, 1)) : age
  const stage = Math.min(4, Math.floor(time / 4))
  return traits.map((_, i) => {
    let v = lerp(stages[stage][i], stages[stage+1][i], time / 4 - stage)
    if (!b.fills) {
      const initialAge = startingAges[id-1]
      if (id === 4 && age <= 12) {
        v = lerp(inheritance[3][i], lateBloom[i], (age-4) / 6)
      } else {
        const start = id === 4 ? lateBloom[i] : inheritance[id-1][i]
        v = lerp(start, v, (age - (id === 4 ? 12 : initialAge)) / 6)
      }
    } else {
      v += (effect(b) ?? casks[identity(b)-1][2])[i] + signatures[recipe][i]
      v += (random(vintage, 10+i) - .5) * 14
      v += (random(lot, 20+i) - .5) * (recipe === 2 ? 34 : 20)
      // A turn of fortune can take several years to show itself.
      const fate = random(lot, 2)
      const shift = (age - 4 - Math.floor(random(lot, 3) * 7)) / 4
      if (fate < (recipe === 2 ? .27 : .15)) {
        v = lerp(v, stages[5][i], shift)
      } else if (fate > (recipe === 2 ? .58 : .78)) {
        const before = v + [12, 0, -10, 5, 0, 0, -18][i]
        v = lerp(before, lateBloom[i], Math.min(shift, (21-age) / 6) * .85)
      }
    }
    // A fruit addition starts out sweet. The finish dries over the next few seasons.
    const resting = fruit && b.fruitAge != null ? Math.min(1,(b.age - b.fruitAge)/3) : 0
    return clamp(v + (fruit?.effect[i] ?? 0) + (i === 4 ? -10 : i === 5 ? 7 : 0) * resting)
  })
}

export const canBrew = s => s.turn % 4 === 0 || (s.turn % 4 === 3 && s.weather === 'Early frost')
export function brew(s, ids, brewIndex) {
  if (!canBrew(s)) throw new Error('Wait for a winter night or an early autumn frost.')
  if (!Array.isArray(ids) || !ids.length) throw new Error('Choose at least one empty barrel.')
  const selected = ids.map(id => barrel(s, id, false))
  if (new Set(selected).size !== selected.length || selected.some(b => b.liters))
    throw new Error('Choose a separate empty barrel for each fill.')
  const recipe = Number(brewIndex)
  if (!Number.isInteger(recipe) || !houseBrews(s)[recipe]) throw new Error('Pick a vintage.')
  const cost = brewCost(s,brews[recipe].cost,selected.length)
  if (s.cash < cost) throw new Error('There isn’t enough cash for this brew.')
  const batch = `${brews[recipe].name} · ${stamp(s)}`
  const vintage = Math.floor(random(s.seed, 1000 + s.turn) * 4294967296)
  s.cash -= cost
  for (const b of selected) {
    b.fills++
    b.brewer=who(s).name
    b.lot = Math.floor(random(vintage, identity(b)<=6 ? identity(b)+b.fills*10 : 1000003*identity(b)+b.fills) * 4294967296)
    Object.assign(b, { liters: 240, batch, vintage, recipe })
    b.profile = develop(b)
    record(s, `${s.weather}. Filled with 240 L of ${brews[recipe].name}.`, b.history)
  }
  gain(s,'brew',3,'Filled '+selected.map(b=>short(b.id)).join(' and ')+' with '+batch+'.')
  learn(s, 0, `chalked the date on ${number(selected[0].id)} after a first coolship night with ${brews[recipe].name}.`)
  return record(s, `${brews[recipe].name} now rests in ${selected.map(b => number(b.id)).join(' & ')}. Spent ${money(cost)}.`)
}

export function sideWork(s) {
  if (s.worked) throw new Error('You’ve already worked this season.')
  s.cash += 170
  s.worked = true
  gain(s,'work',1,'Helped on the neighbouring farm.')
  return record(s, 'Mended fences on the next farm. Earned Fr 170.')
}
export function outlook(s) {
  const turn=s.turn+1, weather=skies[turn%4][Math.floor(random(s.seed,turn)*3)]
  return {weather,night:canBrew({turn,weather})}
}
// Quote the same orchard rate for the market basket and a requested crop.
// A family member's own discount is applied at the counter by fruitCost.
export function fruitOffer(s, name) {
  const fruit = harvests.find(h => h.name === name)
  return fruit ? { name, cost: fruit.cost - 10 * Math.min(s.orchard, 5) } : null
}
export function advance(s) {
  let work = ''
  // An empty cellar can always earn enough to start again.
  const reserve = s.barrels.some(b => b.liters) ? 0 : brews[0].cost
  if (s.cash < overhead + reserve && !s.worked) work = sideWork(s) + ' '
  s.cash -= overhead
  s.turn++
  s.worked = false
  for (const b of s.barrels) if (b.liters) {
    b.age++
    b.profile = develop(b)
  }
  const season = s.turn % 4
  s.weather = skies[season][Math.floor(random(s.seed, s.turn) * 3)]
  s.offer = null
  if (season === 2 || season === 3) {
    const index = s.turn === 2 ? 0 : (season - 2) + 2 * Math.floor(random(s.seed, -s.turn) * 2)
    const h = harvests[index]
    const description = [
      'Léa’s tart red cherries bring a bright, sharp edge.',
      'Léa saved a basket of ripe plums. Rich and sweet.',
      'A rare haul from Léa. Intense fruit softens earthy notes.',
      'Léa offers late pears with delicate sweetness.',
    ][index]
    s.offer = { ...fruitOffer(s,h.name), description }
  }
  const tips=assignSeason(s)
  if(tips)work+='Taproom income '+money(tips)+'. '
  const opportunity = s.offer ? `Léa has ${s.offer.name.toLowerCase()} for you.`
    : canBrew(s) ? 'The coolship is ready.' : 'Time to taste the cellar.'
  return record(s, `${work}Paid ${money(overhead)} in upkeep. ${opportunity}`)
}
export function harvest(s, id) {
  if (!s.offer) throw new Error('There’s no fruit available this season.')
  const b = barrel(s, id)
  if (b.fruit) throw new Error('This barrel already holds fruit.')
  guard(s,b)
  const { name } = s.offer, cost = fruitCost(s)
  if (s.cash < cost) throw new Error('There isn’t enough cash for this harvest.')
  // Both the picking tray and Léa’s reserved basket arrive here. Preserve the
  // last plain glass before the fruit changes it, even on a market purchase.
  const plan = s.orchardPromise
  const plain = plan?.due === s.turn && !plan.pick ? b.profile.slice() : null
  s.cash -= cost
  s.orchard++
  gain(s,'harvest',2,'Picked '+name.toLowerCase()+' for '+short(b.id)+'.')
  s.offer = null
  b.fruit = name
  b.fruitAge = b.age
  b.sampled = -1
  delete b.voices
  b.profile = develop(b)
  if (plain) plan.pick = { id:b.id, key:glassKey(b), name:b.name||b.batch, price:cost, fruit:name,
    age:b.age, liters:b.liters, profile:plain, fresh:b.profile.slice() }
  record(s, `${name} from Léa’s orchard, ${money(cost)}.`, b.history)
  return record(s, `${name} now rest in ${number(id)}. Spent ${money(cost)} at Léa’s orchard.`)
}

function describe([acid, funk, fruit, oak, sweet, dry, depth]) {
  if (acid >= 78) return 'A sharp, bracing bite overwhelms the softer notes.'
  if (oak >= 68) return 'Heavy wood and a bitter, lingering edge.'
  if (funk >= 79) return 'Earth and leather crowd out the fruit.'
  if (sweet >= 55) return 'Thick honey and fresh grain. Still finding its character.'
  const nose = fruit > 73 ? 'Ripe orchard fruit' : acid > 63 ? 'Lemon peel'
    : fruit > 48 ? 'Golden pear' : 'Dried apricot'
  const body = funk > 60 ? 'worn leather' : oak > 43 ? 'toasted oak' : funk > 35 ? 'wild hay' : 'meadow flowers'
  const finish = dry > 80 ? 'bone-dry' : sweet > 32 ? 'honeyed' : 'crisp'
  return `${nose} and ${body}. A ${depth >= 82 ? 'long, layered' : 'soft'}, ${finish} finish.`
}
export function tasting(b) {
  return b.liters ? describe(b.profile) : 'An empty barrel.'
}
export function sample(s, id) {
  const b = barrel(s, id)
  const notes = tasting(b)
  if (b.sampled !== s.turn) {
    const memory = {turn:s.turn, profile:b.profile.slice(), notes}
    b.tastings = [...(b.tastings || []).slice(-1), memory]
    if(b.remind<=s.turn)delete b.remind
    b.sampled = s.turn
    compare(s, b)
    record(s, `Tasted at ${b.age * 3} months. ${notes}`, b.history)
    record(s, `${number(id)} · ${notes}`)
  }
  const {sip,finish,text}=perspective(s,b)
  listen(s,b,[sip,finish,text].join(' '))
  return notes
}

// Sensory notes depend only on the glass and the taster. Advice about selling
// or blending below can change as the rest of the cellar changes.
function palate(b,role){
  const [acid,funk,fruit,oak,sweet,dry,depth]=b.profile
  if(role===0)return {
    sip:oak>=68?'The wood speaks first. It’s almost bitter.':
      funk>=65?'That old leather scent takes me straight back to the loft.':
      b.previous==='Orchard cider'&&fruit>48?'There’s a pear note in this cider cask. I’d know that wood anywhere.':
      sweet>=55?'Fresh grain and honey. I remember that smell from the first night.':
      funk>=35?'I get cut hay, like the loft in June.':'There’s a little meadow grass on the nose.',
    finish:depth>=82?'The flavour keeps unfolding long after I swallow.':
      oak>42?'Toasted oak stays on my tongue.':'The wood is quiet on the finish.'
  }
  if(role===1)return {
    sip:acid>=78?'That first sharp bite makes my cheeks draw in.':
      acid>63?'Lemon peel up front. It makes my mouth water.':
      sweet>50?'Quite sweet at first. A little like honey on bread.':
      acid>40?'A gentle tang cuts through the malt.':'Soft grain, with very little bite.',
    finish:dry>80?'It leaves my tongue dry as chalk.':dry>58?'A clean, dry finish. I’m ready for another glass.':
      sweet>45?'A little syrupy on the lips.':'It finishes soft and round.'
  }
  return {
    sip:b.fruit?'I smell the '+b.fruit.toLowerCase()+' before I lift the glass.':
      fruit>73?'Ripe orchard fruit, almost like biting into a pear.':
      fruit>48?(acid>63?'There’s pear skin behind the lemon.':'I can pick out a little golden pear.'):
      funk>60?'Dried apricot under all that leather.':'Only a trace of stone fruit comes through.',
    finish:funk>70?'An earthy note takes over at the end.':sweet>40?'The sweetness hangs on after the fruit fades.':
      fruit>48?'I can still taste the fruit after the sweetness has gone.':'The fruit fades quickly. I’d like a little more.'
  }
}

// All three people look at the same profile. A change of perspective never
// rerolls a vintage, spends stock or reveals a guaranteed future rating.
export function perspective(s,b,i=s.house.active) {
  const role=s.house.people[i].specialty
  if(!b.liters)return {text:'No beer to taste.'}
  const notes=palate(b,role)
  const last=b.tastings?.find(t=>t.turn<s.turn)
  if(role===0&&last){
    const changes=b.profile.map((v,i)=>v-last.profile[i])
    const i=changes.reduce((best,d,j)=>Math.abs(d)>Math.abs(changes[best])?j:best,0)
    if(Math.abs(changes[i])>=3){
      const pair=[
        ['The bite has eased.','The first sip has a sharper bite.'],
        ['Less of that old leather.','The hay is turning earthy.'],
        ['That lovely fruit is fading.','The orchard comes through more clearly.'],
        ['The wood has softened.','There’s more toast on the nose.'],
        ['The honey is slipping away.','The sweetness is coming to the front.'],
        ['It finishes rounder.','It’s drier at the end.'],
        ['It fades faster on the tongue.','There’s a second flavour where the first used to end.']
      ][i]
      notes.sip='Since '+date(last.turn)+' · '+pair[Number(changes[i]>0)]
    }
  }
  if(role===0){
    const next=develop({...b,age:b.age+4})
    const depth=next[6]-b.profile[6]
    const text=depth>=14?'I’d put a chalk star here. Another winter could give the finish real depth.':
      depth<=-12?'I remember this edge. I’d use it before the finish slips away.':
      next[0]>75?'That bite may outlast another winter. Find it a gentler partner.':
      next[2]-b.profile[2]>8?'There’s fruit hiding in there. Come back next winter.':
      'It feels steady. I’d taste it alongside the younger oak.'
    return {...notes,text}
  }
  const alone=preview(s,{[b.id]:b.liters})
  if(role===1){
    const n=Math.floor(alone.price/overhead)
    return {...notes,text:!alone.price?'The merchant won’t pay for this one alone. Let’s try a blend.':
       'On its own that’s '+money(alone.price)+'. '+(n?'Enough for '+n+(n===1?' season':' seasons')+' of upkeep.':'It won’t cover one season of upkeep.')}
  }
  const options=s.barrels.filter(c=>c!==b&&c.liters).map(c=>{
    const n=Math.min(b.liters,c.liters,30)
    const amounts={[b.id]:n,[c.id]:n}
    return {c,amounts,score:preview(s,amounts).score}
  }).sort((a,b)=>b.score-a.score)
  const best=options[0]
  if(!best)return {...notes,text:'Save me a second glass when another barrel is ready.'}
  const lift=best.score-alone.score
  return {...notes,text:lift>0?'I’d try equal parts with '+short(best.c.id)+'. The two together score '+best.score+', up '+lift+'.':
    'I prefer this one on its own. Even '+short(best.c.id)+' can’t improve it in equal parts.',amounts:lift>0?best.amounts:null}
}

export function revisit(s, id, seasons) {
  const b = barrel(s,id)
  if (![0,1,2,4,8].includes(seasons)) throw new Error('Choose a season for your next taste.')
  if (seasons) b.remind = s.turn + seasons
  else delete b.remind
}
function draw(b, liters) {
  b.liters -= liters
  if (!b.liters) {
    b.previous = b.batch
    Object.assign(b, { age: 0, batch: '', fruit: '', sampled: -1, profile: traits.map(() => 0) })
    delete b.voices
    delete b.heart
    delete b.brewer
    delete b.dedications
    delete b.remind
    delete b.tastings
    delete b.fruitAge
  }
}
export function sellForVinegar(s,id,price) {
  const b=barrel(s,id)
  guard(s,b)
  const message='Sold '+b.liters+' L of '+b.batch+' to the vinegar maker for '+money(price)+'.'
  record(s,message,b.history)
  s.cash+=price
  draw(b,b.liters)
  return record(s,number(id)+' · '+message)
}

export function drain(s, id) {
  const b = barrel(s, id)
  guard(s,b)
  const message = `Let go of ${b.liters} L of ${b.batch}.`
  record(s, message, b.history)
  draw(b, b.liters)
  return record(s, `${number(id)} · ${message}`)
}

function hint(score, youth, depth, offsets, single) {
  if (score >= 98) return single ? 'A remarkable cask on its own.' : 'Rare harmony. Remember these proportions.'
  if (youth >= .5) return 'Give the youngest cask more time.'
  if (depth < 60) return 'An older vintage could add depth.'
  const gap = Math.max(...offsets.map(Math.abs))
  if (gap < 4) return 'Try another vintage for complexity.'
  const i = offsets.findIndex(n => Math.abs(n) === gap)
  return offsets[i] > 0
    ? ['Look for gentler acidity.', 'Ease back on the funk.', 'Soften the fruit.', 'Let the oak recede.', 'Try less sweetness.', 'Try a less dry finish.'][i]
    : ['A little acidity could lift it.', 'Try a little more funk.', 'A fruitier cask could help.', 'Try more oak.', 'A sweeter cask could help.', 'Try a drier finish.'][i]
}

// The same calculation powers the tasting bench and the binding sale.
export function preview(s, amounts) {
  const parts = []
  let liters = 0
  for (const [id, amount] of Object.entries(amounts)) {
    if (amount === 0) continue
    const b = barrel(s, id)
    if (!Number.isInteger(amount) || amount < 0 || amount % 10 || amount > b.liters || String(b.id) !== id)
      throw new Error('Draw in 10 L steps, up to the amount in each barrel.')
    parts.push({ b, amount })
    liters += amount
  }
  if (!liters) return null
  const average = fn => parts.reduce((n, { b, amount }) => n + fn(b) * amount / liters, 0)
  const profile = traits.map((_, i) => clamp(average(b => b.profile[i])))
  const years = [0, 1, 2, 3].map(y => average(b => Number(Math.min(3, b.age >> 2) === y)))
  const fruit = average(b => Number(!!b.fruit))
  const single = parts.length === 1
  const trio = Math.min(...years.slice(1)) * 3
  let style = single ? 'Single barrel' : trio > 0 && !years[0] ? 'Gueuze' : 'Farmhouse blend'
  if (fruit) {
    const names = new Set(parts.map(p => p.b.fruit).filter(Boolean))
    style = names.size === 1 && fruit >= .4 ? harvests.find(h => names.has(h.name)).style : 'Orchard blend'
  }
  // Diversity scales with actual shares, so a token splash can't carry the blend.
  const diversity = 1 - years.reduce((v, w) => v + w*w, 0)
  profile[6] = clamp(profile[6] + diversity * 24 + trio * 11)
  const ideal = single ? [58, 54, 49, 37, 19, 78] : [62, 54, 50, 39, 20, 78]
  const fruitIdeal = [62, 41, 79, 31, 33, 67]
  const offsets = ideal.map((v, i) => profile[i] - lerp(v, fruitIdeal[i], fruit))
  const distance = offsets.reduce((sum, v) => sum + Math.abs(v), 0)
  const harshness = Math.max(0, profile[0]-73, profile[1]-75, profile[3]-62)
  const youth = average(b => Math.max(0, 4 - b.age))
  const score = clamp(55 + .49 * profile[6] - distance * .24 - harshness - youth * 5)
  const bottles = Math.floor(liters * 4 / 3)
  const bonus=premium(s,score,!single)
  const price = Math.round(bottles * Math.max(0, (score - 38) / 11) * (1 + s.rep / 200)*(1+bonus/100))
  const change = Math.floor((score - 61) * liters / 600)
  const rep = clamp(s.rep + change) - s.rep
  return { profile, score, style, notes: describe(profile), price, rep, bottles,
    hint: hint(score, youth, profile[6], offsets, single) }
}

const visitors = [
  [10, 'The village café has asked for your bottles by name.'],
  [30, 'A train from Brussels brings a queue to your door.'],
  [60, 'Visitors from Montréal came by ship and train for a taste.'],
  [90, 'A brewer from Kyoto asks you to sign the label.'],
  [100, 'Your little farmhouse is now a pilgrimage for blenders.'],
]
export function release(s, amounts, name, {bonus=0,tip=0}={}) {
  const result = preview(s, amounts)
  if (!result) throw new Error('Choose at least 10 L to release.')
  // Apply a customer's premium before recording the sale. Reputation earned
  // on this visit can itself bring new people to the brewery.
  result.price += bonus
  result.rep = clamp(s.rep + result.rep + tip) - s.rep
  name = String(name || '').trim().slice(0, 50) || result.style
  const batch = bottle(s, amounts, name, result, false)
  return sell(s, batch)
}

function bottle(s, amounts, name, result, laidDown) {
  for(const b of s.barrels)if(amounts[b.id])guard(s,b)
  const sources = [], letters=[]
  for (const [id, liters] of Object.entries(amounts)) if (liters) {
    const b = barrel(s, id)
    sources.push({ id: b.id, oakId: identity(b), batch: b.batch, age: b.age, fruit: b.fruit, liters })
    if(b.dedications){
      letters.push(...b.dedications)
      delete b.dedications
    }
    record(s, `${liters} L went into “${name}” · ${laidDown ? 'Laid down for the house' : result.score+'/100'}.`, b.history)
    draw(b, liters)
  }
  gain(s,'bottle',3,'Bottled “'+name+'”. '+result.score+' points.')
  const signature=[...new Set(letters.flatMap(l=>[l.author,l.recipient]))].join(' & ')
  return { ...result, maker:who(s).name, ...(letters.length?{letters,signature}:{}), turn: s.turn, name, amounts: { ...amounts }, sources }
}

// A release split between the market and a regular can cross a milestone
// with either payment. Announce each arrival only once.
export function welcomeVisitor(s) {
  const visitor = visitors.filter(([n]) => n > s.milestone && n <= s.rep).at(-1)
  if (visitor) s.milestone = visitor[0]
  return visitor?.[1] || ''
}

function sell(s, result) {
  const {name,sources}=result
  s.cash += result.price
  s.rep += result.rep
  s.releases.unshift({ ...result, turn: s.turn })
  if (sources.length > 1 && result.score >= 85) learn(s, 2, `saved a label from “${name}” in the family book. A ${result.score}-point blend.`)
  const visitor = welcomeVisitor(s)
  return record(s, `Released ${result.bottles} bottles of “${name}” for ${money(result.price)}.${visitor ? ' ' + visitor : ''}`)
}

// Selling to the merchant settles immediately. Keeping a batch at home ties up
// money and a rack. The outcome belongs to the vintage and mix, not reloads.
export const rackCosts = [1400, 2800]
export function storage(s) {
  const slots = s.racks || 1
  const lots = s.lots || []
  // A visiting family's cases occupy real space until collection. Keep the
  // numbered list of our own lots intact for releases and Louise's orders.
  const used = lots.length + (s.rackVisit?.used || 0)
  const free = Math.max(0, slots - used)
  return {slots, lots, used, free, ready: lots.filter(l => l.due <= s.turn).length,
    nextCost: rackCosts[slots - 1], full: free === 0}
}
export function extend(s) {
  const {slots, nextCost} = storage(s)
  if (!nextCost) throw new Error('The bottle room is full.')
  if (s.cash < nextCost) throw new Error('Save a little more for the new rack.')
  s.racks = slots + 1
  s.cash -= nextCost
  return record(s, `Fitted a new rack in the bottle room for ${money(nextCost)}. We can now keep ${s.racks} house releases at once.`)
}
export function offerToKeep(s, r) {
  if (!r) return null
  const cost = Math.ceil(r.bottles * (trained(s,3)?.30:.45))
  const reason = storage(s).full ? 'No free racks.' : r.score < 55 ? 'Start with a blend scoring 55 or more.'
    : r.bottles < 60 ? 'Set aside at least 60 bottles.' : cost > s.cash ? 'You need more cash for the glass and corks.' : ''
  return {cost,reason,due:s.turn+4}
}
export function layDown(s, amounts, name) {
  const result = preview(s, amounts)
  if (!result) throw new Error('Choose a blend to keep.')
  const {cost,reason,due} = offerToKeep(s,result)
  if (reason) throw new Error(reason)
  name = String(name || '').trim().slice(0,50) || result.style
  const lot = bottle(s, amounts, name, result, true)
  s.cash -= cost
  s.lots ??= []
  s.lots.push({...lot, cost, due})
  return record(s, `Laid down ${lot.bottles} bottles of “${name}” for ${money(cost)}. Open in ${date(due)}.`)
}
export function uncork(s, index) {
  const lot = storage(s).lots[index]
  if (!Number.isInteger(index) || !lot || s.turn < lot.due) throw new Error('There’s no ripe batch on that rack.')
  const key = lot.sources.reduce((key, src) => Math.imul(key,31) + src.liters * src.id + src.age, lot.turn + 31)
  const luck = random(s.seed, key)
  const layered = lot.style === 'Gueuze' || lot.sources.some(b => b.fruit)
  const exceptional = luck > (layered ? .63 : .81)
  const quiet = luck < (layered ? .08 : .16)
  const score = clamp(lot.score + (exceptional ? 7 : quiet ? -4 : 3))
  const note = exceptional ? 'A fine bead rises in the glass. The finish goes on long after the last sip.'
    : quiet ? 'The bottle opens with barely a sigh. A little of the brightness has gone.'
    : 'A gentle hiss. The edges have softened and the aromas have drawn together.'
  const price = Math.round(lot.price * (exceptional ? 1.65 : quiet ? .96 : 1.36))
  const rep = clamp(s.rep + lot.rep + (exceptional ? 5 : quiet ? 0 : 2)) - s.rep
  return {...lot, bottled:lot.turn, baseScore:lot.score, score, price, rep, note}
}
// The six bottles in Louise's case come out of the same lot and invoice.
// Round once on the whole case so the two shares always add up.
export const casePrice = batch => Math.round(batch.price * 6 / batch.bottles)
export function openHouse(s,index,holdSix=false) {
  const batch = uncork(s,index)
  if (holdSix) {
    if (batch.bottles <= 6) throw new Error('There aren’t enough bottles for a case.')
    batch.price -= casePrice(batch)
    batch.bottles -= 6
  }
  s.lots.splice(index,1)
  return sell(s,batch)
}
