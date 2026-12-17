import * as T from 'three/webgpu'
import {positionLocal, texture, vec2,vec3} from 'three/tsl'
import {noiseMap} from '../atmosphere'
import {seed, smooth, mix} from '../math'
import {OWL} from '../time'
import {type V,Works,Craft} from './craft'

// Derived from OSM node 1314840562 and scaled from three public views of
// Bruce Armstrong's Owl. The plate is on the front of the timber plinth.
// Only the overall height and location are sourced dimensions.
const x=-4893.48,z=-5542.41
function plinth(b:Craft){
 b.box(0,-.28,0,2.22,.34,1.72,0xa7a396)
 b.box(0,.05,0,1.88,.35,1.38,0x4c4238)
 b.box(0,.37,0,1.86,.055,1.37,0x231c18)
 const lumber=[0x443128,0x4b342b,0x563e30,0x49342c,0x392b24,0x503b2f]
 for(let i=0;i<10;i++){
  const u=-.894+i*.179
  const v=u*.79+(.5-i*.1)*.018
  const tall=i<8
  const a=tall?5.18:2.35-(i-8)*.098
  const q0=tall?v-.076:u-.042
  const q1=tall?q0+.136:u+.13
  const s=.568,d=.653
  const top=a+(i===8?.09:0),col=lumber[(i*5)%lumber.length]
  for(const side of [-1,1]){
   b.face([[u,.42,d*side],[u+.177,.42,d*side],[q1,a,s*side],[q0,top,s*side]],col)
   const v=side===1?u+.177:u,ex=side===1?q1:q0,h=side===1?a:top
   b.face([[v,.42,d],[v,.42,-d],[ex,h,-s],[ex,h,s]],0x31261f)
  }
  b.face([[q0,top,s],[q1,a,s],[q1,a,-s],[q0,top,-s]],0x332116)
 }
 b.box(0,.134,.698,.49,.202,.017,0x867357)
 for(let i=0;i<5;i++)b.box(-.014,.155+i*.028,.711,.39-i*.015,.006,.005,0x4b3b2c)
 for(let s of [-1,1])b.box(0,5.14,s*.554,.14,.18,.047,0x362c21)
}
type Section=[number,number,number,number,number]
// Horizontal sections from the blunt tail, behind the pedestal, into
// the forward lean and rounded skull. Front and back are independent.
const spine:Section[]=[
 [3.92,-.89,.215,.232,-.1],[4.0,-.889,.237,.255,-.093],
 [4.35,-.919,.25,.31,-.1],[4.92,-.916,.324,.382,-.116],
 [5.16,-.904,.351,.383,-.104],[5.36,-.773,.471,.451,-.09],
 [5.54,-.63,.624,.508,-.06],[5.74,-.56,.669,.566,-.05],
 [6.1,-.399,.732,.64,-.014],[6.45,-.183,.762,.627,.01],
 [6.79,.044,.71,.632,.025],[7.15,.262,.65,.55,.035],
 [7.38,.426,.554,.501,.065],[7.65,.567,.455,.401,.081],
 [7.8,.633,.368,.339,.1],[7.94,.666,.24,.232,.119],
 [8,.676,.03,.058,.119]]
