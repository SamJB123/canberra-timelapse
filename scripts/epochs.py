"""Growth brackets for neighbourhoods. They are deliberately coarse priors for
interpolation, NOT gazettal dates or construction records for particular parcels.
Refine with DLR WSF Evolution observations and separately dated landmarks."""
from geo import *
from surface import sample_global,Resampling
from scipy.ndimage import distance_transform_edt
brackets={}
def add(a,b,names):
 for n in names.upper().split(','):brackets[n.strip()]=(a,b)
add(1949,1966,"Lyneham, Dickson, O'Connor, Turner")
add(1925,1966,"Ainslie, Braddon")
add(1911,1970,"Acton")
add(1926,1969,"City")
add(1926,1958,"Reid")
add(1956,1972,"Campbell")
add(1959,1971,"Russell")
add(1959,1969,"Downer, Watson, Hackett")
add(1924,1976,"Parkes")
add(1947,1970,"Yarralumla, Deakin")
add(1926,1966,"Barton, Forrest, Griffith")
add(1922,1967,"Kingston")
add(1947,1965,"Narrabundah")
add(1952,1972,"Red Hill")
add(1914,1994,"Pialligo")
add(1939,2014,"Canberra Airport")
add(1962,1972,"Hughes, Curtin, Lyons, Garran")
add(1965,1973,"Pearce, Torrens, Mawson, Farrer, Chifley")
add(1976,1998,"O'Malley")
add(1986,1994,"Isaacs")
add(1966,1981,"Phillip")
add(1968,1979,"Weston, Waramanga, Fisher, Chapman, Rivett, Duffy, Holder, Stirling")
add(1928,1960,"Uriarra Village")
add(1974,1985,"Giralang, Kaleen")
add(1968,2018,"Bruce")
add(1966,1972,"Aranda, Cook, Macquarie")
add(1968,1988,"Belconnen")
add(1978,1987,"Florey")
add(1968,1976,"Page, Weetangera, Hawker, Scullin, Latham, Higgins, Holt")
add(1972,1981,"Macgregor, Charnwood, Flynn, Melba, Evatt, Spence, Fraser")
add(1981,1991,"Mckellar")
add(1994,2013,"Dunlop")
add(2014,2025,"Lawson")
add(1974,1983,"Kambah, Wanniassa")
add(1978,1988,"Monash, Gowrie, Fadden, Macarthur")
add(1981,1992,"Richardson, Gilmore, Chisholm, Theodore, Calwell, Isabella Plains, Oxley")
add(1989,2003,"Conder, Banks")
add(1985,2017,"Greenway")
add(1988,2002,"Gordon, Bonython")
add(1862,1994,"Tharwa")
add(1970,2013,"Mitchell")
add(2017,2026,"Taylor")
add(2015,2023,"Moncrieff")
add(2009,2019,"Casey")
add(1992,2012,"Ngunnawal, Amaroo, Nicholls")
add(1990,1996,"Palmerston")
add(1996,2023,"Gungahlin")
add(2004,2018,"Harrison")
add(2009,2018,"Crace, Bonner")
add(2006,2016,"Franklin, Forde")
add(2023,2026,"Kenny")
add(2016,2024,"Throsby")
add(2012,2026,"Jacka")
add(1884,1972,"Oaks Estate")
add(1972,2010,"Hume")
add(1940,1999,"Symonston")
add(2009,2025,"Beard")
add(1882,1977,"Hall")
add(2011,2020,"Wright")
add(2013,2024,"Coombs")
add(2022,2026,"Macnamara")
add(2015,2026,"Denman Prospect")
add(2023,2026,"Molonglo")
add(2020,2026,"Whitlam")
add(2018,2026,"Strathnairn")
add(1949,1980,"Fyshwick")
def data():
 # 24 m cells, registration to nearest settlement observation restricted to 55 m.
 n=2049; step=24.
 ze,xe=np.indices((n,n),dtype='f4')
 x=(xe-1024)*step;z=(ze-1024)*step
 obs=sample_global(['settlement.tif'],n,24,Resampling.nearest)
 dist,nearest=distance_transform_edt(obs==0,return_indices=True)
 wsf=np.where(dist<=2.28,obs[tuple(nearest)],0)
 rng=np.random.default_rng(580)
 # Coherent subdivision growth and smaller clusters along individual streets.
 def noise(k):return cv2.resize(rng.uniform(-1,1,(k,k)).astype('f4'),(n,n),interpolation=cv2.INTER_CUBIC)
 f=np.clip(.5+.31*noise(62)+.19*noise(124)+.08*noise(267)+.065*noise(480),.015,.995)
 early=np.zeros_like(obs)+1945;late=np.zeros_like(obs)+2000
 sub=np.zeros_like(obs,'u1')
 divisions=[]
 for i,(a,g) in enumerate(read('DIVISIONS')):
  name=a['DIVISION_NAME']
  shape=poly(g)
  if name=='CAPITAL HILL':brackets[name]=(1980,1988)
  a0,a1=brackets[name]
  raster_poly(early,shape,a0,step,-EXTENT,-EXTENT)
  raster_poly(late,shape,a1,step,-EXTENT,-EXTENT)
  raster_poly(sub,shape,i+1,step,-EXTENT,-EXTENT)
  divisions.append(dict(name=name.title(),start=a0,end=a1,x=round(shape.centroid.x),z=round(shape.centroid.y)))
 estimate=early+(late-early)*f
 # Locations where dates of early suburban centres and experimental housing
 # predate the rest of a district. All remain estimates.
 for x0,z0,r,a,b in [(770,-2200,550,1926,1938),(1500,-2310,700,1927,1940),(2130,-2580,810,1927,1952),(-360,-1830,660,1946,1961),(85,240,500,1923,1944),(1600,1580,550,1926,1942),(1840,2140,660,1924,1939),(400,2300,700,1927,1947),(4900,-360,700,1911,1948),(-990,750,640,1926,1959)]:
  region=np.hypot(x-x0,z-z0)<r
  estimate[region]=np.minimum(estimate[region],a+(b-a)*f[region])
 # Later reported settlement in already occupied suburbs is often *change*.
 # Trust it only in expansion areas or where the bracket crosses 1985.
 chosen=(wsf>1985)&(wsf>=early-2)&((late>=1985)|(sub==0)|((wsf>1995)&(late>1970)))
 estimate=np.where(chosen,np.clip(wsf,early,2026),estimate)
 estimate=np.where((wsf==1985)&(early<1985),np.minimum(estimate,1985),estimate)
 # South shore institutions, university and Duntroon are controlled separately.
 np.savez(STAGE/'settlement.npz',year=np.float32(estimate),wsf=np.uint16(wsf),chosen=chosen,sub=sub,early=early,late=late)
 writejson('data/evidence/districts.json',divisions)
 print(len(divisions),'divisions',chosen.sum(),'satellite cells')
if __name__=='__main__':data()
