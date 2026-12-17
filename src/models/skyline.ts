import * as T from 'three/webgpu'
import {Works,Craft,stone,white,glass,iron,bronze,slate,type V} from './craft'
import {atDate,radians,smooth,seed} from '../math'

export function skyline(w:Works){
 const tower=w.site('tower',-2204.4,-2382.8,0,246.6,39900)
 const pale=0xcac3b5
 tower.stage(1973,1975,b=>{
  b.cylinder(0,-6,0,21,9.6,0xc8bfa5,20,40)
  b.cylinder(0,3.55,0,19,4.04,glass,19,40)
  b.cylinder(0,7.49,0,21,1.22,stone,21,40)
  for(let i=0;i<18;i++)b.cylinder(Math.cos(i*Math.PI/9)*19.6,1,Math.sin(i*Math.PI/9)*19.6,.4,6.65,pale)
 })
 tower.stage(1974,1977,b=>{
  b.cylinder(0,0,0,7.14,121.3,pale,5.97,48)
  for(let j=0;j<5;j++){
   const d=j*9+78,r=j===0?7.4:6.3
   b.cylinder(0,d,0,6.3,1.37,0xa49c91,r+.72,32)
  }
 })
 tower.stage(1976.2,1979.1,b=>{
  // Public observation decks and the round restaurant.
  b.cylinder(0,47.9,0,7.2,5.85,0xb6aea0,14.45,48)
  b.cylinder(0,53.75,0,14.49,1.17,white,14.49,48)
  for(let j=0;j<3;j++){
   const h=54.92+j*4.58
   const r=14.29-j*.43
   b.cylinder(0,h,0,r-.35,3.35,glass,r,56)
   b.cylinder(0,h+3.35,0,r+.22,1.23,white,r+.22,56)
   for(let k=0;k<38;k++){
    const a=k*Math.PI/19
    b.cylinder(r*Math.sin(a),h,r*Math.cos(a),.1,3.4,iron,.1,5)
   }
  }
  b.cylinder(0,68.54,0,12.7,.94,pale,11.69,48)
  b.cylinder(0,69.4,0,11.8,.98,glass,11.8,48)
  b.cylinder(0,70.38,0,12,.34,white,12,48)
  for(let j=0;j<4;j++){
   const y=80+j*10.75,r=11.89-j*.9
   b.cylinder(0,y,0,6.49,1.07,0xb1a490,r,48)
   b.cylinder(0,y+1,0,r,.66,white,r,48)
   for(let k=0;k<9;k++){
    const a=(k*2+j*.7)*Math.PI/9
    const x=Math.sin(a),z=Math.cos(a)
    b.bar([6.1*x,y+3.94,6.1*z],[r*x,y+2.11,r*z],.24,0xbcb9b1)
    if(k%3!==1)b.bar([(r-1.02)*x,y+3.44,(r-1.02)*z],[r*x,y+3.44,r*z],2.58,white)
   }
  }
 })
 tower.stage(1978.4,atDate(1980,5,15),b=>{
  b.cylinder(0,0,0,5.98,5,pale,4.52,40)
  b.cylinder(0,5,0,3.45,21,0xd8d9ca,2.28,18)
  for(let i=0;i<7;i++)b.cylinder(0,6+i*3,0,3.62-i*.16,.49,iron,3.62-i*.16,16)
  b.cylinder(0,26,0,1.86,23,white,1.11,18)
  b.cylinder(0,49,0,.84,24.9,0xd0d0c9,.36,16)
  b.sphere(0,73.58,0,.5,.54,.5,0xd34639)
 },{base:121.3})
 const bells=w.site('carillon',1740.3,249.9,35.5)
 const belfry=0xf1e2cc
 for(let i=0;i<3;i++){
  const angle=Math.PI*2*i/3-.52,x=4.56*Math.cos(angle),z=4.56*Math.sin(angle)
  bells.stage(1968.4+i*.101,1969.71+i*.068,b=>{
   b.box(x,-2,z,2.98,52,4.97,belfry,angle/radians)
   for(let k=-1;k<2;k++){
    const u=1.64
    b.box(x+u*Math.cos(angle)-k*1.43*Math.sin(angle),.1,z+u*Math.sin(angle)+k*1.43*Math.cos(angle),.35,49.91,.27,white,angle/radians)
   }
  })
 }
 bells.stage(1969.59,atDate(1970,4,26),b=>{
  for(const h of [23.4,27.6,36.8,40.7,46.5])b.cylinder(0,h,0,5.99,1.46,0xcfc4b2,5.99,6)
  b.cylinder(0,24.7,0,4.82,3.3,glass,4.82,6)
  b.cylinder(0,37.9,0,5.31,8.6,glass,5.31,6)
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
   const x=Math.cos(i*Math.PI/4)*3.09,z=Math.sin(i*Math.PI/4)*3.09
   b.cylinder(x,29.1+j*1.86,z,.89-j*.14,1.54-j*.21,bronze,.39,12)
  }
 })
 const foot=w.site('john-gordon',1817,254,-13.6,6.95)
 foot.stage(1968.7,1969.88,b=>{
  b.box(0,.65,0,62,.82,3.15,stone)
  for(const x of [-24,-9,9,24])b.cylinder(x,-5,0,.7,5.67,stone)
  for(const s of [-1,1]){
   b.box(0,2.37,s*1.5,62,.12,.14,white)
   for(let j=-30;j<=30;j+=3)b.box(j,1.56,s*1.5,.09,.91,.09,iron)
  }
 },{motion:'length'})
 const globe=w.site('globe',655.4,-668.1,0)
 globe.stage(1969.5,atDate(1970,4,25),b=>{
  b.cylinder(0,-1,0,3.15,1.44,0x958f7b,3.02)
  b.cylinder(0,.43,0,.28,1.6,bronze)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/8
   const p=(t:number):V=>[Math.cos(t)*Math.sin(a)*1.5,2.32+Math.sin(t)*1.5,Math.cos(t)*Math.cos(a)*1.5]
   for(let k=0;k<20;k++)b.bar(p(k*Math.PI/10),p((k+1)*Math.PI/10),.042,bronze)
  }
 })
 jet(w)
}

