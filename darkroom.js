// The print book is separate from the career save. A photograph is a
// developed copy of one rendered frame, never a second animated scene.
const places=[
  ['cellar','Cellar','The chalk marks'],
  ['aisle','Long cellar','Between the rows'],
  ['bond','Bottle room','Under the brick vault'],
  ['hall','Brewhouse','The copper kettle'],
  ['attic','Coolship attic','Beneath the rafters'],
  ['taproom','Taproom','A seat by the fire'],
  ['street','Market lane','Outside the estaminet']
]
const maxPrints=10, maxBytes=72000
const place=id=>places.find(p=>p[0]===id)
const keyFor=slot=>slot+'-photographs-1'
const clean=s=>String(s||'').trim().replace(/\s+/g,' ').slice(0,37)
export function currentView(body){
  if(body.classList.contains('in-street'))return 'street'
  if(body.classList.contains('in-bond'))return 'bond'
  if(body.classList.contains('in-aisle'))return 'aisle'
  return place(body.dataset.room)?.[0]||'cellar'
}
export function subjects(photos){
  const views=places.map(([id])=>photos.find(p=>p.room===id)).filter(Boolean)
  const next=places.find(([id])=>!views.some(p=>p.room===id))
  return {views,next:next?.[1],complete:!next}
}

