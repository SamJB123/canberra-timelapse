import assert from 'node:assert/strict'
import fs from 'node:fs'
const url=new URL(process.env.APP_URL||'http://127.0.0.1:8788/')
const html=await (await fetch(url)).text()
const [_,root]=html.match(/name="canberra-score" content="(\/score\/[a-f0-9]+\/)"/)||[]
assert(root,'No music in this build')
for (const cut of ['long','tour']){
 const file=root+cut+'.mp3',src=fs.readFileSync('dist'+file)
 const api=new URL(file,url)
 const meta=await fetch(api,{method:'HEAD'})
 console.log(cut,meta.status,meta.headers.get('content-length'),meta.headers.get('accept-ranges'),meta.headers.get('content-type'))
 assert.equal(meta.status,200)
 assert.equal(meta.headers.get('accept-ranges'),'bytes')
 assert.equal(meta.headers.get('content-type'),'audio/mpeg')
 assert.equal(Number(meta.headers.get('content-length')),src.length)
 for(const [range,start,end] of [['0-1',0,1],['32000-66444',32000,66444],['10123254-10128017',10123254,10128017],['-1024',src.length-1024,src.length-1],[String(src.length-66000)+'-',src.length-66000,src.length-1]]){
  const r=await fetch(api,{headers:{range:'bytes='+range}})
  const bytes=Buffer.from(await r.arrayBuffer())
  console.log(range,r.status,r.headers.get('content-range'),bytes.length)
  assert.equal(r.status,206)
  assert.equal(r.headers.get('content-range'),`bytes ${start}-${end}/${src.length}`)
  assert.equal(Number(r.headers.get('content-length')),bytes.length)
  assert(bytes.equals(src.subarray(start,end+1)),cut+' incorrect bytes')
 }
 const outside=await fetch(api,{headers:{range:'bytes='+src.length+'-'}})
 assert.equal(outside.status,416)
 assert.equal(outside.headers.get('content-range'),'bytes */'+src.length)
}
console.log('Both tracks match packaged bytes, including initial, cross-block, mid-track, suffix, open-ended and invalid ranges.')