function jet(w:Works){
 const open=atDate(1970,4,25)
 const nozzle=w.site('jet',653.7,-506.4,0,6.23,15800)
 nozzle.stage(1969.65,open,b=>b.cylinder(0,-2,0,1.07,2.24,0x7c8886))
 const count=930,rng=seed(2871)
 const paths=Array.from({length:count},()=>[rng(),rng()*6.283,rng(),rng(),rng()])
 const mist=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicNodeMaterial({color:0xf1fbff,transparent:true,opacity:.13,depthWrite:false}),count)
 const solid=new T.Mesh(new T.CylinderGeometry(1.21,.29,1,11),new T.MeshBasicNodeMaterial({color:0xfaffff,transparent:true,opacity:.89,depthWrite:false}))
 mist.frustumCulled=false;solid.frustumCulled=false
 nozzle.root.add(mist,solid)
 const v=new T.Object3D()
 w.moves.push((year,seconds,strict)=>{
  const u=strict?+(year>=open):smooth(open,open+.0019,year)
  mist.visible=solid.visible=u>.001
  if(!nozzle.root.visible||u<.001)return
  solid.scale.y=u*108;solid.position.y=u*54
  for(let i=0;i<count;i++){
   const [start,a,depth,strength,drift]=paths[i]
   const t=(start+seconds*(.095+drift*.011))%1
   const y=4*t*(1-t)*(125+strength*27)*u
   const radius=(t*t*15+.19)*depth
   v.position.set(radius*Math.cos(a)+t*t*8*u,y,radius*Math.sin(a)+t*t*5*u)
   const r=.27+t*(2.1+depth*1.4)
   v.scale.set(r,Math.max(1.5,r*1.85)*u,r)
   v.updateMatrix();mist.setMatrixAt(i,v.matrix)
  }
  mist.instanceMatrix.needsUpdate=true
 })
}

