import assert from 'node:assert/strict'
import test from 'node:test'
import {mediaRange,pipeRange} from '../worker/index'

test('Soundtrack ranges cover browser probes, scrubbing, end reads and malformed requests',()=>{
 for(const [input,start,end] of [
  ['bytes=0-1',0,1],['bytes=0-',0,1023],['bytes=100-200',100,200],
  ['bytes=1020-1024',1020,1023],['bytes=1023-',1023,1023],
  ['bytes=-25',999,1023],['bytes=-2048',0,1023],
  ['BYTES=42-42',42,42]
 ] as const)assert.deepEqual(mediaRange(input,1024),{start,end})
 for(const bad of ['bytes=1024-','bytes=1-0','bytes=-0','bytes=-','bytes=','bytes=1-3,5-8','items=1-2','bytes=1.5-4','bytes=-2-5'])
  assert.equal(mediaRange(bad,1024),null,bad)
 assert.equal(mediaRange('bytes=0-',0),null)
})
test('Partial playback never needs to assemble the entire mix',async()=>{
 const source=Uint8Array.from({length:16257},(_,i)=>i%251)
 for(const [first,last] of [[0,1],[0,127],[127,128],[124,200],[333,8191],[666,16256],[16256,16256]]){
  let pos=0
  const incoming=new ReadableStream<Uint8Array>({
   pull(c){
    if(pos===source.length){c.close();return}
    const next=Math.min(pos+128,source.length)
    c.enqueue(source.subarray(pos,next));pos=next
   }
  })
  const output=new Uint8Array(last-first+1)
  let count=0
  const dest=new WritableStream<Uint8Array>({write(chunk){output.set(chunk,count);count+=chunk.length}})
  await pipeRange(incoming,dest,first,last)
  assert.equal(count,output.byteLength)
  assert.deepEqual(output,source.slice(first,last+1))
  assert(pos<=last+257)
 }
})

