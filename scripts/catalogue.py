"""Inventory of public spatial data. Saves metadata only."""
from concurrent.futures import ThreadPoolExecutor
import requests, pathlib, json, re
RAW=pathlib.Path('data/raw')
ACT='https://services1.arcgis.com/E5n4f1VY84i0xSjy/ArcGIS/rest/services/'
def save(item):
    name,url=item
    path=RAW/name
    try:
        if not path.exists():
            r=requests.get(url,timeout=45)
            r.raise_for_status()
            if '.json' in name and 'error' in r.json(): print(name, str(r.json())[:200]);return
            path.write_bytes(r.content)
        print(name,path.stat().st_size,flush=True)
    except Exception as e: print(name,str(e)[:180])
if __name__=='__main__':
    items={
        'act-s3.js':'https://files.actmapi.act.gov.au/s3.js',
        'act-catalog.json':ACT+'?f=json',
        'ga-catalog.json':'https://services.ga.gov.au/gis/rest/services?f=json',
        'elevation.html':'https://elevation.fsdf.org.au/',
        'elvis.js':'https://elevation.fsdf.org.au/main-RSMEHK24.js',
        'nla.html':'https://www.library.gov.au/research/guides-and-resources/guides-selected-collections/griffin-and-early-canberra-collection',
        'overture.xml':'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/?prefix=release/&delimiter=/',
        'bbbike.html':'https://download.bbbike.org/osm/bbbike/Canberra/',
        'act.gov.html':'https://www.actmapi.act.gov.au/access-imagery-and-elevation'
    }
    for l in ['SURVEY_CONTROL_MARK','SURVEY_CONTROL_MARK_STROMLO_ACT_GRID','Historic_Aerial_Photo_Footprints','ROAD_CENTRELINES','ROAD_EDGES','Road_Network_2025_view','BLOCKS','BLOCK_RETIRED_view','Mature_Trees_2020_Centre_Points','BUILDING_FOOTPRINTS','DIVISIONS','WATER_BODY_LINE','WATER_BODY_POLY','Tree_Assets','Vegetation_Map_2026','Bridge_Assets','Building_Assets','Plant_Community_Type_PCT_Public','Urban_Lakes_and_Pond_Assets','Streetlight_Column_Assets','Pavement_Assets','Kerb_Assets','Traffic_Signal_Site_Assets','Community_Path_Assets','CARPARK_LINE','On_Road_Cycle_Lane_Assets','ROAD_RESERVES']:
        items[l+'.json']=ACT+'ACTGOV_'+l+'/FeatureServer/layers?f=json'
    with ThreadPoolExecutor(4) as pool: list(pool.map(save,items.items()))
