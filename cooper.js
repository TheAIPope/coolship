import { standings } from './letters.js'

// Fictional cask families. The seven offsets follow sim.traits in order.
const families = [
  {
    name: 'The Ferryman', wood: 'Portuguese oak', previous: 'Ruby port', cost: 720,
    story: 'From a wine merchant on the Antwerp quays. His ferryman marked each head with a little boat.',
    description: 'Dark fruit and a rounder sweetness. The finish loses some of its snap.',
    oakEffect: [-3, -5, 14, 5, 8, -8, 4],
  },
  {
    name: 'Rye Bell', wood: 'Ardennes oak', previous: 'Rye ale', cost: 460,
    story: 'The miller at Soignies paid his bell ringer in rye ale. Look for the flour caught under the hoops.',
    description: 'A dry, spicy edge. Fruit takes a back seat to the grain.',
    oakEffect: [-2, 5, -9, 4, -6, 12, 2],
  },
  {
    name: 'Saint Martin', wood: 'French oak', previous: 'Red Burgundy', cost: 780,
    story: 'A Brussels hotel cleared its wine cellar for a billiard room. Jules still has the old brass room tags.',
    description: 'A long, layered finish with a pronounced grip of wood.',
    oakEffect: [3, -2, 3, 14, -3, 5, 11],
  },
  {
    name: 'The Beehive', wood: 'Norman oak', previous: 'Perry', cost: 540,
    story: 'A pear grower in Domfront drew a hive on every cask that left her orchard.',
    description: 'Fresh pear and a lively tang. Very little oak comes through.',
    oakEffect: [8, -7, 15, -10, 2, -3, 0],
  },
  {
    name: 'The Old Tram', wood: 'Flemish oak', previous: 'Old lambic', cost: 680,
    story: 'These came from a café in Schepdaal. The owner kept the last tram ticket of every year under a hoop.',
    description: 'Earth and leather with real depth. Delicate fruit can get lost.',
    oakEffect: [1, 14, -8, -5, -3, 3, 9],
  },
  {
    name: 'White Sail', wood: 'American oak', previous: 'Dry sherry', cost: 660,
    story: 'The white chalk on these casks went on in Jerez. Clara insists the marks make a map of the harbour.',
    description: 'A dry, nutty finish and gentler acidity. The wood speaks up.',
    oakEffect: [-9, -4, -4, 9, -4, 11, 6],
  },
  {
    name: 'The Cloth Hall', wood: 'Slavonian oak', previous: 'Flemish red ale', cost: 590,
    story: 'A dyer in Kortrijk bought these for the wedding of his youngest. The ribbons have stained the staves blue.',
    description: 'Bracing acidity and red fruit. A softer partner helps tame the bite.',
    oakEffect: [13, 2, 10, -2, -4, 4, 4],
  },
  {
    name: 'The Night Train', wood: 'Allier oak', previous: 'Cognac', cost: 710,
    story: 'A railway porter in Mons put aside the best of a consignment for Jules. In return he asked for a cradle.',
    description: 'Soft vanilla, fine oak and a mellow finish. Less tang and wild hay.',
    oakEffect: [-10, -10, 1, 7, 8, -4, 7],
  },
]

// id is the chalk number on the rack. A cask keeps its own number when
// it moves. Untouched barrels in older saves still occupy their first slot.
export const identity = b => b.oakId ?? b.id
export const effect = b => b.oakEffect ?? null
export const stores = s => s.cooper?.stored ?? []

export function offer(s) {
  if (s.cooper?.bought === s.turn) return null
  // An odd stride visits all eight suppliers before the route repeats.
  const stride = 1 + 2 * ((s.seed >>> 8) % 4)
  const index = ((s.seed >>> 0) + stride * s.turn) % families.length
  const item = families[index]
  const discount = 30 * standings(s).find(p => p.person === 'Jules Peeters').trust
  return {
    ...item, oakEffect: item.oakEffect.slice(),
    oakId: s.barrels.length + stores(s).length + 1,
    cost: item.cost - discount, discount,
  }
}

function emptySlot(s, id) {
  const b = s.barrels[id - 1]
  if (!b || b.id !== id) throw new Error('Choose a place on the rack.')
  if (b.liters !== 0) throw new Error('Only empty casks can be moved.')
  return b
}

const date = s => ['Winter','Spring','Summer','Autumn'][s.turn % 4] + ' ' + (1900 + Math.floor(s.turn / 4))

function exchange(s, outgoing, incoming, index, message) {
  const id = outgoing.id
  const stamp = date(s) + ' · '
  outgoing.oakId = identity(outgoing)
  outgoing.id = 0
  outgoing.history.unshift(stamp + 'Moved to the cooper’s store from rack ' + id + '.')
  s.cooper.stored[index] = outgoing
  incoming.id = id
  incoming.history.unshift(stamp + message)
  s.barrels[id - 1] = incoming
  // The apprentice's comparison belongs to a particular fill, never to a
  // different barrel that happens to have the same fill count in that slot.
  delete s.family.tastes[id]
  s.log.unshift(stamp + message)
  return message
}

export function purchase(s, slotId) {
  const item = offer(s)
  if (!item) throw new Error('Jules will bring another cask next season.')
  const outgoing = emptySlot(s, slotId)
  if (s.cash < item.cost) throw new Error('You need more cash for this cask.')
  const incoming = {
    ...item, id: slotId, liters: 0, age: 0, batch: '', fruit: '', fills: 0,
    sampled: -1, profile: item.oakEffect.map(() => 0),
    history: [`Before purchase · ${item.wood}, once home to ${item.previous.toLowerCase()}. ${item.story}`],
  }
  s.cash -= item.cost
  s.cooper ??= { stored: [] }
  s.cooper.bought = s.turn
  return exchange(s, outgoing, incoming, stores(s).length,
    `Bought “${item.name}” from Jules for Fr ${item.cost}. Cask No. ${item.oakId} is on rack ${slotId}.`)
}

export function swap(s, slotId, index) {
  const outgoing = emptySlot(s, slotId)
  const incoming = stores(s)[index]
  if (!Number.isInteger(index) || incoming?.liters !== 0) throw new Error('Choose an empty cask from the store.')
  return exchange(s, outgoing, incoming, index,
    `Brought cask No. ${identity(incoming)} back to rack ${slotId}. Jules is keeping No. ${identity(outgoing)} for us.`)
}
