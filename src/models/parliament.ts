import * as T from 'three/webgpu'
import {Works,Craft,stone,white,glass,iron,green,brick,slate,type V} from './craft'
import {murdoch} from './murdoch'
import chamberData from './chambers.json'
import {atDate, radians} from '../math'

export function prism(b:Craft,rings:number[][][],base:number,top:number,roof:number,wall:number){
 const outline=rings.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)))
 const faces=T.ShapeUtils.triangulateShape(outline[0],outline.slice(1))
 const v=outline.flat()
 for(const f of faces)b.face(f.map(k=>[v[k].x,top,v[k].y] as V),roof)
 for(const ring of outline)for(let i=0;i<ring.length;i++){
  const a=ring[i],c=ring[(i+1)%ring.length]
  b.face([[a.x,base,a.y],[c.x,base,c.y],[c.x,top,c.y],[a.x,top,a.y]],wall)
 }
}
const roofGrass=0x88a956
function turf(b:Craft,sign:number,back:number){
 // Controls derived from the turf and wall outlines of the mapped parts.
 const edge=(t:number)=>.5*(Math.sqrt(1+t*t*4)-1)
 const profile=(i:number)=>{
  const z=i*11.1
  const w=24+145*edge(z/222)/edge(1)
  const h=26.45-26.1*(z/224)**1.91
  const inX=Math.max(0,(z-68)*.56)
  return {x:w*sign,z:z*back,h,u:inX*sign}
 }
 for(let k=0;k<20;k++){
  const a=profile(k),d=profile(k+1)
  b.face([[a.x,-5,a.z],[d.x,-5,d.z],[d.x,d.h,d.z],[a.x,a.h,a.z]],stone)
  b.bar([a.x,a.h+.15,a.z],[d.x,d.h+.15,d.z],.93,white,true)
  if(k>=5){
   b.face([[a.u,a.h,a.z],[a.x,a.h,a.z],[d.x,d.h,d.z],[d.u,d.h,d.z]],k%2?roofGrass:0x85a655)
   b.face([[a.u,-5,a.z],[a.u,a.h,a.z],[d.u,d.h,d.z],[d.u,-5,d.z]],stone)
   b.bar([a.u,a.h+.2,a.z],[d.u,d.h+.2,d.z],.66,0xf2ebdd,true)
  }
 }
}
function steel(b:Craft){
 const silver=0xc4cac9
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const a:V=[sx*23.2,0,sz*23.2]
  b.box(a[0],-.6,a[2],3,2,3,0xa9a59d)
  b.bar(a,[sx*1.1,51,sz*1.1],1.38,silver,true)
  b.bar([sx*20,0,sz*20],[sx*.4,50,sz*.4],.52,iron,true)
  b.bar([sx*6,36,sz*6],[sx*1.1,46,-sz*1.1],.45,silver)
 }
 b.box(0,49,0,3.3,3,3.3,silver)
 b.cylinder(0,49,0,.91,10,silver,.61)
 b.flag(0,55,0,25.58,12.8)
}
export function government(w:Works) {
 const aph=w.site('parliament',143.6,1290.7,37.26,40.47)
 aph.stage(1981.65,1983.3,b=>{
  b.box(0,-.72,0,267,.83,254,0xb7af9c)
  for(let x=-125;x<=125;x+=11)for(let z=-125;z<=125;z+=11)b.box(x,0,z,1.3,5.75,1.3,stone)
  for(let i=0;i<5;i++)b.box(0,1.18*i,0,257,.18,250,0xada699)
  b.box(0,5.65,0,269,.58,250,0xb7ae99)
 },{base:-5.58})
 aph.stage(1982.5,1986.8,b=>{
  // Only the outward surfaces of the combined body are exported.
  // No double glazing or co-planar faces inside the chambers.
  for(const [rings,level,colour] of chamberData.roofs as [number[][][],number,number][]){
   const outline=rings.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)))
   const triangles=T.ShapeUtils.triangulateShape(outline[0],outline.slice(1)),v=outline.flat()
   for(const f of triangles)b.face(f.map(j=>[v[j].x,level,v[j].y] as V),colour)
  }
  for(const [x,z,u,v,lo,hi,tone] of chamberData.walls){
   b.face([[x,lo,z],[u,lo,v],[u,hi,v],[x,hi,z]],tone)
  }
  for(const sign of [-1,1]){
   // Recessed courts, skylights and colonnades break up the office terraces.
   for(const z of [-93,-41,37,91]){
    b.box(sign*111,-3,z,12,3.25,34,0x709250)
    for(let i=0;i<7;i++)b.box(sign*113,.2,z+i*4.4-13,.53,6.7,.63,stone)
    b.box(sign*113,6.8,z,3,.29,31,white)
   }
   b.box(sign*148.12,-3,0,.6,14,267,0xcebfa4)
   for(const k of [-1,1])for(let n=0;n<3;n++){
    b.box(sign*148.41,n*3.4+.98,k*67,.16,2.05,128,glass)
    for(let j=0;j<36;j++)b.box(sign*148.58,n*3.4+.73,k*(3.2+3.68*j),.25,2.82,.42,white)
   }
   for(const k of [-1,1])for(let i=0;i<4;i++){
    b.box(sign*114.21,3.51*i+1.1,k*132.88,63,2.36,.28,glass)
    for(let j=0;j<=20;j++)b.box(sign*(83+j*3.16),i*3.51+.66,k*133.04,.24,3.25,.41,stone)
    b.box(sign*114.21,i*3.51+3.5,k*133,64,.32,.78,white)
   }
   b.box(sign*80,16.1,3,32,2.37,37,0xd8cdb6)
   b.box(sign*80,18.46,3,19,.49,29,glass)
   for(let j=-12;j<14;j+=2)b.box(sign*80,18.96,3+j,20,.33,.34,stone)
   for(let z=-130;z<=134;z+=4.35)for(let k=0;k<3;k++){
    b.box(148.05*sign,k*3.4+1,z,.21,2.05,2.72,glass)
   }
   b.box(148.1*sign,10.8,0,.7,.66,274,white)
  }
  b.box(0,-1,0,48,27.39,56,0xa8b1ab)
  b.box(0,26.37,0,37,.22,30,glass)
  for(let i=-17;i<=17;i+=2)b.box(i,26.61,0,.31,.17,29.9,white)
  for(const sign of [-1,1]){
   for(let k=0;k<11;k++)b.box(0,24.8-.15*k,sign*(29+2.43*k),47.5,.37,2.58,0xb6b4ab)
   for(let k=-12;k<=12;k++)b.box(k*1.83,21.7,sign*29,.11,3.42,.21,white)
  }
 })
 aph.stage(1984,1987.95,b=>{
  for(const a of [-1,1])for(const d of [-1,1])turf(b,a,d)
  b.box(0,0,-94,73,10.5,41,glass)
  b.box(0,10.41,-91,75,1.15,37,stone)
  b.box(0,0,-115,70,8.8,12,glass)
  // The Great Verandah and broad white portico face the lake.
  b.box(0,10.36,-121,79,1.65,19,white)
  for(let k=-10;k<=10;k++){
   b.box(k*3.29,1.16,-121.2,.18,8.95,.32,0xb4ac9a)
   b.box(k*3.29,6.5,-121.18,3.26,.27,.32,0xddd7c5)
  }
  for(let n=0;n<26;n++){
   const x=-36.8+n*73.6/25
   b.cylinder(x,0,-129,.55,10.62,white,.55,14)
   b.box(x,10.12,-129,1.42,.44,1.43,white)
  }
  b.box(0,11.89,-128,17,2.8,3.3,white)
  b.box(0,12.17,-129.72,3.1,1.97,.23,0xb19b60)
  for(const k of [-1,1])b.bar([k*1.3,12.49,-129.9],[k*3.39,13.93,-129.9],.66,0xb79a62)
  for(let j=-22;j<=22;j++)b.box(j*1.71,11.94,-130.24,1.66,.22,.58,0xe4ddd1)
  for(let j=0;j<7;j++)b.box(0,-.2,-132-j*.79,58-j*1.3,1.55-.185*j,.8,0xe3d9bf)
 })
 aph.stage(1986.15,atDate(1988,5,9),b=>{
  const court=[[27.4,-220.6],[33.6,-206.1],[35.5,-194.4],[35.1,-180.2],[32.4,-170],[25.7,-156.9],[19.4,-150.5],[10.7,-145.4],[-.9,-143],[-12,-145.5],[-19.4,-150.3],[-26.7,-157.8],[-32.9,-170],[-35.6,-180.6],[-36.3,-194.5],[-33.1,-209.4],[-28.6,-220.6],[-86.6,-221.6],[-38.4,-116.1],[37,-116.1],[86,-221.6],[27.4,-220.6]]
  // The footprint of the forecourt is mapped. Leave the artwork itself unrepresented.
  prism(b,[court],-4.6,.53,0xc79378,0xba9476)
  b.box(0,-4,-181,65,4.54,80,0xd9c9b5)
  for(let x=-29;x<=29;x+=3.46)b.box(x,.545,-184,.034,.014,68,0xb5ab9d)
  for(let i=0;i<19;i++)b.box(0,.545,-151-i*3.46,62,.014,.035,0xb5ab9d)
  b.box(0,.56,-171.12,41,.14,26,0xaeaaa3)
  b.box(0,.71,-171.12,39.8,.06,24.9,0x567479)
  b.box(0,.76,-171.12,15.31,.14,15.1,0x888483)
  for(const sign of [-1,1])for(let j=0;j<14;j++){
   const x=sign*(39.5+j*2.54)
   b.cylinder(x,.52,-151-j*5.01,.09,10.32,0xc3c5c2)
   b.box(x+1.1,9.45,-151-j*5.01,2.2,1.3,.06,0xf5eee3)
  }
  for(let i=0;i<16;i++)b.box(0,-7,-221.62-i*1.58,55,7.46-i*.108,1.61,stone)
  for(let i=-2;i<=2;i++)b.bar([i*12,1.25,-221.56],[i*12,-.42,-245.45],.082,iron)
  for(const k of [-1,1]){
   b.box(34*k,-6,-232,4.3,6.52,25,stone)
   for(let j=0;j<3;j++)b.box(k*(38+j*4),-6,-232,4.2,5.9-j*.5,25,green)
  }
 })
 // Surveyed flag finial PARL/H FLAG and four roof marks. The steel frame
 // is independent so that it grows from the parapet, not from the site base.
 w.site('mast',143.935,1288.632,37.26,67).stage(1986.7,1988.18,steel)
 // Provisional building. Its white front is separate from the later additions.
 murdoch(w)
 for(const [id,x,z] of [['east',717,940],['west',324,648]] as const){
  const block=w.site(id,x,z,37.26)
  block.stage(1925.6,1927.7,b=>{
   b.facade(0,-1,0,26,11,110,3,0xe6d9bd)
   b.roof(0,10,0,27,111,3,brick)
   for(const end of [-1,1])b.facade(0,-1,end*46,40,12,17,3,stone)
  })
 }
 const treasury=w.site('gorton',1056,632)
 treasury.stage(1948,1956,b=>{
  b.facade(0,-1.2,0,142,18,31,4,stone,glass,3.65)
  for(const x of [-60,-34,0,34,60])b.facade(x,-1,0,17,18.4,68,4,stone,glass,3.3)
 })
}
