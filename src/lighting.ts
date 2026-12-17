import * as T from 'three/webgpu'
import {attribute,positionLocal,mix,smoothstep,cameraPosition,vec3} from 'three/tsl'
import type {Atmosphere} from './atmosphere'
import type {Ground} from './data'
import {Craft} from './models/craft'

/** Arms point towards the nearest surveyed road. Height and count use the
 * ACT lighting inventory. Fittings are representative, not asset models. */
export function streetLights(air:Atmosphere){
 const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const loc=attribute('place','vec4'),data=attribute('fixture','vec4')
 const base=loc.xyz
 const d=base.sub(cameraPosition).length()
 const age=mix(loc.w,loc.w.max(2026.75),air.strict)
 const grow=mix(smoothstep(age.sub(.53),age,air.year),air.year.greaterThanEqual(age).select(1,0),air.strict)
 const f=grow.mul(smoothstep(1120,2120,d).oneMinus())
 const p=positionLocal
 const w=p.x.sign()
 const x=p.x.abs().greaterThan(.8).select(p.x.sub(w).add(w.mul(data.y)),p.x)
 const y=p.y.greaterThan(0).select(p.y.add(data.x).sub(10),p.y)
 const u=x.mul(data.z.cos()).add(p.z.mul(data.z.sin()))
 const v=x.mul(data.z.sin()).sub(p.z.mul(data.z.cos()))
 const showing=f.greaterThan(.0001).and(d.lessThan(2200))
 const reverse=p.x.lessThan(-.48).and(data.w.lessThan(.5))
 const placed=base.add(vec3(u,y.mul(f),v))
 m.positionNode=showing.and(reverse.not()).select(placed,base.sub(vec3(0,20,0)))
 const lamp=attribute('color','vec3')
 const lit=lamp.r.greaterThan(.46).select(1,0)
 m.colorNode=mix(lamp,lamp.mul(.15).add(vec3(1.6,.96,.43).mul(lit)),air.evening)
 const form=new Craft()
 form.cylinder(0,-.55,0,.107,10.48,0x7b7e74,.058,7)
 form.cylinder(0,-.3,0,.14,.98,0x5e625e,.14,7)
 for(const side of [1,-1]){
  form.bar([0,9.27,0],[side,10,0],.107,0x828578,true)
  form.box(side,9.83,0,.367,.18,.326,0x898c81)
  form.box(side,9.78,0,.351,.054,.31,0xe1d7bc)
 }
 const model=form.mesh().geometry
 return (poles:Float32Array,ground:Ground)=>{
  const n=poles.length/7
  const g=new T.InstancedBufferGeometry()
  g.index=model.index
  for(const name of ['position','color','normal'])g.setAttribute(name,model.getAttribute(name))
  const centres=new Float32Array(n*4),heights=new Float32Array(n*4)
  for(let i=0;i<n;i++){
   const j=i*7,x=poles[j],z=poles[j+1]
   centres.set([x,ground.height(x,z),z,poles[j+2]],i*4)
   heights.set(poles.subarray(j+3,j+7),i*4)
  }
  g.setAttribute('place',new T.InstancedBufferAttribute(centres,4))
  g.setAttribute('fixture',new T.InstancedBufferAttribute(heights,4))
  g.instanceCount=n
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false
  return mesh
 }
}
