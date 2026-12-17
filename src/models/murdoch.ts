import {Craft,Works,stone,white,glass,iron,bronze,type V} from './craft'
import {atDate,radians} from '../math'

// One common local datum for the structure, the carpet, the lamps, the
// 1927 landing canopy and the later 1975 gathering. Covering the stairs
// with an independent raised platform would leave a gap above the slope.
export const provisional={x:629,z:654,y:21.35,yaw:37.26}
export const steps={floor:-1.41,landing:2.48,depth:.445,n:22,head:-59.45,width:16.8,wall:-54.19}
const {floor,landing,depth,n,head,width,wall}=steps
const riser=(landing-floor)/n
const shadow=0x937f6f,frame=0x554f49,cream=0xf3ebd9,windowPane=0x344954
const sash=(b:Craft,x:number,y:number,z:number,w:number,h:number,arch=false)=>{
 const r=w/2
 const rect=arch?h-r:h
 b.box(x,y,z,w,rect,.15,windowPane)
 for(const s of [-1,1])b.box(x+s*(r-.045),y-.03,z-.106,.1,rect+.047,.16,frame)
 b.box(x,y-.12,z-.08,w+.37,.14,.39,cream)
 b.box(x,y+rect*.51,z-.099,w,.13,.134,frame)
 b.box(x,y,z-.112,.098,rect,.125,frame)
 for(const s of [-1,1])b.box(x+s*r*.57,y+.03,z-.08,.06,rect-.06,.12,iron)
 if(!arch){b.box(x,y+h,z-.068,w+.35,.17,.36,cream);return}
 const p=(j:number,t:number):V=>[x+t*Math.cos(j*Math.PI/18),y+rect+t*Math.sin(j*Math.PI/18),z-.081]
 for(let i=0;i<18;i++){
  b.face([[x,y+rect,z-.081],p(i,r),p(i+1,r)],windowPane)
  b.bar(p(i,r+.06),p(i+1,r+.06),.205,stone,true)
 }
 b.box(x,y+rect,z-.13,.098,r,.12,frame)
 b.box(x,y+rect-.12,z-.135,w,.18,.15,frame)
}
function balustrade(b:Craft,x:number,y:number,z:number,span:number){
 b.box(x,y+1.02,z,span,.093,.13,white)
 b.box(x,y+.14,z,span,.079,.099,white)
 const m=Math.ceil(span/1.37)
 for(let j=0;j<m;j++){
  const a=x-span/2+j*span/m,e=a+span/m
  b.box(a,y,z,.077,1.13,.121,white)
  b.bar([a,y+.17,z],[e,y+.98,z],.05,white,true)
  b.bar([a,y+.98,z],[e,y+.17,z],.05,white,true)
 }
}
function lamp(b:Craft,x:number,y:number,z:number){
 b.box(x,y,z,.74,3.91,.77,white)
 b.box(x,y+3.68,z,.93,.23,.96,cream)
 b.box(x,y+3.94,z,.67,.19,.71,white)
 for(const side of [-1,1]){
   b.box(x+.59*side,y+3.35,z,.98,.153,.32,stone)
   b.cylinder(x+side*.92,y+3.47,z,.117,.24,bronze)
   b.sphere(x+side*.92,y+3.94,z,.305,.327,.305,0xfaf0ce)
 }
}
// Libraries ACT, William Glover view and MoAD's Mildenhall collection.
// The paired masts belong on the raised chamber lanterns. Local +x is
// the viewer's left when facing the building from Parkes Place.
const chamberX=29.38, mastZ=-24.93, mastBase=19.63, mastH=9.92
function chamber(b:Craft,s:number){
 const x=s*chamberX
 b.facade(x,.17,-14,33.4,12.1,32.39,2,white)
 b.box(x,12.23,-14,32.4,.49,31.45,cream)
 b.box(x,12.68,-14,31.36,3.49,30.82,white)
 for(const sign of [-1,1]){
  for(let j=-3;j<=3;j++){
   const q=j*4.09
   sash(b,x+q,13,-14+sign*15.43,2.44,2.39)
   b.box(x+sign*15.71,13,-14+q,.1,2.34,2.54,windowPane)
   b.box(x+sign*15.77,12.91,-14+q,.27,.155,2.86,stone)
   b.box(x+sign*15.766,13,-14+q,.135,2.38,.085,frame)
   b.box(x+sign*15.772,14.54,-14+q,.141,.11,2.58,frame)
  }
 }
 b.box(x,15.87,-14,31.79,.5,31.08,cream)
 b.box(x,16.33,-14,27.26,.98,26.11,white)
 b.box(x,17.2,-14,26.15,.52,25.85,stone)
 b.box(x,17.67,-14,24.93,1.88,24.44,white)
 b.box(x,19.54,-14,25.22,.28,24.73,cream)
 b.box(x,19.81,-14,24.44,.095,24.05,0xb7b5ab)
 b.box(x,19.58,mastZ,.71,.61,.71,stone)
 b.pole(x,mastBase,mastZ,mastH)
}
function pairedFlags(b:Craft){
 for(const s of [-1,1])b.cloth(s*chamberX,mastBase+mastH-.16,mastZ,4.31,s>0?'union':'australia')
}
export function murdoch(w:Works){
 const {x,z,y,yaw}=provisional
 const old=w.site('old',x,z,yaw,y)
 old.stage(1923.65,1925.86,b=>{
  b.box(0,-3,-5,145,3.48,97,0xbcb3a0)
  b.box(0,-3,-53,59,3.34,6,stone)
 })
 old.stage(1924.56,atDate(1927,5,1),b=>{
  for(const s of [-1,1]){
   // North loggias, arched bays and the projecting outer offices.
   b.box(s*42,-1.62,-42.9,61.3,12.03,17.98,white)
   b.box(s*42,10.38,-42.9,61.9,.52,18.55,cream)
   for(let j=0;j<7;j++){
    const q=s*(43+j*4.34)
    for(const bottom of [1.14,5.73])sash(b,q,bottom,-51.94,1.68,3.14)
    for(const bottom of [1.13,5.81])sashRear(b,q,bottom,-33.79,1.59,3.12)
   }
   for(let j=0;j<6;j++){
    const q=s*(17.31+j*4.44)
    b.box(q,-.18,-52.9,.81,10.61,2.37,white)
    if(j<5){
     const mid=q+s*2.22
     for(const bottom of [.62,5.44])sash(b,mid,bottom,-51.99,2.68,3.92)
     b.box(mid,5,-52.87,3.78,.4,2.28,stone)
     balustrade(b,mid,5.36,-54.01,3.7)
    }
   }
   b.box(s*28.4,.02,-53.27,23.1,.54,2.35,stone)
   b.box(s*28.4,9.56,-52.88,23.3,1.41,2.65,cream)
   b.box(s*28.4,9.51,-54.04,23.45,.25,.59,white)
   b.box(s*28.4,11.02,-52.89,23.54,.13,2.76,white)
   for(const q of [13.7,40.4]){
    b.box(s*q,-1.61,-52.48,5.89,13.28,3.54,white)
    b.box(s*q,10.19,-52.48,6.26,.37,3.91,cream)
    b.box(s*q,11.6,-52.48,6.21,.23,3.78,white)
    sash(b,s*q,1.22,-54.32,2.85,7.96,true)
    for(const u of [-1,1])b.sphere(s*q+u*2.08,8.93,-54.26,.43,.43,.088,stone)
    b.box(s*q,10.72,-54.35,1.37,.88,.19,stone)
   }
   for(const sign of [-1,1])b.box(s*55,10.61,-43+sign*8.95,28,.32,.34,stone)
   b.facade(s*56,.45,-8.5,9,9.6,50,2,white,glass,3)
   chamber(b,s)
   b.facade(s*66,.47,-43,13,10.97,19,2,white)
   b.box(s*66,11.5,-43,13.4,.6,19.1,white)
  }
  b.facade(0,.47,-19,24,14,64,2,white)
  b.facade(0,.43,25,75,10.1,22,2,white)
  b.box(0,-1.86,-46,22.78,14.1,16.38,white)
  b.box(0,12.23,-44,20.64,2.14,16.12,cream)
  b.box(0,14.28,-44,21.17,.42,16.55,white)
  b.box(0,11.74,-52.94,23.21,.49,3.71,cream)
  for(const u of [-1,0,1]){
   const q=u*5.97
   sash(b,q,landing,wall-.063,3.53,6.58)
   for(const sign of [-1,1]){
    b.box(q+sign*1.91,landing,wall-.19,.22,6.94,.41,cream)
    b.box(q+sign*2.09,landing,wall-.08,.15,7.13,.33,stone)
   }
   b.box(q,9.34,wall-.137,4.16,.26,.37,cream)
   b.box(q,4.86,wall-.22,3.49,.79,.131,frame)
   for(const side of [-1,1])b.box(q+side*.83,5,wall-.295,1.37,.5,.041,iron)
  }
  b.box(0,10.03,-54.29,22.06,.31,.92,cream)
  b.box(0,11.26,-54.27,22.24,.16,.39,white)
  b.box(0,-2.27,(wall+head)*.5,23.2,landing+2.27,wall-head+.3,white)
  for(let i=0;i<n;i++){
   const h=landing-i*riser
   b.box(0,-2.38,head-(i+.5)*depth,width,h+2.38,depth+.002,0xe2d6bf)
   b.box(0,h-.061,head-(i+1)*depth,width+.035,.065,.062,cream)
  }
  for(const side of [-1,1]){
   const q=side*9.34
   b.box(q,-2.34,-63.85,1.92,4.73,9.27,white)
   b.box(q,2.37,-63.85,2.05,.14,9.46,cream)
   for(let i=0;i<6;i++)b.box(q,2.5,-59.73-i*1.54,1.92,.82,.71,white)
   b.box(q,3.31,-63.85,2.05,.24,9.46,cream)
   lamp(b,q,landing,-58.91)
   lamp(b,3.2*side,landing,-59.22)
   b.cylinder(q,2.38,-68.01,.26,1.33,white)
   b.sphere(q,3.87,-68.01,.39,.41,.39,0xfbedd5)
  }
 })
 // Kwan (2007) describes the pair on flag days and the daily Australian
 // flag over the entrance from 1964. The precise changeover is unknown.
 // Show only a documented class of earlier observances, Armistice Day.
 for(let yr=1927;yr<1939;yr++){
  const date=atDate(yr,11,11)
  old.stage(date-.0001,date,pairedFlags,{down:date+.0018,gone:date+.00273,motion:'appear'})
 }
 old.stage(1963.99,1964,b=>b.flag(0,14.68,-49.9,12.35,4.62),{motion:'appear'})
 old.stage(1946,1950,b=>{
  for(const s of [-1,1])b.facade(s*57,0,24,32,11.2,52,2,white)
 })
 old.stage(1965,1973,b=>{
  for(const s of [-1,1])b.facade(s*53,0,-14,14,11,37,2,white)
  b.facade(0,0,42,71,11,16,2,white)
 })
}
function sashRear(b:Craft,x:number,y:number,z:number,w:number,h:number){
 b.box(x,y,z,w,h,.3,glass)
 b.box(x,y+h*.47,z+.12,w,.13,.1,white)
 b.box(x,y,z+.13,.087,h,.1,white)
}

