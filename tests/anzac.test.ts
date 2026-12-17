import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import type {Ring} from '../src/data'
import {paradeInk,publicSpace,streetTile,crossingInk,type Paint} from '../src/strokes'
import {paradeIslands,paradeBeds,paradePaths,paradeForecourt,paradeOpen,onParade,bedLength,bedWidth} from '../src/anzac'
import {yearAt} from '../src/time'
import {events} from '../src/story'

function inside(ring:Ring,d:number,offset=0){
 const [x,z]=onParade(d,offset)
 let yes=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,e]=ring[j]
  if((b>z)!==(e>z)&&x<a+(c-a)*(z-b)/(e-b))yes=!yes
 }
 return yes
}
const red=(d:number,off=0)=>paradeIslands.some(p=>inside(p.gravel,d,off))

// Use the actual triangles, including those on either side of the tile
// seam at the Memorial. Sampling the centreline would miss a clipped corner.
function* triangles({bytes:{xyz,index}}:Paint){
 for(let i=0;i<index.length;i+=3){
  const points:Ring=[]
  for(let j=0;j<3;j++){
   const k=index[i+j]*3
   points.push([xyz[k],xyz[k+2]])
  }
  const [[x,z],[u,v],[s,t]]=points
  if((u-x)*(t-z)===(v-z)*(s-x))continue
  yield {points,left:Math.min(x,u,s),right:Math.max(x,u,s),top:Math.min(z,v,t),bottom:Math.max(z,v,t)}
 }
}
// Two disjoint triangles have a separating line along one of their edges.
function separates(a:Ring,b:Ring){
 return a.some(([x,z],i)=>{
  const [u,v]=a[(i+1)%3]
  const side=([s,t]:Ring[number])=>(u-x)*(t-z)-(v-z)*(s-x)
  const interior=side(a[(i+2)%3])
  return b.every(p=>side(p)*interior<0)
 })
}

test('The rendered gravel and forecourt clear every asphalt, drain, kerb and lane triangle',()=>{
 const redFaces=[...triangles(paradeInk()[1])]
 assert.ok(redFaces.length)
 for(const key of ['1_-1','1_0','0_0']){
  const get=(dir:string)=>gunzipSync(readFileSync('public/data/'+dir+'/'+key+'.gz'))
  const tile=streetTile(key,1,get('streets'),get('kerbs'))
  for(const paint of tile.layers.filter(p=>p.order>=5)){
   for(const a of triangles(paint))for(const b of redFaces){
    if(a.right<b.left||a.left>b.right||a.bottom<b.top||a.top>b.bottom)continue
    assert.ok(separates(a.points,b.points)||separates(b.points,a.points),
     'Red surface touches '+key+' order '+paint.order+' at '+a.points[0])
   }
  }
 }
})

test('Anzac Parade leaves the Memorial approaches, both intersections and Parkes Way open',()=>{
 assert.equal(paradeIslands.length,4)
 for(const d of [262,305,605,623,1197,1228,1320])assert.ok(red(d),'missing gravel at '+d)
 for(const d of [238,285,610,614,618,1202,1208,1216,1330,1370]){
  for(const off of [-10,0,10])assert.ok(!red(d,off),'gravel in a road at '+d+' / '+off)
 }
 for(const d of [330,570,680,970,1110,1275])for(const off of [-24,24])assert.ok(!red(d,off))
 assert.ok(inside(paradeForecourt,210)&&!inside(paradeForecourt,210,16))
 assert.ok(!inside(paradeForecourt,238))
 assert.equal(paradePaths.length,4)
 for(const [i,d] of [599.9,627.6,1194.7,1224.45].entries())assert.ok(inside(paradePaths[i],d))
})

test('All 28 Hebe planters sit within the median, clear of footpaths',()=>{
 assert.equal(paradeBeds.length,28)
 assert.equal(paradeBeds.filter(p=>p.d<614).length,10)
 for(const {d,off} of paradeBeds){
  for(const sign of [-1,1])for(const side of [-1,1]){
   const u=d+sign*bedLength/2,v=off+side*bedWidth/2
   assert.ok(red(u,v),'planter outside median at '+u+' / '+v)
   assert.ok(!paradePaths.some(path=>inside(path,u,v)))
  }
 }
})

test('The dated gravel is above generic paving, behind asphalt and ready for the opening shot',()=>{
 const date=yearAt(events.find(e=>e.id==='parade')!.focus)
 assert.equal(date,paradeOpen)
 const {layers}=streetTile('1_0',0,gunzipSync(readFileSync('public/data/streets/1_0.gz')))
 const road=layers[0].order
 const walk=publicSpace([['walk',2004,0,paradeForecourt]])[0].order
 const [rim,brick]=paradeInk()
 assert.ok(walk<rim.order&&rim.order<brick.order&&brick.order<road)
 const paths=crossingInk().find(p=>p.order>brick.order&&p.order<road)
 assert.ok(paths&&paths.bytes.life[0]===2011)
 for(const {bytes} of [rim,brick]){
  assert.ok(bytes.index.length>0)
  for(let i=0;i<bytes.life.length;i+=2)assert.equal(bytes.life[i],Math.fround(date))
 }
})
