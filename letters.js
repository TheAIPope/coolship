// A letter lives from winter through autumn. Each family advances only on
// delivery. The signed releases are the record of trust, including on saves
// made before letters existed. Reading a letter never changes the cellar.
const year = s => Math.floor(s.turn / 4)
const seasons = ['Winter', 'Spring', 'Summer', 'Autumn']
const chapters = 4

// A goal reads a trial or an archived bottle using the same units. Keep the
// values exact before comparing, especially on the edge of a percentage band.
const goal = (label, value, accepts, display = String) => trial => {
  const actual = trial ? value(trial) : null
  return { label, met: actual !== null && accepts(actual), detail: actual === null ? '—' : display(actual) }
}
const bottles = n => goal(n + '+ bottles', t => t.bottles, nBottles => nBottles >= n)
const taste = (name, i) => (lo, hi = 100) => goal(
  name + ' ' + (hi === 100 ? lo + '+' : lo === 0 ? '≤ ' + hi : lo + '–' + hi),
  t => t.profile[i], v => v >= lo && v <= hi)
const acid = taste('Acidity', 0), funk = taste('Funk', 1), fruit = taste('Fruit', 2)
const oak = taste('Oak', 3), dry = taste('Dryness', 5), depth = taste('Complexity', 6)
const apart = goal('Casks 1+ year apart', t => {
  const ages = t.sources.map(b => b.age)
  return Math.max(...ages) - Math.min(...ages)
}, gap => gap >= 4, gap => gap * 3 + ' mo')
const split = goal('Two equal pours', t => t.sources.map(b => b.liters), pours =>
  pours.length === 2 && pours[0] === pours[1], pours =>
  pours.length === 2 ? pours.join(' + ') + ' L' : pours.length + (pours.length === 1 ? ' cask' : ' casks'))
const casks = n => goal(n === 1 ? 'One cask' : n + ' casks', t => t.sources.length, count => count === n)
const style = name => goal(name, t => t.style, style => style === name)
const quality = min => goal(min + '+ points', t => t.score, score => score >= min)
const oldBarrel = goal('One plain cask aged 2+ years',
  t => t.style === 'Single barrel' ? t.sources[0].age : null, quarters => quarters >= 8,
  quarters => quarters * 3 + ' mo')
const share = (label, accepts, min, max = 100) => goal(
  label + ' ' + (max === 100 ? min + '%+' : min + '–' + max + '%'),
  t => 100 * t.sources.reduce((v, b) => v + (accepts(b) ? b.liters : 0), 0) /
    t.sources.reduce((v, b) => v + b.liters, 0),
  percent => percent >= min && percent <= max,
  percent => (percent < min ? Math.floor(percent) : percent > max ? Math.ceil(percent) : Math.round(percent)) + '%')
const fruited = (lo, hi) => share('Fruited beer', b => b.fruit, lo, hi)
const twoFruits = goal('Two kinds of fruit', t => new Set(t.sources.map(b => b.fruit).filter(Boolean)).size, n => n >= 2)
const namedFruit = goal('One fruit style', t => t.style,
  name => ['Kriek', 'Framboise', 'Plum lambic', 'Pear lambic'].includes(name))

