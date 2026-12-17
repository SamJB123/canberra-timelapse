/** Offline medial roof skeletons. The library's Wasm wrapper expects an
 * ordinary web environment. Supply it with the same standards from Node.
 * The library itself is a build tool, not included in the delivered site. */
import fs from "node:fs"
import vm from "node:vm"
import {createRequire} from "node:module"
const file=createRequire(import.meta.url).resolve('straight-skeleton')
const context={console,performance,TextDecoder,TextEncoder,crypto,URL,atob,btoa,fetch,setTimeout,clearTimeout,location:{href:'file://'+file},WebAssembly}
context.self=context.window=context
vm.runInNewContext(fs.readFileSync(file,'utf8'),context)
const s=context.SkeletonBuilder
await s.init()
import {gzipSync,gunzipSync,crc32} from 'node:zlib'
import {Earcut} from 'three/src/extras/Earcut.js'
const tiles=JSON.parse(fs.readFileSync('public/data/tiles.json','utf8')).tiles
fs.mkdirSync('public/data/roofs',{recursive:true})
const count={pitched:0,hipped:0,gables:0,complex:0,quadrangles:0,peakVertices:0,triangles:0,rejected:0,maxAreaDelta:0,bytes:0}
const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
const signed=p=>p.reduce((a,q,i)=>a+area([0,0],q,p[(i+1)%p.length]),0)*.5
function create(rings,id,meta){
 const outer=rings[0],source=rings.flat(),n=source.length
 if(n<3||n>85||source.some(([x,z])=>!Number.isFinite(x+z)))return null
 const footprint=Math.abs(signed(outer))-rings.slice(1).reduce((a,p)=>a+Math.abs(signed(p)),0)
 if(footprint<140)return null
 if(n===4&&outer.length===4){
  const length=outer.map(([x,z],i)=>Math.hypot(outer[(i+1)%4][0]-x,outer[(i+1)%4][1]-z))
  const longest=Math.max(...length),k=length.indexOf(longest)
  const box=length[k]*length[(k+1)%4]
  if(Math.abs(box/footprint-1)<.105&&Math.min(...length)>9&&Math.abs(longest/length[(k+2)%4]-1)<.09){
   count.quadrangles++
   if((meta&7)===2)count.gables++
   return 'simple'
  }
 }
 // Exact integer plan coordinates keep the Wasm predicates stable.
 const q=rings.map((p,i)=>{
  const pts=(signed(p)>0)===(i===0)?[...p]:[...p].reverse()
  if(!pts.length)throw Error('Empty ring')
  pts.push(pts[0])
  return pts
 })
 const result=s.buildFromPolygon(q)
 if(!result)return null
 const {vertices,polygons}=result
 const h=Math.max(...vertices.map(v=>v[2]))
 if(!Number.isFinite(h)||h<1.2)return null
 const xy=new Map(source.map((a,i)=>[a.join(),i]))
 const added=[]
 const idx=vertices.map(([x,z,y])=>{
  if(!y)return xy.get([x,z].join())
  added.push([Math.round(x),Math.round(z),Math.max(1,Math.round(y*255/h))])
  return n+added.length-1
 })
 if(idx.includes(undefined)||n+added.length>255)return null
 const tris=[]
 for(const p of polygons){
  if(p.length===3)tris.push(...p.map(i=>idx[i]))
  else{
   const sub=Earcut.triangulate(p.flatMap(i=>vertices[i].slice(0,2)),[])
   for(const i of sub)tris.push(idx[p[i]])
  }
 }
 if(tris.length<9||tris.length>255*3||!added.length)return null
 const all=source.concat(added)
 let planar=0
 for(let i=0;i<tris.length;i+=3){
  const a=all[tris[i]],b=all[tris[i+1]],c=all[tris[i+2]]
  planar+=Math.abs(area(a,b,c))/2
 }
 const err=Math.abs(planar-footprint)/footprint
 if(err>.015||!Number.isFinite(err))return null
 count.maxAreaDelta=Math.max(count.maxAreaDelta,err)
 const dest=Buffer.alloc(4+added.length*5+tris.length)
 dest.writeUInt16LE(id,0);dest[2]=added.length;dest[3]=tris.length/3
 let j=4
 for(const [x,z,y] of added){dest.writeInt16LE(x,j);dest.writeInt16LE(z,j+2);dest[j+4]=y;j+=5}
 dest.set(tris,j)
 count.complex++;count.triangles+=tris.length/3;count.peakVertices+=added.length
 return dest
}
const started=Date.now()
for(const [col,row,,qty] of tiles){
 const key=col+'_'+row
 const data=gunzipSync(fs.readFileSync('public/data/tiles/'+key+'.gz'))
 const finish=qty?fs.readFileSync('data/stage/houses/'+key+'.bin'):Buffer.alloc(0)
 if(finish.length!==qty*10||data.readUInt32LE(12)!==qty)throw Error('Finish register out of step '+key)
 const hdr=Buffer.alloc(12);hdr.writeUInt32LE(1,0);hdr.writeUInt32LE(qty,4)
 hdr.writeUInt32LE(crc32(data.subarray(16,16+data.readUInt32LE(4))),8)
 const parts=[hdr,finish]
 let i=16
 for(let k=0;k<qty;k++){
  const flags=data[i+8],num=data[i+9],rings=[]
  i+=10
  for(let u=0;u<num;u++){
   const n=data.readUInt16LE(i);i+=2
   const pts=[]
   for(let a=0;a<n;a++){pts.push([data.readInt16LE(i),data.readInt16LE(i+2)]);i+=4}
   rings.push(pts)
  }
  if((flags&1)&&!(flags&64)){
   count.pitched++
   let built=null
   try{built=create(rings,k,finish[k*10])}catch{}
   if(!built){count.rejected++;finish[k*10]|=128}
   else if(built!=='simple')parts.push(built)
  }
 }
 const raw=Buffer.concat(parts)
 const zip=gzipSync(raw,{level:7,mtime:0})
 count.bytes+=zip.length
 fs.writeFileSync('public/data/roofs/'+key+'.gz',zip)
 if(qty>5200)console.log(key,count.pitched,Math.round((Date.now()-started)/100)/10)
}
count.hipped=count.pitched-count.gables-count.rejected
fs.writeFileSync('data/evidence/roofs.json',JSON.stringify(count,null,2)+'\n')
console.log(count)

