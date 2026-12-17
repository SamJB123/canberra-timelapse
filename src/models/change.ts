import {Craft,Works,stone,white,glass,iron,bronze,slate,brick,type V} from './craft'
import {atDate,radians} from '../math'
import {prism} from './parliament'
import {cottage} from './early'
import * as T from 'three/webgpu'

export const DEMOLITION=atDate(1997,7,13)
export const FIRE=atDate(2003,1,18)
export function acton(w:Works){
 const site=w.site('hospital',-141,-423,-14,10.65)
 site.stage(1940,1943.15,b=>{
  for(const k of [-1,0,1]){
   b.facade(0,-2,k*49,93,12,16,3,0xbc7959,0x5a5d55)
   b.roof(0,10,k*49,95,16,3.59,0x956c55)
  }
  b.facade(10,-2,0,18,10.66,99,3,0xd6c399)
 },{down:1994.6,gone:1997.33})
 site.stage(1955,1966,b=>{
  b.facade(39,-1.2,-4,21,24,82,7,0xd8c6a7)
  b.facade(17,-2,62,59,15,17,4,brick)
 },{down:1995.6,gone:1997.35})
 // Two disappearing structures. Retain a quiet shot over Acton.
 site.stage(1967,1973,b=>{
  b.facade(0,-1.5,53,91,36,21,10,0xe4d6bc,glass,2.64)
  for(const s of [-1,1]){
   b.box(s*45,-2,53,5,37.47,22,0xb46d4f)
   b.box(s*28,0,66,11,39,5,0xca8764)
  }
  for(let i=0;i<10;i++)b.box(0,i*3.6,53,92,.61,22,0xcdbb9e)
  b.box(0,34.6,53,21,4.4,13,0xb4ab95)
 },{down:DEMOLITION,gone:DEMOLITION+.0012})
 site.stage(1958,1965,b=>{
  b.facade(-39,-1,-54,24,34.4,45,10,0xc27e68)
  for(let j=0;j<10;j++)b.box(-39,j*3.41,-54,24.7,.55,46,white)
  b.box(-39,33.4,-54,14,4.4,6,stone)
 },{down:DEMOLITION+.00016,gone:DEMOLITION+.0015})
 const museum=w.site('museum',-140.4,-396.7,0,10.12)
 // Plan follows the outer contour and the courtyard on the peninsula.
 const ring=[[-51,3],[-61,10],[-46,26],[-61,19],[-77,29],[-57,54],[-40,55],[-51,99],[-65,105],[-46,121],[-15,121],[-16,116],[25,103],[44,79],[53,86],[64,62],[62,19],[75,15],[82,22],[87,9],[77,-7],[86,-15],[-47,-119],[-49,-129],[-91,-146],[-101,-129],[-77,-125],[-32,-91],[-69,-53],[-17,-36],[-4,-27],[-10,-19],[40,20],[32,25],[36,48],[23,72],[-7,89],[-20,89],[-23,76],[-37,82],[-28,44],[-21,43],[-30,21],[-34,26],[-48,12],[-42,9],[-50,-7],[-60,2],[-51,3]]
 museum.stage(1998.48,2000.36,b=>{
  prism(b,[ring],-4,10.3,0xa09c8c,0x886958)
  for(let i=0;i<11;i++)b.box(-37+i*10,2,-94+i*7.83,13.5,10.8+(i%3)*1.15,16.42,i%2?0x474848:0xa9874f,37.29)
  b.box(-36,-1,-60,40,17,36,0xbb7052,37)
  b.box(49,-1,43,24,17.42,70,0x343a3f,6)
  b.box(-41,-1,72,19,12.5,47,0xb14d37,14)
  b.box(-4,.2,45,52,.66,68,0xb88461,14)
  b.box(-3,.8,45,25,.28,50,0x43717b,18)
  for(let j=-6;j<=6;j++)b.box(j*2.21,1.08,49,.18,.05,48,white,17)
 })
 museum.stage(1999.46,atDate(2001,3,11),b=>{
  const red=0xbc472b
  b.box(-23,1,-17,31,17,42,0x59818a,37)
  b.box(-25,17,-21,34,2,48,0xced2ca,37)
  b.cylinder(-9,4,-27,15,19,0xc4753a,12,11)
  b.box(-21,0,98,53,14.2,26,0x976044,-13)
  for(let i=0;i<8;i++){
   b.box(31+i*4.9,0,79-i*6.2,8.45,16.4,25,i%2?0xc58036:0xe19445,38)
   b.box(28+i*5,15.7,80-i*6,9,1.09,26,0xadaca0,38)
  }
  // Loop of the Uluru line at the entrance.
  const knots:V[]=[[-111,1,-14],[-93,11,-20],[-83,26,-26],[-69,35,-34],[-51,28,-28],[-45,15,-17],[-51,8,-8],[-61,12,-4],[-65,20,-9],[-51,24,-17],[-27,23,-13],[-9,17,3]]
  const curve=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)))
  for(let j=0;j<95;j++){
   const p=curve.getPoint(j/95),q=curve.getPoint((j+1)/95)
   b.bar(p.toArray() as V,q.toArray() as V,2.64,red,true)
  }
  for(let i=0;i<12;i++){
   b.box(15+i*4.2,3,-65+i*3.3,2.3,4.6,1.41,0xd1a97b,37)
  }
 })
}

