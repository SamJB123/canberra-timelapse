/** Review board with stills from the actual exports. Uses relative file URLs. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'))
const out='output/Review/'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
fs.mkdirSync(out+'frames',{recursive:true})
const cutNames=['13:20 feature','8:00 short cut']
const reports=[]
const sections=['long','tour'].map((cut,k)=>{
 const base=k?'02-Canberra-through-time-08m00s':'01-Canberra-through-time-13m20s'
 const film=read('output/YouTube/'+base+'.sections.json')
 const audit=read('data/stage/'+base+'-verification.json')
 const sample=read('data/stage/frames-'+cut+'/index.json')
 assert.equal(film.file,audit.file)
 assert.equal(sample.length,film.events.length)
 assert.equal(audit.video.count,film.durationSeconds*24)
 assert.deepEqual(audit.video.isolatedChanges,[])
 assert.deepEqual(audit.video.interiorLowContrast,[])
 assert.equal(audit.sound.secondsCompared,film.durationSeconds)
 reports.push(audit)
 const cards=sample.map((s,i)=>{
   const e=film.events[i]
   assert.equal(s.title,e.title)
   const file='frames/'+cut+'-'+String(i).padStart(2,'0')+'.jpg'
   fs.copyFileSync(s.dest,out+file)
   const full=cut+'-'+e.id+'.jpg'
   const link=fs.existsSync(out+full)?full:file
   const at=String(Math.floor(s.at/60)).padStart(2,'0')+':'+String(Math.floor(s.at%60)).padStart(2,'0')
   return `<article><a href="${link}"><img loading="lazy" width="960" height="540" alt="${escape(s.title)} at ${at} in the ${cutNames[k]}" src="${file}"></a>
   <div><span>${at} · ${escape(e.stamp)}</span><h3>${escape(s.title)}</h3>
   <a href="../YouTube/${film.file}#t=${s.at.toFixed(3)}">Film ↗</a> <a href="${e.link}">Atlas ↗</a>
   ${link!==file?'<a href="'+link+'">4K still ↗</a>':''}</div></article>`
 })
 return `<section id="cut${k}"><h2>${cutNames[k]}</h2>
 <p>${audit.video.count.toLocaleString('en-AU')} decoded frames &nbsp; · &nbsp; ${audit.sound.integratedLUFS} LUFS &nbsp; · &nbsp; ${audit.sound.truePeakDBTP} dBTP &nbsp; · &nbsp; ${audit.sound.secondsCompared} seconds of music checked</p>
 <div class="grid">${cards.join('\n')}</div></section>`
})
fs.writeFileSync(out+'film-checks.json',JSON.stringify(reports,null,2)+'\n')
fs.writeFileSync(out+'index.html',`<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Film review · Canberra through time</title><style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui,sans-serif;background:#0d2327;color:#fdf6e4;margin:0}main{max-width:1600px;padding:3vw;margin:auto}
h1,h2,h3{font:400 1.45rem/1.1 Georgia,serif}h1{font-size:clamp(34px,5vw,66px);margin:.4em 0}h2{font-size:2rem}h3{margin:.3em 0 .75em}small,span{letter-spacing:.08em;color:#f8ce92;font-size:.79rem;text-transform:uppercase}
a{color:#bfe3d8;margin-right:1em;text-underline-offset:.18em}a:focus-visible{outline:3px solid #fde0ab}p{max-width:80ch;color:#cbd9da}nav{position:sticky;top:0;background:#0d2327ed;padding:1rem 0;display:flex;flex-wrap:wrap;gap:8px}
section{scroll-margin-top:5rem}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:18px;margin:1.5rem auto 3rem}
article{border-radius:9px;overflow:hidden;background:#18353a}article>a{display:block;margin:0}article div{padding:15px}article a{font-size:.875rem}img{width:100%;height:auto;display:block}i{color:#f8ce92}
</style></head><body><main><small>Release review · 4K · 24 fps</small><h1>Canberra <i>through time</i></h1>
<p>Each cut has one frame from each of the 60 scenes. Times refer to the selected frames. The film opens the local MP4. The atlas opens the matching event in the live reconstruction.</p>
<nav><a href="#cut0">13:20 feature</a><a href="#cut1">8:00 short cut</a><a href="film-checks.json">Checks</a><a href="../YouTube/START-HERE.html">Upload guide</a></nav>
${sections.join('\n')}</main></body></html>\n`)
console.log('Checked 120 preview frames and wrote the release review.')

