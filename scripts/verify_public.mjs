/** Verify the site's own packaged files against the published edition.
 * Read only the explicit paths from the build. No URL discovery.
 */
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const origin=new URL(process.env.APP_URL||'http://127.0.0.1:8788/')
const sha=data=>createHash('sha256').update(data).digest('hex')
const register=JSON.parse(fs.readFileSync('dist/data-register.json','utf8'))
const expected=new Map(register.data.map(a=>[a.url,a.sha256]))
const names=fs.readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>'/'+path.relative('dist',path.join(f.parentPath,f.name))).filter(f=>f!=='/_headers').sort()
const results=[]
for(const [file,digest] of expected){
 assert(names.includes(file),file+' missing from dist')
 assert.equal(sha(fs.readFileSync('dist'+file)),digest)
}
async function verify(file){
 const target=file==='/index.html'?'/':file
 const original=fs.readFileSync('dist'+file)
 for(let n=0;n<3;n++){
  try{
   const r=await fetch(new URL(target,origin),{signal:AbortSignal.timeout(40000)})
   assert.equal(r.status,200,'HTTP '+r.status)
   assert.equal(new URL(r.url).origin,origin.origin)
   const body=Buffer.from(await r.arrayBuffer())
   if(!body.equals(original))throw Error('Different content, got '+body.length+' bytes for '+original.length)
   return {file,bytes:body.length,sha256:sha(body)}
  }catch(error){
   if(n===2)return {file,error:error.message}
   await new Promise(resolve=>setTimeout(resolve,350*(n+1)))
  }
 }
}
let next=0
async function lane(){
 while(next<names.length){
  const file=names[next++]
  const result=await verify(file)
  results.push(result)
  if(result.error)console.error(file,result.error)
  if(results.length%100===0)console.log(results.length,'of',names.length)
 }
}
await Promise.all(Array.from({length:4},lane))
results.sort((a,b)=>a.file.localeCompare(b.file))
const failures=results.filter(r=>r.error)
const summary={origin:origin.href,files:results.length,bytes:results.reduce((s,r)=>s+(r.bytes||0),0),register:expected.size,failures:failures.length}
console.log(summary)
fs.writeFileSync('data/stage/public-audit.json',JSON.stringify({summary,results},null,2)+'\n')
assert.equal(failures.length,0)

