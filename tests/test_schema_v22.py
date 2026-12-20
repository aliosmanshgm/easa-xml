#!/usr/bin/env python3
from pathlib import Path
from copy import deepcopy
from lxml import etree as E
import sys,unittest
BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/"tools"))
from validate_v22 import validate,parse,Q
EX=BASE/"tests"/"fixtures"; SAMPLE=EX/"Ornek_V2_2_Yapisal_Ozellikler.xml"
def doc():return parse(SAMPLE)
def by_id(d,id):return d.xpath(f'//*[@id="{id}"]')[0]
class SchemaV22Tests(unittest.TestCase):
    def assertFail(self,d,code):
        r=validate(d)
        self.assertFalse(r["valid"],r)
        self.assertIn(code,{e["code"] for e in r["errors"]},r)
    def test_fresh(self): self.assertTrue(validate(doc())["valid"])
    def test_compatible_old_examples(self):
        old=[p for p in EX.glob("*.xml") if p!=SAMPLE]
        self.assertEqual(len(old),6)
        for p in old:
            with self.subTest(file=p.name):
                d=parse(p);before=E.tostring(d);r=validate(d,True)
                self.assertTrue(r["valid"],r)
                self.assertEqual(before,E.tostring(d))
    def test_strict_rejects_v21(self):
        self.assertFalse(validate(parse(EX/"Ornek_SHT_CAM_Ekleri_v2_1.xml"))["valid"])
    def test_legacy_v1_fixture(self):
        d=E.fromstring(b'<tr:legislation xmlns:tr="urn:eyuik:legislation:tr:v1" schemaVersion="1.0" code="TEST" language="tr" id="TR.TEST"><tr:metadata><tr:title>Test</tr:title><tr:shortTitle>TEST</tr:shortTitle><tr:issuer>Test</tr:issuer><tr:source type="synthetic"/><tr:file name="test" sha256=""/><tr:version date="2026-01-01" mode="test"/></tr:metadata><tr:article id="TR.TEST.M1" number="1" heading="Test"><tr:paragraph id="TR.TEST.M1.F1" number="1"><tr:text>Test</tr:text></tr:paragraph></tr:article></tr:legislation>').getroottree()
        self.assertTrue(validate(d,True)["valid"])
    def test_legacy_v1_strict_rejected(self):
        d=doc();d.getroot().set("schemaVersion","1.0");self.assertFail(d,"XSD")
    def test_page_order(self):
        d=doc();by_id(d,"TR.TEST.EK1").set("sourcePageEnd","2");self.assertFail(d,"RANGE")
    def test_same_page_annex_boundary_allowed(self):
        d=doc();a=by_id(d,"TR.TEST.EK2");a.set("sourcePageEnd","5")
        self.assertTrue(validate(d)["valid"])
    def test_table_overlap(self):
        d=doc();by_id(d,"TR.TEST.TABLE1.R2.C2").set("column","1");self.assertFail(d,"TABLE_OVERLAP")
    def test_table_rowspan(self):
        d=doc();by_id(d,"TR.TEST.TABLE1.R1.C1").set("rowSpan","6");self.assertFail(d,"TABLE_ROWSPAN")
    def test_table_colspan(self):
        d=doc();by_id(d,"TR.TEST.TABLE1.R1.C2").set("colSpan","3");self.assertFail(d,"TABLE_COLSPAN")
    def test_table_gap(self):
        d=doc();c=by_id(d,"TR.TEST.TABLE1.R3.C3");c.getparent().remove(c);self.assertFail(d,"TABLE_GAP")
    def test_zero_span(self):
        d=doc();by_id(d,"TR.TEST.TABLE1.R1.C1").set("rowSpan","0");self.assertFail(d,"XSD")
    def test_table_footnote(self):
        d=doc();n=d.find(f".//{Q('footnoteRef')}");n.set("ref","TR.TEST.M6");self.assertFail(d,"TABLE_FOOTNOTE")
    def test_table_continuation(self):
        d=doc();by_id(d,"TR.TEST.TABLE1").set("sourcePageEnd","4");self.assertFail(d,"TABLE_CONTINUATION")
    def test_broken_scope(self):
        d=doc();by_id(d,"TR.TEST.EVENT1").set("scopeRef","TR.DOESNOTEXIST");self.assertFail(d,"REFERENCE")
    def test_scope_kind(self):
        d=doc();by_id(d,"TR.TEST.EVENT1").set("scopeRef","TR.TEST.EVENT2");self.assertFail(d,"REFERENCE_KIND")
    def test_resource_no_invented_file(self):
        d=doc();by_id(d,"TR.TEST.RESOURCE1").set("file","guessed.pdf");self.assertFail(d,"RESOURCE")
    def test_resource_external_url_required(self):
        d=doc();r=d.find(f".//{Q('resource')}");del r.attrib["url"];self.assertFail(d,"RESOURCE")
    def test_resource_embedded_requires_file(self):
        d=doc();r=d.find(f".//{Q('resource')}");r.set("state","embedded");self.assertFail(d,"RESOURCE")
    def test_resource_not_archived(self):
        d=doc();by_id(d,"TR.TEST.RESOURCE1").set("archived","true");self.assertFail(d,"RESOURCE")
    def test_publication_day_not_guessed(self):
        d=doc();by_id(d,"TR.TEST.EVENT3").set("date","2026-07-31");self.assertFail(d,"TEMPORAL_PUBLICATION")
    def test_recurrence_required(self):
        d=doc();n=by_id(d,"TR.TEST.EVENT5");del n.attrib["recurrence"];self.assertFail(d,"TEMPORAL")
    def test_trigger_required(self):
        d=doc();n=by_id(d,"TR.TEST.EVENT4");del n.attrib["trigger"];self.assertFail(d,"TEMPORAL")
    def test_unlinked_layout_span(self):
        d=doc();by_id(d,"TR.TEST.BLOCK1").set("spanRef","TR.TEST.M6");self.assertFail(d,"REFERENCE_KIND")
    def test_bbox_partial(self):
        d=doc();del by_id(d,"TR.TEST.SPAN1").attrib["height"];self.assertFail(d,"SOURCE_BBOX")
    def test_duplicate_guidance_target(self):
        d=doc();g=by_id(d,"TR.TEST.EK2.GM1");g.append(deepcopy(g.find(Q("targetRef"))));self.assertFail(d,"TARGET_DUPLICATE")
    def test_duplicate_id(self):
        d=doc();by_id(d,"TR.TEST.EK2").set("id","TR.TEST.EK1");self.assertFail(d,"XSD")
    def test_distinct_same_date(self):
        d=doc();a=by_id(d,"TR.TEST.EVENT1");b=by_id(d,"TR.TEST.EVENT2")
        self.assertEqual(a.get("date"),b.get("date"));self.assertNotEqual(a.get("scopeRef"),b.get("scopeRef"))
        self.assertTrue(validate(d)["valid"])
    def test_list_no_forced_numbering(self):
        d=doc();markers=[n.get("marker") for n in d.iter(Q("entry"))]
        self.assertEqual(markers,["1)","c)","(1)"]);self.assertTrue(validate(d)["valid"])
    def test_unnumbered_temp(self):
        d=doc();self.assertIsNone(by_id(d,"TR.TEST.G1.F0").get("number"));self.assertTrue(validate(d)["valid"])
if __name__=="__main__":unittest.main(verbosity=2)
