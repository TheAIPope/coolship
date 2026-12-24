// A new place at the real café table for each Sunday guest.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {restingGlass} from './drawtap.js'

export const tablePose=[.86,1.95,-1.20,-.445]
const turned=profile=>new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),32)
const group=(parent,x,y,z)=>{
  const obj=new T.Group()
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
const mesh=(parent,geometry,material)=>{
  const obj=new T.Mesh(geometry,material)
  parent.add(obj)
  return obj
}
const glaze=(color,shininess=24)=>new T.MeshPhongMaterial({color,shininess})
function paint(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// Reserve bottle, the broken capsule and the cork alongside it. Print
// the actual old café label on a short arc of the shoulder.
function reserve(table){
  const bottle=group(table,.306,0,.113)
  bottle.rotation.y=-1.02
  const green=glaze(0x18352a,51)
  green.specular.setHex(0x908168)
  mesh(bottle,turned([[.056,0],[.069,.005],[.077,.018],[.077,.244],[.076,.264],
    [.072,.285],[.062,.308],[.044,.337],[.033,.372],[.024,.438],[.023,.461],
    [.029,.464],[.029,.482],[.028,.49],[.017,.49],[.015,.456],[0,.445]]),green)
  mesh(bottle,turned([[.027,.413],[.025,.454],[.024,.456]]),glaze(0x972b1c))
  const cork=turned([[0,0],[.015,0],[.017,.024],[.023,.038],[.023,.053],[.018,.058],[0,.058]])
  mesh(bottle,cork.rotateZ(1.43).rotateY(.39).translate(.112,.019,.059),glaze(0xd6a96a))
  const shade=paint(64,64),ctx=shade.image.getContext('2d')
  const foot=ctx.createRadialGradient(32,32,11,32,32,31)
  foot.addColorStop(0,'#1e0802db');foot.addColorStop(1,'#23140600')
  ctx.fillStyle=foot;ctx.fillRect(0,0,64,64)
  mesh(bottle,new T.PlaneGeometry(.32,.29).rotateX(-Math.PI/2).translate(.024,.0034,0),
    new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
  const map=paint(384,304)
  mesh(bottle,new T.CylinderGeometry(.078,.078,.15,32,1,true,-1.29,2.58)
    .translate(0,.15,0),new T.MeshLambertMaterial({map}))
  let previous
  function print(label){
    if(label===previous)return
    previous=label
    const c=map.image.getContext('2d')
    c.fillStyle='#f5deb0';c.fillRect(0,0,384,304)
    c.fillStyle=c.strokeStyle='#791c13'
    c.lineWidth=7;c.strokeRect(12,12,360,280)
    c.lineWidth=2;c.strokeRect(23,23,338,258)
    c.textAlign='center'
    c.font='bold 36px Georgia';c.fillText('DE SMET',192,78)
    c.font='italic bold 48px Georgia';c.fillText(label,192,164,309)
    c.font='bold 35px Georgia';c.fillText('GUEUZE',192,242)
    map.needsUpdate=true
  }
  return {bottle,print}
}

function candle(table){
  const light=group(table,.26,0,-.636)
  mesh(light,turned([[0,0],[.097,.003],[.099,.022],[.061,.023],[.039,.05],[.039,.079],
    [.047,.085],[.047,.098],[0,.101]]),glaze(0xbf8941,47))
  mesh(light,turned([[.033,.097],[.033,.235],[.031,.247],[.017,.235],[0,.23]]),glaze(0xffeed3))
  mesh(light,turned([[0,.237],[.013,.25],[.016,.267],[.008,.292],[0,.321]]),
    new T.MeshBasicMaterial({color:0xfff2bc,toneMapped:false}))
  const map=paint(64,64)
  const c=map.image.getContext('2d')
  const halo=c.createRadialGradient(32,32,1,32,32,32)
  halo.addColorStop(0,'#fff6c7');halo.addColorStop(.28,'#ffb84f80');halo.addColorStop(1,'#ff8c3900')
  c.fillStyle=halo;c.fillRect(0,0,64,64)
  const glow=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false}))
  glow.scale.setScalar(.465)
  glow.position.y=.269
  glow.renderOrder=5
  light.add(glow)
}

function thirdChair(parent){
  const boards=[]
  const add=(x,y,z,w,h,d)=>boards.push(new T.BoxGeometry(w,h,d).translate(x,y,z))
  add(0,.53,0,.53,.062,.54)
  for(const x of [-.215,.215])for(const z of [-.22,.22]){
    const h=x>0?1.15:.5
    add(x,h/2,z,.052,h,.052)
  }
  for(const y of [.912,1.064])add(.215,y,0,.047,.092,.44)
  const seat=mesh(parent,mergeGeometries(boards),glaze(0x5f341e))
  seat.position.set(.958,-.965,0)
  seat.rotation.y=.087
  return seat
}

// Worn letterpress rings on the house beer mats.
function printMats(){
  const map=paint(128,128)
  const c=map.image.getContext('2d')
  c.fillStyle='#682d20';c.fillRect(0,0,128,128)
  c.strokeStyle='#f1d9a3'
  for(const r of [43,54,58]){
    c.lineWidth=r===54?3:1
    c.beginPath();c.arc(64,64,r,0,Math.PI*2);c.stroke()
  }
  for(let i=0;i<1250;i++){
    c.fillStyle=i%3?'#2c1a1137':'#ede3bd4b'
    c.fillRect(i*113.8%128,i*i*.627%128,1.9,.9)
  }
  return new T.MeshLambertMaterial({map})
}

export function quietTable(scene){
  const table=group(scene,2.35,.965,1.38)
  table.rotation.y=-.11
  table.visible=false
  const {bottle,print}=reserve(table)
  const chair=thirdChair(table)
  candle(table)
  const coaster=new T.CircleGeometry(.13,32).rotateX(-Math.PI/2).translate(0,.009,0)
  const cloth=printMats()
  const drinks=[[-.353,-.232,.64],[.012,.416,.78],[.507,-.351,.71]].map(([x,z,level],i)=>{
    const place=group(table,x,0,z)
    mesh(place,coaster,cloth)
    const rest=group(place,0,.323,0)
    rest.scale.setScalar(.01)
    const {setLiquid}=restingGlass(rest,null,false)
    setLiquid(level,33+i*3,35)
    return place
  })
  function draw({count=0,bottle:opened=false,label='Réserve'}={}){
    table.visible=count>0
    scene.userData.clearTable?.(table.visible)
    drinks.forEach((p,i)=>p.visible=i<count)
    chair.visible=count>=3
    bottle.visible=!!opened
    if(opened)print(label)
  }
  function dispose(){
    draw()
    scene.remove(table)
    const materials=new Set(),geometries=new Set()
    table.traverse(o=>{
      if(o.isMesh)geometries.add(o.geometry)
      if(o.material)materials.add(o.material)
    })
    for(const g of geometries)g.dispose()
    for(const m of materials){
      m.map?.dispose()
      m.dispose()
    }
  }
  return {draw,dispose}
}
