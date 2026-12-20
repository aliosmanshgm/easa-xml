#!/usr/bin/env python3
"""TR XML v2.2 candidate: XSD + structural semantic constraints.
Usage: python tools/validate_v22.py path.xml [--legacy] [--json]
This is not a legal or source-completeness review.
"""
from pathlib import Path
from lxml import etree as E
from decimal import Decimal
from urllib.parse import urlsplit
import argparse,json,re,sys
NS="urn:eyuik:legislation:tr:v1"
Q=lambda x:f"{{{NS}}}{x}"
BASE=Path(__file__).resolve().parents[1]
NORMATIVE={"legislation","book","part","chapter","article","paragraph","item","segment","annex","subAnnex","unit","requirement","guidance","definition","provision","numberedList","entry"}
def parse(path):
    doc=E.parse(str(path),E.XMLParser(resolve_entities=False,no_network=True,load_dtd=False))
    if doc.docinfo.doctype:raise ValueError("DTD/ENTITY içeren XML kabul edilmez.")
    return doc
def validate(doc,compatible=False):
    schema=E.XMLSchema(parse(BASE/("TR_Mevzuat_Semasi_v2_2_Uyumlu.xsd" if compatible else "TR_Mevzuat_Semasi_v2_2_YeniKayit.xsd")))
    if not schema.validate(doc):
        return {"valid":False,"errors":[{"code":"XSD","line":e.line,"message":e.message} for e in schema.error_log],"warnings":[]}
    root=doc.getroot()
    if root.get("schemaVersion")!="2.2":
        return {"valid":True,"errors":[],"warnings":[{"code":"LEGACY","message":"Eski sürüm uyumluluk XSD kontrolü; v2.2 kuralları uygulanmadı, veri değiştirilmedi."}]}
    errors=[];warnings=[]
    def emit(code,n,msg,warn=False):
        (warnings if warn else errors).append({"code":code,"line":n.sourceline,"where":n.get("id") or E.QName(n).localname,"message":msg})
    nodes={n.get("id"):n for n in root.iter() if isinstance(n.tag,str) and n.get("id")}
    local=lambda n:E.QName(n).localname
    def ref(n,a,allowed=None):
        key=n.get(a)
        if key:
            target=nodes.get(key)
            if target is None:emit("REFERENCE",n,f"{a}: bulunamayan kimlik {key}")
            elif allowed is not None and local(target) not in allowed:emit("REFERENCE_KIND",n,f"{a}: {local(target)} türü uygun değil")
            return target
    def range_check(n,start,end):
        a,b=n.get(start),n.get(end)
        if b and not a:emit("RANGE",n,f"{end} varsa {start} da gerekli.")
        if a and b and int(b)<int(a):emit("RANGE",n,f"{end}, {start} değerinden küçük olamaz.")
    def resource(n):
        state=n.get("state");f=n.get("file","").strip();url=n.get("url","").strip();name=n.get("name","").strip()
        if not state:
            if not (f or url):emit("RESOURCE",n,"Bir dosya, URL ya da açık kaynak durumu gerekli.")
            return
        if state=="embedded" and not f:emit("RESOURCE",n,"Gömülü/arşivlenmiş kaynakta file gerekli.")
        if state=="external-url" and (urlsplit(url).scheme not in {"http","https"} or not urlsplit(url).netloc):emit("RESOURCE",n,"Haricî URL kaynağında geçerli http(s) URL gerekli.")
        if state in {"externally-published-unresolved","not-provided"}:
            if f or url:emit("RESOURCE",n,"Çözülememiş/sağlanmamış kaynak için dosya veya URL varsayılmaz.")
            if not name:emit("RESOURCE",n,"Kaynak adı gerekli.")
            if n.get("archived") in {"true","1"}:emit("RESOURCE",n,"Sağlanmamış kaynak arşivlenmiş olamaz.")
        if n.get("archived") in {"true","1"} and not f:emit("RESOURCE",n,"Arşivlenmiş işareti için arşiv dosyası gerekir.")
        h=n.get("sha256")
        if h and not re.fullmatch(r"[a-fA-F0-9]{64}",h):emit("HASH",n,"SHA-256 64 onaltılık karakter olmalı.")
    def table(n):
        rows=n.findall(Q("row"));footnotes={x.get("id") for x in n.findall(Q("footnote"))}
        occupied=set();count=n.get("columnCount");cols=int(count) if count else None
        if cols and cols>5000:emit("TABLE_LIMIT",n,"Sütun sayısı 5000'i aşıyor.");return
        for ri,row in enumerate(rows,1):
            cursor=1
            for cell in row.findall(Q("cell")):
                colSpan=int(cell.get("colSpan","1"));rowSpan=int(cell.get("rowSpan","1"))
                while (ri,cursor) in occupied:cursor+=1
                co=int(cell.get("column",str(cursor)))
                if max(co,colSpan,rowSpan)>5000 or colSpan*rowSpan>100000:
                    emit("TABLE_LIMIT",cell,"Hücre koordinatı/birleşimi güvenli doğrulama sınırını aşıyor.");continue
                if ri+rowSpan-1>len(rows):emit("TABLE_ROWSPAN",cell,"rowSpan, son tablo satırının ötesine taşıyor.")
                if cols and co+colSpan-1>cols:emit("TABLE_COLSPAN",cell,"colSpan, bildirilen sütun sayısını aşıyor.")
                slots={(i,j) for i in range(ri, min(len(rows),ri+rowSpan-1)+1) for j in range(co,co+colSpan)}
                if occupied & slots:emit("TABLE_OVERLAP",cell,"Bir hücre birleşimi başka hücreyle çakışıyor.")
                if len(occupied)+len(slots)>500000:
                    emit("TABLE_LIMIT",n,"Hücre matrisi güvenli doğrulama sınırını aşıyor.");return
                occupied.update(slots);cursor=co+colSpan
                for fn in cell.findall(Q("footnoteRef")):
                    if fn.get("ref") not in footnotes:emit("TABLE_FOOTNOTE",fn,"Dipnot atfı aynı tablodaki dipnota bağlanmalı.")
        if cols is not None:
            for ri in range(1,len(rows)+1):
                if any((ri,co) not in occupied for co in range(1,cols+1)):emit("TABLE_GAP",rows[ri-1],"Sütun kimliği bildirilen tabloda açık hücre var; boş hücreyi açıkça temsil edin.")
        if n.get("continued") in {"true","1"}:
            p=n.get("sourcePage");pe=n.get("sourcePageEnd")
            if not p or not pe or int(pe)<=int(p):emit("TABLE_CONTINUATION",n,"Birden çok sayfaya yayılan tablo için farklı başlangıç ve bitiş PDF sayfaları gerekir.")
    for n in root.iter():
        if not isinstance(n.tag,str):continue
        kind=local(n)
        range_check(n,"sourcePage","sourcePageEnd")
        range_check(n,"sourceLineStart","sourceLineEnd")
        if kind=="sourceSpan":
            ref(n,"nodeRef",NORMATIVE|{"table","row","cell","footnote","amendmentAnnotation","legalTemporalEvent","resourceReference","structureChange","resource"})
            range_check(n,"page","pageEnd");range_check(n,"lineStart","lineEnd")
            box=[n.get(a) for a in ("x","y","width","height")]
            if any(v is not None for v in box):
                if not all(v is not None for v in box) or not n.get("page"):emit("SOURCE_BBOX",n,"PDF geometrisi dört koordinat ve sayfa numarası gerektirir.")
                elif Decimal(box[0])<0 or Decimal(box[1])<0 or Decimal(box[2])<=0 or Decimal(box[3])<=0:emit("SOURCE_BBOX",n,"PDF geometrisinde x/y negatif, genişlik/yükseklik sıfır veya negatif olamaz.")
            else:
                if not n.get("page") and not n.get("lineStart"):emit("SOURCE_LOCATION",n,"Kaynak konumu için PDF sayfası veya satır başlangıcı gerekir.")
        elif kind=="sourceBlock":ref(n,"spanRef",{"sourceSpan"})
        elif kind in {"amendmentAnnotation","legalTemporalEvent","resourceReference"}:
            ref(n,"scopeRef",NORMATIVE);ref(n,"sourceSpanRef",{"sourceSpan"})
            if kind=="resourceReference":resource(n)
            elif kind=="legalTemporalEvent":
                if not any(n.get(a) for a in ("date","dateExpression","recurrence","trigger")):emit("TEMPORAL",n,"Olayda tarih, tarih ifadesi, tekrarlanma veya tetikleyici gerekir.")
                if n.get("kind")=="recurring-filing" and not n.get("recurrence"):emit("TEMPORAL",n,"Tekrarlayan bildirim için recurrence gerekli.")
                if n.get("kind")=="event-relative-due-date" and not n.get("trigger"):emit("TEMPORAL",n,"Olaya bağlı süre için trigger gerekli.")
                source=root.find(f"{Q('metadata')}/{Q('source')}")
                publication=source.get("publicationDate") if source is not None else None
                expr=(n.get("dateExpression") or "").casefold()
                if n.get("kind")=="commencement" and ("yayım" in expr or "publication" in expr) and not publication and n.get("date"):emit("TEMPORAL_PUBLICATION",n,"Yayım tarihinde yürürlük hükmünden, doğrulanmış yayım tarihi olmadan kesin takvim günü üretilemez.")
        elif kind=="structureChange":
            ref(n,"nodeRef");ref(n,"toParentRef")
        elif kind=="resource":resource(n)
        elif kind=="table":table(n)
        elif kind=="guidance":
            seen=set()
            for t in n.findall(Q("targetRef")):
                ref(t,"nodeRef",{"requirement","guidance","provision"})
                key=(t.get("targetDocument",""),t.get("code"))
                if key in seen:emit("TARGET_DUPLICATE",t,"Tekrarlanan hedef kodu.")
                seen.add(key)
    return {"valid":not errors,"errors":errors,"warnings":warnings,"schemaVersion":root.get("schemaVersion")}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("file");p.add_argument("--legacy",action="store_true",help="Uyumlu XSD (v1.0, v2.0, v2.1, v2.2)");p.add_argument("--json",action="store_true");a=p.parse_args()
    try:r=validate(parse(a.file),a.legacy)
    except (E.Error,ValueError,OSError) as exc:r={"valid":False,"errors":[{"code":"PARSE","message":str(exc)}],"warnings":[]}
    if a.json:print(json.dumps(r,ensure_ascii=False,indent=2))
    else:
        print("GEÇERLİ" if r["valid"] else "GEÇERSİZ")
        for x in r["errors"]+r["warnings"]:print(f'{x["code"]}: {x["message"]}')
    return 0 if r["valid"] else 1
if __name__=="__main__":sys.exit(main())
