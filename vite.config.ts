import {defineConfig,type Connect,type Plugin} from 'vite'
import {createReadStream,existsSync,statSync} from 'node:fs'
import {join} from 'node:path'
import solid from '@solidjs/vite-plugin'

// No audio import or copy step. Only a loopback client can request the two
// prepared editions. A static build remains usable without the optional music.
function soundtracks():Plugin{
 const mount=(server:{middlewares:Connect.Server})=>{
  server.middlewares.use((req,res,next)=>{
   const path=req.url?.split('?')[0]??''
   if(!path.startsWith('/__local_score/')){next();return}
   const allowed=['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress||'')
   if(!allowed||!['GET','HEAD'].includes(req.method||'')||!/^((localhost|127\.0\.0\.1|\[::1\])(:\d+)?)$/.test(req.headers.host||'')){
    res.writeHead(403);res.end();return
   }
   const label=path.split('/')[2]
   const file=join(process.cwd(),'.local',label)
   if(!['tour.mp3','long.mp3'].includes(label)||path!=='/__local_score/'+label||!existsSync(file)){
    res.writeHead(404);res.end();return
   }
   const size=statSync(file).size
   let start=0,end=size-1
   const requested=req.headers.range
   if(requested){
    const match=requested.match(/^bytes=(\d*)-(\d*)$/)
    if(match){
     if(!match[1])start=Math.max(0,size-Number(match[2]))
     else {start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}
    }
    if(!match||start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
   }
   res.writeHead(requested?206:200,{'Accept-Ranges':'bytes','Content-Type':'audio/mpeg','Content-Length':end-start+1,'Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'private, max-age=600'})
   if(req.method==='HEAD'){res.end();return}
   const stream=createReadStream(file,{start,end})
   res.once('close',()=>stream.destroy())
   stream.on('error',e=>res.destroy(e));stream.pipe(res)
  })
 }
 return {name:'private-audio',configureServer:mount,configurePreviewServer:mount}
}
export default defineConfig({
 plugins:[solid(),soundtracks()],
 server:{host:'127.0.0.1',fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.local/**','**/data/raw/**','**/data/stage/**','**/output/**']}},
 resolve:{dedupe:['solid-js','@solidjs/web','three']},
 build:{target:'es2023',chunkSizeWarningLimit:1200,rolldownOptions:{output:{codeSplitting:{groups:[
 {name:'engine',test:/node_modules\/three\/build/}
 ]}}}},
 worker:{format:'es'}
})