function carvedBody(b:Craft){
 const ash=0xb2b3ac
 const ray=(i:number,j:number):V=>{
  const [y,c,r,d,f]=spine[i],a=j*Math.PI/20
  const ripple=.008*Math.sin(a*7.11+y*6.2)+.007*Math.cos(a*8.24-y*13)
  return [c+Math.cos(a)*(r+ripple),y,f+Math.sin(a)*(d+ripple)]
 }
 for(let j=0;j<40;j++){
  for(let i=1;i<spine.length;i++)b.face([ray(i-1,j),ray(i,j),ray(i,j+1),ray(i-1,j+1)],ash)
  b.face([ray(0,j),ray(0,j+1),[-.835,3.92,-.1]],0x89877f)
 }
 // Haunch and lower foot.
 for(const side of [-1,1]){
  const p:V[]=[[-.9,5.15,.24*side],[-.7,5.54,.34*side],[-.21,5.76,.438*side],[.404,5.49,.402*side],[.46,5.16,.43*side]]
  b.face(p,0xb0b3af)
  if(side>0)for(let i=0;i<p.length-1;i++){
   const a=p[i],c=p[i+1]
   b.face([a,c,[c[0],c[1],-c[2]],[a[0],a[1],-a[2]]],0xbdbeb7)
  }
 }
 // Fine marks left by the carved original, using the body UVs
 // and seeded relief rather than projecting a photograph.
 const center:V=[.693,7.53,.681]
 const cheek=(i:number,k:number):V=>{
  const a=i*Math.PI/32,u=Math.cos(a),v=Math.sin(a)
  const taper=1-.84*Math.max(0,-v-.2)**1.37
  const px=.693+k*(.464*u*taper+.013*v)
  const py=7.49+k*(v*(v>0?.509:.561)-u*.091)
  const pz=.68-k*k*.169+.026*u-.097*v
  return [px,py,pz]
 }
 for(let i=0;i<64;i++){
  const a=cheek(i,1),c=cheek(i+1,1)
  b.face([center,cheek(i,.29),cheek(i+1,.29)],0xe2e3db)
  for(const k of [.29,.53,.765]){
   const next=k<.4?.53:k<.7?.765:1
   b.face([cheek(i,k),cheek(i,next),cheek(i+1,next),cheek(i+1,k)],0xe2e3db)
  }
  b.face([a,c,[c[0]-.135,c[1]-.004,c[2]-.235],[a[0]-.135,a[1]-.004,a[2]-.235]],0x939897)
 }
 for(const side of [-1,1]){
  const u=.694+.167*side,v=7.61-side*.032,h=.655+side*.009
  b.sphere(u,v,h,.132,.142,.033,0x534c44)
  b.sphere(u,v,h+.024,.104,.113,.024,0x161b1d)
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8
   b.sphere(u+.116*Math.cos(a),v+.123*Math.sin(a),h+.026,.009,.009,.009,0xc4ac79)
  }
 }
 const tip:V=[.666,6.947,.631],ridge:V=[.663,7.16,.767]
 b.face([[.617,7.171,.622],ridge,tip],0xc1a66b)
 b.face([[.709,7.171,.622],tip,ridge],0xd6bc84)
}
function surface(wood:boolean){
 const n=noiseMap(256),p=positionLocal
 const material=new T.MeshLambertNodeMaterial({vertexColors:true,side:T.DoubleSide})
 const q=vec2(p.x.add(p.z.mul(.62)).add(p.y.mul(wood?.01:.26)),p.y.sub(p.z.mul(.35)).sub(p.x.mul(.068)))
 const blotches=texture(n,q.mul(wood?vec2(.172,.016):vec2(.047,.044))).r
 const weather=texture(n,q.mul(wood?vec2(.65,.041):vec2(.22,.33))).b
 const fibre=texture(n,q.mul(wood?vec2(3,.12):vec2(.57,1.1))).g
 material.colorNode=vec3(blotches.mul(wood?.33:.155).add(weather.mul(wood?.53:.164)).add(fibre.mul(.34)).add(wood?.59:.731))
 return material
}
export function belconnenOwl(w:Works){
 const s=w.site('owl',x,z,0,w.ground.height(x,z),4100)
 const timber=s.stage(OWL-.032,OWL-.020,plinth)
 const bird=s.stage(OWL-.021,OWL,carvedBody)
 timber.material=surface(true)
 bird.material=surface(false)
 // The model's assembly is illustrative. A rigid sculpture settles into
 // place and the wooden base retains its footprint throughout the lift.
 w.moves.push((y,_,strict)=>{
  if(!s.root.visible||!bird.visible)return
  const t=strict?1:smooth(OWL-.021,OWL-.004,y)
  bird.scale.y=1
  bird.position.y=-(1-t)*8.23
  bird.position.z=-(1-t)*1.08
  bird.rotation.z=mix(.114,0,t)
 })
 const rng=seed(1314840562)
 w.site('benjamin-way',x,z,0,s.root.position.y,1300).stage(1980,1981,b=>{
  // Pavement, median and paint share the city-wide surface pass.
  const h=(u:number,v:number)=>w.ground.height(x+u,z+v)-s.root.position.y
  // High cross-street lines and one post can be seen behind the owl
  // in the median view. OSM way 871346074 supplies the plan position.
  const lines=[[-67.7,-28.4],[-2.2,-18.7],[71.5,-8]]
  for(const [u,v] of lines){
   const y=h(u,v)
   b.cylinder(u,y-.4,v,.18,10.51,0x75624e,.107,9)
   b.box(u,y+9.77,v,.14,.14,2.51,0x7d6951)
  }
  for(let k=0;k<2;k++)for(const off of [-1,0,1]){
   const point=(t:number):V=>{
    const u=mix(lines[k][0],lines[k+1][0],t),v=mix(lines[k][1],lines[k+1][1],t)
    return [u,10+h(u,v)-6.46*t*(1-t),v+off]
   }
   for(let j=0;j<18;j++)b.bar(point(j/18),point((j+1)/18),.027,0x433a33,true)
  }
  for(let i=0;i<5700;i++){
   const a=rng()*2*Math.PI,d=Math.sqrt(rng())*10.5
   const u=Math.cos(a)*d,v=Math.sin(a)*d
   if((Math.abs(u)<1.12&&Math.abs(v)<.92)||Math.abs(u)>6.5||v>5.9)continue
   const h=w.ground.height(x+u,z+v)-s.root.position.y
   const dx=.018+rng()*.021
   const tone=[0x8e984f,0xb0ab62,0xa09857,0x879150][i%4]
   b.face([[u-dx,h-.035,v],[u+dx,h-.035,v],[u+.022,h+.05+rng()*.09,v+.055]],tone)
  }
 },{estimate:true,motion:'appear'})
}
