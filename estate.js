// Order on the cutaway plan. Each location is also a destination in Walk.
export const rooms = [
  {id:'cellar', name:'Cellar', floor:'Lower level', symbol:'cellar',
    object:'The cellar key', art:'key',
    clue:'Stand with your back to the oak rack. Look for brass on the right side of the arch to the long cellar.',
    memory:'The teeth are worn smooth. A slip of paper tied to the bow reads, “Lucie, the cellar is yours tonight. I’ll leave a lamp in the window.”'},
  {id:'hall', name:'Brewhouse', floor:'Ground floor', symbol:'brew',
    object:'The stopped watch', art:'watch',
    clue:'Go around the copper kettle. Someone left a chain on the little writing desk.',
    memory:'The hands have stopped at ten past four. Inside the cover, Lucie scratched a date and five words. “He stayed until first light.”'},
  {id:'attic', name:'Coolship attic', floor:'Upper level', symbol:'moon',
    object:'The little bell', art:'bell',
    clue:'Follow the long edge of the copper pan. Look up along the shuttered wall for a little hanging bell.',
    memory:'One ring to wake the household. Two for the neighbours. Lucie’s children tell of a night she rang it until half the village came to breakfast.'},
  {id:'taproom', name:'Taproom', floor:'Ground floor', symbol:'flight',
    object:'The ace of hearts', art:'ace',
    clue:'The card at the whist table is a decoy. Turn around and look above the sideboard for a frame.',
    memory:'On the back of the card, in the same hand as our oldest ledger, “For Lucie, who won our first game and let me think I’d won the second.”'}
]
export const destinations={
  cellar:{up:1}, hall:{down:0,up:2,taproom:3}, attic:{down:1}, taproom:{hall:1}
}
export const countFinds=s=>rooms.filter(r=>s.keepsakes?.[r.id]!=null).length
export const complete=s=>countFinds(s)===rooms.length
export function collect(s,index) {
  const item=rooms[index]
  if(!item)throw new Error('That room is not on the plan.')
  if(s.keepsakes?.[item.id]!=null)return false
  s.keepsakes??={}
  s.keepsakes[item.id]=s.turn
  const stamp=['Winter','Spring','Summer','Autumn'][s.turn%4]+' '+(1900+Math.floor(s.turn/4))
  s.log.unshift(stamp+' · '+item.object+' · '+item.memory)
  if(complete(s))s.log.unshift(stamp+' · The four keepsakes led us to the old house brew, Lucie’s Vigil.')
  return true
}
