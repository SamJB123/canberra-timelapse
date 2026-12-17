from catalogue import RAW, save, ThreadPoolExecutor
import xml.etree.ElementTree as ET
import re,sys
S3='https://actmapi-open-data.s3.amazonaws.com/'
def paths(prefix):
 path=prefix.strip('/').replace('/','-')+'.xml'
 save((path,S3+'?delimiter=/&prefix='+prefix))
 root=ET.parse(RAW/path)
 print(prefix, [e.text for e in root.findall('.//{*}CommonPrefixes/{*}Prefix')][:20],[(e.findtext('{*}Key'),e.findtext('{*}Size')) for e in root.findall('.//{*}Contents')][:5])
if __name__=='__main__':
 with ThreadPoolExecutor(3) as pool:list(pool.map(paths,sys.argv[1:]))
