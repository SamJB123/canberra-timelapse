import fs from 'node:fs'
import { events } from '../src/story'
import { chapters,chapterIndex,toSeconds,clock } from '../src/time'
import { sources,type Source } from '../src/library'
import summary from '../data/evidence/building-summary.json'
import cover from '../data/evidence/coverage.json'
import section from '../data/evidence/section.json'
import overlay from '../data/evidence/footprint-check.json'
import roofs from '../data/evidence/roofs.json'
import roads from '../data/evidence/paving.json'
import streets from '../data/evidence/streetscape.json'
import points from '../data/evidence/elevation.json'
import stereo from '../data/evidence/stereo.json'
import bridge from '../data/evidence/bridge.json'
import grid from '../data/evidence/grid.json'
import river from '../data/evidence/river-checks.json'
import chronology from '../data/evidence/chronology.json'
import materials from '../data/evidence/materials.json'
import {writeFileSync} from 'node:fs'
const num=(n:number)=>n.toLocaleString('en-AU')
const esc=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const two=(i:number)=>String(i).padStart(2,'0')
const source=(k:Source)=>`<a href="${esc(sources[k][1])}" rel="noopener noreferrer">${esc(sources[k][0])}</a>`
const refs=(keys:readonly Source[])=>`<ul class="refs">${keys.map(k=>`<li>${source(k)}</li>`).join('')}</ul>`
const start=(title:string)=>`<!doctype html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#132f31"><title>${esc(title)} · Canberra through time</title><link rel="icon" type="image/svg+xml" href="/mark.svg"><link rel="stylesheet" href="/reader.css"></head>
<body><header id="top"><nav><a class="word" href="/"><img alt="" src="/mark.svg">Canberra <i>through time</i></a><a href="/transcript.html">Timeline</a><a href="/evidence.html">Sources</a></nav></header>
<main><div class="kicker">A 3D history &nbsp; / &nbsp; December 2026</div><h1>${title}</h1>`
const end=`</main><footer><div><a href="/">Open the 3D tour ↗</a><a href="#top">Back to top ↑</a></div></footer></body></html>`
function contents(items:[string,string][]){
 return `<nav class="index" aria-label="On this page">${items.map(([id,title],i)=>`<a href="#${id}"><b>${two(i+1)}</b>${esc(title)}</a>`).join('')}</nav>`
}
const plates=[
  [21.5,'The Molonglo winds through grassland and open woodland before colonisation.'],
  [70.4,'Duntroon House, outbuildings, sheep and fenced pastures in the 1830s.'],
  [133,'The crowd facing the foundation stones on Kurrajong Hill in 1913.'],
  [182.56,'The 1927 opening ceremony outside the provisional Parliament House.'],
  [262,'Lake Burley Griffin spreading across the old floodplain in April 1964.'],
  [311.54,'The July 1972 march to the Aboriginal Tent Embassy on the lawns opposite Parliament House.'],
  [463,'Balloons floating above the Parliamentary Triangle in March 2026.'],
] as const
function plate(i:number){
 const [time,caption]=plates[i]
 return `<figure class="chapterView"><a href="/#t=${time}&amp;cut=long" aria-label="Open scene in the tour. ${esc(caption)}"><img src="/chapters/${i}.jpg" alt="${esc(caption)}" width="1056" height="594" loading="${i?'lazy':'eager'}"></a><figcaption>${esc(caption)} <a href="/#t=${time}&amp;cut=long">Explore this scene ↗</a></figcaption></figure>`
}
const timeline=start('The story of Canberra')+`<p class="lead">Follow the changing river, buildings and streets across seven chapters. Each time opens that moment in the 3D tour.</p>
<p>The two tours share these captions. The illustrations are views from the reconstruction. The soundtracks are instrumental. The first time is for the 13:20 feature and the second for the 8:00 short cut. Open a note for context and primary references.</p>
${contents(chapters.map(([,label],i)=>['chapter-'+i,label]))}
${chapters.map(([,title,era],i)=>`<section id="chapter-${i}"><div class="kicker">Chapter ${two(i+1)} &nbsp; / &nbsp; ${era}</div><h2>${esc(title)}</h2>${plate(i)}
${events.filter(e=>chapterIndex(e.start)===i).map(e=>`<article id="${e.id}">
<div class="stamps">${(['long','tour'] as const).map((edition,k)=>`<a href="/#t=${e.focus}&amp;cut=${edition}"><small>${k?'SHORT':'FEATURE'}</small>${clock(toSeconds(e.start,edition))} ↗</a>`).join('')}</div>
<div class="entry"><div class="stamp">${esc(e.stamp)}</div><h3>${esc(e.title)}</h3><p>${esc(e.caption)}</p><details><summary>Notes and sources</summary><p>${esc(e.note)}</p>${refs(e.refs)}</details></div></article>`).join('')}</section>`).join('')}
<section><h2>Closing credits</h2><p>Historical reconstruction with estimates of landscapes, dates and buildings. Music by Geoff Knorr from <i>Sid Meier’s Civilization VI</i>. See the <a href="/evidence.html#credits">data credits and terms</a>.</p></section>`+end
writeFileSync('public/transcript.html',timeline)

