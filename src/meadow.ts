import * as T from 'three/webgpu'
import { attribute,cameraPosition,positionLocal,vec3,smoothstep,mix } from 'three/tsl'
import {seed} from './math'
import { Ground } from './data'
import type { Atmosphere } from './atmosphere'

// Each 12 m square has a fixed population. Only the squares near the eye
// enter the live buffer. These plants are scenery, never individual records.
const span=12, capacity=66000
type Block={data:number[]}
function grass(){
 const geom=new T.InstancedBufferGeometry()
 const pos:number[]=[],idx:number[]=[],light:number[]=[]
 const random=seed(73)
 for(let i=0;i<11;i++){
  const a=2.39996*i,b=i*5,cs=Math.cos(a),sn=Math.sin(a)
  const radius=random()*.37,w=.019+random()*.073
  const h=.62+.41*random()-.7*radius
  const spread=radius+.22+random()*.28
  const blade=(r:number,y:number,k:number)=>pos.push(cs*r-k*sn,y,sn*r+k*cs)
  blade(radius,-.22,-w)
  blade(radius,-.22,w)
  blade(radius*.61+spread*.35,h*.65,-w*.49)
  blade(radius*.61+spread*.35,h*.65,w*.49)
  blade(spread,h,0)
  light.push(.32,.39,.63,.9,1.32)
  idx.push(b,b+1,b+3,b,b+3,b+2,b+2,b+3,b+4)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setAttribute('value',new T.Float32BufferAttribute(light,1))
 geom.setAttribute('plant',new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage))
 geom.setAttribute('stem',new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage))
 geom.setIndex(idx)
 return geom
}
export class Meadow {
 private blocks=new Map<string,Block>()
 private index=''
 private geometry=grass()
 private mesh:T.Mesh
 constructor(scene:T.Scene,private ground:Ground,air:Atmosphere){
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const p=positionLocal
  const root=attribute('plant','vec4'),stem=attribute('stem','vec3')
  const d=cameraPosition.sub(root.xyz).length()
  const fade=smoothstep(84,129,d).oneMinus().mul(smoothstep(stem.x.sub(1.2),stem.x,air.year).oneMinus())
  const gust=air.time.mul(2.24).add(root.x.mul(.42)).add(root.z.mul(.55)).sin().mul(.08).mul(p.y.mul(p.y))
  const size=vec3(root.w.pow(.52),root.w,root.w.pow(.52))
  mat.positionNode=root.xyz.add(p.add(vec3(gust,0,gust.mul(.67))).mul(size).mul(fade))
  const dark=vec3(.106,.159,.047),tan=vec3(.72,.589,.239)
  mat.colorNode=mix(dark,tan,stem.y).mul(attribute('value','float')).mul(stem.z)
  this.mesh=new T.Mesh(this.geometry,mat)
  this.mesh.visible=false
  this.mesh.frustumCulled=false
  scene.add(this.mesh)
 }
 private block(i:number,j:number){
  const rnd=seed((Math.imul(i,1410991)^Math.imul(j,4541783)^193344408)>>>0)
  const data:number[]=[]
  const g=this.ground
  for(let k=0;k<113;k++){
   const x=(i+rnd())*span,z=(j+rnd())*span
   const dist=-g.hydro.bank(x,z)
   if(dist<-.84)continue
   const edge=dist<5.5
   const concentration=.46+.23*Math.sin(x*1.63+z*.97)+.28*Math.cos(x*.48-z*.32)+.11*Math.cos(x*4.45+z*2.86)
   if(rnd()>concentration+(edge?.46:-.03))continue
   const age=edge?1959.8:1824+rnd()*36
   const n=edge?4:1
   for(let blade=0;blade<n;blade++){
    const a=x+(rnd()-.5)*1.3,b=z+(rnd()-.5)*1.3
    const y=g.height(a,b,1801)
    const height=edge?.46+rnd()*.89:.14+rnd()*.57
    const t=edge?.05+rnd()*.26:.23+concentration*.28+rnd()*.4
    data.push(a,y-.027,b,height,age,t,.63+rnd()*.55)
   }
  }
  return {data}
 }
 update(camera:T.PerspectiveCamera,y:number){
  const p=camera.position
  this.mesh.visible=y<1960&&p.y<190&&p.y-this.ground.height(p.x,p.z,y)<131
  if(!this.mesh.visible)return
  const i=Math.floor(p.x/span),j=Math.floor(p.z/span)
  const k=i+' '+j
  if(this.index===k)return
  this.index=k
  const keep=new Map<string,Block>()
  const plant=this.geometry.getAttribute('plant'),stem=this.geometry.getAttribute('stem')
  let n=0
  for(let a=i-11;a<=i+11;a++)for(let b=j-11;b<=j+11;b++){
   const id=a+' '+b
   const block=this.blocks.get(id)??this.block(a,b)
   keep.set(id,block)
   const data=block.data
   for(let o=0;o<data.length&&n<capacity;o+=7,n++){
    plant.setXYZW(n,data[o],data[o+1],data[o+2],data[o+3])
    stem.setXYZ(n,data[o+4],data[o+5],data[o+6])
   }
  }
  this.blocks=keep
  this.geometry.instanceCount=n
  plant.needsUpdate=true
  stem.needsUpdate=true
 }
}
