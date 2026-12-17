import assert from 'node:assert/strict'
import test from 'node:test'
import {DirectionalLight,Scene,Vector3,WebGPUCoordinateSystem,WebGLCoordinateSystem} from 'three/webgpu'
import {pose,type Pose} from '../src/math'
import {duration,fromSeconds,viewAt} from '../src/time'
import {fitSunShadow} from '../src/shadows'
import {Atmosphere} from '../src/atmosphere'

const sun=new Atmosphere(new Scene()).sun

test('The sun covers the full terrain height at every film frame and on freely navigated views',()=>{
 const light=new DirectionalLight()
 const {camera}=light.shadow
 const up=new Vector3(),ray=new Vector3(),edge=new Vector3(),receiver=new Vector3()
 // Intersect each extreme projected ray with the bottom and top of the
 // landscape in world coordinates, then use Three's actual shadow matrix.
 function check(v:Pose){
  fitSunShadow(light,sun,v)
  light.updateMatrixWorld()
  light.target.updateMatrixWorld()
  light.shadow.updateMatrices(light)
  up.setFromMatrixColumn(camera.matrixWorld,1)
  ray.setFromMatrixColumn(camera.matrixWorld,2)
  for(const sign of [-1,1]){
   edge.copy(light.target.position).addScaledVector(up,sign*camera.top)
   const height=sign===1?-210:1490
   receiver.copy(edge).addScaledVector(ray,(height-edge.y)/ray.y).applyMatrix4(light.shadow.matrix)
   assert.ok(Math.abs(receiver.y-(sign+1)/2)<1e-7)
   assert.ok(receiver.z>.0001&&receiver.z<.9999,'Terrain escaped the sun camera at range '+v.range)
  }
  assert.ok(Math.abs(light.shadow.bias*(camera.far-camera.near)+.17975)<1e-8)
 }
 camera.coordinateSystem=WebGPUCoordinateSystem
 light.shadow.mapSize.set(4096,4096)
 for(const cut of ['long','tour'] as const){
  for(let i=0;i<duration(cut)*24;i++)check(viewAt(fromSeconds(i/24,cut)))
 }
 for(const system of [WebGPUCoordinateSystem,WebGLCoordinateSystem] as const){
  camera.coordinateSystem=system
  for(const size of [1024,2048]){
   light.shadow.mapSize.set(size,size)
   for(const y of [-122,0,762])for(const range of [5,240,4900,38500]){
    check(pose(-17500,22600,y,range,-110,89.9))
    check(pose(12500,-19600,y,range,179,-12))
   }
  }
 }
})

test('Near landmark views keep their original contact shadows',()=>{
 const light=new DirectionalLight()
 fitSunShadow(light,sun,pose(100,-100,12,90,10,25))
 const {camera,bias}=light.shadow
 assert.deepEqual([camera.near,camera.far,camera.right],[10,7200,162])
 assert.ok(Math.abs(bias+.000025)<1e-12)
})
