"""Fetch the open, state published vectors for the metropolitan study area.
Coordinates in EPSG:7855 (MGA 2020 zone 55), compressed on disk."""
import json,gzip,time,requests,re,sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from catalogue import RAW,ACT
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
BBOX=(675000,6069500,708500,6112500)
LAKE=(685500,6089100,698000,6094400)
LAYERS={
 'SURVEY_CONTROL_MARK':('ID,MARK_NAME_FULL,MARK_CONSTRUCTION,MARK_CONDITION,LIFECYCLE_STAGE_CURRENT,DATUM,PROJECTION,EASTING,NORTHING,HORIZONTAL_POSITIONAL_UNCERT,VERTICAL_POSITIONAL_UNCERT,RL_DATUM,REDUCED_LEVEL,HT_CLASS,HT_ORDER,DIVISION_NAME',BBOX),
 'SURVEY_CONTROL_MARK_STROMLO_ACT_GRID':('ID,MARK_NAME_FULL,MARK_CONSTRUCTION,MARK_CONDITION,LIFECYCLE_STAGE_CURRENT,DATUM,PROJECTION,EASTING,NORTHING,RL_DATUM,REDUCED_LEVEL,HT_CLASS,HT_ORDER,DIVISION_NAME',BBOX),
 'Historic_Aerial_Photo_Footprints':('*',LAKE),
 'Historic_Aerial_Photo_Footprints_METRO':('*',(686000,6077500,695000,6106000)),
 'WATER_BODY_POLY':('WATER_BODY_NAME,WATER_BODY_TYPE',BBOX),
 'WATER_BODY_LINE':('WATER_BODY_NAME,WATER_BODY_TYPE',BBOX),
 'DIVISIONS':('DIVISION_NAME',BBOX),
 'Pavement_Assets':('LOCATION,ASSET_SUB_TYPE,PAVEMENT_MATERIAL,OPERATIONAL_STATE',BBOX),
 'Kerb_Assets':('LOCATION,ASSET_SUB_TYPE,OPERATIONAL_STATE',LAKE),
 'Streetlight_Column_Assets':('COLUMN_HEIGHT,COLUMN_TYPE,LAMP_COUNT,OUTREACH_ARM_LENGTH,OUTREACH_ARM_COUNT,COLUMN_MATERIAL,OPERATIONAL_STATE',BBOX),
 'Traffic_Signal_Site_Assets':('LOCATION,FIXED_SIGNAL',BBOX),
 'CARPARK_LINE':('CURRENT_LIFECYCLE_STAGE,CARPARK_CATEGORY',BBOX),
 'On_Road_Cycle_Lane_Assets':('WIDTH,ASSET_SUB_TYPE,OPERATIONAL_STATE',BBOX),
 'Community_Path_Assets':('AVERAGE_WIDTH,PATH_SURFACE,OPERATIONAL_STATE',BBOX),
 'ROAD_CENTRELINES':('ROAD_NAME,HIERARCHY,DIVISION_NAME,ROAD_LIFECYCLE_STAGE,CL_LIFECYLE_STAGE',BBOX),
 'ROAD_EDGES':('ROAD_NAME,SEALED,EDGE_LIFECYLE_STAGE',LAKE),
 'ROAD_EDGES_METRO':('ROAD_NAME,SEALED,EDGE_LIFECYLE_STAGE',BBOX),
 'Bridge_Assets':('ASSET_NAME,LOCATION,STRUCTURE_LENGTH,STRUCTURE_WIDTH,NUMBER_OF_LANES',BBOX),
 'Urban_Lakes_and_Pond_Assets':('ASSET_NAME,LOCATION',BBOX),
 'Building_Assets':('ASSET_NAME,STRUCTURE_HEIGHT,SUBURB',BBOX),
 'BUILDING_FOOTPRINTS':('USE_DESCRIPTION,BUILDING_TYPE,CURRENT_LIFECYCLE_STAGE,DIVISION',BBOX),
 'Vegetation_Map_2026':('vegCommunity,treesp1,height_mean,canopyCover,formation',BBOX),
 'Mature_Trees_2020_Centre_Points':('crownHeight,canopyArea',LAKE),
}
def session():
 s=requests.Session()
 s.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=1,status_forcelist=(429,500,502,503,504))))
 return s
def get_layer(name):
 fields,bounds=LAYERS[name]
 layer=name.removesuffix('_METRO')
 d=json.loads((RAW/(layer+'.json')).read_text())['layers'][0]
 url=ACT+f'ACTGOV_{layer}/FeatureServer/{d["id"]}/query'
 dest=RAW/(name+'.json.gz')
 if dest.exists(): return
 params={'f':'json','geometry':','.join(map(str,bounds)),'geometryType':'esriGeometryEnvelope','inSR':7855,'outSR':7855,'spatialRel':'esriSpatialRelIntersects','where':'1=1','outFields':fields+',OBJECTID' if fields!='*' else fields,'geometryPrecision':2,'orderByFields':'OBJECTID','resultRecordCount':d['maxRecordCount']}
 temp=RAW/(name+'.json.gz.part')
 s=session()
 try:
  n=0
  with gzip.open(temp,'wt',compresslevel=3) as out:
   while True:
    params['resultOffset']=n
    response=s.get(url,params=params,timeout=80)
    response.raise_for_status()
    raw=response.json()
    if 'error' in raw: raise ValueError(raw['error'])
    features=raw['features']
    if not features: break
    for f in features:out.write(json.dumps(f,separators=(',',':'))+'\n')
    n+=len(features)
    if not raw.get('exceededTransferLimit'):break
    if n%20000==0: print(name,n,flush=True)
    time.sleep(.12)
  temp.replace(dest)
  print(name,n,'complete',flush=True)
 except Exception as err:print(name,str(err)[:300],flush=True);raise
def read(name):
 with gzip.open(RAW/(name+'.json.gz'),'rt') as f:
  for line in f:
   row=json.loads(line)
   if row.get('geometry'):yield row['attributes'],row['geometry']
if __name__=='__main__':
 with ThreadPoolExecutor(3) as pool:list(pool.map(get_layer,sys.argv[1:] or list(LAYERS)))
