/* Havacilik Mevzuati Hub v3.13.0 - regulation annex recognition (XSD v2.1).
 * Source-preserving, user-reviewed candidate extraction. Not legal certification.
 * Original textual fragments are retained in sourceText for review; the upload
 * also archives the untouched original file in Google Drive.
 */
(function(root){
'use strict';
const NS='urn:eyuik:legislation:tr:v1';
const clean=s=>String(s??'').replace(/[\u00ad\u200b-\u200d\ufeff]/g,'').replace(/\u00a0/g,' ').replace(/[\t ]+/g,' ').trim();
const fold=s=>clean(s).replace(/\s+/g,' ');
const escId=s=>String(s||'').normalize('NFKC').replace(/[^a-zA-Z0-9_.:-]+/g,'.').replace(/\.+/g,'.').replace(/\.$/,'');
const regexAnnex=/^EK\s*[-–—]?\s*(\d{1,2})(?![\d.])(?:\s*\(([^)]{2,85})\))?\s*$/i;
const regexAnnexHeader=/^EK\s*[-–—]\s*(\d{1,2})\s*\((Part-[^)]{3,90})\)?\s*$/i;
// Inline annex headings; reject narrative references and TOC entry numerals.
const inlineAnnex=/^(?:\((Değişik|Ek):\s*[^)]{1,120}\)\s*)?[Ee][Kk]\s*[.\-–—]?\s*(\d{1,2})(?![\d.])(?:\s*[-–—:]\s*([A-ZÇĞİÖŞÜ].{3,})|\s+([A-ZÇĞİÖŞÜ].{6,}))$/;
function annexHeading(t){
 const a=regexAnnex.exec(t)||regexAnnexHeader.exec(t);
 if(a)return {number:a[1],part:a[2]||'',label:t,title:''};
 const m=inlineAnnex.exec(t);if(!m)return null;
 const title=m[3]||m[4];
 if(/\b(?:maddesi|bendinde|gerekliliğinin|kapsamında|uyarınca|gereği)\b/i.test(title.slice(0,55))||/\s\d{1,3}\s*$/.test(title)||/[.;]$/.test(title))return null;
 return {number:m[2],part:'',label:t,title,revision:m[1]||''};
}
const regexNested=/^(?:EK|Eklenti)\s*[-–—]?\s*(\d{1,2}(?:\.\d{1,3})?)\s*[-–—]?\s*(.*)$/i;
const regexUnit=/^(?:ALT\s*B[ÖO]L[ÜU]M|ALTB[ÖO]L[ÜU]M|B[ÖO]L[ÜU]M)\s*[-–]?\s*([A-ZÇĞİÖŞÜ0-9]+)\s*[-–:.]?\s*(.*)$/i;
const regexRequirement=/^((?:[A-Z][A-Z0-9]{0,12}\.){1,5}\d{2,4}[A-Z0-9]*)\s*(?:[.\s–—-]+\s*|$)(.*)$/i;
const regexGuidance=/^((?:AMC|GM|CS)\s*\d*\s+(?:(?:[A-Z][A-Z0-9]{0,12}\.){1,5}\d{2,4}[A-Z0-9]*)(?:\s*\([^)]*\))?)\s*[-–:.]?\s*(.*)$/i;
const regexProvision=/^\s*(\(([a-zçğıöşü]{1,4}|\d{1,3}|[ivx]{1,6})\)|([a-zçğıöşü]{1,4}|\d{1,3}[a-z]?)\))\s*(.*)$/i;
const regexExplicit=/^((?:[A-Z][A-Z0-9]{0,12}\.){1,5}\d{2,4}[A-Z0-9]*)\s*\(([a-zçğıöşü]{1,4}|\d{1,3}[a-z]?)\)\s*(.*)$/i;
/* Annex-local families are evidence-based. A code from a different Part appearing
 * in a table or a citation is not automatically an independent requirement. */
