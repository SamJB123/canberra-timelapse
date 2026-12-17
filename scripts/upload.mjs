/** Offline handoff. No credentials, uploads or external JavaScript. */
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {zipSync,unzipSync} from 'fflate'
import assert from 'node:assert/strict'
const dir='output/YouTube/'
const read=f=>fs.readFileSync(dir+f,'utf8').trim()
const stems=['01-Canberra-through-time-13m20s','02-Canberra-through-time-08m00s']
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const thumb='Canberra-through-time-before-and-after.jpg'
const extras=[thumb]
const panels=stems.map((base,i)=>{
 const section=JSON.parse(read(base+'.sections.json'))
 const filename=base+'.mp4'
 const title=read(base+'.title.txt'),description=read(base+'.description.txt'),chapters=read(base+'.chapters.txt')
 assert.equal(title,section.title)
 assert(description.includes(chapters))
 assert.equal(section.events.length,60)
 assert.equal(section.chapters.length,7)
 const starts=chapters.split('\n').map(line=>{
  const m=/^(\d\d):([0-5]\d) (\S.*)$/.exec(line)
  assert(m,'Check the timestamp and chapter title on '+line)
  return Number(m[1])*60+Number(m[2])
 })
 assert.equal(starts.length,section.chapters.length)
 assert.equal(starts[0],0)
 assert(starts.every((start,index)=>(starts[index+1]??section.durationSeconds)-start>=10),'Each YouTube chapter needs at least 10 seconds')
 assert.equal(section.file,filename)
 const edition=i?'8:00 short cut':'13:20 feature'
 for(const suffix of ['.title.txt','.description.txt','.chapters.txt','.sections.json','.en.vtt','.en.srt'])extras.push(base+suffix)
 function copyBox(key,name,text){
  const tag=key+i
  return `<div class="copy"><div class="line"><label for="${tag}">${name}</label><button data-for="${tag}">Copy ${name.toLowerCase()}</button></div>
  <textarea id="${tag}" rows="${key==='title'?1:key==='chapters'?7:11}" readonly spellcheck="false">${escape(text)}</textarea></div>`
 }
 return `<section id="film${i}" aria-label="${edition}" ${i?'hidden':''}>
  <div class="filename">${filename}</div>
  ${copyBox('title','Title',title)}
  <h2>Where do the chapters go?</h2>
  <p>In YouTube Studio, open <strong>Content → your video → Details</strong>. Paste the description below into <strong>Description</strong> and save. The seven lines of timestamps are the chapters. They start at 00:00.</p>
  ${copyBox('description','Description',description)}
  <details><summary>Saved timestamps but no chapters on the seek bar?</summary>
   <p>In Studio, open <strong>Settings → Channel → Feature eligibility</strong>. YouTube requires <strong>Advanced features</strong> for manual chapters. If verification is pending, check again once it says Enabled. You can edit chapter times on the existing upload.</p>
   <p><a href="https://support.google.com/youtube/answer/9890437?hl=en">Check feature access</a> · <a href="https://support.google.com/youtube/answer/9884579?hl=en">Manual chapter rules</a></p>
  </details>
  <details><summary>Already wrote a description?</summary>
   <p>Append these seven lines to your own description. Keep the credits and sources with the film.</p>
   ${copyBox('chapters','Chapters',chapters)}
  </details>
  <h2>English subtitles</h2>
  <p>In <strong>Subtitles</strong>, find this video and add English. Choose <strong>Upload file → With timing</strong>. Choose one of the two files below. Check the preview before publishing.</p>
  <p class="downloads"><a download href="${base}.en.vtt">WebVTT · ${edition} ↓</a><a download href="${base}.en.srt">SRT · ${edition} ↓</a></p>
  <p>WebVTT requests a position near the top of the picture to leave the film’s own titles visible. SRT is the plain text option. These tracks transcribe on-screen text and identify the instrumental music.</p>
  <h2>Cover and reference files</h2>
  <p><a href="${thumb}" download>Before and after thumbnail ↓</a> &nbsp; <a href="${base}.sections.json" download>All 60 event timings ↓</a></p>
  <p>The JSON is a reference for editing. YouTube reads manual chapters from your saved description.</p>
 </section>`
})
const html=`<!doctype html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Upload notes · Canberra through time</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f4eb;color:#182f31;font:16px/1.5 system-ui,sans-serif}main{max-width:1060px;padding:36px 4.5vw 52px;margin:auto}
header{display:grid;grid-template-columns:1.04fr 1fr;gap:30px;align-items:center;margin-bottom:20px}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.05}
h1{font-size:clamp(38px,5vw,65px);margin:12px 0}h1 i{color:#856026}small{font-weight:650;letter-spacing:.13em;text-transform:uppercase;color:#40635e}
img{display:block;width:100%;border-radius:8px}h2{font-size:30px;margin:27px 0 12px}button,a,summary{cursor:pointer}a{color:#215b57;text-underline-offset:3px}
button{color:#173d3c;background:transparent;border:1px solid #255d5a;border-radius:20px;padding:8px 16px;font:600 14px system-ui}
nav{border-bottom:1px solid #bac6b9;padding:12px 0 19px;display:flex;gap:9px;flex-wrap:wrap;align-items:center}
button[aria-pressed=true],button:hover{background:#173d3c;color:white}.filename{font:14px ui-monospace,monospace;margin:15px 0;overflow-wrap:anywhere}
p{max-width:76ch;margin:10px 0 14px}textarea{background:#fffef9;color:inherit;padding:13px;border:1px solid #b7bdb2;border-radius:7px;width:100%;font:inherit;resize:vertical}
.line{display:flex;gap:9px;justify-content:space-between;align-items:center;margin-bottom:8px}label,summary{font-weight:630}details{padding:10px 0;border-bottom:1px solid #bcc7ba}
.copy{margin:14px 0}.downloads,footer{display:flex;flex-wrap:wrap;gap:17px}footer{font-size:14px;margin-top:32px;border-top:1px solid #b7bdb2;padding-top:18px}
#status{margin-left:auto;color:#215b57;font-size:14px}button:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #a66a1c;outline-offset:3px}
@media(max-width:620px){header{grid-template-columns:1fr;gap:12px}header img{max-width:350px}main{padding:20px}textarea[rows="1"]{height:92px}#status{margin:0}h1 br{display:none}}
</style></head>
<body><main><header><div><small>YouTube upload notes · 4K</small><h1>Canberra <br><i>through time</i></h1>
<p>Choose the film you’re uploading. Each cut has its own timestamps and subtitles.</p></div>
<a href="${thumb}"><img src="${thumb}" alt="The Molonglo floodplain beside Lake Burley Griffin and Parliament House"></a></header>
<nav aria-label="Film length"><button data-film="0" aria-pressed="true">13:20 feature</button><button data-film="1" aria-pressed="false">8:00 short cut</button><span id="status" role="status"></span></nav>
${panels.join('\n')}
<footer><a href="https://support.google.com/youtube/answer/9884579?hl=en">YouTube chapter guide</a>
<a href="https://support.google.com/youtube/answer/2734796?hl=en">Add subtitles</a>
<a href="https://support.google.com/youtube/answer/2734698?hl=en">Caption formats</a>
<a href="https://canberra-through-time.samjb.workers.dev/">Interactive tour</a></footer>
</main><script>
const statusLine=document.getElementById('status')
for(const b of document.querySelectorAll('[data-film]'))b.onclick=()=>{
 for(const a of document.querySelectorAll('[data-film]')){a.setAttribute('aria-pressed',String(a===b));document.getElementById('film'+a.dataset.film).hidden=a!==b}
 statusLine.textContent=''
}
for(const b of document.querySelectorAll('[data-for]'))b.onclick=async()=>{
 const t=document.getElementById(b.dataset.for)
 try{await navigator.clipboard.writeText(t.value);statusLine.textContent='Copied for '+document.querySelector('[aria-pressed=true]').textContent}
 catch{t.focus();t.select();statusLine.textContent='Selected. Press ⌘C or Ctrl+C.';return}
 b.textContent='Copied ✓'
 setTimeout(()=>b.textContent='Copy '+t.labels[0].textContent.toLowerCase(),1500)
}
</script></body></html>`
const guide='START-HERE.html'
fs.writeFileSync(dir+guide,html+'\n')
extras.unshift(guide)
const data=Object.fromEntries(extras.map(name=>[name,fs.readFileSync(dir+name)]))
const zip=zipSync(data,{level:6})
const decoded=unzipSync(zip)
for(const name of extras)assert(data[name].equals(decoded[name]))
fs.writeFileSync('output/Canberra-YouTube-extras.zip',zip)
const checksum=read('SHA256SUMS').split('\n').filter(v=>v.endsWith('.mp4'))
assert.equal(checksum.length,2)
for(const [name,file] of Object.entries(data))checksum.push(createHash('sha256').update(file).digest('hex')+'  '+name)
fs.writeFileSync(dir+'SHA256SUMS',checksum.join('\n')+'\n')
console.log('Checked',extras.length,'companion files in the offline upload kit,',zip.length,'bytes')

