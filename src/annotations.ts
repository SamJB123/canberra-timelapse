import {Vector3,type Camera} from 'three/webgpu'
import {smooth} from './math'
import {events,eventIndex} from './story'
import {yearAt,END} from './time'

// Coordinates are in the same local MGA grid as the 3D scene. A pin is
// activated only for a particular shot. Keep the lower third free for the text.
type Pin=[name:string,x:number,z:number,h:number,from?:number,until?:number]
const oneBank:Pin=['Parliament House',629,654,39,1927.36,1988.35]
const crossing:Pin=['Commonwealth Avenue',423,-681,9,1927.32,1963.82]
const bridge:Pin=['Kings Avenue',1654,611,16,1962.19]
const acton:Pin=['Acton',-492,-868,22,1911]
const cairn:Pin=['Kurrajong Hill',144,1290,62]
const atlas:Record<string,Pin[]>={
 site:[['Molonglo River',1142,-244,0],cairn,['Black Mountain',-2204,-2383,261]],
 design:[['City Hill',590,-1602,70],['Kurrajong Hill',144,1290,70],['Russell',2647,166,70]],
 suburbs:[['Reid',1704,-1558,42],['Braddon',1393,-2273,39],['City Hill',590,-1602,40]],
 valley:[oneBank,crossing,acton,['Kingston',2255,2121,37]],
 racecourse:[['Acton racecourse',-935,-1030,6,1923,1960.1],['Sullivans Creek',-1312,-1016,7,1923,1960.1]],
 fill:[['Commonwealth Avenue',403,-389,16,1963.84],bridge,['West Basin',-951,-1006,7,1963.93]],
 valleys:[['Woden Valley',-2803,3915,115,1962],['Belconnen',-4740,-4400,140],['Black Mountain',-2204,-2383,261]],
 tuggeranong:[['Kambah',-6082,9818,116,1974],['Wanniassa',-3125,11158,140,1974]],
 gungahlin:[['Palmerston',-43,-11336,101,1990],['Nicholls',-1850,-12043,105,1992]],
 planting:[['Lake Burley Griffin',-3522,-332,7,1964.33],['Arboretum site',-4988,-1062,102,2003]],
 northbourne:[['Civic',641,-1939,33,1927],['Northbourne Avenue',1017,-4398,63,1927]]
}
export type Guide={text:string;left:number;top:number;alpha:number;length:number}
const p=new Vector3()
export function guidePins(camera:Camera,t:number,width:number,height:number,plan=true,strict=false,film=false):Guide[]{
 const i=eventIndex(t),e=events[i],pins=atlas[e.id]
 if(!pins||width<640||height<450)return []
 const design=e.id==='design'
 if(design&&!plan||strict&&['racecourse','tuggeranong','gungahlin','planting'].includes(e.id))return []
 const a=design?116.7:e.start,b=design?125.7:events[i+1]?.start??END
 const fade=smooth(.3,1.04,t-a)*smooth(.1,.62,b-t)
 if(fade<=0)return []
 const out:Guide[]=[],year=yearAt(t)
 const size=film?27:14
 const length=film?44:29
 for(const [name,x,z,h,start=-Infinity,until=Infinity] of pins){
  if(year<start||year>=until)continue
  p.set(x,h,z).project(camera)
  if(p.z<0||p.z>1)continue
  const left=width*(1+p.x)*.5,top=height*(1-p.y)*.5
  const padding=size*(name.length*.29+1.6)
  const m=Math.min(left-padding,width-left-padding,top-(film?153:155)-length,(film?height*.766:height-(design?141:201))-top)
  if(m<=0||out.some(pin=>Math.abs(pin.left-left)<padding+size*(pin.text.length*.29+1.5)&&Math.abs(pin.top-top)<length+2*size))continue
  out.push({text:name,left,top,alpha:smooth(0,size,m)*fade,length})
 }
 return out
}
