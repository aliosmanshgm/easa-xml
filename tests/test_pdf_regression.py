#!/usr/bin/env python3
"""Run actual PDF regression tests locally without uploading source data.
Usage: python tests/test_pdf_regression.py /path/to/source-pdfs
Requires lxml, playwright and Chromium (playwright install chromium).
Optionally CHROMIUM_EXECUTABLE=/path/to/chromium. PDF files not bundled.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from lxml import etree as E
import sys,os,json,threading,http.server,functools
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from validate_v22 import validate,Q
cases=[
 ('gm_','GM-2025/1','genelge',3,12,0,[]),
 ('Intibak','SDED-2026/1','genelge',4,14,0,[]),
 ('UOD','UOD-2026/1','genelge',4,20,1,[(12,12)]),
 ('UED','UED-2026/1','genelge',3,14,0,[(31,388),(389,591),(592,592)]),
 ('SHT-EGITIM','SHT-EĞİTİM/SINAV','talimat',6,39,1,[(15,15),(16,16),(16,17),(17,17)]),
 ('SHT-KIRALAMA','SHT-KİRALAMA','talimat',3,17,0,[(8,8),(9,9),(10,10),(11,11),(12,12),(13,15),(16,20),(21,22),(23,23)]),
 ('SHT-IHA','SHT-İHA','talimat',8,32,3,[]),
 ('SHT-6AF','SHT-6AF','talimat',4,13,0,[]),
 ('SHT-CAM','SHT-CAM','talimat',8,29,2,[(24,81),(82,154),(155,189),(190,219),(220,267),(268,325)]),
 ('sht-ops','SHT-OPS','talimat',3,17,0,[(9,26),(27,27),(28,74),(75,172),(173,206),(207,252),(253,290),(291,343),(343,378)])
]
def assert_case(d,result,case):
 prefix,code,kind,ch,normal,temp,annexes=case
 r=d.getroot();articles=r.findall('.//'+Q('article'))
 assert sum(a.get('kind')=='normal' for a in articles)==normal,(code,'normal')
 assert sum(a.get('kind')=='gecici' for a in articles)==temp,(code,'temporary')
 assert len(r.findall('.//'+Q('chapter')))==ch,(code,'chapters')
 aa=r.findall(Q('annexes')+'/'+Q('annex'))
 assert [(int(a.get('sourcePage')),int(a.get('sourcePageEnd'))) for a in aa]==annexes,(code,'annexes')
 assert result['browser']['valid'],result['browser']['errors'][:4]
 assert result['reader']>0
 assert validate(d)['valid'],validate(d)['errors'][:4]
 if prefix=='UOD':
  assert '19' not in [a.get('number') for a in articles if a.get('kind')=='normal']
  assert any(t.get('columnCount')=='3' for t in r.findall('.//'+Q('table')))
 if prefix=='UED':
  assert result['pages']==592
  assert result['toc']==list(range(10,31))
  assert any(len(g.findall(Q('targetRef')))>1 for g in r.findall('.//'+Q('guidance')))
  assert r.findall('.//'+Q('resource'))
 if prefix=='SHT-KIRALAMA':
  assert any(a.get('number')=='6/A' for a in articles)
  assert any(t.get('sourcePage')=='16' and t.get('sourcePageEnd')=='17' and t.get('columnCount')=='5' for t in r.findall('.//'+Q('table')))
  assert aa[-1].get('revisionMarker')
 if prefix=='SHT-EGITIM':
  assert len(r.findall('.//'+Q('table')))>=4
  assert any(p.get('number') is None for a in articles if a.get('kind')=='gecici' for p in a.findall(Q('paragraph')))
 if prefix=='SHT-IHA':
  assert sum(e.get('date')=='2027-07-31' for e in r.findall('.//'+Q('legalTemporalEvent')))==6
 if prefix=='SHT-6AF':
  assert r.findall('.//'+Q('resourceReference'))
  kinds={e.get('kind') for e in r.findall('.//'+Q('legalTemporalEvent'))}
  assert {'recurring-filing','event-relative-due-date'}<=kinds
 if prefix=='SHT-CAM':
  assert all(a.get('number')=='3' for a in aa if any(n.get('code')=='MD.A.301' for n in a.iter(Q('requirement'))))
 return True
def main():
 src=Path(sys.argv[1]).resolve();server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 results=[]
 with sync_playwright() as p:
  kw={'args':['--no-sandbox']}
  if os.environ.get('CHROMIUM_EXECUTABLE'):kw['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
  b=p.chromium.launch(**kw);page=b.new_page();page.goto(f'http://127.0.0.1:{server.server_port}/tests/harness.html')
  for case in cases:
   prefix,code,kind,*_=case;matches=sorted(src.glob(prefix+'*.pdf'))
   if not matches:
    if prefix in ('SHT-CAM','sht-ops'):continue
    raise FileNotFoundError(prefix+'*.pdf')
   page.locator('#file').set_input_files(str(matches[0]))
   out=page.evaluate("""async ({code,kind})=>{const e=await EasaTrDocuments.readFile(document.querySelector('#file').files[0]);const p=EasaTrDocuments.parseText(e.lines,{code,kind});const xml=EasaTrDocuments.makeXml(p,{code,kind,title:'Test adlandırması '+code,versionDate:'2026-12-20',filename:e.filename,sha256:e.sha256},{draft:true,extraction:e});return {xml,browser:EasaTrSchema.validateXml(xml),reader:parseTrXml(xml).records.length,pages:e.pages,toc:p.tocPages};}""",{'code':code,'kind':kind})
   d=E.fromstring(out['xml'].encode()).getroottree();assert_case(d,out,case);results.append(code);print('PASS',code,flush=True)
  b.close()
 server.shutdown()
 print(f'PASS: {len(results)} actual PDFs; no upload performed.')
if __name__=='__main__':main()
