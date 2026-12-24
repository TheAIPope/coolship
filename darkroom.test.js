import test from 'node:test'
import assert from 'node:assert/strict'
import {library,currentView,subjects} from './darkroom.js'

function memory(){
  const slots=new Map()
  return {getItem:k=>slots.get(k),setItem:(k,value)=>slots.set(k,value)}
}
const print=(id,room='cellar')=>({id,room,date:'Summer 1905',by:'Marie',name:'  The oak   rack  ',image:'data:image/jpeg;base64,AA=='})

test('Each slot has a private book, separate from the career and from a fresh brewery in the same slot',()=>{
  const storage=memory()
  storage.setItem('one','Career data')
  const first=library(storage,'one',123)
  first.add(print(1))
  first.add(print(1))
  assert.equal(first.list().length,1)
  assert.equal(first.list()[0].name,'The oak rack')
  assert.equal(storage.getItem('one'),'Career data')
  assert.deepEqual(library(storage,'two',123).list(),[])
  assert.deepEqual(library(storage,'one',456).list(),[])
  assert.equal(library(storage,'one',123).list().length,1)
  assert.deepEqual(first.remove(1),[])
})

test('Ten kept prints and a byte cap leave headroom for the career. An error never replaces an old photograph',()=>{
  const storage=memory(),book=library(storage,'farm',123)
  assert.throws(()=>book.add({...print(1),image:print(1).image+'a'.repeat(72000)}),/too large/)
  assert.throws(()=>book.add({...print(1),image:'not a jpeg'}),/did not develop/)
  for(let i=1;i<=10;i++)book.add(print(i))
  const before=book.list()
  assert.throws(()=>book.add(print(11)),/album is full/)
  assert.deepEqual(book.list(),before)
  book.remove(6)
  storage.setItem=()=>{throw new Error('Storage full')}
  const saved=book.list()
  assert.throws(()=>book.add(print(11)),/Storage full/)
  assert.deepEqual(book.list(),saved)
})

test('The exhibition uses the newest plate of each view, including the three cellar locations and the lane',()=>{
  const world=(room,...classes)=>currentView({dataset:{room},classList:{contains:value=>classes.includes(value)}})
  const locations=[
    world('cellar'),world('cellar','in-aisle'),world('cellar','in-aisle','in-bond'),
    world('hall'),world('attic'),world('taproom'),world('taproom','in-street')
  ]
  assert.equal(new Set(locations).size,7)
  const plates=locations.map((id,i)=>print(i,id))
  assert.equal(subjects(plates.slice(0,-1)).complete,false)
  const {views,next,complete}=subjects([print(9),...plates])
  assert.equal(complete,true)
  assert.equal(views.length,7)
  assert.equal(views[0].id,9)
  assert.equal(next,undefined)
})
