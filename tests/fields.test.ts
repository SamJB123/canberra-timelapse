import test from 'node:test'
import assert from 'node:assert/strict'
import {accessTracks,duntroon,canberry,worldPoint,herd,insideField} from '../src/models/estates'

test('Paddocks contain the flock and are free of drives and passing tracks',()=>{
 for(const e of [canberry,duntroon]){
  for(const [index,field] of e.fields.entries()){
   const fence=field.map(p=>worldPoint(e,p))
   for(const [x,z] of herd(e,index,e===canberry?102:index===0?36:32))assert.ok(insideField(field,x,z,2.25))
   for(const route of [...accessTracks,...e.drives.map(d=>d.map(p=>worldPoint(e,p)))]){
    for(let j=1;j<route.length;j++){
     const [x,z]=route[j-1],[a,b]=route[j]
     const l=Math.hypot(x-a,z-b)
     for(let v=0;v<=l;v+=.28)for(const offset of [-2.2,0,2.2]){
      const u=x+((a-x)*v+(z-b)*offset)/l,w=z+((b-z)*v+(a-x)*offset)/l
      assert.ok(!insideField(fence,u,w),'Pasture crossed at '+[u,w])
     }
    }
   }
  }
 }
})