export function ceremonialEntrance(b:Craft){
 pairedFlags(b)
 const velvet=0x852434,red=0x922b32,gilt=0xd9b577
 // The canopy is bracketed to the façade over the actual top landing.
 // Guy lines, scalloped edging and a runner follow the May 1927 photographs.
 const front=head-.41,back=wall+.17,high=7.46,low=7.12
 for(let j=-2;j<=2;j++){
  const u=j*3.45
  b.bar([u,high-.11,back],[u,low-.11,front],.104,bronze,true)
  b.bar([u,9.98,back-.32],[u,low,front],.049,bronze)
  b.box(u,high-.3,back-.17,.24,.72,.52,bronze)
  if(j===2)continue
  for(let k=0;k<8;k++){
   const a=u+k*3.45/8,c=a+3.45/8
   const q=(m:number)=>low-.14-.31*Math.sin(m*Math.PI/8)
   b.face([[a,high,back],[c,high,back],[c,low,front],[a,low,front]],velvet)
   b.box((a+c)/2,low-.31,front,c-a,.32,.094,red)
   b.box((a+c)/2,low-.345,front-.046,c-a,.054,.07,gilt)
   if(k%2===0)b.box((a+c)/2,low-.52,front,c-a,.218,.094,velvet)
   b.bar([a,q(k),front-.17],[c,q(k+1),front-.17],.044,gilt)
  }
 }
 b.box(0,landing+.004,(back+head)/2,5.87,.034,back-head+.044,red)
 for(let j=0;j<n;j++){
  const u=head-j*depth,h=landing-j*riser
  b.box(0,h+.008,u-depth*.5,5.87,.032,depth+.001,red)
  b.box(0,h-riser+.02,u-depth-.053,5.87,riser+.02,.039,velvet)
  for(const side of [-1,1])b.box(side*2.84,h+.041,u-depth*.5,.07,.009,depth,gilt)
 }
 for(const side of [-1,1]){
  // The 1927 Offset Press lithograph shows six large pendants on the
  // façade and four on the lanterns. The red/blue distinction is unresolved.
  const frontFlag=side>0?'union':'australia'
  b.banner(side*40.12,11.62,-54.37,7.92,Math.PI/2-side*.614,frontFlag)
  for(const s of [-1,1]){
   const standard=s>0?'union':'australia'
   b.banner(side*13.21+s*2.25,11.67,-54.27,8.2,Math.PI/2-s*.61,standard)
   b.banner(side*chamberX+s*11.92,16.16,-29.46,5.76,Math.PI/2-s*.61,standard)
  }
  // Flanking banks of temporary seating face the landing. The centre
  // stays open. Posts and cross braces run down past the local grade.
  for(let j=0;j<6;j++){
   const u=side*(24+j*1.08),h=-1.15+j*.469
   b.box(u,h-.25,-76,1.09,.27,26,0x957351)
   b.box(u,h+.33,-76,.37,.105,25.7,0x78583b)
   for(let k=0;k<8;k++){
    const z=-88.6+k*3.6
    b.box(u,-2.49,z,.114,h+2.83,.145,0x82694c)
    if(j===5&&k!==7)b.bar([u,-1.73,z],[u,h-.08,z+3.6],.116,0x654a34,true)
   }
  }
  b.box(side*29.99,1.17,-76,.13,.87,26.04,velvet)
  for(let j=0;j<9;j++)b.box(side*30.03,.68,-88.4+3.1*j,.21,1.52,.19,white)
 }
}

