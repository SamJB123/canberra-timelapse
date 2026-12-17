import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import * as T from 'three/webgpu'
import {Ground,basins,type Index} from '../src/data'
import {buildTile,PICK_FIELDS} from '../src/geometry'
import {geometry} from '../src/city'
import {buildingID,hitTest,lookup,heightFraction} from '../src/inspect'
import {atDate,smooth} from '../src/math'
import {viewAt,yearAt} from '../src/time'
import {events} from '../src/story'
import {Works,Craft,type V} from '../src/models/craft'
import {belconnenOwl} from '../src/models/owl'
import {government} from '../src/models/parliament'
import {audience,apology,outdoorAttendance} from '../src/models/apology'
import {murdoch,ceremonialEntrance} from '../src/models/murdoch'
import {bridges} from '../src/models/bridges'
import {gradedApproaches} from '../src/models/crossings'
import {RoofData} from '../src/roofData'

const bytes=(file:string)=>gunzipSync(readFileSync('public/data/'+file))
const land=new Ground(bytes('terrain.bin.gz'),bytes('centre.bin.gz'),bytes('valley.bin.gz'),bytes('capital.bin.gz'),bytes('district-lakes.bin.gz'))
const index:Index=JSON.parse(readFileSync('public/data/tiles.json','utf8'))

test('Restored valley, flood thresholds and Capital Hill use metres and reversible dates',()=>{
 let cells=0,inside=0
 for(const p of land.hydro.pages)for(let j=0;j<64;j++)for(let i=0;i<64;i++){
  const h=p.first[j*65+i]
  if(h===2200)continue
  assert.ok(h>=-1200&&h<=593)
  cells++
  const x=p.i*256+i*4,z=p.j*256+j*4
  if(x>=-4685&&x<=2765&&z>=-1424&&z<=1607)inside++
 }
 // ACT lake polygon, plus the separately reconstructed upstream reaches.
 assert.ok(inside>386000&&inside<401000)
 assert.ok(cells>inside+20000)
 assert.ok(land.height(144,1290,1913)>59)
 assert.ok(land.height(144,1290,1982)<38)
 // The separate architectural roof and flag mast are above the ground slab.
 assert.ok(Math.abs(land.height(144,1290,2026)-40.61)<.08)
 assert.ok(Math.abs(land.height(144,1290,1913)-land.height(144,1290,1800))<.1)
 const v=land.height(952,-159,1958)
 assert.ok(land.height(952,-159,1964)<v-.45)
 assert.equal(v,land.height(952,-159,1958))
 for(const [i,b] of basins.entries()){
  const f=land.inland[i].flood
  const a=f.filter(n=>n>0).length*16
  assert.ok(Math.abs(a-(i?649850:1041130))<9000)
  assert.ok(f.every(n=>n<=b.span*100))
 }
})
test('Every tour view has a well-defined ground height and horizon',()=>{
 for(const e of events){
  for(const t of [e.start,e.focus]){
   const v=viewAt(t)
   const h=land.height(v.x,v.z,yearAt(t))
   assert.ok(h>=-55&&h<=600,e.title+' '+h)
  }
 }
 for(const d of [5744,6144,22100,24400]){
  for(const year of [1800,1963.82,2026])assert.ok(Math.abs(land.height(d-.01,0,year)-land.height(d+.01,0,year))<.2)
 }
})
test('Rejected data version, roof picking, courtyard hole, and strict history',()=>{
 assert.throws(()=>buildTile('0_0',1,new Uint8Array(16),land),/format/)
 const data=Buffer.alloc(16+10+2*18)
 data.writeUInt32LE(2);data.writeUInt32LE(data.length-16,4);data.writeUInt32LE(1,12)
 data.writeUInt16LE(19310,16);data.writeUInt16LE(200,18);data[25]=2
 let offset=26
 for(const d of [15,5]){
  data.writeUInt16LE(4,offset);offset+=2
  for(const n of [-d,-d,d,-d,d,d,-d,d]){data.writeInt16LE(n*10,offset);offset+=2}
 }
 const {blocks,pick}=buildTile('0_0',1,data,land)
 const tiles=new Map([['0_0',{blocks:new T.Mesh(geometry(blocks)),pick}]])
 const down=(x:number,z=0)=>new T.Ray(new T.Vector3(x,100,z),new T.Vector3(0,-1,0))
 const b=hitTest(tiles,down(11),2026.9,true,250)!
 assert.equal(b.height,20)
 assert.equal(b.year,1931)
 assert.equal(lookup(tiles,b.id,[1930],false)?.id,b.id)
 assert.equal(lookup(tiles,'bad key',[2026.95],false),undefined)
 assert.equal(hitTest(tiles,down(0),2026.9,true,250),undefined)
 assert.equal(hitTest(tiles,down(11),2026.9,true,5),undefined)
 assert.equal(hitTest(tiles,down(11),1931,true,250),undefined)
 assert.equal(hitTest(tiles,down(11),1915,false,250),undefined)
 assert.equal(hitTest(tiles,down(11),1930,false,250)?.id,b.id)
 const side=(height:number)=>new T.Ray(new T.Vector3(-70,b.y-height,0),new T.Vector3(1,0,0))
 assert.equal(hitTest(tiles,side(1),1932,false,100)?.id,b.id)
 assert.equal(hitTest(tiles,side(1),1930,false,100),undefined)
 assert.equal(heightFraction(1962,32,2003.4),0)
 assert.equal(heightFraction(1962,32,2008),1)
})
test('Every packed building can be triangulated, identified and selected consistently at both levels of detail',()=>{
 const ids=new Set<string>()
 let duplicates=0,missed=0
 for(const [col,row,,count] of index.tiles){
  const key=col+'_'+row
  const buffer=bytes('tiles/'+key+'.gz')
  const v=buildTile(key,1,buffer,land,bytes('roofs/'+key+'.gz'))
  const {blocks:b,pick:p}=v
  assert.equal(p.length%PICK_FIELDS,0)
  missed+=count-p.length/PICK_FIELDS
  assert.equal(b.detail?.length,b.xyz.length/3*4)
  for(const mesh of [b]){
   assert.equal(mesh.index.length%3,0)
   assert.ok(mesh.index.every(n=>n<mesh.xyz.length/3))
   assert.ok(mesh.xyz.every(Number.isFinite))
   assert.ok(mesh.life.every((n,i)=>i%2||n>=1824))
  }
  for(let i=0;i<p.length;i+=PICK_FIELDS){
   const id=buildingID(key,p,i)
   if(ids.has(id))duplicates++
   ids.add(id)
   assert.ok(p[i+8]<b.index.length)
   assert.ok(p[i+7]>0&&p[i+6]>1824)
  }
  const far=buildTile(key,0,buffer,land).pick
  for(let i=0;i<far.length;i+=PICK_FIELDS)assert.ok(ids.has(buildingID(key,far,i)))
 }
 assert.equal(duplicates,0,'Ambiguous identities')
 assert.equal(missed,0,'Unrenderable polygons')
})
test('The individual landmark stages never appear on Country and survive reverse scrubbing',ctx=>{
 // Bypass only the canvas-painted flag in Node. Browser tests render the cloth.
 ctx.mock.method(Craft.prototype,'cloth',()=>{})
 const w=new Works(new T.Scene(),land)
 belconnenOwl(w);bridges(w);government(w)
 const cam=new T.PerspectiveCamera()
 function state(y:number,strict=false){
  w.update(y,100,strict,cam)
  return w.list.filter(v=>v.root.visible&&v.list.some(m=>m.mesh.visible)).map(v=>v.id)
 }
 const owl=w.list.find(v=>v.id==='owl')!
 cam.position.copy(owl.root.position)
 assert.ok(!state(2010).includes('owl'))
 assert.ok(state(atDate(2011,5,12)+.001).includes('owl'))
 assert.ok(state(2026).includes('owl'))
 assert.deepEqual(state(1800),[])
 assert.deepEqual(state(1819,true),[])
 cam.position.set(280,150,560)
 const all=state(2026)
 assert.ok(all.includes('parliament'))
 assert.ok(!state(1958).includes('parliament'))
 assert.deepEqual(state(2026),all)
})

