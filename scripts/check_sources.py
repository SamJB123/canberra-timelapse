"""Check links in the local source register. Do not download full archives."""
import json,requests,sys,subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from bs4 import BeautifulSoup as Soup
sources=json.loads(subprocess.check_output(['node','--import','tsx','--input-type=module','-e','import {sources} from "./src/library.ts"; console.log(JSON.stringify(sources))']))
Path('data/stage/links.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2))
def check(pair):
 key,(label,url)=pair
 stream=url.lower().split('#')[0].endswith(('.zip','.pdf'))
 try:
  with requests.get(url,timeout=13,stream=True) as r:
   text=''
   if not stream and 'html' in r.headers.get('content-type',''):
    title=Soup(r.content,'html.parser').title
    if title:text=title.get_text(' ',strip=True)[:120]
   return key,[r.status_code,text,r.url]
 except Exception as e:return key,[0,str(e)[:136],url]
if __name__=='__main__':
 with ThreadPoolExecutor(5) as pool:
  out=dict(pool.map(check,sources.items()))
 Path('data/stage/linktest.json').write_text(json.dumps(out,indent=2))
 print('Sources:',len(out),'exceptions:')
 for key,(code,title,url) in out.items():
  if code!=200 or 'not found' in title.lower() or '404' in title: print(key,code,title[:62])

