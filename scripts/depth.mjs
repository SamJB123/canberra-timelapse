/** Detect visible depth ties by rendering the same frame twice with
 * strict and inclusive depth comparisons. Ignore tiny brightness rounding.
 * Separately repeat the inclusive pass, to catch changes from simulation. */
import fs from 'node:fs'
import {browserTest} from './browser.mjs'
import {events} from '../src/story.ts'
import {yearAt,viewAt} from '../src/time.ts'
const width=Number(process.env.W||1536),prefix=process.env.PREFIX||'depth-test'
const {page,browser,errors}=await browserTest({width,height:width*9/16,query:process.env.GL?'?probe&gl':'?probe'})
try{
 await page.waitForFunction(()=>window.ready,null,{timeout:40000})
 const cases=JSON.parse(process.env.CASES||'null')||events.map(e=>e.focus).concat([169.2,182.56,206,242.9,273,299.44,340,359,366,369,375,383,386.1,426.4,433.76,435,447.53,452.38,454.37,459,467,473])
 const logs=[]
 for(const stamp of cases){
  const t=typeof stamp==='number'?stamp:stamp[0]
  const year=yearAt(t),view=typeof stamp==='number'?viewAt(t):stamp[1]
  const data=await page.evaluate(async ({view,year,t})=>{
   const w=window.world,r=w.renderer
   w.view(view,year)
   const wait=()=>new Promise(ok=>setTimeout(ok,15))
   for(let n=0;n<1200;n++){
    w.city.update(w.camera,year,1)
    w.trees.update(w.camera,1)
    if(!w.city.pending&&!w.trees.pending)break
    await wait()
   }
   w.draw(year,view,t)
   const canvas=document.createElement('canvas')
   const W=canvas.width=w.canvas.width,H=canvas.height=w.canvas.height
   const c=canvas.getContext('2d',{willReadFrequently:true})
   const mats=new Set()
   w.scene.traverseVisible(obj=>{const m=obj.material;if(m?.depthTest&&m.depthWrite&&m.depthFunc===3&&!m.transparent)mats.add(m)})
   function picture(func){
    for(const m of mats)if(m.depthFunc!==func){m.depthFunc=func;m.needsUpdate=true}
    r.render(w.scene,w.camera)
    c.drawImage(w.canvas,0,0)
    return c.getImageData(0,0,W,H)
   }
   const one=picture(3),two=picture(2),check=picture(3)
   let max=0,pixels=0,count=0,still=0
   const a=one.data,b=two.data,d=check.data
   const grid=new Int32Array(Math.ceil(W/32)*Math.ceil(H/32))
   for(let i=0;i<a.length;i+=4){
    const q=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
    const same=Math.abs(a[i]-d[i])+Math.abs(a[i+1]-d[i+1])+Math.abs(a[i+2]-d[i+2])
    if(same>3)still++
    const v=(a[i]+a[i+1]+a[i+2])*.17
    if(q>6&&same<5){
     pixels++
     if(q>21)count++
     const x=(i/4)%W,y=Math.floor(i/(4*W))
     max=Math.max(max,++grid[Math.floor(y/32)*Math.ceil(W/32)+Math.floor(x/32)])
     a[i]=255;a[i+1]=q>21?0:160;a[i+2]=28
    }else if(same>=5){a[i]=20;a[i+1]=221;a[i+2]=255}else a[i]=a[i+1]=a[i+2]=v
   }
   c.putImageData(one,0,0)
   return {t,pixels,count,max,still,n:W*H,mats:mats.size,image:(pixels>55||max>=6||still>=10)?canvas.toDataURL('image/png').split(',')[1]:null}
  },{view,year,t})
  const {image,...stats}=data
  if(image)fs.writeFileSync('data/stage/'+prefix+'-'+t+'.png',Buffer.from(image,'base64'))
  logs.push(stats)
  console.log(t,stats.pixels,stats.count,stats.max,stats.still)
 }
 fs.writeFileSync('data/stage/'+prefix+'.json',JSON.stringify(logs,null,1))
 console.log('ERRORS',errors.length)
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
