import {positionLocal,texture,vec2,vec3} from 'three/tsl'
import {noiseMap} from '../atmosphere'
import {flyingFlag,wind,type Standard} from './flag'
import * as T from 'three/webgpu'
import {timeAt} from '../time'
import {smooth,radians} from '../math'
import type {Ground} from '../data'

export const stone=0xe8e0c9,white=0xf5f0e1,glass=0x405864,iron=0x656a65,bronze=0x99704a,brick=0xad6549,slate=0x65615c,green=0x77964c
export type V=[number,number,number]
const cube=new T.BoxGeometry()
const axis=new T.Vector3(0,1,0)
const mat=new T.MeshLambertNodeMaterial({vertexColors:true,side:T.DoubleSide})
// Grain is in metres and locked to each mesh so a moving roof keeps
// its finish. Mipmaps attenuate grain in distant aerial views.
const grain=noiseMap()
const uv=positionLocal.xz.add(vec2(positionLocal.y.mul(.34),positionLocal.y.mul(.86)))
const weather=texture(grain,uv.div(3800)).r.mul(.13).add(texture(grain,uv.div(325)).g.mul(.11)).add(texture(grain,uv.div(46)).b.mul(.22))
mat.colorNode=vec3(weather.add(.775))
const shapes=new Map<string,T.BufferGeometry>()
function form(key:string,make:()=>T.BufferGeometry){
 let g=shapes.get(key);if(!g){g=make();shapes.set(key,g)}return g
}
/** Builder for a single independently animated construction stage.
 * Coordinates are local metres. Box heights start at the base of each feature. */
