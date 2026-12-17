import {createSignal,createMemo,Show,For} from 'solid-js'
import {Icon,Mark,type Glyph} from './icons'
import {type Session} from './session'
import {clock,chapterIndex,chapters,fromSeconds,toSeconds,fullDate,yearLabel,yearAt,pace,tracks,trackIndex} from './time'
import {events,eventAt} from './story'
import {Drawer} from './Drawer'
import {clamp} from './math'
export type Reader=()=>Session

export function App(props:{player:Session}){
 const c=props.player
 const [version,setVersion]=createSignal(0)
 const read:Reader=()=>{version();return c}
 c.notify=()=>setVersion(n=>n+1)
 return <>
  <Show when={!read().ready||read().failure}>
   <div class="loading" role="status">
    <Mark/><h1>Canberra <i>through time</i></h1>
    <Show when={!read().failure} fallback={<div class="problem"><p>The 3D view could not be loaded.</p><p>{read().failure}</p><button class="primary" onClick={()=>location.reload()}>Try again</button><a href="?gl">Try WebGL2</a><a href="/transcript.html">Read the timeline</a></div>}>
     <div class="loadline"></div><p>{read().progress}</p>
    </Show>
   </div>
  </Show>
  <Show when={read().active}>
   <Show when={!read().clean} fallback={<button class="restore" title="Show controls (H)" aria-label="Show controls" onClick={()=>c.toggleUI()}><Icon name="menu"/></button>}>
    <main class={'ui '+(read().landed?'landing':'inside')+(read().comparing?' comparing':'')+(read().playing?' running':'')}>
     <div class="tint"></div>
     <Header read={read}/>
     <Show when={read().landed} fallback={<Atlas read={read}/>}>
      <Landing read={read}/>
     </Show>
     <Show when={read().message}><div role="status" class="toast">{read().message}</div></Show>
    </main>
    <Show when={read().panel}><Drawer read={read}/></Show>
   </Show>
  </Show>
 </>
}
function Header(p:{read:Reader}){
 const s=p.read
 return <header class="mast">
  <button class="brand" title="Return to the start" onClick={()=>s().home()}><Mark/><span>Canberra<span class="brandSub">Through time</span></span></button>
  <nav aria-label="Explore the atlas">
   <button class="navItem" aria-label="Search for a place" title="Search for a place (/)" onClick={()=>s().open('search')}><Icon name="lens"/><span class="findText">Find a place</span></button>
   <button class="navItem" aria-label="Chapters" title="Chapters" onClick={()=>s().open('index')}><Icon name="chapters"/><span>Chapters</span></button>
   <button class="navItem" aria-label={s().comparing?'Exit comparison':'Compare dates'} aria-pressed={s().comparing?'true':'false'} title="Compare two dates (C)" onClick={()=>s().compare()}><Icon name="compare"/><span>{s().comparing?'Exit compare':'Compare'}</span></button>
   <button class="navItem evidenceNav" aria-label="Sources and accuracy" title="Sources and accuracy" onClick={()=>s().open('evidence')}><Icon name="library"/><span>Sources</span></button>
   <span class="navLine"></span>
   <button class="ico" aria-label="Settings" title="Settings" onClick={()=>s().open('settings')}><Icon name="settings" size={21}/></button>
  </nav>
 </header>
}
function Landing(p:{read:Reader}){
 const s=p.read
 return <>
 <div class="welcome">
  <div class="eyebrow"><span></span> An interactive 3D history</div>
  <h1>Canberra<br/><i>through time</i></h1>
  <p>Follow the Molonglo from before colonisation to the capital of today.</p>
  <div class="actions">
   <div class="playgroup">
    <button class="primary" onClick={()=>s().play()}><Icon name="play" size={17} fill/>Play tour <span>{clock(s().length)}</span></button>
    <button class="length" aria-label="Choose film length" title="Choose the 13:20 film or the 8:00 short cut" onClick={()=>s().open('music')}><Icon name="down" size={17}/></button>
   </div>
   <button class="explore" onClick={()=>s().explore()}>Explore in 3D <Icon name="arrow" size={18}/></button>
  </div>
  <Show when={s().readyAudio}>
   <button class="credit" onClick={()=>s().open('music')}><Icon name={s().muted?'mute':'sound'} size={17}/> Music by Geoff Knorr <Icon name="right" size={12}/></button>
  </Show>
 </div>
 <div class="locationNote"><Icon name="pin" size={16}/>Capital Hill <span>·</span> December 2026</div>
 <footer class="startLine">
  <div class="subheading"><b>Jump to a chapter</b><span></span><span class="durationText">7 chapters <i>·</i> {clock(s().length)}</span></div>
  <div class="chapterRow">
   <For each={chapters}>{(ch,i)=><button onClick={()=>{s().seek(ch[0],true);s().play()}}><span class="chTop"><i></i>{i()===0?'Before colonisation':ch[2]}</span><span class="chName">{ch[1]}</span></button>}</For>
  </div>
 </footer>
 </>
}
function Atlas(p:{read:Reader}){
 const s=p.read
 const cue=createMemo(()=>s().event)
 const home=createMemo(()=>chapterIndex(s().time))
 const free=()=>s().mode==='free'
 const atEnd=()=>s().time>=479.999
 return <>
  <Show when={s().buildingPin}><span class="targetPoint" aria-hidden="true" style={{left:s().buildingPin?.x+'px',top:s().buildingPin?.y+'px'}}/></Show>
  <For each={s().guides} keyed={label=>label.text}>{label=><span class="guidePin" style={{left:label().left+'px',top:label().top+'px',opacity:label().alpha}}>{label().text}</span>}</For>
  <For each={s().labels} keyed={label=>label.place.id}>{label=><button class="pin" style={{left:label().left+'px',top:label().top+'px'}} onClick={()=>{s().selected=label().place;s().open('place')}}>{label().place.name}</button>}</For>
  <Show when={s().comparing} fallback={
   <div class="dateRow">
    <button class="dateChip" onClick={()=>s().dates()} title="Choose a date" aria-label="Choose a date">
     <Icon name="calendar" size={16}/>{s().year<1820?'Before colonisation':s().mode==='guided'&&s().playing&&!(s().time>=225&&s().time<269)?yearLabel(s().year):fullDate(s().year)}<Icon name="down" size={15}/>
    </button>
    <Show when={s().busy}><span class="spinning" title="Streaming map detail" aria-label="Streaming map detail"></span></Show>
    <button class="reliability" onClick={()=>s().open('evidence')}>{s().strict?'Strict dates':s().year<1820?'Interpreted landscape':s().year<2026?'Includes estimates':'Mixed survey dates'}</button>
   </div>}>
   <Compare read={s}/>
  </Show>
  <div class="maptools">
   <button class="compass" aria-label="Face north" title="Face north" onClick={()=>s().north()}><div style={{transform:'rotate('+s().yAngle+'deg)'}}><span>N</span><svg width="18" height="24" viewBox="0 0 18 24" aria-hidden="true"><path d="M9 0 16 17 9 13 2 17Z" fill="#f1bd78"/><path d="M9 14 15 18 9 23 3 18Z" fill="#fff" opacity=".75"/></svg></div></button>
   <div class="toolPair">
    <button title="Zoom in" aria-label="Zoom in" onClick={()=>s().zoom(.72)}><Icon name="plus"/></button>
    <button title="Zoom out" aria-label="Zoom out" onClick={()=>s().zoom(1.37)}><Icon name="minus"/></button>
   </div>
   <div class="toolPair">
    <button title="Toggle overhead view" aria-label="Toggle overhead view" onClick={()=>s().level()}><Icon name="map"/></button>
    <button title="Map layers and detail" aria-label="Map layers" onClick={()=>s().open('settings')}><Icon name="layers"/></button>
   </div>
   <button class="hint" aria-label="Navigation help" title="Navigation help (?)" onClick={()=>s().open('help')}><Icon name="help"/></button>
  </div>
  <div class="filmbar">
   <Show when={!s().comparing}>
    <Show when={!free()} fallback={
     <div class="freeCaption">
      <button onClick={()=>s().follow()} class="rejoin"><Icon name="camera" size={17}/>Rejoin tour</button>
      <span class="instructions">Drag to orbit <i>·</i> Shift-drag to pan <i>·</i> Scroll to zoom</span>
     </div>}>
     <section class="eventCopy">
      <button class="eventEyebrow" onClick={()=>s().open('index')}>0{home()+1} <b></b> <span>{chapters[home()][1]}</span><Show when={cue().start>=55}><strong>{cue().stamp}</strong></Show></button>
      <div class="eventLine"><h2>{cue().title}</h2><button class="detail" title="Story and sources" aria-label="Story and sources" onClick={()=>s().aboutEvent()}><Icon name="info" size={20}/></button></div>
      <p>{cue().caption}</p>
      <Show when={cue().id==='design'}><button class="planButton" onClick={()=>{s().plan=!s().plan;s().update()}}>{s().plan?'Hide':'Show'} design overlay</button></Show>
     </section>
    </Show>
   </Show>
   <Show when={s().comparing}><div class="comparePrompt">Drag the divider to compare <span>·</span> The timeline changes the right view</div></Show>
   <Track read={s}/>
   <div class="playbar">
    <div class="playLeft">
     <button class="ico" onClick={()=>s().advance(-1)} title="Previous event" aria-label="Previous event"><Icon name="prev" size={18} fill/></button>
     <button class="pause" onClick={()=>s().comparing?s().compare():s().play()} aria-label={s().comparing?'Return to single view':s().playing?'Pause tour':atEnd()?'Replay tour':free()?'Play time here':'Play tour'} title={s().comparing?'Single view':s().playing?'Pause (Space)':free()&&!atEnd()?'Play time at this view':'Play tour (Space)'}>
      <Icon name={s().comparing?'compare':s().playing?'pause':atEnd()?'replay':'play'} size={21} fill={!s().comparing&&!s().playing&&!atEnd()}/>
     </button>
     <button class="ico" onClick={()=>s().advance(1)} title="Next event" aria-label="Next event"><Icon name="next" size={18} fill/></button>
     <span class="counter">{clock(s().elapsed)} <span>/ {clock(s().length)}</span></span>
     <button class="speed" onClick={()=>s().setSpeed(s().speed===1?1.5:s().speed===1.5?2:s().speed===2?4:s().speed===4?.5:1)} title="Playback speed">{s().speed}×</button>
     <span class="pace">{pace(s().time,s().edition)}</span>
    </div>
    <div class="playRight">
     <Show when={s().readyAudio}><button class="musicBtn" title="Music and tour versions" onClick={()=>s().open('music')}><Icon name="sound" size={16}/><span>{tracks[trackIndex(s().time)]} theme</span></button>
     <button class="ico" title={s().muted?'Enable music':'Mute music (M)'} aria-label={s().muted?'Enable music':'Mute music'} onClick={()=>s().mute()}><Icon name={s().muted||s().volume===0?'mute':'audio'}/></button></Show>
     <button class="ico" title="Copy link to view" aria-label="Copy link to view" onClick={()=>s().copy()}><Icon name="link"/></button>
     <button class="ico hideIcon" title="Hide controls (H)" aria-label="Hide controls" onClick={()=>s().toggleUI()}><Icon name="hidden"/></button>
     <button class="ico" title="Fullscreen (F)" aria-label="Fullscreen" onClick={()=>s().fullscreenChange()}><Icon name={s().fullscreen?'contract':'expand'}/></button>
    </div>
   </div>
  </div>
 </>
}
function Track(p:{read:Reader}){
 const s=p.read
 const [hover,setHover]=createSignal<number|null>(null)
 const toPercent=(t:number)=>toSeconds(t,s().edition)/s().length*100
 const identify=(e:PointerEvent)=>{
  const el=e.currentTarget as HTMLElement
  const box=el.getBoundingClientRect()
  setHover(clamp((e.clientX-box.x)/box.width))
 }
 const seconds=()=>fromSeconds((hover()??0)*s().length,s().edition)
 return <div class="scrubber">
  <div class="ticktext">
   <For each={chapters}>{(ch,i)=><button style={{left:toPercent(ch[0])+'%'}} onClick={()=>s().seek(ch[0])} class={chapterIndex(s().time)===i()?'current':''} title={ch[1]}>{i()===0?'Country':ch[2]}</button>}</For>
   <button class="now" onClick={()=>s().seek(480)}>2026</button>
  </div>
  <div class="guide">
   <div class="rail"></div><div class="travel" style={{width:toPercent(s().time)+'%'}}></div>
   <For each={events}>{e=><span class="minor" style={{left:toPercent(e.start)+'%'}}></span>}</For>
   <For each={chapters}>{(ch)=><span class="major" style={{left:toPercent(ch[0])+'%'}}></span>}</For>
   <span class="thumb" style={{left:toPercent(s().time)+'%'}}></span>
   <input type="range" min="0" max={s().length} step=".01" value={s().elapsed} aria-label="Timeline" aria-valuetext={fullDate(s().year)+' · '+s().event.title} onInput={e=>s().seek(fromSeconds(Number(e.currentTarget.value),s().edition))} onPointerMove={identify} onPointerDown={identify} onPointerLeave={()=>setHover(null)} onPointerUp={e=>{if(e.pointerType!=='mouse')setHover(null)}}/>
   <Show when={hover()!==null}><div class="hoverDate" style={{left:clamp((hover()??0)*100,Math.min(28,10400/innerWidth),100-Math.min(28,10400/innerWidth))+'%'}}><b>{fullDate(yearAt(seconds()))}</b>{eventAt(seconds()).title}</div></Show>
  </div>
 </div>
}
function Compare(p:{read:Reader}){
 const s=p.read
 const slide=(e:PointerEvent)=>s().divide(e.clientX/innerWidth)
 return <>
  <div class="compareDates"><button onClick={()=>s().dates(true)} aria-label="Change left date">{s().compareYear<1820?'Country':fullDate(s().compareYear)}<Icon name="down" size={15}/></button>
   <button class="swapBtn" title="Swap dates" aria-label="Swap dates" onClick={()=>s().swap()}><Icon name="swap" size={16}/></button>
   <button onClick={()=>s().dates()} aria-label="Change right date">{s().year<1820?'Country':fullDate(s().year)}<Icon name="down" size={15}/></button>
  </div>
  <div class="divider" style={{left:s().split*100+'%'}} tabindex="0" role="slider" aria-label="Comparison divider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s().split*100)}
  onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);slide(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))slide(e)}}
  onKeyDown={e=>{if(e.key.startsWith('Arrow')){s().divide(s().split+(e.key==='ArrowRight'?.035:-.035));e.stopPropagation();e.preventDefault()}}}><span><Icon name="left" size={16}/><Icon name="right" size={16}/></span></div>
 </>
}
