import {Craft,Works,stone,white,iron} from './craft'
import {atDate} from '../math'

import {lakeCrossing,molonglo} from './crossings'

export function bridges(w:Works){
 lakeCrossing(w,true)
 lakeCrossing(w,false)
 // Pre-lake crossing on the north approach. Centre read from the adjusted 1958 mosaic.
 const old=w.site('old-crossing',423,-681,-81.4,0)
 // Different timber superstructures share an interpreted alignment. The NCA
 // documents replacements in 1924 and 1927 after flood damage.
 const timber=(start:number,end:number,down:number,gone:number,h:number,deck:number,truss:boolean)=>{
  old.stage(start,end,b=>{
   const half=deck/2
   b.box(0,h-.65,0,155,.63,deck,0x997654)
   for(let k=-5;k<=5;k++)for(const side of [-1,1]){
    const x=k*14,z=side*(half-.53)
    b.box(x,-6,z,.55,h+5.6,.58,0x71513c)
    b.bar([x,-1,z],[x+6,h-.62,z],.49,0x70523c,true)
    b.bar([x,-1,z],[x-6,h-.62,z],.49,0x70523c,true)
    if(truss&&k>=-3&&k<=2){
     b.bar([x,h,z],[x+3.5,h+2.8,z],.26,stone,true)
     b.bar([x+3.5,h+2.8,z],[x+10.5,h+2.8,z],.25,stone,true)
     b.bar([x+10.5,h+2.8,z],[x+14,h,z],.26,stone,true)
     b.bar([x+3.5,h+2.8,z],[x+7,h,z],.19,iron,true)
     b.bar([x+7,h,z],[x+10.5,h+2.8,z],.19,iron,true)
    }
   }
   for(const side of [-1,1]){
    b.box(0,h+.78,side*half,155,.19,.19,stone)
    for(let x=-76;x<=76;x+=4)b.box(x,h,side*half,.19,.87,.19,stone)
    const far=side*115,mid=side*77.5
    const floor=w.ground.height(423+far*.15,-681-far*.989,1958)+.31
    b.face([[mid,h,-half],[mid,h,half],[far,floor,half],[far,floor,-half]],0x978770)
   }
  },{down,gone,base:0})
 }
 timber(1915.7,1916.49,atDate(1922,7,27),1922.64,4.3,5.3,false)
 timber(1923.56,1924.77,1925.38,1925.44,5.4,6.58,true)
 timber(1926.02,1927.26,1963.82,1964.04,6.34,8.32,true)
 // Two smaller bridges identified by GML Heritage, aligned by sight on
 // the 1958 photographs. Piles and deck dimensions are approximate.
 const low=(id:string,x:number,z:number,angle:number,h:number,start:number,gone:number,concrete=false)=>{
  const deck=w.site(id,x,z,angle,0,7300)
  deck.stage(start,start+.65,b=>{
   const r=angle*Math.PI/180
   const c=concrete?0xaaa898:0x806549
   for(let i=-28;i<=28;i+=7){
    b.box(i-3.5,h-.51,0,7.01,.5,4.86,0x857466)
    for(const s of [-1,1]){
     b.box(i,-4,s*1.72,concrete?.72:.34,h+3.7,.43,c)
     if(!concrete)b.bar([i-.21,-2.4,s*1.72],[i-.21,h-.41,-s*1.72],.2,c,true)
     b.box(i,h,s*2.34,.132,.69,.15,stone)
     b.box(i-3.48,h+.68,s*2.34,7,.1,.13,stone)
    }
   }
   for(const s of [-1,1]){
    const a=s===1?28:-35,d=53*s
    const end=w.ground.height(x+d*Math.cos(r),z+d*Math.sin(r),1958)+.29
    b.face([[a,h,-2.43],[a,h,2.43],[d,end,2.43],[d,end,-2.43]],0x8a7861)
   }
  },{down:gone-.24,gone})
 }
 low('lennox',107,-241,18.2,2.04,1911.4,1961.05)
 low('scotts',1297,-167,-48.9,3.3,1928.63,1961.7,true)
 const dam=w.site('scrivener',-4577,247.5,33,0)
 dam.stage(1960.6,1962.2,b=>{
  b.box(0,-23,0,235,12,26,0x918a74)
  for(const sign of [-1,1]){
   b.box(100.75*sign,-11,0,33.5,21,21,0xd7c9af)
   b.box(138.5*sign,-8,0,42,17.76,16.4,0xb8ad91)
  }
  for(let i=-2.5;i<=2.5;i++)b.box(i*33.6,-13,0,3.25,23.4,20.4,0xcac4b2)
  b.box(0,-11,0,176,12,13,0xacaa97)
 })
 dam.stage(1962.2,1963.66,b=>{
  for(let i=-2;i<=2;i++){
   b.box(33.6*i,.86,-8,30.5,5.1,3,0x48564f)
   b.box(33.6*i,-10,-9.46,30.5,11.4,3.2,0xc6bba6)
   b.face([[33.6*i-15.25,1.42,0],[33.6*i+15.25,1.42,0],[33.6*i+15.25,-9.7,17],[33.6*i-15.25,-9.7,17]],0xaaa79b)
   for(let k=-5;k<=5;k++)b.box(33.6*i+k*2.91,.86,-6.3,.21,4.97,.44,iron)
   b.box(33.6*i,5.8,-8,30.5,.4,3.12,0xb6b6a6)
  }
  b.box(0,8,0,235,1.86,12.2,0xddd5bb);b.box(0,9.85,0,319,.24,9.6,0x656460)
  for(const sign of [-1,1])for(let j=0;j<47;j++){
   b.box(-115+j*5,10,5.89*sign,5.02,.18,.35,stone)
   b.box(-115+j*5,10,5.89*sign,.16,1.27,.2,stone)
   b.box(-115+j*5,11.2,5.89*sign,5.1,.127,.2,stone)
  }
  b.facade(-108,10,-7,13,6,5,1,white)
  for(const s of [-1,1]){
   const a=33*Math.PI/180
   for(let i=0;i<6;i++){
    const m=159.5+i*6
    const h=(x:number)=>10.09+(w.ground.height(-4577+s*x*Math.cos(a),247.5+s*x*Math.sin(a))-9.58)*(x-159.5)/36
    b.face([[s*m,h(m),-4.8],[s*m,h(m),4.8],[s*(m+6),h(m+6),4.8],[s*(m+6),h(m+6),-4.8]],0x666566)
   }
  }
 })
 molonglo(w)
}
