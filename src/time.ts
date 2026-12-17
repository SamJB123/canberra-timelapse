import {travel} from './flight'
import {atDate as date,clamp,mix,smooth,pose as p,TODAY,VALVES,FULL,initial,type Pose} from './math'

export const END=480
export const LONG=800
export const START=1800 // Internal sentinel only. Displayed as an era until the 1820s.
export const chapters=[
 [0,'Country','Before colonisation'],[55,'The Limestone Plains','1820s'],[100,'A capital chosen','1908'],
 [155,'The first capital','1920s'],[205,'A river becomes a lake','1958'],
 [280,'A city of valleys','1965'],[375,'The living city','1990s']
] as const
export const cuts=chapters.map(v=>v[0])
export const chapterIndex=(t:number)=>Math.max(0,chapters.findLastIndex(c=>t>=c[0]))
export const tracks=['Ancient','Medieval','Industrial','Atomic'] as const
export type Edition='tour'|'long'
export const duration=(e:Edition)=>e==='tour'?END:LONG
const musicClock=[[0,0],[100,162],[194,363.5],[344,584.5],[480,800]]
export const trackIndex=(t:number)=>clamp(musicClock.findLastIndex(c=>t>=c[0]),0,3)
function mapKeys(rows:number[][],t:number,inverse=false){
 const k=inverse?1:0,h=1-k
 const j=clamp(rows.findLastIndex(v=>v[k]<=t),0,rows.length-2)
 const a=rows[j],b=rows[j+1]
 return mix(a[h],b[h],clamp((t-a[k])/(b[k]-a[k])))
}
export const toSeconds=(t:number,edition:Edition)=>edition==='long'?mapKeys(musicClock,t):clamp(t,0,END)
export const fromSeconds=(t:number,edition:Edition)=>edition==='long'?mapKeys(musicClock,t,true):clamp(t,0,END)
export function clock(t:number){t=Math.max(0,Math.floor(t+.0001));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
const naming=date(1913,3,12),old=date(1927,5,9),kings=date(1962,3,10),water=date(1964,10,17)
const tent=date(1972,1,26),dismissal=date(1975,11,11),open=date(1988,5,9),remembrance=date(1993,11,11)
const hospital=date(1997,7,13),fire=date(2003,1,18),apology=date(2008,2,13),party=date(2013,3,11)
export const OWL=date(2011,5,12)
const assembly=date(1989,5,11)
const tram=date(2019,4,20),festival=date(2026,3,14),walk=date(2026,12,5)
// Camera time and historical time are intentionally distinct. Short occurrences
// occupy several seconds. Every key is reversible, including on a leap day.
export const clockKeys=[
 [0,START],[55,1820],[58,1824],[64,1826.8],[67,1832],[72,1840],
 [77,date(1845,3,12)],[84,1858],[88,1860.5],[91,1863],[95,1870],[96.4,1877.07],[98.28,1878.94],[99.22,1883],[100,date(1908,10,8)],
 [106,1909.4],[112,1911.5],[114,date(1912,5,23)],[117,1912.6],[125,1912.83],
 [128,1913.13],[130,naming-.006],[131,naming],[139.5,naming+.0026],[140,1913.48],
 [143,1913.9],[149,1915.67],[155,1920.97],[156.6,date(1921,6,15)],[157.42,1922.47],[158.41,date(1922,7,27)],[160.18,date(1922,7,27)+.00258],[160.86,1922.63],[163,1924],
 [166,1925.6],[171,1926.39],[175,1926.72],[179,old-.04],[180,old],[187.45,old+.00255],
 [188,1929],[192,1932],[195,1936.8],[200,date(1941,11,11)],[202,date(1941,11,11)+.00258],[203,1946],[205,1958.27],
 [212,1959.09],[216,1960.13],[221,1960.7],[226,1961.4],[231,kings],[232.3,kings+.00258],[233,kings+.17],
 [237,1963.06],[241,VALVES],[242,VALVES+.00258],[244,VALVES+.06],[248,1963.874],[252,1964.03],[253,date(1964,3,18)],
 [255,date(1964,4,7)],[256.55,date(1964,4,10)],[262,date(1964,4,16)],[265,date(1964,4,21)],[267,FULL],[271,1964.62],[274,water],
 [279.67,water+.00187],[280,1965.22],[282,date(1965,4,25)],[287,1966.2],[292,date(1968,8,15)],[293.3,date(1968,8,15)+.0025],
 [296,1969.78],[298.5,date(1970,4,26)],[299.78,date(1970,4,26)+.00249],[302,date(1970,4,30)],[303,tent-.005],[304,tent],[307,tent+.00256],[309.12,1972.33],[309.68,date(1972,7,20)],
 [309.93,date(1972,7,29)],[310.02,date(1972,7,30)],[313.39,date(1972,7,30)+.0023],[313.6,date(1972,7,31)],
 [314.1,date(1973,10,17)],[315.64,date(1975,2,13)],[316,1975.8],[317,dismissal],[321.6,dismissal+.0026],
 [325,1977.68],[329,1979.5],[333,date(1980,5,15)],[335,date(1980,5,26)],[337.8,date(1980,5,26)+.0024],[339,1980.58],
 [343,1981.76],[347,1982.85],[351,1983.22],[356,1985.16],[361,1987.45],
 [365,open-.046],[366,open],[370.62,open+.0026],[371,assembly-.001],[371.49,assembly],[374.81,assembly+.0026],[375,1991.63],[377.33,date(1992,3,17)],[378.81,1993.68],
 [379,remembrance-.00015],[380,remembrance],[382.76,remembrance+.00246],[383,1996.8],
 [385,hospital-.001],[386,hospital],[388.3,hospital+.00165],[390,hospital+.0025],[391,1998.24],
 [397,date(2001,3,11)],[399,date(2001,3,11)+.00256],[401,2002.72],[403,fire-.002],[404,fire],[407,fire+.003],[410,fire+.12],
 [414,2004.1],[417,2005.52],[422,2007.97],[423,apology-.0003],[424,apology],[429.48,apology+.0025],
 [430,2010.95],[431.52,OWL-.032],[433.02,OWL],[434.81,OWL+.00245],[435,2011.67],[438,date(2013,2,1)],[439,date(2013,2,1)+.00255],[440,party],[444.7,party+.00246],[446,2016.51],
 [449,tram-.002],[450,tram],[453,tram+.00255],[455,2020.41],[457,2024.73],[459,festival],
 [465,festival+.022],[466,2026.86],[468,walk-.0006],[469,walk],[472.75,walk+.00254],[473,walk+.004],[480,TODAY]
]
export const yearAt=(t:number)=>mapKeys(clockKeys,t)
export const timeAt=(y:number)=>mapKeys(clockKeys,y,true)
export function yearLabel(y:number){return y<1820?'Country':String(Math.min(2026,Math.floor(y+1e-9)))}
export const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export function calendar(year:number){
 const y=Math.floor(year+1e-9)
 const a=Date.UTC(y,0,1)
 const end=Date.UTC(y+1,0,1)
 const day=new Date(clamp(Math.round(mix(a,end,year-y)),a,end-1))
 return {day:day.getUTCDate(),month:day.getUTCMonth()+1,year:y}
}
export function fullDate(y:number){
 if(y<1820)return 'Before colonisation'
 const d=calendar(y)
 return d.day+' '+months[d.month-1]+' '+d.year
}
export function isoDate(y:number){
 if(y<1820)return 'country'
 const d=calendar(y)
 return d.year+'-'+String(d.month).padStart(2,'0')+'-'+String(d.day).padStart(2,'0')
}
export function parseDate(v:string){
 if(v==='country')return START
 if(!/^\d{4}(-\d\d-\d\d)?$/.test(v))return null
 const [y,m=1,d=1]=v.split('-').map(Number)
 const f=date(y,m,d)
 return y>=1820&&f<=TODAY&&(v.length===4||isoDate(f)===v)?f:null
}
export function motion(a:Pose,b:Pose,t:number):Pose{
 const spin=(((b.yaw-a.yaw+540)%360)+360)%360-180
 return p(mix(a.x,b.x,t),mix(a.z,b.z,t),mix(a.y,b.y,t),mix(a.range,b.range,t),a.yaw+spin*t,mix(a.pitch,b.pitch,t))
}
export type Shot={start:number;from:Pose;to:Pose}
function shot(start:number,from:Pose,to?:Pose):Shot{return {start,from,to:to??from}}
export const lakeView=p(630,-120,3,4350,147,34)
export const front=p(629,654,26,174,141,13)
export const terrace=p(144,1290,68,555,127,18)
export const vista=p(465,555,65,2300,-42,17)
export const broad=p(-1605,1058,81,27400,10,56)
export const shots=[
 shot(0,initial,p(742,129,0,4375,143,16)),
 shot(16,p(641,-563,-4,1890,74,27),p(195,-516,-2,1160,80,23)),
 shot(26,p(-3520,59,-2.1,169,-52,14),p(-3448,9,-2.9,89,-50,9.5)),
 shot(35,p(-2372,-221,6,1579,231,17),p(-2917,-291,8,1230,245,14)),
 shot(55,p(-487,-879,15,278,4,23),p(-499,-882,14,82,-17,13)),
 shot(66,p(3724,396,34,165,-91,17),p(3724,396,34,95,-65,12)),
 shot(73,p(1627,-964,24,121,-24,18),p(1647,-957,24,57,-42,13)),
 shot(84,p(1755,-380,13,80,-80,17),p(1755,-380,12,43,-84,11)),
 shot(95,p(1647,-957,32,119,-143,14),p(1647,-957,32,87,-123,12)),
 shot(100,initial,p(810,86,0,5815,143,24)),
 shot(113,p(1096,316,41,6140,0,55),p(1096,329,41,5700,0,51)),
 shot(128,p(286,1140,55,88,-37,18),p(286,1140,55,60,-26,13)),
 shot(140,p(1893,1705,21,168,-5,19),p(1893,1705,21,122,-19,12)),
 shot(155,p(2653,1144,6,207,-52,18),p(2653,1144,6,95,-43,8)),
 shot(161,p(-791,590,24,511,39,34),p(-816,497,18,245,37,24)),
 shot(167,p(631,-1940,22,225,-8,23),p(636,-1940,21,128,-2,11)),
 shot(174,p(642,635,25,229,117,19),p(646,630,26,161,136,13)),
 shot(188,p(1467,-1860,32,1669,68,38),p(1552,-1844,32,1342,78,33)),
 shot(195,p(2419,-1698,48,231,-13,23),p(2419,-1698,44,177,-36,14)),
 shot(205,lakeView),shot(211,p(-908,-985,13,827,33,41),p(-937,-967,9,755,42,38)),
 shot(216,p(905,-187,0,555,129,23),p(954,-158,2.3,41,142,10.5)),
 shot(225,p(1654,611,12,571,34,24),p(1654,611,12,505,42,19)),
 shot(233,p(-4577,247,1,440,131,26),p(-4577,247,2,284,143,16)),
 shot(244,p(403,-389,15,502,24,19),p(403,-389,15,421,46,16)),
 shot(251,lakeView),shot(269,p(954,-221,26,687,130,16),p(954,-221,31,568,125,9)),
 shot(274,p(966,-226,103,838,141,9)),
 shot(280,p(2013,-1171,22,1617,140,16),p(2051,-1244,23,1460,140,13)),
 shot(284,p(-3235,-225,100,8327,84,58),p(-3507,-310,105,7655,91,52)),
 shot(290,p(633,3,23,244,-19,16),p(633,3,23,202,-26,14)),
 shot(295,p(1740,250,25,193,72,13),p(1740,250,24,203,61,10)),
 shot(300,p(654,-506,76,957,67,12),p(654,-506,77,860,76,11)),
 shot(303,p(700.5,526.2,19,18,157,7),p(700.5,526.2,19,11.5,148,5)),
 shot(308,p(699,531,19,76,101,24),p(698,533,19,88,115,22)),
 shot(314,p(669,601,24.7,109,165,14),p(669,601,24,76,149,10)),
 shot(322,p(-5580,10323,104,4080,-142,38),p(-5390,10201,107,3371,-135,33)),
 shot(327,p(-2204,-2383,322,452,-73,6),p(-2204,-2383,331,382,-94,6)),
 shot(335,p(1173,316,27,251,-29,13),p(1186,296,28,164,-61,10)),
 shot(339,p(144,1290,56,549,85,26),p(163,1306,36,358,117,29)),
 shot(344,p(1284,468,21,324,103,23),p(1284,468,21,291,112,21)),
 shot(349,p(144,1290,55,530,95,29),p(143,1276,59,461,127,21)),
 shot(364,p(168,1255,67,527,137,17),p(192,1222,66,398,143,10)),
 shot(371,p(875,-1476,26,273,-119,31),p(875,-1476,24,207,-96,24)),
 shot(375,p(-300,-11367,94,3460,-15,34),p(-181,-11384,83,2920,-7,28)),
 shot(379,p(2444,-1729,47,240,-37,17),p(2444,-1729,47,231,-37,16)),
 shot(383,p(-140,-397,25,401,52,14)),shot(391,p(-140,-397,19,452,-56,21),p(-140,-397,23,359,-86,17)),
 shot(401,p(-10390,2281,223,135,23,12),p(-10390,2281,223,135,23,12)),
 shot(411,p(-8443,4120,106,2183,-84,26),p(-8179,4173,105,1636,-92,20)),
 shot(417,p(-5060,-775,59,2102,-158,24),p(-4952,-897,66,1796,-174,20)),
 shot(423,p(493,831,31,137,151,17),p(489,837,33,99,142.3,9.5)),
 shot(430,p(-4895.95,-5541.3,46.21,16.75,35,-3),p(-4896.06,-5542.94,47.29,12.94,-5,-6.25)),
 shot(435,p(-4830,-1059,83,522,-83,22),p(-4830,-1059,82,439,-75,21)),
 shot(440,p(974,-194,111,982,-49,8)),shot(445,p(944,-3611,60,2732,3,17),p(925,-3431,58,2431,0,16)),
 shot(449,p(694,-2272,23,149,-22,17),p(694,-2272,22,127,-15,13)),
 shot(456,p(841,313,75,1049,115,13),p(690,212,166,654,153,7)),
 shot(466,p(-7560,-1369,-18,406,25,24),p(-7560,-1369,-18,307,39,18)),
 shot(473,initial)
]
export const shotIndex=(t:number)=>Math.max(0,shots.findLastIndex(a=>a.start<=t))
export function viewAt(t:number,still=false):Pose{
 const i=shotIndex(t),a=shots[i]
 return still?motion(a.from,a.to,.5):travel(t,shots,i)
}
export const yearVelocity=(t:number)=>(yearAt(t+.06)-yearAt(t-.06))/.12
export function pace(t:number,edition:Edition){
 if(t<55)return 'Landscape study'
 const rate=yearVelocity(t)*(edition==='tour'?1:(.12/(toSeconds(t+.06,edition)-toSeconds(t-.06,edition))))
 if(rate<.0026)return 'Event detail'
 if(rate<.056)return Math.round(rate*365)+' days / sec'
 if(rate<.86)return Math.round(rate*12)+' months / sec'
 return (rate>=2?Math.round(rate):rate.toFixed(1))+' yr / sec'
}
