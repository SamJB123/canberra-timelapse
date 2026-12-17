import assert from 'node:assert/strict'
import test from 'node:test'
import {atDate,TODAY,FULL,VALVES,lakeLevel,worksPhase} from '../src/math'
import {clock,duration,fromSeconds,toSeconds,shots,yearAt,timeAt,chapterIndex,chapters,trackIndex,shotIndex,viewAt,START,END,parseDate,isoDate,fullDate,clockKeys} from '../src/time'
import {events,eventAt,getEvent,transcript,eventYear} from '../src/story'
import {sources} from '../src/library'
import {allPlaces,findPlace,comparisons} from '../src/places'

test('Both edits run forwards and backwards without drifting or changing the day',()=>{
 for(const [i,[t,y]] of clockKeys.entries()){
  if(i)assert.ok(t>clockKeys[i-1][0]&&y>clockKeys[i-1][1],String(i))
  assert.ok(Math.abs(yearAt(t)-y)<1e-8)
  assert.ok(Math.abs(timeAt(y)-t)<1e-8)
 }
 assert.equal(yearAt(-10),START)
 assert.equal(yearAt(END+1),TODAY)
 for(const e of ['tour','long'] as const){
  assert.equal(toSeconds(END,e),duration(e))
  assert.equal(transcript(e).length,events.length)
  for(let i=0;i<=duration(e)*24;i++){
   const t=fromSeconds(i/24,e)
   assert.ok(Math.abs(toSeconds(t,e)-i/24)<1e-7)
   assert.ok(Math.abs(timeAt(yearAt(t))-t)<1e-6)
   const v=viewAt(t)
   assert.ok(Object.values(v).every(Number.isFinite)&&v.range>0&&v.pitch<90)
   assert.equal(eventAt(t).start,shots[shotIndex(t)].start)
  }
 }
})
test('Events, camera changes and source cards agree on every cut',()=>{
 assert.deepEqual(shots.map(v=>v.start),events.map(v=>v.start))
 assert.equal(events.length,new Set(events.map(e=>e.id)).size)
 assert.equal(chapters.length,7)
 for(const [index,e] of events.entries()){
  assert.equal(eventAt(e.start).id,e.id)
  assert.equal(eventAt(e.focus).id,e.id)
  assert.ok(e.note&&e.caption&&e.title&&e.refs.length)
  if(index)assert.equal(eventAt(e.start-.0001).id,events[index-1].id)
  for(const k of e.refs)assert.ok(sources[k],e.id+' '+k)
 }
 for(const [i,[t]] of chapters.entries()){
  assert.equal(chapterIndex(t),i)
  assert.ok(events.some(e=>e.start===t))
 }
 for(const [label,url] of Object.values(sources)){assert.ok(label);assert.match(url,/^https?:\/\//)}
 for(const place of allPlaces){
  assert.equal(findPlace(place.id),place)
  for(const k of place.refs)assert.ok(sources[k],k)
 }
 for(const [id,[a,b]] of Object.entries(comparisons)){
  assert.ok(findPlace(id),id)
  assert.ok(a>=START&&a<b&&b<=TODAY,id)
 }
})
test('Opening is an era and dated events are displayed on the intended calendar day',()=>{
 assert.equal(fullDate(yearAt(54.9999)),'Before colonisation')
 assert.equal(fullDate(yearAt(55)),'1 Jan 1820')
 assert.equal(parseDate('country'),START)
 for(const v of ['1800','2026-12-31','1964-09-31','1900-02-29','1950-00-00','1941-5-1','2027',' '])assert.equal(parseDate(v),null,v)
 for(const d of ['2024-02-29','2000-02-29','1959-12-31','2026-12-13','1964-04-29'])assert.equal(isoDate(parseDate(d)!),d)
 for(const [id,d] of Object.entries({naming:'1913-03-12',railway:'1922-07-27',old:'1927-05-09',memorial:'1941-11-11',kings:'1962-03-10',scrivener:'1963-09-20',inauguration:'1964-10-17',embassy:'1972-01-26',dismissal:'1975-11-11',parliament:'1988-05-09',assembly:'1989-05-11',soldier:'1993-11-11',hospital:'1997-07-13',stromlo:'2003-01-18',apology:'2008-02-13',owl:'2011-05-12',tram:'2019-04-20'})){
  assert.equal(isoDate(eventYear(getEvent(id)!)),d,id)
 }
})
test('The Owl is in both editions under the exact requested title',()=>{
 const e=getEvent('owl')!
 assert.equal(e.title,'Erection of Belconnen Owl')
 assert.equal(clock(e.start),'7:10')
 assert.equal(clock(toSeconds(e.start,'long')),'12:00')
 assert.equal(clock(toSeconds(END,'long')),'13:20')
})
test('The four music changes are locked to the same city cues',()=>{
 for(const [t,sec,i] of [[0,0,0],[100,162,1],[194,363.5,2],[344,584.5,3]]){
  assert.equal(toSeconds(t,'long'),sec)
  assert.equal(trackIndex(t),i)
  if(i)assert.equal(trackIndex(t-.001),i-1)
 }
})
test('Basin construction precedes the dam and connected water never recedes while filling',()=>{
 for(const [x,z] of [[-4500,400],[950,-180],[2200,1350]]){
  assert.equal(worksPhase(x,z,1958),0)
  assert.equal(worksPhase(x,z,VALVES),1)
 }
 assert.equal(lakeLevel(VALVES),-12)
 assert.equal(lakeLevel(FULL),5.93)
 assert.equal(lakeLevel(TODAY),5.93)
 assert.ok(Math.abs(5.93-lakeLevel(atDate(1964,4,16))-7*.3048)<.02)
 for(let s=0;s<2000;s++)assert.ok(lakeLevel(1963.1+(s+1)*.001)>=lakeLevel(1963.1+s*.001))
})
