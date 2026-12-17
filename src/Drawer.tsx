import {For,Match,Show,Switch,createSignal,createMemo} from 'solid-js'
import {sources,type Source} from './library'
import {Icon} from './icons'
import type {Reader} from './App'
import {events,eventYear} from './story'
import {comparisons,allPlaces,visibleAt,normal,findPlace,places,type Place} from './places'
import {chapters,chapterIndex,clock,toSeconds,fullDate,parseDate,timeAt,tracks,trackIndex,isoDate} from './time'
import {TODAY,atDate,pose,initial} from './math'
import {broad,lakeView,terrace} from './time'
import summary from '../data/evidence/building-summary.json'
import streets from '../data/evidence/road-summary.json'
import roads from '../data/evidence/paving.json'
import roofs from '../data/evidence/roofs.json'
import materials from '../data/evidence/materials.json'
const format=(num:number)=>num.toLocaleString('en-AU')
function Refs(p:{refs:readonly Source[]}){
 return <div class="references">
  <For each={p.refs}>{k=><a target="_blank" rel="noopener noreferrer" href={sources[k][1]}>{sources[k][0]}<Icon name="external" size={14}/></a>}</For>
 </div>
}
function Toggle(p:{label:string;help:string;on:boolean;action:()=>void}){
 return <button class="setting" role="switch" aria-checked={p.on?'true':'false'} onClick={()=>p.action()}>
  <span><b>{p.label}</b><small>{p.help}</small></span><i></i>
 </button>
}
function Heading(p:{over:string;text:string}){return <div class="heading"><small>{p.over}</small><h2 tabindex="-1">{p.text}</h2></div>}
export function Drawer(p:{read:Reader}){
 const s=p.read
 return <div class="panelZone">
  <button class="shield" tabindex="-1" aria-label="Dismiss" onClick={()=>s().open('')}></button>
  <aside role="dialog" aria-modal="true" aria-label="Atlas controls" class="drawer">
   <button class="dismiss" aria-label="Close panel" onClick={()=>s().open('')}><Icon name="close" size={22}/></button>
   <div class="sheet">
   <Switch>
    <Match when={s().panel==='index'}><Chapters read={s}/></Match>
    <Match when={s().panel==='search'}><Find read={s}/></Match>
    <Match when={s().panel==='date'}><DatePick read={s}/></Match>
    <Match when={s().panel==='settings'}><Settings read={s}/></Match>
    <Match when={s().panel==='music'}><Music read={s}/></Match>
    <Match when={s().panel==='evidence'}><Evidence read={s}/></Match>
    <Match when={s().panel==='help'}><Help read={s}/></Match>
    <Match when={s().panel==='building'}><Building read={s}/></Match>
    <Match when={s().panel==='place'}><Local read={s}/></Match>
    <Match when={s().panel==='event'}><Story read={s}/></Match>
    <Match when={s().panel==='share'}><Heading over="Bookmark" text="Link to this view"/><input type="text" class="text" readonly value={s().sharing} onFocus={e=>e.currentTarget.select()}/></Match>
   </Switch>
   </div>
  </aside>
 </div>
}
function Chapters(p:{read:Reader}){
 const s=p.read
 return <>
  <Heading over={'The tour  /  '+clock(s().length)} text="Chapters"/>
  <div class="bars">
   <button class="subtle" onClick={()=>s().open('search')}><Icon name="lens" size={16}/>Find a place</button>
   <a class="subtle" href="/transcript.html" target="_blank" rel="noopener">Transcript<Icon name="external" size={15}/></a>
  </div>
  <div class="toc">
   <For each={chapters}>{(ch,i)=><details open={s().landed?i()===0:i()===chapterIndex(s().time)}>
    <summary><span>{clock(toSeconds(ch[0],s().edition))}</span><strong>{ch[1]}</strong><Icon name="down" size={17}/></summary>
    <div>
     <button class="row startrow" onClick={()=>{s().open('');s().seek(ch[0],true);s().play()}}><Icon name="play" size={13} fill/>Play this chapter</button>
     <For each={events.filter(e=>chapterIndex(e.start)===i())}>{e=>
      <button class="row storyRow" onClick={()=>s().goEvent(e)}><span>{e.title}<small>{e.stamp}</small></span><Icon name="right" size={16}/></button>
     }</For>
    </div>
   </details>}</For>
  </div>
 </>
}
function Find(p:{read:Reader}){
 const s=p.read
 const [search,setSearch]=createSignal('')
 const hits=createMemo(()=>{
  const text=normal(search())
  if(!text)return places.filter(a=>a.priority<=3)
  return allPlaces.filter(a=>normal(a.name+' '+a.id).includes(text))
 })
 const stories=createMemo(()=>normal(search())?events.filter(a=>normal(a.title+a.stamp+' '+a.caption).includes(normal(search()))):[])
 const visit=(place:Place)=>s().jump(place,!place.suburb&&!visibleAt(place,s().year))
 return <>
  <Heading over="Explore" text="Find a place"/>
  <form onSubmit={e=>{e.preventDefault();if(hits()[0])visit(hits()[0]);else if(stories()[0])s().goEvent(stories()[0])}}>
   <input class="text search" autofocus aria-label="Search places and events" placeholder="Suburb, landmark or event" type="search" value={search()} onInput={e=>setSearch(e.currentTarget.value)}/>
  </form>
  <p class="minorCopy">Choosing a place outside the current era takes you to its historical view.</p>
  <Show when={search()===''}><h3>Views</h3>
   <div class="bars wrap">
   <For each={[[initial,'Land axis'],[lakeView,'The lake'],[terrace,'Parliament'],[broad,'All Canberra']] as const}>{v=><button class="subtle" onClick={()=>{s().explore();s().fly(v[0])}}>{v[1]}</button>}</For>
   </div>
   <h3>Then &amp; now</h3>
   <div class="bars wrap">
    <For each={['lake','ginninderra','lake-tuggeranong','parliament','memorial','owl']}>{id=>{
     const place=findPlace(id)!
     return <button class="subtle" onClick={()=>s().comparePlace(place)}><Icon name="compare" size={14}/>{place.name}</button>
    }}</For>
   </div>
  </Show>
  <Show when={stories().length>0}>
   <h3>Events</h3>
   <For each={stories().slice(0,6)}>{e=><button class="row" onClick={()=>s().goEvent(e)}><span>{e.title}<small>{e.stamp}</small></span><Icon name="right" size={16}/></button>}</For>
  </Show>
  <h3>{search()?'Places':'Landmarks'}</h3>
  <For each={hits()} fallback={<p>No matching place. Try a suburb or a shorter name.</p>}>{place=><button class="row" onClick={()=>visit(place)}>
   <span>{place.name}<small>{place.suburb?'District or suburb':place.since>0?'From '+Math.floor(place.since):'Landscape'}</small></span><Icon name="pin" size={17}/>
  </button>}</For>
 </>
}
function DatePick(p:{read:Reader}){
 const s=p.read
 const [error,setError]=createSignal(false)
 // Only seed the native editor once. Background tile renders notify the
 // rest of the UI while someone may still be typing a day or month.
 const initialDate=s().sourceView<1820?'':isoDate(s().sourceView)
 let input!:HTMLInputElement
 const go=()=>{
  const v=parseDate(input.value)
  if(v===null)setError(true);else s().setDate(v)
 }
 return <>
  <Heading over={s().comparing?(s().panelDate==='other'?'Left view':'Right view'):'Historical time'} text="Choose a date"/>
  <p class="majorCopy">{fullDate(s().sourceView)}</p>
  <form class="calendar" onSubmit={e=>{e.preventDefault();go()}}>
   <label for="calendar-day">Day, month and year</label>
   <div class="bars"><input type="date" id="calendar-day" aria-label="Historical date" min="1820-01-01" max="2026-12-13" class="text" ref={el=>{input=el;el.defaultValue=initialDate}}/><button type="submit" class="primary">Go</button></div>
  </form>
  <Show when={error()}><p role="alert">Choose a date from 1820 to 13 December 2026.</p></Show>
  <div class="bars wrap"><button class="subtle" onClick={()=>s().setDate(1800)}>Before colonisation</button><button class="subtle" onClick={()=>s().setDate(TODAY)}>Today</button></div>
  <p class="minorCopy">The date moves continuously. Many building and road dates are estimates. For fixed-camera changes, enter Explore or Compare before choosing a date.</p>
  <h3>Moments</h3>
  <For each={events.filter(e=>e.focus>=55&&['duntroon','design','naming','old','valley','kings','scrivener','fill','sailing','embassy','dismissal','parliament','museum','apology','tram','balloon','molonglo-bridge'].includes(e.id))}>{e=>
   <button class="row" onClick={()=>s().setDate(eventYear(e))}><span>{e.title}<small>{e.stamp}</small></span><Icon name="right" size={16}/></button>
  }</For>
 </>
}
function Settings(p:{read:Reader}){
 const s=p.read
 return <>
  <Heading over="Viewing options" text="Settings"/>
  <button class="row" onClick={()=>s().open('music')}><Icon name="sound"/><span>{s().readyAudio?'Tour length & music':'Tour length'}<small>{clock(s().length)} · {s().readyAudio?(s().muted?'Music muted':'Geoff Knorr'):'Silent edition'}</small></span><Icon name="right" size={16}/></button>
  <button class="row" onClick={()=>s().open('help')}><Icon name="help"/><span>Controls and shortcuts</span><Icon name="right" size={16}/></button>
  <h3>Layers</h3>
  <Toggle label="Place names" help="Show place names on aerial tour views and label nearby landmarks when exploring." on={s().showLabels} action={()=>{s().showLabels=!s().showLabels;s().update()}}/>
  <Toggle label="Strict dates" help="Hide estimated streets, buildings, paths and plantings in historical scenes. Neither view puts them on Country before settlement." on={s().strict} action={()=>{s().strict=!s().strict;s().update()}}/>
  <Toggle label="Griffin diagram" help="Show the proposed geometry during the 1912 chapter." on={s().plan} action={()=>{s().plan=!s().plan;s().update()}}/>
  <h3>Motion and detail</h3>
  <Toggle label="Reduced motion" help="Use fixed shots, instant viewpoint changes and still ambient effects." on={s().reduce} action={()=>{s().reduce=!s().reduce;if(s().mode==='guided')s().follow(s().playing);s().update()}}/>
  <div class="segments">
   <For each={['low','auto','high'] as const}>{v=><button aria-pressed={s().quality===v?'true':'false'} onClick={()=>{s().quality=v;s().resize()}}>{v==='auto'?'Automatic':v==='low'?'Faster':'Detailed'}</button>}</For>
  </div>
  <p class="minorCopy">Rendering with {s().backend}{s().frameRate>0?' · '+Math.round(s().frameRate)+' fps':''}. Detail changes drawing distance and pixel density.</p>
  <button class="row" onClick={()=>s().open('evidence')}><Icon name="library"/><span>Sources and accuracy</span><Icon name="right" size={16}/></button>
  <button class="row" onClick={()=>s().toggleUI()}><Icon name="hidden"/><span>Hide controls<small>Press H or tap the view to return</small></span></button>
 </>
}
function Music(p:{read:Reader}){
 const s=p.read
 return <>
  <Heading over="Playback" text="Choose your tour"/>
  <div class="choose">
   <For each={['long','tour'] as const}>{edition=>
    <button aria-pressed={s().edition===edition?'true':'false'} onClick={()=>s().chooseEdition(edition)}>
     <span>{edition==='tour'?'8:00':'13:20'}</span>
     <div><b>{edition==='tour'?'Short cut':'Feature film'}</b><small>{edition==='tour'?'A quicker tour through all seven chapters.':'The full journey with all four Australia themes.'}</small></div>
     <Show when={s().edition===edition}><Icon name="check"/></Show>
    </button>
   }</For>
  </div>
  <button class="primary wide" onClick={()=>{s().open('');if(!s().playing)s().play()}}><Icon name="play" fill size={16}/>{s().landed||s().time>=480?'Play tour':'Continue tour'}</button>
  <Show when={s().readyAudio} fallback={<p>This edition runs without recorded music. Both lengths are available.</p>}>
   <h3>Soundtrack</h3>
   <p class="majorCopy">Australia <i>by Geoff Knorr</i></p><p class="minorCopy">Sid Meier’s Civilization VI (Original Game Soundtrack). Era titles belong to the music.</p>
   <div class="volume"><button aria-label="Toggle music" onClick={()=>s().mute()}><Icon name={s().muted?'mute':'audio'}/></button><input type="range" min="0" max="1" step=".01" aria-label="Music volume" value={s().muted?0:s().volume} onInput={e=>s().setVolume(Number(e.currentTarget.value))}/></div>
   <For each={tracks}>{(name,i)=>
    <button class="row song" onClick={()=>{s().open('');s().seek([0,100,194,344][i()],true);s().play()}}>
     <span>{clock(toSeconds([0,100,194,344][i()],s().edition))}</span> The {name} Era <Icon name="play" size={14}/>
    </button>
   }</For>
  </Show>
 </>
}
function Story(p:{read:Reader}){
 const s=p.read,e=()=>s().selectedEvent??s().event
 return <>
  <Heading over={e().stamp} text={e().title}/><p class="majorCopy">{e().caption}</p>
  <p>{e().note}</p>
  <div class="bars wrap">
   <button class="primary" onClick={()=>{s().goEvent(e());s().play()}}><Icon name="play" size={16} fill/>Continue</button>
   <button class="subtle" onClick={()=>s().explore()}><Icon name="orbit"/>Explore here</button>
  </div>
  <h3>Sources</h3><Refs refs={e().refs}/>
  <button class="row" onClick={()=>s().open('index')}>Browse chapters<Icon name="chapters"/></button>
  <button class="row" onClick={()=>s().copy()}>Copy link to this view<Icon name="link"/></button>
 </>
}
function Local(p:{read:Reader}){
 const s=p.read,item=()=>s().selected!
 const dateLabel=()=>item().suburb?'Suburb or district':!item().since?'Landscape':item().since<1820?'Country':'From '+Math.floor(item().since)
 return <>
  <Heading over={dateLabel()} text={item().name}/>
  <p>{item().note}</p>
  <Show when={!visibleAt(item(),s().year)}><p class="minorCopy">This place is outside its modelled period in the current view.</p></Show>
  <div class="bars wrap">
   <button class="primary" onClick={()=>s().jump(item(),!visibleAt(item(),s().year),false)}><Icon name="orbit"/>Focus here</button>
   <Show when={item().event}><button class="subtle" onClick={()=>{const e=events.find(a=>a.id===item().event);if(e)s().goEvent(e)}}>Story moment <Icon name="arrow"/></button></Show>
  </div>
  <Show when={comparisons[item().id]}>{range=>
   <button class="row" onClick={()=>s().comparePlace(item())}>Compare {range()[0]<1820?'Country':Math.floor(range()[0])} and {Math.floor(range()[1])}<Icon name="compare"/></button>
  }</Show>
  <h3>Evidence</h3>
  <p class="minorCopy">The point marks the mapped vicinity. Materials, construction progress, furniture and surrounding development are approximate.</p>
  <Refs refs={item().refs}/>
  <button class="row" onClick={()=>s().copy()}>Copy link to this view<Icon name="link"/></button>
  <button class="row" onClick={()=>s().open('search')}>Find another place<Icon name="lens"/></button>
 </>
}
function Building(p:{read:Reader}){
 const s=p.read,b=()=>s().building!,kind=()=>(b().flags>>>1)&3
 return <>
  <Heading over="Mapped structure" text={s().world.city.index.names[b().nameID]||'Building footprint'}/>
  <p class="majorCopy">Approx. {b().height.toFixed(1)} m tall</p>
  <p>{kind()===1?'A height is supplied in the source data and may be a machine estimate.':kind()===2?'Height is calculated from a mapped storey count.':'Height is inferred from building class and area.'} The roof form and material are approximate.</p>
  <h3>Estimated appearance</h3>
  <p class="majorCopy">Around {Math.floor(b().year)}</p>
  <p>{b().flags&8?'A 30-metre satellite settlement observation informs the neighbourhood date.':'A neighbourhood growth window informs this date.'} The model estimates when this building first appears. An older building may have occupied the same land.</p>
  <p class="minorCopy">{b().flags&16?'ACTmapi building footprint':b().flags&128?'Overture building part':'Overture building footprint'} · {b().id}</p>
  <p class="minorCopy">MGA2020 zone 55 · {Math.round(693000+b().x)} E · {Math.round(6092000-b().z)} N</p>
  <div class="bars wrap">
   <button class="primary" onClick={()=>{s().explore();s().fly(pose(b().x,b().z,b().y-b().height*.42,Math.max(110,b().radius*3,b().height*2.2),s().pose.yaw,37))}}>Focus here</button>
   <button class="subtle" onClick={()=>s().copy()}>Copy link <Icon name="link"/></button>
  </div>
  <h3>Sources</h3><Refs refs={[b().flags&16?'actbuild':'overture',...(b().flags&16?[]:['osm' as Source]),...(b().flags&8?['wsf' as Source]:[])]}/>
 </>
}