test('The pre-lake channel crosses the map seams at Dairy Flat and the dam',()=>{
 const reaches=JSON.parse(readFileSync('data/evidence/molonglo-reaches.json','utf8'))
 const old=JSON.parse(readFileSync('data/evidence/molonglo-1958.json','utf8'))
 for(const points of [old,...reaches.endpoints.map((r:{centreline:number[][]})=>r.centreline)]){
  let maxDelta=0,last:number|null=null
  for(const [x,z] of points){
   const h=land.hydro.water(x,z,1800)
   assert.ok(h!==null,'Dry historic channel at '+[x,z])
   if(last!==null)maxDelta=Math.max(maxDelta,Math.abs(h-last))
   last=h
  }
  assert.ok(maxDelta<.47,'Vertical discontinuity at '+maxDelta)
 }
 // Upstream backwater rises with the lake, while the tailwater remains low.
 for(const [x,z] of [[2714,982],[2366,1550]]){
  const pre=land.hydro.water(x,z,1800)!
  assert.ok(pre>2&&pre<3.3)
  assert.ok(land.height(x,z,1800)<pre-.75)
  assert.equal(land.hydro.water(x,z,2026),5.93)
 }
 const tail=land.hydro.water(-4660,303,2026)!
 assert.ok(tail<-10&&Math.abs(tail-land.hydro.water(-4660,303,1800)!)<.1)
})


