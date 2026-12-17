import {Ground,fetchBytes} from './data'
import {Hydrograph} from './hydro'
import {buildTile} from './geometry'
let ground:Ground
const store=new Map<string,Uint8Array>()
async function get(path:string){
 const bytes=store.get(path)??await fetchBytes(path)
 store.set(path,bytes)
 return bytes
}
self.onmessage=async ({data})=>{
 if(data.surface){ground=Object.assign(Object.create(Ground.prototype),data.surface);Object.setPrototypeOf(ground.hydro,Hydrograph.prototype);return}
 const {key,lod}=data
 try{
  const [bytes,detail]=await Promise.all([get('tiles/'+key+'.gz'),lod?get('roofs/'+key+'.gz'):undefined])
  const result=buildTile(key,lod,bytes,ground,detail)
  const transfers=[result.pick.buffer,...Object.values(result.blocks).map(v=>v.buffer)]
  self.postMessage(result,{transfer:transfers})
 }catch(error){self.postMessage({error:String(error),key})}
}
