// Optional discovery while the first pan fills. Old delivery tags are pinned
// to real cask heads. Project touch targets through the active walk camera.
import * as T from 'three'
import {guideWalk,locationIndex,stopWalk} from './scene.js'
import './night-tags.css'

function paper(id){
  const front=document.createElement('canvas')
  front.width=280;front.height=354
  const c=front.getContext('2d')
  const wash=c.createLinearGradient(0,0,280,354)
  for(const [at,tint] of [[0,'#d0ae73'],[.38,'#ffedc2'],[.69,'#edcc95'],[1,'#bb915b']])wash.addColorStop(at,tint)
  c.fillStyle=wash
  c.beginPath();c.moveTo(1,34);c.lineTo(38,0);c.lineTo(240,0);c.lineTo(279,40);c.lineTo(274,351);c.lineTo(14,349);c.closePath();c.fill()
  c.globalCompositeOperation='source-atop'
  for(let i=1;i<4900;i++){
    c.fillStyle=i%2?'#723e1612':'#fffaeb1c'
    c.fillRect((i*179.531)%280,(i*i*37.93)%354,2,3)
  }
  c.fillStyle='#4a281a';c.textAlign='center'
  c.font='bold 30px serif';c.fillText('DE SMET',140,100)
  c.fillRect(32,114,216,2);c.fillRect(32,121,216,1)
  c.font='500 114px Caveat,serif';c.fillText('0'+id,140,232)
  c.fillStyle='#96331f';c.font='500 53px Caveat,serif';c.fillText('Lucie',140,315)
  for(const [r,color] of [[21,'#592914'],[17,'#bc8d58'],[12,'#5d3e21'],[9,'#301808'],[6,'#885638']]){
    c.fillStyle=color;c.beginPath();c.arc(139,33,r,0,7);c.fill()
  }
  const tex=new T.CanvasTexture(front);tex.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(.37,.47),new T.MeshBasicMaterial({map:tex,alphaTest:.55,toneMapped:false}))
  mesh.rotation.z=id===5?-.14:.22
  mesh.position.set(id===5?.45:-.45,.22,.054)
  return mesh
}

const clues={
  5:'The wine is long gone. On cold mornings I still smell honey in this wood.',
  6:'This one came on the apple cart. I’d wager a loaf of bread the fruit comes through again.'
}
export function nightTags(shot,run,save,play){
  const tags=[]
  const note=document.createElement('div')
  note.className='rack-slip'
  note.hidden=true
  note.setAttribute('role','group')
  note.setAttribute('aria-label','Lucie’s cask tags')
  shot.append(note)
  const point=new T.Vector3()
  function close(){
    note.hidden=true
    shot.classList.remove('reading-slip')
  }
  function read(id){
    if(!shot.isConnected||locationIndex()!==0)return
    stopWalk()
    play('open')
    const b=run.s.barrels[id-1]
    run.scraps??=[]
    if(!run.scraps.includes(id)){
      run.scraps.push(id)
      b.history.unshift('Winter 1900 · Found on the back of Lucie’s tag · '+clues[id])
      save()
    }
    note.innerHTML='<small>0'+id+' · '+b.wood+' · '+b.previous+'</small><p>“'+clues[id]+'”</p>'+
      '<div><button data-night="pin">Predict fruit in 0'+id+'</button><button data-night="fold">Fold up</button></div>'
    note.hidden=false
    shot.classList.add('reading-slip')
    note.querySelector('[data-night=fold]').onclick=close
    note.querySelector('[data-night=pin]').onclick=()=>{
      run.woodPick='0'+id
      save();close();play('clink')
    }
  }
  function add(cask,id){
    const mesh=paper(id)
    cask.add(mesh)
    const btn=document.createElement('button')
    btn.className='tag-hit'
    btn.setAttribute('aria-label','Read Lucie’s tag on barrel 0'+id)
    btn.dataset.night='tag'+id
    btn.onclick=()=>read(id)
    btn.hidden=true
    shot.append(btn)
    tags.push({id,btn,mesh})
  }
  function tick(camera,points,targets){
    const {z}=camera.position
    const near=locationIndex()===0&&z>1.25&&z<8.15
    if(!near&&!note.hidden)close()
    if(near&&!tags.length){
      add(targets[4],5);add(targets[5],6)
      guideWalk(tick)
    }
    for(const {btn,mesh} of tags){
      if(!near||!note.hidden){btn.hidden=true;continue}
      point.copy(mesh.position).add(mesh.parent.position).project(camera)
      const x=(point.x+1)*innerWidth/2,y=(1-point.y)*innerHeight/2
      btn.hidden=point.z<0||point.z>=1||x<0||x>innerWidth||y<62||y>innerHeight-88
      if(btn.hidden)continue
      const size=Math.max(50,Math.min(142,.44*innerHeight*camera.projectionMatrix.elements[5]/(z-1.09)/2))
      btn.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+(size/60)+')'
    }
  }
  guideWalk(tick)
  return {
    caption(){
      if(locationIndex()!==0||!note.hidden)return ''
      if(run.woodPick)return 'You marked '+run.woodPick+' for fruit. The pan is still cooling upstairs.'
      return 'Lucie signed the tags on 05 and 06. Tap one to turn it over.'
    },
    dispose(){
      guideWalk(null)
      for(const {mesh} of tags){
        mesh.removeFromParent()
        mesh.material.map.dispose();mesh.material.dispose();mesh.geometry.dispose()
      }
    }
  }
}
