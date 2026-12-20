/* Havacılık Mevzuatı Hub v3.11. TR XML v1/v2 -> stable processed records.
 * Existing v1.0 article keys, sub-clause anchors and release fingerprints unchanged.
 * Version 2.0 supports book/part/chapter, extra/temporary/framework articles,
 * article-less circular segments and annexes. Never silently rewrite legal text.
 */
(function(root){
'use strict';
const NS='urn:eyuik:legislation:tr:v1';
const tidy=s=>String(s||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
const child=(el,name)=>Array.from(el?.children||[]).find(e=>e.localName===name&&e.namespaceURI===NS)||null;
const kids=(el,name)=>Array.from(el?.children||[]).filter(e=>e.localName===name&&e.namespaceURI===NS);
const childText=(el,name)=>tidy(child(el,name)?.textContent||'');
const mark=s=>String(s||'').replace(/[^a-zA-Z0-9-]/g,'-').replace(/-+/g,'-');
const kinds={normal:'MADDE',ek:'EK MADDE',gecici:'GEÇİCİ MADDE',cerceve:'MADDE'};
function parseTrXml(xml,onProgress){
 const dom=new DOMParser().parseFromString(xml,'application/xml');
 const pe=dom.getElementsByTagName('parsererror')[0];if(pe)throw Error('Türkiye mevzuatı XML hatası: '+tidy(pe.textContent).slice(0,240));
 const rootEl=dom.documentElement;
 if(rootEl.localName!=='legislation'||rootEl.namespaceURI!==NS)throw Error('Bu XML desteklenen Türkiye mevzuatı biçiminde değil.');
 const schemaVersion=rootEl.getAttribute('schemaVersion');
 if(!['1.0','2.0','2.1','2.2'].includes(schemaVersion))throw Error('TR mevzuatı XML şema sürümü desteklenmiyor: '+schemaVersion);
 if(['2.0','2.1','2.2'].includes(schemaVersion)&&!root.EasaTrSchema?.validateXml)throw Error('TR v2.0 XML doğrulama dosyası eksik: src/tr-schema.js');
 if(root.EasaTrSchema?.validateXml){
   const validation=root.EasaTrSchema.validateXml(xml);
   if(!validation.valid)throw Error('Mevzuat XML doğrulaması: '+validation.errors.slice(0,4).map(e=>e.message).join(' · '));
 }
 const metadata=child(rootEl,'metadata');if(!metadata)throw Error('XML metadata bulunamadı.');
 const code=(rootEl.getAttribute('code')||childText(metadata,'shortTitle')).trim().toLocaleUpperCase('tr-TR');
 if(!code||code.length>80||!/[A-ZÇĞİÖŞÜ]/.test(code))throw Error('Mevzuat kodu geçersiz.');
 const title=childText(metadata,'title')||(child(metadata,'classification')?.getAttribute('kind')==='genelge'?'Genelge · '+code:'');if(!title)throw Error('Mevzuat adı bulunamadı.');
 const source=child(metadata,'source'),file=child(metadata,'file'),ver=child(metadata,'version'),cl=child(metadata,'classification');
 const published=source?.getAttribute('publicationDate')||ver?.getAttribute('date')||'';
 const sha=file?.getAttribute('sha256')||'',effectiveDate=ver?.getAttribute('effectiveDate')||'',applicabilityDate=ver?.getAttribute('applicabilityDate')||'';
 const sourceLabel=[code,source?.getAttribute('number')?'Resmî Gazete '+source.getAttribute('number'):''].filter(Boolean).join(' · ');
 const records=[],uniqueKeys=new Set(),categories=[];let chapters=0;
 function put(record){
   if(!record.id)throw Error('Kimliksiz mevzuat hükmü.');
   if(uniqueKeys.has(record.key))throw Error('Tekrarlanan hüküm kimliği: '+record.id);
   if(!record.blocks.length)throw Error('Boş hüküm: '+record.title);
   uniqueKeys.add(record.key);records.push(record);if(!categories.includes(record.category))categories.push(record.category);
 }
 const v22=schemaVersion==='2.2';
 function structured(n,level,blocks){
   if(n.localName==='text'||n.localName==='closing'){if(tidy(n.textContent))blocks.push({t:n.textContent.trim(),level});return;}
   if(n.localName==='table'){const rows=kids(n,'row').map(r=>kids(r,'cell').map(c=>tidy(c.textContent)));if(rows.length)blocks.push({rows,tableCells:kids(n,'row').map(r=>kids(r,'cell').map(c=>({text:c.textContent,rowSpan:Number(c.getAttribute('rowSpan')||1),colSpan:Number(c.getAttribute('colSpan')||1),column:Number(c.getAttribute('column')||0)}))),tableXml:new XMLSerializer().serializeToString(n)});return;}
   if(n.localName==='resource'){blocks.push({t:'Kaynak: '+(n.getAttribute('name')||n.getAttribute('file')||'')+' '+(n.getAttribute('url')||n.getAttribute('state')||''),level});return;}
   if(n.localName==='form'){for(const f of kids(n,'field'))blocks.push({t:(f.getAttribute('label')||'')+' '+tidy(f.textContent),level});return;}
   if(n.localName==='numberedList'){for(const en of kids(n,'entry')){const own=kids(en,'text');blocks.push({t:(en.getAttribute('marker')||'')+' '+own.map(x=>x.textContent).join('\n'),level});for(const c of en.children)if(c.localName!=='text')structured(c,Math.min(6,level+1),blocks);}return;}
 }
 function appendExtras(n,level,blocks){if(v22)for(const c of n.children)if(['table','resource','numberedList','form'].includes(c.localName))structured(c,level,blocks);}
 function regArticle(art,ctx){
   const id=art.getAttribute('id')||'',num=art.getAttribute('number')||'',ak=art.getAttribute('kind')||(art.getAttribute('temporary')==='true'?'gecici':'normal');
   const heading=art.getAttribute('heading')||'',name=(kinds[ak]||'MADDE')+' '+num+(heading?' — '+heading:'');
   const category=ctx.length?ctx[ctx.length-1].caption:'Maddeler';
   const blocks=[];
   for(const item of Array.from(art.children)){
     if(item.namespaceURI!==NS)continue;
     if(item.localName==='paragraph'){
       const pn=item.getAttribute('number'),ptext=childText(item,'text');
       if(ptext)blocks.push({t:(pn?'('+pn+') ':'')+ptext,level:0});
       for(const b of kids(item,'item')){
         const label=b.getAttribute('label')||'';if(!label)throw Error('Etiketsiz bent: '+id);
         blocks.push({t:label+') '+childText(b,'text'),level:1});
         for(const sub of kids(b,'item')){
           const no=sub.getAttribute('number')||'';if(!no)throw Error('Numarasız alt bent: '+id);
           blocks.push({t:no+') '+childText(sub,'text'),level:2});appendExtras(sub,3,blocks);
         }
         appendExtras(b,2,blocks);const bc=childText(b,'closing');if(bc)blocks.push({t:bc,level:1});
       }
       appendExtras(item,1,blocks);const closing=childText(item,'closing');if(closing)blocks.push({t:closing,level:0});
     }else if(item.localName==='amendment'){
       const desc=childText(item,'description');if(desc)blocks.push({t:desc,level:0});
       for(const quote of kids(item,'quotedProvision'))if(tidy(quote.textContent))blocks.push({t:tidy(quote.textContent),level:1});
     }else if(item.localName==='explanation'){
       if(tidy(item.textContent))blocks.push({t:tidy(item.textContent),level:0});
     }
   }
   if(art.getAttribute('status')==='mulga'&&!blocks.length)blocks.push({t:'Mülga',level:0});
   put({id,erules:id,title:name.trim(),kind:'IR',type:'TR legislation',subject:ctx.at(-1)?.title||'',source:sourceLabel,
        category,path:ctx.flatMap(x=>[x.pathLabel,x.title]),applicability:applicabilityDate,effective:art.getAttribute('effectiveDate')||effectiveDate,parentIR:'',
        sourcePage:art.getAttribute('sourcePage')||'',key:'tr:'+id,blocks,plain:blocks.map(b=>b.t||(v22?b.rows?.map(r=>r.join(' | ')).join('\n'):'')||'').join('\n'),
        legalKind:ak,legalStatus:art.getAttribute('status')||'aktif'});
 }
 function regSegment(seg,ctx){
   const id=seg.getAttribute('id')||'',titlePart=childText(seg,'heading');
   const blocks=kids(seg,'text').map(t=>({t:tidy(t.textContent),level:0})).filter(b=>b.t);
   put({id,erules:id,title:titlePart||'Bölümlendirilmiş metin '+(seg.getAttribute('order')||records.length+1),kind:'IR',type:'TR legislation',
     subject:ctx.at(-1)?.title||'',source:sourceLabel,category:ctx.at(-1)?.caption||'Genelge / Tebliğ',
     path:ctx.flatMap(x=>[x.pathLabel,x.title]),applicability:applicabilityDate,effective:effectiveDate,parentIR:'',
     sourcePage:seg.getAttribute('sourcePage')||'',key:'tr:'+id,blocks,plain:blocks.map(b=>b.t||(v22?b.rows?.map(r=>r.join(' | ')).join('\n'):'')||'').join('\n'),legalKind:'segment'});
 }
 function regTechnicalAnnex(a,sourcePath=[]){
   const id=a.getAttribute('id')||'',number=a.getAttribute('number')||'',annexTitle=childText(a,'title'),head='EK-'+number+(a.getAttribute('code')?' ('+a.getAttribute('code')+')':''),
     label=head+' — '+annexTitle,path=['Ekler',...sourcePath,head],baseCategory=head+' · '+annexTitle;
   const tech=kids(a,'technicalBody');
   // The annex itself is a searchable entry and provides a navigation anchor.
   const summary=[{t:label,level:0}];
   for(const t of kids(a,'text'))if(tidy(t.textContent))summary.push({t:tidy(t.textContent),level:0});
   if(v22)appendExtras(a,0,summary);
   if(tech.length)summary.push({t:'Kodlu teknik gereklilikler bu ek altında ayrı ayrı listelenir.',level:0});
   if(kids(a,'resource').length)summary.push({t:'Bu ekin özgün form, tablo veya görselleri kaynak dosyada kontrol edilmelidir.',level:0});
   put({id,erules:id,title:label,kind:'IR',type:'TR annex',subject:annexTitle||'Ekler',source:sourceLabel,category:'Ekler',path,
     applicability:applicabilityDate,effective:a.getAttribute('effectiveDate')||effectiveDate,parentIR:'',
     sourcePage:a.getAttribute('sourcePage')||'',key:'tr:'+id,blocks:summary,plain:summary.map(b=>b.t).join('\n'),legalKind:'annex',
     legalStatus:a.getAttribute('status')||'aktif'});
   function outputProvision(prov,level,blocks){
      const marker=prov.getAttribute('marker')||'('+prov.getAttribute('label')+')';
      const contents=kids(prov,'text').map(t=>tidy(t.textContent)).filter(Boolean);
      blocks.push({t:marker+' '+contents.join(' '),level:Math.min(6,Math.max(0,level))});
      appendExtras(prov,level+1,blocks);
      for(const sub of kids(prov,'provision'))outputProvision(sub,level+1,blocks);
   }
   const reqKeys=new Map();
   function parseNode(node,ctx=[]){
      const type=node.localName;
      if(type==='unit'){
        const name=node.getAttribute('title')||node.getAttribute('code')||'Bölüm';
        for(const n of Array.from(node.children))parseNode(n,[...ctx,{label:node.getAttribute('code')||name,title:name}]);return;
      }
      if(v22&&['text','table','resource','numberedList','form'].includes(type)){
        const annexRecord=records.find(r=>r.id===id);const extra=[];structured(node,0,extra);if(extra.length){annexRecord.blocks.push(...extra);annexRecord.plain=annexRecord.blocks.map(b=>b.t||b.rows?.map(row=>row.join(' | ')).join('\n')||'').join('\n');}return;
      }
      if(type==='requirement'||type==='guidance'||type==='definition'){
         const recId=node.getAttribute('id')||'',code=node.getAttribute('code')||node.getAttribute('label')||'',
           title=node.getAttribute('title')||node.getAttribute('term')||'',k=type==='guidance'?(node.getAttribute('kind')||'GM'):'IR',blocks=[];
         for(const childNode of Array.from(node.children)){
           if(childNode.localName==='text'){const content=tidy(childNode.textContent);if(content)blocks.push({t:content,level:0});}
           else if(childNode.localName==='provision')outputProvision(childNode,0,blocks);
           else if(v22&&['resource','numberedList','table','form'].includes(childNode.localName))structured(childNode,0,blocks);
           else if(childNode.localName==='resource')blocks.push({t:'Ek kaynak dosya: '+(childNode.getAttribute('file')||''),level:0});
           else if(childNode.localName==='table'){const rows=kids(childNode,'row').map(rr=>kids(rr,'cell').map(cc=>tidy(cc.textContent)));blocks.push({rows});}
         }
         if(!blocks.length)blocks.push({t:title||'Kaynak XML teknik hükmü',level:0});
         const rec={id:recId,erules:recId,title:(type==='definition'?code+')':code)+(title?' — '+title:''),kind:k,
            type:type==='guidance'?'TR technical guidance':type==='definition'?'TR definition':'TR technical rule',subject:annexTitle,
            source:sourceLabel,category:baseCategory,path:[...path,...ctx.flatMap(x=>[x.label,x.title])],
            applicability:applicabilityDate,effective:node.getAttribute('effectiveDate')||a.getAttribute('effectiveDate')||effectiveDate,
            parentIR:'',sourcePage:node.getAttribute('sourcePage')||'',key:'tr:'+recId,
            blocks,plain:blocks.map(b=>b.t||b.rows?.map(r=>r.join(' | ')).join('\n')||'').join('\n'),
            legalKind:type,legalStatus:node.getAttribute('status')||'aktif',legalEffect:node.getAttribute('legalEffect')||'undetermined',
            linkedTargetCode:node.getAttribute('targetCode')||''};
         if(v22)rec.linkedTargetCodes=kids(node,'targetRef').map(t=>t.getAttribute('code'));
         if(type==='requirement')reqKeys.set(code,recId);
         put(rec);if(v22)for(const sub of kids(node,'subAnnex'))regTechnicalAnnex(sub,[...sourcePath,head,code]);return;
      }
      if(type==='subAnnex'){regTechnicalAnnex(node,[...sourcePath,head]);return;}
      for(const ch of Array.from(node.children))parseNode(ch,ctx);
   }
   for(const t of tech)for(const n of Array.from(t.children))parseNode(n);
   // AMC/GM may occur before or after the IR in source; link after full traversal.
   for(const rec of records)if(rec.linkedTargetCode&&reqKeys.has(rec.linkedTargetCode)&&rec.path.includes(head))rec.parentIR=reqKeys.get(rec.linkedTargetCode);
   for(const sa of kids(a,'subAnnex'))regTechnicalAnnex(sa,[...sourcePath,head]);
 }
 function regAnnexes(node){
   if(['2.1','2.2'].includes(schemaVersion)){
      for(const a of kids(node,'annex'))regTechnicalAnnex(a);return;
   }
   for(const a of kids(node,'annex')){
     const id=a.getAttribute('id')||'',number=a.getAttribute('number')||'',blocks=[];
     for(const x of Array.from(a.children)){
       if(x.namespaceURI!==NS||x.localName==='title')continue;
       if(x.localName==='text'&&tidy(x.textContent))blocks.push({t:tidy(x.textContent),level:0});
       if(x.localName==='resource')blocks.push({t:'Ek dosya: '+(x.getAttribute('file')||'Kaynak dosya'),level:0});
       if(x.localName==='table'){
         const rows=kids(x,'row').map(r=>kids(r,'cell').map(c=>tidy(c.textContent)));
         if(rows.length)blocks.push({rows});
       }
     }
     if(!blocks.length)blocks.push({t:'Ek içeriği',level:0});
     const heading=childText(a,'title');
     put({id,erules:id,title:'EK-'+number+' — '+heading,kind:'IR',type:'TR annex',subject:'Ekler',source:sourceLabel,
       category:'Ekler',path:['Ekler'],applicability:applicabilityDate,effective:effectiveDate,parentIR:'',sourcePage:a.getAttribute('sourcePage')||'',
       key:'tr:'+id,blocks,plain:blocks.map(b=>b.t||b.rows?.map(r=>r.join(' | ')).join('\n')||'').join('\n'),legalKind:'annex'});
   }
 }
 function visit(parent,ctx){
   for(const item of Array.from(parent.children)){
     if(item.namespaceURI!==NS)continue;
     if(['book','part','chapter'].includes(item.localName)){
       const word={book:'KİTAP',part:'KISIM',chapter:'BÖLÜM'}[item.localName];
       const ordinal=item.getAttribute('ordinal')||item.getAttribute('number')||'';
       const entry={type:item.localName,title:item.getAttribute('title')||'',pathLabel:ordinal+' '+word,caption:ordinal+' '+word+' · '+(item.getAttribute('title')||'')};
       if(item.localName==='chapter')chapters++;
       visit(item,[...ctx,entry]);
     }else if(item.localName==='article')regArticle(item,ctx);
     else if(item.localName==='segment')regSegment(item,ctx);
     else if(item.localName==='annexes')regAnnexes(item);
   }
 }
 visit(rootEl,[]);
 if(!records.length)throw Error('Türkiye mevzuatında okunabilir hüküm, bölüm veya ek bulunamadı.');
 const familyId='tr-'+mark(code).toLowerCase();
 // Intentional identity compatibility: same article wording + same IDs => same
 // fingerprint as legacy v1, regardless of schema metadata.
 const normRoot=rootEl.cloneNode(true);if(v22)child(normRoot,'reviewMetadata')?.remove();
 const basis=records.map(x=>x.key+'|'+x.title+'|'+x.plain).join('\n')+(v22?'\n'+new XMLSerializer().serializeToString(normRoot):'');
 let hash=0xcbf29ce484222325n;
 for(let i=0;i<basis.length;i++){hash^=BigInt(basis.charCodeAt(i));hash=BigInt.asUintN(64,hash*0x100000001b3n);}
 const fingerprint=hash.toString(16).padStart(16,'0');
 const versionId=familyId+'|'+(published||'undated')+'|'+fingerprint;
 onProgress?.(100,records.length+' kayıt işlendi');
 return {familyId,versionId,title,published,guid:fingerprint,source:'Türkiye mevzuatı / yapılandırılmış XML',jurisdiction:'TR',language:'tr',code,parseSchema:schemaVersion==='2.2'?7:schemaVersion==='2.1'?6:schemaVersion==='2.0'?5:4,records,
   metadata:{issuer:childText(metadata,'issuer'),effectiveDate,applicabilityDate,gazetteNumber:source?.getAttribute('number')||'',sourceUrl:source?.getAttribute('url')||'',
     rawSha256:sha,trSchemaVersion:schemaVersion,documentKind:cl?.getAttribute('kind')||'',documentForm:cl?.getAttribute('form')||'',documentStage:cl?.getAttribute('stage')||'',
     publicationChannel:cl?.getAttribute('publicationChannel')||'',
     ...(v22?{reviewStatus:child(rootEl,'reviewMetadata')?.getAttribute('reviewStatus')||'draft',temporalCandidates:kids(child(rootEl,'reviewMetadata'),'legalTemporalEvent').map(n=>({scopeRef:n.getAttribute('scopeRef'),kind:n.getAttribute('kind'),date:n.getAttribute('date')||'',dateExpression:n.getAttribute('dateExpression')||'',recurrence:n.getAttribute('recurrence')||'',trigger:n.getAttribute('trigger')||'',text:n.textContent,reviewStatus:n.getAttribute('reviewStatus')})),resourceReferences:kids(child(rootEl,'reviewMetadata'),'resourceReference').map(n=>Object.fromEntries(Array.from(n.attributes).map(a=>[a.name,a.value]))),amendmentAnnotations:kids(child(rootEl,'reviewMetadata'),'amendmentAnnotation').map(n=>({...Object.fromEntries(Array.from(n.attributes).map(a=>[a.name,a.value])),text:n.textContent}))}:{})},
   stats:{total:records.length,matched:records.length,chapters,elapsedMs:0}};
}
root.parseTrXml=parseTrXml;
if(typeof module!=='undefined'&&module.exports)module.exports={parseTrXml};
})(typeof window!=='undefined'?window:globalThis);
