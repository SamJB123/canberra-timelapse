import * as T from 'three/webgpu'
import {attribute,positionWorld,positionLocal,texture,vec3,vec2,uniform,mix,smoothstep,vec4,float} from 'three/tsl'
import {decodeJson,fetchBytes,type Extra,type Ground,MAP} from './data'
import {crossingInk,paradeInk,publicSpace,type Paint,type StreetData} from './strokes'
import {paradeOpen,paradeStart} from './anzac'
import {streetLights} from './lighting'
import type {Atmosphere} from './atmosphere'
import type {Pose} from './math'
import {smooth} from './math'

/** Vector cartography is composed in plan view before the terrain pass.
 * There is only one depth sample at the surface, regardless of surface
 * grade, camera height, date, or terrain quadtree changes. Real above-grade
 * features (lamps, hedges, bridges, trains) remain in the main scene. */
function sheet(side:number,metres:number,aa:number){
 const target=new T.RenderTarget(side,side,{samples:aa,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 target.texture.name='Street surfaces · '+metres+' m'
 target.texture.colorSpace=T.LinearSRGBColorSpace
 target.texture.anisotropy=4
 const r=metres*.5
 const camera=new T.OrthographicCamera(-r,r,r,-r,.1,1400)
 camera.up.set(0,0,-1);camera.position.set(0,1000,0);camera.lookAt(0,0,0)
 return {target,camera,metres,step:metres/side,centre:uniform(new T.Vector2()),weight:uniform(0),stamp:'',ready:false}
}
function material(air:Atmosphere,parade=false){
 const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide,fog:false,depthTest:false,depthWrite:false,transparent:true,toneMapped:false})
 mat.forceSinglePass=true
 const life=attribute('life','vec2'),pigment=attribute('pigment','vec4')
 if(parade){
  // The gravel has a documented inauguration date. It shares the
  // terrain depth and shading with the road, including on distant views.
  // Fine brick chips and the longer, slightly uneven bands of wear
  // visible along the avenue. Anchor both in metres, independent of
  // zoom and camera direction. Leave the concrete borders plain.
  const axis=vec2(-.605,.796)
  const lane=vec2(positionLocal.xz.dot(axis),positionLocal.xz.dot(vec2(.796,.605)))
  const wear=texture(air.noise,lane.div(vec2(7200,1100))).r.sub(.5).mul(.26)
  const aggregate=texture(air.noise,positionLocal.xz.div(315)).g.sub(.5).mul(.32)
  const chips=texture(air.noise,positionLocal.xz.div(72)).b.sub(.5).mul(.4)
  mat.positionNode=positionLocal
  mat.colorNode=pigment.rgb.pow(2.2).mul(pigment.a.greaterThan(0).select(wear.add(aggregate).add(chips).add(1),1))
  mat.opacityNode=mix(smoothstep(paradeStart,paradeOpen,air.year),air.year.greaterThanEqual(life.x).select(1,0),air.strict)
  return mat
 }
 const start=mix(life.x,life.x.max(2026.75),air.strict)
 const age=air.year
 const phase=mix(smoothstep(start.sub(.68),start,age),age.greaterThanEqual(start).select(1,0),air.strict)
 const kind=pigment.a.mul(255).round()
 const removed=kind.greaterThan(9.5)
 const marked=kind.greaterThan(2.5)
 const treatment=kind.equal(1)
 const advance=smoothstep(1932,1963,age)
 const curb=smoothstep(1934,1967,age)
 const paint=smoothstep(1955,1972,age)
 const dash=life.y.div(kind.equal(6).select(32,10.2)).fract().lessThan(.32)
 const broken=kind.equal(4).or(kind.equal(6)).or(kind.equal(11))
 const drawn=broken.select(dash.select(1,0),1)
 const pigmentRGB=pigment.rgb.pow(2.2)
 const surface=mix(vec3(.374,.276,.177),pigmentRGB,advance)
 const alpha=marked.select(paint,kind.equal(2).select(curb,1))
 mat.positionNode=positionLocal
 mat.colorNode=treatment.select(surface,pigmentRGB)
 const stillInUse=removed.select(smoothstep(2024.29,2024.42,age).oneMinus(),1)
 mat.opacityNode=phase.mul(alpha).mul(drawn).mul(stillInUse)
 return mat
}
type Piece={mesh:T.Mesh;min:number;order:number}
type Tile={lod:number;items:Piece[];lights?:T.Mesh}
export class Streets {
 private plot=new T.Scene()
 private sheets
 private brush
 private paradeBrush
 private parade:Piece[]
 private worker=new Worker(new URL('./streets.worker.ts',import.meta.url),{type:'module'})
 private active=new Map<string,Tile>()
 private waiting=new Set<string>()
 private queue:string[]=[]
 private desired=new Map<string,number>()
 private data:number[][]=[]
 private lamp
 private retry=new Map<string,number>()
 private revision=0
 private pieces:Piece[]=[]
 private volume=new T.Frustum()
 private vp=new T.Matrix4()
 private box=new T.Box3()
 private clear=new T.Color()
 private actual=new Set<string>()
 changed=()=>{}
 failed=''
 constructor(private scene:T.Scene,private ground:Ground,private air:Atmosphere){
  const film=location.search.includes('film')
  const mobile=!film&&innerWidth<780
  this.sheets=[
   sheet(film?3456:mobile?1280:2304,27648,4),
   sheet(film?3072:mobile?1024:2048,6144,4),
   sheet(film?3072:mobile?1024:2048,1152,4),
   sheet(film?2560:mobile?768:1536,240,4),
  ]
  this.brush=material(air)
  this.paradeBrush=material(air,true)
  this.parade=this.install(paradeInk(),this.paradeBrush)
  this.lamp=streetLights(air)
  this.worker.onmessage=e=>this.complete(e.data)
  this.worker.onerror=e=>{this.failed=e.message;this.changed()}
 }
 composite(){
  let base:T.Node<'vec4'>=vec4(0,0,0,0)
  for(const map of this.sheets){
   const uv=positionWorld.xz.sub(map.centre).div(map.metres)
   const q=uv.abs(),edge=smoothstep(.37,.493,q.x.max(q.y)).oneMinus()
   const surface=texture(map.target.texture,uv.add(.5))
   base=mix(base,surface,edge.mul(map.weight))
  }
  return base
 }
 private install(paints:Paint[],brush=this.brush){
  const items:Piece[]=[]
  for(const {bytes,order,min} of paints){
   const g=new T.BufferGeometry()
   g.setIndex(new T.BufferAttribute(bytes.index,1))
   g.setAttribute('position',new T.BufferAttribute(bytes.xyz,3))
   g.setAttribute('pigment',new T.BufferAttribute(bytes.colour,4,true))
   g.setAttribute('life',new T.BufferAttribute(bytes.life,2))
   const mesh=new T.Mesh(g,brush)
   mesh.renderOrder=order
   items.push({mesh,min,order})
   this.plot.add(mesh)
  }
  return items
 }
 async init(extras:Extra[],precincts:Extra[]){
  this.data=await fetch(MAP+'streets.json').then(r=>r.json())
  this.pieces.push(...this.install(crossingInk()))
  const clusters=new Map<string,Extra[]>()
  for(const item of [...extras,...precincts]){
   const [x,z]=item[3][0]
   const key=Math.round(x/1536)+'/'+Math.round(z/1536)
   if(!clusters.has(key))clusters.set(key,[])
   clusters.get(key)!.push(item)
  }
  for(const list of clusters.values())this.pieces.push(...this.install(publicSpace(list)))
 }
 private remove(key:string){
  const t=this.active.get(key)
  if(!t)return
  for(const {mesh} of t.items){this.plot.remove(mesh);mesh.geometry.dispose()}
  if(t.lights){this.scene.remove(t.lights);t.lights.geometry.dispose()}
  this.active.delete(key)
  this.revision++
 }
 private complete(data:StreetData&{error?:string}){
  const {key,lod}=data
  this.waiting.delete(key)
  if(data.error){
   const count=(this.retry.get(key)??0)+1
   this.retry.set(key,count)
   if(count>2)this.failed=data.error
   else this.queue.push(key)
  }else if(this.desired.has(key)){
   this.remove(key)
   const items=this.install(data.layers)
   const lights=data.poles.length?this.lamp(data.poles,this.ground):undefined
   if(lights)this.scene.add(lights)
   this.active.set(key,{lod,items,lights})
   this.revision++
  }
  this.pump()
  this.changed()
 }
 private pump(){
  while(this.queue.length&&this.waiting.size<4){
   const key=this.queue.shift()!,lod=this.desired.get(key)
   if(lod===undefined||this.waiting.has(key)||this.active.get(key)?.lod===lod)continue
   this.waiting.add(key)
   this.worker.postMessage({key,lod})
  }
 }
 get pending(){return this.queue.length+this.waiting.size}
 update(c:T.PerspectiveCamera,year:number,quality:number,other:number){
  const cp=c.position
  const f=this.volume.setFromProjectionMatrix(this.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),c.coordinateSystem,c.reversedDepth)
  const next=new Map<string,number>(),visible:[string,number][]=[]
  if(Math.max(year,other)>=1908){
   for(const [i,j] of this.data){
    const x=i*3072,z=j*3072
    this.box.min.set(x-1860,-80,z-1860);this.box.max.set(x+1860,560,z+1860)
    const d=this.box.distanceToPoint(cp)
    if(d>Math.max(14780,cp.y*1.8)||!f.intersectsBox(this.box))continue
    const key=i+'_'+j
    const lod=+(d<Math.max(2580,5100*quality))
    next.set(key,lod)
    const t=this.active.get(key)
    if(!this.waiting.has(key)&&(!t||t.lod<lod)&&!this.failed)visible.push([key,d])
   }
  }
  if(this.desired.size!==next.size||Array.from(next.keys()).some(k=>!this.desired.has(k)))this.revision++
  this.desired=next
  for(const [key,t] of this.active){
   if(t.lights)t.lights.visible=next.get(key)===1&&year>1948
   if(this.active.size>65&&!next.has(key))this.remove(key)
  }
  this.queue=visible.sort((a,b)=>a[1]-b[1]).map(v=>v[0])
  this.pump()
 }
 render(renderer:T.WebGPURenderer,pose:Pose,year:number,quality:number,cam:T.PerspectiveCamera){
  const saved=renderer.getRenderTarget()
  const scissor=renderer.getScissorTest()
  const alpha=renderer.getClearAlpha()
  renderer.getClearColor(this.clear)
  const hideEstimates=this.air.strict.value===1&&year<2026.75
  const hidden=year<1908||(hideEstimates&&year<paradeOpen)
  const height=Math.max(0,cam.position.y-this.ground.height(cam.position.x,cam.position.z,year))
  const budget=Math.max(.49,quality)
  const detail=Math.max(height,pose.range*.42)/budget
  // Three r187's WebGL fallback generates mip levels before resolving
  // multisampling. At oblique angles that mixes the previous location
  // into the current street plan. Generate once, after the resolve.
  const backend=renderer.backend
  const generate='isWebGLBackend' in backend&&'generateMipmaps' in backend&&typeof backend.generateMipmaps==='function'
   ?backend.generateMipmaps:undefined
  const only=(p:Piece,k:number,on=true)=>{
   p.mesh.visible=on&&p.min<year&&(k!==0||p.order>4&&p.order<=5||p.order<=2||p.order===8)
  }
  try{
   renderer.setScissorTest(false)
   renderer.setClearColor(0,0)
   for(let i=0;i<this.sheets.length;i++){
    const s=this.sheets[i],q=s.metres
    const weight=hidden?0:i===0?1:1-smooth(q*.56,q*1.06,detail)
    s.weight.value=weight
    if(!weight&&s.ready)continue
    const step=Math.max(s.step,s.step*Math.floor(q*.018/s.step))
    const cx=Math.round(pose.x/step)*step,cz=Math.round(pose.z/step)*step
    const tag=hidden?'empty':this.revision+'/'+cx+'/'+cz+'/'+Math.fround(year)+'/'+this.air.strict.value
    if(s.stamp===tag)continue
    s.centre.value.set(cx,cz)
    s.camera.position.set(cx,1000,cz)
    for(const p of this.parade)only(p,i,!hidden&&year>=paradeStart)
    for(const p of this.pieces)only(p,i,!hidden&&!hideEstimates)
    for(const [key,t] of this.active){
     const on=this.desired.has(key)&&!hidden&&!hideEstimates
     for(const p of t.items)only(p,i,on)
    }
    s.target.texture.mipmapsAutoUpdate=!generate
    renderer.setRenderTarget(s.target)
    renderer.render(this.plot,s.camera)
    if(generate)generate.call(backend,s.target.texture)
    s.stamp=tag;s.ready=true
   }
  }finally{
   renderer.setRenderTarget(saved);renderer.setScissorTest(scissor)
   renderer.setClearColor(this.clear,alpha)
  }
 }
 dispose(){
  this.worker.terminate()
  for(const key of this.active.keys())this.remove(key)
  this.sheets.forEach(s=>s.target.dispose())
  for(const p of [...this.pieces,...this.parade])p.mesh.geometry.dispose()
  this.paradeBrush.dispose()
  this.brush.dispose()
 }
}
