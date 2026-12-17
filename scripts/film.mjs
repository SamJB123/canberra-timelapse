// Render a self-contained, immutable build in deterministic, resumable pieces.
import {browserTest} from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import http from 'node:http'
import {once} from 'node:events'
import {performance} from 'node:perf_hooks'
const mode=process.argv[2]||'both'
if(!['both','tour','long','proof','test','thumbs','mux'].includes(mode))throw Error('Use pnpm film [both|tour|long|proof|test|thumbs|mux].')
const final=process.env.FILM_OUT||'output/YouTube'
const fps=24
const env=process.env
const secondsPerBlock=20
const W=Number(env.FILM_WIDTH||3840),quality=Number(env.QUALITY||1.18)
const rate=Number(env.BITRATE||42000000)
const fingerprint=createHash('sha256')
function digest(dir){
 for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=dir+'/'+e.name
  if(e.isDirectory())digest(p)
  else if(/\.(js|css|gz|json|woff2)$/.test(p))fingerprint.update(p).update(fs.readFileSync(p))
 }
}
digest('dist')
const hash=fingerprint.update(JSON.stringify({fps,W,quality,rate})).digest('hex').slice(0,14)
const version='data/stage/film/'+hash
fs.mkdirSync(final,{recursive:true})
fs.mkdirSync(version,{recursive:true})
if(!fs.existsSync(version+'/site/index.html'))fs.cpSync('dist',version+'/site',{recursive:true})
const root=path.resolve(version,'site')
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml'}
let local,sink=null,bytes=0
const server=http.createServer((req,res)=>{
 const deny=(status=404)=>{res.writeHead(status);res.end()}
 const url=new URL(req.url,local)
 if(url.origin+'/'!==local||req.headers.host!==url.host)return deny(403)
 if(req.method==='POST'&&url.pathname==='/__encode'){
  if(!sink||req.headers.origin!==url.origin||Number(req.headers['content-length'])>18000000)return deny(403)
  const dest=sink
  req.on('data',chunk=>{fs.writeSync(dest,chunk);bytes+=chunk.length})
  req.once('end',()=>{res.writeHead(200,{'Content-Length':0});res.end()})
  return
 }
 if(req.method!=='GET')return deny(405)
 const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
 if(!file.startsWith(root+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return deny()
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':fs.statSync(file).size,'Cache-Control':'private,max-age=40000'})
 const stream=fs.createReadStream(file)
 stream.on('error',()=>res.destroy())
 res.on('close',()=>stream.destroy());stream.pipe(res)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
local='http://127.0.0.1:'+server.address().port+'/'
env.APP_URL=local
console.log('SITE',version,'SIZE',W,'BITRATE',rate,'MODE',mode)
let browser,page,errors
async function open(){
 if(browser)await browser.close()
 ;({browser,page,errors}=await browserTest({query:'?film&w='+W+'&quality='+quality,width:1600,height:900}))
 page.on('crash',()=>console.error('Renderer terminated'))
 await page.waitForFunction(()=>window.ready||document.getElementById('app').textContent!=='',null,{timeout:45000})
 const problem=await page.evaluate(()=>document.getElementById('app').textContent)
 if(problem)throw Error(problem)
}
async function check(){
 if(errors?.length)throw Error('Renderer reported '+errors[0])
 if(!await page.evaluate(()=>window.world.backend==='WebGPU'))throw Error('Film export requires the tested WebGPU backend')
}
async function still(t,file,e='tour',style='film',width=1920){
 const data=await page.evaluate(args=>window.film.preview(...args),[t,e,style,width])
 await check()
 const bytes=Buffer.from(data.split(',')[1],'base64')
 fs.writeFileSync(file+'.jpg',bytes)
 console.log('STILL',t,file,bytes.length)
}
const fileBase=e=>final+(e==='long'?'/01-Canberra-through-time-13m20s':'/02-Canberra-through-time-08m00s')
async function capture(file,start,end,e){
 const partial=file+'.partial'
 sink=fs.openSync(partial,'w');bytes=0
 let result
 try{
  result=await page.evaluate(args=>window.film.encode(...args),[start,end,e,fps,rate])
  await check()
 }finally{fs.closeSync(sink);sink=null}
 if(result.frames!==end-start||bytes<(end-start)*100)throw Error('Incomplete output')
 const found=Number(execFileSync('ffprobe',['-v','error','-f','h264','-count_packets','-select_streams','v:0','-show_entries','stream=nb_read_packets','-of','csv=p=0',partial]))
 if(found!==result.frames)throw Error('Invalid block '+file+' '+found+' frames')
 fs.renameSync(partial,file)
 fs.writeFileSync(file+'.json',JSON.stringify({hash,edition:e,bytes,frames:found,start,end,elapsed:result.elapsed}))
 console.log('COMPLETED',new Date().toISOString(),file,bytes,found,(found/result.elapsed).toFixed(2)+'fps')
}
function joinFiles(list,target){
 const fd=fs.openSync(target,'w')
 try{for(const file of list)fs.writeFileSync(fd,fs.readFileSync(file))}finally{fs.closeSync(fd)}
}
function mux(source,dest,e,duration,offset=0){
 const args=['-nostdin','-y','-v','error','-f','h264','-r',String(fps),'-i',source,'-ss',String(offset),'-i','.local/'+e+'.wav','-map','0:v:0','-map','1:a:0','-t',String(duration),'-c:v','copy','-bsf:v','setts=ts=N:duration=1,h264_metadata=tick_rate=48:transfer_characteristics=1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-ar','48000','-b:a','384k','-metadata','title=Canberra through time'+(e==='tour'?' · Short cut':''),'-metadata','comment=Historical 3D reconstruction, December 2026. Music by Geoff Knorr, Australia, Sid Meier’s Civilization VI.','-movflags','+faststart','-video_track_timescale','24000',dest+'.partial.mp4']
 execFileSync('ffmpeg',args,{stdio:'inherit'})
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,pix_fmt,width,height,nb_frames,channels,profile,color_space,color_range,color_transfer,color_primaries,duration,r_frame_rate,has_b_frames,start_time,bit_rate','-of','json',dest+'.partial.mp4']))
 const [v,a]=meta.streams
 console.log('MUX',dest,JSON.stringify(meta.streams))
 if(Number(v.nb_frames)!==Math.round(duration*fps)||v.width!==W||v.height!==W*9/16||v.pix_fmt!=='yuv420p'||v.has_b_frames||v.r_frame_rate!==fps+'/1'||v.color_transfer!=='bt709'||a.channels!==2||Math.abs(a.duration-duration)>.015||Math.abs(v.duration-duration)>.015)throw Error('One or more tracks failed checks')
 fs.renameSync(dest+'.partial.mp4',dest+'.mp4')
}
async function cut(e){
 const duration=e==='tour'?480:800
 const parts=[]
 let n=0
 for(let at=0;at<duration;at+=secondsPerBlock){
  const file=version+'/'+e+'-'+String(at).padStart(4,'0')+'.h264'
  parts.push(file)
  const frames=secondsPerBlock*fps
  if(fs.existsSync(file+'.json')&&fs.existsSync(file)){
   const block=JSON.parse(fs.readFileSync(file+'.json'))
   if(block.frames===frames&&block.bytes===fs.statSync(file).size)continue
  }
  if(mode==='mux')throw Error('Missing '+file)
  if(n%8===0||!browser)await open()
  for(let k=0;k<3;k++){
   try{await capture(file,at*fps,at*fps+frames,e);break}
   catch(err){if(k===2)throw err;console.error('Restarting block',err.message);await open()}
  }
  n++
 }
 const full=version+'/'+e+'.h264'
 joinFiles(parts,full)
 mux(full,fileBase(e),e,duration)
 fs.unlinkSync(full)
}
const t0=performance.now()
try{
 if(mode==='proof'||mode==='test'||mode==='thumbs')await open()
 if(mode==='proof'){
  for(const t of JSON.parse(env.STILLS||'[2.4,8,132,182,222,258,302,305.7,368,476]'))await still(t,'output/'+(env.PREFIX||'proof-')+t,env.EDITION||'tour',env.STYLE||'film',Number(env.OUT_W||1920))
 }else if(mode==='test'){
  const at=Number(env.AT||257),len=Number(env.LEN||3)
  const file=version+'/test.h264'
  const edition=env.EDITION==='tour'?'tour':'long'
  if(at<0||len<=0||at+len>(edition==='long'?800:480))throw Error('Invalid extract')
  await capture(file,at*fps,(at+len)*fps,edition)
  mux(file,'output/test',edition,len,at)
 }else if(mode==='thumbs'){
  for(const e of ['long','tour'])await still(480,fileBase(e),e,'thumbnail',1920)
 }else{
  if(W!==3840)throw Error('Final export uses 3840 px')
  if(mode!=='tour')await cut('long')
  if(mode!=='long')await cut('tour')
 }
}finally{
 if(browser)await browser.close()
 server.closeAllConnections();server.close()
 console.log('Total time',((performance.now()-t0)/1000).toFixed(1)+'s')
}
