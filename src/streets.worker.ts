import {fetchBytes} from './data'
import {streetTile} from './strokes'

const files=new Map<string,Uint8Array>()
async function read(name:string) {
 const v=files.get(name)??await fetchBytes(name)
 files.set(name,v)
 return v
}
self.onmessage=async ({data})=>{
 const {key,lod}=data
 try{
  const [p,d]=await Promise.all([read('streets/'+key+'.gz'),lod?read('kerbs/'+key+'.gz'):undefined])
  const result=streetTile(key,lod,p,d)
  const transfer=[result.poles.buffer,...result.layers.flatMap(a=>Object.values(a.bytes).map(v=>v.buffer))]
  self.postMessage(result,{transfer})
 }catch(error){self.postMessage({error:String(error),key})}
}