export class Craft {
 private flags:T.Mesh[]=[]
 private xyz:number[]=[];private rgb:number[]=[];private normals:number[]=[];private idx:number[]=[]
 private pos=new T.Vector3();private rot=new T.Quaternion();private aux=new T.Vector3()
 private add(geometry:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,colour:number,rotation:number|T.Quaternion=0){
  const p=geometry.getAttribute('position'),normal=geometry.getAttribute('normal')
  const q=typeof rotation==='number'?this.rot.setFromAxisAngle(axis,-rotation*radians):rotation
  const start=this.xyz.length/3,c=new T.Color(colour)
  for(let i=0;i<p.count;i++){
   const a=this.pos.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(q)
   this.xyz.push(a.x+x,a.y+y,a.z+z)
   const n=this.aux.set(normal.getX(i)/w,normal.getY(i)/h,normal.getZ(i)/d).normalize().applyQuaternion(q)
   this.normals.push(n.x,n.y,n.z)
   const ao=1-.15*Math.max(0,-p.getY(i)*2)
   this.rgb.push(c.r*ao,c.g*ao,c.b*ao)
  }
  if(geometry.index){for(const v of geometry.index.array)this.idx.push(v+start)}
  else for(let i=0;i<p.count;i++)this.idx.push(i+start)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,angle=0){
  this.add(cube,x,y+h/2,z,w,h,d,c,angle)
 }
 cylinder(x:number,y:number,z:number,r:number,h:number,c:number,rt=r,segments=24){
  const ratio=rt/r
  this.add(form('c'+segments+'/'+ratio,()=>new T.CylinderGeometry(ratio,1,1,segments)),x,y+h/2,z,r,h,r,c)
 }
 sphere(x:number,y:number,z:number,w:number,h:number,d:number,c:number,top=false){
  this.add(form('s'+top,()=>new T.SphereGeometry(1,24,14,0,Math.PI*2,0,top?Math.PI/2:Math.PI)),x,y,z,w,h,d,c)
 }
 shrub(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  this.add(form('shrub',()=>new T.SphereGeometry(1,8,5)),x,y,z,w,h,d,c)
 }
 bar(a:V,b:V,r:number,c:number,square=false){
  const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=d.length();if(len<.0001)return
  const rot=new T.Quaternion().setFromUnitVectors(axis,d.normalize())
  this.add(square?cube:form('pipe',()=>new T.CylinderGeometry(.5,.5,1,8)),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,c,rot)
 }
 face(points:V[],c:number){
  const a=new T.Vector3(...points[0]),b=new T.Vector3(...points[1]),d=new T.Vector3(...points[2])
  const n=b.sub(a).cross(d.sub(a)).normalize()
  const k=this.xyz.length/3,colour=new T.Color(c)
  for(const v of points){this.xyz.push(...v);this.normals.push(n.x,n.y,n.z);this.rgb.push(colour.r,colour.g,colour.b)}
  for(let i=1;i<points.length-1;i++)this.idx.push(k,k+i,k+i+1)
 }
 roof(x:number,y:number,z:number,w:number,d:number,rise:number,c:number,hip=true){
  const a=x-w*.5,b=x+w*.5,f=z-d*.5,g=z+d*.5
  const off=hip?Math.min(w*.45,d*.5):0
  const l:V=[a+off,y+rise,z],r:V=[b-off,y+rise,z]
  this.face([[a,y,f],l,r,[b,y,f]],c)
  this.face([[b,y,g],r,l,[a,y,g]],c)
  this.face([[a,y,g],l,[a,y,f]],c)
  this.face([[b,y,f],r,[b,y,g]],c)
 }
 facade(x:number,y:number,z:number,w:number,h:number,d:number,floors:number,c=stone,frame=glass,spacing=3){
  this.box(x,y,z,w,h,d,c)
  const storey=h/floors
  for(let j=0;j<floors;j++)for(const sign of [-1,1]){
   const yy=y+(j+.22)*storey
   for(let i=-w/2+spacing*.73;i<w/2-.3;i+=spacing)this.box(x+i,yy,z+sign*d*.5,spacing*.47,storey*.5,.14,frame)
   for(let i=-d/2+spacing*.73;i<d/2-.3;i+=spacing)this.box(x+sign*w*.5,yy,z+i,.14,storey*.5,spacing*.47,frame)
  }
  this.box(x,y+h-.25,z,w+.64,.49,d+.64,c)
 }
 stairs(x:number,y:number,z:number,w:number,n:number,depth=.44,step=.17,sign=-1){
  for(let i=0;i<n;i++)this.box(x,y,z+(n-i)*depth*sign,w,(i+1)*step,depth+.01,stone)
 }
 pole(x:number,y:number,z:number,h:number){
  this.cylinder(x,y,z,Math.max(.062,h*.008),h,0xdad9ce,.055)
  this.sphere(x,y+h,z,.112,.134,.112,bronze)
 }
 cloth(x:number,top:number,z:number,width:number,pattern:Standard='australia'){
  this.flags.push(flyingFlag(x,top,z,width,pattern))
 }
 flag(x:number,y:number,z:number,h:number,w:number,pattern:Standard='australia'){
  this.pole(x,y,z,h)
  this.cloth(x,y+h-.13,z,w,pattern)
 }
 banner(x:number,y:number,z:number,length:number,angle:number,pattern:Standard){
  const vx=Math.cos(angle),vz=-Math.sin(angle)
  const peg=(t:number):V=>[x+vx*t,y+.216*t,z+vz*t]
  const end=length*.5+.75
  this.bar(peg(-.16),peg(end),.109,0xe2d7b4)
  this.bar(peg(2),[x,y-1.3,z+.07],.087,0xb9af95)
  this.sphere(...peg(end),.124,.127,.124,bronze)
  const cloth=flyingFlag(...peg(.65),length,pattern,true)
  cloth.rotation.y=angle
  this.flags.push(cloth)
 }
 mesh(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setIndex(this.idx)
  const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true
  for(const cloth of this.flags)m.add(cloth)
  return m
 }
}
export type Build=(m:Craft)=>void
export type Stage={mesh:T.Mesh;starts:number;leaves:number;fade:number;start:number;end:number;down:number;gone:number;motion:'rise'|'length'|'appear'|'full';base:number;pivot:number;estimate:boolean;proposal:boolean}
export type Site={id:string;root:T.Group;list:Stage[];maxRange:number}
export class Works {
 list:Site[]=[]
 showDesign=true
 moves:((year:number,seconds:number,strict:boolean)=>void)[]=[]
 constructor(readonly scene:T.Scene,readonly ground:Ground){}
 site(id:string,x:number,z:number,angle=37.26,y=this.ground.height(x,z),maxRange=17000) {
  const root=new T.Group()
  root.position.set(x,y,z);root.rotation.y=-angle*radians;root.name=id
  this.scene.add(root)
  const list:Stage[]=[]
  this.list.push({id,root,list,maxRange})
  const stage=(start:number,end:number,build:Build,options:Partial<Omit<Stage,'mesh'|'start'|'end'|'starts'|'leaves'|'fade'>>={})=>{
   const b=new Craft();build(b)
   const mesh=b.mesh()
   root.add(mesh)
   const starts=timeAt(start)
   const leaves=options.gone!==undefined?timeAt(options.gone):Infinity
   // In a compressed century a whole day can be less than one frame.
   // Begin retiring temporary elements early enough for visible movement,
   // always inside their period of existence. Strict snapshots stay exact.
   const fade=Number.isFinite(leaves)?Math.min(1.08,(leaves-starts)*.36):0
   const rec={mesh,start,end,starts,leaves,fade,down:3000,gone:3001,motion:'rise' as const,base:0,pivot:0,estimate:false,proposal:false,...options}
   if(rec.motion==='appear'){
    mesh.material=mat.clone()
    mesh.material.transparent=true
    mesh.material.forceSinglePass=true
    for(const child of mesh.children)if(child instanceof T.Mesh){
     child.material=child.material.clone()
     child.material.transparent=true
     child.material.forceSinglePass=true
    }
   }
   mesh.position.y=rec.base
   list.push(rec)
   return mesh
  }
  return {root,stage}
 }
 update(year:number,seconds:number,strict:boolean,camera:T.Camera){
  wind.value=seconds
  const time=timeAt(year)
  for(const site of this.list) {
   site.root.visible=site.root.position.distanceTo(camera.position)<site.maxRange
   if(!site.root.visible)continue
   for(const {mesh,start,end,down,gone,motion,pivot,estimate,proposal,starts,leaves,fade} of site.list){
    let a=strict?+(year>=end):smooth(start,end,year)
    let d=strict?+(year>=gone):smooth(down,gone,year)
    if(!strict&&fade>0){
     if(motion==='appear')a=Math.min(a,smooth(starts,starts+Math.min(.66,fade),time))
     d=Math.max(d,smooth(leaves-fade,leaves,time))
    }
    const t=a*(1-d)
    mesh.visible=t>.001&&(!strict||!estimate)&&(!proposal||this.showDesign)
    if(!mesh.visible)continue
    if(motion==='appear'){
     const material=mesh.material as T.Material
     material.opacity=t
     material.depthWrite=t>.77
     mesh.castShadow=t>.58
     for(const child of mesh.children)if(child instanceof T.Mesh){
      child.material.opacity=t
      child.material.depthWrite=material.depthWrite
      child.castShadow=mesh.castShadow
     }
    }
    if(motion==='rise')mesh.scale.y=t
    if(motion==='length'){mesh.scale.x=t;mesh.position.x=pivot*(1-t)}
    if(motion==='full')mesh.scale.setScalar(t)
   }
  }
  for(const fn of this.moves)fn(year,seconds,strict)
 }
}
