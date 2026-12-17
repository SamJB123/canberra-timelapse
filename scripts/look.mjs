import {browserTest} from './browser.mjs'
const {browser,page:p,errors}=await browserTest({query:process.argv[2]||'?test',width:Number(process.env.W)||1440,height:Number(process.env.H)||900,touch:!!process.env.TOUCH})
try{
 await p.waitForFunction(()=>window.ready||window.player?.failure,null,{timeout:30000}).catch(()=>{})
 const inspect=()=>p.evaluate(()=>{const w=window.player;return [document.body.innerText.slice(0,180),w?.mode,w?.ready,w?.readyAudio,w?.busy,w?.playing,w?.time,w?.panel]})
 const shot=async name=>{await p.waitForTimeout(850);console.log(name,await inspect());await p.screenshot({path:'output/'+(process.env.PREFIX||'ui')+name+'.jpg',quality:95})}
 await shot('home')
 if(!process.env.JUST){
  await p.getByRole('button',{name:/Play tour/}).first().click({timeout:5000})
  await p.waitForTimeout(1200)
  await shot('tour')
  await p.evaluate(()=>window.player.seek(263,true))
  await shot('water')
  await p.getByRole('button',{name:/Compare dates/}).click({timeout:5000})
  await shot('compare')
  await p.evaluate(()=>{const c=window.player;c.compare();c.seek(480);c.fly({x:170,z:600,y:26,pitch:19,range:2300,yaw:-42})})
  await p.waitForTimeout(880)
  await shot('free')
  await p.evaluate(()=>window.player.open('search'))
  await shot('search')
 }
}finally{console.log('errors',errors.length);await browser.close()}