export function recovery(w:Works){
 const dome=(id:string,x:number,z:number,r:number,age:number,to:number,ruined:boolean)=>{
  const {stage}=w.site(id,x,z,0)
  stage(age,to,b=>{
   b.cylinder(0,-3,0,r,r+4.1,0xe7ddc8,r,36)
   for(let k=0;k<18;k++){
    const a=k*Math.PI/9
    b.box(Math.cos(a)*r,r*.6,Math.sin(a)*r,.24,1.43,.75,k%5?glass:stone,a/radians)
   }
   b.cylinder(0,r+.97,0,r+.25,.55,iron,r+.25,36)
   if(r>7)b.facade(-4,-2,12,13,11,7,2,0xd9c7ac)
  })
  stage(age+.46,to+.07,b=>{
   b.sphere(0,.1,0,r,r*.9,r,0xcccac0,true)
   for(let i=0;i<12;i++){
    const a=Math.PI*i/24,e=Math.PI*(i+1)/24
    for(const s of [-1,1])b.bar([s*r*.152,.2+Math.sin(a)*r*.898,Math.cos(a)*r],[s*r*.152,.2+Math.sin(e)*r*.898,Math.cos(e)*r],.32,iron,true)
   }
   b.box(0,.86*r,0,r*.3,.54,r*.8,0xb2ad9f)
  },{base:r+1.45,...ruined?{down:FIRE+.0007,gone:FIRE+.0027}:{}})
  if(ruined)stage(FIRE+.0019,FIRE+.003,b=>{
   b.cylinder(0,r+1.48,0,r*.92,.19,0x322b27,r*.92,32)
   for(let k=0;k<11;k++){
    const a=k*.55
    b.bar([r*.93*Math.cos(a),r+1.5,r*.93*Math.sin(a)],[.66*r*Math.cos(a+.4),r+1.8+1.8*Math.sin(a*4),r*.66*Math.sin(a+.4)],.18,0x63594e)
   }
  })
 }
 dome('farnham',-10562,2479,5,1911,1912,false)
 dome('reynolds',-10624,2465,4.17,1923,1924.7,true)
 dome('melbourne-telescope',-10522,2422,6.23,1945,1948,true)
 dome('stromlo',-10389.6,2280.7,10.2,1952,1955,true)
 const administration=w.site('solar',-10549.5,2454.2,-25.88)
 administration.stage(1923,1924.82,b=>{
  b.facade(0,-1,0,51,7.6,12,2,cream)
  b.roof(0,6.6,0,51.7,13,3.7,0x986e5c)
  b.facade(0,-1,5,11,9.64,5,2,white)
  b.box(0,1.5,7.9,5,4.5,1.1,glass)
 })
 const centre=w.site('arboretum',-4830,-1059.5,101.2,76.9)
 centre.stage(2011,atDate(2013,2,1),b=>{
  b.box(0,-3,0,70,8.6,34,0x687d7e)
  for(let j=0;j<16;j++){
   const x=-41+j*5.15
   const pt=(t:number,z:number):V=>[t,7.5+Math.cos(t*.073)*3.4+Math.sin(z*.065+t*.04)*1.8,z]
   for(let k=0;k<9;k++){
    const z=-22+k*5
    b.face([pt(x,z),pt(x+5.16,z),pt(x+5.16,z+5),pt(x,z+5)],0xd0c4aa)
    b.bar(pt(x,z),pt(x,z+5),.52,0x8c6a48,true)
   }
   for(const z of [-17,17]){
    b.bar([x,-2,z],pt(x,z),.46,0xa37948,true)
    b.bar([x,1,z],pt(x,z*1.28),.29,0x986d3d,true)
   }
  }
 })
}
const cream=0xe8d6b6

