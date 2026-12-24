// A trial in a little cask has its own life. Take only the traits of the
// sample. Even an old save can then sell or refill the parent cask freely.
// Profile order matches sim.traits: acid, funk, fruit, oak, sweet, dry, depth.
const clamp=n=>Math.min(100,Math.max(0,Math.round(n)))
const fruitNames={
  'Orchard pears':'Orchard pear','Sour cherries':'Sour cherry',
  'Golden plums':'Golden plum','Wild raspberries':'Wild raspberry'
}

// The cellar simulation's keyed draw. Separate keys keep the same underlying
// vintage when comparing two possible treatments of the same sample.
export function draw(seed,key){
  let n=seed^Math.imul(key,0x9e3779b1)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}

export function vessel(b,seed){
  if(!b||b.liters===0||b.profile?.length!==7||!b.profile.every(Number.isFinite))
    throw new Error('Draw a sample from a full or partly full barrel.')
  const age=b.age??0
  const origin=(b.lot??0)^Math.imul(b.oakId??b.id,65537)^Math.imul(age,977)
  return {
    seed:(origin^seed)>>>0,age,profile:b.profile.slice(),fruit:b.fruit||'',
    step:0,choices:[],bloom:false,discovery:'',
    wild:b.recipe===2,heart:(b.id===4||!!b.heart)&&!b.fills
  }
}

export function options(v){
  const [acid,funk,fruit,oak]=v.profile
  const cherry=v.fruit==='Sour cherries'
  if(v.step===0)return [
    {name:'Neutral oak',hint:fruit>=52?'Let the fruit shine in a well-used cask.':'Give the quieter scents room to open.'},
    {name:'Toasted oak',hint:oak>45?'More toast could bring a bitter edge.':'Try a little spice and a drier finish.'}
  ]
  if(v.step===1){
    const menu=[
      {name:v.fruit?'Rest on the fruit':'Leave it plain',hint:funk>55?'See how far that earthy scent goes.':'Let the wild yeast dry it out.'},
      {name:cherry?'More cherries':'Léa’s cherries',hint:acid>67?'Bright red fruit, with an extra bite.':'Trade some of the earthiness for tart fruit.'}
    ]
    if(v.pearGift===true)menu.push({name:'Orchard pears',hint:oak>45?'Will the pear shine through all that oak?':'Soften the bite with a little golden fruit.'})
    return menu
  }
  if(v.step===2)return [
    {name:'Bottle it alone',hint:v.trace?'Will that hint of blossom last?':'Keep the full character of this little cask.'},
    {name:'Blend in young beer',hint:oak>45?'A softer glass could tame the wood.':'Try one part fresh beer to three parts old.'}
  ]
  return []
}

function nose(v){
  const [acid,funk,fruit,oak,sweet]=v.profile
  if(v.choices[1]===2)return v.secondCrop?'Pear nectar':oak>43?'Poached pear':
    acid>64?'Green pear':fruit>70?'Ripe pear':'Golden pear'
  if(v.fruit==='Sour cherries'&&v.choices[1]){
    if(v.secondCrop)return 'Cherry jam'
    return acid>73?'Sour cherry':oak>52?'Dark cherry':
      fruit>72?'Ripe cherry':funk>50?'Cherry skin':'Red cherry'
  }
  return fruitNames[v.fruit]??(acid>=73?'Green apple':sweet>51?'Wild honey':
    fruit>=68?'Ripe pear':acid>=64?'Lemon peel':fruit>=49?'Golden pear':
    funk>68?'Dried fig':'Dried apricot')
}

