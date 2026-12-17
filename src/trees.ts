import {Branches,lifeFactor} from './branch'
import * as T from 'three/webgpu'
import {attribute,cameraPosition,float,mix,positionLocal,smoothstep,texture,uniform,uv,vec2,vec3} from 'three/tsl'
import {Ground,fetchBytes,MAP} from './data'
import type {Atmosphere} from './atmosphere'
import {seed,clamp} from './math'

/** Leaf clusters projected from deterministic 3D crowns at distance. A separate
 * volumetric mesh takes over near the ground. Seeded so a scrub never re-rolls. */
function canopies(){
 const canvas=document.createElement('canvas')
 const n=192;canvas.width=4*n;canvas.height=2*n
 const c=canvas.getContext('2d')!
 const rand=seed(5468)
 const palette=[[88,112,71],[84,106,83],[104,122,79],[73,98,73],[135,148,64],[128,142,59],[148,138,62],[48,82,59]]
 for(let i=0;i<8;i++){
  c.save()
  c.translate((i%4+.5)*n,(Math.floor(i/4)+.5)*n)
  c.scale(n*.46,n*.46)
  const cloud:number[][]=[]
  const clusters=i===7?120:44
  for(let j=0;j<clusters;j++){
   let x=rand()*2-1,y=rand()*2-1,z=rand()*2-1
   const d=Math.hypot(x,y,z)
   x*=.75/d;y*=.75/d;z*=.75/d
   const k=.24+rand()*.76
   x*=k;y*=k;z*=k
   if(i===7)x*=.74+y*.5
   for(let q=0;q<66;q++){
    const u=rand()*2-1,v=rand()*2-1,l=rand()*2-1
    if(Math.hypot(u,v,l)>1)continue
    const a=x+u*.24,b=y+v*.225
    const sun=clamp(.58-.35*x-.46*y+.14*z-.16*u-.21*v,.14,1.25)
    cloud.push([a,b,z+.23*l,sun*(.62+.52*rand()),.019+rand()*.086])
   }
  }
  for(const [a,b,,light,r] of cloud.sort((a,b)=>a[2]-b[2])){
   c.fillStyle='rgb('+palette[i].map(v=>Math.floor(v*(light*.97+.14)+10)).join(',')+')'
   c.beginPath();c.ellipse(a,b,r,r*(.52+rand()*.55),rand()-.5,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 return t
}
type Row=[number,number,number]
type Grove={mesh:T.Mesh<T.InstancedBufferGeometry>;data:Float32Array;lives:Float32Array;size:number}
function createGrove(bytes:Uint8Array,i:number,j:number,ground:Ground,material:T.MeshBasicNodeMaterial):Grove {
 const n=bytes.length/9,coords=new Int16Array(bytes.buffer,bytes.byteOffset,n*2)
 const data=new Float32Array(n*4),lives=new Float32Array(n*4)
 for(let k=0;k<n;k++){
  const x=i*3072+coords[k*2]*.25,z=j*3072+coords[k*2+1]*.25
  const from=bytes[n*6+k*2],to=bytes[n*6+k*2+1]
  const type=bytes[8*n+k]
  const y=ground.height(x,z,type>=16?1800:2026)
  data[4*k]=x;data[4*k+1]=y;data[4*k+2]=z;data[4*k+3]=bytes[n*4+2*k]*.25
  lives[4*k]=bytes[4*n+2*k+1]*.125;lives[4*k+1]=from?1800+from:0;lives[4*k+2]=to+1800;lives[4*k+3]=type
 }
 const g=new T.InstancedBufferGeometry()
 // Two separate quads for a softly dappled crown and its directional ground shade.
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0,-1,1,0,-1,-1,1,1,-1,1,1,1,1,-1,1,1],3))
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2))
 g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
 g.setAttribute('root',new T.InstancedBufferAttribute(data,4))
 g.setAttribute('treeLife',new T.InstancedBufferAttribute(lives,4))
 g.instanceCount=n
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.visible=false
 return {mesh,data,lives,size:n}
}
export class Groves {
 index:Row[]=[]
 private branches:Branches
 private map=new Map<string,Grove>()
 private waiting=new Set<string>()
 private requests:Row[]=[]
 private f=new T.Frustum()
 private m=new T.Matrix4()
 private box=new T.Box3()
 private right=uniform(new T.Vector3())
 private up=uniform(new T.Vector3())
 private mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 private retries=new Map<string,number>()
 private treeAtlas=canopies()
 failed=''
 changed=()=>{}
 constructor(private scene:T.Scene,private ground:Ground,air:Atmosphere){
  const root=attribute('root','vec4'),life=attribute('treeLife','vec4')
  this.branches=new Branches(scene,air)
  const height=lifeFactor(air,life)
  const p=positionLocal
  const shadow=p.z
  const h=root.w.mul(height)
  const radius=life.x.mul(height)
  const base=vec3(root.x,root.y,root.z)
  const dist=cameraPosition.sub(base).length()
  const far=smoothstep(159,244,dist)
  const leaf=base.add(vec3(0,h.mul(.62),0)).add(this.right.mul(radius.mul(p.x).mul(1.24).mul(far))).add(this.up.mul(radius.max(h.mul(.46)).mul(p.y).mul(1.24).mul(far)))
  const groundShadow=vec3(p.x.mul(radius).mul(1.14).add(h.mul(.51)),.22,p.y.mul(radius).mul(1.07).add(h.mul(.4)))
  const shade=base.add(groundShadow.mul(smoothstep(161,252,dist)))
  this.mat.positionNode=mix(leaf,shade,shadow)
  const cell=life.w.mod(8)
  const grid=vec2(cell.mod(4),float(1).sub(cell.div(4).floor()))
  const texel=texture(this.treeAtlas,uv().mul(.98).add(.01).add(grid).div(vec2(4,2)))
  const alpha=texel.a.mul(smoothstep(16800,21000,dist).oneMinus())
  const flat=attribute('position','vec3').z
  this.mat.colorNode=mix(texel.rgb.mul(1.1),vec3(.135,.152,.081),flat).mul(air.evening.mul(-.92).add(1))
  this.mat.opacityNode=alpha
  this.mat.alphaTest=.34
 }
 async init(){this.index=await (await fetch(MAP+'groves.json')).json()}
 get pending(){return this.requests.length+this.waiting.size}
 private pump(){
  while(this.waiting.size<4&&this.requests.length){
   const [i,j]=this.requests.shift()!
   const key=i+'_'+j
   if(this.waiting.has(key)||this.map.has(key))continue
   this.waiting.add(key)
   fetchBytes('groves/'+key+'.gz').then(bytes=>{
    const tree=createGrove(bytes,i,j,this.ground,this.mat)
    this.scene.add(tree.mesh);this.map.set(key,tree);this.branches.anchor.y=1e6
   }).catch(e=>{
    const n=(this.retries.get(key)||0)+1;this.retries.set(key,n)
    if(n>2)this.failed=e.message
   }).finally(()=>{this.waiting.delete(key);this.changed();this.pump()})
  }
 }
 update(camera:T.PerspectiveCamera,quality:number){
  this.right.value.setFromMatrixColumn(camera.matrixWorld,0)
  this.up.value.setFromMatrixColumn(camera.matrixWorld,1)
  const f=this.f.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  const list:[Row,number][]=[]
  for(const [key,g] of this.map)g.mesh.visible=false
  for(const row of this.index){
   const [i,j]=row,key=i+'_'+j,x=i*3072,z=j*3072
   this.box.min.set(x-1580,-145,z-1580);this.box.max.set(x+1580,560,z+1580)
   const d=this.box.distanceToPoint(camera.position)
   if(!f.intersectsBox(this.box)||d>17600)continue
   const grove=this.map.get(key)
   if(grove){
    const w=clamp(5200*quality/(d+860),.25,1)
    grove.mesh.visible=true;grove.mesh.geometry.instanceCount=Math.ceil(grove.size*w*w)
   }else if(!this.waiting.has(key)&&!this.failed)list.push([row,d])
  }
  const near:Grove[]=[]
  if(camera.position.y<870)for(const row of this.index){
   if(Math.abs(row[0]*3072-camera.position.x)>1880||Math.abs(row[1]*3072-camera.position.z)>1880)continue
   const grove=this.map.get(row[0]+'_'+row[1])
   if(grove)near.push(grove)
  }
  this.branches.update(camera.position,near)
  this.requests=list.sort((a,b)=>a[1]-b[1]).map(v=>v[0])
  this.pump()
 }
}
