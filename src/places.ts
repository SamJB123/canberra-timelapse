import {pose,atDate,type Pose,TODAY} from './math'
import {embassyOnLawns,umbrellaDay} from './embassyTimeline'
import type {Source} from './library'
import districts from '../data/evidence/districts.json'
import {eventYear,getEvent} from './story'

export type Place={id:string;name:string;x:number;z:number;roof:number;view:Pose;since:number;until:number;event?:string;note?:string;refs:Source[];suburb?:boolean;priority:number;range:number}
type Spec=[string,string,number,number,number,number,number,number,number,number,number?,number?,string?,Source[]?,number?]
// Height is the label anchor above the local 550 m datum, independent of the lens target.
const central:Spec[]=[
 ['parliament','Parliament House',144,1291,149,1980.6,65,522,139,19,1,3000],
 ['old','Old Parliament House',629,654,42,1923.6,27,201,139,14,2,3000],
 ['memorial','Australian War Memorial',2444,-1729,73,1936.4,46,223,-33,16,2,3000],
 ['tower','Black Mountain Tower',-2204,-2383,442,1973,337,384,-82,8,1,3000],
 ['lake','Lake Burley Griffin',948,-180,7,1964.32,8,3165,141,31,1,3000,'The lake fills a connected series of basins across the Molonglo. Normal full supply is 555.93 m AHD. Compare 1958 with 1964 to follow the old bends.',['lake','dam','aerial']],
 ['river','Molonglo River',590,-660,1,0,0,2480,148,34,1,1964.32],
 ['railway','The Causeway railway bridge',2653,1144,9,1921.1,6,153,-43,16,4,1922.61],
 ['lennox','Lennox Crossing',107,-241,4,1911.4,2,109,142,16,4,1961.04,'A timber crossing linked the administrative settlement at Acton with the south bank. Construction began in 1911. Its alignment is read from 1958 photographs. The frame and removal date are estimates.',['bridgeStudy','sunken','frame']],
 ['scotts','Scott’s Crossing',1297,-167,5,1928.63,3,125,21,16,4,1961.7,'An earlier ford here was replaced around 1929 by a low bridge with a timber deck and concrete supports. The riverbank and road were altered during the lake works.',['bridgeStudy','frame']],
 ['old-crossing','Early Commonwealth Avenue bridges',423,-681,9,1915.7,5,208,24,17,4,1963.82,'The July 1922 flood damaged the first bridge. A new timber truss bridge opened in October 1924. More floods in 1925 prompted repairs and an extra span, ready in 1927. The three stages share the 1958 alignment.',['crossings','bridgeStudy','frame']],
 ['commonwealth','Commonwealth Avenue Bridge',403,-389,25,1961.5,15,498,45,16,3,3000],
 ['kings','Kings Avenue Bridge',1654,611,23,1960.27,14,478,24,20,3,3000],
 ['scrivener','Scrivener Dam',-4577,247,16,1960.6,2,469,131,19,2,3000],
 ['design','The Griffins’ plan',1096,-52,70,1912.396,41,5030,0,62,1,1913.098],
 ['naming','Kurrajong Hill',286,1140,55,0,55,384,-40,19,2,1980.6],
 ['foundation','Foundation Stones',333,1041,39,1988.2,36,125,135,13,6,3000,'The stones were laid in the 1913 ceremony and moved to this site in 1988.',['foundation']],
 ['assembly','First Legislative Assembly',875,-1476,35,1988,26,195,-66,22,4],
 ['city','City Hill',590,-1602,46,0,28,872,-8,24,3,3000,'One of the vertices of the central triangle. The hexagon of London Circuit surrounds the hill. Cypress and pine plantings date from the 1920s. The inner road, Vernon Circle, arrived in the 1960s. Torrey pines replaced the six groups of Monterey pines in 2019.',['competition','cityPark','vernon','centre51','centre58']],
 ['ainslie','Mount Ainslie',3350,-2901,297,0,53,4764,143,13,1,3000,'The mountain frames the northeastern end of the land axis. From its shoulder you can look back towards Capital Hill.',['competition','country']],
 ['civic','Sydney & Melbourne Buildings',641,-1939,33,1926,22,228,-9,16,4],
 ['jet','Memorial Jet',654,-506,158,1970.31,62,432,102,11,4],
 ['carillon','National Carillon',1740,250,58,1968.4,25,168,111,12,2],
 ['library','National Library',633,3,50,1964,25,232,-26,15,3],
 ['high-court','High Court of Australia',1191,290,59,1975.9,30,180,-56,13,3],
 ['gallery','National Gallery',1284,468,41,1973,22,285,104,22,3],
 ['museum','National Museum',-140,-397,47,1998.48,24,349,-57,17,2],
 ['hospital','Royal Canberra Hospital',-141,-423,51,1940,23,377,59,16,2,1997.53],
 ['embassy','Aboriginal Tent Embassy',701,526,26,umbrellaDay,19,47,23,9,1],
 ['parade','Anzac Parade',1969,-1106,27,1964.25,20,1273,-37,23,5],
 ['blundells','Blundells Cottage',1756,-380,16,1859.25,12,53,-82,11,2],
 ['johns','St John’s Church',1647,-957,46,1841,28,82,-46,13,2],
 ['duntroon','Duntroon House',3724,396,44,1833,35,115,-44,16,2],
 ['canberry','Canberry • Acton',-487,-891,26,1824,24,306,56,17,3,1885],
 ['westlake','Westlake settlement',-780,565,36,1924,25,545,47,26,4,1965],
 ['racecourse','Acton racecourse',-951,-1040,10,1921.5,12,855,25,34,4,1960.32,'Look for the track in the flats west of Acton. Its shape follows the 1958 aerial photography. The stand and individual fairways nearby are approximate. The race club moved north.',['racecourse','sunken','golf']],
 ['powerhouse','Kingston Powerhouse',1893,1705,34,1913.13,21,152,-31,16,3],
 ['tram','Alinga Street',661,-2056,24,2017.65,22,125,-19,12,3],
 ['stromlo','Mount Stromlo Observatory',-10390,2281,238,1952,223,116,-13,14,2],
 ['owl','Belconnen Owl',-4893.48,-5542.41,51.29,atDate(2011,5,12),47.3,13.2,8,-6,3],
 ['arboretum','National Arboretum',-4830,-1060,93,2004,82,311,108,14,2],
 ['molonglo-bridge','Molonglo River Bridge',-7560,-1369,-14,2024.16,-19,357,33,20,2],
 ['albert','Albert Hall',225,105,26,1927.44,17,109,9,11,5,3000,'Albert Hall opened in March 1928. The large public hall hosted concerts, balls and debates.',['albert']],
 ['canberra-hotel','Hotel Canberra',135,300,29,1922,18,286,166,23,5,3000,'One of the early accommodation buildings of the federal capital. A later wing reflects redevelopment in the 1980s.',['archives','acton']],
 ['anatomy','National Film and Sound Archive',-97,-1513,36,1929,29,165,-39,16,5,3000,'This Art Deco building was completed in 1930 for the Australian Institute of Anatomy and later became home to the National Film and Sound Archive.',['film']],
 ['yarralumla','Government House',-4087,465,32,1830,21,145,146,14,3,3000,'In 1891 the earlier homestead gave way to the double-gabled house. The Governor-General took up residence here in 1927.',['government']],
 ['lanyon','Lanyon Homestead',-4927,21444,36,1835,32,142,-98,16,3,3000,'Station buildings, a homestead and workers’ cottages tell the story of a pastoral property on the Murrumbidgee. Convict labour shaped this landscape.',['lanyon']],
 ['russell','Australian–American Memorial',2647,166,107,1953,69,194,-71,13,4,3000,'The memorial at Russell, built in 1953–54, is topped by a stylised eagle. Its position marks another vertex of the triangle.',['russell']],
 ['regatta','Regatta Point',817,-664,26,1962,22,219,23,13,4,3000,'The National Capital Exhibition opened here in 1963. The official inauguration of the lake followed on 17 October 1964.',['exhibition','works']],
 ['questacon','Questacon',796,227,35,1986,22,166,-23,18,5,3000,'The National Science and Technology Centre opened at this lakeside location in 1988.',['questacon']],
 ['portrait','National Portrait Gallery',1023,383,28,2006.7,20,153,-43,18,5,3000,'The permanent building opened in 2008, after the Gallery had exhibited in Old Parliament House.',['portrait']],
 ['station','Canberra Station',2385,2584,20,1913,18,155,-41,14,5,3000,'The line reached the Kingston area in 1914. A later passenger station is shown from the 1960s.',['archives','rail']],
 ['solar','The Stromlo campus',-10549,2454,226,1911,219,363,71,25,5,3000,'The Commonwealth Solar Observatory developed here in the 1920s. The campus grew into an important centre for astronomy.',['stromlo','dome']],
 ['woden','Woden Valley',-3523,5299,146,1962,64,3298,-63,24,4,3000,'Woden was the first of the new valley towns. The town centre at Phillip is marked by the tall silhouette of Lovett Tower.',['cities']],
 ['ginninderra','Lake Ginninderra',-4494,-7570,32,1974,30,3670,-19,58,3,3000,'The Ginninderra Drive embankment held back Ginninderra Creek in 1974. The old bend follows a 1968 aerial photograph. Another flight in March 1973 shows earthworks across both arms of the lake. Compare the creek with the modern peninsula. The water depths and filling sequence are estimates.',['urbanLakes','ginnCreek','ginnWorks','water']],
 ['lake-tuggeranong','Lake Tuggeranong',-5140,12440,24,1987,19,3260,73,58,3,3000,'Creeks met here before the town centre grew around the lake. The dam was built in 1987 to trap sediment before it reached the Murrumbidgee. Follow the old channels traced from ACT contour sheets. Water levels, filling and the valley floor are approximate.',['urbanLakes','tugCreek','tugSouth','tugNorth','urbanWaterways','water']]
]
export const places:Place[]=central.map(([id,name,x,z,roof,since,y,d,yaw,pitch,priority=3,until=3000,note,refs])=>{
 const e=getEvent(id)
 return {id,name,x,z,roof,since,until,priority,view:pose(x,z,y,d,yaw,pitch),event:e?.id,refs:refs??e?.refs??[],note:note??e?.note,range:Math.max(15,Math.min(172,d*.26))}
})
export const suburbs:Place[]=districts.map(r=>({
 id:'district-'+r.name.toLowerCase().replace(/[^a-z]/g,''),name:r.name,x:r.x,z:r.z,roof:0,since:0,until:3000,view:pose(r.x,r.z,0,2560,18,34),priority:8,suburb:true,range:0,
 note:'The approximate growth window used here is '+r.start+'–'+r.end+'. It describes a neighbourhood. Development can precede or follow the window. From 1985 to 2015 satellite observations refine some dates.',refs:['wsf','imagery']
}))
export const allPlaces=[...places,...suburbs].sort((a,b)=>a.name.localeCompare(b.name))
export const findPlace=(id:string)=>allPlaces.find(p=>p.id===id)
export function visibleAt(p:Place,y:number){
 if(p.id==='old-crossing'&&((y>=1922.64&&y<1923.56)||(y>=1925.44&&y<1926.02)))return false
 if(p.id==='embassy')return embassyOnLawns(y)
 return y>=p.since&&y<p.until
}
export function visitYear(p:Place){
 const e=p.event&&getEvent(p.event)
 return e?eventYear(e):Math.min(TODAY,p.since+7.35)
}
export function normal(s:string){return s.toLocaleLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')}


// When a historical object disappears, the chosen comparison can retain
// its old camera even though the object is no longer available in search.
export const comparisons:Record<string,[number,number]>={
 ginninderra:[1968.78,TODAY],'lake-tuggeranong':[1969.112,TODAY],lake:[1958.36,1964.84],
 river:[1800,TODAY],scrivener:[1958.36,1964.38],kings:[1958.36,1964.55],
 commonwealth:[1958.36,1964.55],'old-crossing':[1958.36,1964.55],lennox:[1958.36,TODAY],
 scotts:[1958.36,TODAY],racecourse:[1958.36,1964.62],westlake:[1958.36,TODAY],
 parliament:[1964.12,atDate(1988,5,9)],old:[1922,atDate(1927,5,9)],
 museum:[1996,2001.46],hospital:[1996,2001.46],memorial:[atDate(1941,11,11),atDate(1993,11,11)],
 tower:[1972,1980.5],owl:[2010.6,atDate(2011,5,12)],arboretum:[2004,TODAY],
 railway:[atDate(1922,7,26),atDate(1922,7,28)],tram:[2015,2020],ainslie:[1800,TODAY],johns:[1846,1880],
 assembly:[1989.36,TODAY],city:[1910,TODAY],parade:[1958,TODAY],civic:[1926.8,TODAY],stromlo:[2002,2004],woden:[1958,TODAY],
 'molonglo-bridge':[2023,TODAY],embassy:[1971,atDate(1972,1,26)+.002]
}
