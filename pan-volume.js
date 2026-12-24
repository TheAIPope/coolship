// Metres and seconds in the playable loft. The family only takes a share
// of this kettle run. Barrel inventory is independent of the pan animation.
export const pan={width:4.31,length:6.4,floor:.755,depth:.18,x:1.524,z:2.536}
export const flowTime=122
const openFor=3,closeFor=6
const jetFlight=.16,screenDelay=.8,panDelay=1
export const shutoff=flowTime-panDelay
const effective=shutoff-(openFor+closeFor)/2
const area=pan.width*pan.length
export const peakRate=area*pan.depth/effective
const clamp=t=>Math.max(0,Math.min(1,t))
function rate(t){
  const a=clamp(Math.min(t/openFor,(shutoff-t)/closeFor))
  return a*a*(3-2*a)
}
// Exact integral of the smooth opening and closing valve. Evaluating the
// volume at a timestamp avoids depending on the frame rate or missed frames.
const integral=u=>u*u*u*(1-u*.5)
function amount(t){
  if(t<=0)return 0
  if(t<openFor)return openFor*integral(t/openFor)
  if(t<=shutoff-closeFor)return t-openFor/2
  if(t<shutoff)return effective-closeFor*integral((shutoff-t)/closeFor)
  return effective
}

// The first shallow sheet spreads from the strainer. Compute the area of
// a circular front clipped by the pan walls, using four quarter circles.
const corners=[pan.width/2-pan.x,pan.width/2+pan.x].flatMap(x=>
  [pan.length/2-pan.z,pan.length/2+pan.z].map(z=>[x,z]))
const far=Math.hypot(pan.width/2+pan.x,pan.length/2+pan.z)
function quarter(r,w,h){
  if(r*r>=w*w+h*h)return w*h
  const x=Math.min(w,r)
  const flat=h<r?Math.sqrt(r*r-h*h):0
  const arc=d=>(d*Math.sqrt(Math.max(0,r*r-d*d))+r*r*Math.asin(Math.min(1,d/r)))*.5
  return flat*h+arc(x)-arc(flat)
}
function radius(coverage){
  if(coverage>=1)return far+.25
  if(coverage<=0)return 0
  let low=0,high=far
  for(let i=0;i<16;i++){
    const r=(low+high)*.5
    let wet=0
    for(const [w,h] of corners)wet+=quarter(r,w,h)
    if(wet<coverage*area)low=r
    else high=r
  }
  return (low+high)*.5
}

export function pourAt(seconds){
  const t=Math.max(0,Math.min(flowTime,seconds))
  const filled=amount(t-panDelay)/effective
  // A 12 mm film reaches the far corner. After that the pan has a
  // constant cross section and every extra litre raises it equally.
  const depth=Math.max(pan.depth*filled,.012*Math.sqrt(filled*pan.depth/.012))
  const covered=depth?Math.min(1,pan.depth*filled/depth):0
  const flow=rate(t)
  const impact=rate(t-jetFlight)
  const runoff=rate(t-panDelay)
  // Inventory in the basket is the difference between cumulative arrivals
  // and departures. The last drops reach the pan after the valve shuts.
  const retained=peakRate*(amount(t-jetFlight)-amount(t-screenDelay))
  return {filled,flow,impact,runoff,retained,depth,covered,
    level:pan.floor+depth,reach:radius(covered),
    lead:clamp(t/jetFlight),trail:clamp((t-shutoff)/jetFlight)}
}

// Still views and the short film specify a volume instead of a live clock.
export function pourForFill(fraction){
  if(fraction<=0)return pourAt(0)
  if(fraction>=1)return pourAt(flowTime)
  let low=0,high=shutoff
  for(let i=0;i<30;i++){
    const t=(low+high)*.5
    if(amount(t)<fraction*effective)low=t
    else high=t
  }
  return pourAt((low+high)*.5+panDelay)
}
