import * as T from 'three/webgpu'
import {attribute,positionWorld,positionLocal,vec3,smoothstep,mix,texture,shadow,float} from 'three/tsl'
import {Batch,ribbon} from './geometry'
import {decodeJson,fetchBytes,type Extra,type Ground} from './data'
import {type Point} from './math'
import type {Atmosphere} from './atmosphere'
const shade:Record<string,readonly [number,number,number]>={
 lawn:[140,160,90],pond:[59,102,112],walk:[198,189,169],path:[137,134,118],sand:[228,206,160],hedge:[69,97,49],bed:[95,122,68]
}
const offset:Record<string,number>={lawn:.086,pond:.215,walk:.205,path:.22,sand:.14,hedge:.91,bed:.143}
const d=(a:Point,b:Point)=>(a[0]-b[0])**2+(a[1]-b[1])**2
// Break long faces at the longest edge so lawns and paths drape over contours.
function drape(batch:Batch,ground:Ground,pts:Point[],age:number,kind:string){
 const colour=shade[kind]
 const centre=kind==='pond'?pts.map(([x,z])=>ground.height(x,z)).reduce((a,b)=>a+b,0)/pts.length+.27:null
 const map=new Map<string,number>()
 function vertex(p:Point){
  const [x,z]=p
  const key=x.toFixed(3)+'/'+z.toFixed(3)
  const n=map.get(key)
  if(n!==undefined)return n
  const y=centre??ground.height(x,z)+offset[kind]
  const v=batch.vertex(x,y,z,colour,age,y,1,3)
  map.set(key,v)
  return v
 }
 function cut(a:Point,b:Point,c:Point,depth=0){
  const u=d(a,b),v=d(b,c),w=d(a,c)
  if(depth>14||centre!==null||Math.max(u,v,w)<94){
   batch.ix.push(vertex(a),vertex(b),vertex(c))
   return
  }
  if(v>u&&v>=w)[a,b,c]=[b,c,a]
  else if(w>u&&w>v)[a,b,c]=[c,a,b]
  const mid:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  cut(a,mid,c,depth+1);cut(mid,b,c,depth+1)
 }
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[]))cut(pts[a],pts[b],pts[c])
}
export async function precincts(scene:T.Scene,ground:Ground,air:Atmosphere){
 const source=decodeJson<Extra[]>(await fetchBytes('precincts.json.gz'))
 const areas=new Map<string,Batch>()
 for(const [kind,age,width,pts] of source){
  if(kind!=='hedge')continue
  const x=Math.round(pts[0][0]/840),z=Math.round(pts[0][1]/840)
  const key=x+','+z
  if(!areas.has(key))areas.set(key,new Batch())
  const batch=areas.get(key)!
  if(width){
   ribbon(batch,pts.flat(),width,(x,z)=>ground.height(x,z)+offset[kind],shade[kind],age,3,6.4)
   if(kind==='hedge')for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i]
    const l=Math.hypot(x-u,z-v)
    if(l<.1)continue
    for(const sign of [-1,1]){
     const dx=(v-z)*sign*.5*width/l,dz=(x-u)*sign*.5*width/l
     const h=ground.height(x,z),h1=ground.height(u,v)
     const a=batch.vertex(x+dx,h-.32,z+dz,shade.hedge,age,h,.62,3)
     batch.vertex(x+dx,h+.92,z+dz,shade.hedge,age,h,.93,3)
     batch.vertex(u+dx,h1+.92,v+dz,shade.hedge,age,h1,.93,3)
     batch.vertex(u+dx,h1-.32,v+dz,shade.hedge,age,h1,.62,3)
     batch.quad(a,a+1,a+2,a+3)
    }
   }
  }else drape(batch,ground,pts,age,kind)
 }
 const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const since=attribute('life','vec2').x
 const start=mix(since,since.max(2026.75),air.strict)
 const factor=mix(smoothstep(start.sub(.46),start,air.year),air.year.greaterThanEqual(start).select(1,0),air.strict)
 mat.positionNode=positionLocal.sub(vec3(0,factor.oneMinus().mul(2).add(factor.lessThan(.001).select(1800,0)),0))
 const speckle=texture(air.noise,positionWorld.xz.div(196)).g.mul(.17).add(.92)
 const pigment=attribute('pigment','vec4').rgb.pow(2.2)
 const shadowing=float(shadow(air.light) as unknown as ReturnType<typeof float>).mul(.57).add(.43)
 mat.colorNode=pigment.mul(speckle).mul(shadowing)
 for(const a of areas.values()){
  const v=a.mesh(),g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(v.xyz,3))
  g.setAttribute('pigment',new T.BufferAttribute(v.colour,4,true))
  g.setAttribute('life',new T.BufferAttribute(v.life,2))
  g.setIndex(new T.BufferAttribute(v.index,1))
  const normal=new Float32Array(v.xyz.length)
  for(let i=1;i<normal.length;i+=3)normal[i]=1
  g.setAttribute('normal',new T.BufferAttribute(normal,3))
  const mesh=new T.Mesh(g,mat)
  scene.add(mesh)
 }
}
