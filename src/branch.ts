import * as T from 'three/webgpu'
import {attribute,positionLocal,uniform,mix,vec3,smoothstep,texture,positionWorld,vec2} from 'three/tsl'
import {seed} from './math'
import type {Atmosphere} from './atmosphere'
import {Craft,type V} from './models/craft'
const capacity=5200
// At close range tree trunks branch into irregular, solid clusters. Match their
// positions, height, diameter, season and lifetime to the distant canopy layer.
function makeTree(pine:boolean,deciduous:boolean) {
 const c=new Craft()
 const rand=seed(pine?83:deciduous?136:345)
 const wood=pine?0x624730:deciduous?0x84715b:0xc8bba3
 const hues=pine?[0x47674a,0x536d46,0x355944,0x3d583b]:deciduous?[0xa3ad46,0x91a047,0x738636,0x9ba65b]:[0x657c53,0x657d61,0x537254,0x7e8b5f]
 // Prepared at roughly 5 m radius and 12 m height.
 c.cylinder(0,-1.8,0,.33,7.94,wood,.178,6)
 if(pine) {
  for(let i=0;i<8;i++)c.cylinder(0,2.2+i*1.1,0,4.3-i*.44,2.1,hues[i%4],0,9)
 } else {
  for(let i=0;i<8;i++){
   const a=i*2.4,r=2+rand()*1.7
   const end:V=[Math.cos(a)*r,5.4+i*.58+rand(),Math.sin(a)*r]
   const fork:V=[end[0]*.5,end[1]-.92,end[2]*.47]
   c.bar([0,2.9+i*.39,0],fork,.253,wood)
   c.bar(fork,end,.14,wood)
  }
 }
 const g=c.mesh().geometry
 const p=Array.from(g.getAttribute('position').array),normals=Array.from(g.getAttribute('normal').array),colors=Array.from(g.getAttribute('color').array),ix=Array.from(g.index!.array)
 const base=p.length/3
 const geom=new T.IcosahedronGeometry(1,1)
 const a=geom.getAttribute('position'),n=geom.getAttribute('normal')
 for(let i=0;i<(pine?1:22);i++){
  const angle=i*2.4
  const k=Math.sin(i*3.43)*.5+.5
  const r=(.57+rand()*.64)*3.61*(1-.72*k**4)
  const x=Math.sin(angle)*r,z=Math.cos(angle)*r,y=(deciduous?5.09:5.65)+k*5.17
  const w=(deciduous?1.74:1.37)+rand()*.88
  const col=new T.Color(hues[i%4])
  for(let j=0;j<a.count;j++){
   ix.push(p.length/3)
   const dx=a.getX(j),dy=a.getY(j),dz=a.getZ(j)
   const irregular=1+.24*Math.sin(dx*6+dy*7.3+dz*8.2+i*9)
   p.push(x+dx*w*irregular,y+dy*(deciduous?1.91:1.28)*irregular,z+dz*w*irregular)
   normals.push(dx,dy*.83+.31,dz)
   const tone=(.74+.34*k)*(.95+a.getY(j)*.26)
   colors.push(col.r*tone,col.g*tone,col.b*tone)
  }
 }
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setIndex(ix)
 const leaf=new Float32Array(p.length/3)
 leaf.fill(1,base)
 geo.setAttribute('foliage',new T.BufferAttribute(leaf,1))
 for(const name of ['nearRoot','nearLife'])geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage))
 geo.instanceCount=0
 g.dispose();geom.dispose()
 return geo
}
type NearMesh=T.Mesh<T.InstancedBufferGeometry,T.MeshLambertNodeMaterial>
export function lifeFactor(air:Atmosphere,life:ReturnType<typeof lifeNode>){
 const t=air.year
 const lived=smoothstep(life.y,life.y.add(.92),t).mul(smoothstep(life.z.sub(.53),life.z,t).oneMinus())
 const fire=life.w.mod(16).greaterThanEqual(8).select(1,0).mul(smoothstep(2003.047,2003.05,t)).mul(smoothstep(2005,2023,t).oneMinus())
 const mature=smoothstep(life.y,life.y.add(16),t).mul(.74).add(.26)
 const known=life.y.greaterThan(0).select(air.strict.oneMinus().max(smoothstep(2026,2026.7,t)),1)
 return lived.mul(fire.oneMinus()).mul(mature).mul(known)
}
function lifeNode(){return attribute('nearLife','vec4')}
export class Branches{
 meshes:NearMesh[]=[]
 private eye=uniform(new T.Vector3())
 private epoch=-1
 anchor=new T.Vector3(1e6,1e6,1e6)
 constructor(scene:T.Scene,private air:Atmosphere){
  const tree=attribute('nearRoot','vec4'),life=lifeNode()
  const base=tree.xyz
  // The shadow view uses the light as its camera. Keep the same trees.
  const dist=this.eye.sub(base).length()
  const spin=tree.x.mul(.742).add(tree.z.mul(3.2))
  const p=positionLocal
  const v=vec3(p.x.mul(spin.cos()).add(p.z.mul(spin.sin())),p.y,p.z.mul(spin.cos()).sub(p.x.mul(spin.sin())))
  const mat=new T.MeshLambertNodeMaterial({vertexColors:false,alphaTest:.353,side:T.DoubleSide})
  const leaf=attribute('foliage','float')
  // Dappled gaps through the crowns survive a close orbit, with mipmapping
  // keeping the same pattern stable at a distance.
  const basis=positionWorld.xz.add(vec2(positionWorld.y.mul(.61),positionWorld.y.mul(-1.23)))
  const noise=texture(air.noise,basis.div(114))
  const detail=texture(air.noise,positionWorld.yz.add(vec2(positionWorld.x.mul(.67),positionWorld.x.mul(.85))).div(58))
  const broad=texture(air.noise,positionWorld.xy.add(vec2(positionWorld.z.mul(.94),positionWorld.z.mul(-.71))).div(376))
  const holes=noise.r.mul(.47).add(detail.g.mul(.28)).add(broad.b.mul(.25))
  const light=holes.mul(1.18).add(broad.r.mul(.52)).add(.071)
  const decid=life.w.mod(8).greaterThan(3.5).and(life.w.mod(8).lessThan(6.5)).select(1,0)
  const cool=smoothstep(2011.2,2011.312,air.year).mul(smoothstep(2011.43,2011.74,air.year).oneMinus())
  const fall=decid.mul(leaf).mul(cool).mul(spin.sin().mul(.36).add(.6))
  mat.colorNode=attribute('color','vec3').mul(mix(1,light,leaf)).mul(mix(vec3(1),vec3(1.54,.48,.28),fall))
  mat.opacityNode=mix(1,holes.sub(.062).sub(fall.mul(.04)),leaf)
  const size=lifeFactor(air,life).mul(smoothstep(204,280,dist).oneMinus())
  const wind=air.time.mul(1.36).add(spin).add(v.y.mul(.6)).sin().mul(.067).mul(leaf)
  mat.positionNode=base.add(v.add(vec3(wind,0,wind.mul(.62))).mul(vec3(life.x.div(5),tree.w.div(12),life.x.div(5))).mul(size))
  for(let j=0;j<3;j++){
   const mesh=new T.Mesh(makeTree(j===2,j===1),mat)
   mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=true
   this.meshes.push(mesh)
   scene.add(mesh)
  }
 }
 update(p:T.Vector3,groves:Iterable<{data:Float32Array;lives:Float32Array;size:number}>){
  this.eye.value.copy(p)
  const epoch=Math.floor(this.air.year.value/4)*4
  if(this.epoch===epoch&&this.anchor.distanceToSquared(p)<22*22)return
  this.epoch=epoch
  this.anchor.copy(p)
  const count=[0,0,0]
  for(const {data,lives,size} of groves) {
   for(let j=0;j<size*4;j+=4){
    const x=p.x-data[j],z=p.z-data[j+2]
    if(x*x+z*z>310**2)continue
    const dy=p.y-data[j+1]
    if(x*x+dy*dy+z*z>310**2)continue
    if(lives[j+1]>epoch+5||lives[j+2]<epoch)continue
    const kind=lives[j+3]%8
    const k=kind===7?2:kind>=4?1:0
    if(count[k]>=capacity)continue
    const g=this.meshes[k].geometry
    const i=count[k]++
    g.getAttribute('nearRoot').setXYZW(i,data[j],data[j+1],data[j+2],data[j+3])
    g.getAttribute('nearLife').setXYZW(i,lives[j],lives[j+1],lives[j+2],lives[j+3])
   }
  }
  this.meshes.forEach((mesh,i)=>{
   mesh.visible=count[i]>0;mesh.geometry.instanceCount=count[i]
   if(count[i])for(const name of ['nearRoot','nearLife'])mesh.geometry.getAttribute(name).needsUpdate=true
  })
 }
}
