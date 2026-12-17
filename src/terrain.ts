import type {Streets} from './streets'
import {Reflection} from './mirror'
import * as T from 'three/webgpu'
import {shadow as lightShadow,attribute,cameraPosition,clamp as bounded,float,mix,positionLocal,positionWorld,smoothstep,texture,vec2,vec3,uniform,normalize,dot,dFdx,dFdy,cross} from 'three/tsl'
import {cells,span,samples,side as tableSize} from './hydro'
import {Ground,side,farSide,capitalN,basins,smallW,smallH,smallX, type InlandWater, fetchBytes} from './data'
import {Atmosphere,colour} from './atmosphere'
import {clamp} from './math'

function dataTexture(data:Uint8Array|Uint16Array,w:number,h:number,type:T.TextureDataType,format:T.PixelFormat){
 const t=new T.DataTexture(data,w,h,format,type)
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
function halfRed(src:Int16Array,size:number,scale:number) {
 const a=new Uint16Array(src.length)
 for(let i=0;i<a.length;i++)a[i]=T.DataUtils.toHalfFloat(src[i]*scale-550)
 return dataTexture(a,size,size,T.HalfFloatType,T.RedFormat)
}
function hillModels(g:Ground){
 const cells=capitalN**2,values=new Uint16Array(4*cells)
 for(let i=0;i<cells;i++){
  values[4*i]=T.DataUtils.toHalfFloat(g.hillOld[i]*.01)
  values[4*i+1]=T.DataUtils.toHalfFloat(g.hillCut[i]*.01)
  values[4*i+2]=T.DataUtils.toHalfFloat(g.hillNow[i]*.01)
 }
 return dataTexture(values,capitalN,capitalN,T.HalfFloatType,T.RGBAFormat)
}
function districtTopography(g:Ground){
 const n=smallW*smallH
 const pack=new Uint16Array(8*n)
 for(let k=0;k<2;k++){
  const a=g.inland[k]
  for(let j=0;j<n;j++){
   const offset=(k*n+j)*4
   pack[offset]=T.DataUtils.toHalfFloat(a.early[j]*.05)
   pack[offset+1]=T.DataUtils.toHalfFloat(a.late[j]*.05)
   pack[offset+2]=T.DataUtils.toHalfFloat(a.flood[j]*.01)
   pack[offset+3]=T.DataUtils.toHalfFloat(a.bed[j]/255)
  }
 }
 return dataTexture(pack,smallW,smallH*2,T.HalfFloatType,T.RGBAFormat)
}
// Sparse map pages keep both ends of the river on the same grid and use
// identical sampling for terrain displacement, bank distance and water.
function fields(g:Ground) {
 const pages=g.hydro.pages
 const columns=Math.ceil(Math.sqrt(pages.length+1)),width=columns*samples
 const values=new Uint16Array(width*width*4)
 const coasts=new Uint8Array(width*width*4)
 const entries=new Uint8Array(tableSize*tableSize*4)
 const half=T.DataUtils.toHalfFloat
 for(let k=0;k<samples;k++)for(let u=0;u<samples;u++){
  const j=4*(k*width+u)
  values[j+2]=half(22);values[j+3]=half(-12)
 }
 // Page zero is the dry page. An adjacent page always supplies its own
 // final sample instead of relying on padding or clamped texture borders.
 for(let i=0;i<pages.length;i++){
  const p=pages[i],col=(i+1)%columns,row=Math.floor((i+1)/columns)
  const entry=4*((128+p.j)*tableSize+128+p.i)
  entries[entry]=col;entries[entry+1]=row
  for(let z=0,k=0;z<samples;z++){
   let j=((row*samples+z)*width+col*samples)*4
   for(let x=0;x<samples;x++,j+=4,k++){
    values[j]=half(p.pre[k]*.05);values[j+1]=half(p.post[k]*.05)
    values[j+2]=half(p.first[k]<1000?p.first[k]*.01:p.shore[k]>-92?5.94-p.shore[k]*.03:22)
    values[j+3]=half(p.level[k]===-4000?-11.95:p.level[k]*.05)
    coasts[j]=p.fixed[k];coasts[j+1]=128+p.shore[k]
    coasts[j+2]=128+p.banks[k];coasts[j+3]=128+p.divert[k]
   }
  }
 }
 const table=dataTexture(entries,tableSize,tableSize,T.UnsignedByteType,T.RGBAFormat)
 table.minFilter=table.magFilter=T.NearestFilter
 function locate(q:typeof positionLocal.xz){
  const tile=q.div(span)
  const lookup=texture(table,tile.floor().add(128.5).div(tableSize)).level(float(0))
  return lookup.rg.mul(255).round().mul(samples).add(tile.fract().mul(cells)).add(.5).div(width)
 }
 return {locate,
  level:dataTexture(values,width,width,T.HalfFloatType,T.RGBAFormat),
  shore:dataTexture(coasts,width,width,T.UnsignedByteType,T.RGBAFormat)}
}
function riverMesh(g:Ground) {
 const pts:number[]=[],ind:number[]=[]
 const map=new Map<number,number>()
 const vertex=(x:number,z:number)=>{
  const k=x+z*131072
  const found=map.get(k)
  if(found!==undefined)return found
  const idx=pts.length/3
  map.set(k,idx);pts.push(x,0,z);return idx
 }
 for(const p of g.hydro.pages){
  const ox=p.i*span,oz=p.j*span
  const step=2
  for(let j=0;j<cells;j+=step)for(let i=0;i<cells;i+=step){
   const k=(j+1)*samples+i+1
   if(p.shore[k]<-34&&p.banks[k]<-70&&p.divert[k]<-70)continue
   const x=ox+i*4,z=oz+j*4
   const a=vertex(x,z),b=vertex(x,z+8),c=vertex(x+8,z),d=vertex(x+8,z+8)
   ind.push(a,b,c,c,b,d)
  }
 }
 const geo=new T.BufferGeometry()
 const normals=new Float32Array(pts.length)
 for(let i=1;i<normals.length;i+=3)normals[i]=1
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('normal',new T.BufferAttribute(normals,3));geo.setIndex(ind)
 return geo
}
function maskTex(bytes:Uint8Array,width:number){
 const m=dataTexture(bytes,width,width,T.UnsignedByteType,T.RGBAFormat)
 m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter
 return m
}
function template(n:number) {
 // One set of indexed planes per resolution. A narrow vertical skirt
 // hides the joins where two neighbouring tiles have different detail.
 const a:number[]=[],i:number[]=[]
 const s=n+1
 for(let z=0;z<=n;z++)for(let x=0;x<=n;x++) {
  a.push(x/n-.5,0,z/n-.5)
  const k=z*s+x
  if(x<n&&z<n)i.push(k,k+s,k+1,k+s,k+s+1,k+1)
 }
 for(const [k,d] of [[0,1],[n,s],[s*s-1,-1],[s*n,-s]]){
  const start=a.length/3
  for(let x=0;x<=n;x++) {
   const j=k+d*x
   a.push(a[j*3],-1,a[j*3+2])
   if(x<n)i.push(j,j+d,start+x,j+d,start+x+1,start+x)
  }
 }
 const g=new T.InstancedBufferGeometry()
 g.setIndex(i);g.setAttribute('position',new T.Float32BufferAttribute(a,3))
 const normals=new Float32Array(a.length)
 for(let j=1;j<a.length;j+=3)normals[j]=1
 g.setAttribute('normal',new T.BufferAttribute(normals,3))
 g.setAttribute('tileData',new T.InstancedBufferAttribute(new Float32Array(4*1400),4).setUsage(T.DynamicDrawUsage))
 g.instanceCount=0;return g
}
export class Landscape {
 readonly levels=[8,16,32,64,128,256]
 readonly meshes:T.Mesh<T.InstancedBufferGeometry,T.MeshBasicNodeMaterial>[]=[]
 readonly lake:T.Mesh
 readonly mirror:Reflection
 readonly valley:T.DataTexture
 readonly eco
 readonly waterColour
 readonly post=uniform(0)
 readonly hill=uniform(0)
 readonly scar=uniform(0)
 constructor(scene:T.Scene,readonly ground:Ground,readonly air:Atmosphere,cover:Uint8Array,streets:Streets) {
  const {year,noise}=air
  const material=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const edge=attribute('tileData','vec4')
  const p=positionLocal.xz.mul(edge.z).add(edge.xy)
  const region=halfRed(ground.region,side,.1),centre=halfRed(ground.centre,side,.1),far=halfRed(ground.far,farSide,.5)
  const river=fields(ground)
  this.valley=river.level
  const dist=p.abs().x.max(p.abs().y)
  const broad=texture(far,p.div(120*farSide).add(.5)).level(float(0)).r
  const city=texture(region,p.div(24*side).add(.5)).level(float(0)).r
  const core=texture(centre,p.div(6*side).add(.5)).level(float(0)).r
  const changes=texture(this.valley,river.locate(p)).level(float(0))
  const surface=mix(mix(core,city,smoothstep(5744,6144,dist)),broad,smoothstep(22100,24400,dist))
  const buildingTime=p.x.add(4400).div(6500).clamp().mul(.92).add(p.y.mul(.004).sin().mul(.23)).add(1960.1)
  const works=smoothstep(buildingTime,buildingTime.add(1.68),year)
  const altered=mix(changes.r,changes.g,works)
  // Capital Hill was opened up before its lawns were rebuilt over the chambers.
  const patch=texture(hillModels(ground),p.sub(vec2(144,1290)).div(3*capitalN).add(.5)).level(float(0))
  const atlas=districtTopography(ground)
  const south=p.y.greaterThan(0).select(1,0)
  const opening=south.mul(13).add(1974)
  const districtUV=vec2(p.x.sub(smallX),p.y.add(9520).sub(south.mul(20020))).div(4).clamp(vec2(0),vec2(smallW-1,smallH-1)).add(.5).div(vec2(smallW,smallH*2)).add(vec2(0,south.mul(.5)))
  const patchField=texture(atlas,districtUV).level(float(0))
  const terraceCut=mix(patchField.r,patchField.g,smoothstep(opening.sub(1.86),opening.sub(.53),year))
  const normalGround=surface.add(altered).add(terraceCut)
  const lowering=smoothstep(1980.46,1981.86,year)
  const bench=float(61.79).sub(lowering.mul(27.05)).sub(normalGround)
  const digging=mix(patch.r,patch.g.max(patch.r.min(bench)),lowering.greaterThan(0).select(1,0))
  const temporary=mix(digging,patch.g,smoothstep(1981.67,1981.86,year))
  const hill=mix(temporary,patch.b,smoothstep(1983.4,1987.96,year))
  const y=normalGround.add(hill).add(positionLocal.y.mul(edge.w))
  material.positionNode=vec3(p.x,y,p.y)
  const wp=positionWorld.xz
  const inland=wp.abs().x.max(wp.abs().y)
  const ecology=texture(maskTex(cover,1024),wp.div(49152).add(.5))
  this.eco=ecology
  const outer=smoothstep(21200,24576,inland)
  const t=texture(noise,wp.div(118000))
  const t2=texture(noise,wp.div(22400))
  const t3=texture(noise,wp.div(2900))
  const grain=texture(noise,wp.div(332))
  const climate=t.r.mul(.42).add(t2.r.mul(.34)).add(t3.r.mul(.24))
  const localValley=texture(this.valley,river.locate(wp)).level(float(0))
  const modern=ecology.g.mul(255).add(1800).max(1909)
  const urban=smoothstep(modern.sub(3),modern.add(4),year).mul(air.strict.oneMinus().max(smoothstep(2026,2026.8,year)))
  const development=smoothstep(.42,.6,ecology.b).mul(urban)
  const park=smoothstep(.105,.265,ecology.b).mul(smoothstep(.34,.58,ecology.b).oneMinus()).mul(urban)
  const altitude=positionWorld.y
  const oldForest=smoothstep(15,162,altitude.add(climate.mul(90)).sub(44)).mul(.7).add(.12)
  // Do not let the modern cover map trace planned parks and streets onto the old valley.
  const recorded=smoothstep(modern.sub(3).max(1920),modern.add(18).max(1945),year).mul(air.strict.oneMinus().max(smoothstep(2026,2026.8,year)))
  const wood=mix(oldForest,ecology.r,recorded.mul(outer.oneMinus()))
  const forest=smoothstep(.25,.9,wood.mul(.84).add(climate.mul(.45)).sub(.11))
  const bank=smoothstep(-8,-1,altitude.negate()).mul(smoothstep(1960,1964,year).oneMinus())
  const pasture=mix(vec3(colour('#b4af74')),vec3(colour('#d4bb84')),smoothstep(1823,1905,year))
  const low=mix(pasture,vec3(colour('#8e9c58')),smoothstep(.33,.84,climate).max(bank.mul(.69)))
  const leaf=mix(vec3(colour('#475f45')),vec3(colour('#758251')),climate)
  const town=mix(vec3(colour('#8e935b')),vec3(colour('#c1b689')),t2.b)
  const terrain=mix(mix(mix(low,town,development.mul(.85)),leaf,forest),vec3(colour('#82a04f')),park.mul(.76))
  const dirt=smoothstep(1959.9,1961.7,year).mul(smoothstep(1964,1971,year).oneMinus()).mul(smoothstep(.08,.8,localValley.g.sub(localValley.r).abs()))
  const delta=wp.sub(vec2(144,1290))
  const ax=delta.x.mul(.796).add(delta.y.mul(.606)).abs()
  const az=delta.y.mul(.796).sub(delta.x.mul(.606)).abs()
  const site=ax.max(az.mul(1.05)).add(grain.b.mul(2.6))
  const cut=smoothstep(165,202,site).oneMinus().mul(this.hill)
  const terraces=altitude.mul(1.3).sin().mul(.059).add(.94)
  const surfaceTone=mix(vec3(colour('#a87b4b')),vec3(colour('#e0bf91')),smoothstep(37,50,altitude)).mul(terraces)
  const burned=smoothstep(2200,4200,wp.sub(vec2(-9990,3070)).length().add(climate.mul(1700))).oneMinus().mul(this.scar)
  const alteredGround=mix(mix(mix(terrain,vec3(colour('#b78855')),dirt),surfaceTone,cut),vec3(colour('#46352d')),burned)
  // Use the animated relief itself to shade the pre-works surface and the cuts.
  const normal=normalize(cross(dFdx(positionWorld),dFdy(positionWorld)))
  const direct=dot(normal.mul(normal.y.sign()),vec3(air.sun)).sub(air.sun.y).mul(.73).add(.96).clamp(.38,1.31)
  const irradiance=mix(direct,ecology.a.mul(1.47),recorded.mul(outer.oneMinus()).mul(.59).mul(cut.oneMinus()))
  const shadow=texture(noise,wp.div(731000).add(.38)).r
  const clouds=smoothstep(.18,.83,shadow).mul(.21).add(.84)
  const fibres=texture(noise,wp.mul(vec2(.012,.018))).b.sub(.5).mul(.29)
  const variation=grain.b.mul(.26).add(t3.g.mul(.26)).add(t2.g.mul(.15)).add(.68).add(fibres)
  const plan=streets.composite()
  // Premultiplied coverage. Weathering stays fixed in world metres even
  // when switching texture footprints while the camera moves.
  const flecks=texture(noise,wp.mul(.021)).r.sub(.5)
  const broken=grain.r.sub(.5).mul(.09).add(t3.r.sub(.5).mul(.104)).add(flecks.mul(.139))
  const paved=plan.rgb.mul(broken.add(1)).mul(direct.mul(.54).add(.46))
  material.colorNode=alteredGround.mul(irradiance).mul(variation).mul(plan.a.oneMinus()).add(paved).mul(clouds)
  for(const n of this.levels) {
   const mesh=new T.Mesh(template(n),material)
   mesh.frustumCulled=false;mesh.renderOrder=-10
   this.meshes.push(mesh);scene.add(mesh)
  }
  const water=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const g=riverMesh(ground)
  const wetUV=river.locate(positionLocal.xz)
  const field=texture(this.valley,wetUV).level(float(0))
  const fixed=texture(river.shore,wetUV).level(float(0)).r
  const flooded=mix(air.level.max(field.a),field.a,fixed)
  water.positionNode=vec3(positionLocal.x,flooded.add(.034),positionLocal.z)
  const level=air.level
  const engineered=texture(river.shore,river.locate(wp)).level(float(0))
  const perennial=engineered.b.mul(255).sub(128).mul(.125)
  const updated=engineered.a.mul(255).sub(128).mul(.125)
  const edgeDistance=engineered.g.mul(255).sub(128).mul(.25)
  const t0=wp.x.add(4400).div(6500).clamp().mul(.92).add(wp.y.mul(.004).sin().mul(.23)).add(1960.1)
  // Open the bypass before the old meander retreats. Keep an unbroken
  // channel even at the centre of the dissolve on narrow streams.
  const crossing=smoothstep(235,490,wp.sub(vec2(410,-626)).length()).oneMinus()
  const dig=t0.max(crossing.mul(1.15).add(1960.15))
  const course=perennial.sub(smoothstep(dig.add(.86),dig.add(1.51),year).mul(38)).max(updated.sub(smoothstep(dig.add(.03),dig.add(.60),year).oneMinus().mul(38)))
  const threshold=course.add(grain.g.sub(.5).mul(.56)).add(t3.g.sub(.5).mul(.84))
  const old=smoothstep(-.38,.38,threshold)
  const filled=smoothstep(5.66,5.93,level)
  const closing=filled.mul(engineered.r.oneMinus())
  const difference=mix(level.sub(localValley.b),edgeDistance.mul(.10),filled)
  water.opacityNode=old.mul(closing.oneMinus()).max(difference.greaterThanEqual(-.004).select(1,0))
  water.alphaTest=.5
  const moving=wp.add(vec2(air.time.mul(.65),air.time.mul(.1)))
  const small=texture(noise,moving.mul(vec2(.001,.004)))
  const surf=texture(noise,moving.mul(vec2(.00025,.00084)))
  const view=normalize(cameraPosition.sub(positionWorld))
  const silver=view.y.abs().oneMinus().pow(3)
  const glitter=dot(normalize(vec3(view.x,view.y.negate(),view.z)),vec3(air.sun.clone().negate())).max(0).pow(19)
  const reflect=silver.add(glitter.mul(.18)).add(small.r.sub(.5).mul(.09)).add(surf.b.sub(.5).mul(.13))
  this.waterColour=mix(vec3(colour('#0f5367')),vec3(colour('#9bcce0')),reflect.clamp()).add(glitter.mul(small.g.pow(8)).mul(.89))
  // Paint the same water mask into the ground where a sub-pixel channel
  // falls between coarse terrain vertices at long camera distances.
  const nearChannel=old.mul(closing.oneMinus())
  const connected=smoothstep(-.038,.036,difference)
  const shade=float(lightShadow(air.light) as unknown as ReturnType<typeof float>).mul(.6).add(.4)
  const beach=smoothstep(-6,.42,threshold.add(grain.b.sub(.5).mul(2.8)).add(t3.r.sub(.5).mul(3.5))).mul(closing.oneMinus())
  const sand=mix(material.colorNode!,mix(vec3(colour('#e2bf87')),vec3(colour('#9f8d62')),smoothstep(-2,0,course)).mul(variation).mul(irradiance),beach.mul(.89))
  const quiet=mix(this.waterColour,vec3(colour('#234e4a')),closing.oneMinus().mul(.23))
  const edgeWet=beach.mul(.31).mul(closing.oneMinus()).mul(smoothstep(1.17,10.7,course).oneMinus()).mul(smoothstep(-.18,.02,difference).oneMinus())
  const baseTint=mix(quiet,vec3(colour('#879472')),edgeWet)
  material.colorNode=mix(sand,baseTint,nearChannel.max(connected)).mul(shade).mul(air.evening.mul(-.88).add(1))
  // Earlier creek corridors are traced on the archived survey overlays.
  // Give each reservoir a horizontal water plane and its own connected fill.
  const southern=wp.y.greaterThan(0).select(1,0)
  const localUV=vec2(wp.x.sub(smallX),wp.y.add(9520).sub(southern.mul(20020))).div(4).clamp(vec2(0),vec2(smallW-1,smallH-1)).add(.5).div(vec2(smallW,smallH*2)).add(vec2(0,southern.mul(.5)))
  const district=texture(atlas,localUV)
  const earlyStream=district.a.mul(smoothstep(southern.mul(13).add(1972.4),southern.mul(13).add(1973.87),year).oneMinus())
  const channelShade=mix(vec3(colour('#84945b')),vec3(colour('#42686d')),smoothstep(.48,.84,earlyStream)).mul(variation).mul(shade)
  material.colorNode=mix(material.colorNode,channelShade,smoothstep(.001,.43,earlyStream))
  for(const b of basins){
   const film=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
   const fill=smoothstep(b.year-.49,b.year+.38,year)
   const shortfall=fill.oneMinus().mul(b.span)
   film.positionNode=vec3(positionLocal.x,float(b.level+.076).sub(shortfall),positionLocal.z)
   film.colorNode=this.waterColour.mul(shade).mul(.94)
   film.opacityNode=district.b.greaterThan(shortfall).select(1,0)
   film.alphaTest=.5
   const geom=new T.PlaneGeometry((smallW-1)*4,(smallH-1)*4)
   geom.rotateX(-Math.PI/2)
   geom.translate(smallX+(smallW-1)*2,b.level,b.z+(smallH-1)*2)
   const lakeMesh=new T.Mesh(geom,film)
   lakeMesh.name=b.year===1974?'Lake Ginninderra':'Lake Tuggeranong'
   scene.add(lakeMesh)
  }
  this.mirror=new Reflection(air,ground)
  const glint=this.mirror.tint()
  water.colorNode=mix(baseTint.mul(shade).mul(air.evening.mul(-.8).add(1)),glint.rgb,glint.weight.max(air.evening.mul(.61)))
  this.lake=new T.Mesh(g,water);this.lake.frustumCulled=false
  scene.add(this.lake)
 }
 async detail(){
  const m=await fetchBytes('ecology-hd.bin.gz')
  const n=3072**2,b=new Uint8Array(n*4)
  for(let i=0;i<n;i++){b[4*i]=m[i];b[4*i+1]=m[i+n];b[4*i+2]=m[i+n*2];b[4*i+3]=m[i+n*3]}
  const old=this.eco.value;this.eco.value=maskTex(b,3072);old.dispose()
 }
 private frustum=new T.Frustum()
 private vp=new T.Matrix4()
 private box=new T.Box3()
 update(camera:T.PerspectiveCamera,quality=1){
  const f=this.frustum.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  const count=this.levels.map(()=>0)
  const cp=camera.position
  const patch=(x:number,z:number,span:number)=>{
   const r=span*.5
   const inner=Math.abs(x)-r<9000&&Math.abs(z)-r<12000
   this.box.min.set(x-r,-210,z-r);this.box.max.set(x+r,inner?385:1490,z+r)
   if(!f.intersectsBox(this.box))return
   const d=Math.hypot(Math.max(0,Math.abs(x-cp.x)-r),Math.max(0,Math.abs(z-cp.z)-r),Math.max(cp.y-(inner?110:310),0))/quality
   // Shared origins and powers of two align the samples across LOD boundaries.
   if(span>192&&d<span*.68){
    const k=r*.5
    patch(x-k,z-k,r);patch(x+k,z-k,r);patch(x-k,z+k,r);patch(x+k,z+k,r)
    return
   }
   const valley=Math.abs(x)-r<=6144&&Math.abs(z)-r<=3072||!!this.ground.hydro.at(x,z)
   const step=Math.max(1.48,d*(valley?.0042:.0096))
   const n=clamp(Math.ceil(Math.log2(span/(8*step))),0,span<=384?4:5)
   const k=count[n]++
   const a=this.meshes[n].geometry.getAttribute('tileData')
   if(k>=a.count)throw Error('Terrain instance budget exceeded')
   a.setXYZW(k,x,z,span,Math.max(2.25,span/(7*2**n)))
  }
  for(let j=-20;j<20;j++)for(let i=-20;i<20;i++)patch((i+.5)*3072,(j+.5)*3072,3072)
  this.meshes.forEach((m,i)=>{m.visible=count[i]>0;m.geometry.instanceCount=count[i];m.geometry.getAttribute('tileData').needsUpdate=true})
 }
}
export function otherWater(scene:T.Scene,land:Landscape,polygons:InlandWater[]){
 const positions:number[]=[],indices:number[]=[],ages:number[]=[]
 for(const [age,...rings] of polygons) {
  const contours=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
  const tris=T.ShapeUtils.triangulateShape(contours[0],contours.slice(1))
  const start=ages.length
  const vertices=contours.flat()
  const h=vertices.map(p=>land.ground.height(p.x,p.y))
  const min=Math.min(...h),max=Math.max(...h)
  const level=h.reduce((a,b)=>a+b,0)/h.length
  for(let i=0;i<vertices.length;i++){
   const p=vertices[i]
   positions.push(p.x,(max-min<2.8?level:h[i])+.67,p.y);ages.push(age)
  }
  for(const face of tris)indices.push(start+face[0],start+face[1],start+face[2])
 }
 const g=new T.BufferGeometry()
 g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('since',new T.Float32BufferAttribute(ages,1))
 const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const born=attribute('since','float')
 m.positionNode=positionLocal.sub(vec3(0,smoothstep(born.sub(1),born,land.air.year).oneMinus().mul(550),0))
 m.colorNode=land.waterColour
 scene.add(new T.Mesh(g,m))
}
