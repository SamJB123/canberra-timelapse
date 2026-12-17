import {basins,localFilling,smallW,smallH,smallX} from './data'
import {guidePins,type Guide} from './annotations'
import * as T from 'three/webgpu'
import {World} from './world'
import {type Pose,pose,initial,clamp,smooth,mix,radians,TODAY} from './math'
import {type Edition,duration,viewAt,fromSeconds,toSeconds,timeAt,yearAt,END,motion,isoDate} from './time'
import {events,eventAt,eventIndex,getEvent,type Event as Moment} from './story'
import {type Place,findPlace,places,visibleAt,visitYear,comparisons} from './places'
import type {BuildingInfo} from './geometry'
export type Panel='index'|'place'|'event'|'evidence'|'settings'|'help'|'date'|'music'|'share'|'building'|'search'|''
export type State='home'|'guided'|'free'
export type Label={place:Place;left:number;top:number}
type Flight={a:Pose;b:Pose;start:number;duration:number}
const c3=new T.Vector3()
function remembered(key:string){
 try{return localStorage.getItem('canberra.'+key)}catch{return null}
}
function save(key:string,v:string){
 try{localStorage.setItem('canberra.'+key,v)}catch{}
}
export const landing=pose(200,919,56,1150,-44,17.8)
function homeView(){
 return innerWidth/innerHeight<.88?pose(215,1199,-97,1089,-35.8,20):{...landing}
}
const delays=(i:number)=>new Promise<void>(resolve=>setTimeout(resolve,i))
export class Session{
 world:World
 left:HTMLCanvasElement
 audio=new Audio()
 backend=''
 mode:State='home'
 panel:Panel=''
 ready=false
 started=false
 failure=''
 progress='Preparing the terrain'
 readyAudio=false
 busy=false
 playing=false
 muted=remembered('muted')==='yes'
 volume=clamp(Number(remembered('volume')??.82))
 speed=1
 edition:Edition=remembered('edition')==='tour'?'tour':'long'
 panelDate:'main'|'other'='main'
 time=END
 comparing=false
 compareYear=1958.36
 split=.5
 pose={...landing}
 selected?:Place
 building?:BuildingInfo
 selectedEvent?:Moment
 showLabels=true
 showPanel=true
 strict=false
 plan=true
 traced=false
 clean=false
 labels:Label[]=[]
 guides:Guide[]=[]
 held=false
 reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 modest=innerWidth<800||navigator.hardwareConcurrency<=4
 quality:'auto'|'high'|'low'='auto'
 message=''
 sharing=''
 private savedBuilding=''
 buildingPin?:{x:number;y:number}
 private msgTimer=0
 private urlTimer=0
 private last=0
 private lastUi=0
 private lastDraw=0
 private intent=0
 private dirty=true
 private newData=true
 private flight?:Flight
 private audioStart=0
 private audioAttempt=0
 private audioTarget:number|null=null
 private audioRetry=false
 private localMix=''
 private fallbackMix?:AbortController
 private scoreRoot='/__local_score/'
 private handle=0
 private compareDirty=true
 private currentPanelOrigin?:HTMLElement
 private meters=0
 private motionStart=0
 private measured=0
 private frames:number[]=[]
 frameRate=0
 fullscreen=false
 notify=()=>{}
 constructor(canvas:HTMLCanvasElement){
  this.world=new World(canvas)
  this.left=document.createElement('canvas');this.left.id='compareView';this.left.hidden=true
  this.left.setAttribute('aria-hidden','true')
  canvas.after(this.left)
  this.audio.preload='none'
  this.audio.volume=this.volume
  this.audio.muted=this.muted
  this.audio.onerror=()=>{
    if(!this.readyAudio)return
    this.readyAudio=false;this.toast('The soundtrack could not be loaded. The tour will continue without music.')
  }
  this.pose=homeView()
  this.restore()
 }
 get year(){return yearAt(this.time)}
 get event(){return eventAt(this.time)}
 get elapsed(){return toSeconds(this.time,this.edition)}
 get length(){return duration(this.edition)}
 get landed(){return this.mode==='home'}
 get active(){return this.ready&&!this.failure}
 get yAngle(){return ((-this.pose.yaw)%360+360)%360}
 get placeLabel(){return this.selected?.name||this.event.title}
 get pitchLimits(){return this.pose.range>18000?22:4}
 get sourceView(){return this.panelDate==='other'?this.compareYear:this.year}
 get goalCamera(){return this.mode==='guided'?viewAt(this.time,this.reduce):this.pose}
 get budget(){return this.quality==='high'?1.16:this.quality==='low'?.48:this.modest?.56:.83}
 async init(){
  this.started=true
  const w=this.world
  this.setupEvents()
  this.loadAudio()
  try{
   await w.init()
   this.backend=w.backend
   this.resize()
   w.redraw=()=>{this.newData=true}
   this.progress='Lighting the valley'
   this.notify()
   this.paint()
   this.progress='Placing streets and trees'
   this.notify()
   const start=performance.now()
   while((w.city.pending||w.trees.pending)&&performance.now()-start<1350){
    await delays(65)
    if(this.newData)this.paint()
   }
   this.ready=true;this.progress='';this.dirty=true
   this.notify()
   this.handle=requestAnimationFrame(this.frame)
   Object.assign(window,{ready:true})
   if(!this.modest)w.terrain.detail().then(()=>{this.newData=true}).catch(()=>{})
  }catch(e){
   this.failure=e instanceof Error?e.message:String(e)
   console.error(e)
   this.notify()
  }
 }
 async loadAudio(){
  // The site packaging step only includes a tag when BOTH verified,
  // edited mixes are present. Start media on the play gesture, not load.
  const hosted=document.querySelector<HTMLMetaElement>('meta[name="canberra-score"]')?.content
  if(hosted&&/^\/score\/[a-f0-9]{12}\/$/.test(hosted)){
   this.scoreRoot=hosted;this.readyAudio=true;this.useAudio();this.notify();return
  }
  if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return
  try{
   const ok=await Promise.all(['tour','long'].map(v=>fetch('/__local_score/'+v+'.mp3',{method:'HEAD'}).then(r=>r.ok&&!!r.headers.get('Content-Type')?.includes('audio/'))))
   this.readyAudio=ok.every(Boolean)
   if(this.readyAudio)this.useAudio()
  }catch{this.readyAudio=false}
  this.notify()
 }
 private useAudio(){
  if(!this.readyAudio)return
  this.audioAttempt++
  this.fallbackMix?.abort()
  this.fallbackMix=undefined
  this.audioTarget=null
  if(this.localMix)URL.revokeObjectURL(this.localMix)
  this.localMix=''
  this.audio.src=this.scoreRoot+this.edition+'.mp3'
  this.audio.playbackRate=this.speed
  this.audio.volume=this.volume
  this.audio.muted=this.muted
  if(this.playing)this.syncMusic()
 }
 private syncMusic(){
  if(!this.readyAudio||!this.playing||this.muted||this.fallbackMix)return
  const player=this.audio
  const target=this.elapsed
  const attempt=++this.audioAttempt
  this.audioStart=performance.now()
  this.audioRetry=false
  // Normal resume must leave the decoder at its paused position. Assigning
  // currentTime can reset a non-seekable media resource back to zero.
  const jump=player.ended||Math.abs(player.currentTime-target)>.16
  this.audioTarget=jump?target:null
  if(jump)player.currentTime=target
  player.playbackRate=this.speed
  void player.play().catch(e=>{
   if(e.name==='AbortError'||attempt!==this.audioAttempt||!this.playing||this.fallbackMix)return
   this.muted=true;player.pause()
   this.toast('Tap the speaker to enable music.')
  })
 }
 // A proxy or a static host can ignore HTTP ranges. On an actual failed
 // seek, fall back once to a seekable local object URL for this edition.
 private async bufferedMusic(){
  if(this.fallbackMix||this.localMix)return
  const controller=new AbortController()
  this.fallbackMix=controller
  this.audio.pause()
  this.toast('Preparing the music at this point in the tour…')
  try{
   const response=await fetch(this.scoreRoot+this.edition+'.mp3',{signal:controller.signal})
   if(!response.ok||!response.headers.get('content-type')?.includes('audio/'))throw Error('Mix unavailable')
   const mix=await response.blob()
   if(controller.signal.aborted)return
   this.fallbackMix=undefined
   this.audio.src=this.localMix=URL.createObjectURL(mix)
   this.syncMusic()
  }catch{
   if(controller.signal.aborted)return
   this.fallbackMix=undefined;this.muted=true
   this.toast('Music unavailable. Continuing from the selected moment.')
  }
 }
 private musicTime(now:number,next:number){
  const player=this.audio
  if(!this.readyAudio||this.muted)return next
  const elapsed=this.elapsed
  if(this.fallbackMix)return elapsed
  if(player.ended&&elapsed>this.length-1)return this.length
  const ready=!player.paused&&!player.seeking&&player.readyState>=2
  if(ready){
   const offset=player.currentTime-(this.audioTarget??elapsed)
   // Some browsers report an initial currentTime of zero even after a
   // nonzero seek. Never feed a failed seek back into the camera clock.
   if(offset>=-.18&&(this.audioTarget===null||offset<Math.max(1,(now-this.audioStart)/1000*this.speed+1))){
    this.audioTarget=null;this.audioStart=now
    return Math.max(elapsed,player.currentTime)
   }
   if(!this.audioRetry&&player.seekable.length&&player.seekable.end(player.seekable.length-1)>=elapsed){
    this.audioRetry=true
    player.currentTime=elapsed
    return elapsed
   }
   if(!this.localMix&&now-this.audioStart>200){
    void this.bufferedMusic()
    return elapsed
   }
  }
  if(now-this.audioStart>15000){
   this.muted=true;player.pause()
   this.toast('Music stalled. Tap the speaker to retry.')
   return next
  }
  return elapsed
 }
 private frame=(now:number)=>{
  this.handle=requestAnimationFrame(this.frame)
  if(!this.ready||document.hidden)return
  const dt=Math.min(.26,Math.max(0,(now-(this.last||now))/1000));this.last=now
  if(this.playing){
   const next=this.musicTime(now,this.elapsed+dt*this.speed)
   this.time=fromSeconds(next,this.edition)
   if(this.time>=END-.0002){
    this.time=END;this.pause()
    this.held=false
    this.toast('End of the tour · Explore the city or replay')
   }
   if(this.mode==='guided')this.pose=viewAt(this.time,this.reduce)
   this.dirty=true
  }
  if(this.flight){
   const q=clamp((now-this.flight.start)/this.flight.duration)
   const {a,b}=this.flight
   this.pose=motion(a,b,smooth(0,1,q))
   const distance=Math.hypot(a.x-b.x,a.z-b.z)
   this.pose.range+=Math.sin(q*Math.PI)*.39*distance
   if(q>=1){this.pose={...b};this.flight=undefined;this.bookmark()}
   this.dirty=true
  }
  if(this.dirty||(this.newData&&now-this.lastDraw>110)){
   const prev=this.lastDraw
   this.paint()
   this.lastDraw=now
   if(this.playing&&prev&&now-prev<450){
    this.frames.push(now-prev);if(this.frames.length>45)this.frames.shift()
    if(this.frames.length>12)this.frameRate=1000*this.frames.length/this.frames.reduce((a,b)=>a+b,0)
   }
   if(now-this.lastUi>45||!this.playing||this.time===END){this.lastUi=now;this.notify()}
  }
 }
 /** The second date is saved immediately into a separate canvas. Moving the
  * divider then needs only CSS clipping, with zero geometry or camera work. */
 paint(){
  const w=this.world
  this.newData=false;this.dirty=false
  w.works.showDesign=this.plan
  w.quality=this.budget
  const v=this.pose,t=this.reduce?0:this.time
  if(this.comparing){
   const c=this.left
   if(c.width!==w.canvas.width||c.height!==w.canvas.height){
    c.width=w.canvas.width;c.height=w.canvas.height
   }
   w.draw(this.compareYear,v,this.reduce?0:timeAt(this.compareYear),this.strict,this.year,true)
   const ctx=c.getContext('2d',{alpha:false})!
   ctx.drawImage(w.canvas,0,0)
   c.hidden=false;this.clip()
  }else this.left.hidden=true
  w.draw(this.year,v,t,this.strict,this.comparing?this.compareYear:0)
  this.busy=!!(w.city.pending||w.trees.pending)
  const fail=w.city.failed||w.trees.failed
  if(fail&&!this.message&&!this.failure){this.failure='A map tile could not be loaded. '+fail;this.pause()}
  if(this.savedBuilding){
   const b=w.city.selected(this.savedBuilding,this.comparing?[this.compareYear,this.year]:[this.year],this.strict)
   if(b){this.building=b;this.panel='building';this.savedBuilding=''}
   else if(!this.busy){
    this.savedBuilding=''
    this.toast('This building isn’t available at the saved date and viewpoint.')
   }
  }
  this.buildingPin=undefined
  if(this.panel==='building'&&this.building){
   const b=this.building
   const pt=c3.set(b.x,b.y,b.z).project(w.camera)
   if(pt.z<1&&pt.z>0)this.buildingPin={x:(pt.x+1)*innerWidth/2,y:(1-pt.y)*innerHeight/2}
  }
  this.locate()
 }
 private clip(){this.left.style.clipPath='inset(0 '+(100-this.split*100)+'% 0 0)'}
 resize(){
  if(!this.world.terrain)return
  if(this.landed)this.pose=homeView()
  const maxPixels=this.quality==='high'?4200000:this.quality==='low'?850000:this.modest?1050000:2450000
  const pr=Math.min(devicePixelRatio,Math.sqrt(maxPixels/(innerWidth*innerHeight)),2.2)
  this.world.resize(innerWidth,innerHeight,pr)
  this.dirty=true
  this.notify()
 }
 private target(x:number,z:number){
  const g=this.world.terrain.ground
  const surface=g.height(x,z,this.year)
  const b=z<0?0:1,u=Math.round((x-smallX)/4),v=Math.round((z-basins[b].z)/4)
  if(u>=0&&v>=0&&u<smallW&&v<smallH){
   const h=localFilling(this.year,b)
   if(g.inland[b].flood[v*smallW+u]*.01>basins[b].level-h)return Math.max(surface,h)
  }
  const wet=g.hydro.water(x,z,this.year)
  if(wet!==null)return Math.max(surface,wet)
  return surface
 }
 private locate(){
  this.guides=this.mode==='guided'&&!this.comparing&&this.showLabels&&!this.clean?
   guidePins(this.world.camera,this.time,innerWidth,innerHeight,this.plan,this.strict):[]
  if(this.clean||this.comparing||!this.showLabels||this.landed||this.mode==='guided'){this.labels=[];return}
  const width=innerWidth,height=innerHeight,free:Label[]=[]
  const candidates:Label[]=[]
  for(const place of places){
   if(!visibleAt(place,this.year)||place.id==='design'&&!this.plan)continue
   const camera=this.world.camera
   c3.set(place.x,place.roof,place.z)
   if(c3.distanceTo(camera.position)>(place.priority>3?4040:15900)||c3.distanceTo(camera.position)<place.range*1.4)continue
   c3.project(camera)
   if(c3.z>1||c3.z<0)continue
   const left=(c3.x+1)*.5*width,top=(1-c3.y)*.5*height
   if(left<91||left>width-98||top<131||top>height-(width<760?196:168))continue
   candidates.push({left,top,place})
  }
  candidates.sort((a,b)=>a.place.priority-b.place.priority||Math.abs(a.left-width*.5)-Math.abs(b.left-width*.5))
  for(const pin of candidates){
   if(free.some(p=>Math.abs(p.left-pin.left)<176&&Math.abs(p.top-pin.top)<62))continue
   free.push(pin);if(free.length===(width<640?3:8))break
  }
  this.labels=free
 }
 update(link=true){
  this.dirty=true
  this.notify()
  if(link)this.bookmark()
 }
 toast(message:string){
  clearTimeout(this.msgTimer)
  this.message=message
  this.notify()
  this.msgTimer=window.setTimeout(()=>{this.message='';this.notify()},3200)
 }
 mute(){
  this.muted=!this.muted;this.audio.muted=this.muted
  if(!this.muted&&this.volume<=0)this.setVolume(.65)
  if(this.muted)this.audio.pause()
  else this.syncMusic()
  save('muted',this.muted?'yes':'no')
  this.notify()
 }
 setVolume(value:number){
  this.volume=clamp(value);this.audio.volume=this.volume
  if(this.muted&&this.volume>0)this.mute()
  save('volume',String(this.volume))
  this.notify()
 }
 chooseEdition(edition:Edition){
  if(edition!==this.edition){
   this.edition=edition;save('edition',edition)
   this.useAudio()
   this.update()
  }
 }
 setSpeed(speed:number){
  this.speed=clamp(speed,.5,4)
  this.audio.playbackRate=this.speed
  this.notify()
 }
 open(panel:Panel){
  if(panel&&panel!=='music'&&panel!=='settings')this.pause()
  if(panel&&!this.panel)this.currentPanelOrigin=document.activeElement as HTMLElement
  this.panel=panel
  this.clean=false
  this.update()
  requestAnimationFrame(()=>{
   if(!this.panel){this.currentPanelOrigin?.focus?.({preventScroll:true});this.currentPanelOrigin=undefined}
   else (document.querySelector('.drawer [autofocus]')||document.querySelector('.drawer h2'))?.closest<HTMLElement>('*')?.focus({preventScroll:true})
  })
 }
 home(){
  this.pause();this.mode='home';this.time=END;this.comparing=false;this.clean=false
  this.pose=homeView();this.panel='';this.flight=undefined;this.selected=undefined;this.update()
 }
 pause(){
  this.audioAttempt++
  this.audio.pause()
  if(!this.playing)return
  this.playing=false;this.bookmark();this.notify()
 }
 play(){
  if(!this.active)return
  if(this.playing){this.pause();return}
  if(this.landed||this.time>=END-.0001){
   this.mode='guided';this.time=0
  }
  this.flight=undefined;this.panel='';this.comparing=false;this.selected=undefined
  if(this.mode==='guided')this.pose=viewAt(this.time,this.reduce)
  this.playing=true;this.last=performance.now()
  this.frames=[]
  this.syncMusic();this.update()
 }
 follow(run=false){
  this.pause()
  this.mode='guided';this.comparing=false;this.panel='';this.flight=undefined
  this.pose=viewAt(this.time,this.reduce);this.selected=undefined;this.update()
  if(run)this.play()
 }
 explore(){
  this.pause();this.flight=undefined;this.mode='free';this.panel='';this.update()
 }
 seek(t:number,follow?:boolean){
  this.pause();this.flight=undefined
  if((follow??this.landed)&&!this.comparing)this.mode='guided'
  this.time=clamp(t,0,END)
  if(this.mode==='guided')this.pose=viewAt(this.time,this.reduce)
  this.update()
 }
 goEvent(e:Moment,detail=false){
  this.selected=undefined;this.selectedEvent=e
  this.comparing=false;this.mode='guided';this.panel=''
  this.seek(e.focus,true)
  if(detail)this.open('event')
 }
 advance(dir:number){
  const i=eventIndex(this.time)
  this.goEvent(events[clamp(i+dir,0,events.length-1)])
 }
 aboutEvent(e=this.event){this.selected=undefined;this.selectedEvent=e;this.open('event')}
 jump(p:Place,goToDate=false,show=true){
  this.pause()
  if(this.landed){this.mode='free';this.pose=homeView()}
  if(goToDate)this.time=timeAt(visitYear(p))
  this.mode='free';this.selected=p
  const target={...p.view}
  if(p.suburb)target.y=this.target(target.x,target.z)+9
  this.fly(target)
  this.open(show?'place':'')
 }
 fly(b:Pose){
  const a={...this.pose}
  const d=Math.hypot(b.x-a.x,b.z-a.z)
  if(this.reduce||d>9000){this.pose={...b};this.flight=undefined}
  else this.flight={a,b:{...b},start:performance.now(),duration:clamp(540+d*.077,540,1180)}
  this.update()
 }
 dates(other=false){
  this.panelDate=other?'other':'main';this.open('date')
 }
 setDate(y:number,close=true){
  if(this.panelDate==='other'&&this.comparing){
   this.compareYear=clamp(y,1800,TODAY);this.update()
  }else this.seek(timeAt(y))
  if(close)this.open('')
 }
 comparePlace(p:Place){
  const pair=comparisons[p.id]
  if(!pair)return
  this.pause();this.flight=undefined
  this.mode='free';this.comparing=true;this.split=.5;this.panel=''
  this.pose={...p.view}
  this.compareYear=pair[0]
  this.time=timeAt(pair[1])
  this.selected=undefined
  this.update()
 }
 compare(){
  this.pause();this.flight=undefined
  if(!this.comparing){
   if(this.landed){this.time=END;this.pose=pose(633,-125,3,3822,146,35)}
   this.compareYear=this.year>1964.33?1958.36:this.year
   if(this.year<=1964.33)this.time=END
   this.mode='free';this.comparing=true;this.split=.5
  }else this.comparing=false
  this.panel='';this.update()
 }
 divide(t:number){
  this.split=clamp(t,.025,.975);this.clip();this.notify();this.bookmark()
 }
 swap(){
  const y=this.year;this.time=timeAt(this.compareYear);this.compareYear=y;this.update()
 }
 rotate(dx:number,dy:number){
  this.explore()
  this.pose={...this.pose,yaw:this.pose.yaw-dx*.205,pitch:clamp(this.pose.pitch+dy*.17,this.pitchLimits,89.85)}
  this.update()
 }
 pan(dx:number,dy:number){
  this.explore()
  const v=this.pose,a=v.yaw*radians
  const s=1.09*v.range/innerHeight
  const x=clamp(v.x-(dx*Math.cos(a)+dy*Math.sin(a))*s,-16200,9700)
  const z=clamp(v.z+(dx*Math.sin(a)-dy*Math.cos(a))*s,-17500,21800)
  this.pose={...v,x,z,y:this.target(x,z)+clamp(v.y-this.target(v.x,v.z),4,66)}
  this.update()
 }
 zoom(factor:number){
  this.explore()
  const v=this.pose,near=places.some(p=>Math.hypot(p.x-v.x,p.z-v.z)<p.range*1.17&&visibleAt(p,this.year))
  const detailed=near&&Math.hypot(v.x+4893.48,v.z+5542.41)<13
  const range=clamp(v.range*factor,detailed?5:near?11:87,37000)
  this.pose={...v,range,pitch:Math.max(v.pitch,range>19000?27:4)}
  this.update()
 }
 north(){this.explore();this.fly({...this.pose,yaw:0})}
 level(){this.explore();this.fly({...this.pose,pitch:this.pose.pitch<65?89.75:23})}
 toggleUI(){this.panel='';this.clean=!this.clean;this.update(false)}
 async fullscreenChange(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
   else this.toggleUI()
  }catch{this.toast('Fullscreen is unavailable in this window')}
 }
 select(x:number,y:number){
  if(this.landed)this.explore()
  const year=this.comparing&&x/innerWidth<this.split?this.compareYear:this.year
  const cam=this.world.camera
  const candidates=places.filter(p=>visibleAt(p,year))
  const pin=candidates.map(p=>{
   const h=this.world.terrain.ground.height(p.x,p.z,year)
   c3.set(p.x,mix(h,p.roof,.55),p.z)
   const distance=c3.distanceTo(cam.position);c3.project(cam)
   const d=Math.hypot((c3.x+1)*.5*innerWidth-x,(1-c3.y)*.5*innerHeight-y)
   const radius=clamp(.93*innerHeight*p.range/distance,15,innerHeight*.36)
   return {p,k:c3.z>=0&&c3.z<1?d/radius:100}
  }).sort((a,b)=>a.k-b.k)[0]
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam)
  const {origin,direction}=ray.ray
  let dist=0
  const g=this.world.terrain.ground
  // Clip selection at the first ground intersection. Keep skyline
  // targets available on low-angle views, including the Owl.
  for(let i=0;i<188&&dist<34000;i++){
   const point=c3.copy(origin).addScaledVector(direction,dist)
   const diff=point.y-g.height(point.x,point.z,year)
   if(diff<.25)break
   if(direction.y>=0&&point.y>1000){dist=34000;break}
   dist+=Math.max(.25,Math.min(450,diff/Math.max(.27,-direction.y)*.47))
   if(i===187)dist=34000
  }
  let nearest=dist+1.2
  let exact:Place|undefined
  const w=this.world.works
  // Comparison renders the right hand year last. Refresh the dated
  // landmark meshes for a click on the left. The next paint restores both.
  if(year!==this.year){
   w.update(year,this.reduce?0:timeAt(year),this.strict,cam)
   this.dirty=true
  }
  const aliases:Record<string,string>={sydney:'civic',melbourne:'civic',mast:'parliament',pavilion:'arboretum','race-stand':'racecourse','church-masonry':'johns','churchyard':'johns'}
  for(const s of w.list){
   if(!s.root.visible)continue
   const id=s.id.replace(/-wing$/,'').replace(/^(tram|balloon)-\d+$/,'$1')
   const place=candidates.find(p=>p.id===(aliases[id]??id))
   if(!place)continue
   s.root.updateMatrixWorld(true)
   ray.far=nearest
   for(const m of s.list){
    if(!m.mesh.visible)continue
    const hit=ray.intersectObject(m.mesh,false)[0]
    if(hit&&hit.distance<nearest){nearest=hit.distance;exact=place}
   }
  }
  const found=this.world.city.pick(ray.ray,year,this.strict,nearest)
  if(found){
   this.selected=undefined;this.building=found;this.open('building');return
  }
  if(exact||pin?.k<.74){
   this.selected=exact??pin.p;this.open('place');return
  }
  this.toast('Select a labelled landmark or a building, or search for a place.')
 }

 private hash(){
  if(this.landed)return ''
  const params=new URLSearchParams()
  params.set('t',this.time.toFixed(6))
  params.set('date',isoDate(this.year))
  if(this.mode==='free'){
   const v=this.pose
   params.set('v',[v.x,v.z,v.y,v.range,v.yaw,v.pitch].map(n=>Number(n.toFixed(2))).join(','))
  }
  if(this.comparing){
   params.set('left',this.compareYear.toFixed(7));params.set('split',this.split.toFixed(4))
  }
  if(this.selected&&this.panel==='place')params.set('place',this.selected.id)
  if(this.panel==='event'&&this.selectedEvent)params.set('event',this.selectedEvent.id)
  if(this.building&&this.panel==='building'){
   params.set('b',this.building.id)
  }
  params.set('cut',this.edition)
  if(this.strict)params.set('strict','1')
  if(!this.plan)params.set('plan','0')
  if(!this.showLabels)params.set('labels','0')
  return '#'+params.toString()
 }
 private restore(){
  const p=new URLSearchParams(location.hash.slice(1))
  if(!p.has('t'))return
  this.edition=p.get('cut')==='tour'?'tour':'long'
  this.time=clamp(Number(p.get('t'))||0,0,END)
  this.mode='guided';this.pose=viewAt(this.time,this.reduce)
  this.comparing=false;this.panel='';this.selected=undefined
  const v=p.get('v')?.split(',').map(Number)
  if(v?.length===6&&v.every(Number.isFinite)){
   this.mode='free';this.pose=pose(clamp(v[0],-17500,12500),clamp(v[1],-19600,22600),clamp(v[2],-122,762),clamp(v[3],5,38500),v[4]%360,clamp(v[5],-12,89.9))
   if(p.has('left')){
    this.comparing=true;this.compareYear=clamp(Number(p.get('left'))||1800,1800,TODAY)
    this.split=clamp(Number(p.get('split'))||.5,.025,.975)
   }
  }
  this.showLabels=p.get('labels')!=='0';this.plan=p.get('plan')!=='0';this.strict=p.has('strict')
  const site=findPlace(p.get('place')??'')
  const moment=getEvent(p.get('event')??'')
  const part=p.get('b')??''
  this.savedBuilding=''
  this.building=undefined
  if(site){this.selected=site;this.panel='place'}
  else if(moment){this.selectedEvent=moment;this.panel='event'}
  else if(/^-?\d{1,2}_-?\d{1,2}~[a-f0-9]{12}$/.test(part))this.savedBuilding=part
 }
 private bookmark(){
  clearTimeout(this.urlTimer)
  this.urlTimer=window.setTimeout(()=>{
   if(this.playing||this.flight)return
   try{history.replaceState(null,'',location.pathname+location.search+this.hash())}catch{}
  },220)
 }
 copy(){
  this.pause()
  const url=location.origin+location.pathname+this.hash()
  this.sharing=url
  return navigator.clipboard?.writeText(url).then(()=>this.toast('View link copied')).catch(()=>this.open('share'))??this.open('share')
 }
 private setupEvents(){
  const canvas=this.world.canvas
  const down=new Map<number,{x:number;ch:number}>()
  let moved=0,pan=false
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
   if(!this.ready)return
   if(this.panel){this.open('');return}
   canvas.setPointerCapture(e.pointerId)
   down.set(e.pointerId,{x:e.clientX,ch:e.clientY})
   pan=e.shiftKey||e.button===2||e.button===1
   moved=down.size>1?6:0
   this.held=true
   this.pause()
   canvas.classList.add('held')
  })
  canvas.addEventListener('pointermove',e=>{
   const old=down.get(e.pointerId);if(!old)return
   const dx=e.clientX-old.x,dy=e.clientY-old.ch
   moved+=Math.hypot(dx,dy)
   if(moved>=4){
    if(down.size>1){
     const second=Array.from(down.entries()).find(p=>p[0]!==e.pointerId)?.[1]
     if(second){
      const prev=Math.hypot(old.x-second.x,old.ch-second.ch)
      const now=Math.hypot(e.clientX-second.x,e.clientY-second.ch)
      this.zoom(clamp(prev/Math.max(now,1),.72,1.44))
      this.pan(dx*.5,dy*.5)
     }
    }else if(pan||e.shiftKey)this.pan(dx,dy)
    else this.rotate(dx,dy)
   }
   old.x=e.clientX;old.ch=e.clientY
  })
  const up=(e:PointerEvent)=>{
   if(!down.has(e.pointerId))return
   down.delete(e.pointerId)
   if(down.size===0){
    this.held=false;canvas.classList.remove('held')
    if(moved<4&&e.type==='pointerup'&&!pan){
     if(this.clean)this.toggleUI()
     else if(this.landed)this.explore()
     else this.select(e.clientX,e.clientY)
    }
   }
  }
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
  canvas.addEventListener('lostpointercapture',up)
  canvas.addEventListener('wheel',e=>{
   if(!this.ready||this.panel)return
   e.preventDefault()
   const factor=clamp(e.deltaY*(e.deltaMode===1?16:1)*(e.ctrlKey?.008:.0015),-.51,.51)
   this.zoom(Math.exp(factor))
  },{passive:false})
  window.addEventListener('resize',()=>this.resize())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()})
  document.addEventListener('fullscreenchange',()=>{this.fullscreen=!!document.fullscreenElement;this.resize()})
  window.addEventListener('hashchange',()=>{this.pause();if(location.hash){this.restore();this.useAudio();this.update()}else this.home()})
  window.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return
   if(e.key==='Escape'){
    if(this.panel)this.open('')
    else if(this.clean)this.toggleUI()
    else if(this.comparing)this.compare()
    else this.pause()
    return
   }
   if(this.panel&&e.key==='Tab'){
    const elements=Array.from(document.querySelectorAll<HTMLElement>('.drawer button:not([disabled]),.drawer input,.drawer a,.drawer select,.drawer summary')).filter(n=>n.offsetWidth>0)
    const first=elements.at(0),last=elements.at(-1)
    if(e.shiftKey&&(document.activeElement===first||document.activeElement?.tagName==='H2')){last?.focus();e.preventDefault()}
    else if(!e.shiftKey&&document.activeElement===last){first?.focus();e.preventDefault()}
    return
   }
   if(!this.ready||this.panel||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)return
   if((e.key===' '||e.key==='Enter')&&(e.target as HTMLElement)?.closest('button,a,summary'))return
   switch(e.key.toLowerCase()){
    case ' ':this.play();break
    case 'arrowleft':this.seek(this.time-(e.shiftKey?15:3));break
    case 'arrowright':this.seek(this.time+(e.shiftKey?15:3));break
    case 'arrowup':case '+':case '=':this.zoom(.81);break
    case 'arrowdown':case '-':this.zoom(1.21);break
    case 'home':this.seek(0);break
    case 'end':this.seek(END);break
    case 'a':this.pan(51,0);break
    case 'd':this.pan(-51,0);break
    case 'w':this.pan(0,51);break
    case 's':this.pan(0,-51);break
    case 'q':this.rotate(-48,0);break
    case 'e':this.rotate(48,0);break
    case 'r':this.rotate(0,51);break
    case 'v':this.rotate(0,-51);break
    case 'c':this.compare();break
    case 'f':this.fullscreenChange();break
    case 'h':this.toggleUI();break
    case 'g':this.follow();break
    case 'l':this.showLabels=!this.showLabels;this.update();break
    case 'm':this.mute();break
    case '/':this.open('search');break
    case '?':this.open('help');break
    case '[':this.advance(-1);break
    case ']':this.advance(1);break
    default:return
   }
   e.preventDefault()
  })
 }
}