// The fifth letter in each bundle is a standing order for later generations.
const patrons = [
  {
    person: 'Mieke Van Aelst', place: 'De Zwaan · Beersel', signed: 'Mieke',
    letters: [
      {
        title: 'The fourth chair',
        text: 'I need a bright house beer for the inn. Could you blend two ages and keep that lovely scent of pear? We’re also a player short for Sunday whist. Do you play?',
        tip: 'Start with your fruitiest cask. Pour a little from an older one.',
        reply: 'Jan hid his grin behind the glass every time he drew an ace. We took him for fifty centimes. The chair by the stove is yours on Sundays.',
        goals: [bottles(80), apart, fruit(58)], bonus: 150, rep: 3,
      },
      {
        title: 'The loose rung',
        text: 'Your chair gave way under the burgomaster. I’ve promised him supper by way of apology. Send something dry for our eel in green sauce, with just a whisper of wood.',
        tip: 'Try a dry older cask softened with younger beer.',
        reply: 'He brought a pot of glue, mended the chair himself and stayed for three hands. He never could remember trumps.',
        goals: [bottles(100), dry(65), oak(0, 44)], bonus: 210, rep: 4,
      },
      {
        title: 'The whist cup',
        text: 'My sister sent us a pewter cup engraved with four aces. We’ll play for it each autumn. Could you marry three casks for the prize supper? I like a little wild hay in the glass.',
        tip: 'Blend three casks. Check Funk for that earthy hay note.',
        reply: 'The burgomaster won. His speech was mercifully short. Keep some older beer by for me, will you? I have plans for a house gueuze.',
        goals: [bottles(140), casks(3), funk(42, 63)], bonus: 280, rep: 5,
      },
      {
        title: 'The painted mirror',
        text: 'Sunday whist fills six tables now. I’m having a mirror painted for the bar and I’ve left a space between the swans for your name. Can we put a fine, lingering gueuze beneath it?',
        tip: 'Combine plain beer aged one, two and three or more years. Keep all three ages in good measure.',
        reply: 'The sign painter stayed for a hand. Your name shines in gold leaf where every thirsty soul can see it. We still keep your chair free.',
        goals: [bottles(160), style('Gueuze'), depth(85)], bonus: 420, rep: 7,
      },
      {
        title: 'Sunday at De Zwaan',
        text: 'Another whist season and a full supper room. Will you send the club a lively blend from two casks?',
        tip: 'Balance a sharper cask with one that tastes round and soft.',
        reply: 'The glasses are drying beneath the painted swans. We’ve put the chair by the stove out for you.',
        goals: [bottles(120), casks(2), acid(50, 68)], bonus: 260, rep: 4,
      },
    ],
  },
  {
    person: 'Jules Peeters', place: 'Cooperage · Halle', signed: 'Jules',
    letters: [
      {
        title: 'The cooper’s wager',
        text: 'My daughter Clara says she can tell the age of a cask by taste alone. I’ve wagered a week of sweeping that she can’t. Send a few crates from a single dry barrel for the guild dinner.',
        tip: 'Choose just one cask. Look for a crisp or bone-dry finish.',
        reply: 'She got the year right down to the season. She’s drawn a little star on the winning cork in chalk. I’ve a week of early mornings ahead.',
        goals: [bottles(80), casks(1), dry(65)], bonus: 160, rep: 3,
      },
      {
        title: 'Two equal measures',
        text: 'Clara has fitted her first barrel head. We’re entering a cask apiece at the guild fair. Could you pour two in equal measure, with a taste of oak to mark the day?',
        tip: 'Pour the same number of litres from each of two barrels.',
        reply: 'Clara won the ribbon. My entry rolled off the cart on the way home and came to rest against a very patient cow.',
        goals: [bottles(100), split, oak(32, 56)], bonus: 210, rep: 4,
      },
      {
        title: 'A mark of her own',
        text: 'Clara has drawn a cooper’s mark of her own. For the first stave we stamp together, she wants a taste of the old shop. Give some three-year oak a lift with younger beer.',
        tip: 'Use 25–60% beer aged at least three years. Draw the rest from younger casks.',
        reply: 'A tiny star beside her initials. She had me fish that old cork out of the drawer so she could copy it exactly.',
        goals: [bottles(120), share('3+ years', b => b.age >= 12, 25, 60), depth(76)], bonus: 290, rep: 5,
      },
      {
        title: 'The new sign',
        text: 'I took the sign down yesterday. By the time it goes back up, this will be Clara’s shop. For her first dinner as master cooper I’d like one exceptional cask, two years old at least.',
        tip: 'Save one promising cask until its second or third winter. Taste before you commit it.',
        reply: 'I meant to watch from the road. She handed me a glass and the broom, then painted “& Father” under her name.',
        goals: [bottles(120), oldBarrel, quality(78)], bonus: 410, rep: 7,
      },
      {
        title: 'The coopers’ dinner',
        text: 'The guild would like a single barrel for its annual dinner. A taste of the timber, enough to start an argument about the grain.',
        tip: 'Try plain beer from a mature barrel with a hint of oak.',
        reply: 'The star went on a fresh row of casks this morning. One of your corks is back in the drawer.',
        goals: [bottles(100), style('Single barrel'), oak(34, 58)], bonus: 250, rep: 4,
      },
    ],
  },
  {
    person: 'Léa De Vos', place: 'Orchard · Dworp', signed: 'Léa',
    letters: [
      {
        title: 'A borrowed ladder',
        text: 'Our ladder split and the neighbours spent a whole day picking with us. I owe them supper. Will you send a beer made with some of our fruit? I promised they’d taste the harvest.',
        tip: 'Look for fruit at the market in summer and autumn. A single fruited cask can do the job.',
        reply: 'The neighbours came back with a sound ladder. They say it’s on loan until the next harvest. Your label is pasted under the top step.',
        goals: [bottles(80), fruited(40), fruit(58)], bonus: 200, rep: 3,
      },
      {
        title: 'Mother’s little test',
        text: 'Mother claims she can pick out exactly where the fruit grew, even in a blend. Could you fold a smaller measure of fruited beer into plain lambic? Leave a little bite to it.',
        tip: 'Start with one part fruited beer and two parts plain. Check the acidity.',
        reply: 'She sniffed, frowned and pointed over the gate. Right variety, wrong row. I shan’t tell her if you don’t.',
        goals: [bottles(100), fruited(20, 45), acid(48, 72)], bonus: 240, rep: 4,
      },
      {
        title: 'A parcel for Lille',
        text: 'My sister has taken a room in Lille. All she writes about is how the orchard smells after rain. Her landlady runs a café. Send them one fruit in all its glory.',
        tip: 'Pick one fruit and give its cask at least 40% of the pour. Try cherries or raspberries for intensity.',
        reply: 'She sent a drawing of three women in stiff white collars sharing your bottle on a windowsill. The label is above her bed. Put two different harvests aside for us.',
        goals: [bottles(120), namedFruit, fruit(75)], bonus: 300, rep: 5,
      },
      {
        title: 'The meadow plot',
        text: 'The little meadow by the church is ours. My sister has come home to plant it with me. Will you bring the first toast? Two different fruits together, and a long finish.',
        tip: 'Keep two casks for different fruits. Blend in mature beer if the finish is short.',
        reply: 'Mother made the first graft. We tied your cork to the stake with a length of red wool. Now you’ll know which tree is yours.',
        goals: [bottles(140), twoFruits, depth(76)], bonus: 440, rep: 7,
      },
      {
        title: 'The pickers’ share',
        text: 'We’ve hired extra hands for the meadow plot. Will you send us a bright fruit beer for the harvest supper?',
        tip: 'Pour a generous share from a fruited cask.',
        reply: 'We ate under the tree with the red wool round it. The branches reach the next row now.',
        goals: [bottles(120), fruited(50), fruit(68)], bonus: 270, rep: 4,
      },
    ],
  },
]

