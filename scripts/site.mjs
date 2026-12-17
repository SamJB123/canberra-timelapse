import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join,relative} from 'node:path'
const scored=process.argv.includes('--with-tour-audio')
const sha=b=>createHash('sha256').update(b).digest('hex')
function files(dir){
 const out=[]
 for(const d of fs.readdirSync(dir,{withFileTypes:true})){
  const f=join(dir,d.name)
  if(d.isDirectory())out.push(...files(f))
  else if(d.isFile())out.push(f)
  else throw Error('No symlinks in the publication directory: '+f)
 }
 return out.sort()
}
const pack=process.argv.includes('--data')
if(pack){
 const kinds={tiles:'Building footprint, time and height records',roofs:'Roof and facade attributes and ridge geometry',groves:'Tree positions, crowns and chronology',kerbs:'Linework, lighting and paths',streets:'Road polygons by tile'}
 const models={
  approaches:'Bridge approach centrelines, local to x = -7560, z = -1369.5 at -47.55 degrees.',
  coppins:'Two alignments of Coppins Crossing Road. Coordinates in model metres.',
  chambers:'Parliament House solids with inferred parts. Local origin x = 143.6, z = 1290.7, rotated 37.26 degrees.',
  hill:'Interpreted commencement and hostel positions from ACT Detail Series J7C.',
  commonwealth:'Fitted Commonwealth Avenue Bridge profile coefficients and interpreted spans.'
 }
 fs.mkdirSync('public/data/models',{recursive:true})
 for(const key of Object.keys(models))fs.copyFileSync('src/models/'+key+'.json','public/data/models/'+key+'.json')
 const contents=files('public/data').map(f=>{
  const url='/'+relative('public',f)
  const tile=url.split('/')[2]
  const bytes=fs.readFileSync(f)
  return {url,bytes:bytes.length,sha256:sha(bytes),role:(tile==='models'&&models[url.split('/')[3].split('.')[0]])||kinds[tile]||tile.split('.')[0]+' layer or register'}
 })
 const register={edition:'2026-12-13',projection:'MGA2020 zone 55. x = E - 693000, z = 6092000 - N. Authoring units are metres.',terms:'/evidence.html#credits',database:'Derived OSM and Overture building and street data are available under ODbL 1.0. Other source terms as linked. This does not include audio.',data:contents}
 fs.writeFileSync('public/data-register.json',JSON.stringify(register,null,1)+'\n')
 process.exit(0)
}
let tag=''
if(scored){
 // Only the two complete, edited tour mixes are eligible for publishing.
 // Use constant-rate frames so byte seeks stay exactly proportional to
 // time, even when a browser rebuilds an MP3 index after a jump.
 const encoded=new Map(), hash=createHash('sha256')
 for(const [cut,duration] of [['long',800],['tour',480]]){
  const source='.local/'+cut+'.wav'
  const temp='.local/'+cut+'.web.mp3'
  const sourceProbe=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','-show_format',source]))
  if(sourceProbe.streams.length!==1||sourceProbe.streams[0].channels!==2||Math.abs(Number(sourceProbe.format.duration)-duration)>.01)throw Error('Invalid stereo master '+cut)
  execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',source,'-map','0:a:0','-c:a','libmp3lame','-ar','48000','-b:a','224k','-map_metadata','-1','-metadata','artist=Geoff Knorr','-metadata','title=Australia · Canberra through time · '+(cut==='long'?'13:20':'8:00'),temp])
  const v=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','-show_format',temp]))
  if(v.streams.length!==1||v.streams[0].codec_name!=='mp3'||v.streams[0].channels!==2||Math.abs(v.format.duration-duration)>.08)throw Error('Invalid mix '+cut)
  const data=fs.readFileSync(temp)
  encoded.set(cut,data)
  hash.update(data)
 }
 tag=hash.digest('hex').slice(0,12)
 const folder='dist/score/'+tag
 fs.mkdirSync(folder,{recursive:true})
 for(const [cut,bytes] of encoded){
  fs.writeFileSync(folder+'/'+cut+'.mp3',bytes)
  // The Workers assets binding does not always include Content-Length.
  // Capture sizes from the encoded files so byte slices can be streamed.
  fs.appendFileSync('dist/_headers',`\n/score/${tag}/${cut}.mp3\n  X-Score-Size: ${fs.statSync(folder+'/'+cut+'.mp3').size}\n`)
 }
 let html=fs.readFileSync('dist/index.html','utf8')
 if(html.includes('name="canberra-score"'))throw Error('Run a clean Vite build first')
 fs.writeFileSync('dist/index.html',html.replace('</head>',`<meta name="canberra-score" content="/score/${tag}/">\n</head>`))
}
const list=files('dist')
const valid=/^(index\.html|evidence\.html|transcript\.html|404\.html|reader\.css|_headers|data-register\.json|poster\.jpg|mark\.svg|type\/[\w-]+\.(woff2|txt)|assets\/[\w.-]+\.(js|css|woff2)|data\/[\w.-]+(?:\/[\w.-]+)?\.(?:json|gz)|chapters\/[0-9]+\.jpg)$/
let total=0
for(const f of list){
 const name=relative('dist',f)
 const size=fs.statSync(f).size
 if(!valid.test(name)&&!(scored&&['long','tour'].some(k=>name==='score/'+tag+'/'+k+'.mp3')))throw Error('Unexpected asset '+name)
 if(size>25*1024*1024||size<1)throw Error('Asset size '+f)
 if(/\.(js|html|css|json|txt)$/.test(name)&&/\/Users\/|\.env\.local|CLOUDFLARE_API_TOKEN|\/Downloads\/Christopher/.test(fs.readFileSync(f,'utf8')))throw Error('Private path or environment in '+name)
 total+=size
}
console.log('Checked',list.length,'published files,',total,'bytes, tour mix version',tag||'off')

