import assert from 'node:assert/strict'
import test from 'node:test'
import {atDate,TODAY,type Point} from '../src/math'
import {findPlace,visibleAt} from '../src/places'
import {embassyOnLawns,marchPositions} from '../src/embassyTimeline'
import {raceAccess,raceLoop} from '../src/models/settlement'
import {getEvent} from '../src/story'

test('The Embassy site and map pin follow the encampments on the Parliament House lawns',()=>{
 const site=findPlace('embassy')!
 const cases:[number,boolean][]=[
  [atDate(1972,1,25),false],[atDate(1972,1,26),true],
  [atDate(1972,7,19),true],[atDate(1972,7,20),false],[atDate(1972,7,23),true],[atDate(1972,7,24),false],
  [atDate(1972,7,30),true],[atDate(1972,7,31),false],
  [atDate(1972,9,12),true],[atDate(1972,9,13),false],
  [atDate(1973,10,16),false],[atDate(1973,10,17),true],
  [atDate(1975,2,12),true],[atDate(1975,2,13),false],
  [atDate(1992,1,25),false],[atDate(1992,1,26),true],[2008,true],[2011,true],[TODAY,true],
 ]
 for(const [y,active] of [...cases,...cases.toReversed()]){
  assert.equal(embassyOnLawns(y),active,String(y))
  assert.equal(visibleAt(site,y),active,String(y))
 }
 const crowd=marchPositions()
 assert.equal(crowd.length,2000)
 assert(crowd.flat().every(Number.isFinite))
 assert.deepEqual(crowd,marchPositions())
 assert.equal(getEvent('owl')?.title,'Erection of Belconnen Owl')
})

function distance([x,z]:Point,[a,b]:Point,[c,d]:Point){
 const dx=c-a,dz=d-b
 const q=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(x-a-q*dx,z-b-q*dz)
}
test('The Acton access tracks stay outside the racetrack',()=>{
 const loop=raceLoop()
 for(const line of raceAccess){
  let min=Infinity
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[x1,z1]=line[i]
   const n=Math.max(1,Math.ceil(Math.hypot(x1-x,z1-z)))
   for(let k=0;k<=n;k++){
    const pos:Point=[x+(x1-x)*k/n,z+(z1-z)*k/n]
    for(let j=0;j<loop.length;j++)min=Math.min(min,distance(pos,loop[j],loop[(j+1)%loop.length]))
   }
  }
  assert(min>20,'Access track came within '+min+' m of the course')
 }
})

