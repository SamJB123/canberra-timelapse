import { Works,Craft,type V,stone,slate } from './craft'
import {path,cottage} from './early'
import {seed,radians,type Point} from '../math'

const groundTrack=0xb49467
export function settlement(w:Works){
 // Interpret the rows of roofs, bends and lanes on the adjusted 1958
 // photography. Interpolate individual lots obscured by tree crowns.
 // u,v in the 573 x 670 m Westlake working crop scaled to 640 pixels high.
 const spot=(u:number,v:number):Point=>[-1040+u*670/640,260+v*670/640]
 const lane=w.site('lanes',0,0,0,0,6700)
 lane.stage(1923.8,1924.63,b=>{
  for(const route of [
    [[158,75],[180,181],[168,193],[209,252],[279,331],[306,381],[339,460],[388,533],[452,631],[494,655]],
    [[180,181],[190,158],[238,131],[300,110]],
    [[244,132],[269,179],[296,207],[310,240],[302,295],[286,331]],
    [[286,331],[261,356],[250,450],[207,491]],
    [[251,450],[337,460]],
    [[170,194],[183,273],[221,309],[259,351]]
  ])path(b,w,route.map(([u,v])=>spot(u,v)),1926,4.25,groundTrack,.22)
 },{motion:'appear',estimate:true,down:1963,gone:1965.4})
 const rand=seed(1262)
 const rows=[
  [151,230,184,278,5],[164,221,192,263,4],[186,193,242,154,6],
  [203,202,232,185,3],[209,236,229,250,3],[269,203,287,229,3],
  [281,300,233,337,5],[249,366,241,441,6],[251,476,218,504,4],
  [272,470,333,477,5],[340,487,376,538,5],[397,574,435,624,5],
  [323,504,358,538,4],[378,590,418,630,4]
 ]
 let num=0
 for(const [x0,z0,x1,z1,n] of rows){
  const angle=Math.atan2(z1-z0,x1-x0)/radians
  for(let j=0;j<n;j++){
   const t=j/(n-1)
   const [x,z]=spot(x0+t*(x1-x0),z0+t*(z1-z0))
   const at=1924+(num++)/61*1.28
   const finish=1960.8+rand()*4.1
   const group=w.site('westlake',x,z,angle,undefined,6450)
   group.stage(at,at+.39,b=>{
    const roof=rand()>.75?0x94644a:rand()>.5?0x817c6b:0xaaa69a
    cottage(b,0,0,9.36,6.41,2.83,rand()>.5?0xc4b897:0xdcd0b5,roof,false)
    b.box(1.12,-.39,3.93,5.62,.56,1.64,0xb6a68a)
    b.face([[-1.72,2.76,3.09],[3.96,2.76,3.09],[3.96,2.26,4.82],[-1.72,2.26,4.82]],roof)
    for(const u of [-1.55,1.07,3.74])b.box(u,-.06,4.72,.14,2.44,.13,stone)
    b.cylinder(-4,-.42,-4.38,1.09,2.5,0x81877e,1.09,11)
    b.cylinder(-4,2.07,-4.38,1.13,.3,slate,.32,11)
   },{down:finish-.42,gone:finish,estimate:true})
  }
 }
 if(num!==62)throw Error('Review the Westlake cottage count')
}
function rail(b:Craft,w:Works,p:Point[],offset:number){
 let prev:V|undefined
 for(let i=0;i<p.length-1;i++){
  const [x,z]=p[i],dx=p[i+1][0]-x,dz=p[i+1][1]-z,d=Math.hypot(dx,dz)
  const steps=Math.ceil(d/9)
  for(let k=0;k<steps;k++){
   const a=x+dx*k/steps+dz/d*offset,c=z+dz*k/steps-dx/d*offset
   const y=w.ground.height(a,c,1958)
   const q:V=[a,y+1.26,c]
   if(prev)b.bar(prev,q,.14,stone,true)
   b.box(a,y-.28,c,.18,1.61,.16,stone)
   prev=q
  }
 }
}
function rounded(p:Point[],closed=false):Point[]{
 // Chaikin corner cutting, with the surveyed end points fixed on open runs.
 for(let pass=0;pass<2;pass++){
  const q:Point[]=closed?[]:[p[0]]
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[a,b]=p[i]
   q.push([.75*x+.25*a,.75*z+.25*b],[.25*x+.75*a,.25*z+.75*b])
  }
  q.push(closed?q[0]:p.at(-1)!)
  p=q
 }
 return p
}
export const raceLoop=()=>rounded(([[39,340],[51,306],[103,192],[117,171],[143,157],[169,156],[193,163],[215,181],[227,206],[229,228],[214,390],[205,422],[182,445],[162,455],[131,460],[93,451],[68,437],[48,413],[37,386],[36,358],[39,340]] as Point[]).map(([x,z])=>[-1200+x*900/470,-1630+z*900/470]),true)
export const raceAccess=[
 rounded([[-564,-794],[-686,-774],[-760,-754],[-862,-725],[-971,-722],[-1041,-741],[-1104,-790],[-1164,-834],[-1215,-824],[-1263,-794]]),
 rounded([[-698,-770],[-700,-842],[-724,-967],[-725,-1048],[-729,-1125]])
]
export function flats(w:Works){
 // The old creek ran along the outer side of the course and across
 // the flats. Use the 1958 trace only as indicative of the earlier reach.
 const creek=w.site('sullivans',0,0,0,0,15400)
 const trace=rounded(([[658,19],[650,34],[612,44],[592,65],[568,86],[574,107],[571,123],[583,149],[579,171],[564,190],[553,221],[534,245],[504,256],[481,273],[465,294],[438,305],[408,302],[384,298],[363,308],[319,328],[285,319],[274,329],[242,348],[226,365],[234,384],[244,392],[254,424],[261,461],[270,484]] as Point[]).map(([x,z])=>[-2420+x*1760/740,-1700+z*1760/740]))
 creek.stage(1700,1701,b=>{
  path(b,w,trace,1958,10.8,0x799950,.115)
  path(b,w,trace,1958,4.92,0x426a6c,.187)
 },{motion:'appear',down:1960.86,gone:1961.42,estimate:true})
 const deck=w.site('racecourse',0,0,0,0,14200)
 const loop=raceLoop()
 deck.stage(1921.4,1923.4,b=>{
  // Recessed grass infield, split into narrow ribbons that follow the slope.
  for(let z=-1327;z< -759;z+=6){
   const xs:number[]=[]
   for(let j=1;j<loop.length;j++){
    const [a,v]=loop[j-1],[d,t]=loop[j]
    if((v<=z)!==(t<=z))xs.push(a+(d-a)*(z-v)/(t-v))
   }
   const a=Math.min(...xs)+7,c=Math.max(...xs)-7
   if(a+1<c)path(b,w,[[a,z],[c,z]],1958,6.03,0xa0a56b,.122)
  }
  path(b,w,loop,1958,24.3,0x936e4e,.232)
  path(b,w,loop,1958,17.8,0xe1c492,.314)
  // Both access tracks skirt the OUTSIDE rail. The southern spur
  // follows the lower bend instead of drawing a chord across the infield.
  path(b,w,raceAccess[0],1958,5.55,groundTrack,.118)
  path(b,w,raceAccess[1],1958,4.2,groundTrack,.128)
  rail(b,w,loop,8.2)
  rail(b,w,loop,-10.75)
 },{down:1960.12,gone:1960.33,motion:'appear',estimate:true})
 const shed=w.site('race-stand',-750,-922,86.5,w.ground.height(-750,-922,1958))
 shed.stage(1923.4,1925,b=>{
  for(let i=0;i<8;i++)b.box(0,-1.4,-3.63+i*.83,43,5.4-.45*i,.85,0x926c4c)
  b.roof(0,6.63,0,45,11.5,1.71,slate)
  for(let j=-20;j<=20;j+=4)for(const s of [-1,1])b.box(j,-.38,s*3.5,.19,7.3,.21,stone)
  cottage(b,43,-11,23,6,3.3,0xc9b896,0xab7953)
 },{down:1959.62,gone:1960.06,estimate:true})
 const links=w.site('acton-links',0,0,0,0,14600)
 links.stage(1925.87,1926.82,b=>{
  for(const [x,z,a,d] of [[-552,-665,5,122],[-467,-697,16,169],[-329,-564,12,78],[-838,-689,8,153],[-974,-498,36,171],[-1192,-675,-17,154],[-797,-367,39,137],[-658,-275,66,198],[-1090,-307,33,70]]){
   const t=a*radians
   const p:Point[]=[[x,z],[x+Math.sin(t)*d,z+Math.cos(t)*d]]
   path(b,w,p,1958,22,0x93a45e,.24)
   const [u,v]=p[1],h=w.ground.height(u,v,1958)
   b.cylinder(u,h-.49,v,8,.84,0x879c59,8,13)
   b.cylinder(u,h,v,.05,2.09,stone,.06,6)
   b.box(u+.27,h+1.84,v,.51,.27,.04,0xd5b868)
  }
 },{down:1960.82,gone:1961.91,estimate:true,motion:'appear'})
}
