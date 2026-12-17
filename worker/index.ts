/** The scene and map tiles are static assets. Only the soundtrack needs
 * application logic. The assets binding returns whole files, even for
 * requests like Safari's initial bytes=0-1 probe. */
type Assets={fetch:(request:Request)=>Promise<Response>}
type Env={ASSETS:Assets}
declare class FixedLengthStream {
  constructor(size:number)
  readable:ReadableStream<Uint8Array>
  writable:WritableStream<Uint8Array>
}

export function mediaRange(value:string,size:number){
  const m=/^bytes=(\d*)-(\d*)$/i.exec(value.trim())
  if(!m||!(m[1]||m[2])||size<=0)return null
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
  const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1
  if(!(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<size))return null
  return {start,end}
}

/** Stream with backpressure, cancel the upstream as soon as the requested
 * bytes have arrived. Avoid a 22 MB ArrayBuffer for each connected listener. */
export async function pipeRange(input:ReadableStream<Uint8Array>,output:WritableStream<Uint8Array>,start:number,end:number){
 const reader=input.getReader()
 const writer=output.getWriter()
 try{
  let pos=0
  while(pos<=end){
    const {value,done}=await reader.read()
    if(done)throw Error('Truncated audio stream')
    const until=pos+value.length
    if(until>start)await writer.write(value.subarray(Math.max(0,start-pos),Math.min(value.length,end+1-pos)))
    pos=until
  }
  await writer.close()
 }catch(e){
  await writer.abort(e).catch(()=>{})
 }finally{
  await reader.cancel().catch(()=>{})
  reader.releaseLock()
  writer.releaseLock()
 }
}
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const {pathname}=new URL(request.url)
  if(!/^\/score\/[0-9a-f]{12}\/(?:tour|long)\.mp3$/.test(pathname)||!['HEAD','GET'].includes(request.method)){
    return env.ASSETS.fetch(request)
  }
  const range=request.headers.get('Range')
  const ifRange=request.headers.get('If-Range')
  const req=new Request(request)
  req.headers.delete('Range')
  req.headers.delete('If-Range')
  req.headers.set('Accept-Encoding','identity')
  const response=await env.ASSETS.fetch(req)
  if(response.status!==200)return response
  const headers=new Headers(response.headers)
  headers.set('Accept-Ranges','bytes')
  headers.set('Content-Type','audio/mpeg')
  headers.set('Cache-Control','public, max-age=31536000, immutable, no-transform')
  headers.set('Cross-Origin-Resource-Policy','same-origin')
  headers.set('X-Robots-Tag','noindex, noarchive')
  const upstreamLength=Number(headers.get('Content-Length'))
  let length=upstreamLength||Number(headers.get('X-Score-Size'))
  headers.delete('X-Score-Size')
  if(request.method==='HEAD'||!response.body){
    if(length>0)headers.set('Content-Length',String(length))
    return new Response(null,{headers})
  }
  let bytes:ArrayBuffer|undefined
  if(!Number.isSafeInteger(length)||length<1){
    // Older packages may lack both a Content-Length and the size hint.
    bytes=await response.arrayBuffer()
    length=bytes.byteLength
  }
  if(!range||(ifRange&&ifRange!==headers.get('ETag')&&ifRange!==headers.get('Last-Modified'))){
    if(bytes||upstreamLength)return new Response(bytes||response.body,{headers})
    const stream=new FixedLengthStream(length)
    void pipeRange(response.body,stream.writable,0,length-1)
    return new Response(stream.readable,{headers})
  }
  const bounds=mediaRange(range,length)
  if(!bounds){
    if(!bytes)await response.body.cancel()
    headers.delete('Content-Length')
    headers.set('Content-Range','bytes */'+length)
    return new Response(null,{status:416,headers})
  }
  const {start,end}=bounds
  const count=end-start+1
  headers.set('Content-Range',`bytes ${start}-${end}/${length}`)
  headers.set('Content-Length',String(count))
  const init={status:206,headers}
  if(bytes)return new Response(new Uint8Array(bytes,start,count),init)
  if(count===length&&upstreamLength)return new Response(response.body,init)
  // Workers derives Content-Length from a known-size stream, not from a
  // manually assigned header on a general ReadableStream.
  const stream=new FixedLengthStream(count)
  void pipeRange(response.body,stream.writable,start,end)
  return new Response(stream.readable,init)
 }
}