function allowedCodeFamilies(label,rows){
 const opening=[label,...rows.slice(0,18).map(r=>r.text)].join(' ');
 const partNames=[...opening.matchAll(/\bPart[- ]((?:ML\.UAS|CAO\.UAS|AR\.UAS|CAMO|CAO|ML|MD|M)(?![A-Z.]))/gi)].map(m=>m[1].toUpperCase());
 let found=[...new Set(partNames.map(x=>x+'.'))];
 const bodyPart=/^B[ÖO]L[ÜU]M\s+\w+\s*[-–]\s*Part[- ](ML\.UAS|CAO\.UAS|AR\.UAS|CAMO|CAO|ML|MD|M)\b/i;
 for(const row of rows){const m=bodyPart.exec(row.text);if(m){const prefix=m[1].toUpperCase()+'.';if(!found.includes(prefix))found.push(prefix);}}
 const m=/B[ÖO]L[ÜU]M\s*[-–]?\s*(ORO|CAT|SPA|NCC|NCO|SPO|IAM|UAM|ARO)\b/i.exec(opening);
 if(m&&!found.includes(m[1].toUpperCase()+'.'))found.push(m[1].toUpperCase()+'.');
 // Multi-Part annexes can have subparts with a different prefix, such as
 // SHT-OPS EK-9 (IAM + UAM). Accept an additional code family only if many
 // DISTINCT substantive headings support it; one-off cross-references don't.
 const support=new Map();
 for(const row of rows){
   const x=regexRequirement.exec(row.text);
   if(!x||!isHeadingTail(x[2])||/\.{5,}/.test(x[2]))continue;
   const code=canonicalCode(x[1]);const prefix=code.split('.')[0]+'.';
   if(!support.has(prefix))support.set(prefix,new Set());support.get(prefix).add(code);
 }
 for(const [prefix,codes] of support){
   const independentlyHeaded=!partNames.length || rows.some(r=>{const t=bodyPart.exec(r.text);return t&&t[1].toUpperCase()+'.'===prefix;});
   if(independentlyHeaded&&codes.size>=7&&!found.includes(prefix))found.push(prefix);
 }
 return found;
}
function readGuidance(s){
 const h=/^((?:AMC|GM|CS)(?:\s*(?:No\s*)?\d+)?\s+)(.*)$/i.exec(s);if(!h)return null;
 const code='(?:[A-Z0-9]{1,12}\\.){1,5}[A-Z0-9]*\\d[A-Z0-9]*(?:\\([A-Za-z0-9]+\\)\\d*)*';
 const full=new RegExp('^('+code+')','i'), first=full.exec(h[2]);if(!first)return null;
 let rest=h[2].slice(first[0].length),head=h[1]+first[0],targets=[first[0]],base=first[0].split('(')[0];
 while(true){
  const sep=/^\s*(,|ve|and|\/)\s*/i.exec(rest);if(!sep)break;
  const tail=rest.slice(sep[0].length), next=full.exec(tail), short=/^(?:\([A-Za-z0-9]+\)\d*)+/.exec(tail);
  const m=next||short;if(!m)break;const v=next?m[0]:base+m[0];if(next)base=m[0].split('(')[0];targets.push(v);
  head+=rest.slice(0,sep[0].length+m[0].length);rest=tail.slice(m[0].length);
 }
 const out=[s,head,rest.replace(/^\s*[-–—:]?\s*/,'')];out.targets=[...new Set(targets)];return out;
}
function canonicalCode(code){return clean(code).toUpperCase().replace(/\s/g,'');}
function isHeadingTail(t){
 const x=clean(t);
 if(!x||x.length<3||!/\p{L}/u.test(x))return false;
 // Citations which happen to begin a physical PDF line, not legal headings.
 if(/^(?:\(?[a-zçğıöşü0-9]{1,4}\)?\s*)?(?:maddesin(?:e|de|den)|bendis?in(?:e|de|den)|gereklilik(?:ler)?in(?:e|de|den)|uyarınca|doğrultusunda|kapsamında|ile|veya|ve|için|gereğine|gereklerine|hükmü|hükümleri|kendi|ilgili|sayılı)\b/i.test(x))return false;
 if(/^\([a-zçğıöşü0-9]{1,4}\)\s*\(?[0-9]{1,3}\)?\s*(?:maddesi|maddesine|bendi|bendinde)/i.test(x))return false;
 return true;
}
const toRows=input=>Array.isArray(input)?input.map(x=>typeof x==='string'?{text:clean(x),page:0}:{...x,text:clean(x?.text),page:Number(x?.page)||0}):String(input||'').split(/\r?\n/).map(text=>({text:clean(text),page:0}));
function headerNumber(rows){
  // PDF.js combines fragments on the same baseline before handing us lines.
  // In SHT-CAM the publication title and "EK-3 (Part-MD)" are printed on
  // the SAME visual line; PyMuPDF usually reports two distinct lines.
  // A regex anchored to ^EK therefore skipped annexes 1, 3, 4 and 6.
  const near=rows.slice(0,12).filter(r=>r.text),min=near.slice(0,8);
  for(let i=0;i<min.length;i++){
    const s=min[i].text;
    let m=regexAnnex.exec(s)||regexAnnexHeader.exec(s);
    if(m)return {number:m[1],part:m[2]||'',label:s};
    // Only regard an embedded EK header as a boundary where it occurs next
    // to the publication's repeated running title in a page TOP line.
    // "... uyarınca Ek-3 ..." in a legal paragraph must never split an annex.
    const embedded=/\bEK\s*[-–—]\s*(\d{1,2})(?![\d.])(?:\s*\((Part-[^)]*)\)?)?/i.exec(s);
    if(!embedded)continue;
    const prefix=s.slice(0,embedded.index);
    // A running title ends with the regulation code in parentheses.
    // A narrative clause such as 'bu Talimat Ek-6 ...' is not a header.
    const runningTitle=/\((?:SHT|SHY)[-– ]?[A-ZÇĞİÖŞÜ0-9.\/-]+\)\s*$/i.test(prefix)
      || (/^(?!.*\b(?:bu|işbu)\s+talimat\b).{18,}(?:TAL[İI]MATI|Y[ÖO]NETMEL[İI][ĞG][İI]|GENELGES[İI])\s*$/i.test(prefix));
    if(!runningTitle)continue;
    let part=(embedded[2]||'').trim();
    // Some running headers print "EK-4" and "(Part-CAMO)" on separate lines.
    if(!part){const next=min.slice(i+1,i+3).find(x=>/^\(\s*Part[- ][^)]+\)/i.test(x.text));if(next)part=next.text.slice(1,-1).trim();}
    // An EK-6 header can span three lines and contain multiple Parts.
    if(/\/\s*$/.test(part)){for(const extra of min.slice(i+1,i+4)){if(!/^\s*Part[- ][A-Z0-9.]+/i.test(extra.text))break;part+=' '+extra.text.replace(/\)\s*$/,'').trim();if(/\)\s*$/.test(extra.text))break;}}
    const label='EK-'+embedded[1]+(part?' ('+part.replace(/\s*\/\s*$/,'')+')':'');
    return {number:embedded[1],part,label};
  }
  return null;
}
function splitSource(input){
  const rows=toRows(input),allPages=rows.some(x=>x.page>0),annexes=[];let active=null,lastPage=0,bucket=[],main=[];
  const seen=new Map(),perPage=new Map(),tocPages=new Set();let inToc=false;
  if(allPages){
    for(const row of rows){if(!perPage.has(row.page))perPage.set(row.page,[]);perPage.get(row.page).push(row.text);}
    for(const [page,lines] of perPage){
      const top=lines.slice(0,12);if(top.some(t=>/^İÇİNDEKİLER$/i.test(t))&&top.some(t=>/SAYFA REVİZYON/i.test(t)))inToc=true;
      if(inToc&&top.some(t=>/SAYFA REVİZYON/i.test(t))){tocPages.add(page);continue;}else if(inToc)inToc=false;
      const candidates=new Set([...lines.slice(0,6),...lines.slice(-5)].map(fold).filter(x=>x.length>6&&x.length<200));
      for(const x of candidates){if(!seen.has(x))seen.set(x,new Set());seen.get(x).add(page);}}
  }
  const isRunning=row=>{
    const s=fold(row.text),count=seen.get(s)?.size||0;
    // A repeat on many pages in a header/footer slot is a running title,
    // not a legal provision. Never use this to erase the only occurrence.
    return count>=4 && !/^((?:GEÇİCİ|EK)\s+)?MADDE\s+\d/i.test(s) && !/^(?:EK\s*[-–]?\s*\d|PART[- ])$/i.test(s);
  };
  const tidyBucket=rows=>allPages?rows.filter(row=>!isRunning(row)):rows;
  const flush=()=>{if(!bucket.length)return;
    if(tocPages.has(bucket[0].page)){bucket=[];return;}
    // Most PDFs start an annex at the top of a new page. Some consolidated
    // regulations start the next annex halfway down a page (SHT-OPS EK-9).
    // Detect a standalone annex heading anywhere on the page, but not an
    // in-text reference such as "Ek-6 (Part-CAMO) gereklerine".
    const m=headerNumber(bucket);
    const candidates=[];
    let nextAnnex=active?Number(active.number)+1:1;
    for(let i=0;i<bucket.length;i++){
      const a=annexHeading(bucket[i].text);
      // Sequential annexes are structural headings. A standalone reference to
      // EK-8 in EK-3 (SHT-OPS p.37) must not jump over EK-4 through EK-7.
      // On mid-page headings also require an uppercase heading on the next line.
      if(!a||Number(a.number)!==nextAnnex)continue;
      if(!active && nextAnnex===1 && bucket.slice(0,i).some(r=>/^(?:EKLER\s*:|Talimat Ekleri)$/i.test(r.text)) && i>8)continue;
      const following=bucket.slice(i+1).find(r=>r.text)?.text||'';
      const looksTitle=following.length>3 && (following.toLocaleUpperCase('tr-TR')===following || /^(?:\(Part-|PART|B[ÖO]L[ÜU]M|TANIMLAR)/i.test(following));
      if(i>6&&!looksTitle&&!a.title)continue;
      candidates.push({index:i,...a});
      nextAnnex++;
    }
    if(candidates.length && (!m || Number(candidates[0].number) >= Number(m.number))){
      let offset=0;
      for(const c of candidates){
        if(active){const lead=tidyBucket(bucket.slice(offset,c.index));if(lead.some(r=>!/^(?:T\.C\.|ULAŞTIRMA VE ALTYAPI BAKANLIĞI|Sivil Havacılık Genel Müdürlüğü)$/i.test(r.text)))active.rows.push(...lead);}
        else main.push(...tidyBucket(bucket.slice(offset,c.index)));
        if(!active || Number(c.number)>Number(active.number)){
          active={number:c.number,originalLabel:c.label,code:c.part,title:c.title,revision:c.revision,page:bucket[c.index].page||0,rows:[],sourceText:''};
          annexes.push(active);
        }
        offset=c.index;
      }
      if(active)active.rows.push(...tidyBucket(bucket.slice(offset)));
      else main.push(...tidyBucket(bucket.slice(offset)));
    }else if(m){
      if(!active || Number(m.number)===Number(active.number)+1){
        active={number:m.number,originalLabel:m.label,code:m.part||'',page:bucket.find(x=>x.page)?.page||0,rows:[],sourceText:''};annexes.push(active);
      }
      if(active)active.rows.push(...tidyBucket(bucket));else main.push(...tidyBucket(bucket));
    }else if(active)active.rows.push(...tidyBucket(bucket));
    else main.push(...tidyBucket(bucket));
    bucket=[];
  };
  if(allPages){for(const row of rows){if(row.page!==lastPage){flush();lastPage=row.page;}bucket.push(row);}flush();}
  else{
    // DOCX (no page markers): only accept the next sequential annex number.
    // An isolated reference to EK-8 within EK-3 cannot skip EK-4..EK-7.
    let nextAnnex=1;
    for(let i=0;i<rows.length;i++){
      const m=regexAnnex.exec(rows[i].text)||regexAnnexHeader.exec(rows[i].text);
      if(m && Number(m[1])===nextAnnex){
        const following=rows.slice(i+1).find(r=>r.text)?.text||'';
        const headerLike=i<10 || (following.length>3 && (following.toLocaleUpperCase('tr-TR')===following || /^(?:\(Part-|PART|B[ÖO]L[ÜU]M|TANIMLAR)/i.test(following)));
        if(headerLike){
          active={number:m[1],originalLabel:rows[i].text,code:m[2]||'',page:0,rows:[],sourceText:''};annexes.push(active);nextAnnex++;
        }
      }
      if(active)active.rows.push(rows[i]);else main.push(rows[i]);
    }
  }
  // Suppress false positives from amendment quotations or body references.
  if(annexes.length&&main.filter(x=>/^\s*(?:MADDE|GEÇİCİ MADDE|EK MADDE)\s*\d/i.test(x.text)).length===0){
    // Annex-only uploads are allowed for preview; the user must supply context.
  }
  // Cross-check a declaration list in the main regulation ("Ekler: 1– Part-M").
  // A valid XML is not necessarily a complete XML: missing annex boundaries
  // must BLOCK publishing, not merely produce foreign-family warnings.
  const issues=[];
  const numbers=annexes.map(a=>Number(a.number));
  for(let i=0;i<numbers.length;i++){
    if(numbers[i]!==i+1){issues.push('Ek numaralandırması eksik veya sırası bozuk: '+numbers.join(', ')+'. PDF/Word başlıklarını kontrol edin.');break;}
  }
  const idx=main.findIndex(x=>/^(?:EKLER\s*:\s*|Talimat Ekleri)$/i.test(x.text));
  if(idx>=0){
    const declared=new Set();
    for(const row of main.slice(idx+1,idx+25)){
      const m=/^(\d{1,2})\s*[–—-]\s*(?:Part|EK|Eklenti|İlave)/i.exec(row.text);
      if(m)declared.add(Number(m[1]));
      else if(declared.size && !/^\s*$/.test(row.text))break;
    }
    if(declared.size>=2){
      const detected=new Set(numbers);
      const missing=[...declared].filter(n=>!detected.has(n));
      if(missing.length)issues.push('Ana mevzuattaki EKLER listesinde '+[...declared].sort((a,b)=>a-b).join(', ')+
        ' numaralı ekler belirtilmiş ancak EK-'+missing.join(', EK-')+' algılanamadı. Hatalı hiyerarşi kaydedilemez.');
      
    }
    if(annexes.length)main=main.slice(0,idx);
  }
  for(const a of annexes)a.sourceText=a.rows.map(x=>x.text).join('\n');
  return {main,annexes,hasPages:allPages,issues,tocPages:[...tocPages]};
}
function parseAnnex(input,opts={}){
 const rows=toRows(input.rows||input),number=String(opts.number||input.number||'1'),label=opts.originalLabel||input.originalLabel||'EK-'+number,page=opts.page||input.page||0;
 const sourceText=rows.map(r=>r.text).join('\n');
 const titleCandidates=rows.filter(r=>r.text).slice(0,15).map(r=>r.text);
 let title=opts.title||'';
 if(!title){const i=titleCandidates.findIndex(x=>regexAnnex.test(x)||regexAnnexHeader.test(x));
   const cand=titleCandidates.slice(i+1).find(x=>x.length>6&&!/^(?:SHT-|EK-|\d+\s*\/\s*\d+|İçindekiler)/i.test(x)&&!x.includes('...'));
   const originalHead=rows.slice(0,6).map(r=>r.text).join(' ');
   const codes=[...new Set((originalHead.match(/Part-[A-Z0-9.]+/ig)||[]).map(x=>x.replace(/\.$/,'')))];
   title=cand|| (codes.length?codes.join(' / '):input.code)||('Ek '+number);
 }
 const warnings=[],items=[],initialCode=(label.match(/\bPart[- ]([A-Z0-9.]+)/i)?.[0]||opts.code||''),lowerTitle=title.toLocaleLowerCase('tr-TR');
 let kind='technical';
 if(/\bTANIMLAR\b/i.test(title))kind='definitions';
 if(/ayr[ıi]ca d[üu]zenlenmektedir|ayr[ıi] d[üu]zenlenecektir|Formun güncel haline https?:/i.test(sourceText.slice(0,750)))kind='external';
 if(kind==='technical'&&((opts.title&&!/AMC|GM|PART|BÖLÜM|TANIM/i.test(opts.title))||/Müfredat Tablosu/i.test(title)))kind='other';
 if(['technical','definitions','external','other'].includes(opts.kind))kind=opts.kind;
 const appendText=(node,text)=>{if(!node)return;node.text=fold((node.text||'')+' '+text);};
 const partFrom=(label.match(/Part[- ]([A-Z0-9.]+)/i)?.[1]||title.match(/B[ÖO]L[ÜU]M[- ]([A-Z0-9.]+)/i)?.[1]||'').trim();
 const stable=escId('TR.'+(opts.code||'TR-MEVZUAT')+'.EK'+number);
 const idSet=new Set();
 function id(base){let cand=escId(base)||'TR.UNKNOWN';let n=1;while(idSet.has(cand)){n++;cand=escId(base)+'.D'+n;}idSet.add(cand);return cand;}
 const allowedFamilies=allowedCodeFamilies(label,rows);
 const pageEnd=rows.reduce((m,r)=>Math.max(m,r.page||0),page);
 const critical=[],foreignCandidates=new Map();
 const doc={rows,number,originalLabel:label,revision:opts.revision||'',code:label.match(/\(Part-[^)]+\)/i)?.[0]?.slice(1,-1)||'',title:fold(title),kind,page,pageEnd,allowedFamilies,items,sourceText,warnings,critical,stats:{units:0,requirements:0,guidance:0,definitions:0,provisions:0,ignoredReferences:0,innerAppendices:0},legalEffect:'undetermined'};
 let scope=items,unitPath=[],last=null,provisionStack=[],leadText=[],innerAppendix=null;
 const reqCodes=new Map(),duplicateWarned=new Set();
 const reset=()=>{last=null;provisionStack=[];};
 function currentParent(){return scope;}
 function push(node){currentParent().push(node);last=node;provisionStack=[];if(node.type==='requirement'&&!reqCodes.has(node.code))reqCodes.set(node.code,node);return node;}
 function unit(kind,code,title,page){
    let newLevel=kind==='part'?0:kind==='section'?1:2;
    if(newLevel>0&&!unitPath[newLevel-1])newLevel=unitPath.length;
    if(newLevel===0)unitPath=[];else unitPath=unitPath.slice(0,newLevel);
    if(unitPath[newLevel]?.code===code)return unitPath[newLevel];
    const base=stable+'.'+kind.toUpperCase()+'.'+escId(code||title).toUpperCase();
    const node={type:'unit',id:id(base),kind,code,title:fold(title)||code,page,children:[]};
    const parent=unitPath.at(-1);(parent?parent.children:items).push(node);
    unitPath[newLevel]=node;scope=node.children;reset();doc.stats.units++;return node;
 }
 const isHeader=s=>/S[ÜU]REKL[İI]\s+U[ÇC]U[ŞS]A\s+ELVER[İI]ŞL[İI]L[İI]K\s+Y[ÖO]NET[İI]M[İI]/i.test(s)||/^U[ÇC]U[ŞS]\s+OPERASYONLARINA\s+Y[ÖO]NEL[İI]K\s+USUL/i.test(s);
 function isNoise(s){
    return !s||/^(?:Sayfa\s+)?\d+\s*[\/|]\s*\d+$/i.test(s)||/\.{5,}\s*\d*\s*$/.test(s)||/^SHT[- ](?:OPS|CAM)\s+Rev\.?\s*\d+/i.test(s)
      ||isHeader(s)||/^İçindekiler$/i.test(s)||/^B[ÖO]L[ÜU]M\s+[A-Z]\s*[-–].*\.\.\./i.test(s)||/^[0-9A-Z.-]{4,}\s*\.{6,}/.test(s)
      ||/^(?:EK\s*[-–]?\s*\d+(?:\s*\([^)]*\))?|Part-[-A-Z0-9.]+)\s*$/i.test(s)&&!!rows.some(r=>r.page&&r.page!==page);
 }
 if(kind==='other'){
   doc.items.push({type:'text',text:sourceText,page});doc.rawRows=rows;
   doc.warnings.push('Yapılandırılmayan ek metin olarak korundu; tablo/form/görsellerin aslı kaynak PDF/Word dosyasındadır.');
   return doc;
 }
 if(kind==='external'){
    doc.rawRows=rows;const external=rows.filter(r=>/ayr[ıi]ca d[üu]zenlenmektedir|ayr[ıi] d[üu]zenlenecektir/i.test(r.text)).map(r=>r.text);
    doc.items.push({type:'text',text:external[0]||sourceText,page});doc.warnings.push('Bu ek haricî/ayrıca düzenlenen içeriğe işaret ediyor; sistem eksik metin uydurmaz.');return doc;
 }
 if(kind==='definitions'){
    let definition=null,scopeDef=null;
    for(const row of rows){const s=row.text;if(isNoise(s)||regexAnnex.test(s)||s===title)continue;
      const m=/^(\d{1,3}[a-z]?\))\s*(.*)$/i.exec(s);
      const nested=/^([a-zçğıöşü]{1,3}\))\s*(.*)$/i.exec(s);
      if(m){const label=m[1].slice(0,-1);definition={type:'definition',id:id(stable+'.DEF.'+label),label,marker:m[1],text:m[2],page:row.page||page,provisions:[]};doc.items.push(definition);doc.stats.definitions++;scopeDef=null;continue;}
      if(nested&&definition){scopeDef={type:'provision',id:id(definition.id+'.'+nested[1].slice(0,-1)),label:nested[1].slice(0,-1),marker:nested[1],kind:'clause',text:nested[2],page:row.page||page,children:[]};definition.provisions.push(scopeDef);doc.stats.provisions++;continue;}
      if(scopeDef)appendText(scopeDef,s);else if(definition)appendText(definition,s);
      else if(!/^(?:TANIMLAR|EK-1)$/i.test(s))leadText.push(s);
    }
    if(leadText.length)doc.items.unshift({type:'text',text:leadText.join(' '),page});
    if(!doc.stats.definitions)doc.warnings.push('Tanım numaraları ayrıştırılamadı; özgün metni kontrol edin.');
    return doc;
 }
 if(partFrom)unit('part',partFrom.startsWith('Part-')?partFrom:'Part-'+partFrom,'Part-'+partFrom,page);
 const seenPageHeader=new Set();let inContents=false;
 const tocPages=new Set(), groupedPages=new Map();
 for(const row of rows){if(!row.page)continue;const list=groupedPages.get(row.page)||[];list.push(row.text);groupedPages.set(row.page,list);}
 // Do not depend on a visible “İçindekiler” line: it may have been
 // removed as a running page header by the first-phase source splitter.
 let tocStarted=false;
 const firstPage=Number(rows.find(r=>r.page>0)?.page||page);
 for(const [pg,parts] of groupedPages){
   const dotted=parts.filter(x=>/\.{5,}\s*\d*\s*$/.test(x)).length;
   const early=pg>=firstPage && pg<=firstPage+8;
   const dense=dotted>=5&&dotted/Math.max(1,parts.length)>.35;
   const shortTail=tocStarted&&dotted>=1&&parts.length<=5;
   if(early&&(dense||shortTail)){tocPages.add(pg);tocStarted=true;}
   else if(tocStarted&&pg>firstPage)tocStarted=false;
 }

 const target=(s)=>fold(s).replace(/\s+\(\s*(?:Ek|Değişik|Mülga)\s*:\s*\)/ig,'');
 for(let i=0;i<rows.length;i++){
   const row=rows[i],s=clean(row.text),p=row.page||page;
   if(!s||tocPages.has(row.page))continue;
   if(/^İçindekiler$/i.test(s)){inContents=true;continue;}
   if(inContents){if(/\.{4,}/.test(s))continue;
      if(/^B[ÖO]L[ÜU]M\s+[A-Z].*$/i.test(s)&&!s.includes('...'))inContents=false;
      else if(/^(?:(?:[A-Z]{1,8}\.){2,}[A-Z0-9]+)\s+\S/.test(s))inContents=false;
      else if(/^ALTB[ÖO]L[ÜU]M\s+[A-Z]/i.test(s))inContents=false;
      else continue;
   }
   if(isNoise(s)){if(s===label||regexAnnex.test(s))seenPageHeader.add(p);continue;}
   if(regexAnnex.test(s)||regexAnnexHeader.test(s))continue;
   if(s===title||s===label)continue;
   const nested=regexNested.exec(s);
   // Inner appendices (e.g. EK-2.2 or an EK-1 inside Part-CAO.UAS)
   // are NOT sibling annexes and their tabular codes are not Part rules.
   if(nested && nested[1]!==number && !/\.{4,}/.test(s) &&
      (nested[1].includes('.')||/^EK\s*[-–—]\s*\d{1,2}\s*[-–—]\s*[A-ZÇĞİÖŞÜ]/i.test(s))){
     const nd={type:'subAnnex',id:id(stable+'.SUB'+nested[1]+'.'+p),number:nested[1],title:fold(nested[2]||'İlave ek '+nested[1]),page:p,text:''};
     push(nd);innerAppendix=nd;doc.stats.innerAppendices++;
     doc.warnings.push(nested[1]+' iç eki biçimi korunarak ayrı tutuldu; tablo/form ve olası kodlu hükümler özgün PDF ile kontrol edilmeli.');continue;
   }
   const ug=regexUnit.exec(s);
   // A new Part/section ends the previously collected appendix text.
   if(innerAppendix && ((ug && /\bPart[- ]/i.test(ug[2]))||(/AMC\s+ve\s+GM/i.test(label)&&readGuidance(s))))innerAppendix=null;
   if(innerAppendix){appendText(innerAppendix,s);continue;}
   if(ug&&ug[1]===ug[1].toLocaleUpperCase('tr-TR')&&(!ug[2]||/^[A-ZÇĞİÖŞÜ0-9(]/.test(ug[2]))&&s.length<150){
     if(!/ALT/i.test(s) && /^Part[- ]/i.test(ug[2])){innerAppendix=null;
       const partCode=fold(ug[2]).split(/[\s,;]/)[0];
       if(!unitPath.some(x=>x?.kind==='part'&&x.code.toLowerCase()===partCode.toLowerCase()))unit('part',partCode,partCode,p);
     }
     const typ=/ALT/i.test(s)?'subpart':'section';
     if(unitPath.some(x=>x?.kind===typ&&x.code===ug[1]))continue;
     unit(typ,ug[1],ug[2]||ug[1],p);continue;}
   const part=/^PART[- ]([A-Z0-9.]+)\b\s*(.*)$/i.exec(s);
   if(part && (!part[2] || (/^[A-ZÇĞİÖŞÜ0-9 .-]{0,55}$/.test(part[2]) && !/[;,:]$/.test(s)))){innerAppendix=null;if(!unitPath.length||unitPath[0].code!=='Part-'+part[1])unit('part','Part-'+part[1],part[2]||'Part-'+part[1],p);continue;}
   const guideOnly=/AMC\s+ve\s+GM/i.test(label);
   const gm=guideOnly?readGuidance(s):regexGuidance.exec(s);
   if(gm){const code=fold(gm[1]),kt=/^AMC/i.test(code)?'AMC':/^GM/i.test(code)?'GM':'CS';const targetCode=gm.targets?.[0]?.split('(')[0]||code.replace(/^(AMC|GM|CS)\s*\d*\s+/i,'').split(/[\s(]/)[0];
     const belongs=guideOnly||!allowedFamilies.length||allowedFamilies.some(x=>canonicalCode(targetCode).startsWith(x));
     if(belongs&&isHeadingTail(gm[2])){push({type:'guidance',id:id(stable+'.'+escId(code)),code,kind:kt,targetCode,targets:gm.targets||[targetCode],title:fold(gm[2]),text:'',page:p,provisions:[],legalEffect:'undetermined'});doc.stats.guidance++;continue;}
     doc.stats.ignoredReferences++;appendText(provisionStack.at(-1)||last,s);continue;
   }
   const em=regexExplicit.exec(s);
   // "M.A.201 (e)(2) maddesine" is a reference, NOT the start of a new (e) provision.
   if(em && reqCodes.has(em[1]) && /^\s*(?:\(\d+\)\s*(?:maddesin|bendi)|(?:ve|ile|maddesine|maddesinde|bendine|bendinde)\b)/i.test(em[3]||'')){
     // An explicit "M.A.201 (e)(2) maddesine..." citation belongs to the
     // current legal paragraph. Never generate a second M.A.201 requirement.
     appendText(provisionStack.at(-1)||last, s);continue;
   }
   if(em && !/^\s*(?:\(\d+\)\s*(?:maddesin|bendi)|(?:ve|ile|maddesine|maddesinde|bendine|bendinde)\b)/i.test(em[3]||'') && reqCodes.has(em[1])){
     const target=reqCodes.get(em[1]);
     const pp={type:'provision',id:id(target.id+'.'+em[2]),label:em[2],marker:'('+em[2]+')',kind:'clause',title:'',text:fold(em[3]),page:p,children:[]};target.provisions.push(pp);last=target;provisionStack=[pp];doc.stats.provisions++;continue;
   }
   const rm=regexRequirement.exec(s);
   if(rm && !guideOnly && !/^\d+\./.test(s)){
     const code=fold(rm[1]);
     const belongs=!allowedFamilies.length||allowedFamilies.some(x=>canonicalCode(code).startsWith(x));
     const plausible=isHeadingTail(rm[2]);
     if(!belongs||!plausible){
       if(!belongs&&plausible){const family=canonicalCode(code).split('.')[0]+'.';if(!foreignCandidates.has(family))foreignCandidates.set(family,new Set());foreignCandidates.get(family).add(canonicalCode(code));}
       // A code in a table, an example or a cross-Part reference stays text,
       // never a fabricated independent legal requirement.
       doc.stats.ignoredReferences++;
       appendText(provisionStack.at(-1)||last,s);
       continue;
     }
     if(reqCodes.has(code)){
       // PDF header repetitions and references can begin with an already
       // defined code. Preserve text in current context, but do not fabricate
       // duplicate independent legal rules with the same identity.
       appendText(provisionStack.at(-1)||last||reqCodes.get(code),s);
       if(!duplicateWarned.has(code)){
         doc.warnings.push(code+' tekrar görüldü; tek hüküm kimliği korunarak metin eklendi. Kaynakta farklı hüküm olup olmadığını doğrulayın.');
         duplicateWarned.add(code);
       }
       continue;
     }
     push({type:'requirement',id:id(stable+'.'+escId(code)),code,title:fold(rm[2]),text:'',page:p,provisions:[],legalEffect:'undetermined'});
     doc.stats.requirements++;continue;
   }
   const pm=regexProvision.exec(s);
   if(pm&&last&&['requirement','guidance','provision'].includes(last.type)){
     const label=pm[2]||pm[3]||'',isPar=!!pm[2];const mark=pm[1];
     const numeric=/^\d/.test(label),roman=/^(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)$/i.test(label);
     // Identical tier markers are siblings: (a), (b); 1), 2); a), b).
     // Do not increase nesting just because a previous point exists.
     let level=0;
     if(numeric){level=provisionStack.length && /^[a-zçğıöşü]/i.test(provisionStack[0]?.label||'')?1:0;}
     else if(!isPar && roman && provisionStack.some(p=>/^\d/.test(p.label||''))){level=2;}
     else if(!isPar && label==='a' && provisionStack.some(p=>/^\d/.test(p.label||''))){level=2;}
     else if(!isPar && provisionStack.length>2 && /^[a-zçğıöşü]/i.test(provisionStack[2]?.label||'')){level=2;}
     const arr=provisionStack.slice(0,level);const parent=arr[level-1]||last;
     const pp={type:'provision',id:id(parent.id+'.'+label),label,marker:mark,kind:typeof label==='string'&&/\d/.test(label)?'point':'clause',text:fold(pm[4]),page:p,children:[]};
     (parent.type==='provision'?parent.children:parent.provisions).push(pp);provisionStack=arr;provisionStack[level]=pp;doc.stats.provisions++;continue;
   }
   if(last){if(last.type==='subAnnex')appendText(last,s);else if(provisionStack.length)appendText(provisionStack.at(-1),s);else appendText(last,s);}
   else if(s.length<150&&/^[A-ZÇĞİÖŞÜ\s-]{5,}$/.test(s)&&!items.length)leadText.push(s);
   else if(s.length>15&&!/\.{3,}/.test(s))leadText.push(s);
 }
 if(leadText.length){doc.items.unshift({type:'text',text:leadText.join('\n'),page});doc.warnings.push('Bölüm başlığından önceki metin ayrıca korundu ve kontrol edilmeli.');}
 if(doc.stats.ignoredReferences)doc.warnings.push(doc.stats.ignoredReferences+' kodlu atıf/tablo satırı bağımsız hüküm olarak kaydedilmedi. Kaynak metin korunmuştur.');
 // Independent preflight over the ORIGINAL rows, even if an inner appendix
 // contains most of the text. A missed sibling annex boundary must never be
 // hidden merely because an appendix parser was retaining lines as raw text.
 const rawForeign=new Map();
 for(const row of rows){
   const m=regexRequirement.exec(row.text);
   if(!m || /\.{5,}/.test(row.text) || !isHeadingTail(m[2]))continue;
   const code=canonicalCode(m[1]);
   if(allowedFamilies.some(x=>code.startsWith(x)))continue;
   const family=code.split('.')[0]+'.';
   if(!rawForeign.has(family))rawForeign.set(family,new Set());
   rawForeign.get(family).add(code);
 }
 // A few references to other Parts are normal. Seven independently worded,
 // distinct foreign codes strongly suggest an omitted structural EK heading.
 for(const [family,codes] of rawForeign)if(allowedFamilies.length&&codes.size>=7)
   critical.push('EK-'+number+' içinde '+family+' ailesinden '+codes.size+' farklı kodlu başlık belirlendi; ek sınırı eksik/yanlış olabilir. PDF sayfalarını kontrol edin ve yeniden ayrıştırın.');
 if(doc.stats.requirements===0&&doc.stats.guidance===0){doc.warnings.push('Kodlu gereklilik tanınmadı; ek için kaynağı karşılaştırın.');if(!doc.items.some(n=>n.type==='text'))doc.items.push({type:'text',text:sourceText,page});}
 return doc;
}
function parseAnnexes(items,code){return (items||[]).map(a=>parseAnnex(a.rows||a,{...a,code}));}
function enhanceXml(xml,annexes,code){
 const d=new DOMParser().parseFromString(xml,'application/xml');if(d.querySelector('parsererror'))throw Error('Mevzuat XML biçimi bozuk.');
 const r=d.documentElement;r.setAttribute('schemaVersion','2.2');
 // Existing v2.0 annexes are replaced only for the new import being generated.
 for(const a of Array.from(r.children).filter(n=>n.localName==='annexes'))r.removeChild(a);
 const el=(tag,attrs={})=>{const x=d.createElementNS(NS,'tr:'+tag);for(const [k,v] of Object.entries(attrs))if(v!==null&&v!==undefined&&v!=='')x.setAttribute(k,String(v));return x;};
 const addText=(p,t)=>{const x=el('text');x.textContent=String(t||'');p.appendChild(x);return x;};
 const mk=(p,node)=>{
   if(node.type==='text'){addText(p,node.text);return;}
   if(node.type==='unit'){
     const x=el('unit',{id:node.id,kind:node.kind,code:node.code,title:node.title||node.code,sourcePage:node.page||''});p.appendChild(x);
     for(const ch of node.children||[])mk(x,ch);if(!x.children.length)addText(x,'Bu bölümün içeriği kaynaktan kontrol edilmelidir.');return;
   }
   if(node.type==='subAnnex'){
     const x=el('subAnnex',{id:node.id,number:node.number,kind:'other',originalLabel:'EK-'+node.number,sourcePage:node.page||''});p.appendChild(x);const title=el('title');title.textContent=node.title||'İlave ek';x.appendChild(title);addText(x,node.text||'İç ek kaynağı kontrol edilecektir.');return;
   }
   if(node.type==='requirement'||node.type==='guidance'){
     const attrs={id:node.id,code:node.code,title:node.title||'',sourcePage:node.page||'',legalEffect:node.legalEffect||'undetermined'};
     if(node.type==='requirement')attrs.kind='national-technical';else{attrs.kind=node.kind;attrs.targetCode=node.targetCode||'';}
     const x=el(node.type,attrs);p.appendChild(x);if(node.text)addText(x,node.text);for(const sub of node.provisions||[])mk(x,sub);
     if(node.type==='guidance')for(const target of [...new Set(node.targets||[])])if(target)x.appendChild(el('targetRef',{code:target}));
     return;
   }
   if(node.type==='provision'){
     const x=el('provision',{id:node.id,label:node.label,marker:node.marker,kind:node.kind||'clause',sourcePage:node.page||''});p.appendChild(x);if(node.text)addText(x,node.text);for(const sub of node.children||[])mk(x,sub);if(!x.children.length)addText(x,'');return;
   }
   if(node.type==='definition'){
     const x=el('definition',{id:node.id,label:node.label,marker:node.marker,term:node.term||'',sourcePage:node.page||''});p.appendChild(x);if(node.text)addText(x,node.text);for(const sub of node.provisions||[])mk(x,sub);if(!x.children.length)addText(x,'');return;
   }
 };
 if(annexes?.length){const node=el('annexes');r.appendChild(node);for(const a of annexes){
   const x=el('annex',{id:escId('TR.'+code+'.EK'+a.number),number:a.number,code:a.code||'',originalLabel:a.originalLabel||'EK-'+a.number,kind:a.kind||'text',legalEffect:a.legalEffect||'undetermined',sourcePage:a.page||'',sourcePageEnd:a.pageEnd||'',revisionMarker:a.revision?a.originalLabel.match(/^\([^)]*\)/)?.[0]:''});node.appendChild(x);
   const title=el('title');title.textContent=a.title||'Ek '+a.number;x.appendChild(title);
   if(a.kind==='external'){
      addText(x,a.sourceText);
      const url=a.sourceText.match(/https?:\/\/[^\s<>]+/)?.[0];
      x.appendChild(el('resource',{name:a.title,state:url?'external-url':'externally-published-unresolved',url:url||'',archived:'false'}));
   }
   else if(a.items.some(i=>['unit','requirement','guidance','definition'].includes(i.type))){const tb=el('technicalBody');x.appendChild(tb);for(const item of a.items)mk(tb,item);}
   else {
      const raw=a.rawRows||[], list=raw.filter(r=>/^(?:\d{1,3}|[a-zçğıöşü])\)\s+/.test(r.text));
      if(raw.length&&list.length>=2&&raw.some(r=>/^\d{1,3}\)\s+/.test(r.text))){
        let rootList=null,entry=null,nested=null,childEntry=null,seq=0;
        const addEntry=(parent,marker,text,row)=>{const en=el('entry',{id:escId(x.getAttribute('id')+'.L'+(++seq)),marker,label:marker.slice(0,-1),sourcePage:row.page||''});parent.append(en);addText(en,text);return en;};
        for(const row of raw){const t=row.text;if(t===a.originalLabel||t===a.title||/^(?:Sayfa\s+)?\d+\s*[\/|]\s*\d+$/i.test(t))continue;
          const m=/^(\d{1,3}|[a-zçğıöşü])\)\s+(.*)$/.exec(t);
          if(m&&/^\d+$/.test(m[1])){if(!rootList){rootList=el('numberedList',{id:escId(x.getAttribute('id')+'.LIST')});x.append(rootList);}entry=addEntry(rootList,m[1]+')',m[2],row);nested=childEntry=null;}
          else if(m&&entry){if(!nested){nested=el('numberedList',{id:escId(x.getAttribute('id')+'.LIST'+(++seq))});entry.append(nested);}childEntry=addEntry(nested,m[1]+')',m[2],row);}
          else if(childEntry||entry){const last=(childEntry||entry).lastElementChild;if(last?.localName==='text')last.textContent+='\n'+t;else addText(childEntry||entry,t);}
          else addText(x,t);
        }
        if(!rootList)addText(x,a.sourceText);
      } else addText(x,a.sourceText||a.items.map(i=>i.text).filter(Boolean).join('\n')||'');
   }
   if(a.tables?.length){
     const merged=[];for(const t of a.tables){const prev=merged.at(-1);if(prev&&t.page===prev.end+1&&t.columns===prev.columns&&t.xs.every((v,i)=>Math.abs(v-prev.xs[i])<18)&&prev.bbox[1]<150&&t.bbox[3]>650){prev.end=t.page;prev.bbox=t.bbox;prev.rows.push(...t.rows.map(r=>({page:t.page,cells:r})));}else merged.push({...t,end:t.page,rows:t.rows.map(r=>({page:t.page,cells:r}))});}
     for(const [i,t] of merged.entries()){
       const table=el('table',{id:escId(x.getAttribute('id')+'.T'+(i+1)),columnCount:t.columns,sourcePage:t.page,sourcePageEnd:t.end,continued:t.end>t.page?'true':'false'});x.append(table);
       for(const r of t.rows){const row=el('row',{sourcePage:r.page});table.append(row);for(const c of r.cells){const cell=el('cell',{column:c.column,colSpan:c.colSpan,rowSpan:c.rowSpan,sourcePage:r.page});cell.textContent=c.text;row.append(cell);}}
     }
   }
 }}
 const serialized=new XMLSerializer().serializeToString(d);
 return /^\s*<\?xml\b/i.test(serialized)?serialized:'<?xml version="1.0" encoding="utf-8"?>\n'+serialized;
}
root.EasaTrAnnexes={splitSource,parseAnnex,parseAnnexes,enhanceXml,allowedCodeFamilies,version:'3.13.0'};
if(typeof module!=='undefined'&&module.exports)module.exports=root.EasaTrAnnexes;
})(typeof window!=='undefined'?window:globalThis);
