from pathlib import Path
from playwright.sync_api import sync_playwright
import threading,http.server,functools,json,sys,os,tempfile
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'));from validate_v22 import validate,parse
server=http.server.ThreadingHTTPServer(("127.0.0.1",8768),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':960});page.on('pageerror',lambda e:print('PAGEERR',e,flush=True));page.goto('http://127.0.0.1:8768/tests/ui-harness.html')
 f=next(Path(sys.argv[1]).glob('gm_*.pdf'));page.locator('#testFile').set_input_files(str(f.absolute()))
 page.locator('[name=code]').fill('GM-2025/1');page.locator('[name=title]').fill('TEST amaçlı mevzuat başlığı');page.locator('[name=versionDate]').fill('2026-12-20')
 page.locator('[data-tr-import=next]').click()
 frame=page.frame_locator('#trStructureFrame');frame.locator('#applyToImport').wait_for(state='visible',timeout=15000)
 frame.locator('#pdfCanvas').wait_for(state='visible',timeout=20000);print('editor opened, canvas visible',flush=True);frame.locator('#search').fill('MADDE 1 —');frame.locator('.tree-node').filter(has_text='MADDE 1 —').first.click()
 # heading field locate by label (contains Turkish)
 frame.locator('label.field').filter(has_text='Madde başlığı').locator('input').fill('TEST-DÜZENLENMİŞ BAŞLIK')
 frame.get_by_role('button',name='Düğümü kaydet').click()
 frame.locator('#undo').click();frame.locator('#redo').click()
 
 frame.locator('#applyToImport').click();page.locator('[data-tr-import=download]').wait_for()
 page.locator('[data-tr-import=download]').click()
 assert page.evaluate('out.download') is None
 assert page.evaluate('out.errors.length')>=1
 for c in page.locator('[data-final-check]').all():c.check()
 page.locator('[data-tr-import=download]').click();xml=page.evaluate('out.download');assert 'TEST-DÜZENLENMİŞ BAŞLIK' in xml
 page.locator('[data-tr-import=publish]').click();page.get_by_text('Yeni sürüm kaydedildi').wait_for()
 result=page.evaluate('out');assert result['download']==result['published']['xml'];assert result['published']['original']==f.name
 from lxml import etree as E
 q=validate(E.fromstring(xml.encode()).getroottree());assert q['valid'],q
 print('UI PASS approval blocked, edit/undo/redo preserved, exact export and mock archive, XSD',result['published']['recordCount'],flush=True)
 # Actual application bootstrap without credentials (network may be unavailable); confirm build and event binding.
 page.goto('http://127.0.0.1:8768/index.html',wait_until='domcontentloaded');page.wait_for_function("window.ERULES_APP_EVENTS_READY===true",timeout=20000)
 print('APP_BOOT',page.evaluate('window.ERULES_APP_BUILD'),flush=True)
 b.close()
