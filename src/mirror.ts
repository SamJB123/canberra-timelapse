import * as T from 'three/webgpu'
import {uniform,vec4,vec2,positionWorld,texture,normalize,cameraPosition,mix} from 'three/tsl'
import { type Pose, smooth } from './math'
import type {Atmosphere} from './atmosphere'
import type {Ground} from './data'


// A second, lower-resolution view of the same scene. Reflect about the local
// water elevation. Farther along a sloping river this is an approximation.
export class Reflection {
 private mirror=new T.PerspectiveCamera()
 private comparisonMirror=new T.PerspectiveCamera()
 private target=new T.RenderTarget(912,512,{samples:0,depthBuffer:true})
 private enabled=uniform(0)
 private projection=uniform(new T.Matrix4())
 private plane=new T.Plane()
 private v=new T.Vector4()
 private q=new T.Vector4()
 constructor(private air:Atmosphere,private ground:Ground){
  this.target.texture.name='Molonglo reflection'
  this.target.texture.colorSpace=T.LinearSRGBColorSpace
 }
 tint(){
  const plane=this.projection.mul(vec4(positionWorld,1))
  const uv=plane.xy.div(plane.w).mul(vec2(.5,-.5)).add(.5)
  const pos=positionWorld.xz
  const drift=vec2(this.air.time.mul(.37),this.air.time.mul(-.71))
  const ripple=texture(this.air.noise,pos.add(drift).mul(vec2(.0018,.0053))).rg.sub(.5)
  const wake=texture(this.air.noise,pos.sub(drift).mul(vec2(.008,.017))).rg.sub(.5)
  const sky=texture(this.target.texture,uv.add(ripple.add(wake.mul(.47)).mul(vec2(.009,.051))).clamp(.002,.998))
  const look=normalize(cameraPosition.sub(positionWorld)).y.abs()
  const fresnel=look.oneMinus().pow(3.2).mul(.73).add(.12)
  const weight=this.enabled.mul(plane.w.greaterThan(0).select(1,0)).mul(fresnel)
  return {rgb:sky.rgb,weight}
 }
 private levelAt(v:Pose,y:number){
  if(v.range>2900)return null
  const radius=Math.min(1370,Math.max(63,v.range*.81)),step=Math.max(4,Math.ceil(radius/61)*4)
  const base=this.air.level.value
  let best=Infinity,found:number|null=null
  for(let b=-15;b<=15;b++)for(let a=-15;a<=15;a++){
   const d=a*a+b*b
   if(d>225||d>=best)continue
   const local=this.ground.hydro.water(v.x+a*step,v.z+b*step,y,base)
   if(local!==null){best=d;found=local}
  }
  if(found===null)return null
  return {height:found,weight:1-smooth(1900,2900,v.range)}
 }
 render(renderer:T.WebGPURenderer,scene:T.Scene,camera:T.PerspectiveCamera,lake:T.Mesh,v:Pose,year:number,quality:number,comparison=false){
  this.enabled.value=0
  if(quality<.76)return
  const plane=this.levelAt(v,year)
  if(!plane||camera.position.y<plane.height+.6)return
  const {height,weight}=plane,c=comparison?this.comparisonMirror:this.mirror
  c.copy(camera,false)
  c.position.y=2*height-camera.position.y
  c.lookAt(v.x,2*height-v.y,v.z)
  c.updateMatrixWorld()
  const p=c.projectionMatrix
  this.projection.value.multiplyMatrices(p,c.matrixWorldInverse)
  // Oblique near clipping in camera coordinates. WebGPU depth is 0..1.
  this.plane.setComponents(0,1,0,-height-.055).applyMatrix4(c.matrixWorldInverse)
  const normal=this.plane.normal
  this.v.set(normal.x,normal.y,normal.z,this.plane.constant)
  this.q.set(Math.sign(normal.x),Math.sign(normal.y),c.reversedDepth?0:1,1).applyMatrix4(c.projectionMatrixInverse)
  const webgpu=c.coordinateSystem===T.WebGPUCoordinateSystem
  this.v.multiplyScalar((webgpu||c.reversedDepth?1:2)/this.v.dot(this.q))
  const e=p.elements
  if(c.reversedDepth){
   // Reversed-Z places the near plane at clip.w and the far plane at 0.
   e[2]=-this.v.x;e[6]=-this.v.y;e[10]=-1-this.v.z;e[14]=-this.v.w
  }else{
  e[2]=this.v.x;e[6]=this.v.y;e[10]=this.v.z+(webgpu?0:1);e[14]=this.v.w
  }
  c.projectionMatrixInverse.copy(p).invert()
  const target=renderer.getRenderTarget()
  const oldSky=this.air.dome.position.clone()
  this.air.dome.position.copy(c.position)
  const w=quality>1&&renderer.domElement.width>2100?1600:800
  this.target.setSize(w,Math.max(128,Math.min(1360,Math.round(w/camera.aspect))))
  lake.visible=false
  try{
   renderer.setRenderTarget(this.target)
   renderer.render(scene,c)
  }finally{
   renderer.setRenderTarget(target)
   lake.visible=true
   this.air.dome.position.copy(oldSky)
  }
  this.enabled.value=weight
 }
}

