import {atDate} from './math'
import type {Ring} from './data'
import survey from './models/anzac.json'

export const paradeStart=1964.86
export const paradeOpen=atDate(1965,4,25)
export const paradeIslands=survey.islands as {rim:Ring;gravel:Ring}[]
export const paradePaths=survey.paths as Ring[]
export const paradeForecourt=survey.forecourt as Ring

// Distances down the land axis from the Memorial. The observed median
// centres drift almost two metres from that axis towards Constitution Ave.
const scale=Math.hypot(.605,.796)
export function onParade(d:number,off:number):[number,number]{
 return [2443.7+(-.605*d+.796*off)/scale,-1728.7+(.796*d+.605*off)/scale]
}
// Paired Hebe beds measured on ACT aerial imagery. Unequal spacing leaves
// openings for the memorial cross axes and the Currong–Blamey intersection.
export const bedLength=24.4,bedWidth=6.1
export const paradeBeds=[330.8,397.4,464.35,519.2,586.25,641.1,708.15,763.1,830.15,885,952,1006.9,1073.9,1140.9]
 .flatMap(d=>[-1,1].map(side=>({d,off:side*10.67-.15-.00134*d})))
