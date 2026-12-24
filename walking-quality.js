// The 3D world and the HTML controls are separate layers. Only the world
// changes resolution. Keep the same buffer across short stops and swipes.
export const qualityModes=['auto','smooth','detail']
export const validMode=mode=>qualityModes.includes(mode)?mode:'auto'

export function walkingBudget(){
  let tier=0,count=0,slow=0,verySlow=0,fast=0
  function clear(){count=slow=verySlow=fast=0}
  return {
    reset(){tier=0;clear()},
    sample(ms){
      // Ignore one-off loads, returning to the tab and long idle frames.
      if(ms<=0||ms>180){clear();return}
      count++
      if(ms>23)slow++
      if(ms>38)verySlow++
      fast=ms<19?fast+1:0
      // Repeated misses matter, an isolated dropped frame does not.
      // A browser capped at 30 Hz need not drop to the lowest tier.
      if(count>=10){
        if(verySlow>=5&&tier<2){tier=2;clear()}
        else if(slow>=6&&tier===0){tier=1;clear()}
        else count=slow=verySlow=0
      }
      if(fast>=240&&tier>0){tier--;clear()}
    },
    get tier(){return tier}
  }
}

export function worldRatio(dpr,width,height,software,phone,walking,mode,tier){
  const full=Math.min(dpr,1.65,Math.sqrt((software?1450000:2200000)/(width*height)))
  if(!walking||mode==='detail')return full
  const pixels=width*height
  if(mode==='smooth')return Math.min(full,.86,Math.sqrt(460000/pixels))
  if(software)return Math.min(full,.75)
  if(!phone&&!tier)return full
  const target=[1.15,1,.85][tier]
  const cap=phone?[650000,540000,440000][tier]:1150000
  return Math.min(full,target,Math.sqrt(cap/pixels))
}