function coverageChart(){
 const n=cover.bins.length
 const palette=['#b7d9c3','#74b899','#398e7b','#205a55','#ce7737']
 const d=palette.map(()=>'')
 cover.bins.forEach((row,i)=>row.forEach((v,j)=>{
  if(v)d[v<5?0:v<15?1:v<25?2:v<40?3:4]+=`M${j},${i}h1v1h-1z`
 }))
 const labels=[['Gungahlin',101,51],['Belconnen',80,79],['City',116,99],['Weston Creek',65,138],['Woden',92,141],['Tuggeranong',82,175]] as const
 return `<figure class="map"><svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Building coverage in a 44 kilometre square reaching from Gungahlin to Tuggeranong">
 <defs><pattern id="cell" width="25" height="25" x="10" y="10" patternUnits="userSpaceOnUse"><path d="M0 25V0H25" fill="none" stroke="#acc5b7" stroke-width=".36"/></pattern></defs>
 <rect width="100%" height="100%" fill="#ecf0e6"/><rect width="100%" height="100%" fill="url(#cell)"/>
 ${d.map((v,i)=>`<path d="${v}" fill="${palette[i]}" shape-rendering="crispEdges"/>`).join('')}
 <g font-size="5.2" paint-order="stroke" stroke="#f3f6ea" stroke-width="1.72" stroke-linejoin="round" fill="#173534" text-anchor="middle" font-weight="650">
 ${labels.map(([text,x,y])=>`<text x="${x}" y="${y}">${text}</text>`).join('')}</g>
 <path d="M10 200v2h25v-2M195 28V10l-2 6 2-2 2 2-2-6" fill="none" stroke="#183d3e" stroke-width=".75"/>
 <g fill="#183d3e" font-size="5"><text x="10" y="197">5 km</text><text x="193" y="35">N</text></g></svg>
 <div class="legend">${['1–4','5–14','15–24','25–39','40+'].map((label,i)=>`<span style="--swatch:${palette[i]}">${label}</span>`).join('')}</div>
 <figcaption>Ordinary building polygons per 200 m square, counted by the centre of each outline’s bounding box. The custom landmark models are separate. Blank cells can be open country, water or gaps in coverage.</figcaption></figure>`
}
function transect(){
 const x=(v:number)=>64+(v+1000)*.47,y=(h:number)=>215-(h-540)*6.25
 const values=(k:number)=>section.map(row=>`${x(row[0]).toFixed(2)},${y(row[k]).toFixed(2)}`).join(' ')
 const wet=section.filter(row=>row[3])
 const water=wet.map(r=>`M${x(r[0])} ${y(555.93).toFixed(2)}V${y(r[2]).toFixed(2)}`).join('')
 return `<figure class="section"><svg viewBox="0 0 758 250" role="img" aria-label="A north to south section showing the older valley and the excavated lake bed, with heights in metres">
 ${[545,550,555,560,565,570].map(h=>`<text x="12" font-size="15" y="${y(h)+5}">${h}</text><path d="M64 ${y(h)}H722" stroke="#d6d9cd"/>`).join('')}
 <path d="${water}" stroke="#74b0c8" stroke-width="2.1"/>
 <polyline points="${values(1)}" stroke="#a35326" stroke-width="2.9" fill="none" stroke-dasharray="6 4"/>
 <polyline points="${values(2)}" stroke="#15554d" stroke-width="2.6" fill="none"/>
 <g fill="#183d3e" font-size="15"><text x="64" y="235">North</text><text x="722" y="235" text-anchor="end">South</text><text x="386" y="235" text-anchor="middle">1.4 km across the central basin</text></g></svg>
 <div class="legend"><span style="--swatch:#a35326">1958 land</span><span style="--swatch:#15554d">Shaped bed</span><span style="--swatch:#74b0c8">Water at 555.93 m</span></div>
 <figcaption>Estimated levels 432 m east of the model origin, in metres above Australian Height Datum. Height is exaggerated about thirteen times in this diagram. The 3D scene uses true scale.</figcaption></figure>`
}


