import * as T from 'three/webgpu'
import { cameraPosition,normalize,positionWorld,texture,uniform,vec2,vec3,mix,shadow,float } from 'three/tsl'
import { noiseMap,colour } from '../atmosphere'
import { Works, type Craft, type V } from './craft'
import { atDate, smooth, radians } from '../math'
import {timeAt} from '../time'
import { path } from './early'

const OPEN=atDate(1921,6,15)
const FLOOD=atDate(1922,7,27)
const span=9.5, angle=-81.1
const x0=2653,z0=1144
const dx=Math.cos(angle*radians),dz=Math.sin(angle*radians)
const local=(u:number,v=0):[number,number]=>[x0+u*dx-v*dz,z0+u*dz+v*dx]
const wood=0x75533a, steel=0x5e5e56
function deck(b:Craft){
 for(const s of [-1,1]){
  b.box(0,-.74,s*.86,span,.57,.31,wood)
  b.box(0,.01,s*.718,span,.17,.11,steel)
  b.box(0,-.41,s*1.42,span,.27,.23,0x997654)
 }
 for(let i=0;i<13;i++)b.box(span*((i+.5)/13-.5),-.18,0,.21,.19,3.2,0x9e7958)
}
function trestle(b:Craft){
 for(const side of [-1,1]){
  b.bar([0,-.69,side],[0,-7,side*1.67],.36,wood,true)
  b.bar([side*.26,-.9,side],[side*.26,-5,-side*1.37],.19,0xa37f5c,true)
 }
 b.box(0,-1.03,0,.57,.35,3.47,wood)
}
export function railway(w:Works){
 // The road called The Causeway, Amaroo Street and Lonsdale Street constrain
 // this alignment. The intervening curves and trestle are interpretations of
 // the ACT Heritage plan and photograph, figures 5 and 6.
 const route=w.site('railway',0,0,0,0)
 route.stage(1920.92,OPEN,b=>{
  for(const line of [
   [[2375,2578],[2428,2488],[2460,2396],[2490,2216],[2517,2044],[2543,1867],local(-161.5)],
   [local(180.5),[2811,121],[2800,12],[2741,-113],[2630,-224],[2391,-479],[2124,-733],[1789,-996],[1547,-1181],[1299,-1375],[1176,-1498],[1023,-1634],[978,-1770],[940,-1935],[928,-2117],[936,-2259],[978,-2571]]
  ] as [number,number][][]){
   path(b,w,line,1921,5.71,0x614d37)
   path(b,w,line,1921,1.53,0xb2aba1,.44)
  }
 },{down:1939.6,gone:1940.9,motion:'appear',estimate:true})
 const supports=w.site('causeway',x0,z0,angle,7.75,6000)
 supports.stage(1921.02,OPEN,b=>{
  for(const s of [-1,1]){
   const u=s*95+9.5
   for(let k=0;k<77;k+=2){
    const i=u+s*k,j=i+2*s
    const y=(a:number)=>smooth(0,76,Math.abs(a-u))*(w.ground.height(...local(a),1921)+.33-7.75)
    const yi=y(i),yj=y(j)
    b.face([[i,yi,-2.4],[j,yj,-2.4],[j,yj,2.4],[i,yi,2.4]],0x8b7658)
    b.box(i+s,yi,-.03,.27,.18,2.7,wood)
    for(const side of [-1,1]){
     b.face([[i,yi,side*2.4],[j,yj,side*2.4],[j,-5.4,side*8],[i,-5.4,side*8]],0xa99168)
     b.bar([i,yi+.17,side*.72],[j,yj+.17,side*.72],.15,steel,true)
    }
   }
  }
 },{estimate:true,down:1938,gone:1941})
 for(let k=-9;k<=11;k++){
  const u=k*span
  const mobile=k>=-4&&k<=3
  const p=supports.stage(1921.07+(k+9)*.008,OPEN-.054,trestle,{motion:'appear',estimate:true,down:mobile?FLOOD+.0005:1923,gone:mobile?FLOOD+.00152:1928})
  p.position.x=u
  if(mobile)w.moves.push(y=>{
   const f=smooth(FLOOD-.0001+Math.abs(k)*.00014,FLOOD+.0011,y)
   p.rotation.x=-1.04*f;p.position.z= -f*10;p.position.y= -f*5
  })
  if(k===11)continue
  const bridge=supports.stage(1921.183+(k+9)*.006,OPEN,deck,{motion:'appear',estimate:true,down:1923,gone:1928})
  bridge.position.x=u+span*.5
  // The photograph shows the rails drooping between intact abutments.
  // Adjacent deck ends share a displacement to keep the spans joined.
  const bend=(n:number,y:number)=>{
   const d=Math.abs(n+.5)
   return (d>=5?0:Math.min(1,(5-d)/1.77))*smooth(FLOOD+d*.00009,FLOOD+.00142+d*.00011,y)
  }
  w.moves.push(y=>{
   const a=bend(k,y),b=bend(k+1,y)
   const loss=4.72*(b-a)
   bridge.position.y=-2.36*(a+b)
   bridge.rotation.z=-Math.atan2(loss,span)
   bridge.scale.x=Math.hypot(loss,span)/span
  })
 }
 // A bounded, illustrative rise around the lost crossing. The observed
 // flood height and full flood extent are unknown. No level is claimed.
 const patch=new T.PlaneGeometry(754,744,84,80)
 patch.rotateX(-Math.PI/2)
 const a=patch.getAttribute('position')
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),z=a.getZ(i)
  const length=Math.hypot(x/375,z/368)
  a.setY(i,.0018*(x-z)-7.2*smooth(.25,1,length))
 }
 const wet=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true})
 const clock=uniform(0),noise=noiseMap(256)
 const point=positionWorld.xz.add(vec2(clock.mul(-3.1),clock.mul(3.7)))
 const ripple=texture(noise,point.mul(vec2(.0022,.0084))).r.sub(.5)
 const silt=texture(noise,point.mul(.00031)).g
 const haze=normalize(cameraPosition.sub(positionWorld)).y.abs().oneMinus().pow(3)
 const tint=mix(vec3(colour('#88613d')),vec3(colour('#d2a76d')),silt.mul(.53))
 wet.colorNode=mix(tint,vec3(colour('#9dbfcb')),haze.add(ripple.mul(.21)).clamp())
 const water=new T.Mesh(patch,wet)
 w.scene.add(water)
 w.moves.push((y,_t,strict)=>{
  water.visible=!strict&&y>FLOOD-.066&&y<FLOOD+.036
  if(!water.visible)return
  clock.value=_t
  const t=timeAt(y)
  const f=smooth(timeAt(FLOOD-.066),158.58,t)*(1-smooth(159.68,timeAt(FLOOD+.036),t))
  wet.opacity=smooth(.01,.74,f)
  water.position.set(x0,.79+4.37*f,z0)
 })
}
