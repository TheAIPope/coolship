// Real elapsed time, separate from the accelerated seasons in the cellar.
// Reconstruct the same pan after losing focus or re-opening a saved winter.
export const nightLength=180
import {flowTime,pourAt} from './pan-volume.js'
export {flowTime}
const clamp=t=>Math.min(1,Math.max(0,t))
function ease(t){const x=clamp(t);return x*x*(3-2*x)}
export function nightAt(start,now=Date.now()){
  const elapsed=Math.min(nightLength,Math.max(0,(now-start)/1000))
  const pour=pourAt(elapsed)
  const heat=ease((elapsed-2)/41)*(1-ease((elapsed-133)/47))
  const remaining=Math.ceil(nightLength-elapsed)
  const clock=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')
  const title=elapsed<6?'First splash':elapsed<flowTime?'Filling the pan':elapsed<157?'Steam rising':elapsed<nightLength?'First light':'Dawn'
  return {elapsed,remaining,clock,...pour,heat,title}
}
