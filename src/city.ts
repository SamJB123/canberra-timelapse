import type {Streets} from './streets'
import {roadBridges} from './decks'
import * as T from 'three/webgpu'
import {attribute,float,mix,positionLocal,positionWorld,smoothstep,vec3,cameraPosition,texture,dFdx,dFdy,fwidth,cross,dot,vec2} from 'three/tsl'
import {indexLimit,type MeshBytes,type Built} from './geometry'
import {hitTest,lookup} from './inspect'
import {type Ground,type TileRef,type Index,MAP,type Extra,decodeJson,fetchBytes} from './data'
import type {Atmosphere} from './atmosphere'
import {smooth} from './math'
export function geometry(v:MeshBytes) {
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(v.xyz,3))
 g.setAttribute('pigment',new T.BufferAttribute(v.colour,4,true))
 g.setAttribute('detail',new T.BufferAttribute(v.detail??new Int16Array(v.xyz.length/3*4),4,true))
 g.setAttribute('life',new T.BufferAttribute(v.life,2))
 g.setIndex(new T.BufferAttribute(v.index,1))
 g.computeBoundingSphere()
 return g
}
export function cityMaterial(air:Atmosphere,documented=false) {
 const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const life=attribute('life','vec2'),pigment=attribute('pigment','vec4')
 const kind=pigment.a.mul(255)
 const t=air.year
 const ramp=life.x
 const since=documented?ramp:mix(ramp,ramp.max(2026.75),air.strict)
 const road=kind.mod(10).sub(3).abs().lessThan(.1)
 const width=road.select(.68,1.55)
 const build=smoothstep(since.sub(width),since,t)
 const strictTime=t.greaterThanEqual(since).select(1,0)
 const phase=mix(build,strictTime,air.strict)
 const burn=kind.greaterThan(9).select(1,0).mul(smoothstep(2003.046,2003.06,t)).mul(smoothstep(2004,2007,t).oneMinus())
 const progress=phase.mul(burn.oneMinus())
 const y=positionLocal.y
 const tall=y.sub(life.y).max(0)
 const planted=y.sub(tall.mul(progress.oneMinus()))
 const hidden=progress.lessThan(.001).select(1,0)
 mat.positionNode=vec3(positionLocal.x,planted.sub(hidden.mul(3600)).sub(road.select(progress.oneMinus().mul(.9),0)),positionLocal.z)
 const d=positionWorld.sub(cameraPosition).length()
 // 'detail' follows the wall even when it turns a corner. The y value
 // counts floors from the local ground floor, never sea level.
 const data=attribute('detail','vec4').mul(32767/64)
 const u=data.x,v=data.y,style=data.z.round(),bays=data.w
 const surface=kind.mod(10)
 const wall=surface.sub(1).abs().lessThan(.1).select(1,0)
 const tiled=surface.sub(4).abs().lessThan(.1).select(1,0)
 const pitched=surface.greaterThan(3.5).select(1,0)
 const house=style.equal(1).select(1,0),glass=style.equal(4).select(1,0)
 const shed=style.equal(5).select(1,0)
 const detail=smoothstep(400,1480,d).oneMinus()
 const close=smoothstep(90,490,d).oneMinus()
 const dx=fwidth(u).clamp(.004,.21),dy=fwidth(v).clamp(.005,.21)
 const x=u.fract().sub(.5).abs(),h=v.fract(),y0=h.sub(.54).abs()
 const along=u.sub(u.fract()).add(.5),floor=v.floor()
 // Every opening has a reveal, lintel and sill. Fade out fine bars at
 // their pixel limit. A bay stays attached to its building as it rises.
 const w=house.mul(-.089).add(glass.mul(.129)).add(.316).add(shed.mul(.065))
 const wh=house.mul(-.067).add(glass.mul(.121)).add(.318).sub(shed.mul(.19))
 const openX=smoothstep(w.sub(dx),w.add(dx),x).oneMinus()
 const openY=smoothstep(wh.sub(dy),wh.add(dy),y0).oneMinus()
 const face=wall.mul(style.greaterThan(.5).select(1,0))
 const mask=face.mul(smoothstep(-.06,.065,v)).mul(detail)
 const window=openX.mul(openY).mul(mask)
 const grille=smoothstep(.009,dx.add(.012),x).oneMinus().mul(smoothstep(.012,.088,dx).oneMinus())
 const sill=smoothstep(.005,dy.add(.03),h.sub(float(.54).sub(wh)).abs()).oneMinus().mul(openX).mul(mask).mul(close)
 const across=smoothstep(.009,.027,h.sub(.82).abs()).oneMinus().mul(smoothstep(.02,.096,dy).oneMinus()).mul(glass)
 const grid=positionWorld.xz.mul(.047).floor().mul(vec2(7,3)).add(along.mul(vec2(5,17))).add(floor.mul(vec2(13,7)))
 const lit=texture(air.noise,grid.add(.5).div(512)).level(float(0)).r
 const paint=pigment.rgb.pow(2.2)
 const panes=mix(vec3(.037,.066,.081),vec3(.178,.274,.346),lit.mul(.63).add(h.mul(.38))).mul(h.mul(.47).add(.59))
 const spandrel=smoothstep(.014,dy.add(.025),h.sub(.95).abs()).oneMinus().mul(mask).mul(.25).mul(house.mul(-.68).add(1))
 const brickY=v.mul(34).fract()
 const brickX=u.mul(16).add(v.mul(34).floor().mul(.5)).fract()
 const mortar=smoothstep(.034,.135,brickY).mul(smoothstep(.023,.071,brickX)).oneMinus().mul(smoothstep(.004,.025,dy).oneMinus()).mul(house)
 const masonry=paint.mul(spandrel.oneMinus()).mul(mortar.mul(.21).add(1))
 const frame=grille.max(across).mul(.75)
 const glassColour=mix(panes,paint.mul(.53).add(.067),frame)
 const facade=mix(masonry,glassColour,window).add(sill.mul(.065))
 // The geometric normal handles hipped roofs and concave valleys alike.
 const n=cross(dFdx(positionWorld),dFdy(positionWorld))
 const normal=n.div(n.length().max(.0000005)).mul(n.y.greaterThan(0).select(1,-1))
 const sun=dot(normal,vec3(air.sun)).clamp(0,1)
 const slope=sun.mul(.77).add(.45)
 const uv=data.xy
 const rib=uv.x.mul(2.12).fract().sub(.5).abs()
 const seam=smoothstep(.022,dx.mul(2.12).add(.029),rib).oneMinus().mul(smoothstep(.04,.18,dx).oneMinus())
 const course=uv.y.mul(3.1).fract()
 const shingles=course.mul(.24).sub(.12).mul(smoothstep(.047,.156,dy).oneMinus())
 const finish=seam.mul(mix(.17,-.135,tiled)).add(shingles.mul(tiled)).add(1)
 const roofing=paint.mul(slope).mul(finish)
 const daylight=mix(facade,roofing,pitched).mul(progress.mul(.53).add(.47))
 const glow=smoothstep(.62,.74,lit).mul(window).mul(frame.oneMinus())
 mat.colorNode=mix(daylight,daylight.mul(.11).add(vec3(1.19,.78,.38).mul(glow)),air.evening)
 return mat
}
type Tile={blocks:T.Mesh;pick:Float32Array;lod:number;from:number}
export class City{
 index!:Index
 private worker=new Worker(new URL('./tiles.worker.ts',import.meta.url),{type:'module'})
 private active=new Map<string,Tile>()
 private waiting=new Map<string,number>()
 private desired=new Map<string,number>()
 private material:T.MeshBasicNodeMaterial
 private f=new T.Frustum()
 private m=new T.Matrix4()
 private box=new T.Box3()
 private retries=new Map<string,number>()
 private queue:string[]=[]
 changed=()=>{}
 failed=''
 constructor(private scene:T.Scene,private ground:Ground,air:Atmosphere,readonly streets:Streets){
  streets.changed=()=>{if(streets.failed)this.failed=streets.failed;this.changed()}
  this.material=cityMaterial(air)
  this.worker.postMessage({surface:ground})
  this.worker.onmessage=e=>this.complete(e.data)
  this.worker.onerror=e=>{this.failed=e.message;this.changed()}
 }
 async init(air:Atmosphere){
  const [index,extra,decks,parks]=await Promise.all([fetch(MAP+'tiles.json').then(r=>r.json()),fetchBytes('extras.json.gz'),fetchBytes('decks.json.gz'),fetchBytes('precincts.json.gz')])
  this.scene.add(new T.Mesh(geometry(roadBridges(this.ground,decodeJson(decks))),this.material))
  this.index=index;await this.streets.init(decodeJson(extra),decodeJson(parks))
 }
 get pending(){return this.queue.length+this.waiting.size+this.streets.pending}
 get size(){return this.active.size}
 private remove(key:string){
  const t=this.active.get(key)
  if(!t)return
  this.scene.remove(t.blocks);t.blocks.geometry.dispose()
  this.active.delete(key)
 }
 private pump(){
  while(this.queue.length&&this.waiting.size<4){
   const key=this.queue.shift()!,lod=this.desired.get(key)
   if(lod===undefined||this.waiting.has(key)||this.active.get(key)?.lod===lod)continue
   this.waiting.set(key,lod)
   this.worker.postMessage({key,lod})
  }
 }
 private complete(v:Built&{error?:string}){
  this.waiting.delete(v.key)
  if(v.error){
   const count=(this.retries.get(v.key)??0)+1
   this.retries.set(v.key,count)
   if(count>2)this.failed=v.error
   else this.queue.push(v.key)
  }else if(this.desired.has(v.key)){
   this.remove(v.key)
   const blocks=new T.Mesh(geometry(v.blocks),this.material)
   this.active.set(v.key,{blocks,pick:v.pick,lod:v.lod,from:v.from})
   blocks.castShadow=!!v.lod
   if(v.blocks.xyz.length)this.scene.add(blocks)

  }
  this.pump();this.changed()
 }
 update(camera:T.PerspectiveCamera,year:number,quality:number,other=0) {
  if(!this.index)return
  this.streets.update(camera,year,quality,other)
  const {size}=this.index
  const f=this.f.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  const visible:[string,number][]=[]
  const next=new Map<string,number>()
  const high=Math.max(year,other)
  const cp=camera.position
  if(high>1824){
   for(const [i,j] of this.index.tiles){
    const x=i*size,z=j*size
    this.box.min.set(x-1620,-140,z-1620);this.box.max.set(x+1620,545,z+1620)
    const d=this.box.distanceToPoint(cp)
    if(d>Math.max(18800,cp.y*2.6)||!f.intersectsBox(this.box))continue
    const key=i+'_'+j,t=this.active.get(key)
    const lod=+(d<6700*quality||Math.max(Math.abs(i),Math.abs(j))<1&&d<10500)
    next.set(key,lod)
    if(!this.waiting.has(key)&&(!t||t.lod!==lod)&&!this.failed)visible.push([key,d])
   }
  }
  this.desired=next
  for(const [id,t] of this.active){
   const show=next.has(id)&&year>=t.from
   t.blocks.visible=show
   if(show){
    const g=t.blocks.geometry
    g.setDrawRange(0,indexLimit(t.pick,g.index!.count,year))
   }
   if(this.active.size>75&&!next.has(id))this.remove(id)
  }
  this.queue=visible.sort((a,b)=>a[1]-b[1]).map(r=>r[0]);this.pump()
 }
 pick(ray:T.Ray,year:number,strict:boolean,limit:number){
  return hitTest(this.active,ray,year,strict,limit)
 }
 selected(id:string,dates:number[],strict:boolean){
  return lookup(this.active,id,dates,strict)
 }
 dispose(){this.streets.dispose();this.worker.terminate();for(const k of this.active.keys())this.remove(k);this.material.dispose()}
}
