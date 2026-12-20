#!/usr/bin/env python3
from pathlib import Path
import json,hashlib,sys,re
root=Path(__file__).resolve().parents[1];version='3.13.0'
m=json.loads((root/'GITHUB_AKTARIM_MANIFEST.json').read_text());assert m['version']==version
html=(root/'index.html').read_text()
required=['index.html','.nojekyll','editor/index.html','editor/editor.js','editor/style.css','src/tr-v22-rules.js','src/tr-v22-preflight.js','src/tr-annex.js','src/tr-document-import.js','src/tr-pdf-tables.js','src/tr-parser.js','src/tr-import-ui.js','src/vendor/pdfjs/pdf.min.mjs','src/vendor/pdfjs/pdf.worker.min.mjs','src/vendor/pdfjs/LICENSE','TR_Mevzuat_Semasi_v2_2_YeniKayit.xsd','TR_Mevzuat_Semasi_v2_2_Uyumlu.xsd','tools/validate_v22.py']
required += [x.split('?')[0].removeprefix('./') for x in re.findall(r'<script\s+src=["\']([^"\']+)["\']',html) if x.startswith('./')]
assert all((root/p).is_file() for p in required),'Missing required files'
assert 'v'+version in html and 'v='+version in html
assert not (root/'config.js').exists(),'Distribution contains config.js'
for r in m['files']:
 p=root/r['path'];assert p.is_file(),r['path'];b=p.read_bytes()
 assert len(b)==r['bytes'] and hashlib.sha256(b).hexdigest()==r['sha256'],r['path']
print('PASS',version,len(m['files']),'manifest files; required files complete.')
