// One rehearsal, reset to the same January morning for every comparison.
// The family needs Fr 600 for two barrels of Old Rafters. Their first
// café order is within reach if Louise recognises the old oak.
import {newGame,extend,advance,harvest,release,layDown} from './sim.js'

export function birthdayCellar(){
  const s=newGame(1903)
  extend(s)
  advance(s);advance(s)
  harvest(s,4)
  while(s.turn<6)advance(s)
  release(s,{4:20},'Cherry Sunday')
  layDown(s,{1:60},'Sunday Lace')
  layDown(s,{4:60},'Red Bell')
  while(s.turn<12)advance(s)
  s.cash=50
  s.rep=1
  return s
}
