import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chromium',headless:true})
const dir='output/YouTube/'
const root=process.env.APP_URL||'http://127.0.0.1:8788/'
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1250,height:860}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 // Exercise the buttons without altering the computer's system clipboard.
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}}))
 await p.goto(pathToFileURL(path.resolve(dir+'START-HERE.html')).href)
 await p.screenshot({path:'data/stage/upload-kit.jpg',quality:91})
 for(const i of [0,1]){
  await p.locator('nav button').nth(i).click()
  const scope=p.locator('section:visible')
  assert.equal(await scope.count(),1)
  const base=(await scope.locator('.filename').innerText()).replace(/\.mp4$/,'')
  assert(base.startsWith(i?'02-':'01-'))
  const help=scope.locator('details').filter({hasText:'Saved timestamps'})
  await help.locator('summary').click()
  assert.match(await help.innerText(),/Settings → Channel → Feature eligibility/)
  await help.locator('summary').click()
  await scope.locator('summary').filter({hasText:'Already wrote a description?'}).click()
  for(const key of ['title','description','chapters']){
   await scope.locator('[data-for="'+key+i+'"]').click()
   const value=fs.readFileSync(dir+base+'.'+key+'.txt','utf8').trim()
   assert.equal(await p.evaluate(()=>window.copied),value)
  }
  const vtt=fs.readFileSync(dir+base+'.en.vtt','utf8')
  const stats=await p.evaluate(async data=>{
   const media=document.createElement('video'),track=document.createElement('track')
   const url=URL.createObjectURL(new Blob([data],{type:'text/vtt'}))
   track.kind='subtitles';track.srclang='en';track.default=true
   const wait=new Promise((resolve,reject)=>{track.onload=resolve;track.onerror=()=>reject(Error('Cannot read captions'))})
   media.appendChild(track);document.body.appendChild(media)
   track.track.mode='showing';track.src=url
   await wait
   const list=Array.from(track.track.cues)
   const result={count:list.length,last:list.at(-1).endTime,top:list.every(c=>c.line===10&&c.position===50&&!c.snapToLines),owl:list.some(c=>c.text.includes('Erection of Belconnen Owl'))}
   URL.revokeObjectURL(url);media.remove()
   return result
  },vtt)
  assert(stats.count>120&&stats.top&&stats.owl&&Math.abs(stats.last-(i?480:800))<.1,JSON.stringify(stats))
  console.log('Copy and WebVTT',base,stats)
 }
 await p.goto(pathToFileURL(path.resolve('output/Review/index.html')).href)
 const board=await p.evaluate(async()=>{
   const imgs=Array.from(document.images)
   for(const img of imgs)img.loading='eager'
   await Promise.all(imgs.map(img=>img.decode()))
   return {cards:imgs.length,hi:Array.from(document.links).filter(a=>a.innerText.startsWith('4K still')).length,broken:imgs.filter(img=>img.naturalWidth!==960||img.naturalHeight!==540).length}
 })
 assert.deepEqual(board,{cards:120,hi:24,broken:0})
 console.log('Review board',board)
 await p.screenshot({path:'data/stage/review-board.jpg',quality:90})
 await p.setViewportSize({width:390,height:844})
 for(const page of ['transcript','evidence']){
  await p.goto(new URL('/'+page+'.html',root).href,{waitUntil:'load'})
  await p.evaluate(()=>document.fonts.ready)
  const report=await p.evaluate(async()=>{
   const imgs=Array.from(document.images)
   for(const img of imgs)img.loading='eager'
   await Promise.all(imgs.map(img=>img.decode()))
   const ids=Array.from(document.querySelectorAll('[id]'),el=>el.id)
   const links=Array.from(document.links)
   return {imgs:imgs.length,title:document.title,dups:ids.length-new Set(ids).size,
    width:document.documentElement.scrollWidth,broken:links.filter(a=>a.getAttribute('href').startsWith('#')&&!ids.includes(a.hash.slice(1))).map(a=>a.hash),
    beats:document.querySelectorAll('article').length,atlas:links.filter(a=>a.hash.startsWith('#t=')).length}
  })
  console.log(report)
  assert.equal(report.dups,0)
  assert.deepEqual(report.broken,[])
  assert(report.width<=390)
  if(page==='transcript')assert(report.imgs===8&&report.beats===60&&report.atlas>=120)
  await p.screenshot({path:'data/stage/reader-'+page+'.jpg',quality:91})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