const orders = (s, patron) => s.releases.filter(r => r.commission?.person === patron.person)
const orderFor = (patron, index) => patron.letters[Math.min(index, chapters)]

export function standings(s) {
  return patrons.map(p => {
    const count = orders(s, p).length
    return { person: p.person, place: p.place, count, trust: Math.min(count, chapters), chapters, nextTip: orderFor(p, count).tip }
  })
}

function selection(s) {
  const index = year(s) % patrons.length
  const patron = patrons[index]
  const sent = orders(s, patron)
  const delivered = sent.find(r => year(r) === year(s))
  // When the player signs the current letter, hold it open through autumn.
  const cursor = sent.length - Number(!!delivered)
  return { patron, index, delivered, cursor, letter: orderFor(patron, cursor) }
}

export function current(s) {
  const { patron, index, delivered, cursor, letter } = selection(s)
  const { person, place, signed } = patron
  const { title, text, tip, reply, bonus, rep } = letter
  return { id: year(s) + '-' + cursor, person, place, signed, title, text, tip, reply, bonus, rep,
    chapter: Math.min(chapters, cursor + 1), standing: cursor >= chapters, patron: index,
    due: year(s) * 4 + 3, done: !!delivered }
}

function check(letter, trial) {
  const goals = letter.goals.map(g => g(trial))
  // No premium for a release so poor that it has to be given away.
  if (trial && trial.score < 40 && goals.every(g => g.met)) goals.push(quality(40)(trial))
  return { goals, ok: goals.every(g => g.met) }
}

// result comes from sim.preview. On delivery we check the saved sources instead,
// since a pour that emptied the barrel will already have cleared its age and fruit.
export function match(s, amounts, result) {
  const { letter, delivered } = selection(s)
  if (delivered) return { goals: check(letter, delivered).goals, ok: false }
  if (result?.sources?.length) return check(letter, result)
  const sources = s.barrels.filter(b => amounts?.[b.id] > 0)
    .map(b => ({ age: b.age, fruit: b.fruit, liters: amounts[b.id] }))
  return check(letter, result && sources.length ? { ...result, sources } : null)
}

// Call immediately after sim.release, passing the letter shown at checkout.
// Keep the market sale and patron premium separate for the player's ledger.
export function fulfill(s, offer) {
  const actual = current(s)
  const r = s.releases[0]
  if (!offer || offer.id !== actual.id || actual.done) throw new Error('This letter has closed.')
  if (!r || r.turn !== s.turn || r.commission || !check(selection(s).letter, r).ok)
    throw new Error('This release doesn’t meet the request.')
  const { person, title, bonus, reply } = actual
  const rep = Math.min(100 - s.rep, actual.rep)
  r.commission = { person, title, bonus, rep, reply }
  s.cash += bonus
  s.rep += rep
  s.log.unshift(`${seasons[s.turn % 4]} ${1900 + year(s)} · ${person} paid an extra Fr ${bonus} for “${r.name}”. ${reply}`)
  return r.commission
}
