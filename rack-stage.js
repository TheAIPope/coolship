import * as T from 'three'
import {rackCrate} from './bond.js'

// The same six marked cases used on the walk. A shallow perspective lets
// the player see the glass in the top case without hiding a lower label.
export function rackStage(canvas){
  if(document.body.classList.contains('fallback'))return null
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(21,1,.1,30)
  const loader=new T.TextureLoader(), owned=[],paint=[]
  let frame=0,moving=null,closed=false,view
  const render=()=>{if(!closed&&view)renderer.render(scene,camera)}
  function timber(asset,color){
    const map=loader.load('materials/'+asset+'.jpg',render)
    map.colorSpace=T.SRGBColorSpace
    const mat=new T.MeshLambertMaterial({map,color})
    owned.push(map,mat)
    return mat
  }
  const oak=timber('rough_wood',0xd7aa87),brick=timber('factory_brick',0x987964)
  const brass=new T.MeshStandardMaterial({color:0xae8554,metalness:.43,roughness:.54})
  const geometry=new T.BoxGeometry(),stud=new T.SphereGeometry(.027,8,6)
  owned.push(geometry,brass,stud)
  const frameGroup=new T.Group(),boxes=new T.Group()
  scene.add(frameGroup,boxes,new T.HemisphereLight(0xfff5de,0x986746,1.05))
  const light=new T.PointLight(0xffe3bc,6,5,1.8)
  light.position.set(-.58,2.3,1.3)
  scene.add(light)
  function panel(x,y,z,w,h,d,material=oak){
    const board=new T.Mesh(geometry,material)
    board.scale.set(w,h,d)
    board.position.set(x,y,z)
    frameGroup.add(board)
  }
  function build(n){
    frameGroup.clear()
    const width=n*1.125
    panel(0,.8,-.51,width+2,3,.16,brick)
    for(let i=0;i<=n;i++){
      const x=facing(i,n)-.5625
      panel(x,.766,-.06,i%2?.058:.112,1.66,.86)
      for(const y of [.025,1.52]){
        const pin=new T.Mesh(stud,brass)
        pin.position.set(x,y,.445)
        frameGroup.add(pin)
      }
    }
    for(const y of [0,1.545])panel(0,y,0,width+.14,.115,.86)
  }
  const facing=(i,n)=>(i+.5-n/2)*1.125
  function size(){
    if(!view||closed)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const scale=Math.min(2,devicePixelRatio||1)
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    camera.aspect=w/h
    const fovHeight=Math.max(1.74,(view.length*1.125+.16)/camera.aspect)
    const z=.4+fovHeight/(2*Math.tan(camera.fov*Math.PI/360))
    camera.position.set(0,1.49,z)
    camera.lookAt(0,.77,.28)
    camera.updateProjectionMatrix()
    render()
  }
  const observer=new ResizeObserver(size)
  observer.observe(canvas)
  function tick(t){
    const u=Math.max(0,Math.min(1,(t-moving.start)/220))
    const v=moving.out?u:1-u
    const box=moving.box
    box.position.y=moving.y+(.21*v*v)
    box.position.z=v*.54
    box.rotation.x=-.16*v
    box.rotation.z=.04*v
    if(u<1)frame=requestAnimationFrame(tick)
    else {
      if(moving.out)boxes.remove(box)
      moving=null
    }
    render()
  }
  function draw(stacks,anim){
    cancelAnimationFrame(frame)
    moving=null
    if(stacks.length!==view?.length)build(stacks.length)
    view=stacks
    boxes.clear()
    for(const [i,column] of stacks.entries()){
      const out=anim?.i===i&&anim.out
      const cases=out?[...column,anim.kind]:column
      cases.forEach((kind,j)=>{
        const box=rackCrate(kind)
        // Each renderer owns its material listeners. The crate mesh and
        // atlas are shared with the walk and must live past this dialog.
        if(!paint[kind]){
          paint[kind]=box.material.clone()
          owned.push(paint[kind])
        }
        box.material=paint[kind]
        box.position.set(facing(i,stacks.length),.288+j*.451,0)
        boxes.add(box)
        if(anim?.i===i&&j===cases.length-1)moving={box,y:box.position.y,out,start:performance.now()}
      })
    }
    if(moving)tick(performance.now())
    size()
  }
  return {draw,dispose(){
    closed=true
    cancelAnimationFrame(frame)
    observer.disconnect()
    owned.forEach(obj=>obj.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }}
}