function Evidence(p:{read:Reader}){
 const s=p.read
 return <>
  <Heading over="13 December 2026" text="Sources &amp; accuracy"/>
  <p class="majorCopy">A reconstruction at the scale of a city.</p>
  <p>We acknowledge the Ngunnawal people as traditional custodians and recognise other people and families with traditional connections to the ACT and region.</p>
  <p>Public accounts inform the opening. There has been no community review. The scene leaves cultural sites and specific activities unplaced.</p>
  <Refs refs={['protocol','country','landscapes']}/>
  <Toggle label="Strict dates" help="Suppress most historical date estimates. The surfaces and landmark shapes remain interpretive." on={s().strict} action={()=>{s().strict=!s().strict;s().update()}}/>
  <h3>Terrain and water</h3>
  <p>Ground heights are interpolated from 2020 ACT two-metre contours. The grid spacing is six metres in central Canberra and 24 metres across the region. The outer horizon uses Copernicus DEM. Scale is 1:1 vertically.</p>
  <p>May 1958 photographs guide the former river, including the bend at Dairy Flat and the lower part of Jerrabomberra Creek. Beyond the photographs, mapped banks stand in for earlier ones. Heights, seasonal flows and the path of the construction channel are estimates. Some present-day earthworks remain visible in earlier landscapes.</p>
  <Refs refs={['aerial','frame','lake','water','terrain','dem']}/>
  <p>For Lakes Ginninderra and Tuggeranong, photographs and old contour maps guide the creek corridors. The model estimates the bed and when water reached each part of the shoreline.</p>
  <Refs refs={['urbanLakes','ginnCreek','tugCreek','urbanWaterways']}/>
  <h3>Buildings and streets</h3>
  <div class="totals"><b>{format(summary.total)}<small>Building polygons</small></b><b>{format(streets.crossSections)}<small>Road width samples</small></b></div>
  <p>November 2026 Overture Maps data supplies most outlines. ACT data fills some gaps. {format(summary.heightField)} polygons have supplied heights, including machine estimates. Others use storeys or typical dimensions. The city has {format(roofs.pitched-roofs.rejected)} modelled pitched roofs. Only {format(materials.roofShape)} building records specify a roof shape. Façade details, colours and roof pitches are mostly inferred.</p>
  <p>The streets follow {format(roads.act)} ACT centreline sections and {format(roads.edges)} road edges, with gaps filled from OpenStreetMap. Modern footprints and streets stand in for much of the earlier city, timed by neighbourhood development and satellite observations. Deck heights, widths beyond the samples and some connecting roads are inferred.</p>
  <Refs refs={['overture','actbuild','streets','edges','decks','wsf']}/>
  <h3>Paths, gardens and trees</h3>
  <p>Both views start with modelled native vegetation. Mapped paths, formal gardens and tree plantings appear only as the city develops. When a date is missing, the model estimates a period from the surrounding development. Turn on Strict dates to hide these estimates in historical scenes.</p>
  <p>ACT 2020 crowns and street tree assets inform the modern pattern. Earlier woodland, growth, planting dates, fire losses and regrowth are representative.</p>
  <Refs refs={['tree','asset','vegetation']}/>
  <h3>About this edition</h3>
  <p>Individual chapters cite their historical sources. View the full notes for the data register, coverage map, measured checks and how to suggest a correction.</p>
  <div class="bars wrap"><a class="subtle" target="_blank" rel="noopener" href="/evidence.html">Methods &amp; credits <Icon name="external" size={15}/></a><a class="subtle" target="_blank" rel="noopener" href="/transcript.html">Transcript <Icon name="external" size={15}/></a></div>
  <p class="minorCopy">Modified ACT spatial datasets from <a href="https://www.actmapi.act.gov.au/" target="_blank" rel="noopener">ACTmapi</a> © Australian Capital Territory. Original LiDAR © Australian Capital Territory and Aerometrex. Overture Maps Foundation, Microsoft and © OpenStreetMap contributors. DLR World Settlement Footprint Evolution. Modified Copernicus DEM. Data are subject to their respective terms. No warranty of accuracy.</p>
  <Refs refs={['attribution','cc','osm','odbl']}/>
 </>
}
function Help(p:{read:Reader}){
 const s=p.read
 return <>
  <Heading over="Explore the model" text="Controls"/>
  <p>Moving the camera pauses the film. Scrub through time at a fixed view, or choose Rejoin tour to return to the film’s camera.</p>
  <div class="shortcuts"><For each={[
   ['Drag','Orbit and tilt'],['Shift + drag','Pan across the map'],['Two fingers','Pan and pinch to zoom'],['Scroll / + −','Zoom in or out'],['Click or tap','Inspect a building'],['Space','Play or pause'],['←  →','Seek three seconds'],['[  ]','Previous or next event'],['W A S D','Pan the view'],['Q E / R V','Rotate / tilt'],['C','Compare dates'],['G','Rejoin tour'],['L','Toggle labels'],['M','Toggle soundtrack'],['/','Find a place'],['H','Hide or restore controls'],['F','Fullscreen'],['Esc','Close a panel or comparison']
  ]}>{v=><div><kbd>{v[0]}</kbd><span>{v[1]}</span></div>}</For></div>
  <button class="primary" onClick={()=>s().explore()}>Explore in 3D</button>
 </>
}

