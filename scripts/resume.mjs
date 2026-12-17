import {browserTest} from './browser.mjs'
const {browser,page:p,errors}=await browserTest({
 query:process.env.Q||'',width:1152,height:720,
 init:async p=>{
  await p.addInitScript(()=>{
    window.Audio=class extends Audio{
      constructor(...args){
       super(...args)
       window.track=this
       for (const e of ['error','waiting','loadedmetadata','canplay','play','playing','seeking','seeked','pause','stalled','ended']){
        this.addEventListener(e,()=>console.info('audio',e,this.currentTime.toFixed(3),this.readyState,this.seekable.length?this.seekable.end(0):'no seekable range'))
       }
      }
    }
  })
  p.on('response',r=>{if(r.url().includes('.mp3')){const h=r.headers(); console.log('media',r.url(),r.status(),h['accept-ranges'],h['content-length'],h['content-range'],h['content-encoding'])}})
 }
})
try{
 p.setDefaultTimeout(30000)
 const btn=name=>p.getByRole('button',{name}).first().click()
 const show=async name=>console.log(name,await p.evaluate(()=>{const a=window.track;return [document.querySelector('.counter')?.textContent,+document.querySelector('[aria-label="Timeline"]')?.value,a.currentTime,a.duration,a.seekable.length?a.seekable.end(0):0,a.buffered.length?a.buffered.end(0):0,location.hash]}))
 await p.waitForFunction(()=>window.ready,null,{timeout:80000})
 await btn(/Play tour/)
 await p.waitForTimeout(4650)
 await show('first')
 await btn('Pause tour')
 await p.waitForTimeout(700)
 await show('pause')
 await btn(/Play tour/)
 await p.waitForTimeout(800)
 await show('resume')
 await p.waitForTimeout(1750)
 await show('resumed')
 await btn('Pause tour')
 await p.getByLabel('Timeline',{exact:true}).fill('437')
 await p.waitForTimeout(380)
 await show('seek')
 await btn(/Play tour/)
 await p.waitForTimeout(1300)
 await show('seek playback')
 await p.waitForTimeout(2350)
 await show('seek playback again')
 console.log('errors',errors.length)
}finally{await browser.close()}
