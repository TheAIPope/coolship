// Compare decision rules in the real game engine, using the same world seeds
// for every rule. Policies only see stock, offers and ordinary bench previews.
import {pathToFileURL} from 'node:url'
import * as sim from './sim.js'
import {current, match, fulfill} from './letters.js'
import {switchTo, level, who, points, spend, steps, brewCost, fruitCost} from './house.js'

export const styles = ['newcomer', 'wait', 'retry', 'keeper', 'blender', 'neighbour']
const beginner = style => ['newcomer', 'wait', 'retry'].includes(style)

// Keep a player's indecision independent of weather and cask development.
function choices(seed) {
  let x = (seed ^ 0x91ac372d) >>> 0
  return n => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return Math.floor(x / 4294967296 * n)
  }
}

const pour = (group, liters) =>
  Object.fromEntries(group.map(b => [b.id, Math.min(liters, b.liters)]))

// Try individual barrels and nominally equal pours from two or three casks.
function* trials(stock) {
  for (const [i, a] of stock.entries()) {
    yield {[a.id]: a.liters}
    for (let j = i + 1; j < stock.length; j++) {
      const b = stock[j]
      yield pour([a, b], 120)
      for (let k = j + 1; k < stock.length; k++) yield pour([a, b, stock[k]], 80)
    }
  }
}

function chooseBatch(s, style, stock, pick) {
  if (!stock.length) return
  if (beginner(style)) {
    // One quick visit every other season on average, sometimes a second pour.
    if (pick(2)) return
    const first = stock[pick(stock.length)]
    const others = stock.filter(b => b !== first)
    const group = others.length && pick(2) ? [first, others[pick(others.length)]] : [first]
    const amounts = pour(group, 60)
    // Only the response to a poor preview differs from the newcomer.
    if (style !== 'newcomer') {
      const result = sim.preview(s, amounts)
      if (!result.price || result.rep < 0) {
        if (style === 'wait') return
        const equal = pour(stock, 60)
        if (sim.preview(s, equal).score > result.score) return {amounts: equal}
      }
    }
    return {amounts}
  }
  if (style === 'keeper') {
    const mature = stock.filter(b => b.age >= 12)
    if (!mature.length) return
    const oldest = mature[0]
    let amounts = pour([oldest], 240)
    let result = sim.preview(s, amounts)
    if (mature.length > 1) {
      const pair = pour(mature.slice(0, 2), 120)
      const other = sim.preview(s, pair)
      if (other.score > result.score) {
        amounts = pair
        result = other
      }
    }
    if (result.score >= 80) return {amounts, keep: !sim.offerToKeep(s, result).reason}
    if (oldest.age >= 16 && result.price) return {amounts}
    return
  }
  // The blender optimizes quality. The neighbour takes the first qualifying
  // order, otherwise making room for new stock when an older cask is ready.
  const request = style === 'neighbour' && !current(s).done
  const ready = stock.filter(b => b.age >= 4)
  if (!ready.length || (!request && ready[0].age < 10)) return
  let best
  for (const amounts of trials(ready)) {
    const result = sim.preview(s, amounts)
    if (request && match(s, amounts, result).ok) return {amounts, deliver: true}
    if (!best || result.score > best.score) best = {amounts, score: result.score}
  }
  if (ready[0].age >= 10 && best.score >= 75) return best
}

function fill(s, style, pick) {
  const empty = s.barrels.filter(b => !b.liters)
  if (!sim.canBrew(s) || !empty.length) return false
  const options = sim.houseBrews(s)
  const recipe = beginner(style) ? 0 : pick(options.length)
  const choice = brewCost(s, options[recipe].cost, 1) <= s.cash ? recipe : 0
  let n = Math.min(beginner(style) ? 1 : 2, empty.length)
  while (n && brewCost(s, options[choice].cost, n) > s.cash) n--
  if (n < 1) return true
  sim.brew(s, empty.slice(0, n).map(b => b.id), choice)
  return false
}

