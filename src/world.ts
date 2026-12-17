import {belconnenOwl} from './models/owl'
import {settlement,flats} from './models/settlement'
import {pasture,churchyard} from './models/rural'
import {Meadow} from './meadow'
import {precincts} from './precincts'
import {timeAt} from './time'
import {construction,transit,festival} from './models/motion'
import {ceremonies,griffin} from './models/ceremonies'
import {acton,recovery,FIRE} from './models/change'
import {skyline} from './models/skyline'
import {civic} from './models/civic'
import {memorial,institutions} from './models/axis'
import {country,passages} from './models/early'
import {Works} from './models/craft'
import {bridges} from './models/bridges'
import {government} from './models/parliament'
import {Groves} from "./trees"
import {Streets} from './streets'
import {City} from './city'
import * as T from 'three/webgpu'
import {Atmosphere} from './atmosphere'
import {fitSunShadow} from './shadows'
import {Landscape,otherWater} from './terrain'
import {decodeJson,fetchBytes,Ground} from './data'
import {initial,lakeLevel,radians,smooth,type Pose} from './math'
export class World {
 readonly scene=new T.Scene()
 readonly camera=new T.PerspectiveCamera(43,1,2,93000)
 private readonly comparisonCamera=new T.PerspectiveCamera()
 readonly air=new Atmosphere(this.scene)
 readonly renderer:T.WebGPURenderer
 works!:Works
 terrain!:Landscape
 city!:City
 trees!:Groves
 meadow!:Meadow
 redraw=()=>{}
 quality=1

 backend=''
 constructor(readonly canvas:HTMLCanvasElement){
  const params=new URLSearchParams(location.search)
  this.renderer=new T.WebGPURenderer({canvas,reversedDepthBuffer:true,antialias:true,alpha:false,forceWebGL:params.has('gl'),powerPreference:'high-performance'})
 }
 async init(){
  const [ground,cover,water]=await Promise.all([Ground.load(),fetchBytes('ecology.bin.gz'),fetchBytes('water.json.gz'),this.renderer.init()])
  this.camera.coordinateSystem=this.renderer.coordinateSystem
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap
  const light=this.air.light
  light.castShadow=true
  light.shadow.mapSize.set(innerWidth<760?1024:2048,innerWidth<760?1024:2048)
  light.shadow.normalBias=.12
  light.shadow.radius=1.6
  this.backend=('isWebGPUBackend' in this.renderer.backend?'WebGPU':'WebGL2')
  const surfaces=new Streets(this.scene,ground,this.air)
  this.terrain=new Landscape(this.scene,ground,this.air,cover,surfaces)
  otherWater(this.scene,this.terrain,decodeJson(water))
  this.works=new Works(this.scene,ground)
  bridges(this.works);government(this.works);country(this.works);settlement(this.works);flats(this.works);pasture(this.works);churchyard(this.works);passages(this.works);civic(this.works);memorial(this.works);institutions(this.works);skyline(this.works);acton(this.works);recovery(this.works);ceremonies(this.works);griffin(this.works);construction(this.works);transit(this.works);festival(this.works);belconnenOwl(this.works)
  this.city=new City(this.scene,ground,this.air,surfaces)
  this.city.changed=()=>this.redraw()
  this.meadow=new Meadow(this.scene,ground,this.air)
  this.trees=new Groves(this.scene,ground,this.air)
  this.trees.changed=()=>this.redraw()
  await Promise.all([this.trees.init(),this.city.init(this.air),precincts(this.scene,ground,this.air)])
  this.resize(innerWidth,innerHeight,Math.min(devicePixelRatio,1.65))
 }
 resize(w:number,h:number,pixelRatio=1){
  this.camera.aspect=w/h
  this.renderer.setPixelRatio(pixelRatio)
  this.renderer.setSize(w,h,false)
  this.canvas.style.width=w+'px';this.canvas.style.height=h+'px'
 }
 view(v:Pose,y:number,other=0){
  const c=this.camera
  const s=v.range*Math.cos(v.pitch*radians)
  const px=v.x+s*Math.sin(v.yaw*radians),pz=v.z+s*Math.cos(v.yaw*radians)
  const floor=1.8+smooth(25,58,v.range)*3.2
  const py=Math.max(v.y+v.range*Math.sin(v.pitch*radians),this.terrain.ground.height(px,pz,y)+floor,other?this.terrain.ground.height(px,pz,other)+floor:-700)
  c.position.set(px,py,pz)
  c.lookAt(v.x,v.y,v.z)
  c.near=Math.max(.5,Math.min(v.range*.012,40))
  c.fov=Math.min(66,43*Math.max(1,1.14/c.aspect))
  c.updateProjectionMatrix();c.updateMatrixWorld(true)
  this.air.dome.position.copy(c.position)
  fitSunShadow(this.air.light,this.air.sun,v)
 }
 draw(y=2026,v=initial,seconds=0,strict=false,other=0,comparison=false){
  this.view(v,y,other)
  // Lighting follows the historical clock even when reduced motion is
  // selected. Ease back to daylight along the departing camera path.
  const t=timeAt(y)
  const evening=(a:number,b:number,c:number,d:number)=>smooth(a,b,t)*(1-smooth(c,d,t))
  const shade=evening(272.56,274.38,278.88,280.81)+evening(439.81,441.55,444.23,445.93)
  const smoke=evening(403.52,404.81,407.18,409.25)
  const cloud=evening(422.68,424,427.48,429.47)
  this.air.overcast.value=.94*cloud
  this.air.smoke.value=smoke
  this.air.evening.value=shade
  this.air.visibility.value=.92+smoke*28
  this.air.light.intensity=2.24*(1-.86*shade-.52*smoke-.61*cloud)
  this.air.sky.intensity=1.53*(1-.68*shade-.24*smoke+.54*cloud)
  this.air.time.value=seconds
  this.air.year.value=y
  this.air.level.value=lakeLevel(y)
  this.air.strict.value=strict?1:0
  this.terrain.hill.value=smooth(1980.46,1980.94,y)*(1-smooth(1984.77,1988.28,y))
  this.terrain.scar.value=smooth(FIRE,FIRE+.002,y)*(1-smooth(2003.25,2013,y))
  this.terrain.update(this.camera,this.quality)
  this.meadow.update(this.camera,y)
  this.works.update(y,seconds,strict,this.camera)
  this.trees.update(this.camera,this.quality)
  this.city.update(this.camera,y,this.quality,other)
  this.city.streets.render(this.renderer,v,y,this.quality,this.camera)
  // Three caches shadows per camera for the duration of a browser frame.
  // Each side of the date comparison needs shadows from its own buildings.
  const eye=comparison?this.comparisonCamera.copy(this.camera,false):this.camera
  this.terrain.mirror.render(this.renderer,this.scene,eye,this.terrain.lake,v,y,this.quality,comparison)
  this.renderer.render(this.scene,eye)
 }
}