const sections:[string,string][]=[['country','Country and time'],['scope','The mapped city'],['valley','River and lake'],['survey','Accuracy checks'],['credits','Credits and data'],['register','Source register']]
const formats=([label,n,median,rmse]:[string,number,string,number])=>`<tr><th scope="row">${label}</th><td>${num(n)}</td><td>${median}</td><td>${rmse.toFixed(3)} m</td></tr>`
const rows:[string,number,string,number][]=[
 ['Heights on gentle slopes',points.gentle.n,points.gentle.median.toFixed(2)+' m',points.gentle.rmse],
 ['Central height checks',points.central.n,points.central.median.toFixed(2)+' m',points.central.rmse],
 ['Older map grid, horizontal',grid.test.n,grid.test.median.toFixed(2)+' m',grid.test.rmse],
 ['1958 photo alignment, horizontal',stereo.roadBlocks.test.n,stereo.roadBlocks.test.median.toFixed(2)+' m',stereo.roadBlocks.test.rmse],
 ['Commonwealth Avenue deck height',bridge.heldOut,'—',bridge.rmseMetres]
]
const credit=`produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.`
const rights=`<p>The outer terrain was ${credit} The licensor and Copernicus programme partners give no warranty for the data or their use. See the <a href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM">elevation model terms</a>.</p>`
const evidence=start('How the city was built')+`<p class="lead">A reconstruction of Canberra at true vertical scale. The evidence is strongest for the modern landscape. The further back the camera travels, the more we have to infer.</p>${contents(sections)}
<section id="country"><div class="kicker">01 &nbsp; / &nbsp; Interpretation</div><h2>Country and time</h2>
<p>We acknowledge the Ngunnawal people as traditional custodians and recognise other people and families with traditional connections to the ACT and region. These connections continue today.</p>
<p>The opening follows the river before colonisation. A changing landscape cannot be reduced to a single “before” date. The film uses published material and an interpretation of the vegetation and landforms. It does not identify sensitive sites or attempt to reconstruct ceremonies. This is an independent project. No community or government endorsement is implied.</p>
${refs(['protocol','country','landscapes'])}
<h3>Reading a date</h3>
<p>A story date identifies the event. The model may show the construction leading up to it or the changes that followed. A day can last several seconds and decades can pass in a single flight. The closing date is 13 December 2026.</p>
<p>Open <b>Sources → Strict dates</b> in the 3D view to hide most features with estimated dates in earlier scenes. Undated modern paths, gardens and street trees do not appear at the beginning. Even with strict dates enabled, some stand-ins remain, including terrain, tree cover and the shape of buildings.</p>
<p><a href="/transcript.html">Read all ${events.length} story notes and their sources →</a></p></section>
<section id="scope"><div class="kicker">02 &nbsp; / &nbsp; Coverage</div><h2>The mapped city</h2>
<div class="columns"><div><p>The study follows central Canberra and the surrounding districts. The model includes ${num(summary.total)} ordinary building polygons, with separate models for landmarks and events. A polygon can represent part of a building.</p>
<p>Overture’s November 2026 outlines supply most buildings. ACT data fills some gaps. ${num(summary.heightField)} polygons have a height value in their source, which may be a machine estimate. Other heights depend on storeys or building type.</p>
<p>Of ${num(roofs.pitched-roofs.rejected)} rendered pitched roofs, most use a shape inferred from the outline. Only ${num(materials.roofShape)} records specify a roof shape. Façades, colours and fine details are largely interpretations.</p></div>${coverageChart()}</div>
<h3>Streets and neighbourhoods</h3>
<p>The road layer combines ${num(roads.act)} ACT centreline sections, ${num(roads.edges)} mapped edges and ${num(roads.osm)} additional road sections. Roads and paths are printed onto the terrain. Bridges use their own geometry. The three large crossings have different span arrangements. The 2024 diversion of Coppins Crossing Road follows recent mapping under the new Molonglo span.</p>
<p>Street and neighbourhood dates draw on suburb histories and DLR satellite observations for 1985–2015. The model uses modern outlines to show earlier development, so it can miss demolished buildings and past road alignments. The ${num(streets.paths)} community path sections and ${num(chronology['modern trees'].count)} later tree records are separate from the modelled woodland.</p>
${refs(['overture','actbuild','streets','edges','tree','wsf','diversion'])}</section>
<section id="valley"><div class="kicker">03 &nbsp; / &nbsp; Terrain</div><h2>River and lake</h2>
<p>ACT two-metre contours from 2020 underpin a six-metre grid in the central city and a 24-metre regional grid. The outer horizon comes from Copernicus. Horizontal positions use MGA2020 zone 55. Heights use AHD71 in the central survey area. The local origin is 693,000 m east and 6,092,000 m north. One world unit is one metre.</p>
<p>The former Molonglo and lower Jerrabomberra Creek follow the May 1958 aerial photographs. Where the photographs run out, mapped modern banks stand in. The oldest view is an interpretation of the river corridor. Some modern cuts and embankments remain visible in earlier periods.</p>
${transect()}
<p>Construction shapes the basin before the dam gates close in September 1963. Water then rises over connected four-metre cells, reaching the normal level of 555.93 m in April 1964. Depths, interim water levels and the bypass channel are estimates. The district lakes use separate historical creek corridors and estimated filling sequences.</p>
${refs(['terrain','contours','frame','dairy58','lake','dam','water','ginnCreek','tugCreek'])}</section>
<section id="survey"><div class="kicker">04 &nbsp; / &nbsp; Checks</div><h2>How close is the reconstruction?</h2>
<p>Each comparison measures one part of the model. A close match at a survey mark does not establish the accuracy of a whole scene. Root mean square error (RMSE) gives more weight to larger differences.</p>
<div class="scroll"><table><thead><tr><th>Comparison</th><th>Points</th><th>Median error</th><th>RMSE</th></tr></thead><tbody>${rows.map(formats).join('')}</tbody></table></div>
<p>The terrain comparison uses selected ACT survey marks. The grid and bridge checks use points withheld from fitting. The 1958 comparison uses held-out areas where modern and earlier features could be matched. The 95th percentile discrepancy there was ${stereo.roadBlocks.test.p95.toFixed(1)} m. Alignment is less certain in altered or poorly photographed areas.</p>
<p>Of ${num(overlay.all.n)} constructed or operational ACT footprint polygons at least 24 m² in area, ${num(overlay.all.aboveHalf)} had a best single match covering at least half the combined outline area in the Overture input. The median intersection divided by union was ${overlay.all.median.toFixed(3)}. There was no overlap for ${num(overlay.all.noOverlap)}. This comparison precedes gap filling. Dates, roof outlines, subdivisions and the coverage of the two sources differ. It is a check on agreement between maps.</p>
<p>All ${num(roads.witnesses)} sampled road centreline points fell within 14 cm of a pavement polygon in plan. The same centreline data informs construction, so this tests coverage only. The river data shared identical values along ${num(river.sharedEdges)} tile boundaries. These checks do not establish engineering grades or centimetre precision on screen.</p>
${refs(['controls','stromGrid','bridgeMaterials','bridgeDetails','aerial'])}
<h3>Suggest a correction</h3>
<p>Pause at the discrepancy, choose <b>Copy link to this view</b> and include the link, date, landmark and supporting record when contacting the project’s publisher. Historical photos with an archive reference or a map sheet are particularly helpful.</p></section>
<section id="credits"><div class="kicker">05 &nbsp; / &nbsp; Acknowledgements</div><h2>Credits and data</h2>
<p>ACT contours, survey control, water, divisions, historic aerial photography, building footprints, road networks, infrastructure and vegetation data from <a href="https://www.actmapi.act.gov.au/">ACTmapi</a> © Australian Capital Territory. Original 2020 LiDAR © Australian Capital Territory and Aerometrex. Modified for this reconstruction by reprojecting, sampling, simplifying, aligning and interpreting source data. The aerial photographs are reference material. No historical photograph is republished here.</p>
<p>The Anzac Parade median follows the mapped kerbs. Positions of the 14 pairs of raised beds and the pedestrian links were measured on <a href="https://tiles.arcgis.com/tiles/E5n4f1VY84i0xSjy/arcgis/rest/services/ACT_Aerial_Imagery_Current/MapServer">ACT aerial imagery</a> © Australian Capital Territory and MetroMap. Modern outlines approximate the 1965 layout. The 2011 date for the pedestrian links is an estimate.</p>
<p>Building and transport data include © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Overture Maps Foundation, Microsoft ML Buildings and an OSM extract from <a href="https://download.bbbike.org/osm/bbbike/Canberra/">BBBike</a>. The derived database elements are available under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License 1.0</a>. The <a href="/data-register.json">download register</a> lists individual data files and their roles. Separate rights apply to the music, code, source material and visual presentation.</p>
<p>World Settlement Footprint Evolution © DLR, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Settlement years were resampled and combined with neighbourhood histories.</p>
${rights}
<p>The social preview is an illustrative montage created with an image generator from three views of this project. The 3D scenes and timeline illustrations come from the reconstruction.</p>
<p>Music by Geoff Knorr. <i>Australia</i> from <i>Sid Meier’s Civilization VI (Original Game Soundtrack)</i>, in the Ancient, Medieval, Industrial and Atomic arrangements. The era names identify musical arrangements. They do not describe the history of the people or Country shown. Music remains the property of its respective rights holders.</p>
<p>Built with SolidJS and Three.js. DM Sans and Newsreader are used under the SIL Open Font License. See <a href="/type/dm-sans-license.txt">DM Sans</a> and <a href="/type/newsreader-license.txt">Newsreader</a>.</p>
${refs(['attribution','cc','osm','odbl','dem','wsf'])}</section>
<section id="register"><div class="kicker">06 &nbsp; / &nbsp; Further reading</div><h2>Source register</h2>
<p>Reference links open the original records, including some large PDFs and data downloads. The <a href="/transcript.html">timeline</a> groups the sources by story.</p>
<ul class="register">${(Object.keys(sources) as Source[]).sort((a,b)=>sources[a][0].localeCompare(sources[b][0])).map(k=>`<li id="src-${k}">${source(k)}</li>`).join('')}</ul></section>`+end
writeFileSync('public/evidence.html',evidence)
fs.writeFileSync('public/404.html',start('We couldn’t find that page')+`<p>Return to the <a href="/">interactive city</a> or <a href="/transcript.html">browse the timeline</a>.</p>`+end)

