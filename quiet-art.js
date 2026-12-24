// The visitor's glass. The rack keeps its normal taps, shadows and texture
// maps. The guide clips a tasting shelf to the chosen cask for this pour.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sampleCock,restingGlass,sampleFlow,sampleHeight} from './drawtap.js'

// Match the two fixed taps in barrels.js. Other casks take a removable
// sample cock, to the right of the old bung. Distances here are metres.
function nozzle(id){
  const x=((id-1)%3-1)*2 + (id===2?-.29:.274)
  const y=(id<=3?3.212:1.25)-.533
  return {x,y}
}
export function quietView(id){
  const {x,y}=nozzle(id)
  return {eye:[x-.18,y+.122,1.97],target:[x,y-.07,1.19],fov:51}
}

// A gilded measure on the *near wall* of the tumbler. The meniscus
// meets it in perspective, including when the phone turns sideways.
// One transparent draw, independent of render resolution and text size.
function measure(glass){
  const arc=new T.CylinderGeometry(1,1,3,32,1,true,-1.52,2.58)
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=vec2(uv.x*2.-1.,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 a=abs(p);
        float line=max(a.x-.78,(a.y-.12)*.13);
        float pointers=max(a.x-.86,a.y*.19+.60-a.x);
        float d=min(line,pointers);
        float aa=max(fwidth(d),.001);
        float edge=smoothstep(-aa,aa,d);
        float shine=.5+.5*cos(p.x*17.+.67);
        vec3 gold=mix(vec3(1.,.73,.24),vec3(1.,.98,.83),shine);
        float opacity=1.-smoothstep(.021-aa,.021+aa,d);
        gl_FragColor=vec4(mix(gold,vec3(.18,.079,.025),edge),opacity);
      }`
  })
  const guide=new T.Mesh(arc,m)
  guide.renderOrder=5
  glass.add(guide)
  return y=>{
    guide.position.y=y
    const radius=6.24+(8.32-6.24)*(y-1.95)/(21.14-1.95)+.04
    guide.scale.set(radius,1,radius)
  }
}

// Two iron rests reach from the rack crossbeam to the front of the shelf.
// Batch them with their studs so the prop adds a single opaque draw.
function ironRests(shelf){
  const parts=[]
  for(const x of [-14,14]){
    parts.push(new T.BoxGeometry(3.26,.72,54).translate(x,-35,-12),
      new T.BoxGeometry(3.26,3.3,.52).translate(x,-33.7,14.76),
      new T.CylinderGeometry(.66,.70,.52,6).rotateX(Math.PI/2).translate(x,-33.7,15.18))
  }
  const iron=new T.MeshPhongMaterial({color:0x665343,specular:0xbda482,shininess:29})
  shelf.add(new T.Mesh(mergeGeometries(parts),iron))
}

// Like the stain painted into the two fixed cask heads in barrels.js.
function contact(tap){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float seal=1.-smoothstep(6.,10.,length(p));
        float shadow=1.-smoothstep(3.,13.,length(p-vec2(3.,-4.)));
        gl_FragColor=vec4(.068,.027,.012,.53*seal+.43*shadow);
      }`
  })
  const wash=new T.Mesh(new T.PlaneGeometry(34,34),m)
  wash.position.set(0,7.3,-16.52)
  wash.renderOrder=1
  tap.add(wash)
}

export function quietArt(scene){
  const fixed=scene.children.find(o=>o.userData.cock)?.userData
  const portable=sampleCock(0,0)
  contact(portable)
  const shelf=new T.Group()
  shelf.scale.setScalar(.01) // all drawtap geometry is in centimetres
  ironRests(shelf)
  const {glass,shade,uniforms,setLiquid}=restingGlass(shelf,fixed?.shelf??null)
  shade.position.y=-30.98 // between the shelf at -31 and the foot at -30.96
  const {jet,spray}=sampleFlow(uniforms)
  const mark=measure(glass)
  shelf.add(jet,spray)
  portable.visible=shelf.visible=false
  scene.add(portable,shelf)
  let id,key
  function draw({id:next,fill=0,pouring=false,goal=.5}={}){
    if(next!==id){
      if(key)key.rotation.y=0
      id=next
      shelf.visible=!!id
      portable.visible=!!id&&id!==2&&!(id===4&&fixed)
      key=portable.visible?portable.userData.key:id===4?fixed?.cock.userData.key:null
      if(id){
        const {x,y}=nozzle(id)
        shelf.position.set(x,y,1.207)
        portable.position.copy(shelf.position)
      }
    }
    if(!id)return
    setLiquid(fill)
    uniforms.time.value=performance.now()*.001%60
    uniforms.pour.value=pouring?1:0
    uniforms.goal.value=1.86+sampleHeight(goal)
    mark(uniforms.goal.value)
    jet.visible=!!pouring
    spray.visible=!!pouring&&fill>.02
    if(key)key.rotation.y=pouring?1.45:0
  }
  function dispose(){
    draw({id:null})
    const materials=new Set()
    for(const group of [portable,shelf]){
      scene.remove(group)
      group.traverse(obj=>{
        if(!obj.isMesh)return
        obj.geometry.dispose()
        materials.add(obj.material)
      })
    }
    // The wood map still belongs to the working cask on the rack.
    for(const m of materials)m.dispose()
  }
  return {draw,dispose}
}
