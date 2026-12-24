import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Local +z goes away from the brewhouse. Distances and heights are metres.
// The level landings meet the room floors at both ends of each flight.
// Each opening has brick/wood returns at ±.93m and 2.66m. Recess the
// passage inside them, otherwise both materials win the same depth samples.
const rise=.18, run=.285, landing=.635, steps=18, width=.91, head=2.635
const pi=Math.PI, v=(...a)=>new T.Vector3(...a)
const {clamp,smoothstep}=T.MathUtils

function flare(){
  const n=64, pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const r=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32
    const halo=.81*Math.exp(-10*r*r)+.19*Math.exp(-4*r*r)
    pixels.set([255,199,126,255*halo],4*i)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function bridges({software,environment,invalidate}){
  const scene=new T.Scene()
  scene.name='Passages'
  if(environment)scene.environment=environment
  const loader=new T.TextureLoader()
  const finish=(name)=>{
    const map=name?loader.load('materials/'+name+'.jpg',invalidate):null
    if(map){
      map.colorSpace=T.SRGBColorSpace
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=software?1:4
    }
    return new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false})
  }
  const wood=finish('rough_wood'), brick=finish('factory_brick'), tile=finish('worn_tile_floor')
  const metal=finish(), light=finish(), halo=flare(), glows=[]
  const oak=0xe5ac75, iron=0x443b36, gold=0xbe8747

  function passage(name,origin,yaw,len,stair=false){
    const axis=new T.Group()
    axis.name=name
    axis.position.set(...origin)
    axis.rotation.y=yaw
    scene.add(axis)
    const drop=stair?-(rise*steps):0
    const slope=z=>drop*clamp((z-landing)/(len-landing*2),0,1)
    const attic=origin[1]>0
    const lamps=(stair?[[1,1.32],[-1,4.93]]:[[attic?-1:1,1.27]]).map(([sign,z])=>v(.70*sign,slope(z)+2.035,z))
    const batches=new Map()
    const direction=v(),normal=v(),dye=new T.Color()

    // Bake falloff, gilded edges and the spill from the two doorways into
    // each vertex. The adjoining rooms retain their own lighting rigs.
    function add(g,mat,tint,gain=1){
      const {position:p,normal:n}=g.attributes
      const colors=new T.BufferAttribute(new Float32Array(3*p.count),3)
      dye.set(tint)
      for(let i=0;i<p.count;i++){
        if(mat===light){colors.setXYZ(i,dye.r,dye.g,dye.b);continue}
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
        normal.fromBufferAttribute(n,i)
        const h=y-slope(z)
        const edge=width-Math.abs(x)
        const shade=(.51+.49*smoothstep(edge+Math.abs(h)*.57,0,.47))*
          (.53+.47*smoothstep(head-h+Math.max(0,edge),0,.42))
        const upper=.99*Math.exp(-z*1.32), lower=.96*Math.exp((z-len)*1.39)
        const fill=.20+.08*normal.y+.06*Math.abs(normal.z)
        const base=fill+upper*(.92+.25*normal.y-.28*normal.z)
        const end=lower*(.94+.24*normal.y+.27*normal.z)
        let warm=0
        for(const lamp of lamps){
          direction.set(lamp.x-x,lamp.y-y,lamp.z-z)
          const d2=direction.lengthSq()
          const incidence=Math.max(0,normal.dot(direction.normalize()))
          const cone=.24+.76*smoothstep(direction.y,-.38,.48)
          warm+=(.08+.92*incidence)*cone*2.95/(.47+d2)
        }
        const power=gain*shade
        colors.setXYZ(i,
          dye.r*power*(base+warm+end*(attic?.56:1)),
          dye.g*power*(base*.93+warm*.57+end*(attic?.8:.87)),
          dye.b*power*(base*.84+warm*.27+end*(attic?1.26:.79)))
      }
      g.setAttribute('color',colors)
      if(!batches.has(mat))batches.set(mat,[])
      batches.get(mat).push(g)
    }
    function box(mat,tint,x,y,z,w,h,d,pitch=0,gain=1){
      const g=new T.BoxGeometry(w,h,d)
      const {position:p,uv,normal:n}=g.attributes
      for(let i=0;i<uv.count;i++){
        let a=(n.getX(i)?p.getZ(i)+z:p.getX(i)+x)
        let b=(n.getY(i)?p.getZ(i)+z:p.getY(i)+y)
        // Saw cuts along a member, with a fresh grain for every plank.
        if(mat===wood&&w>h&&w>d)[a,b]=[b+z*.87,a+y*.72]
        else if(mat===wood&&d>h&&d>w&&n.getX(i))[a,b]=[b+x*.93,a]
        uv.setXY(i,a/1.37,b/1.37)
      }
      add(g.rotateX(pitch).translate(x,y,z),mat,tint,gain)
    }
    function rod(mat,tint,start,end,r,sides=8){
      const a=v(...start),b=v(...end)
      const vector=b.clone().sub(a)
      const g=new T.CylinderGeometry(r,r,vector.length(),sides,1)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),vector.normalize()))
      add(g.translate(...a.lerp(b,.5).toArray()),mat,tint)
    }
    // These abut the floor and soffit at every point, including the two
    // slope changes. Brick courses stay horizontal down the stairwell.
    function surface(mat,tint,side,z0,z1,height,gain=1){
      const cols=Math.ceil((z1-z0)/.116),rows=side?26:12
      const g=new T.PlaneGeometry(1,1,cols,rows)
      const {uv,position:p}=g.attributes
      for(let i=0;i<p.count;i++){
        const z=z0+(z1-z0)*uv.getX(i),t=uv.getY(i)
        const x=side?side*width:(t-.5)*width*2
        const y=height+slope(z)+(side?t*(head+.29)-.29:0)
        p.setXYZ(i,x,y,z)
        uv.setXY(i,(side?z:x)/1.93,(side?y:z)/1.93)
      }
      if(side<0||!side&&height>0){
        const ids=g.index.array
        for(let i=0;i<ids.length;i+=3)[ids[i],ids[i+1]]=[ids[i+1],ids[i]]
      }
      g.computeVertexNormals()
      add(g,mat,tint,gain)
    }
    const zones=stair?[[0,landing],[landing,len-landing],[len-landing,len]]:[[0,len]]
    for(const z of [.027,len-.027]){
      const floor=slope(z)
      for(const s of [-1,1])box(wood,0x784323,s*.932,floor+1.32,z,.062,2.68,.061)
      box(wood,0x865335,0,floor+2.655,z,1.95,.062,.061)
    }
    for(const [a,b] of zones){
      for(const side of [-1,1])surface(brick,attic?0xdbdde0:0xefdbcc,side,a,b,0)
      surface(brick,0xd8b091,0,a,b,head)
      if(!attic&&(!stair||a!==landing))surface(tile,0xf9e1c3,0,a,b,0,2.08)
    }
    // Worn cast nosings, individually joined risers and a descending rail.
    if(stair){
      for(let i=0;i<steps;i++){
        const z=landing+i*run,y=-rise*(i+1)
        box(wood,i%3?oak:0xd79a68,0,y-.033,z+run/2,1.86,.066,run,0,1.57)
        box(wood,0xa27a54,0,y+rise/2,z+.012,1.86,rise,.024)
        box(metal,iron,0,y-.012,z+run-.008,1.86,.036,.027)
        box(metal,0x887464,0,y+.002,z+run-.029,1.86,.004,.018)
      }
      for(const sign of [-1,1]){
        const x=sign*.793
        for(const [z0,z1] of zones){
          const a=slope(z0),b=slope(z1)
          const distance=Math.hypot(z1-z0,b-a)
          box(wood,0x855e42,sign*.901,(a+b)*.5,(z0+z1)/2,.072,.44,distance,Math.atan2(a-b,z1-z0))
          rod(wood,oak,[x,a+.98,z0],[x,b+.98,z1],.053,12)
        }
        for(let i=0;i<=steps;i+=3){
          const z=landing+i*run,y=slope(z)+.98
          rod(metal,iron,[sign*.926,y-.132,z],[x,y-.132,z],.023)
          rod(metal,iron,[x,y-.132,z],[x,y-.027,z],.019)
          rod(metal,gold,[sign*.926,y-.132,z],[sign*.895,y-.132,z],.072,12)
          rod(metal,gold,[x,y-.015,z+.025],[x,y+.015,z-.025],.056,12)
        }
      }
    }else{
      if(attic){
        for(let i=0;i<12;i++)box(wood,i%2?oak:0xc89b70,0,-.055,.1+.2*i,1.86,.11,.2,0,1.62)
      }
      for(const sign of [-1,1]){
        if(!attic){
          for(let j=0;j<12;j++)box(wood,j%2?0xbb8859:0x9a693e,.91*sign,.55,j*.2+.1,.06,1.1,.2)
          box(wood,oak,.884*sign,1.12,len/2,.097,.091,len)
        }
        box(wood,0xaf7851,.897*sign,.087,len/2,.08,.174,len)
      }
    }

    // Low segmental arches, built of distinct voussoirs and a central key.
    for(const z of (stair?[.32,2.04,3.25,4.47,6.08]:[.34,2.06])){
      const floor=slope(z)
      for(const sign of [-1,1]){
        box(brick,0xc99e78,sign*.905,floor+1.11,z,.088,2.54,.18)
        box(metal,iron,sign*.869,floor+2.295,z,.137,.084,.23)
      }
      for(let j=-5;j<=5;j++){
        const a=j*.126
        const g=new T.BoxGeometry(.183,j===0?.212:.153,.184)
        const uv=g.attributes.uv
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.096+a,uv.getY(i)*.083+z)
        g.rotateZ(-a).translate(1.426*Math.sin(a),floor+1.17+1.426*Math.cos(a),z)
        add(g,brick,j===0?0xeed5b6:j%2?0xc3a083:0xa88a6d)
      }
    }
    // Enamelled shades and brass wire guards. Small independent halos
    // flicker without recompiling materials or adding lights to the rooms.
    for(const point of lamps){
      const {x,y,z}=point, side=Math.sign(x)
      rod(metal,iron,[side*.93,y+.244,z],[side*.865,y+.244,z],.096,12)
      rod(metal,gold,[side*.865,y+.244,z],[x,y+.244,z],.021)
      rod(metal,gold,[x,y+.244,z],[x,y+.069,z],.024)
      add(new T.CylinderGeometry(.053,.163,.062,18).translate(x,y+.102,z),metal,0x394238)
      add(new T.TorusGeometry(.158,.009,4,18).rotateX(pi/2).translate(x,y+.069,z),metal,gold)
      add(new T.SphereGeometry(.081,12,8).scale(1,1.48,1).translate(x,y-.004,z),light,0xffe8ae)
      for(let i=0;i<5;i++){
        const a=i*2*pi/5
        rod(metal,iron,[x+.112*Math.cos(a),y+.071,z+.112*Math.sin(a)],
          [x+.086*Math.cos(a),y-.133,z+.086*Math.sin(a)],.005,5)
      }
      add(new T.TorusGeometry(.087,.007,4,16).rotateX(pi/2).translate(x,y-.133,z),metal,iron)
      const glow=new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false})
      const aura=new T.Sprite(glow)
      aura.position.set(x-side*.111,y,z)
      aura.scale.set(1.01,1.03,1)
      axis.add(aura)
      glows.push(glow)
    }
    for(const [mat,geometries] of batches){
      axis.add(new T.Mesh(mergeGeometries(geometries),mat))
      for(const geometry of geometries)geometry.dispose()
    }
    return axis
  }
  const passages={
    0:passage('Cave',[-.65,0,7.7],0,6.4,true),
    3:passage('Estaminet',[-6,0,4.65],-pi/2,2.4),
    2:passage('Grenier',[6,2.72,-2.735],pi/2,2.4)
  }
  return {scene,passages,tick(seconds){
    for(let i=0;i<glows.length;i++)glows[i].opacity=.59+.022*Math.sin(seconds*5.18+i*1.17)
  }}
}
