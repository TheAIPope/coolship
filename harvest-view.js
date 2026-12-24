import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One small orthographic studio, rendered on demand. Cache the individual
// fruit after the first visit so sliding them on the tray costs no GL frames.
const pictures=new Map()
const vec=(...xyz)=>new T.Vector3(...xyz)
let studio
function makeStudio(){
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)return null
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true})
  renderer.setSize(160,160,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,16)
  scene.add(new T.HemisphereLight(0xfff8dd,0x553020,1.04))
  const light=(x,y,z,power,col)=>{
    const source=new T.DirectionalLight(col,power)
    source.position.set(x,y,z)
    scene.add(source)
  }
  light(-4,6,4,2.65,0xfff0cd)
  light(3,1,1,1.26,0xbfdfff)
  light(1,-3,-.4,1.71,0xf99852)
  camera.position.z=6
  return {scene,camera,renderer}
}
const shades=[0xbb1227,0xf4a02c,0xc32a43,0xd4ab46]
function model(kind,ripe){
  const g=new T.Group()
  function add(shape,c,gloss,high=0x55362b){
    const material=new T.MeshPhongMaterial({color:c,shininess:gloss,specular:high})
    const mesh=new T.Mesh(shape,material)
    g.add(mesh)
    return mesh
  }
  const pear=kind===3,berry=kind===2
  const colour=ripe?shades[kind]:0x88a550
  if(berry){
    const parts=[]
    for(const [i,[y,r,n]] of [[-.55,.1,4],[-.45,.286,7],[-.27,.395,10],[-.03,.456,11],[.208,.45,11],[.412,.391,10],[.51,.2,6]].entries()){
      for(let k=0;k<n;k++){
        const a=2*Math.PI*(k+i*.43)/n
        const radius=.142+.024*Math.cos(i*19+k*16)
        const p=new T.SphereGeometry(radius,12,8)
        p.translate(r*Math.cos(a),y+.024*Math.sin(7*a),r*Math.sin(a))
        parts.push(p)
      }
    }
    add(mergeGeometries(parts),colour,19,0x442922)
  }else{
    const shape=new T.SphereGeometry(.65,64,46)
    const p=shape.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=x*x+z*z
      const seam=Math.exp(-x*x*88)*Math.max(0,z)*.064
      const neck=pear?.77-.34*Math.tanh((y-.08)*5):1
      const top=y>0?(pear?.09:kind===0?.22:.125)*Math.exp(-r*18):0
      const indent=y<0?.08*Math.exp(-r*11):0
      const swell=1+.011*Math.sin(11*z)*Math.cos(11*x)*Math.sin(10*y)
      p.setXYZ(i,x*neck*swell,y*(pear?1.1:kind===1?1:.90)-top+indent,(z-seam)*neck*swell)
    }
    shape.computeVertexNormals()
    add(shape,colour,kind===0?56:18,kind===0?0x977475:0x3c312c)
    // Fine, irregular freckles baked into the skin.
    if(pear||kind===1){
      const pos=[]
      for(let i=0;i<p.count;i++)if(Math.sin(i*837.3)*Math.sin(i*431.5)>.80)pos.push(p.getX(i)*1.003,p.getY(i)*1.003,p.getZ(i)*1.003)
      const flecks=new T.BufferGeometry()
      flecks.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.add(new T.Points(flecks,new T.PointsMaterial({size:1.7,sizeAttenuation:false,color:0x754715,transparent:true,opacity:.64})))
    }
  }
  const shoot=pear?.72:berry?.55:kind===0?.67:.56
  const stalk=new T.CatmullRomCurve3([vec(0,shoot-.28,.02),vec(.02,shoot,.04),vec(.17,shoot+.27,.105)])
  add(new T.TubeGeometry(stalk,12,.029,7,false),0x715032,15)
  if(ripe){
    // A folded leaf and visible vein are the ripeness cue independent of colour.
    const vein=[],strip=[],rib=[]
    for(let i=0;i<=12;i++){
      const t=i/12
      const w=Math.sin(t*Math.PI)*.197
      const mid=vec(.084-.77*t,shoot+.188-.304*t+.10*Math.sin(Math.PI*t),.20+.105*Math.sin(Math.PI*t))
      vein.push(mid)
      for(const side of [-1,0,1])strip.push(mid.x+w*side*.33,mid.y-w*side,mid.z-.12*Math.abs(side)*Math.sin(t*Math.PI))
      if(i<12)for(let j=i*3;j<=i*3+1;j++)rib.push(j,j+1,j+3,j+1,j+4,j+3)
    }
    const leaf=new T.BufferGeometry()
    leaf.setAttribute('position',new T.Float32BufferAttribute(strip,3))
    leaf.setIndex(rib)
    leaf.computeVertexNormals()
    add(leaf,0x547735,10).material.side=T.DoubleSide
    add(new T.TubeGeometry(new T.CatmullRomCurve3(vein),12,.01,5,false),0xb5b65c,15)
  }
  return g
}
function paint(canvas,kind,ripe,variant){
  const pen=canvas.getContext('2d')
  if(studio===undefined)studio=makeStudio()
  if(!studio||studio.renderer.getContext().isContextLost()){
    const grad=pen.createRadialGradient(55,50,7,80,80,62)
    grad.addColorStop(0,'#fff2d2')
    grad.addColorStop(.28,ripe?'#'+shades[kind].toString(16):'#879441')
    grad.addColorStop(1,'#36170f')
    pen.fillStyle=grad
    pen.beginPath()
    pen.ellipse(80,88,47,48,0,0,Math.PI*2)
    pen.fill()
    if(ripe){
      pen.fillStyle='#abc456'
      pen.beginPath();pen.ellipse(60,34,34,13,.32,0,Math.PI*2);pen.fill()
    }
    return
  }
  const {renderer,camera,scene}=studio
  const fruit=model(kind,ripe)
  fruit.rotation.set(.12+variant*.04,.32*Math.cos(variant*5),.44*Math.sin(variant*4.78))
  fruit.position.set(.025,-.078,.04)
  fruit.scale.setScalar(ripe?1.04:.83)
  scene.add(fruit)
  renderer.render(scene,camera)
  pen.drawImage(renderer.domElement,0,0)
  scene.remove(fruit)
  for(const mesh of fruit.children){mesh.geometry.dispose();mesh.material.dispose()}
}
export function drawFruit(canvas,kind,id,ripe){
  const variant=id%3,key=kind+'/'+ripe+'/'+variant
  if(!pictures.has(key)){
    const item=document.createElement('canvas')
    item.width=item.height=160
    paint(item,kind,ripe,variant)
    pictures.set(key,item)
  }
  canvas.getContext('2d').drawImage(pictures.get(key),0,0)
}