// Cap size as well as count so a phone has space left to save the game.
// Check identity on every operation, including when tabs share one slot.
export function library(storage,slot,seed){
  const key=keyFor(slot)
  function list(){
    const text=storage.getItem(key)
    if(!text)return []
    const data=JSON.parse(text)
    if(data.seed!==seed)return []
    if(!Array.isArray(data.photos)||!data.photos.every(p=>
      p&&typeof p.name==='string'&&typeof p.by==='string'&&typeof p.date==='string'&&
      place(p.room)&&typeof p.image==='string'&&p.image.startsWith('data:image/jpeg;base64,')))throw new Error('Could not open the album.')
    return data.photos
  }
  function write(photos){
    storage.setItem(key,JSON.stringify({seed,photos}))
    return photos
  }
  return {
    list,
    add(photo){
      const photos=list()
      if(photos.length>=maxPrints)throw new Error('The album is full. Make room for another print or download this one.')
      if(photo.image.length>maxBytes)throw new Error('This print is too large for the album. Download it to keep it.')
      if(!place(photo.room)||!photo.image.startsWith('data:image/jpeg;base64,'))throw new Error('The plate did not develop.')
      if(photos.some(p=>p.id===photo.id))return photos
      return write([{...photo,name:clean(photo.name)||place(photo.room)[2]},...photos])
    },
    remove(id){return write(list().filter(p=>p.id!==id))}
  }
}
function paper(w,h){
  const c=document.createElement('canvas')
  c.width=Math.round(w)
  c.height=Math.round(h)
  return c
}
// One pass through a small monochrome negative. Vary the silver tone across
// the range, keeping the highlights on the paper and lifting cellar shadows.
function develop(source,zoom){
  const w=source.width/zoom,h=source.height/zoom
  if(!w||!h)throw new Error('No image reached the plate.')
  const k=Math.min(1,1460/Math.max(w,h))
  const plate=paper(w*k,h*k),ctx=plate.getContext('2d')
  ctx.drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,plate.width,plate.height)
  const img=ctx.getImageData(0,0,plate.width,plate.height),a=img.data
  const tones=Array.from({length:256},(_,i)=>255*Math.pow(i/255,.82))
  let i=0
  for(let y=0;y<plate.height;y++){
    const dy=2*y/plate.height-1
    for(let x=0;x<plate.width;x++,i+=4){
      const dx=2*x/plate.width-1
      const r2=dx*dx+dy*dy
      const l=tones[(a[i]*.32+a[i+1]*.58+a[i+2]*.10)|0]
      const v=l*(1-.064*r2*r2)+(Math.random()+Math.random()-1)*10
      a[i]=13+v*1.024
      a[i+1]=7+v*.925
      a[i+2]=4+v*.778
      a[i+3]=255
    }
  }
  ctx.putImageData(img,0,0)
  return plate
}
function smallCopy(plate){
  for(const [long,quality] of [[840,.8],[740,.73],[620,.67],[460,.63],[360,.55]]){
    const k=Math.min(1,long/Math.max(plate.width,plate.height))
    const c=paper(plate.width*k,plate.height*k)
    c.getContext('2d').drawImage(plate,0,0,c.width,c.height)
    const image=c.toDataURL('image/jpeg',quality)
    if(image.length<=maxBytes)return image
  }
  throw new Error('This print is too large for the album.')
}
function board(w,h){
  const c=paper(w,h),ctx=c.getContext('2d')
  const g=ctx.createLinearGradient(0,0,c.width,c.height)
  ;['#d6b789','#f8e8c4','#ead4ad','#f3debc','#d6b58c'].forEach((col,i)=>g.addColorStop(i/4,col))
  ctx.fillStyle=g
  ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#9b7953'
  ctx.lineWidth=2
  ctx.strokeRect(9,9,w-18,h-18)
  ctx.textAlign='center'
  ctx.fillStyle='#4a311d'
  return ctx
}
function printCard(photo,img){
  const w=980,h=Math.round(912*img.height/img.width)
  const ctx=board(w,h+184)
  ctx.drawImage(img,34,34,912,h)
  ctx.strokeStyle='#5b402c'
  ctx.strokeRect(34,34,912,h)
  ctx.font='500 65px Caveat, cursive'
  ctx.fillText(clean(photo.name)||place(photo.room)[2],w/2,h+109,w-84)
  ctx.font='600 26px "Source Sans 3", sans-serif'
  ctx.fillText(['Maison De Smet',place(photo.room)[1],photo.date,photo.by].join('   •   ').toUpperCase(),w/2,h+155,w-84)
  return ctx.canvas
}
function download(c,name){
  const anchor=document.createElement('a')
  anchor.href=c.toDataURL('image/jpeg',.94)
  anchor.download=name+'.jpg'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
}
function exhibition(photos,images){
  const ctx=board(1280,1650)
  // Most phone photographers shoot vertically. Give those prints two
  // tall rows instead of cropping them down to landscape strips.
  const tall=photos.filter(p=>{
    const img=images.get(p.id)
    return img.naturalHeight>img.naturalWidth
  }).length>=4
  ctx.font='600 28px "Source Sans 3", sans-serif'
  ctx.fillText('M A I S O N    D E    S M E T     •     P A J O T T E N L A N D',640,80)
  ctx.font='600 86px "Cormorant Garamond", serif'
  ctx.fillText('Les sept vues',640,178)
  ctx.font='500 42px "EB Garamond", serif'
  ctx.fillText('The family brewery in seven photographs',640,235)
  photos.forEach((p,i)=>{
    const img=images.get(p.id)
    const x=tall?72+(i<4?i*288:(i-4)*384):72+(i%3)*384
    const y=tall?(i<4?290:922):290+Math.floor(i/3)*430
    const w=tall?(i<4?272:366):i===6?1136:366,h=tall?526:316
    const k=Math.max(w/img.naturalWidth,h/img.naturalHeight)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x,y,w,h)
    ctx.clip()
    ctx.drawImage(img,x+(w-img.naturalWidth*k)/2,y+(h-img.naturalHeight*k)/2,img.naturalWidth*k,img.naturalHeight*k)
    ctx.restore()
    ctx.strokeRect(x,y,w,h)
    ctx.font='500 39px Caveat, cursive'
    ctx.fillText(p.name,x+w/2,y+h+42,w-14)
    ctx.font='600 22px "Source Sans 3", sans-serif'
    ctx.fillText(place(p.room)[1]+' • '+p.date,x+w/2,y+h+75,w-14)
  })
  return ctx.canvas
}
const bookIcon='<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z M7 3v18 M11 16l3-5 4 5z"/><circle cx="16.8" cy="7.8" r="1.2"/></svg>'
const closeIcon='<svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19L19 5"/></svg>'
const lens='<svg viewBox="0 0 24 24"><path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4.1"/></svg>'
const button=(key,text,kind='')=>'<button type="button" data-print="'+key+'" class="'+kind+'">'+text+'</button>'
const dismiss='<button type="button" data-print="exit" aria-label="Close camera and album">'+closeIcon+'</button>'

