/** Compare identical shots against an independently deeper shadow volume.
 * Start pnpm dev, then run node --import tsx scripts/shadowcheck.mjs.
 * GL=1 selects WebGL2. Only the loopback site exposes the test controls.
 */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {browserTest} from './browser.mjs'
import {yearAt,viewAt} from '../src/time.ts'

const gl=process.env.GL==='1'
const out='data/stage/shadow/'+(process.env.RUN||(gl?'webgl':'webgpu'))
fs.mkdirSync(out,{recursive:true})
const width=Number(process.env.W)||960
const height=Number(process.env.H)||Math.round(9*width/16)
const points=[0,65.5,109.5,182.56,244.5,287,322.75,327,337,346.9,375.75,378.75,400.5,416.5,429,433.48,470.63,474]
const {browser,page,errors}=await browserTest({query:gl?'?gl&probe':'?probe',width,height})
try{
 await page.waitForFunction(()=>window.ready,null,{timeout:50000})
 await page.evaluate(async()=>window.world.terrain.detail())
 const results=[]
 for(const t of points){
  const result=await page.evaluate(async ({v,t,y})=>{
   const w=window.world,s=w.air.light.shadow,cam=s.camera
   w.view(v,y)
   for(let i=0;i<800;i++){
    w.city.update(w.camera,y,w.quality)
    w.trees.update(w.camera,w.quality)
    if(w.city.failed||w.trees.failed)throw Error(w.city.failed||w.trees.failed)
    if(!w.city.pending&&!w.trees.pending)break
    if(i===799)throw Error('Missing tile')
    await new Promise(r=>setTimeout(r,15))
   }
   async function draw(){
    // The shadow map updates at most once per animation frame per camera.
    await new Promise(requestAnimationFrame)
    w.draw(y,v,t)
    const c=document.createElement('canvas')
    c.width=w.canvas.width;c.height=w.canvas.height
    const ctx=c.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(w.canvas,0,0)
    return {c,p:ctx.getImageData(0,0,c.width,c.height).data}
   }
   // A direct seek can create the lake reflection target on the first draw.
   // Compare two fully populated frames, including that off-screen pass.
   await new Promise(requestAnimationFrame)
   w.draw(y,v,t)
   const regular=await draw()
   const {near,far}=cam,{bias,intensity}=s
   const matrix=s.matrix.clone()
   const original=w.view
   let deep,unlit
   try{
    w.view=(...args)=>{
     original.call(w,...args)
     cam.far=far+8200
     s.bias=bias*(far-near)/(cam.far-near)
     cam.updateProjectionMatrix()
    }
    deep=await draw()
    if(matrix.equals(s.matrix))throw Error('Reference projection did not update')
    w.view=original
    s.intensity=0
    unlit=await draw()
   }finally{
    w.view=original
    s.intensity=intensity
    w.view(v,y)
   }
   let changed=0,cast=0
   for(let i=0;i<regular.p.length;i+=4){
    const d=(deep.p[i]-regular.p[i]+deep.p[i+1]-regular.p[i+1]+deep.p[i+2]-regular.p[i+2])/3
    if(Math.abs(d)>7)changed++
    if(unlit.p[i+1]-regular.p[i+1]>7)cast++
   }
   const encode=x=>x.c.toDataURL('image/png').split(',')[1]
   return {t,backend:w.backend,reversed:w.renderer.reversedDepthBuffer,far,changed,cast,
    area:regular.p.length/4,regular:encode(regular),deep:encode(deep),unlit:encode(unlit)}
  },{v:viewAt(t),t,y:yearAt(t)})
  const {regular,deep,unlit,...meta}=result
  results.push(meta)
  for(const [name,data] of Object.entries({regular,deep,unlit})){
   fs.writeFileSync(out+'/'+t+'-'+name+'.png',Buffer.from(data,'base64'))
  }
 }
 fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2)+'\n')
 assert.deepEqual(errors,[])
 for(const row of results){
  // Allow isolated rounding differences around contact shadows.
  assert(row.changed/row.area<.001,'Shadow projection changed the image at '+row.t+' seconds')
  if([182.56,337,433.48].includes(row.t))assert(row.cast/row.area>.001,'Missing shadows at '+row.t+' seconds')
 }
 console.log(results[0].backend,results.length,'poses passed. Peak changed fraction',Math.max(...results.map(r=>r.changed/r.area)))
}finally{await browser.close()}
