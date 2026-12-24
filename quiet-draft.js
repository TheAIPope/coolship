// A little strip of striped sack linen on a cord below the rafter.
// The travel of each short fold lags behind the one above it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function quietDraft(scene){
  const hanger=new T.Group()
  hanger.position.set(-.76,2.76,0)
  hanger.visible=false
  scene.add(hanger)
  const fitting=mergeGeometries([
    new T.CylinderGeometry(.022,.022,.115,8).translate(0,.78,0),
    new T.TorusGeometry(.048,.012,6,16).translate(0,.693,0),
    new T.CylinderGeometry(.009,.01,.625,8).translate(0,.338,0),
    new T.TorusGeometry(.033,.011,6,12).translate(0,.027,0)
  ])
  const brass=new T.MeshPhongMaterial({color:0xb4955d,specular:0xd6a963,shininess:27})
  hanger.add(new T.Mesh(fitting,brass))

  // Integrate along a fixed length. A stronger breeze lifts the tail,
  // without stretching the cloth or needing a physics step in the game loop.
  const n=23, geometry=new T.PlaneGeometry(1,1,2,n)
  const points=geometry.attributes.position
  points.setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Float32Array(points.count*3),3)
  const cream=new T.Color(0xffe5b2),stitch=new T.Color(0xad3321)
  for(let i=0;i<points.count;i++){
    const row=Math.floor(i/3)
    const tint=[5,6,17,18,20,21].includes(row)?stitch:cream
    colors.setXYZ(i,tint.r,tint.g,tint.b)
  }
  geometry.setAttribute('color',colors)
  const linen=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x492411})
  const strip=new T.Mesh(geometry,linen)
  strip.frustumCulled=false
  hanger.add(strip)
  let clock=0,breeze=0,side=1
  function tick(seconds){
    if(!hanger.visible)return
    clock=seconds
    const swing=Math.atan(1.12*Math.pow(breeze,1.75))
    const beat=clock*(2.7+3.15*breeze)
    let x=0,y=0,z=0
    for(let i=0;i<=n;i++){
      const t=i/n
      const wave=beat-8.7*t
      const curl=Math.sin(wave)+.45*Math.cos(wave*1.76)
      const angle=swing*(.81+.33*t)+(.022+.135*breeze)*curl*(.4+.6*t)
      const a=Math.sin(angle), b=Math.cos(angle)
      if(i){
        x+=side*.76*a/n
        y-=b/n
        z-=.65*a/n
      }
      const width=.081*Math.min(1,.21+5*t)
      const twist=Math.sin(wave-.6)*(.36+.13*breeze)
      for(let j=-1;j<=1;j++){
        const w=j*width
        points.setXYZ(i*3+1+j,x+b*w,y+side*.76*a*w,z+twist*w+(j===0?.012:0))
      }
    }
    points.needsUpdate=true
    geometry.computeVertexNormals()
  }
  function draw(opening,wind=3){
    hanger.visible=opening!=null
    if(!hanger.visible)return
    breeze=Math.min(2,Math.max(0,opening*6/wind))
    side=wind===3?-1:1
    tick(clock)
  }
  function dispose(){
    scene.remove(hanger)
    fitting.dispose()
    brass.dispose()
    geometry.dispose()
    linen.dispose()
  }
  return {draw,tick,dispose}
}
