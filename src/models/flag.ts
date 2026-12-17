import * as T from 'three/webgpu'
import { uniform,positionLocal,texture,uv,vec3 } from 'three/tsl'

// 2:1 Australian national flag. Draw the union and seven- and five-point
// stars in a local 1200 by 600 construction grid, without external images.
export const wind=uniform(0)
export type Standard='australia'|'union'|'red'|'aboriginal'
const clothes=new Map<string,T.MeshBasicNodeMaterial>()
let geometry:T.PlaneGeometry|undefined
function ensign(pattern:Standard){
 const canvas=document.createElement('canvas')
 canvas.width=1200;canvas.height=600
 const c=canvas.getContext('2d')!
 const navy='#012169',red='#e4002b',white='#ffffff'
 const ink=pattern==='red'?red:navy
 c.fillStyle=ink;c.fillRect(0,0,1200,600)
 c.save()
 if(pattern==='union')c.scale(2,2)
 c.fillStyle=navy;c.fillRect(0,0,600,300)
 c.beginPath();c.rect(0,0,600,300);c.clip()
 c.lineWidth=60;c.strokeStyle=white
 c.beginPath();c.moveTo(0,0);c.lineTo(600,300);c.moveTo(600,0);c.lineTo(0,300);c.stroke()
 c.lineWidth=20;c.strokeStyle=red
 const off=Math.sqrt(125)
 c.beginPath()
 c.moveTo(0,off);c.lineTo(300,150+off)
 c.moveTo(300,150-off);c.lineTo(600,300-off)
 c.moveTo(0,300+off);c.lineTo(300,150+off)
 c.moveTo(300,150-off);c.lineTo(600,-off)
 c.stroke()
 c.fillStyle=white;c.fillRect(250,0,100,300);c.fillRect(0,100,600,100)
 c.fillStyle=red;c.fillRect(270,0,60,300);c.fillRect(0,120,600,60)
 c.restore()
 c.fillStyle=white
 const star=(x:number,y:number,r:number,n=7)=>{
  c.beginPath()
  for(let j=0;j<n*2;j++){
   const a=Math.PI*j/n,s=j%2?r*4/9:r
   c.lineTo(x+Math.sin(a)*s,y-Math.cos(a)*s)
  }
  c.closePath();c.fill()
 }
 if(pattern!=='union'){
 star(300,450,90)
 star(900,500,600/14)
 star(750,262.5,600/14)
 star(900,100,600/14)
 star(1033.333,222.5,600/14)
 star(960,325,25,5)
 }
 if(pattern==='aboriginal'){
  // Harold Thomas, Australian Aboriginal Flag. PM&C reproduction guidance.
  c.fillStyle='#000';c.fillRect(0,0,1200,300)
  c.fillStyle='#ed1c24';c.fillRect(0,300,1200,300)
  c.beginPath();c.arc(600,300,150,0,Math.PI*2);c.fillStyle='#ffdf00';c.fill()
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=8
 return tex
}
export function flyingFlag(x:number,top:number,z:number,length:number,pattern:Standard='australia',pendant=false){
 const key=pattern+(pendant?'-pendant':'')
 let fabric=clothes.get(key)
 if(!fabric){
  geometry??=new T.PlaneGeometry(1,.5,40,12).translate(.5,-.25,0)
  fabric=new T.MeshBasicNodeMaterial({map:ensign(pattern),side:T.DoubleSide,toneMapped:false})
  const u=uv().x,v=uv().y
  const phase=u.mul(10).sub(wind.mul(2.81)).add(v.mul(.97))
  const fold=phase.sin().mul(.063).add(phase.mul(2.17).cos().mul(.018)).add(wind.mul(1.15).sin().mul(.136))
  const y=u.mul(phase.mul(.75).cos().mul(.026).sub(.058))
  const swell=u.mul(fold)
  // For the temporary decorations the short hoist runs up the raked
  // staff. Gravity holds the fly below the staff, with shallow folds.
  const pleat=v.mul(19.3).add(u.mul(1.1)).add(wind.mul(1.07).sin().mul(.67))
  const across=positionLocal.y.negate()
  const drop=positionLocal.x.mul(-.984).add(across.mul(.216)).add(y.mul(.34))
  const sway=u.mul(pleat.sin().mul(.025).add(wind.mul(1.37).sub(u.mul(1.91)).sin().mul(.072)))
  fabric.positionNode=pendant?vec3(across.add(y.mul(.63)),drop,sway):vec3(positionLocal.x.mul(.966),positionLocal.y.add(y),swell)
  fabric.colorNode=vec3(pendant?pleat.cos().mul(.16).add(.84):phase.cos().mul(.1).add(.99)).mul(texture(fabric.map!,uv()).rgb)
  clothes.set(key,fabric)
 }
 const cloth=new T.Mesh(geometry!,fabric)
 cloth.name=key
 cloth.position.set(x,top,z)
 cloth.scale.setScalar(length)
 cloth.castShadow=true
 return cloth
}
