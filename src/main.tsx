import {render} from '@solidjs/web'
import {Session} from './session'
import {World} from './world'
import {App} from './App'
import {initial} from './math'
import './style.css'

const canvas=document.getElementById('world') as HTMLCanvasElement
const params=new URLSearchParams(location.search)
const host=document.getElementById('app')!
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
if(local&&(params.has('probe')||params.has('film'))){
 const w=new World(canvas)
 Object.assign(window,{world:w,initial})
 w.init().then(async()=>{
  if(params.has('film')){
   const {director}=await import('./film')
   await director(w)
  }else w.draw(2026,initial)
  console.log('VIEW',w.backend)
  Object.assign(window,{ready:true})
 }).catch(e=>{console.error(e);host.textContent=e.stack})
}else{
 const player=new Session(canvas)
 render(()=><App player={player}/>,host)
 if(local&&params.has('test'))Object.assign(window,{player,world:player.world,initial})
 void player.init()
}
