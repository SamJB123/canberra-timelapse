/** YouTube companion material. Cue times always come from the film clock.
 * Never infer the long edit by simply multiplying short-cut timestamps.
 */
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs'
import { events } from '../src/story'
import { chapters, chapterIndex, duration, END, toSeconds, tracks, type Edition } from '../src/time'

const out = 'output/YouTube/'
const root = 'https://canberra-through-time.samjb.workers.dev/'
const fps = 24
const bases = {long:'01-Canberra-through-time-13m20s',tour:'02-Canberra-through-time-08m00s'}
const names = [
  'Ngunnawal Country before colonisation',
  'The Limestone Plains and Duntroon',
  'Choosing and naming Canberra',
  'The first Parliament House',
  'The making of Lake Burley Griffin',
  'A city of valleys and a new Parliament House',
  'The living city, from Gungahlin to 2026'
]
const files:string[]=[]
function save(name:string, text:string){
  writeFileSync(out+name, text.trimEnd()+'\n', 'utf8')
  files.push(name)
}
const pad=(n:number,k=2)=>String(n).padStart(k,'0')
const youtube=(s:number)=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
const tc=(frame:number, sep='.')=>{
  const ms=Math.round(frame*1000/fps)
  return pad(Math.floor(ms/3600000))+':'+youtube(Math.floor(ms/1000)%3600)+sep+pad(ms%1000,3)
}
type Cue={start:number,end:number,text:string}
const cueText=(c:Cue,vtt:boolean)=>{
  const sep=vtt?'.':','
  const pos=vtt?' line:10% position:50% align:center':''
  return tc(c.start,sep)+' --> '+tc(c.end,sep)+pos+'\n'+c.text
}
// Each event's description is verbatim. In the fast edit, shorten repetitive
// headings on the fastest cards so the full body remains readable.
const shortHeads:Record<string,string>={
  'suburbs':'Garden suburbs','railway':'1921–22 · Rail crossing','westlake':'1920s · Westlake','parade':'1965 · Anzac Parade',
  'library':'1968 · National Library','jet':'','embassy':'1972 · Tent Embassy',
  'protest':'July 1972','tuggeranong':'1970s · Tuggeranong','high-court':'1980 · High Court',
  'gallery':'1982','parliament':'9 May 1988 · Parliament House','assembly':'1989 · ACT self-government',
  'gungahlin':'Gungahlin','soldier':'11 November 1993','hospital':'13 July 1997 · Acton',
  'apology':'13 February 2008','owl':'2011 · Erection of Belconnen Owl',
  'arboretum':'2013 · Arboretum','northbourne':'Northbourne Avenue','molonglo-bridge':'5 December 2026','today':'December 2026'
}
// Score cue labels supplement the text in the film. No dialogue is present.
const songs=[0,100,194,344]
const splitCost=(left:string,right:string)=>{
  const join=left+' '+right
  const weak=/\b(a|of|an|the|for|from|at|to|and|in|on|or|its|with|their|by|over|will|is|as|new|into|his|her|up|has|are|before|towards|until|through|during|out|this|these)$/i
  const names=/\b(Ngunnawal Country|Walter Burley|Burley Griffin|Marion Mahony|Mahony Griffin|Parliament House|High Court|Lake Burley|Anzac Parade|St John|Capital Hill|Mount Stromlo|Black Mountain|National Apology|Stolen Generations|National Gallery|War Memorial|Captain Cook|Molonglo River|1 Constitution|Katie Bender|Benjamin Way|National Library|Commonwealth Avenue|Kings Avenue|New South|Northbourne Avenue|Charles Scrivener|William Ginn|Bruce Armstrong|Mount Ainslie|Royal Canberra|Canberra Hospital|Duntroon House|Acton Peninsula|Regatta Point|Canberra Balloon|Balloon Spectacular|20 April|27 July|29 April)\b/gi
  let cost=weak.test(left)?6:0
  if(/[.!?]$/.test(left))cost-=13
  if(/,$/.test(left))cost-=6
  if(/\d$/.test(left)&&/^(?:m\b|metres|[A-Z][a-z]+\s+\d{4})/.test(right))cost+=10
  for(const m of join.matchAll(names))if(m.index!<left.length&&m.index!+m[0].length>left.length)cost+=16
  return cost
}
// Optimise for natural phrase boundaries over the complete sentence, allowing
// at most two lines of 42 characters per cue. Prefer whole sentences.
function wrap(sentence:string){
  if(sentence.length<=42)return [sentence]
  const words=sentence.split(' ')
  let best=Infinity,lines:string[]=[]
  for(let i=1;i<words.length;i++){
    const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ')
    if(a.length>42||b.length>42)continue
    const score=Math.abs(a.length-b.length)*.28+splitCost(a,b)+(a.length>b.length?1:0)
    if(score<best){best=score;lines=[a,b]}
  }
  return lines
}
function chunks(text:string):string[]{
  const lines=wrap(text)
  if(lines.length)return [lines.join('\n')]
  let best=Infinity,result:string[]=[]
  const words=text.split(' ')
  for(let i=1;i<words.length;i++){
    const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ')
    const left=wrap(a),right=wrap(b)
    if(!left.length||!right.length)continue
    const score=Math.abs(a.length-b.length)*.16+splitCost(a,b)+
      (Math.min(a.length,b.length)<23?6:0)+(left.length+right.length)*.22
    if(score<best){best=score;result=[left.join('\n'),right.join('\n')]}
  }
  assert(result.length,'Could not split '+text)
  return result
}
const bodyBreaks:Record<string,string[]>={
  design:['Walter Burley Griffin wins\nthe competition.', 'Marion Mahony Griffin’s drawings show', 'a city organised around\nland and water axes.'],
  westlake:['At Westlake, 62 cottages house workers', 'and their families\nin today’s Stirling Park.'],
  railway:['Goods trains cross the Molonglo', 'until a flood sweeps away\nthe trestles on 27 July 1922.'],
  suburbs:['Public servants move into detached houses', 'on wide, tree-lined streets\nin Braddon and Reid.'],
  excavation:['Earthmoving machines\nreshape the floodplain.', 'Banks, islands and a diverted channel\nemerge before the water rises.'],
  commonwealth:['Commonwealth Avenue Bridge is completed.', 'Five long spans link\nthe two halves of the capital.'],
  fill:['Autumn rain transforms the valley.', 'Water spreads through\nthe connected basins,', 'reaching its full level on 29 April.'],
  embassy:['Four Aboriginal men raise\na beach umbrella here', 'to demand land rights.'],
  tower:['A telecommunications tower rises', '195.2 metres above the summit\nof Black Mountain.'],
  hill:['Excavation begins\nfor a permanent home for Parliament.'],
  parliament:['Exactly 61 years after\nthe provisional building opened,','Parliament has its permanent home\non Capital Hill.'],
  museum:['A red loop and a collection\nof brightly coloured buildings','rise on the former hospital site.']
}
function captions(cut:Edition){
  const cues:Cue[]=[]
  function group(start:number,end:number,parts:string[]){
    const weights=parts.map(s=>Math.max(22,s.length))
    const total=weights.reduce((a,b)=>a+b,0)
    const space=Math.min(Math.round(total/12.2*fps),end-start)
    let at=start
    for(const [i,text] of parts.entries()){
      const until=i===parts.length-1?start+space:Math.round(start+space*weights.slice(0,i+1).reduce((a,b)=>a+b,0)/total)
      cues.push({start:at,end:until,text})
      at=until
    }
  }
  group(5,112,['Canberra through time · A 3D history','[Music begins · Australia, Ancient Era]'])
  for(const [i,e] of events.entries()){
    const start=Math.max(cues.at(-1)!.end,i?Math.ceil(toSeconds(e.start,cut)*fps-1e-7)+2:113)
    const end=Math.ceil(toSeconds(e.start===188?194:events[i+1]?.start??END,cut)*fps-1e-7)-1
    const whole=e.stamp+' · '+e.title
    const head=cut==='tour'?(shortHeads[e.id]??whole):whole
    const body=bodyBreaks[e.id]??chunks(e.caption)
    assert.equal(body.join(' ').replaceAll('\n',' '),e.caption)
    const label=head===whole&&head.length>42?e.stamp+'\n'+e.title:head
    const parts=label?[label,...body]:body
    if(e.start===100||e.start===344){
      const era=tracks[songs.indexOf(e.start)]
      parts.unshift(cut==='tour'&&e.start===344?'[Atomic Era]':'[Australia · '+era+' Era]')
    }
    if(cut==='tour'&&e.id==='gungahlin'){
      group(start-2,start+22,[label]);group(start+22,end+1,body)
    }else if(cut==='tour'&&e.id==='gallery'){
      group(start-2,start+46,['[Atomic Era]','1982']);group(start+46,end+1,body)
    }else group(start,end,parts)
    if(e.start===188){
      const time=Math.round(toSeconds(194,cut)*fps)
      cues[cues.length-1].end=Math.min(cues.at(-1)!.end,time-2)
      cues.push({start:time,end:time+40,text:'[Australia · Industrial Era]'})
    }
  }
  return cues
}


