import * as T from 'three/webgpu'
import {cameraPosition, dot, float, fog, mix, normalize, positionWorld, smoothstep, texture, uniform, vec2, vec3} from 'three/tsl'
import {seed} from './math'
export const colour=(s:string)=>new T.Vector3().setFromColor(new T.Color(s))
export function noiseMap(size=512){
 const bytes=new Uint8Array(size*size*4)
 const random=seed(314159)
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(random()*256)
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat)
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export class Atmosphere {
 readonly noise=noiseMap()
 readonly time=uniform(0)
 readonly year=uniform(1800)
 readonly strict=uniform(0)
 readonly level=uniform(-12)
 readonly sun=new T.Vector3(-.59,.64,-.49).normalize()
 readonly dome:T.Mesh<T.SphereGeometry,T.MeshBasicNodeMaterial>
 readonly light=new T.DirectionalLight('#ffedce',2.15)
 readonly sky=new T.HemisphereLight('#dceeff','#bea98b',1.62)
 readonly haze=uniform(colour('#a6c2d1'))
 readonly visibility=uniform(.87)
 readonly evening=uniform(0)
 readonly smoke=uniform(0)
 readonly overcast=uniform(0)
 constructor(scene:T.Scene){
  const eye=positionWorld.sub(cameraPosition)
  const dir=normalize(eye)
  const d=eye.length()
  const glare=dot(dir,vec3(this.sun)).clamp(0,1)
  const tint=mix(mix(mix(this.haze,vec3(colour('#fff1d6')),glare.pow(6).mul(.64)),vec3(colour('#ae7251')),this.smoke),vec3(colour('#523c5c')),this.evening)
  // Oblique rays pass through more dense valley air than downward views.
  const falloff=d.mul(.000031).mul(this.visibility).mul(dir.y.abs().mul(-.5).add(1))
  const f=float(1).sub(falloff.negate().exp()).mul(.87).max(smoothstep(28000,56500,d))
  scene.fogNode=fog(tint,f.add(this.evening.mul(.24)).add(this.smoke.mul(.15)).clamp())
  const mat=new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
  const h=dir.y.max(.001)
  const up=smoothstep(-.06,.66,h).pow(.44)
  const uv=dir.xz.div(h.add(.065)).mul(.0095).add(vec2(this.time.mul(.00009),0))
  const cloud=texture(this.noise,uv).r.mul(.46).add(texture(this.noise,uv.mul(2.1)).g.mul(.32)).add(texture(this.noise,uv.mul(4.2)).b.mul(.16)).add(texture(this.noise,uv.mul(10)).r.mul(.06))
  const density=smoothstep(.52,.92,cloud).mul(smoothstep(.015,.22,h))
  const sky=mix(tint,mix(vec3(colour('#437dac')),vec3(colour('#0c2138')),this.evening),up)
  const sunlit=mix(sky,vec3(colour('#fffcf0')),density.mul(.53).mul(this.evening.oneMinus())).add(vec3(1,.87,.6).mul(glare.pow(180)).mul(.62))
  const pale=mix(vec3(colour('#ccd4d8')),vec3(colour('#98abb8')),up).mul(cloud.mul(.34).add(.85))
  mat.colorNode=mix(sunlit,pale,this.overcast)
  this.dome=new T.Mesh(new T.SphereGeometry(67000,40,22),mat)
  this.dome.renderOrder=-999;this.dome.frustumCulled=false
  this.light.position.copy(this.sun).multiplyScalar(3000)
  scene.add(this.dome,this.light,this.light.target,this.sky)
 }
}
