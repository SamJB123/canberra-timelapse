import {clamp,mix,smooth,pose,type Pose} from './math'
import type {Shot} from './time'

/** Camera moves live on the master timeline, independent of rendering speed.
 * A flight overlaps the edges of two story cards. Acceleration, distance,
 * tilt and dwell times are separately controlled. All times are seconds. */
type Flight=[departure:number,arrival:number,loft?:number,lens?:number]
export const passages:Record<number,Flight>={
 16:[12.6,18.36,22],26:[22.21,28.88,41],35:[33.03,38.06,32],55:[50.41,57.35,41],
 66:[62.27,68.5,47],73:[70.98,76.16,50],84:[80.67,86.21,39],95:[91.57,96.35,35],100:[98.51,102.93,34],
 113:[108.6,116.25,53],128:[124.13,130.35,46],140:[136.2,143.12,46],
 155:[151.73,156.77,37],161:[159.96,163.63,48],167:[165.71,169.55,44],174:[172.61,177.82,47],
 188:[185.3,190.15,50],195:[192.96,197.38,43],205:[201.46,207.72,55],
 211:[208.94,212.53,50],216:[214.29,218.81,42],225:[223.58,228.03,39],
 233:[231.67,236.83,45],244:[242,246.95,42],251:[248.72,253.65,45],
 269:[267.66,270.5,30],274:[272.21,274.97,12],280:[278.31,281.18,26],
 284:[282.08,285.59,52],290:[287.75,291.96,46],295:[293.4,297.14,33],
 300:[298.94,300.64,19,1.5],303:[301.42,304.79,38],308:[306.6,309.66,23],
 314:[312.46,315.77,27],322:[319.52,323.98,53],327:[325.31,330.47,48],
 335:[333.09,336.58,41],339:[337.8,341.24,38],344:[343,345.98,39],
 349:[347.5,351.23,35],364:[360.04,365.28,24],371:[369.13,372.74,39],
 375:[373.73,376.87,48,1.85],379:[377.63,380.62,45,1.85],383:[382.03,385.45,44],
 391:[389.16,395.38,27],401:[398.05,403.48,49],411:[408.42,412.92,43],
 417:[414.73,419.29,46],423:[420.83,424.25,50],
 430:[427.11,431.71,51],435:[434.47,438.46,48,1.76],
 440:[439.47,442.28,36,1.87],445:[444.04,446.91,36],449:[447.61,450.46,39],
 456:[454.07,458.87,43],466:[463.45,468.66,45],473:[470.99,475.43,53]
}
export const deltaAngle=(a:number,b:number)=>(((b-a+540)%360)+360)%360-180
// Cruise in the middle of each flight. Half-cosine ramps match both speed
// and acceleration to the end of the preceding move.
function accelerate(u:number,ramp=.205){
 if(u<=0||u>=1)return clamp(u)
 const t=u>.5?1-u:u
 const v=(t>=ramp?t-ramp*.5:(t-ramp/Math.PI*Math.sin(t*Math.PI/ramp))*.5)/(1-ramp)
 return u>.5?1-v:v
}
export function arc(a:Pose,b:Pose,v:number,loft=43,lens=1.97){
 if(v<=0)return {...a}
 if(v>=1)return {...b}
 const t=accelerate(v),pan=accelerate(v,.31)
 const d=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)*lens
 // A geodesic in the half-plane of map position and viewing distance.
 // This keeps the screen speed bounded through enormous changes of scale.
 // It is the smooth zoom construction of van Wijk and Nuij (2003).
 let f=t,r=Math.exp(mix(Math.log(a.range),Math.log(b.range),t))
 if(d>.01){
  const centre=(b.range*b.range-a.range*a.range+d*d)/(2*d)
  const radius=Math.hypot(centre,a.range)
  const start=Math.asinh(-centre/a.range),end=Math.asinh((d-centre)/b.range)
  const u=mix(start,end,t)
  f=clamp((centre+radius*Math.tanh(u))/d)
  r=radius/Math.cosh(u)
 }
 const turn=deltaAngle(a.yaw,b.yaw)
 const yaw=a.yaw+turn*pan
 // Pitch up into an elevated view along a long route, then settle back
 // to the local lens. For close street shots, lift early above the canopy.
 // Ease the two sides independently. Keep the horizon stable during
 // the final, steep change of scale on the way in to a street landmark.
 const peak=loft-(Math.min(a.range,b.range)<60?10:0)
 const apex=a.pitch<0?.392:b.pitch<0?.608:clamp(.5+(b.pitch-a.pitch)/230,.395,.605)
 const tilt=v<apex?mix(a.pitch,peak,smooth(0,apex,v)):mix(peak,b.pitch,smooth(apex,1,v))
 return pose(mix(a.x,b.x,f),mix(a.z,b.z,f),mix(a.y,b.y,f),r,yaw,tilt)
}
export function windowOf(shots:Shot[],i:number):[number,number]{
 return [i?passages[shots[i].start][1]:0,i===shots.length-1?480:passages[shots[i+1].start][0]]
}
export function inFlight(t:number,shots:Shot[],i:number){
 const [arrive,leave]=windowOf(shots,i)
 return t<arrive?i:t>leave?i+1:-1
}
export function travel(t:number,shots:Shot[],i:number){
 const which=inFlight(t,shots,i)
 if(which>0){
  const [a,b,pitch,lens]=passages[shots[which].start]
  return arc(shots[which-1].to,shots[which].from,(t-a)/(b-a),pitch,lens)
 }
 const [start,end]=windowOf(shots,i)
 const {from:a,to:b}=shots[i]
 const f=accelerate(clamp((t-start)/(end-start)),.32)
 return pose(mix(a.x,b.x,f),mix(a.z,b.z,f),mix(a.y,b.y,f),mix(a.range,b.range,f),a.yaw+deltaAngle(a.yaw,b.yaw)*f,mix(a.pitch,b.pitch,f))
}
