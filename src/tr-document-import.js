/* EASA/TR Mevzuat Hub v3.10: local DOCX / text-layer PDF -> reviewable TR XML.
   No legal source, user credentials or XML content is bundled in this script.
   PDF.js 3.11.174 is loaded only when extracting a PDF; offline DOCX remains supported.
   Text extraction is not OCR. All structure is a candidate until human approval.
*/
(function(root){
'use strict';
const NS='urn:eyuik:legislation:tr:v1';
const ORD=['BİRİNCİ','İKİNCİ','ÜÇÜNCÜ','DÖRDÜNCÜ','BEŞİNCİ','ALTINCI','YEDİNCİ','SEKİZİNCİ','DOKUZUNCU','ONUNCU','ON BİRİNCİ','ON İKİNCİ','ON ÜÇÜNCÜ','ON DÖRDÜNCÜ','ON BEŞİNCİ'];
const ARTICLE=/^(?:(GEÇİCİ|EK)\s+)?MADDE\s*(\d{1,4}(?:\/[A-ZÇĞİÖŞÜ])?)\s*(?:[-–—.:]\s*|(?=\(|$))(.*)$/i;
const PAR=/^\((\d{1,3})\)\s*(.*)$/;
const BENT=/^(([abcçdefgğhıijklmnoöprsştuüvyz])\2{0,2})\)\s*(.*)$/i;
const SUB=/^(\d{1,3})\)\s*(.*)$/;
const GROUP=/^([A-ZÇĞİÖŞÜ]+(?:\s+[A-ZÇĞİÖŞÜ]+){0,2})\s+(KİTAP|KISIM|BÖLÜM)$/i;
const CHAPTER=/^([A-ZÇĞİÖŞÜ]+(?:\s+[A-ZÇĞİÖŞÜ]+){0,2})\s+BÖLÜM$/i;
const strip=s=>String(s??'').replace(/[\u00ad\u200b-\u200d\ufeff]/g,'').replace(/\u00a0/g,' ').replace(/[\t ]+/g,' ').trim();
const scrub=s=>strip(s).replace(/\s+/g,' ');
const lower=s=>String(s||'').toLocaleLowerCase('tr-TR');
const el=(doc,name,attrs={})=>{const x=doc.createElementNS(NS,name);for(const [key,val] of Object.entries(attrs))if(val!==null&&val!==undefined&&String(val)!=='')x.setAttribute(key,String(val));return x;};
const txt=(doc,parent,name,value)=>{const x=el(doc,name);x.textContent=String(value??'');parent.appendChild(x);return x;};
function addWarning(warnings,text){if(warnings.length<220)warnings.push(text);}
function skipNoise(line,seenChapter){
 const s=strip(line);
 if(!s)return true;
 if(/^https?:\/\/\S+\s+(?:\d+\s*\/\s*\d+)?$/i.test(s))return true;
 if(/^(?:Sayfa\s+)?\d+\s*[\/|]\s*\d+$/i.test(s))return true;
 if(/^\d{1,2}\.\d{1,2}\.\d{4}\s+\d{1,2}:\d{2}(?:\s|$)/.test(s))return true;
 if(/\bResm[îi]\s+Gazete\b/i.test(s)&&(/\bSay[ıi]\s*[:：]/i.test(s)||/\bCUMA\b/i.test(s)))return true;
 if(/^\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s+\d{4}\s+(?:PAZARTESİ|SALI|ÇARŞAMBA|PERŞEMBE|CUMA|CUMARTESİ|PAZAR)$/i.test(s))return true;
 if(!seenChapter && (/^YÖNETMELİK$/i.test(s)||/^TEBLİĞ$/i.test(s)||/^TALİMAT$/i.test(s)||/^(Sivil\s+Havacılık\s+Genel\s+Müdürlüğünden:?)$/i.test(s)))return true;
 return false;
}
function isHeadingCandidate(s){return s.length<200&&!/^(?:\(?\d+\)?|[a-zçğıöşü]{1,3}\))\s/.test(s)&&!/[.;,:]$/.test(s)&&!CHAPTER.test(s)&&!ARTICLE.test(s)&&!/^\b(?:EK|EKLER|ÇİZELGE|TABLO)\b[\s\-\d]*$/i.test(s);}
function parseText(input,{code='TR-MEVZUAT',title='',issuer='',publicationDate='',gazetteNumber='',effectiveDate='',sourceUrl='',kind='yonetmelik',form='mustakil'}={}){
 const warnings=[];const notes=[];
 let lines=Array.isArray(input)?input.map(x=>typeof x==='string'?{text:x,page:0}:{text:x.text,page:x.page||0}):String(input||'').split(/\r?\n/).map(s=>({text:s,page:0}));
 lines=lines.map(x=>({text:strip(x.text),page:x.page}));
 const rawNonempty=lines.filter(x=>x.text);
 const chapters=[],annexes=[];let currentChap=null,book=null,part=null,art=null,par=null,bent=null,sub=null,lastBody=null,annex=null;
 let ignored=0,heads=0,sourceText=0,appendixSeen=false;
 const append=(target,s,page)=>{target.text=scrub((target.text||'')+' '+s);if(page&&!target.pages.includes(page))target.pages.push(page);};
 const newPar=(no,content,page)=>{const id=art.id+'.F'+(no===null?'0':no);par={number:no,id,text:content,pages:page?[page]:[],bents:[],closing:''};art.paragraphs.push(par);bent=sub=null;lastBody=par;};
 for(let i=0;i<lines.length;i++){
   let {text:s,page}=lines[i];if(!s)continue;
   const cm=GROUP.exec(s);
   if(cm){
     const ordinal=cm[1].replace(/\s+/g,' ').toLocaleUpperCase('tr-TR'),type=cm[2].toLocaleUpperCase('tr-TR');
     const count=type==='KİTAP'?1:type==='KISIM'?2:3;
     let titleLine='';let j=i+1;while(j<lines.length&&!lines[j].text)j++;
     if(j<lines.length&&!ARTICLE.test(lines[j].text)&&!GROUP.test(lines[j].text)){
       titleLine=lines[j].text;i=j;
     }else addWarning(warnings,ordinal+' '+type+' başlığı bulunamadı.');
     const sequence=ORD.indexOf(ordinal)+1;
     const group={number:sequence||count,ordinal,title:titleLine||'Başlıksız '+type,page};
     if(type==='KİTAP'){book=group;part=null;currentChap=null;}
     else if(type==='KISIM'){part=group;currentChap=null;}
     else {currentChap={...group,book,part,articles:[]};chapters.push(currentChap);}
     art=par=bent=sub=lastBody=null;heads++;continue;
   }
   if(skipNoise(s,!!chapters.length))continue;
   if(/^EKLER$/i.test(s)){appendixSeen=true;addWarning(warnings,'EKLER başlığı görüldü; devamındaki ekler ayrı kaynak olarak incelenmeli.');art=par=bent=sub=lastBody=null;continue;}
   const annexHead=/^(?:EK(?:LER)?(?:\s*[-–]?\s*(\d+|[IVX]+))?|ÇİZELGE\s*(\d+)|TABLO\s*(\d+))\s*$/i.exec(s);
   if(annexHead){
     const number=annexHead[1]||annexHead[2]||annexHead[3]||String(annexes.length+1);
     annex={number,title:s,text:[],page};annexes.push(annex);appendixSeen=true;art=par=bent=sub=lastBody=null;
     addWarning(warnings,'EK / tablo tanındı: '+s+'. Metin korunur; tablonun görsel hücre yapısı ile ek dosyalar ayrıca doğrulanmalı.');continue;
   }
   if(annex){annex.text.push(s);continue;}
   if(!chapters.length&&!currentChap&&!art&&!ARTICLE.test(s)){
     let j=i+1;while(j<lines.length&&skipNoise(lines[j].text,false))j++;
     if(!(isHeadingCandidate(s)&&j<lines.length&&ARTICLE.test(lines[j].text))){
       if(!title&&/(?:YÖNETMELİĞİ|TALİMATI|GENELGESİ|TEBLİĞİ)(?:\s*\(.+\))?$/i.test(s)&&s.length<230)notes.push({title:s});
       ignored++;continue;
     }
   }
   let heading='';let m=ARTICLE.exec(s);
   if(!m&&isHeadingCandidate(s)){
     let j=i+1;while(j<lines.length&&skipNoise(lines[j].text,true))j++;
     if(j<lines.length&&ARTICLE.test(lines[j].text)){
       heading=s;i=j;s=lines[i].text;page=lines[i].page;m=ARTICLE.exec(s);
     }
   }
   if(m){
     if(!currentChap){currentChap={number:0,ordinal:'',title:'Maddeler',page,book,part,virtual:true,articles:[]};chapters.push(currentChap);}
     const word=(m[1]||'').toLocaleUpperCase('tr-TR'),kind=word==='GEÇİCİ'?'gecici':word==='EK'?'ek':'normal',temp=kind==='gecici',no=m[2],id=`TR.${code}.${temp?'G':kind==='ek'?'E':'M'}${no.replace('/','_')}`;
     heading=heading||'';
     art={number:no,temporary:temp,kind,id,heading,page,paragraphs:[]};currentChap.articles.push(art);
     par=bent=sub=lastBody=null;
     let remainder=strip(m[3]);
     if(remainder){const fm=PAR.exec(remainder);if(fm)newPar(Number(fm[1]),fm[2],page);else newPar(null,remainder,page);}
     sourceText++;continue;
   }
   if(/^\s*(?:EKLER|EK\s*[-–]?\s*\d+|ÇİZELGE\s*\d*|TABLO\s*\d+)\s*$/i.test(s)){
     appendixSeen=true;addWarning(warnings,'EK / tablo başlığı görüldü: '+s+'. Bu tür içeriklerin ayrıştırılması elle kontrol edilmelidir.');
   }
   const fm=PAR.exec(s);
   if(fm&&art){newPar(Number(fm[1]),fm[2],page);continue;}
   const bm=BENT.exec(s);
   if(bm&&par&&bm[1]===lower(bm[1])){
     const label=lower(bm[1]);bent={label,id:par.id+'.B'+label,text:bm[3],pages:page?[page]:[],children:[]};par.bents.push(bent);
     sub=null;lastBody=bent;continue;
   }
   const sm=SUB.exec(s);
   if(sm&&bent){
     const no=Number(sm[1]);sub={number:no,id:bent.id+'.A'+no,text:sm[2],pages:page?[page]:[]};bent.children.push(sub);lastBody=sub;continue;
   }
   if(art){
     if(!par)newPar(null,'',page);
     if(/^\s*(?:ifade\s+eder|ifade\s+eder\.|şeklinde\s+ifade\s+eder\.)\s*$/i.test(s)&&par.bents.length){par.closing=s;lastBody=null;continue;}
     if(lastBody)append(lastBody,s,page);else if(par.bents.length)par.closing=scrub((par.closing||'')+' '+s);else append(par,s,page);
     continue;
   }
   ignored++;addWarning(warnings,'Bölümde maddeye bağlanamayan metin: '+s.slice(0,125));
 }
 const articles=chapters.flatMap(c=>c.articles);
 const segments=[];
 if(!articles.length&&['genelge','teblig'].includes(kind)){
   const content=rawNonempty.map(x=>x.text).filter(x=>!skipNoise(x,false));
   if(content.length)segments.push({order:1,id:'TR.'+code+'.SEG1',heading:'Genelge / Tebliğ metni',text:content.join('\n'),page:0});
   addWarning(warnings,'Maddesiz genelge/tebliğ biçimi tespit edildi. Metin korundu; özgün bölümlendirme ayrıca kontrol edilmelidir.');
 }
 const unique=new Set(),dups=[];
 for(const a of articles)if(unique.has(a.id))dups.push(a.id);else unique.add(a.id);
 if(dups.length)addWarning(warnings,'Yinelenen madde kimlikleri: '+dups.join(', '));
 const regular=articles.filter(x=>x.kind==='normal'&&/^\d+$/.test(x.number)).map(x=>Number(x.number));
 const missing=regular.length?Array.from({length:Math.max(...regular)},(_,i)=>i+1).filter(n=>!regular.includes(n)):[];
 if(missing.length)addWarning(warnings,'MADDE numaralarında atlama var: '+missing.slice(0,15).join(', '));
 if(!chapters.some(c=>!c.virtual)&&articles.length)addWarning(warnings,'BÖLÜM başlıkları yok; mevzuat doğrudan maddeler hâlinde kaydedilecek (m.12).');
 if(!articles.length&&!segments.length)addWarning(warnings,'MADDE başlıkları bulunamadı.');
 if(ignored>0)addWarning(warnings,`${ignored} satır madde dışı / üst bilgi olarak atlandı. Mevzuat hükümleri içermediğini kontrol edin.`);
 const stats={chapters:chapters.filter(c=>!c.virtual).length,books:new Set(chapters.filter(c=>c.book).map(c=>c.book.ordinal)).size,parts:new Set(chapters.filter(c=>c.part).map(c=>c.part.ordinal)).size,segments:segments.length,annexes:annexes.length,articles:articles.length,paragraphs:articles.reduce((n,a)=>n+a.paragraphs.length,0),items:articles.reduce((n,a)=>n+a.paragraphs.reduce((v,p)=>v+p.bents.length,0),0),subitems:articles.reduce((n,a)=>n+a.paragraphs.reduce((v,p)=>v+p.bents.reduce((x,b)=>x+b.children.length,0),0),0),ignored,appendixSeen};
 const critical=[];if(!articles.length&&!segments.length)critical.push('Mevzuat metni bulunamadı.');if(dups.length)critical.push('Tekrarlanan madde numaraları var.');if(chapters.some(c=>!c.articles.length&&!c.virtual))critical.push('Maddesi bulunmayan bölüm var.');if(appendixSeen)addWarning(warnings,'Eklerin içerikleri metin olarak tutuldu; PDF/Word tablo biçimleri kaybolabileceğinden resmî ekleri mutlaka kontrol edin.');
 const empty=articles.filter(a=>!a.paragraphs.length||a.paragraphs.every(p=>!p.text&&!p.bents.length));
 if(empty.length)critical.push('Metni boş maddeler bulundu: '+empty.slice(0,8).map(a=>a.number).join(', '));
 return {chapters,articles,segments,annexes,stats,warnings,critical,titleSuggestion:notes.find(x=>x.title)?.title||'',sourceLines:rawNonempty.length};
}
function parseFramework(input,opts){
 const lines=(Array.isArray(input)?input.map(x=>typeof x==='string'?{text:x,page:0}:x):String(input||'').split(/\r?\n/).map(text=>({text,page:0}))).map(x=>({text:strip(x.text),page:x.page||0}));
 const code=opts.code||'TR-MEVZUAT',chap={number:0,ordinal:'',title:'Çerçeve maddeler',virtual:true,articles:[],book:null,part:null};
 let art=null,quoted=false,ignored=0;
 for(const {text:s,page} of lines){if(!s||skipNoise(s,false))continue;
   const m=ARTICLE.exec(s);
   if(m&&!quoted){const n=m[2],id='TR.'+code+'.M'+n.replace('/','_');art={number:n,temporary:false,kind:'cerceve',id,heading:'',page,paragraphs:[{number:null,text:m[3]||'',pages:page?[page]:[],bents:[],closing:''}]};chap.articles.push(art);}
   else if(art){const p=art.paragraphs[0];p.text=(p.text? p.text+'\n':'')+s;if(page&&!p.pages.includes(page))p.pages.push(page);}
   else ignored++;
   // Quotation marks identify an embedded changed article, not a new frame article.
   const opened=(s.match(/[“]/g)||[]).length+(s.match(/(^|\s)"/g)||[]).length;
   const closed=(s.match(/[”]/g)||[]).length;
   if(opened>closed)quoted=true;else if(closed>opened)quoted=false;
 }
 const articles=chap.articles,critical=articles.length?[]:['Çerçeve madde bulunamadı.'];
 if(articles.some(x=>!x.paragraphs[0].text))critical.push('Boş çerçeve madde var.');
 const stats={chapters:0,books:0,parts:0,segments:0,annexes:0,articles:articles.length,paragraphs:articles.length,items:0,subitems:0,ignored};
 return {chapters:[chap],articles,segments:[],annexes:[],stats,critical,
   warnings:['Çerçeve metinler özgün alıntı ve değişiklik ifadeleri korunarak düz metin halinde ayrıştırıldı; hedef hüküm ve alıntı sınırlarını gözden geçirin.'],sourceLines:lines.length};
}
function parseTextV2(input,opts={}){
 const engine=root.EasaTrAnnexes;
 if(!engine?.splitSource)throw Error('v3.12 teknik ek modülü eksik: src/tr-annex.js.');
 const split=engine.splitSource(input);
 const parsed=opts.form==='cerceve'?parseFramework(split.main,opts):parseText(split.main,opts);
 if(split.issues?.length)parsed.critical.push(...split.issues);
 parsed.originalLines=Array.isArray(input)?input.map((r,i)=>typeof r==='string'?{text:r,page:0,line:i+1}:{...r,line:r.line||i+1}):String(input||'').split(/\r?\n/).map((text,i)=>({text,page:0,line:i+1}));
 parsed.tocPages=split.tocPages||[];
 parsed.annexes=engine.parseAnnexes(split.annexes,opts.code||'TR-MEVZUAT');
 parsed.stats.annexes=parsed.annexes.length;
 parsed.stats.technical=parsed.annexes.reduce((sum,a)=>sum+(a.stats?.requirements||0),0);
 parsed.stats.guidance=parsed.annexes.reduce((sum,a)=>sum+(a.stats?.guidance||0),0);
 parsed.stats.definitions=parsed.annexes.reduce((sum,a)=>sum+(a.stats?.definitions||0),0);
 parsed.stats.technicalProvisions=parsed.annexes.reduce((sum,a)=>sum+(a.stats?.provisions||0),0);
 if(parsed.annexes.length){
   parsed.warnings.push('Eklerin kodlu gereklilikleri otomatik ayrıştırıldı; başlıklar, tablolar ve madde metinleri için ekleri ayrı ayrı kontrol edin.');
   for(const a of parsed.annexes){parsed.warnings.push(...a.warnings.map(x=>'EK-'+a.number+': '+x));parsed.critical.push(...(a.critical||[]));}
 }
 // Do not permit a blank main body to pass as a complete regulation merely
 // because an annex exists. Preserve existing legal identity of the main body.
 return parsed;
}
function makeXml(parsed,opts,{draft=false,extraction=null}={}){
 if(!draft&&parsed.critical.length)throw Error('Yayımlama engeli: '+parsed.critical.join(' '));
 const code=scrub(opts.code).toLocaleUpperCase('tr-TR'),title=scrub(opts.title);
 if(!/^[A-ZÇĞİÖŞÜ0-9][A-ZÇĞİÖŞÜ0-9._\/-]{1,79}$/.test(code))throw Error('Mevzuat kodu geçersiz.');
 if((title.length<6||title.length>280)&&!(opts.kind==='genelge'&&opts.stage==='taslak'&&!title))throw Error('Mevzuat adı 6–280 karakter olmalıdır.');
 const dt=s=>{if(!s)return true;const d=new Date(s+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;};
 if(!dt(opts.versionDate)||!dt(opts.publicationDate)||!dt(opts.effectiveDate)||!dt(opts.applicabilityDate))throw Error('Yayım, yürürlük veya uygulanabilirlik tarihi geçersiz.');
 if(!opts.versionDate&&!opts.publicationDate)throw Error('Mevzuatın sürüm tarihini girin.');
 const idCode=code.replace(/[^\p{L}\p{N}_.-]/gu,'_');
 const kind=opts.kind||'yonetmelik',form=opts.form||'mustakil',stage=opts.stage||'yayinlanmis',channel=opts.publicationChannel||'kurumsal';
 const doc=document.implementation.createDocument(NS,'tr:legislation',null),r=doc.documentElement;
 r.setAttribute('schemaVersion','2.0');r.setAttribute('code',code);r.setAttribute('language','tr');r.setAttribute('id','TR.'+idCode);
 const meta=el(doc,'metadata');r.appendChild(meta);
 txt(doc,meta,'title',title);txt(doc,meta,'shortTitle',code);txt(doc,meta,'issuer',scrub(opts.issuer)||'Kaynak kurum');
 meta.appendChild(el(doc,'source',{type:'document-upload',publicationDate:opts.publicationDate,number:opts.gazetteNumber||'',url:opts.sourceUrl||''}));
 const f=el(doc,'file',{name:opts.filename||''});f.setAttribute('name',String(opts.filename||''));f.setAttribute('sha256',String(opts.sha256||''));meta.appendChild(f);
 meta.appendChild(el(doc,'version',{date:opts.versionDate||opts.publicationDate,mode:stage==='taslak'?'draft':'as-published',effectiveDate:opts.effectiveDate||'',applicabilityDate:opts.applicabilityDate||''}));
 meta.appendChild(el(doc,'classification',{kind,form,stage,publicationChannel:channel,budgetImpactExpected:opts.budgetImpactExpected||''}));
 if(stage==='taslak'){
   const materials=el(doc,'draftMaterials');meta.appendChild(materials);
   if(opts.generalJustification)txt(doc,materials,'generalJustification',opts.generalJustification);
   if(['kanun','cumhurbaskanligi-kararnamesi'].includes(kind)){
     for(const a of parsed.articles||[]){
       const justification=String(opts.articleJustifications?.[String(a.number)]||'').trim();
       if(justification){const x=el(doc,'articleJustification',{articleRef:'TR.'+idCode+'.'+(a.kind==='gecici'?'G':a.kind==='ek'?'E':'M')+String(a.number).replace('/','_')});x.textContent=justification;materials.appendChild(x);}
     }
     const impact=String(opts.impactAnalysisRef||'').trim();
     if(impact){const x=el(doc,'impactAnalysis',/^https?:\/\//i.test(impact)?{url:impact}:{file:impact});x.textContent='Kullanıcı tarafından girilen etki analizi referansı';materials.appendChild(x);}
   }
   const budget=String(opts.budgetImpactRef||'').trim();
   if(budget){const x=el(doc,'budgetImpactForm',/^https?:\/\//i.test(budget)?{url:budget}:{file:budget});x.textContent='Kullanıcı tarafından girilen bütçe etki formu referansı';materials.appendChild(x);}
 }
 const nodes=new Map();
 function group(parent,type,g){if(!g)return parent;
   const key=type+'|'+(g.ordinal||g.number)+'|'+g.title+'|'+(parent.getAttribute('id')||'root');
   if(nodes.has(key))return nodes.get(key);
   const prefix={book:'K',part:'P',chapter:'CH'}[type],id=(parent===r?'TR.'+idCode:parent.getAttribute('id'))+'.'+prefix+String(g.number);
   const element=el(doc,type,{id,number:g.number||1,ordinal:g.ordinal||'BİRİNCİ',title:g.title||type,sourcePage:g.page||''});parent.appendChild(element);nodes.set(key,element);return element;
 }
 for(const ch of parsed.chapters||[]){
   let container=r;
   container=group(container,'book',ch.book);container=group(container,'part',ch.part);
   if(!ch.virtual)container=group(container,'chapter',ch);
   for(const art of ch.articles){
     const ak=art.kind|| (art.temporary?'gecici':'normal');
     const aid='TR.'+idCode+'.'+(ak==='gecici'?'G':ak==='ek'?'E':'M')+String(art.number).replace('/','_');
     const a=el(doc,'article',{number:art.number,temporary:ak==='gecici'?'true':'false',kind:ak,heading:ak==='cerceve'?null:art.heading||'',id:aid,sourcePage:art.page||''});
     if(ak!=='cerceve')a.setAttribute('heading',art.heading||'');container.appendChild(a);
     for(const par of art.paragraphs){
       const pid=aid+'.F'+(par.number===null?'0':par.number),attrs={id:pid,sourcePages:par.pages.join(',')};if(par.number!==null)attrs.number=par.number;
       const p=el(doc,'paragraph',attrs);a.appendChild(p);txt(doc,p,'text',par.text);
       for(const b of par.bents){
         const bid=pid+'.B'+b.label,be=el(doc,'item',{id:bid,level:'bent',label:b.label,sourcePages:b.pages.join(',')});p.appendChild(be);txt(doc,be,'text',b.text);
         for(const sub of b.children){const s=el(doc,'item',{id:bid+'.A'+sub.number,level:'alt-bent',number:sub.number,sourcePages:sub.pages.join(',')});be.appendChild(s);txt(doc,s,'text',sub.text);}
       }
       if(par.closing)txt(doc,p,'closing',par.closing);
     }
   }
 }
 for(const sg of parsed.segments||[]){const segment=el(doc,'segment',{id:'TR.'+idCode+'.SEG'+sg.order,order:sg.order||1,sourcePage:sg.page||''});r.appendChild(segment);if(sg.heading)txt(doc,segment,'heading',sg.heading);txt(doc,segment,'text',sg.text);}
 // The v2.1 annex module serializes all separate technical annexes below.
 let xml='<?xml version="1.0" encoding="utf-8"?>\n'+new XMLSerializer().serializeToString(doc);
 if(!root.EasaTrAnnexes?.enhanceXml)throw Error('Teknik ek XML modülü eksik: src/tr-annex.js');
 const workingAnnexes=(parsed.annexes||[]).map(a=>{
   const rows=a.rawRows||a.rows||[],ids=new Set(rows.map(r=>r.tableId).filter(Boolean));
   if(!ids.size||a.stats?.requirements||a.stats?.guidance||a.stats?.definitions||a.kind==='external')return a;
   const tables=(extraction?.tables||[]).filter(t=>ids.has(t.id));if(!tables.length)return a;
   const rawRows=rows.filter(r=>!ids.has(r.tableId));return {...a,kind:'other',rawRows,sourceText:rawRows.map(r=>r.text).join('\n'),items:[{type:'text',text:rawRows.map(r=>r.text).join('\n')}],tables};
 });
 xml=root.EasaTrAnnexes.enhanceXml(xml,workingAnnexes,idCode);
 const candidate=new DOMParser().parseFromString(xml,'application/xml'),cr=candidate.documentElement;
 const review=el(candidate,'reviewMetadata',{reviewStatus:'draft'});cr.append(review);
 let i=0;const base='TR.'+idCode+'.REVIEW';
 function add(tag,attrs,text){const n=el(candidate,tag,{id:base+'.'+(++i),...attrs});if(text!==undefined)n.textContent=['legalTemporalEvent','amendmentAnnotation'].includes(tag)?scrub(text):text;review.append(n);return n;}
 const grouped=new Map();
 // Archive the complete extracted text separately from the candidate legal hierarchy.
 const originalRows=extraction?.lines||parsed.originalLines||[];
 for(const r of originalRows){const pg=r.page||0;if(!grouped.has(pg))grouped.set(pg,[]);grouped.get(pg).push(r);}
 for(const [page,rows] of grouped){
  const span=add('sourceSpan',{page:page||'',lineStart:rows[0]?.line||(!page?1:''),lineEnd:rows.at(-1)?.line||(!page?rows.length:'')});
  add('sourceBlock',{role:parsed.tocPages?.includes(page)?'toc':'unclassified',spanRef:span.getAttribute('id'),note:'Özgün metin katmanı; normatif hiyerarşiye otomatik dahil edilmez.'},rows.map(r=>r.text).join('\n'));
 }
 for(const t of extraction?.tables||[]){const rows=originalRows.filter(r=>r.tableId===t.id);const [x,y,X,Y]=t.bbox;
  if(rows.length)add('sourceSpan',{page:t.page,lineStart:rows[0].line,lineEnd:rows.at(-1).line,x:x.toFixed(2),y:y.toFixed(2),width:(X-x).toFixed(2),height:(Y-y).toFixed(2)});
 }
 const rotation=new Map();for(const r of extraction?.rotated||[]){if(!rotation.has(r.page))rotation.set(r.page,[]);rotation.get(r.page).push(r.text);}
 for(const [page,rows] of rotation){const span=add('sourceSpan',{page});add('sourceBlock',{role:'unclassified',spanRef:span.getAttribute('id'),note:'Döndürülmüş PDF metni; filigran veya görsel etiket olabilir, kaynakla teyit edin.'},rows.join('\n'));}
 // Source-bound date and resource candidates: do not turn unknown publication date into legal date.
 for(const a of cr.getElementsByTagNameNS(NS,'annex')){const marker=a.getAttribute('revisionMarker');if(marker)add('amendmentAnnotation',{scopeRef:a.getAttribute('id'),action:/^\(Ek:/i.test(marker)?'added':'amended',reference:marker},marker);}
 const norm=Array.from(cr.getElementsByTagNameNS(NS,'*')).filter(n=>['paragraph','item','entry','provision'].includes(n.localName));
 for(const n of norm){const scope=n.getAttribute('id'),own=Array.from(n.children).filter(c=>c.localName==='text').map(c=>c.textContent).join(' ');if(!scope||!own)continue;
   const date=own.match(/\b(\d{1,2})[/.](\d{1,2})[/.](20\d{2})\b/);
   if(date&&/tarihine kadar|tarihinden itibaren|tarihinde yürürlüğe|tarihinden sonra/i.test(own)){
      const iso=date[3]+'-'+date[2].padStart(2,'0')+'-'+date[1].padStart(2,'0');if(dt(iso))add('legalTemporalEvent',{scopeRef:scope,kind:'provision-specific',reviewStatus:'proposed',date:iso,dateExpression:date[0]},own);
   }else if(/(?:yayım|yayımlandığı|yayınlandığı).{0,45}tarih.{0,35}yürürlüğe girer/i.test(own))add('legalTemporalEvent',{scopeRef:scope,kind:'commencement',reviewStatus:'proposed',dateExpression:'Yayım tarihinde'},own);
   if(/her takvim ayının|takip eden yılın|her yıl.{0,40}kadar/i.test(own))add('legalTemporalEvent',{scopeRef:scope,kind:'recurring-filing',reviewStatus:'proposed',recurrence:own.match(/(?:her takvim ayının|takip eden yılın|her yıl).{0,70}/i)?.[0]},own);
   if(/(?:müteakip|itibaren).{0,40}(?:gün|ay|hafta).{0,20}(?:içinde|içerisinde)/i.test(own))add('legalTemporalEvent',{scopeRef:scope,kind:'event-relative-due-date',reviewStatus:'proposed',trigger:own.slice(0,240)},own);
   if(/internet sayfasında yayınlanan finansal bilgi seti/i.test(own))add('resourceReference',{scopeRef:scope,name:'Finansal Bilgi Seti',state:'externally-published-unresolved',archived:'false'});
   const rev=own.match(/^\((Değişik|Ek|Mülga):\s*([^)]{1,150})\)/i);if(rev)add('amendmentAnnotation',{scopeRef:scope,action:/^ek$/i.test(rev[1])?'added':/^mülga$/i.test(rev[1])?'repealed':'amended',reference:rev[2]},rev[0]);
 }
 xml='<?xml version="1.0" encoding="utf-8"?>\n'+new XMLSerializer().serializeToString(candidate.documentElement);

 if(!draft&&root.EasaTrSchema?.validateXml){const test=root.EasaTrSchema.validateXml(xml,{allowLegacy:false});if(!test.valid)throw Error('Mevzuat v2.2 doğrulaması başarısız: '+test.errors.slice(0,4).map(x=>x.message).join(' / '));}
 return xml;
}
async function digest(file){if(!crypto?.subtle)throw Error('Dosya bütünlük kontrolü için HTTPS gereklidir.');const bytes=new Uint8Array(await file.arrayBuffer()),hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));return [...hash].map(x=>x.toString(16).padStart(2,'0')).join('');}
function infer(filename,text){
 const cleanName=filename.replace(/\.[^.]+$/,'');const circular=/^(GM|UOD|UED|SDED)[-_](20\d{2})[-_.](\d+)/i.exec(cleanName);
 const code=circular?circular[1].toUpperCase()+'-'+circular[2]+'/'+Number(circular[3]):/(?:SHY|SHT|GEN|TAL|HKY|SHGM)[-_][A-ZÇĞİÖŞÜ0-9]+(?:-[A-ZÇĞİÖŞÜ0-9]+)*/i.exec(filename)?.[0]?.replace(/_/g,'-')||'';
 const lines=String(text).split('\n').map(strip).filter(Boolean);
 let title=lines.find(s=>s.length>15&&s.length<260&&/(?:YÖNETMELİĞİ|TALİMATI|GENELGESİ|TEBLİĞİ)(?:\s*\([^)]+\))?$/i.test(s))||'';
 if(!title){const i=lines.findIndex(x=>CHAPTER.test(x));title=lines.slice(0,Math.max(i,0)).reverse().find(x=>x.length>12&&x.length<220&&!/Resmî Gazete/i.test(x))||'';}
 const gazette=/\bSay[ıi]\s*[:：]\s*(\d{4,6})/i.exec(text)?.[1]||'';
 const months={ocak:1,şubat:2,mart:3,nisan:4,mayıs:5,haziran:6,temmuz:7,ağustos:8,eylül:9,ekim:10,kasım:11,aralık:12};
 const m=/\b(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+(20\d{2})\b/i.exec(text);
 const publicationDate=m?m[3]+'-'+String(months[lower(m[2])]||0).padStart(2,'0')+'-'+m[1].padStart(2,'0'):'';
 return {code:code.toLocaleUpperCase('tr-TR'),title,publicationDate,gazetteNumber:gazette};
}
const pdfBase=new URL('vendor/pdfjs/',typeof document!=='undefined'&&document.currentScript?document.currentScript.src:'http://localhost/src/tr-document-import.js');
async function loadPdfJs(){
 const lib=await import(new URL('pdf.min.mjs',pdfBase).href);
 lib.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',pdfBase).href;
 return lib;
}
async function readPdf(file,onProgress=()=>{}){
 const lib=await loadPdfJs(),data=new Uint8Array(await file.arrayBuffer());
 let task;
 try{task=lib.getDocument({data,useSystemFonts:true,isEvalSupported:false,cMapUrl:new URL('cmaps/',pdfBase).href,cMapPacked:true,standardFontDataUrl:new URL('standard_fonts/',pdfBase).href,wasmUrl:new URL('wasm/',pdfBase).href});}catch(e){throw Error('PDF açılamadı: '+e.message);}
 const pdf=await task.promise;if(pdf.numPages>1000)throw Error('1000 sayfadan uzun PDF için önce kaynak belgeyi parçalara ayırın.');
 const lines=[],rotated=[],tables=[];let empty=0;
 for(let p=1;p<=pdf.numPages;p++){
   const page=await pdf.getPage(p),content=await page.getTextContent(),fragments=[];
   for(const t of content.items||[]){
     if(typeof t.str!=='string'||!t.str.trim())continue;
     const x=t.transform?.[4]||0,y=t.transform?.[5]||0;
     if(Math.abs(t.transform?.[1]||0)>Math.abs(t.transform?.[0]||0)*0.15){rotated.push({text:t.str,page:p,x,y});continue;}
     fragments.push({text:t.str,x,y,w:t.width||0,h:Math.abs(t.transform?.[3]||0)});
   }
   fragments.sort((a,b)=>b.y-a.y||a.x-b.x);
   const groups=[];
   for(const t of fragments){const nearest=groups.find(g=>Math.abs(g.y-t.y)<Math.max(2.6,Math.min(5.5,t.h*.37)));if(nearest){nearest.parts.push(t);nearest.y=(nearest.y*(nearest.parts.length-1)+t.y)/nearest.parts.length;}else groups.push({y:t.y,parts:[t]});}
   groups.sort((a,b)=>b.y-a.y);
   let pageTables=[];
   // Vector inspection is bounded for very long PDFs; their raw source remains intact.
   if(pdf.numPages<=80&&root.EasaPdfTables)try{pageTables=root.EasaPdfTables.tables(await page.getOperatorList(),lib.OPS,fragments,p);tables.push(...pageTables);}catch(err){console.warn('Tablo aday tespiti:',p,err);}
   const pageLines=[];
   for(const g of groups){g.parts.sort((a,b)=>a.x-b.x);let line='',prev=null;for(const x of g.parts){const gap=prev?x.x-(prev.x+prev.w):0;const sep=prev&&gap>Math.max(1.5,(prev.h||10)*.10)?' ':'';line+=sep+x.text;prev=x;}if(strip(line)){const x=Math.min(...g.parts.map(t=>t.x)),X=Math.max(...g.parts.map(t=>t.x+t.w));const tab=pageTables.find(t=>g.y>=t.bbox[1]-1&&g.y<=t.bbox[3]+1&&x>=t.bbox[0]-3&&X<=t.bbox[2]+3);pageLines.push({text:strip(line),x,y:g.y,width:X-x,height:Math.max(...g.parts.map(t=>t.h)),tableId:tab?.id||''});}}
   if(pageLines.map(r=>r.text).join('').length<25)empty++;
   for(const s of pageLines)lines.push({...s,page:p,line:lines.length+1});
   onProgress(Math.round(p/pdf.numPages*100),`PDF sayfa ${p} / ${pdf.numPages}`);
   if(p%3===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 try{await pdf.destroy();}catch{}
 const text=lines.map(x=>x.text).join('\n');
 if(text.trim().length<100)throw Error('PDF metin katmanı bulunamadı. Bu dosya taranmış görüntü olabilir. OCR veya metin içeren DOCX/PDF gerekli.');
 return {lines,rotated,tables,text,warnings:[tables.length?tables.length+' çizgili tablo adayı algılandı. Hücre ve birleşimleri kaynaktan teyit edin.':'',pdf.numPages>80?'Uzun PDF: tablo geometrisi otomatik ayrıştırılmadı; özgün kaynakla karşılaştırın.':''].filter(Boolean),warning:empty?`${empty} sayfada okunabilir metin az veya yok; taranmış sayfa bulunabilir.`:'',pages:pdf.numPages,format:'PDF'};
}
async function readDocx(file,onProgress=()=>{}){
 if(!root.JSZip)throw Error('Word okuma bileşeni (JSZip) eksik. GitHub paketindeki src/vendor dosyasını kontrol edin.');
 const zip=await root.JSZip.loadAsync(await file.arrayBuffer());
 const main=zip.file('word/document.xml');if(!main)throw Error('DOCX belgesinde word/document.xml bulunamadı; .doc yerine .docx kullanın.');
 const xml=await main.async('string');if(xml.length>22*1024*1024)throw Error('DOCX içeriği işleme sınırını aşıyor.');
 const dom=new DOMParser().parseFromString(xml,'application/xml');if(dom.getElementsByTagName('parsererror').length)throw Error('Word XML içeriği bozuk.');
 const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const body=dom.getElementsByTagNameNS(ns,'body')[0];if(!body)throw Error('Word ana gövdesi bulunamadı.');
 const nodes=Array.from(body.children),lines=[];let tableCount=0,numCount=0;
 function readP(p){
   let text='';const walk=node=>{if(node.nodeType!==1)return;if(node.namespaceURI===ns){if(node.localName==='t')text+=node.textContent||'';else if(node.localName==='tab')text+=' ';else if(node.localName==='br')text+='\n';else if(node.localName==='instrText')return;}
     if(node.localName!=='t')for(const child of Array.from(node.children||[]))walk(child);
   };walk(p);
   if(p.getElementsByTagNameNS(ns,'numPr').length)numCount++;
   return strip(text);
 }
 for(const n of nodes){
   if(n.localName==='p'){const t=readP(n);if(t)for(const row of t.split('\n'))if(strip(row))lines.push({text:strip(row),page:0});}
   else if(n.localName==='tbl'){tableCount++;for(const row of Array.from(n.getElementsByTagNameNS(ns,'tr'))){let parts=[];for(const cell of Array.from(row.getElementsByTagNameNS(ns,'tc'))){const first=Array.from(cell.children).filter(x=>x.localName==='p');const txt=first.map(readP).filter(Boolean).join(' ; ');if(txt)parts.push(txt);}if(parts.length)lines.push({text:parts.join(' | '),page:0});}}
 }
 const text=lines.map(x=>x.text).join('\n');if(text.length<100)throw Error('DOCX dosyasında mevzuat metni bulunamadı.');
 onProgress(100,'DOCX paragraf metinleri ayrıştırıldı');
 const warnings=[tableCount?`${tableCount} tablo metne satır olarak aktarıldı; tablo düzenini kontrol edin.`:'',numCount?`${numCount} Word otomatik numaralandırma paragrafı tespit edildi. Madde/bent numaraları metinde olmayabilir; kontrol edin.`:''].filter(Boolean);
 return {lines,text,warnings,pages:null,format:'DOCX'};
}
async function readFile(file,onProgress=()=>{}){
 if(!file?.name)throw Error('Geçerli bir belge seçin.');if(file.size>80*1024*1024)throw Error('Word/PDF dosyası 80 MB sınırını aşıyor.');
 const ext=file.name.toLowerCase().split('.').pop();let out;
 if(ext==='pdf')out=await readPdf(file,onProgress);
 else if(ext==='docx')out=await readDocx(file,onProgress);
 else if(ext==='txt'){const text=await file.text();out={text,lines:text.split(/\r?\n/).map(x=>({text:x,page:0})),warnings:[],pages:null,format:'TXT'};}
 else throw Error('Desteklenen mevzuat kaynakları: .pdf, .docx veya .txt. Eski .doc dosyalarını önce .docx olarak kaydedin.');
 return {...out,filename:file.name,sha256:await digest(file),suggestions:infer(file.name,out.text)};
}
root.EasaTrDocuments={readFile,parseText:parseTextV2,makeXml,infer,version:'3.13.0'};
if(typeof module!=='undefined'&&module.exports)module.exports={parseText:parseTextV2,infer};
})(typeof window!=='undefined'?window:globalThis);
