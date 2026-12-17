import { events } from '../src/story'
import { toSeconds, type Edition } from '../src/time'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const names={long:'01-Canberra-through-time-13m20s',tour:'02-Canberra-through-time-08m00s'}
const focus:Record<string,number>={duntroon:70.4,old:182.56,'high-court':337,embassy:305.7,protest:311.54,apology:427.7,owl:433.48,'molonglo-bridge':470.63,parliament:368.4,today:477.3}
const key:Edition=process.argv[2]==='tour'?'tour':'long'
const file='output/YouTube/'+names[key]+'.mp4'
const root='data/stage/frames-'+key
mkdirSync(root,{recursive:true})
mkdirSync('output/Review',{recursive:true})
const list=[]
for(const [i,e] of events.entries()){
 const t=focus[e.id]??e.focus
 // The opening title is timed in real seconds for both cuts.
 const at=i===0?2.75:Math.round(toSeconds(t,key)*24)/24
 const dest=root+'/'+String(i).padStart(2,'0')+'-'+e.id+'.jpg'
 const args=['-nostdin','-hide_banner','-loglevel','error','-y','-ss',at.toFixed(6),'-i',file,'-an','-frames:v','1','-vf','scale=960:540:flags=lanczos','-q:v','3',dest]
 if(['duntroon','old','racecourse','kings','commonwealth','fill','parade','protest','high-court','gallery','apology','owl','molonglo-bridge'].includes(e.id)){
  args.push('-an','-frames:v','1','-q:v','2','output/Review/'+key+'-'+e.id+'.jpg')
 }
 execFileSync('ffmpeg',args,{stdio:'inherit'})
 list.push({at,stamp:e.stamp,title:e.title,frame:Math.round(24*at),dest})
}
writeFileSync(root+'/index.json',JSON.stringify(list,null,2))
console.log(key,list.length,'event frames')

