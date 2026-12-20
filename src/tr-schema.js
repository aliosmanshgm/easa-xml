/* TR legislative schema v2: portable browser-side structural and editorial checks.
 * The normative offline XML schema is TR_Mevzuat_Semasi_v2_0_YeniKayit.xsd.
 * Browsers do not implement XSD validation natively. This is a purpose-built
 * pre-publication check, not an XSD engine or a legal-compliance certificate.
 * Legacy v1.0 publications are accepted without migration.
 */
(function(root){
'use strict';
const NS='urn:eyuik:legislation:tr:v1';
const TYPES=['kanun','cumhurbaskanligi-kararnamesi','cumhurbaskani-karari','yonetmelik','karar','teblig','genelge','talimat','yonerge','diger'];
const FORMS=['mustakil','cerceve'];
const STAGES=['taslak','yayinlanmis','konsolide'];
const CHANNELS=['resmi-gazete','kurumsal','diger','bilinmiyor'];
const KINDS=['normal','ek','gecici','cerceve'];
const ALPHABET=Array.from('abcçdefgğhıijklmnoöprsştuüvyz');
const NUMBER=/^[1-9][0-9]*(?:\/[A-ZÇĞİÖŞÜ])?$/;
const ISO=/^\d{4}-\d{2}-\d{2}$/;
const BENT=/^([abcçdefgğhıijklmnoöprsştuüvyz])\1*$/;
const ALLOWED={legislation:['metadata','preamble','book','part','chapter','article','segment','annexes'],book:['part','chapter','article'],part:['chapter','article'],chapter:['article','segment'],article:['paragraph','amendment','explanation'],paragraph:['text','item','closing','references'],item:['text','item','closing','references'],segment:['heading','text'],annexes:['annex'],annex:['title','text','resource','table','form','technicalBody','subAnnex','references','correspondence'],technicalBody:['unit','requirement','guidance','definition','subAnnex','text','table','form','resource'],unit:['unit','requirement','guidance','definition','subAnnex','text','table','form','resource'],requirement:['text','provision','table','form','resource','references','correspondence'],guidance:['text','provision','table','resource','references','correspondence'],definition:['text','provision','references'],provision:['text','provision','table','resource','references','correspondence'],form:['field'],table:['row'],row:['cell'],amendment:['description','target','quotedProvision'],metadata:['title','shortTitle','issuer','source','file','version','classification','legalBasis','draftMaterials','editorialNotes'],draftMaterials:['generalJustification','articleJustification','opinionForm','opinionEvaluation','comparisonTable','impactAnalysis','budgetImpactForm']};
const EXTRA={legislation:['reviewMetadata'],paragraph:['numberedList','table','resource'],item:['numberedList','table','resource'],annex:['numberedList'],subAnnex:['title','text','resource','table','form','technicalBody','subAnnex','references','correspondence','numberedList'],technicalBody:['numberedList'],unit:['numberedList'],requirement:['numberedList','subAnnex'],guidance:['numberedList','subAnnex','targetRef'],definition:['numberedList','table','resource','subAnnex'],provision:['numberedList','subAnnex'],numberedList:['entry'],entry:['text','numberedList','table','resource','references'],table:['footnote'],cell:['run','footnoteRef'],reviewMetadata:['sourceSpan','sourceBlock','amendmentAnnotation','legalTemporalEvent','resourceReference','structureChange']};
const directs=(node,name)=>Array.from(node?.children||[]).filter(x=>x.localName===name&&x.namespaceURI===NS);
const first=(node,name)=>directs(node,name)[0]||null;
const str=(x,n)=>first(x,n)?.textContent?.trim()||'';
const goodDate=d=>{if(!ISO.test(d))return false;const v=new Date(d+'T00:00:00Z');return !Number.isNaN(+v)&&v.toISOString().slice(0,10)===d;};
const attr=(e,name)=>e?.getAttribute(name)||'';
function nextLabel(i){const ch=ALPHABET[i%ALPHABET.length];return ch.repeat(Math.floor(i/ALPHABET.length)+1);}
function validateXml(xml,{allowLegacy=true}={}){
 const errors=[],warnings=[],info=[],stats={articles:0,paragraphs:0,bents:0,subbents:0,segments:0,annexes:0,books:0,parts:0,chapters:0};
 function fail(code,where,message){errors.push({code,where,message});}
 function warn(code,where,message){warnings.push({code,where,message});}
 let dom;
 try{dom=new DOMParser().parseFromString(String(xml||''),'application/xml');}catch(e){fail('XML','/',String(e.message||e));return {valid:false,errors,warnings,info,stats};}
 if(dom.getElementsByTagName('parsererror').length){fail('XML','/',dom.getElementsByTagName('parsererror')[0].textContent.slice(0,240));return {valid:false,errors,warnings,info,stats};}
 const main=dom.documentElement;
 if(main?.localName!=='legislation'||main.namespaceURI!==NS){fail('ROOT','/','Türkiye mevzuatı kök elemanı veya namespace geçersiz.');return {valid:false,errors,warnings,info,stats};}
 const version=attr(main,'schemaVersion'),legacy=version==='1.0',v22=version==='2.2',technical=version==='2.1'||v22;
 if(!['2.0','2.1','2.2'].includes(version)&&!(legacy&&allowLegacy))fail('SCHEMA','/','Desteklenen TR XML şema sürümleri: 1.0, 2.0, 2.1, 2.2.');
 const meta=first(main,'metadata'),classification=first(meta,'classification');
 if(!meta)fail('METADATA','/','Mevzuat üst bilgileri bulunamadı.');
 const code=attr(main,'code');if(!code)fail('CODE','/','Mevzuat kodu eksik.');
 if(attr(main,'language')!=='tr')fail('LANGUAGE','/','Türkiye mevzuatı için language="tr" olmalıdır.');
 if(!str(meta,'title') && !(attr(classification,'kind')==='genelge' && attr(classification,'stage')==='taslak'))fail('TITLE','metadata/title','Mevzuat adı boş.');
 if(!legacy){
   if(!classification)fail('CLASSIFICATION','metadata','v2.0 belgelerinde mevzuat türü/biçimi sınıflandırması zorunludur.');
   if(!TYPES.includes(attr(classification,'kind')))fail('CLASSIFICATION','metadata/classification','Mevzuat türü geçersiz.');
   if(!FORMS.includes(attr(classification,'form')))fail('CLASSIFICATION','metadata/classification','Müstakil veya çerçeve biçimi seçilmelidir.');
   if(!STAGES.includes(attr(classification,'stage')))fail('CLASSIFICATION','metadata/classification','Belge durumu geçersiz.');
   if(!CHANNELS.includes(attr(classification,'publicationChannel')))fail('CLASSIFICATION','metadata/classification','Yayım kanalı geçersiz.');
 }
 const stage=attr(classification,'stage'),form=attr(classification,'form'),kind=attr(classification,'kind'),channel=attr(classification,'publicationChannel');
 const file=first(meta,'file'),ver=first(meta,'version');
 const digest=attr(file,'sha256');if(digest&&!/^[a-f0-9]{64}$/i.test(digest))fail('HASH','metadata/file','SHA-256 özeti 64 onaltılık karakter olmalı.');
 const dt=attr(ver,'effectiveDate');if(dt&&!goodDate(dt))fail('DATE','metadata/version','Yürürlük tarihi geçersiz.');
 const application=attr(ver,'applicabilityDate');if(application&&!goodDate(application))fail('DATE','metadata/version','Uygulanabilirlik tarihi geçersiz.');
 const published=attr(first(meta,'source'),'publicationDate');if(published&&!goodDate(published))fail('DATE','metadata/source','Yayım tarihi geçersiz.');
 const used=new Set(),articleIds=[];
 const hasId=(node,where)=>{
   const id=attr(node,'id');if(!id){fail('ID',where,'Kimlik alanı eksik.');return;}
   if(!/^[\p{L}_][\p{L}\p{N}_.:-]*$/u.test(id))(v22?fail:warn)('ID',where,'Kimlik XML ID biçiminde olmayabilir: '+id);
   if(used.has(id))fail('DUP_ID',where,'Yinelenen mevzuat kimliği: '+id);
   used.add(id);
 };
 hasId(main,'legislation');
 function checkChildren(node,where){if(legacy)return;const base=ALLOWED[node.localName];const extra=v22?EXTRA[node.localName]||[]:[];const allowed=base?[...base,...extra]:v22&&EXTRA[node.localName]?extra:null;if(!allowed)return;for(const ch of Array.from(node.children)){if(ch.namespaceURI!==NS||!allowed.includes(ch.localName))fail('ELEMENT',where,'Desteklenmeyen eleman: '+ch.nodeName);}}
 function paragraph(par,where,frame){stats.paragraphs++;hasId(par,where);const pn=attr(par,'number');
   if(frame&&pn)fail('FRAME_PAR',where,'Çerçeve maddelerde fıkra numaralandırılmaz (m.13/2).');
   if(!frame&&!legacy&&!pn)(v22?warn:fail)('PAR_NUMBER',where,'Normal/ek/geçici maddelerin fıkraları numaralı olmalıdır.');
   if(pn&&!/^[1-9][0-9]*$/.test(pn))fail('PAR_NUMBER',where,'Fıkra pozitif tam sayı olmalıdır.');
   const bents=directs(par,'item');bents.forEach((b,i)=>{
     stats.bents++;const w=where+' / '+attr(b,'label')+')';hasId(b,w);
     if(attr(b,'level')!=='bent')fail('BENT',w,'Bent level="bent" olmalıdır.');
     const label=attr(b,'label');if(!BENT.test(label))fail('BENT_LABEL',w,'Bent etiketi Türk alfabesine uygun değil.');
     if(!legacy&&label!==nextLabel(i))warn('BENT_ORDER',w,`Sıra kontrolü: beklenen ${nextLabel(i)}), bulunan ${label}). Eski/eklenen hükümler ayrıca incelenmelidir.`);
     if(!str(b,'text'))warn('BENT_TEXT',w,'Bent metni boş.');
     directs(b,'item').forEach((s,j)=>{
       stats.subbents++;const q=w+' / '+attr(s,'number')+')';hasId(s,q);
       if(attr(s,'level')!=='alt-bent')fail('SUBBENT',q,'Alt bent level="alt-bent" olmalıdır.');
       if(!/^[1-9][0-9]*$/.test(attr(s,'number')))fail('SUBBENT_NUMBER',q,'Alt bent numarası geçersiz.');
       if(!legacy&&Number(attr(s,'number'))!==j+1)warn('SUBBENT_ORDER',q,`Alt bent sırası ${j+1} olarak bekleniyor.`);
       if(!str(s,'text'))warn('SUBBENT_TEXT',q,'Alt bent metni boş.');
     });
   });
   if(!str(par,'text')&&!bents.length)warn('PAR_TEXT',where,'Fıkra içeriği bulunamadı.');
 }
 function article(a,where){stats.articles++;hasId(a,where);const no=attr(a,'number');
   if(!NUMBER.test(no))fail('ARTICLE_NUMBER',where,'Madde numarası örn. 9 veya 9/A olmalıdır.');
   const ak=attr(a,'kind')||(attr(a,'temporary')==='true'?'gecici':'normal');
   if(!KINDS.includes(ak))fail('ARTICLE_KIND',where,'Madde türü tanımlı değil.');
   if(!legacy&&ak!=='cerceve'&&!attr(a,'heading').trim())(v22?warn:fail)('HEADING',where,'Normal, ek ve geçici maddelerde başlık zorunludur (m.14).');
   if(!legacy&&ak==='cerceve'&&attr(a,'heading').trim())fail('FRAME_HEADING',where,'Çerçeve maddelerin başlığı bulunmaz (m.14).');
   if(ak==='cerceve'&&form==='mustakil')warn('FRAME_FORM',where,'Müstakil düzenlemede çerçeve madde bulundu, kaynağı kontrol edin.');
   if(ak!=='cerceve'&&form==='cerceve')warn('FRAME_FORM',where,'Çerçeve düzenlemede normal madde bulunuyor olabilir (yürürlük/yürütme maddeleri de çerçeve biçimindedir).');
   if(/\.$/.test(attr(a,'heading')))warn('HEADING_PUNCT',where,'Madde başlığının sonuna nokta konulmaz (m.14/3).');
   const pp=directs(a,'paragraph');pp.forEach((p,i)=>{
     paragraph(p,where+' / ('+(attr(p,'number')||'?')+')',ak==='cerceve');
     if(!legacy&&ak!=='cerceve'&&attr(p,'number')&&Number(attr(p,'number'))!==i+1)warn('PAR_ORDER',where,'Fıkra numaraları sıralı değil.');
   });
   if(!pp.length&&!directs(a,'amendment').length&&attr(a,'status')!=='mulga')fail('EMPTY_ARTICLE',where,'Madde içeriği boş.');
   articleIds.push(attr(a,'id'));
 }
 function segment(s,where){stats.segments++;hasId(s,where);if(!directs(s,'text').length)fail('SEGMENT_TEXT',where,'Maddesiz bölüm metni eksik.');}
 function div(node,where){hasId(node,where);const type=node.localName;stats[type==='book'?'books':type==='part'?'parts':'chapters']++;
   if(!attr(node,'title'))fail('DIV_HEADING',where,'Kitap/kısım/bölüm başlığı boş.');
   if(!/^[1-9][0-9]*$/.test(attr(node,'number')))fail('DIV_NUMBER',where,'Bölüm numarası geçersiz.');
   for(const ch of Array.from(node.children))visit(ch,where+' / '+type+' '+attr(node,'number'));
 }
 function checkTechnical(node,where){
   checkChildren(node,where);
   if(['unit','requirement','guidance','definition','provision','subAnnex'].includes(node.localName))hasId(node,where);
   if(node.localName==='unit')stats.technicalUnits=(stats.technicalUnits||0)+1;
   if(node.localName==='requirement'||node.localName==='guidance'){
     const code=attr(node,'code');if(!code)fail('TECH_CODE',where,'Teknik hüküm kodu eksik.');
     stats.technicalRequirements=(stats.technicalRequirements||0)+(node.localName==='requirement'?1:0);
     stats.technicalGuidance=(stats.technicalGuidance||0)+(node.localName==='guidance'?1:0);
     if(!directs(node,'text').length&&!directs(node,'provision').length)warn('TECH_EMPTY',where,'Teknik hüküm metni bulunamadı.');
   }
   if(node.localName==='provision'){
     stats.technicalProvisions=(stats.technicalProvisions||0)+1;
     if(!attr(node,'marker')||!attr(node,'label'))fail('TECH_MARKER',where,'Alt hükmün özgün işareti veya etiketi eksik.');
     if(!directs(node,'text').length&&!directs(node,'provision').length)warn('PROVISION_EMPTY',where,'Alt hüküm metni boş olabilir.');
   }
   if(node.localName==='definition'){
     stats.technicalDefinitions=(stats.technicalDefinitions||0)+1;
     if(!attr(node,'marker'))fail('DEFINITION_MARKER',where,'Tanım işareti bulunamadı.');
   }
   for(const ch of Array.from(node.children))if(['technicalBody','unit','requirement','guidance','definition','provision','subAnnex'].includes(ch.localName))checkTechnical(ch,where+'/'+ch.localName+' '+(attr(ch,'code')||attr(ch,'label')||''));
 }
 function checkAnnex(node,where){
   stats.annexes++;hasId(node,where);checkChildren(node,where);
   if(!attr(node,'number'))fail('ANNEX_NUMBER',where,'Ek numarası eksik.');
   if(!str(node,'title'))warn('ANNEX_TITLE',where,'Ek başlığı bulunamadı.');
   if(!directs(node,'text').length&&!directs(node,'table').length&&!directs(node,'resource').length&&!directs(node,'form').length&&!directs(node,'technicalBody').length&&!directs(node,'subAnnex').length&&!(v22&&directs(node,'numberedList').length))fail('ANNEX_EMPTY',where,'Ek içeriği boş.');
   for(const tb of directs(node,'technicalBody'))checkTechnical(tb,where+'/technicalBody');
   for(const sa of directs(node,'subAnnex'))checkAnnex(sa,where+'/subAnnex '+attr(sa,'number'));
 }
 function visit(node,where){if(node.namespaceURI!==NS)return;checkChildren(node,where);
   switch(node.localName){case 'book':case 'part':case 'chapter':div(node,where);break;
     case 'article':article(node,where+' / '+attr(node,'number'));break;
     case 'segment':segment(node,where);break;
     case 'annexes':for(const a of directs(node,'annex'))checkAnnex(a,where+' / ek '+attr(a,'number'));break;
   }
 }
 for(const node of Array.from(main.children).filter(x=>x.localName!=='metadata'&&x.localName!=='preamble'))visit(node,'mevzuat');
 if(!legacy&&stats.articles===0 && !(stats.segments && ['genelge','teblig'].includes(kind)))fail('NO_ARTICLE','mevzuat','Madde bulunamadı. Maddesiz biçim yalnız tebliğ/genelge istisnasında kullanılabilir.');
 if(!legacy&&stats.segments && !['genelge','teblig'].includes(kind))warn('SEGMENT_KIND','mevzuat','Maddesiz bölümlendirme için düzenlemenin türünü kontrol edin (m.10/2).');
 if(stage==='taslak'&&kind!=='genelge'&&!str(first(meta,'draftMaterials'),'generalJustification'))fail('JUSTIFICATION','metadata/draftMaterials','Taslakta genel gerekçe zorunludur (m.10/1).');
 if(stage==='taslak'&&['kanun','cumhurbaskanligi-kararnamesi'].includes(kind)){
   const docs=first(meta,'draftMaterials'),refs=new Set(directs(docs,'articleJustification').map(n=>attr(n,'articleRef')));
   for(const id of articleIds)if(!refs.has(id))fail('ARTICLE_JUSTIFICATION','metadata/draftMaterials','Kanun/CBK taslağında madde gerekçesi yok: '+id);
   if(!first(docs,'impactAnalysis'))fail('IMPACT','metadata/draftMaterials','Kanun/CBK taslağında düzenleyici etki analizi referansı bulunamadı.');
 }
 if(!legacy&&stage==='taslak'&&attr(classification,'budgetImpactExpected')==='true'&&!first(first(meta,'draftMaterials'),'budgetImpactForm'))fail('BUDGET_IMPACT','metadata/draftMaterials','Bütçe etkisi işaretlenen taslakta bütçe etki formu referansı yok (m.10/1, m.27).');
 if(!legacy&&stage==='taslak'&&str(meta,'title')&&str(meta,'title')!==str(meta,'title').toLocaleUpperCase('tr-TR'))warn('TITLE_CASE','metadata/title','Taslak adı büyük harflerle yazılmalı (m.11).');
 if(!legacy&&channel==='resmi-gazete'&&['talimat','yonerge'].includes(kind))warn('CHANNEL','metadata/classification','Resmî Gazete düzenleyici işlem adlandırması ve özel dayanağı ayrıca kontrol edilmeli (m.11/4).');
 if(v22){
   if(!root.EasaTrV22Preflight)fail('XSD_RULES','/','v2.2 yapısal kontrol modülü eksik.');else root.EasaTrV22Preflight.check(main,fail);
   const ids=new Map(),nodes=Array.from(main.getElementsByTagNameNS(NS,'*'));
   ids.set(attr(main,'id'),main);
   for(const n of nodes){const id=attr(n,'id');if(id){if(ids.has(id))fail('DUP_ID',id,'Yinelenen XML kimliği: '+id);ids.set(id,n);if(!/^[\p{L}_][\p{L}\p{N}_.-]*$/u.test(id))fail('ID',id,'Geçersiz XML kimliği: '+id);}
     checkChildren(n,n.localName);
     for(const [a,b] of [['sourcePage','sourcePageEnd'],['sourceLineStart','sourceLineEnd'],['page','pageEnd'],['lineStart','lineEnd']])if(attr(n,b)&&(!attr(n,a)||Number(attr(n,b))<Number(attr(n,a))))fail('RANGE',id||n.localName,'Kaynak aralığı geçersiz.');
     if(['technicalBody','unit','numberedList','entry'].includes(n.localName)&&!n.children.length)fail('EMPTY',id||n.localName,'Boş yapısal düğüm.');
     if(['numberedList','entry','sourceSpan','sourceBlock','legalTemporalEvent','amendmentAnnotation','resourceReference','structureChange'].includes(n.localName)&&!id)fail('ID',n.localName,'Kimlik gerekli.');
     if(n.localName==='entry'&&!attr(n,'marker'))fail('MARKER',id,'Özgün liste işareti eksik.');
     if(n.localName==='resource'||n.localName==='resourceReference'){const state=attr(n,'state'),url=attr(n,'url'),file=attr(n,'file');
       if(!state&&!url&&!file)fail('RESOURCE',id,'Kaynak durumu veya dosya/URL gerekli.');
       if(['true','1'].includes(attr(n,'archived'))&&!file)fail('RESOURCE',id,'Arşivlenmiş kaynak için dosya gerekli.');if(attr(n,'sha256')&&!/^[a-f0-9]{64}$/i.test(attr(n,'sha256')))fail('HASH',id,'Geçersiz kaynak SHA-256.');
       if(state==='embedded'&&!file||state==='external-url'&&!/^https?:\/\/[^\s/]+/i.test(url)||['externally-published-unresolved','not-provided'].includes(state)&&(!attr(n,'name')||url||file||attr(n,'archived')==='true'))fail('RESOURCE',id,'Kaynak durumu ile dosya/URL tutarsız.');
     }
     if(n.localName==='legalTemporalEvent'){
       if(!['date','dateExpression','recurrence','trigger'].some(a=>attr(n,a)))fail('TEMPORAL',id,'Tarih veya ifade gerekli.');
       if(attr(n,'kind')==='recurring-filing'&&!attr(n,'recurrence')||attr(n,'kind')==='event-relative-due-date'&&!attr(n,'trigger'))fail('TEMPORAL',id,'Süre ifadesi eksik.');
       if(attr(n,'kind')==='commencement'&&/yayım/i.test(attr(n,'dateExpression'))&&!published&&attr(n,'date'))fail('TEMPORAL',id,'Yayım tarihi bilinmeden kesin yürürlük tarihi türetilemez.');
     }
     if(n.localName==='guidance'){const targetKeys=new Set();for(const t of directs(n,'targetRef')){const k=attr(t,'targetDocument')+'|'+attr(t,'code');if(targetKeys.has(k))fail('TARGET_DUPLICATE',id,'Tekrarlanan teknik hedef: '+attr(t,'code'));targetKeys.add(k);}}
     if(n.localName==='sourceSpan'){const box=['x','y','width','height'].map(a=>attr(n,a));if(box.some(Boolean)&&(!box.every(Boolean)||!attr(n,'page')||Number(box[0])<0||Number(box[1])<0||Number(box[2])<=0||Number(box[3])<=0))fail('SOURCE_BBOX',id,'PDF geometrisi eksik veya geçersiz.');if(!attr(n,'page')&&!attr(n,'lineStart'))fail('SOURCE_LOCATION',id,'Kaynak sayfa veya satır konumu gerekli.');}
     if(n.localName==='table'){
       if(['true','1'].includes(attr(n,'continued'))&&(!attr(n,'sourcePage')||Number(attr(n,'sourcePageEnd'))<=Number(attr(n,'sourcePage'))||!attr(n,'sourcePageEnd')))fail('TABLE_CONTINUATION',id,'Devam tablosu sayfa aralığı geçersiz.');
       const footnotes=new Set(directs(n,'footnote').map(f=>attr(f,'id')));for(const f of n.getElementsByTagNameNS(NS,'footnoteRef'))if(!footnotes.has(attr(f,'ref')))fail('TABLE_FOOTNOTE',id,'Dipnot aynı tablodaki dipnota bağlanmalı.');
       const rows=directs(n,'row'),occupied=new Set(),cols=Number(attr(n,'columnCount')||0);
       if(cols>5000)fail('TABLE_LIMIT',id,'Sütun sınırı aşıldı.');
       rows.forEach((row,ri)=>{let cursor=1;for(const cell of directs(row,'cell')){while(occupied.has(ri+':'+cursor))cursor++;const c=Number(attr(cell,'column')||cursor),w=Number(attr(cell,'colSpan')||1),h=Number(attr(cell,'rowSpan')||1);
       if(![c,w,h].every(x=>Number.isInteger(x)&&x>0&&x<=5000)||w*h>100000||ri+h>rows.length||cols&&c+w-1>cols){fail('TABLE_SPAN',id,'Hücre aralığı geçersiz.');continue;}
       for(let a=ri;a<ri+h;a++)for(let b=c;b<c+w;b++){const k=a+':'+b;if(occupied.has(k))fail('TABLE_OVERLAP',id,'Çakışan hücre.');occupied.add(k);}cursor=c+w;}}); 
       if(cols>0&&cols<=5000&&rows.length*cols<=500000)rows.forEach((row,ri)=>{for(let c=1;c<=cols;c++)if(!occupied.has(ri+':'+c)){fail('TABLE_GAP',id,'Açık tablo hücresi.');break;}});
     }
   }
   for(const n of nodes)for(const a of ['nodeRef','scopeRef','spanRef','sourceSpanRef','toParentRef','articleRef','ref'])if(attr(n,a)&&!ids.has(attr(n,a))&&['targetRef','sourceSpan','sourceBlock','amendmentAnnotation','legalTemporalEvent','resourceReference','structureChange','footnoteRef','articleJustification'].includes(n.localName))fail('REFERENCE',n.localName,'Çözülemeyen iç atıf: '+attr(n,a));
   const normTypes=new Set(['legislation','book','part','chapter','article','paragraph','item','segment','annex','subAnnex','unit','requirement','guidance','definition','provision','numberedList','entry']);
   for(const n of nodes){const scope=ids.get(attr(n,'scopeRef')),target=ids.get(attr(n,'nodeRef')),span=ids.get(attr(n,'sourceSpanRef')||attr(n,'spanRef'));
     if(['amendmentAnnotation','legalTemporalEvent','resourceReference'].includes(n.localName)&&scope&&!normTypes.has(scope.localName))fail('REFERENCE_KIND',n.localName,'Atıf yapılan kapsam normatif düğüm olmalı.');
     if(n.localName==='targetRef'&&target&&!['requirement','guidance','provision'].includes(target.localName))fail('REFERENCE_KIND',n.localName,'AMC/GM hedefi teknik hüküm olmalı.');
     if(span&&span.localName!=='sourceSpan')fail('REFERENCE_KIND',n.localName,'Kaynak konumu atfı sourceSpan olmalı.');
   }
   const nums=directs(first(main,'annexes'),'annex').map(n=>attr(n,'number'));if(new Set(nums).size!==nums.length)fail('ANNEX_NUMBER','annexes','Tekrarlanan ek numarası.');
 }
 if(legacy)info.push({code:'LEGACY',message:'v1.0 arşiv XML’i aynen korunur; not kimlikleri değiştirilmez.'});
 return {valid:!errors.length,errors,warnings,info,stats,version,classification:{kind,form,stage,channel}};
}
root.EasaTrSchema={validateXml,ALPHABET,TYPES,FORMS,STAGES,CHANNELS,KINDS,version:'2.2'};
if(typeof module!=='undefined'&&module.exports)module.exports=root.EasaTrSchema;
})(typeof window!=='undefined'?window:globalThis);
