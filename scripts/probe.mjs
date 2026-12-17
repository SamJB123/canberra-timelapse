import {browserTest} from './browser.mjs'
import fs from 'node:fs'
const {browser,page,errors}=await browserTest({query:(process.argv[2]||'?probe')+(process.argv[2]?.includes('probe')?'':process.argv[2]?'&probe':''),width:Number(process.env.W)||1366,height:Number(process.env.H)||768,verbose:true})
try{
 await page.waitForFunction(()=>window.ready||document.querySelector('#app').textContent.includes('Error:'),null,{timeout:40000})
 await page.waitForTimeout(500)
 const views=JSON.parse(process.env.VIEWS||'[[2026],[1800]]')
 for(const [year,v,id,wait] of views){
  const result=await page.evaluate(async ({year,v})=>{
    const w=window.world
    w.draw(year,{...window.initial,...v},95)
    for(let k=0;k<180&&(w.city.pending||w.trees.pending);k++){await new Promise(r=>setTimeout(r,45)); w.draw(year,{...window.initial,...v},95)}
    w.draw(year,{...window.initial,...v},95);return [w.city.size,w.city.pending,w.city.failed,w.backend,w.renderer.info.render.calls,w.renderer.info.render.triangles]
  },{year,v})
  await page.waitForTimeout(wait||550)
  console.log('FRAME',year,result)
  await page.screenshot({path:'output/'+(id||year)+'.jpg',quality:94,timeout:30000})
 }
 console.log('ERRORS',errors.length)
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
