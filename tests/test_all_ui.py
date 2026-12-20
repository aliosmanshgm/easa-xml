from pathlib import Path
from playwright.sync_api import sync_playwright
from lxml import etree as E
import threading,http.server,functools,json,sys,os
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'));from validate_v22 import validate
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
codes={'gm_':'GM-2025/1','Intibak':'SDED-2026/1','UOD':'UOD-2026/1','UED':'UED-2026/1','SHT-EGITIM':'SHT-EĞİTİM/SINAV','SHT-KIRALAMA':'SHT-KİRALAMA','SHT-IHA':'SHT-İHA','SHT-6AF':'SHT-6AF'}
out=[]
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}),args=['--no-sandbox'])
 for prefix,code in codes.items():
  page=b.new_page(viewport={'width':1440,'height':960});page.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True));page.goto(f'http://127.0.0.1:{server.server_port}/tests/ui-harness.html')
  f=next(Path(sys.argv[1]).glob(prefix+'*.pdf'));page.locator('#testFile').set_input_files(str(f.absolute()))
  page.locator('[name=code]').fill(code,timeout=60000);page.locator('[name=title]').fill('TEST '+code);page.locator('[name=versionDate]').fill('2026-12-20')
  if code.startswith(('GM','SDED','UOD','UED')):page.locator('[name=kind]').select_option('genelge')
  page.locator('[data-tr-import=next]').click();frame=page.frame_locator('#trStructureFrame')
  frame.locator('#applyToImport').wait_for(state='visible',timeout=60000)
  frame.locator('#pdfCanvas').wait_for(state='visible',timeout=60000)
  frame.locator('#applyToImport').click(timeout=60000)
  page.locator('[data-tr-import=download]').wait_for(timeout=60000)
  for c in page.locator('[data-final-check]').all():c.check()
  page.locator('[data-tr-import=download]').click()
  xml=page.evaluate('out.download');assert xml, (code,page.evaluate('out.errors'))
  q=validate(E.fromstring(xml.encode()).getroottree());assert q['valid'],q
  print('PASS',code, len(xml),flush=True);out.append(code);page.close()
 b.close()
print('PASS: '+str(len(out))+' editor sessions; no cloud write.')