export function darkroom({game,close,slot,capture,stopWalk,esc,moving,date,play,toast}){
  const body=document.body
  const frame=document.createElement('aside')
  frame.id='viewfinder'
  frame.hidden=true
  frame.setAttribute('aria-label','Adèle’s camera')
  const dialog=document.createElement('dialog')
  dialog.id='print-book'
  dialog.setAttribute('aria-labelledby','print-heading')
  body.append(frame,dialog)
  let revision=0,shooting=false,zoom=1,photos=[],draft,original,selected,opening,storage,images
  function syncFinder(){
    const title=frame.querySelector('.lens-name')
    if(!title)return
    const id=currentView(body),{views}=subjects(photos)
    title.innerHTML=place(id)[1]+'<small>'+(views.some(p=>p.room===id)?'Kept':'New')+' · '+views.length+' / 7</small>'
  }
  const route=new MutationObserver(syncFinder)
  function setZoom(value){
    zoom=value
    body.classList.toggle('close-lens',value>1)
    const control=frame.querySelector('[data-print=zoom]')
    control.textContent=value+'×'
    control.setAttribute('aria-label',value===1?'Zoom in':'Zoom out')
  }
  function leave(){
    ++revision
    shooting=false
    draft=original=selected=images=opening=null
    photos=[]
    if(dialog.open)dialog.close()
    dialog.replaceChildren()
    route.disconnect()
    frame.hidden=true
    frame.replaceChildren()
    body.classList.remove('in-finder','close-lens')
  }
  function start(){
    if(opening)return
    opening=true
    close()
    stopWalk?.()
    try{
      storage=library(window.localStorage,slot(),game().seed)
      photos=storage.list()
    }catch{
      storage=null
      photos=[]
    }
  }
  function camera(){
    if(body.classList.contains('fallback'))return toast('The camera needs a 3D walk.')
    start()
    if(!body.classList.contains('walking'))document.querySelector('#hud [data-a=walk]')?.click()
    if(!body.classList.contains('walking'))return leave()
    ++revision
    shooting=false
    draft=original=selected=images=null
    if(dialog.open)dialog.close()
    dialog.replaceChildren()
    frame.hidden=false
    body.classList.add('in-finder')
    frame.innerHTML='<div class="finder-top">'+button('album',bookIcon+' Album')+
      '<div class="lens-name" aria-live="polite"></div>'+
      button('zoom','1×')+dismiss+'</div><div class="finder-cross" aria-hidden="true"></div>'+
      '<button data-print="shutter" aria-label="Take photograph">'+lens+'</button>'
    setZoom(zoom)
    syncFinder()
    route.observe(body,{attributeFilter:['class','data-room']})
    frame.querySelector('[data-print=shutter]').focus({preventScroll:true})
  }
  function panel(title,html){
    route.disconnect()
    frame.hidden=true
    body.classList.remove('in-finder','close-lens')
    dialog.innerHTML='<div class="book-title"><h1 id="print-heading">'+title+'</h1>'+dismiss+'</div><div class="book-page">'+html+'</div>'
    if(!dialog.open)dialog.showModal()
    dialog.querySelector('[data-print=exit]').focus({preventScroll:true})
  }
  function warning(message){
    const status=dialog.querySelector('[role=status]')
    if(status){status.textContent=message;status.scrollIntoView({block:'nearest'})}
  }
  function review(photo,img,fresh=false){
    panel(fresh?'A fresh print':'A family print',
      '<div class="print-layout"><div class="paper-mount"></div><div class="print-info">'+
      '<b>'+place(photo.room)[1]+' · '+esc(photo.date)+'</b><p>Photographed by '+esc(photo.by)+'</p>'+
      (fresh?'<label>Caption<input name="print-title" maxlength="37" placeholder="'+place(photo.room)[2]+'"></label>':
        '<h2>'+esc(photo.name)+'</h2>')+
      '<p role="status"></p><div class="print-actions">'+
      (fresh?button('save','Keep in album','gold')+button('again','Retake'):button('album','Back to album','gold')+button('remove','Remove'))+
      button('download','Download print','print-file')+'</div></div></div>')
    const mount=dialog.querySelector('.paper-mount')
    const picture=printCard(photo,img)
    picture.setAttribute('role','img')
    picture.setAttribute('aria-label','Photograph of '+place(photo.room)[1])
    mount.append(picture)
    if(fresh){
      if(moving())mount.classList.add('developing')
      const name=dialog.querySelector('input')
      name.oninput=()=>{
        draft.name=name.value
        picture.getContext('2d').drawImage(printCard(photo,img),0,0)
      }
      if(!storage)warning('The album is unavailable. Download a copy to keep this photograph.')
      if(photos.length>=maxPrints)warning('All ten spaces are filled. Download a copy or replace an older print later.')
      dialog.querySelector('[data-print=save]').disabled=!storage||photos.length>=maxPrints
    }
  }
  async function shoot(){
    if(shooting||frame.hidden)return
    shooting=true
    const token=++revision
    stopWalk?.()
    const g=game()
    const info={room:currentView(body),date:date(),by:g.house.people[g.house.active].name}
    try{
      play('shutter')
      const source=await capture()
      if(token!==revision)return
      original=develop(source,zoom)
      draft={...info,id:Date.now(),image:smallCopy(original),name:''}
      review(draft,original,true)
    }catch{
      if(token===revision)toast('The plate didn’t expose. Try again in a moment.')
    }finally{if(token===revision)shooting=false}
  }
  function album(message=''){
    start()
    stopWalk?.()
    selected=draft=original=null
    const {views,next,complete}=subjects(photos)
    panel('The family album',
      '<div class="print-heading"><b>'+views.length+' of 7 views</b><span>'+photos.length+' / '+maxPrints+' prints</span></div>'+
      '<div class="plate-quest"><div class="plate-adele"></div><p>'+(complete?'Adèle has hung all seven views in her studio. Take home a copy of the exhibition poster.':
        'Make an exhibition poster for Adèle. Photograph seven places, including the lane. Try the '+next.toLowerCase()+' next.')+'</p></div>'+
      '<p role="status">'+esc(message)+'</p><div class="print-actions">'+
      (body.classList.contains('fallback')?'':button('camera',lens+' Camera','gold'))+
      (complete?button('poster','Download poster'):'')+'</div>'+
      '<div class="kept-prints">'+photos.map((p,i)=>button('view-'+i,'<span></span>'+esc(p.name)+'<small>'+place(p.room)[1]+' · '+esc(p.date)+'</small>')).join('')+'</div>'+
      '<small class="album-local">'+(storage?'Kept in this browser. Download a print to take it with you.':'This browser could not open the album. You can still download a fresh print.')+'</small>')
    images=new Map()
    photos.forEach((p,i)=>{
      const img=new Image()
      img.src=p.image
      img.alt=''
      dialog.querySelector('[data-print=view-'+i+'] span').append(img)
      images.set(p.id,img)
    })
  }
  function save(){
    if(!draft||!storage)return
    try{
      photos=storage.add(draft)
    }catch(e){
      return warning(e.name==='Error'?e.message:'The album could not save this print. Download a copy instead.')
    }
    play('discovery')
    album('Kept “'+photos[0].name+'”.')
  }
  function act(e){
    const b=e.target.closest('button[data-print]')
    if(!b||b.disabled)return
    const key=b.dataset.print
    if(key.startsWith('view-')){
      const photo=photos[Number(key.slice(5))]
      const img=images.get(photo.id)
      if(!img?.naturalWidth)return warning('This plate is still developing.')
      selected=photo
      return review(photo,img)
    }
    switch(key){
      case 'exit':return leave()
      case 'album':return album()
      case 'zoom':return setZoom(zoom===1?1.8:1)
      case 'shutter':return shoot()
      case 'again':
      case 'camera':return camera()
      case 'save':return save()
      case 'download':{
        const p=draft||selected
        return download(printCard(p,original||images.get(p.id)),'Coolship-'+p.room+'-'+p.id)
      }
      case 'poster':{
        const {views,complete}=subjects(photos)
        if(complete&&views.every(p=>images.get(p.id).naturalWidth))download(exhibition(views,images),'Coolship-Les-sept-vues')
        else warning('The prints are still developing.')
        return
      }
      case 'remove':
        return panel('Remove this print?', '<p>“'+esc(selected.name)+'” will leave your album permanently.</p><p role="status"></p><div class="print-actions">'+button('cancel','Keep print','gold')+button('discard','Remove print')+'</div>')
      case 'cancel':return review(selected,images.get(selected.id))
      case 'discard':
        try{photos=storage.remove(selected.id)}
        catch{return warning('The album could not be updated.')}
        return album('Print removed.')
    }
  }
  frame.onclick=act
  dialog.onclick=act
  dialog.oncancel=e=>{e.preventDefault();leave()}
  // Take Escape before Walk can drop the player back at the rack.
  window.addEventListener('keydown',e=>{
    if(!opening)return
    if(e.key==='Escape'){
      e.preventDefault()
      e.stopImmediatePropagation()
      leave()
    }else if(e.code==='KeyM')e.stopImmediatePropagation()
    else if(!frame.hidden&&!e.repeat&&e.code==='Space'&&!e.target.closest?.('button:not([data-print=shutter])')){
      e.preventDefault()
      shoot()
    }
  },true)
  return {actions:{camera,album:()=>album()},get active(){return !!opening},leave}
}
