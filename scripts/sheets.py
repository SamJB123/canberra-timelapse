"""Local map-sheet control sources. Raw maps remain out of the public packages."""
from historic import frame
from catalogue import ThreadPoolExecutor
from pathlib import Path
def register():
 for sheet in ['H7B','H7D','J6C','J6D','J7A','J7B','J7C','J7D','K7A','H4A','H10C','H11A','H11C']:
  yield (sheet+'.pdf',f'ContourAndDetailMaps/Contour Maps 1_2400 Series/{sheet}.pdf')
 for sheet in ['index48','J6A21','J7A15']:
  key='Contour Maps Index South 1_480' if sheet=='index48' else sheet
  yield (sheet+'.pdf',f'ContourAndDetailMaps/Contour Maps 1_480 Series/{key}.pdf')
 for sheet in ['208-600','208-594','200-600']:
  yield (sheet+'.pdf',f'ContourAndDetailMaps/Detail Maps 1_10000 Planning Series/{sheet}.pdf')
if __name__=='__main__':
 with ThreadPoolExecutor(3) as pool:list(pool.map(frame,register()))