export function notes(v){
  const [acid,funk,fruit,oak,sweet,dry]=v.profile
  const first=nose(v)
  const [toast,addition,blend]=v.choices
  const cherries=addition===1
  if(!v.step)return first+' and '+(oak>=45?'oak':funk>60?'leather':sweet>45?'grain':funk>34?'hay':'meadow flowers')
  if(v.step===1)return first+' and '+(toast?(oak>60?'dark toast':oak>40?'vanilla':'bread crust'):
    fruit>=56?'apple skin':funk>=43?'fresh straw':dry>41?'clover':'chamomile')
  if(v.step===2){
    if(addition===2){
      if(v.trace)return first+' and pear blossom'
      if(v.orchard)return fruitNames[v.orchard]+' and pear skin'
      return first+' and '+(toast?'warm pastry':'quince')
    }
    if(v.trace)return first+' and '+(cherries?'rose petals':'a hint of blossom')
    if(v.orchard)return first+' and '+fruitNames[v.orchard].toLowerCase()
    if(cherries)return first+' and '+(toast?'almond':'cherry stones')
    return first+' and '+(oak>55?'baking spice':funk>58?'warm leather':dry>65?'cut hay':'white pepper')
  }
  if(addition===2){
    if(v.bloom)return first+' and '+(blend?(toast?'wild rose':'hawthorn'):(toast?'jasmine':'acacia'))
    return first+' and '+(blend?(toast?'honey cake':'white peach'):(toast?'nutmeg':'fresh mint'))
  }
  if(v.bloom)return first+' and '+(blend?(toast?'honeysuckle':'elderflower'):
    toast?'orange blossom':'linden blossom')
  if(blend)return first+' and '+(toast?(oak>40?'shortbread':'brioche'):
    cherries?(acid>60?'redcurrant':'raspberry'):acid>60?'lemon zest':'spring grass')
  if(cherries)return first+' and '+(toast?(dry>72?'cocoa':'almond cake'):
    funk>47?'blackcurrant':'rosehip')
  return first+' and '+(toast?'clove':funk>62?'dried tobacco':dry>72?'sun-dried grass':'wild thyme')
}

function discovery(v){
  const [acid,funk,,oak,,dry]=v.profile
  const [toast,addition,blend]=v.choices
  const cherries=addition===1
  if(v.step===1){
    if(toast)return oak>60?'The first sip grips like strong tea. I can still taste the fruit underneath.':
      'The empty glass smells like the inside of the bakery.'
    if(v.heart)return acid>=73?'It still bites. Is that a little green apple under it?':
      'Now I see why Lucie kept it. The first sharp edge has softened.'
    return funk>40?'It smells like the hayloft after rain. The old wood stayed quiet.':
      'The old oak barely left a mark. I picked up a little sweetness on the nose.'
  }
  if(v.step===2){
    if(v.trace)return 'I caught a scent of blossom as the glass warmed. It vanished on the second sip.'
    if(addition===2)return v.orchard?'Our first harvest comes through first. There’s pear on the finish.':
      toast?'Warm pears in pastry. Remember when the baker brought those round?':
      'The pears softened the bite. I can almost feel the grain of the flesh.'
    if(v.orchard)return 'The cherries hit first. The fruit from our first harvest is still there.'
    if(cherries)return acid>75?'One sip and my cheeks draw in. Léa picked those cherries just in time.':
      'The yeast took the sweetness. I can still smell Léa’s cherries on the rim.'
    return dry>72?'My tongue feels dry as chalk. I went straight back for a second sip.':
      'I almost missed the spice. It turns up just as you swallow.'
  }
  if(v.bloom)return v.trace?'There it is again. This time the blossom lasts all the way through the glass.':
    'I nearly put the glass down. Then the scent of flowers filled the room.'
  if(v.trace)return 'That little wisp of blossom slipped away. I’m glad we wrote it down.'
  if(addition===2)return blend?'The young beer lifted the pear scent right out of the glass.':
    'I could still taste the pears halfway up the cellar stairs.'
  if(blend)return cherries?'The young beer let a little red fruit through after the first bite.':
    'One measure of young beer changed where the flavour starts.'
  return oak>60?'The wood stays on my tongue long after the glass is empty.':
    'I’d know this cask blind. The last sip tastes as clear as the first.'
}

