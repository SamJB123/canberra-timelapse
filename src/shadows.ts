import type {DirectionalLight,Vector3} from 'three/webgpu'
import type {Pose} from './math'

// World heights are metres relative to 550 m AHD. Include the terrain
// tile bounds (-210 … 1490), their skirts and the objects above them.
const bottom=-260, top=1700
const minReach=3600, near=10, pad=32
const biasMetres=-.000025*(2*minReach-near)

/** Fit the full height of the landscape inside the sun's projection.
 * With reversed depth, terrain beyond the far plane compares darker
 * than even an empty shadow texel, leaving a rectangle on wide shots.
 * sun is the unit vector from the target towards the directional light.
 */
export function fitSunShadow(light:DirectionalLight,sun:Vector3,v:Pose){
 const {shadow}=light, camera=shadow.camera
 const radius=Math.min(4300,Math.max(162,v.range*.87))
 const size=2*radius/shadow.mapSize.x
 const snap=(x:number)=>Math.round(x/size)*size
 const anchor=light.target.position.set(snap(v.x),snap(v.y),snap(v.z))

 // The shadow camera's up axis contributes up to this much elevation
 // at a map edge. The rest is depth along the sun ray, scaled by sun.y.
 const rise=radius*Math.hypot(sun.x,sun.z)
 const front=Math.max(minReach,(rise+top-anchor.y)/sun.y+near+pad)
 const back=Math.max(minReach,(rise+anchor.y-bottom)/sun.y+pad)
 light.position.copy(sun).multiplyScalar(front).add(anchor)
 camera.left=camera.bottom=-radius
 camera.right=camera.top=radius
 camera.near=near
 camera.far=front+back
 // Preserve the contact offset in metres across zoom levels.
 shadow.bias=biasMetres/(camera.far-camera.near)
 camera.updateProjectionMatrix()
}