test('National Apology is a lawn gathering with separate seated and standing positions facing the screens',ctx=>{
 const people=audience()
 assert.equal(people.length,outdoorAttendance)
 assert.ok(outdoorAttendance>7000&&outdoorAttendance<7500)
 const seated=people.filter(p=>p.seated)
 assert.equal(seated.length,1425)
 assert.deepEqual(people,audience())
 const cells=new Map<number,typeof people>()
 for(const p of people){
  assert.ok(Math.abs(p.x)<33&&p.d>530&&p.d<660)
  assert.ok(Math.cos(p.angle)>0)
  if(p.seated)assert.ok(p.d<570)
  const cell=Math.floor(p.x)+Math.floor(p.d)*100
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   for(const q of cells.get(cell+i+100*j)??[])assert.ok(Math.hypot(q.x-p.x,q.d-p.d)>=(p.seated||q.seated?.803:.649))
  }
  if(!cells.has(cell))cells.set(cell,[])
  cells.get(cell)!.push(p)
 }
 ctx.mock.method(Craft.prototype,'cloth',()=>{})
 const w=new Works(new T.Scene(),land)
 apology(w)
 const cam=new T.PerspectiveCamera()
 const show=(at:number)=>{
  w.update(yearAt(at),at,false,cam)
  let n=0
  w.scene.traverseVisible(q=>{if(q instanceof T.InstancedMesh)n+=q.count})
  return n
 }
 for(const at of [0,421.5,429.6,480,422])assert.equal(show(at),0)
 for(const at of [424,426.4,427,425])assert.equal(show(at),people.length)
})

test('The Provisional Parliament House opening decorations only belong to the ceremony',ctx=>{
 const labels:string[]=[]
 ctx.mock.method(Craft.prototype,'cloth',function(this:Craft,...args:Parameters<Craft['cloth']>){
  labels.push(args[4]??'australia')
  this.box(args[0],args[1],args[2],.08,.08,.08,0xffffff)
 })
 ctx.mock.method(Craft.prototype,'banner',(...args:Parameters<Craft['banner']>)=>{labels.push('drape-'+args[5])})
 const w=new Works(new T.Scene(),land),cam=new T.PerspectiveCamera()
 murdoch(w)
 const old=w.list.find(p=>p.id==='old')!
 const flags=(y:number)=>{
  w.update(y,0,true,cam)
  return old.list.filter(s=>s.mesh.visible&&s.motion==='appear').map(s=>s.start)
 }
 assert.equal(flags(1928.3).length,0)
 assert.equal(flags(atDate(1928,11,11)).length,1)
 assert.equal(flags(1957.35).length,0)
 assert.equal(flags(1975.8).length,1)
 labels.length=0
 ceremonialEntrance(new Craft())
 assert.equal(labels.filter(q=>q.startsWith('drape-')).length,10)
 assert.equal(labels.filter(q=>!q.startsWith('drape-')).length,2)
})


test('The raised Molonglo approaches clear the terrain across the carriageways and verges',()=>{
 const approaches=gradedApproaches(land)
 assert.equal(approaches.length,4)
 for(const {line,width,point,ground,side,way} of approaches){
  // Check the five height constraints from the grader before the handoff
  // to the draped pavement. The design margin at those stations is 48 cm.
  for(const [i,{s}] of line.entries()){
   if(s>162)break
   for(const fraction of [-1,-.5,0,.5,1]){
    const [x,y,z]=point(i,fraction*width(s))
    assert(y-ground(x,z)>=.48-1e-6,way+' missed its graded profile at '+s)
   }
  }
  // Between stations, sample both possible triangulations of the actual
  // strips all the way to the last line marking. Leave 40 cm of clearance
  // for the terrain mesh approximation between height samples.
  let min=Infinity,count=0
  function triangle(a:V,b:V,c:V){
   for(let u=0;u<=16;u++)for(let v=0;v<=16-u;v++){
    const [x,y,z]=a.map((q,i)=>q+(b[i]-q)*u/16+(c[i]-q)*v/16)
    min=Math.min(min,y-ground(x,z))
    count++
   }
  }
  function crossSection(i:number){
   const s=line[i].s
   const verge=side*(3.51+1.3*smooth(86,154,s))
   return [-side*width(s),0,verge,side*width(s)].map(m=>point(i,m))
  }
  for(let k=1;k<line.length&&line[k].s<=164;k++){
   const a=crossSection(k-1),b=crossSection(k)
   for(let j=0;j<3;j++){
    triangle(a[j],b[j],b[j+1]);triangle(a[j],b[j+1],a[j+1])
    triangle(a[j+1],b[j+1],b[j]);triangle(a[j+1],b[j],a[j])
   }
  }
  assert(count>140000)
  assert(min>.4,way+' minimum clearance '+min)
 }
})
test('A stale roof tile is rejected even if the building count still matches',()=>{
 const [col,row]=index.tiles.find(t=>t[3]>130)!
 const key=col+'_'+row
 const city=bytes('tiles/'+key+'.gz'),roofs=bytes('roofs/'+key+'.gz')
 const end=16+city.readUInt32LE(4),count=city.readUInt32LE(12)
 assert.equal(new RoofData(roofs,city,end,count).total,count)
 city[end-1]^=1
 assert.throws(()=>new RoofData(roofs,city,end,count),/does not match/)
})
