#!/usr/bin/env python3
"""Generate browser preflight grammar from the bundled 2.2 XSD. It is not a general XSD engine."""
from pathlib import Path
from xml.etree import ElementTree as E
import json
ROOT=Path(__file__).resolve().parents[1];NS={'x':'http://www.w3.org/2001/XMLSchema'}
r=E.parse(ROOT/'TR_Mevzuat_Semasi_v2_2_YeniKayit.xsd').getroot()
def tag(n):return n.tag.split('}')[-1]
def attrs(n):
 out={}
 for x in n:
  if tag(x)=='attribute':out[x.get('name')]=[x.get('type','xs:string'),x.get('use')=='required']
  if tag(x)=='attributeGroup':out.update(attrs(next(y for y in r.findall('x:attributeGroup',NS) if y.get('name')==x.get('ref').split(':')[-1])))
 return out
def rule(x):
 loc=tag(x);a=[int(x.get('minOccurs','1')),(-1 if x.get('maxOccurs')=='unbounded' else int(x.get('maxOccurs','1')))]
 if loc=='element':return [loc,*a,x.get('name'),x.get('type')]
 return [loc,*a,[rule(c) for c in x if tag(c) in ('sequence','choice','element')]]
types={}
for x in r.findall('x:simpleType',NS):
 res=x.find('x:restriction',NS);types['tr:'+x.get('name')]={'simple':res.get('base'),'enum':[y.get('value') for y in res.findall('x:enumeration',NS)],'pattern':res.find('x:pattern',NS).get('value') if res.find('x:pattern',NS) is not None else None}
for x in r.findall('x:complexType',NS):
 c=x.find('x:simpleContent/x:extension',NS);e=c if c is not None else x
 seq=next((q for q in e if tag(q) in ('sequence','choice')),None)
 types['tr:'+x.get('name')]={'attrs':attrs(e),'content':rule(seq) if seq is not None else None,'simple':c.get('base') if c is not None else None,'mixed':x.get('mixed')=='true'}
(ROOT/'src/tr-v22-rules.js').write_text('/* Generated from TR_Mevzuat_Semasi_v2_2_YeniKayit.xsd; run tools/generate_browser_rules.py after XSD changes. */\nwindow.EasaTrV22Rules='+json.dumps(types,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