function validate(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a whole number from ${min} to ${max}.`)
  }
}

// Spend the first two points on the character's specialty and then learn a
// second trade. No extra seasonal income or study bonuses in either group.
const study = [[0,1,4,5], [2,3,0,1], [4,5,2,3]]

export function career(style, seed, years, {solo=false, train=false} = {}) {
  if (!styles.includes(style)) throw new RangeError('Unknown player style.')
  validate('seed', seed, 0, 0xffffffff)
  validate('years', years, 1, 100)
  const s = sim.newGame(seed)
  const startCash = s.cash
  const opening = s.house.people.map(person => level(person))
  const firstLevels = opening.map(() => null)
  const maxLevels = opening.map(() => null)
  let firstBlend = null, longestGap = 0, gap = 0, blocked = 0, discarded = 0
  for (let i = 1; i <= years * 4; i++) {
    try {
      if (!solo && i > 1) switchTo(s, (s.house.active + 1) % opening.length)
      const pick = choices(seed ^ Math.imul(i, 0x9e3779b1))
      const before = s.releases.length
      const stock = s.barrels.filter(b => b.liters).sort((a,b) => b.age - a.age)
      if (sim.storage(s).ready) sim.openHouse(s, 0)
      if (stock.length) sim.sample(s, stock[beginner(style) ? pick(stock.length) : 0].id)
      if (style === 'neighbour' && s.offer && s.cash >= fruitCost(s) && !current(s).done && current(s).patron === 2) {
        const cask = stock.find(b => !b.fruit && b.age >= 4)
        if (cask) sim.harvest(s, cask.id)
      }
      const batch = chooseBatch(s, style, stock, pick)
      if (batch) {
        const {amounts, keep, deliver} = batch
        if (Object.keys(amounts).length > 1) firstBlend ??= i
        if (keep) sim.layDown(s, amounts)
        else {
          const offer = deliver && current(s)
          sim.release(s, amounts)
          if (offer) fulfill(s, offer)
        }
      } else if (!beginner(style) && stock[0]?.age >= 17) {
        discarded += stock[0].liters
        sim.drain(s, stock[0].id)
      }
      if (fill(s, style, pick)) blocked++
      gap = s.releases.length === before ? gap + 1 : 0
      longestGap = Math.max(longestGap, gap)
      sim.advance(s)
      const active = who(s)
      if (train) {
        const path = study[active.specialty]
        while (points(active) > 0 && active.skills.length < path.length) spend(s, path[active.skills.length])
      }
      s.house.people.forEach((person, index) => {
        const reached = level(person)
        if (!Number.isFinite(reached)) throw new Error('Invalid level')
        if (reached > opening[index]) firstLevels[index] ??= i
        if (reached === steps.length) maxLevels[index] ??= i
      })
      if (!Number.isFinite(s.cash) || !(s.rep >= 0 && s.rep <= 100) ||
          s.barrels.some(b => !(b.liters >= 0 && b.liters <= 240) || b.liters % 10)) {
        throw new Error('Invalid finances, reputation or volume')
      }
    } catch (error) {
      throw new Error(`${style}, seed ${seed}, season ${i}: ${error.message}`, {cause:error})
    }
  }
  const sales = s.releases.filter(r => r.price > 0)
  const reached = firstLevels.filter(v => v !== null)
  return {
    style, seed, years, solo, train, cash: s.cash, cashChange: s.cash - startCash, rep: s.rep,
    firstLevel: reached.length ? Math.min(...reached) : null,
    firstLevels, maxLevels, levels: s.house.people.map(person => level(person)),
    fullyLeveled: maxLevels.every(v => v !== null) ? Math.max(...maxLevels) : null,
    skills: s.house.people.map(person => person.skills),
    firstBlend, sales: sales.length, gifts: s.releases.length - sales.length,
    bestScore: Math.max(0, ...s.releases.map(r => r.score)),
    letters: s.releases.filter(r => r.commission).length,
    stock: s.barrels.reduce((sum,b) => sum + b.liters, 0),
    waitingBottles: sim.storage(s).lots.reduce((sum,b) => sum + b.bottles, 0),
    discarded, blocked, longestGap
  }
}

const median = values => {
  if (!values.length) return null
  const sorted = values.slice().sort((a,b) => a-b)
  return (sorted[Math.floor((values.length - 1) / 2)] + sorted[Math.floor(values.length / 2)]) / 2
}

export function summarize(runs) {
  if (!runs.length || runs.some(r => ['style','years','solo','train'].some(key => r[key] !== runs[0][key]))) {
    throw new RangeError('Compare runs of one style, duration and family policy at a time.')
  }
  const mid = key => median(runs.map(r => r[key]).filter(v => v != null))
  const percent = check => Math.round(100 * runs.filter(check).length / runs.length)
  return {
    style: runs[0].style,
    'first blend': mid('firstBlend'), 'blended %': percent(r => r.firstBlend !== null),
    'level up': mid('firstLevel'), 'all max': mid('fullyLeveled'), 'max %': percent(r => r.fullyLeveled !== null),
    'sales/yr': +(mid('sales') / runs[0].years).toFixed(1), 'cash Fr': mid('cash'),
    'down %': percent(r => r.cashChange < 0), 'blocked %': percent(r => r.blocked > 0),
    'gap': mid('longestGap'), 'rep': mid('rep'), '95+ %': percent(r => r.bestScore >= 95),
    'goal %': percent(r => r.rep === 100 && r.bestScore >= 95)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const solo = args.includes('--solo')
  const train = args.includes('--train')
  const values = args.filter(v => !['--json','--solo','--train'].includes(v))
  if (values.length > 3 || args.includes('--help')) {
    console.log('Usage: node careers.mjs [runsPerStyle=50] [years=15] [startSeed=1900] [--solo] [--train] [--json]')
    if (!args.includes('--help')) process.exitCode = 1
  } else {
    const [count=50, years=15, start=1900] = values.map(Number)
    validate('runs per style', count, 1, 10000)
    validate('startSeed', start, 0, 0x100000000 - count)
    const runs = styles.map(style => Array.from({length: count}, (_,i) => career(style, start+i, years, {solo,train})))
    const summary = runs.map(summarize)
    if (args.includes('--json')) console.log(JSON.stringify({summary, runs:runs.flat()}))
    else {
      console.log(`Scripted careers · ${years} years · ${count} per style · seeds ${start}–${start+count-1} · ${solo ? 'solo' : 'switch each season'} · ${train ? 'spend points' : 'save points'}`)
      console.table(summary)
      console.log('If a batch pays nothing or loses reputation, “wait” skips it. “Retry” tries Equal pours and takes the higher score, often using more stock.')
      console.log('Medians. First blend and level up count seasons to first occurrence among those reaching each milestone, starting at 1.')
      console.log('All max is seasons until every family member reaches the top level. Max % counts careers that got there.')
      console.log('Down means less cash than at the start, excluding stock. Blocked means a brewing night lost to low cash.')
      console.log('Gap is the longest run of seasons without a release. Goal means a 95+ release and 100 final reputation.')
    }
  }
}
