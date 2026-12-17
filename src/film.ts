import {guidePins,type Guide} from './annotations'
import type { World } from './world'
import { clamp, smooth, pose } from './math'
import { type Edition, duration, fromSeconds, toSeconds, yearAt, fullDate, yearLabel, viewAt, shotIndex, chapters, chapterIndex, END } from './time'
import { eventAt, events, type Event } from './story'

type Context = CanvasRenderingContext2D
const gold = '#ffdc9f', white = '#fffaf0', ink = '#06191e'
const serif = (n:number,i=false) => (i?'italic ':'')+'420 '+n+'px Newsreader'
const sans = (n:number,b=480) => b+' '+n+'px "DM Sans"'
const width=1920,height=1080
const mark=new Path2D('M2 28Q16 26 24 17L30 9 36 17Q44 26 58 28M2 33Q15 30 26 22L30 18 34 22Q45 30 58 33M30 19V2L40 5 30 7M18 33h24M15 34v-3m30 3v-3M3 34h7m40 0h7')
function logo(c:Context,x:number,y:number,s=1){
 c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle=gold;c.lineWidth=2;c.lineJoin='round';c.lineCap='round';c.stroke(mark);c.restore()
}
function type(c:Context,font:string,line:string,x:number,y:number,color=white,spacing=0){
 c.font=font;c.fillStyle=color;c.letterSpacing=spacing+'px';c.fillText(line,x,y)
}
function split(c:Context,str:string,font:string,extent:number){
 c.font=font;c.letterSpacing='0px'
 if(c.measureText(str).width<=extent*.86)return [str]
 let best:string[]=[str],cost=Infinity
 for(let k=1;k<str.length-1;k++){
  if(str[k]!==' ')continue
  const a=str.slice(0,k),b=str.slice(k+1)
  const p=c.measureText(a).width,q=c.measureText(b).width
  const score=Math.abs(p-q-52)-(/[.!?]$/.test(a)?215:/[,–]$/.test(a)?94:0)
  if(p<=extent&&q<=extent&&score<cost){cost=score;best=[a,b]}
 }
 if(best.length===1&&c.measureText(str).width>extent)throw Error('Text outside film safe area '+str)
 return best
}
function gradient(c:Context,x:number,y:number,x2:number,y2:number,steps:[number,number][]){
 const g=c.createLinearGradient(x,y,x2,y2)
 for(const [p,a] of steps)g.addColorStop(p,`rgba(4,21,28,${a})`)
 c.fillStyle=g;c.fillRect(0,0,width,height)
}
function heading(c:Context,edition:Edition,thumb=false){
 gradient(c,0,0,1590,0,[[0,.77],[.22,.61],[.78,.08],[1,0]])
 gradient(c,0,1080,0,250,[[0,.51],[1,0]])
 logo(c,110,thumb?188:271,thumb?1.75:1.23)
 type(c,sans(thumb?34:23,630),'A 3D HISTORY',thumb?245:212,thumb?242:308,gold,4.45)
 type(c,serif(thumb?237:185),'Canberra',101,thumb?504:513,white,thumb?-8:-6)
 type(c,serif(thumb?230:180,true),'through time',103,thumb?716:678,gold,thumb?-8:-6)
 const extra=edition==='tour'?'Short cut':''
 if(thumb){
  c.fillStyle=gold;c.fillRect(114,811,74,3)
  type(c,sans(45,560),extra||'From river to capital',219,827)
 }else{
  type(c,sans(30,510),'Before colonisation to December 2026',114,765)
  if(extra)type(c,sans(21,670),extra.toUpperCase(),115,833,gold,3.5)
 }
}
function labels(c:Context,pins:Guide[]){
 for(const {text,left,top,length,alpha} of pins){
  c.save();c.translate(left,top)
  c.globalAlpha=alpha
  c.textAlign='center';c.shadowColor='#0a171c';c.shadowBlur=9;c.shadowOffsetY=2
  c.fillStyle=c.strokeStyle=gold;c.lineWidth=2.3
  c.beginPath();c.arc(0,0,5.6,0,Math.PI*2);c.fill()
  c.beginPath();c.moveTo(0,-3);c.lineTo(0,-length);c.stroke()
  c.font=sans(27,590);c.letterSpacing='.45px'
  c.strokeStyle='rgba(11,29,38,.55)';c.lineWidth=2.65;c.lineJoin='round'
  c.strokeText(text,0,-length-12)
  type(c,c.font,text,0,-length-12,white,.45)
  c.restore()
 }
}
function mainTitles(c:Context,e:Event){
 const ch=chapterIndex(e.start)
 gradient(c,0,1080,0,651,[[0,.92],[.22,.82],[.5,.6],[.73,.26],[1,0]])
 c.save();c.shadowBlur=12;c.shadowColor='#071620ae';c.shadowOffsetY=2
 // A date here describes the event. The live date in the atlas follows the
 // simulation, which sometimes begins well before the opening ceremony.
 c.fillStyle=gold;c.fillRect(97,824,50,2.5)
 type(c,sans(23,680),e.stamp.toUpperCase(),163,833,gold,3.3)
 type(c,serif(67),e.title,94,909,white,-1.15)
 const f=sans(32,475)
 for(const [i,line] of split(c,e.caption,f,1320).entries())type(c,f,line,98,959+i*41)
 c.textAlign='right'
 type(c,sans(21,650),String(ch+1).padStart(2,'0')+'   /   07',1821,956,gold,1.7)
 type(c,sans(22,500),chapters[ch][1],1821,996)
 c.restore()
}
function credits(c:Context){
 c.save()
 c.beginPath();c.rect(840,0,1080,745);c.clip()
 gradient(c,1920,0,865,0,[[0,.84],[.46,.71],[1,0]])
 c.globalCompositeOperation='destination-in'
 gradient(c,0,0,0,745,[[0,1],[.71,1],[1,0]])
 c.restore()
 c.textAlign='right'
 type(c,sans(22,660),'A HISTORICAL RECONSTRUCTION',1821,110,gold,2.8)
 type(c,sans(26),'Terrain and city data',1821,169)
 type(c,sans(24),'ACTmapi © Australian Capital Territory',1821,210)
 type(c,sans(24),'© OpenStreetMap contributors  ·  Overture Maps',1821,245)
 type(c,sans(24),'Copernicus DEM  ·  DLR  ·  Microsoft',1821,280)
 type(c,sans(26,590),'Music by Geoff Knorr',1821,352,gold)
 type(c,sans(24),'Australia  ·  Sid Meier’s Civilization VI',1821,389)
 type(c,sans(22),'Landscapes, dates and buildings include estimates.',1821,463)
 type(c,sans(22),'Sources and credits in the description.',1821,497)
 c.textAlign='left'
}
function canvas(w:number,h:number,alpha=false){
 const element=document.createElement('canvas')
 element.width=w;element.height=h
 const ctx=element.getContext('2d',{alpha})!
 ctx.scale(w/width,h/height)
 return ctx
}
const tick=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms))
export async function director(w:World){
 const options=new URLSearchParams(location.search)
 const W=+(options.get('w')||3840),H=W*9/16
 const frame=canvas(W,H),ui=canvas(W,H,true),final=canvas(W,H,true),title=canvas(W,H,true)
 w.quality=+(options.get('quality')||1.18)
 w.resize(W,H,1)
 await Promise.all([w.terrain.detail(), ...[serif(60),serif(80,true),sans(33),sans(23,660)].map(v=>document.fonts.load(v))])
 for(const e of events)split(ui,e.caption,sans(32,475),1320)
 const light=w.air.light
 light.shadow.mapSize.set(4096,4096)
 let lastCard='',lastTitle='',lastShadowFrame=-1
 const paint=(dest:Context,from:Context|HTMLCanvasElement,alpha=1)=>{
  if(alpha<=0)return
  dest.globalAlpha=alpha
  dest.drawImage('canvas' in from?from.canvas:from,0,0,width,height)
  dest.globalAlpha=1
 }
 async function scene(t:number,into:Context,cover?:Edition){
  const v=cover?(cover==='tour'?pose(180,966,55,1135,-44,18.1):pose(694,165,129,772,150,9)):viewAt(t),y=yearAt(t)
  w.view(v,y)
  for(let k=0;k<1500;k++){
   w.city.update(w.camera,y,w.quality)
   w.trees.update(w.camera,w.quality)
   if(w.city.failed||w.trees.failed)throw Error(w.city.failed||w.trees.failed)
   if(!w.city.pending&&!w.trees.pending)break
   if(k===1499)throw Error('Tile load timeout')
   await tick(16)
  }
  // Three refreshes a camera's shadow map once per animation frame.
  // The encoder can request several different poses in a single tick.
  if(lastShadowFrame===w.renderer.info.frame)await new Promise(requestAnimationFrame)
  lastShadowFrame=w.renderer.info.frame
  w.draw(y,v,t)
  into.filter='saturate(1.16) contrast(1.085)'
  paint(into,w.canvas)
  into.filter='none'
 }
 async function draw(seconds:number,edition:Edition,mode='film'){
  const t=fromSeconds(seconds,edition)
  const e=eventAt(t)
  const at=toSeconds(e.start,edition)
  const i=shotIndex(t)
  const dt=seconds-at
  const tail=duration(edition)-seconds
  const fade=Math.min(.46,(toSeconds(events[i+1]?.start??END,edition)-at)*.078)
  // One 3D camera sample per frame. Only the typography changes opacity.
  await scene(mode==='thumbnail'&&edition==='long'?464.2:t,frame,mode==='thumbnail'?edition:undefined)
  if(mode==='clean')return
  if(mode==='thumbnail'){heading(frame,edition,true);return}

  labels(frame,guidePins(w.camera,t,width,height,true,false,true))
  const precise=t>=225&&t<269
  const running=(t>=55&&t<95)||(t>=100&&t<113)||(t>=140&&t<174)||(t>=188&&t<205)||(t>=216&&t<225)||(t>=284&&t<300)||(t>=322&&t<335)||(t>=339&&t<364)||(t>=375&&t<379)||(t>=391&&t<401)||(t>=411&&t<423)||(t>=435&&t<440)||(t>=445&&t<449)
  if((precise||running)&&dt>.1){
   frame.save()
   frame.globalAlpha=smooth(.1,.6,dt)*smooth(0,.27,toSeconds(events[i+1].start,edition)-seconds)
   gradient(frame,0,0,0,175,[[0,.57],[1,0]])
   frame.textAlign='right'
   type(frame,sans(precise?31:35,590),precise?fullDate(yearAt(t)):yearLabel(yearAt(t)),1821,86,white,1)
   frame.restore()
  }
  if(lastCard!==e.id){
   ui.clearRect(0,0,width,height)
   mainTitles(ui,e)
   lastCard=e.id
  }
  if(lastTitle!==edition){
   title.clearRect(0,0,width,height)
   heading(title,edition)
   final.clearRect(0,0,width,height)
   credits(final)
   lastTitle=edition
  }
  const intro=1-smooth(4,5.3,seconds)
  if(intro>0)paint(frame,title,intro)
  const left=toSeconds(events[i+1]?.start??END,edition)-seconds
  const alpha=(1-intro)*smooth(0,fade,dt)*(i===events.length-1?1:smooth(0,fade*.8,left))
  if(alpha>.001){
   paint(frame,ui,alpha)
   frame.globalAlpha=alpha*.42
   frame.fillStyle=white;frame.fillRect(98,1031,1724,1.7)
   frame.globalAlpha=alpha
   frame.fillStyle=gold;frame.fillRect(98,1030.5,1724*seconds/duration(edition),2.7)
   frame.globalAlpha=1
  }
  if(i===events.length-1)paint(frame,final,smooth(.56,1.33,dt))
  frame.globalAlpha=1-smooth(0,.85,Math.min(seconds,tail))
  if(frame.globalAlpha>0){frame.fillStyle=ink;frame.fillRect(0,0,width,height)}
  frame.globalAlpha=1
 }
 async function encode(start:number,end:number,edition:Edition,fps=24,bitrate=42000000){
  let error:any=null,frames=0,tail=Promise.resolve()
  let chunks:ArrayBuffer[]=[],size=0
  const send=()=>{
   if(!chunks.length)return
   const data=new Blob(chunks)
   chunks=[];size=0
   tail=tail.then(async()=>{
    if(error)return
    const r=await fetch('/__encode',{method:'POST',body:data})
    if(!r.ok)throw Error('Video transfer status '+r.status)
    await r.arrayBuffer()
   }).catch(e=>{error=e})
  }
  const config:VideoEncoderConfig={codec:'avc1.640033',width:W,height:H,framerate:fps,bitrate,latencyMode:'realtime',hardwareAcceleration:'prefer-hardware',avc:{format:'annexb'}}
  if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('4K H.264 hardware encoding is unavailable')
  const enc=new VideoEncoder({
   output:chunk=>{
    const buf=new ArrayBuffer(chunk.byteLength)
    chunk.copyTo(buf);chunks.push(buf)
    size+=buf.byteLength;frames++
    if(size>3200000)send()
   },error:e=>{error=e}
  })
  enc.configure(config)
  const since=performance.now()
  const usec=(i:number)=>Math.round(i*1e6/fps)
  try{
   for(let i=start;i<end;i++){
    while(enc.encodeQueueSize>6&&!error)await tick(2)
    if(error)throw error
    await draw(i/fps,edition)
    const v=new VideoFrame(frame.canvas,{timestamp:usec(i),duration:usec(i+1)-usec(i)})
    enc.encode(v,{keyFrame:(i-start)%(fps*2)===0});v.close()
    if((i+1-start)%(fps*4)===0){console.log('RENDER',edition,i+1,end,((i+1-start)*1000/(performance.now()-since)).toFixed(2)+' fps');await tail}
   }
   await enc.flush()
   send();await tail
   if(error)throw error
   if(frames!==end-start)throw Error('Frame mismatch '+frames+' / '+(end-start))
   return {frames,elapsed:(performance.now()-since)/1000}
  }finally{if(enc.state!=='closed')enc.close()}
 }
 Object.assign(window,{film:{encode,async preview(t:number,e:Edition='long',mode='film',w=1920){
  await draw(toSeconds(t,e),e,mode)
  const temp=canvas(w,w*9/16)
  temp.imageSmoothingQuality='high'
  paint(temp,frame)
  return temp.canvas.toDataURL('image/jpeg',.958)
 }}})
}