export function mature(v,index){
  const pear=index===2&&v.step===1&&v.pearGift===true
  if(v.step>=3||!(index===0||index===1||pear))throw new Error('Choose a treatment for the next night.')
  const step=v.step+1
  const next={...v,step,age:v.age+1,choices:[...v.choices,index]}
  // Fermentation slows in older stock. Age and the source beer affect how
  // much change a treatment can produce. The final blend contains 25% young beer.
  const young=v.age<4
  // A sweet new brew gains acidity. A very tart young cask can soften
  // instead. The inherited heart cask begins to open after a year in wood.
  const rest=young?[(56-v.profile[0])*.2,4,5,1,-10,10,8]:
    v.heart&&v.age<10?[-3,5,7,2,-3,6,10]:[1,2,-2,1,-2,2,3]
  const toast=next.choices[0]
  const treatment=[
    [[0,2,4,0,0,0,2],[1,0,-3,17,0,4,3]],
    [[1,5,-1,toast?4:0,-4,5,3],[7,-5,21,-4,6,-4,4],[-5,-3,14,-2,9,-3,2]],
    [[1,3,-2,toast?3:0,-3,4,4],[0,0,0,0,0,0,0]]
  ][v.step][index]
  if(step===2&&index){
    next.fruit=pear?'Orchard pears':'Sour cherries'
    next.secondCrop=v.fruit===next.fruit
    if(!next.secondCrop&&fruitNames[v.fruit])next.orchard=v.fruit
  }
  const partner=[40,21,69,16,39,49,42]
  const blend=step===3&&index
  next.profile=v.profile.map((value,i)=>{
    const variation=(draw(v.seed,10*step+i)-.5)*(v.wild?14:8)
    const rested=value+rest[i]+treatment[i]+variation
    return clamp(blend?(rested*3+partner[i])/4:rested)
  })
  // A fleeting scent is a clue, never a guarantee. Some very quiet barrels
  // surprise us too. Even the early clue is independent of later choices.
  const chance=v.heart ? .23 : v.wild ? .18 : .1
  const opens=draw(v.seed,1)<chance
  if(step===2)next.trace=draw(v.seed,2)<(opens ? .72 : .13)
  if(step===3&&opens){
    next.bloom=true
    const peak=[59,51,68,38,23,76,96]
    next.profile=next.profile.map((n,i)=>clamp(n+(peak[i]-n)*(i===6 ? .78 : .28)))
  }
  next.discovery=discovery(next)
  return next
}

export function finish(v){
  if(v.step!==3)return null
  const [toast,addition,blend]=v.choices
  const [acid,funk,fruit,oak,,dry]=v.profile
  const names=[
    ['Hayloft','Orchard Gate','First Frost','The Bell Tower'],
    ['The Mill','Warm Bread','Chimney Smoke','The Baker’s Son'],
    ['Red Apron','Cherry Cart','Léa’s Basket','Market Day'],
    ['Embers','Orchard Fire','Cherry Wood','The Red Lantern'],
    ['Windfall','First Basket','Pear Tree','September Rain'],
    ['Golden Crust','Market Oven','Copper Pear','Sunday Tart']
  ]
  const blooms=[
    ['Linden Lane','Elderflower Moon'],
    ['Orange Blossom','Honeysuckle'],
    ['Cherry Blossom','Orchard Bloom'],
    ['Garnet Flower','Climbing Rose'],
    ['Acacia Gold','Hawthorn Lane'],
    ['Jasmine Tea','The Wild Rose']
  ]
  const style=v.orchard?'Orchard blend':v.fruit==='Sour cherries'?(blend?'Cherry blend':'Kriek'):
    addition===2?(blend?'Pear blend':'Pear lambic'):
    v.fruit?(blend?'Orchard blend':'Fruit lambic'):blend?'Farmhouse blend':'Single cask'
  const route=toast+2*addition
  const name=v.bloom?blooms[route][blend]:names[route][(acid>62?2:0)+blend]
  const distinction=v.bloom?'Late bloom':oak>60?'Deep toast':acid>74?'Bright bite':
    fruit>70?'Orchard fruit':funk>63?'Wild and earthy':dry>78?'Bone dry':'Soft finish'
  return {name,style,notes:notes(v),distinction}
}