const credits=`Music by Geoff Knorr
Australia (Ancient, Medieval, Industrial and Atomic Era themes)
Sid Meier’s Civilization VI (Original Game Soundtrack)

This independent 3D reconstruction includes estimates of the historic landscape, dates and buildings. Ngunnawal people’s connection to Country continues today.
Timeline and references • ${root}transcript
Data sources and methods • ${root}evidence

Map data • ACTmapi © Australian Capital Territory, 2020 LiDAR © Australian Capital Territory and Aerometrex, Overture Maps Foundation, Microsoft ML Buildings and © OpenStreetMap contributors via BBBike (ODbL) https://www.openstreetmap.org/copyright
Anzac Parade measurements • ACT aerial imagery © Australian Capital Territory and MetroMap
Settlement years adapted from World Settlement Footprint Evolution © DLR, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
Outer terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.`
const sums:string[]=[]
for(const cut of ['long','tour'] as const){
  const base=bases[cut],file=base+'.mp4',total=duration(cut)
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',out+file],{encoding:'utf8'}))
  const v=meta.streams[0]
  assert.equal(v.avg_frame_rate,'24/1')
  assert.equal(+v.nb_frames,total*fps)
  assert(meta.streams.every((s:{duration:string})=>Math.abs(+s.duration-total)<.02))
  const report='data/stage/'+base+'-verification.json'
  if(existsSync(report)){
    const tested=JSON.parse(readFileSync(report,'utf8'))
    assert.equal(tested.file,file)
    assert.equal(statSync(out+file).size,tested.bytes)
    sums.push(tested.sha256+'  '+file)
  }
  const title='Canberra Through Time | A 3D Timelapse (4K)'+(cut==='long'?'':' · 8-Minute Cut')
  const sections=chapters.map(([t,label,period],i)=>{
    const at=toSeconds(t,cut),end=toSeconds(chapters[i+1]?.[0]??END,cut)
    assert(end-at>=10)
    return {number:i+1,title:label,period,youtubeTitle:names[i],timestamp:youtube(at),startSeconds:at,endSeconds:end,firstFrame:Math.ceil(at*fps-1e-7)}
  })
  const index=sections.map(s=>s.timestamp+' '+s.youtubeTitle).join('\n')
  assert(index.startsWith('00:00 ')&&sections.length===7)
  const desc=`Follow the Molonglo through Ngunnawal Country and watch Canberra grow, from the floodplain before colonisation to the capital in 2026.

Explore the interactive map • ${root}

Chapters
${index}

${credits}`
  assert(desc.length<5000&&title.length<=100)
  save(base+'.title.txt',title)
  save(base+'.chapters.txt',index)
  save(base+'.description.txt',desc)
  const eventTimes=events.map((e,i)=>{
    const at=toSeconds(e.start,cut),end=toSeconds(events[i+1]?.start??END,cut)
    const firstFrame=Math.ceil(at*fps-1e-7)
    return {id:e.id,chapter:chapterIndex(e.start)+1,stamp:e.stamp,title:e.title,caption:e.caption,firstFrame,
      startSeconds:at,endSeconds:end,timecode:tc(firstFrame),focusSeconds:toSeconds(e.focus,cut),
      link:root+'#t='+e.focus+'&cut='+cut,notes:root+'transcript#'+e.id}
  })
  save(base+'.sections.json',JSON.stringify({file,title,durationSeconds:total,fps,frameNumbering:'zero-based, end exclusive',chapters:sections,events:eventTimes,
    music:songs.map((t,i)=>({name:'Australia · '+tracks[i]+' Era',artist:'Geoff Knorr',startSeconds:toSeconds(t,cut)}))},null,2))
  const cues=captions(cut)
  // Check every verbatim sentence against its own title interval and
  // compare with the review index extracted from the actual master.
  const reviewPath='data/stage/frames-'+cut+'/index.json'
  const sampled=existsSync(reviewPath)?JSON.parse(readFileSync(reviewPath,'utf8')):null
  for(const [i,event] of eventTimes.entries()){
    const nextFrame=eventTimes[i+1]?.firstFrame??total*fps
    const body=cues.filter(c=>c.start>=event.firstFrame&&c.end<=nextFrame).map(c=>c.text).join(' ').replaceAll('\n',' ')
    assert(body.includes(event.caption),event.id+' incomplete caption')
    if(sampled){
      assert.equal(sampled[i].title,event.title)
      assert.equal(sampled[i].stamp,event.stamp)
      assert(sampled[i].frame>=event.firstFrame&&sampled[i].frame<nextFrame,event.id+' sampled frame outside interval')
    }
  }
  let worst=0
  for(const [i,c] of cues.entries()){
    assert(c.start>=(cues[i-1]?.end??0)&&c.end>c.start&&c.end<=total*fps,JSON.stringify([cues[i-1],c]))
    assert(c.text.split('\n').length<=2&&c.text.split('\n').every(s=>s.length<=42),c.text)
    const cps=c.text.length*fps/(c.end-c.start)
    worst=Math.max(worst,cps)
    assert(cps<=20.01&&c.end-c.start>=24&&c.end-c.start<=7*fps,'Review caption timing '+tc(c.start)+' '+c.text)
  }
  save(base+'.en.srt',cues.map((c,i)=>String(i+1)+'\n'+cueText(c,false)).join('\n\n'))
  save(base+'.en.vtt','WEBVTT\n\n'+cues.map(c=>cueText(c,true)).join('\n\n'))
  for(const ext of ['srt','vtt']){
    const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-show_packets','-of','json',out+base+'.en.'+ext],{encoding:'utf8'}))
    assert.equal(stream.packets.length,cues.length)
    for(const [i,p] of stream.packets.entries()){
      assert(Math.abs(+p.pts_time-cues[i].start/fps)<.001)
      assert(Math.abs(+p.duration_time-(cues[i].end-cues[i].start)/fps)<.0011)
    }
  }
  console.log(file,cues.length,'captions, max',worst.toFixed(1),'characters/s,',eventTimes.length,'events,',sections.length,'chapters')
}
if(sums.length===2){
  for(const name of [...files,'Canberra-through-time-before-and-after.jpg']){
    if(existsSync(out+name))sums.push(createHash('sha256').update(readFileSync(out+name)).digest('hex')+'  '+name)
  }
  save('SHA256SUMS',sums.join('\n'))
}

