/** Sparse ridge lines are indexed by footprint ordinal. Refuse a stale
 * companion even when a regenerated tile has the same polygon count. */
const crcTable=new Uint32Array(256)
for(let j=0;j<256;j++){
 let c=j
 for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
 crcTable[j]=c
}
function checksum(v:Uint8Array,end:number){
 let c=-1
 for(let i=16;i<end;i++)c=crcTable[(c^v[i])&255]^(c>>>8)
 return (~c)>>>0
}
export class RoofData {
 readonly view:DataView
 private cursor:number
 readonly total:number
 constructor(readonly data:Uint8Array,building:Uint8Array,end:number,total:number){
  this.view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  this.total=total
  this.cursor=12+total*10
  if(data.length<this.cursor||this.view.getUint32(0,true)!==1||this.view.getUint32(4,true)!==total||this.view.getUint32(8,true)!==checksum(building,end))throw Error('Roof register does not match footprints')
 }
 next(ordinal:number){
  const i=this.cursor
  if(i===this.data.length||this.view.getUint16(i,true)>ordinal)return
  if(this.view.getUint16(i,true)!==ordinal)throw Error('Roof order')
  const peaks=this.data[i+2],triangles=this.data[i+3],indices=i+4+peaks*5
  this.cursor=indices+3*triangles
  if(this.cursor>this.data.length)throw Error('Incomplete roof skeleton')
  return {peaks,start:i+4,indices,end:this.cursor}
 }
 finish(ordinal:number){
  if(ordinal!==this.total||this.cursor!==this.data.length)throw Error('Unmatched roof records')
 }
}
