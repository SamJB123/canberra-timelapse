const paths={
 play:'M6 4v16l13-8z',pause:'M7 5v14M17 5v14',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',
 next:'m5 5 11 7-11 7zM19 5v14',prev:'m19 5-11 7 11 7zM5 5v14',
 north:'M12 2 4 21l8-4 8 4zM12 2v15',lens:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
 compare:'M12 2v20M9 5H3v14h6m6-14h6v14h-6M6 9v6',
 chapters:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 swap:'M3 8h18l-4-4m4 12H3l4 4',close:'M5 5l14 14M19 5 5 19',
 audio:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 sound:'M3 10v4m4-9v14m5-16v18m5-14v10m4-8v6',
 library:'M3 9h18L12 3zM5 11v7m5-7v7m4-7v7m5-7v7M3 21h18',
 settings:'M3 6h4M11 6h10M3 18h10m4 0h4M3 12h10m4 0h4M9 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 11v5m0-9v.1',
 pin:'M12 22s8-8.1 8-13A8 8 0 0 0 4 9c0 5 8 13 8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 check:'M4 12l5.5 5.5L20 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',contract:'M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5',
 orbit:'M19 10a7 7 0 0 1-7 9 7 7 0 0 1-7-9M6 7a7 7 0 0 1 12 0M3 9C-6 17 30 17 21 9M5 12l-2-3 3-1',
 arrow:'M4 12h16m-6-6 6 6-6 6',link:'M10 14a4 4 0 0 0 6 0l5-5a4.25 4.25 0 0 0-6-6l-3 3m2 4a4 4 0 0 0-6 0l-5 5a4.25 4.25 0 0 0 6 6l3-3',
 external:'M10 5H4v15h15v-6M13 4h7v7M9 15 20 4',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 camera:'M3 6h12v12H3zM15 10l6-3v10l-6-3',hidden:'m3 3 18 18M10 6c7-1 11 4 12 6l-2 3m-4 2C9 21 3 15 2 12l4-5m4 3a3 3 0 0 0 4 4',
 replay:'M4 11a8 8 0 1 1 1 6M4 5v6h6',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM9 8a3 3 0 1 1 5 3c-1 1-2 1-2 3m0 3v.2',
 map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
 menu:'M4 6h16M4 12h16M4 18h16',calendar:'M3 5h18v16H3zM8 3v5m8-5v5M3 10h18M8 14h1m5 0h1m-7 3h1',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 6v6l4 3',
} as const
export type Glyph=keyof typeof paths
export function Icon(p:{name:Glyph;size?:number;fill?:boolean}){
 return <svg class="glyph" width={p.size||19} height={p.size||19} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[p.name]} stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width={p.name==='pause'?3.8:1.7} fill={p.fill?'currentColor':'none'}/></svg>
}
export function Mark(){
 return <svg width="53" height="35" viewBox="0 0 60 38" fill="none" aria-hidden="true" class="mark">
 <path d="M2 28Q16 26 24 17L30 9 36 17Q44 26 58 28M2 33Q15 30 26 22L30 18 34 22Q45 30 58 33M30 19V2L40 5 30 7" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"/>
 <path d="M18 33h24M15 34v-3m30 3v-3M3 34h7m40 0h7" stroke="currentColor" stroke-width="2"/>
 </svg>
}
