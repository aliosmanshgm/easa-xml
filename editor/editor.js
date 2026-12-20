'use strict';
/* Prototype runs locally. The authoritative v2.2 XSD/semantic validator is offline.
   It never accesses Firebase, Drive, the network, or the original source file. */
const NS='urn:eyuik:legislation:tr:v1', $=id=>document.getElementById(id), ser=new XMLSerializer();
let pdfDoc=null,pdfFile=null,pdfGeneration=0,pdfRender=null;let doc=null, selected=null, fileName='', pdfUrl='', undo=[], redo=[], openNodes=new Set(), counter=0, original='', dialogHandler=null;
const byLocal=(n,t)=>Array.from(n?.children||[]).filter(c=>c.localName===t&&c.namespaceURI===NS);
const direct=(n,t)=>byLocal(n,t)[0];
const elt=(t,a={},text)=>{const n=doc.createElementNS(NS,'tr:'+t);for(const [k,v] of Object.entries(a))if(v!==null&&v!=='')n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n;};
const names={legislation:'Mevzuat',metadata:'Üst bilgiler',book:'Kitap',part:'Kısım',chapter:'Bölüm',article:'Madde',paragraph:'Fıkra',item:'Bent / alt bent',annexes:'Ekler',annex:'Ek',subAnnex:'İç ek',technicalBody:'Teknik gövde',unit:'Teknik bölüm',requirement:'Teknik gereklilik',guidance:'AMC / GM / CS',definition:'Tanım',provision:'Alt hüküm',numberedList:'Numaralı liste',entry:'Liste öğesi',table:'Tablo',row:'Satır',cell:'Hücre',resource:'Kaynak',resourceReference:'Haricî kaynak atfı',sourceBlock:'Kaynak blok',sourceSpan:'Kaynak konumu',reviewMetadata:'İnceleme metadatası',structureChange:'Yapısal işlem',targetRef:'Hedef atfı',amendmentAnnotation:'Değişiklik işareti',legalTemporalEvent:'Tarih / süre',text:'Metin',title:'Başlık',references:'Atıflar',reference:'Atıf',footnote:'Dipnot',segment:'Maddesiz bölüm'};
const allowed={legislation:['book','part','chapter','article','segment'],book:['part','chapter','article'],part:['chapter','article'],chapter:['article','segment'],article:['paragraph','amendment'],paragraph:['item','numberedList','table','resource'],item:['item','numberedList','table','resource'],annexes:['annex'],annex:['text','table','resource','technicalBody','subAnnex','numberedList','form'],subAnnex:['text','table','resource','technicalBody','subAnnex','numberedList','form'],technicalBody:['unit','requirement','guidance','definition','text','subAnnex','table','resource','numberedList','form'],unit:['unit','requirement','guidance','definition','text','subAnnex','table','resource','numberedList','form'],requirement:['text','provision','table','resource','numberedList','subAnnex','form'],guidance:['text','provision','table','resource','numberedList','subAnnex','targetRef'],definition:['text','provision','table','resource','numberedList','subAnnex'],provision:['text','provision','table','resource','numberedList','subAnnex'],numberedList:['entry'],entry:['text','numberedList','table','resource','references'],table:['row','footnote'],row:['cell']};
const repeatText=new Set(['annex','subAnnex','technicalBody','unit','requirement','guidance','definition','provision','entry']);
const setLabel=(n,t)=>n.textContent=t;
function label(n){
 const t=n.localName, a=x=>n.getAttribute(x)||'', text=(direct(n,'title')?.textContent||a('title')||a('heading')||'').trim();
 if(t==='article')return (a('kind')==='gecici'?'GEÇİCİ MADDE':a('kind')==='ek'?'EK MADDE':'MADDE')+' '+a('number')+(text?' — '+text:'');
 if(t==='annex'||t==='subAnnex')return (t==='annex'?'EK-':'İç EK-')+a('number')+(text?' — '+text:'');
 if(t==='paragraph')return a('number')?'Fıkra ('+a('number')+')':'Numarasız fıkra';
 if(t==='item')return (a('label')||a('number'))+')';
 if(t==='entry'||t==='provision')return a('marker')+' '+(text||'');
 if(['book','part','chapter'].includes(t))return a('ordinal')+' '+names[t].toLocaleUpperCase('tr')+' — '+a('title');
 if(['requirement','guidance','unit','definition'].includes(t))return (a('code')||a('marker')||names[t])+' '+(text||a('term'));
 if(t==='legislation')return a('code')+' — '+(direct(direct(n,'metadata'),'title')?.textContent||'');
 if(t==='table')return 'Tablo '+a('caption');
 if(t==='resource'||t==='resourceReference')return (names[t]||t)+' '+(a('name')||a('file')||a('url'));
 if(t==='targetRef')return 'Hedef '+a('code');
 if(!n.children.length&&n.textContent.trim())return (names[t]||t)+': '+n.textContent.trim().slice(0,90);
 return (names[t]||t)+(text?' — '+text:'');
}
function path(n){const p=[];for(let c=n;c&&c!==doc.documentElement;c=c.parentElement)p.unshift(Array.from(c.parentElement.children).indexOf(c));return p.join('/');}
function locate(p){let n=doc.documentElement;if(p==='')return n;for(const k of p.split('/')){n=n?.children[+k];if(!n)return null;}return n;}
function key(n){return n.getAttribute('id')||'path:'+path(n);}
function lookup(k){if(k.startsWith('path:'))return locate(k.slice(5));return Array.from(doc.getElementsByTagNameNS(NS,'*')).find(n=>n.getAttribute('id')===k)||null;}
function nextId(prefix){let id;do{id='TR.EDITOR.'+prefix+'.'+Date.now().toString(36)+'.'+(++counter);}while(lookup(id));return id;}
function parse(text){if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('DTD/ENTITY içeren XML dosyası açılamaz.');const d=new DOMParser().parseFromString(text,'application/xml');if(d.querySelector('parsererror')||d.documentElement.namespaceURI!==NS||d.documentElement.localName!=='legislation')throw Error('TR mevzuatı XML biçimi geçersiz.');if(!['2.1','2.2'].includes(d.documentElement.getAttribute('schemaVersion')))throw Error('Bu önizleme yalnız v2.1 ve v2.2 işlenmiş XML üzerinde çalışır; eski kayıtları otomatik dönüştürmez.');return d;}
function snapshot(){return {xml:ser.serializeToString(doc),selected:selected?key(selected):'',open:[...openNodes]};}
function restore(s){doc=parse(s.xml);selected=lookup(s.selected)||doc.documentElement;openNodes=new Set(s.open);render();}
function note(action,n,message,extra={}){
 let meta=direct(doc.documentElement,'reviewMetadata');if(!meta){meta=elt('reviewMetadata',{reviewStatus:'draft'});doc.documentElement.append(meta);}
 meta.setAttribute('reviewStatus','draft');
 const a={id:nextId('CHANGE'),action,time:new Date().toISOString(),...extra};
 const id=n?.getAttribute('id');if(id&&lookup(id))a.nodeRef=id;
 meta.append(elt('structureChange',a,message));
}
function mutate(action,fn,message,extra={}){
 const before=snapshot();try{fn();doc.documentElement.setAttribute('schemaVersion','2.2');note(action,selected,message,extra);undo.push(before);if(undo.length>35)undo.shift();redo=[];render();notice('Taslak değiştirildi. Özgün dosya korunuyor; tam doğrulama yapmadan yayımlamayın.');}
 catch(err){restore(before);notice(err.message,true);}
}
function notice(msg,bad=false){$('notice').textContent=msg;$('notice').classList.toggle('danger',bad);}
function visibleChildren(n){return Array.from(n.children).filter(x=>x.namespaceURI===NS);}
function renderTree(){
 const tree=$('tree');tree.replaceChildren();if(!doc)return;
 const term=$('search').value.trim().toLocaleLowerCase('tr');let shown=0, truncated=false;
 function matches(n){return (label(n)+' '+n.localName+' '+(n.getAttribute('id')||'')).toLocaleLowerCase('tr').includes(term);}
 function visit(n,depth,force=false){
  if(shown>=900){truncated=true;return;}
  const children=visibleChildren(n);
  if(term&&!force&&!matches(n)){const hit=children.some(ch=>matches(ch)||Array.from(ch.getElementsByTagNameNS(NS,'*')).some(matches));if(!hit)return;}
  const line=document.createElement('div');line.className='tree-line'+(['metadata','reviewMetadata','structureChange'].includes(n.localName)?' is-meta':'');line.style.setProperty('--depth',Math.min(depth,12));
  const toggle=document.createElement('button');toggle.className='tree-toggle';toggle.type='button';toggle.textContent=children.length?(openNodes.has(key(n))||term?'▾':'▸'):'·';toggle.disabled=!children.length;toggle.setAttribute('aria-label','Alt düğümleri aç/kapat');
  toggle.onclick=()=>{const k=key(n);openNodes.has(k)?openNodes.delete(k):openNodes.add(k);renderTree();};
  const btn=document.createElement('button');btn.className='tree-node'+(n===selected?' active':'');btn.textContent=label(n);btn.title=label(n);btn.type='button';btn.setAttribute('role','treeitem');btn.setAttribute('aria-selected',String(n===selected));btn.onclick=()=>{if($('properties').dataset.dirty==='true'&&!confirm('Kaydedilmemiş düğüm alanlarından vazgeçilsin mi?'))return;selected=n;renderTree();renderProperties();};
  line.append(toggle,btn);tree.append(line);shown++;
  if(children.length&&(term||openNodes.has(key(n))))children.forEach(ch=>visit(ch,depth+1,force||!!term&&matches(n)));
 }
 visit(doc.documentElement,0);if(truncated){const p=document.createElement('p');p.className='empty';p.textContent='İlk 900 eşleşme gösterildi. Arama yaparak belirli hükme ulaşın.';tree.append(p);}
}
const editableAttrs={
 annex:['number','kind','code','originalLabel','legalEffect','sourcePage','sourcePageEnd','status','revisionDate','revisionMarker','amendmentReference'],
 subAnnex:['number','kind','code','originalLabel','legalEffect','sourcePage','sourcePageEnd'],
 article:['number','kind','heading','sourcePage','sourcePageEnd','status','revisionDate','revisionMarker','amendmentReference'],
 paragraph:['number','sourcePages','sourcePage','sourcePageEnd','status'],
 item:['label','number','level','sourcePages','status'],
 unit:['kind','code','title','sourcePage','sourcePageEnd'],
 requirement:['code','title','kind','legalEffect','sourcePage','sourcePageEnd','status','revisionDate','revisionMarker','amendmentReference'],
 guidance:['code','kind','title','targetCode','legalEffect','sourcePage','sourcePageEnd','status','revisionDate','revisionMarker','amendmentReference'],
 definition:['label','marker','term','sourcePage','status'],
 provision:['label','marker','kind','title','sourcePage','sourcePageEnd','status'],
 entry:['marker','label','sourcePage','sourcePageEnd','status'],
 book:['number','ordinal','title','sourcePage'],part:['number','ordinal','title','sourcePage'],chapter:['number','ordinal','title','sourcePage'],
 table:['caption','columnCount','sourcePage','sourcePageEnd','continued'],
 row:['role','sourcePage','sourcePageEnd'],cell:['column','rowSpan','colSpan','role','sourcePage','sourcePageEnd'],
 resource:['state','name','file','url','accessDate','archived'],
 targetRef:['code','targetDocument','relation','rawText'],sourceBlock:['role','note'],
 sourceSpan:['nodeRef','page','pageEnd','lineStart','lineEnd','x','y','width','height'],
 resourceReference:['name','state','file','url','scopeRef','accessDate','archived'],
 legalTemporalEvent:['scopeRef','kind','reviewStatus','date','dateExpression','recurrence','trigger','relatedInstrument'],amendmentAnnotation:['scopeRef','action','revisionDate','effectiveDate','reference'],
};
const turkishAttr={number:'Numara',heading:'Madde başlığı',title:'Başlık',code:'Kod',kind:'Tür',label:'Etiket',marker:'Özgün numaralandırma',sourcePage:'Başlangıç PDF sayfası',sourcePageEnd:'Bitiş PDF sayfası',sourcePages:'Kaynak sayfalar',originalLabel:'Özgün başlık',status:'Hüküm durumu',legalEffect:'Hukuki etki (öneri)',rowSpan:'Satır birleşimi',colSpan:'Sütun birleşimi',column:'Başlangıç sütunu',columnCount:'Sütun sayısı',revisionDate:'Revizyon tarihi',revisionMarker:'Revizyon işareti',amendmentReference:'Değişiklik referansı',targetCode:'Eski tekil hedef',scopeRef:'Kapsam düğümü kimliği'};
function makeField(label,value,attrs={}){const w=document.createElement('label');w.className='field'+(attrs.wide?' wide':'');const span=document.createElement('span');span.textContent=label;w.append(span);let i;if(attrs.options){i=document.createElement('select');attrs.options.forEach(x=>{const o=document.createElement('option');o.value=x.value??x;o.textContent=x.label??x;i.append(o);});i.value=value;}else{i=document.createElement(attrs.textarea?'textarea':'input');if(!attrs.textarea)i.type=attrs.type||'text';i.value=value??'';}if(attrs.readonly)i.readOnly=true;if(attrs.id)i.id=attrs.id;w.append(i);return [w,i];}
function ownPage(n){const a=n?.getAttribute('sourcePage')||n?.getAttribute('sourcePages')?.split(',')[0]||n?.getAttribute('page');return Number(a)>0?Number(a):0;}
function pageOf(n){for(let p=n;p&&p.namespaceURI===NS;p=p.parentElement){if(ownPage(p))return ownPage(p);}return 0;}
function renderProperties(){
 const p=$('properties');p.dataset.dirty='false';p.replaceChildren();if(!selected)return;
 $('kindLabel').textContent=names[selected.localName]||selected.localName;
 $('actions').hidden=['metadata','reviewMetadata','structureChange'].includes(selected.localName);
 const n=selected,g=document.createElement('div');g.className='prop-grid';const id=n.getAttribute('id');
 const [iw]=makeField('Kalıcı XML kimliği',id||'—',{readonly:true,wide:true});g.append(iw);
 const fields={};for(const a of editableAttrs[n.localName]||[]){const [w,i]=makeField(turkishAttr[a]||a,n.getAttribute(a)||'',{wide:['heading','title','originalLabel','amendmentReference','url','revisionMarker','name','caption'].includes(a),type:['revisionDate','date','effectiveDate','accessDate'].includes(a)?'date':'text'});g.append(w);fields[a]=i;}
 const ownText=(!n.children.length&&!['resource','resourceReference','targetRef','sourceSpan','structureChange'].includes(n.localName));
 let textarea=null;
 if(ownText){const [w,i]=makeField('Özgün metin',n.textContent,{textarea:true,wide:true});g.append(w);textarea=i;}
 p.append(g);g.addEventListener('input',()=>{p.dataset.dirty='true';});
 if(Object.keys(fields).length||textarea){const save=document.createElement('button');save.className='primary';save.textContent='Düğümü kaydet';save.onclick=()=>{const changed=Object.entries(fields).some(([a,i])=>i.value!==(n.getAttribute(a)||''))||textarea&&textarea.value!==n.textContent;if(!changed){p.dataset.dirty='false';return notice('Değişiklik yapılmadı.');}mutate('edit',()=>{for(const [a,i] of Object.entries(fields)){if(i.value==='')n.removeAttribute(a);else n.setAttribute(a,i.value);}if(textarea)n.textContent=textarea.value;},label(n)+' alanları / metni güncellendi.');};p.append(save);}
 const sourcePage=pageOf(n);$('selectedPage').disabled=!sourcePage||!pdfUrl;$('selectedPage').textContent=ownPage(n)?'Seçili hükmün sayfası':'Üst düğümün sayfası';
 $('currentText').textContent=n.textContent.trim().slice(0,15000)||'Metin yok.';
 setButtons();
}
function canContain(parent,t){if(!parent||!allowed[parent.localName]?.includes(t))return false;if(t==='item'&&parent.localName==='item'&&parent.getAttribute('level')!=='bent')return false;return true;}
function place(parent,n){const t=n.localName;const tail=Array.from(parent.children).find(c=>['references','correspondence','closing','reviewMetadata','annexes','footnote','explanation'].includes(c.localName)&&c!==n&&c.localName!==t);if(t==='footnote')parent.append(n);else if(tail)parent.insertBefore(n,tail);else parent.append(n);}
function ancestor(a,b){for(let p=b;p;p=p.parentElement)if(p===a)return true;return false;}
function canPlace(p,n){if(!canContain(p,n.localName))return false;if(n.localName==='item')return n.getAttribute('level')==='bent'?p.localName==='paragraph':n.getAttribute('level')==='alt-bent'&&p.localName==='item'&&p.getAttribute('level')==='bent';return true;}
function candidates(n){return Array.from(doc.getElementsByTagNameNS(NS,'*')).filter(p=>p!==n.parentElement&&!ancestor(n,p)&&canPlace(p,n));}
function hasReferences(n){const id=n?.getAttribute('id');return id&&Array.from(doc.getElementsByTagNameNS(NS,'*')).some(x=>x!==n&&Array.from(x.attributes).some(a=>a.name!=='id'&&['nodeRef','scopeRef','ref','toParentRef','sourceSpanRef','spanRef','articleRef'].includes(a.name)&&a.value===id));}
function setButtons(){
 const n=selected,p=n.parentElement,t=n.localName,prev=n.previousElementSibling,next=n.nextElementSibling;
 const safeAdjacent=x=>x&&canPlace(p,n)&&canPlace(p,x)&& (x.localName===t||repeatText.has(p.localName));
 $('up').disabled=!safeAdjacent(prev);$('down').disabled=!safeAdjacent(next);$('move').disabled=!canContain(p,t)||['title','metadata','reviewMetadata','annexes'].includes(t);
 $('splitText').disabled=t!=='text'||n.children.length>0||!repeatText.has(p?.localName)||!n.textContent.trim();
 $('mergeText').disabled=t!=='text'||next?.localName!=='text'||n.children.length>0||next.children.length>0||hasReferences(next);
 $('splitAnnex').disabled=!(p?.localName==='annex'&&canContain(p,t)||p?.localName==='technicalBody'&&p.parentElement?.localName==='annex'&&canContain(p,t));
 $('mergeAnnex').disabled=t!=='annex'||next?.localName!=='annex'||hasReferences(next);
 $('addText').disabled=!repeatText.has(t);$('addBody').disabled=!['annex','subAnnex'].includes(t);
 $('reclassify').disabled=!['requirement','guidance'].includes(t);$('exclude').disabled=t!=='text'||n.children.length>0||hasReferences(n);
}
function renderLog(){const items=direct(doc.documentElement,'reviewMetadata')?byLocal(direct(doc.documentElement,'reviewMetadata'),'structureChange'):[];$('log').replaceChildren();$('logCount').textContent=items.length+' işlem';for(const c of items.slice(-100).reverse()){const li=document.createElement('li');li.textContent=c.getAttribute('action')+' · '+c.textContent;$('log').append(li);}if(!items.length){const li=document.createElement('li');li.className='muted';li.textContent='Henüz değişiklik yapılmadı.';$('log').append(li);}}
function render(){renderTree();renderProperties();renderLog();$('fileStatus').textContent=fileName+' · '+doc.documentElement.getAttribute('schemaVersion')+' · '+(undo.length?'Düzenlenen taslak':'Açılan XML');$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;['download','check','newAnnex'].forEach(x=>$(x).disabled=false);$('validation').hidden=true;}
function showDialog(title,fields,fn){$('dialogTitle').textContent=title;$('dialogFields').replaceChildren();const entries={};for(const [name,caption,value,attrs] of fields){const [w,i]=makeField(caption,value,attrs);$('dialogFields').append(w);entries[name]=i;}$('dialogError').textContent='';dialogHandler=()=>fn(Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,v.value])));$('dialog').showModal();}
$('dialogForm').onsubmit=e=>{e.preventDefault();try{dialogHandler();$('dialog').close();}catch(err){$('dialogError').textContent=err.message;}};$('dialogCancel').onclick=()=>$('dialog').close();
function annexInfo(title,fn){showDialog(title,[['number','Yeni ek numarası',''],['title','Yeni ek başlığı',''],['kind','Ek türü','mixed',{options:['mixed','technical','definitions','table','form','external','resource','other']}]],v=>{if(!v.number.trim()||!v.title.trim())throw Error('Numara ve başlık girin.');if(byLocal(direct(doc.documentElement,'annexes'),'annex').some(a=>a.getAttribute('number')===v.number.trim()))throw Error('Bu ek numarası zaten mevcut.');fn(v);});}
function makeAnnex(v){const a=elt('annex',{id:nextId('EK'),number:v.number.trim(),kind:v.kind,originalLabel:'EK-'+v.number.trim(),legalEffect:'undetermined'});a.append(elt('title',{},v.title.trim()));return a;}
$('xmlFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>40*1024*1024)throw Error('Önizleme için XML en fazla 40 MB olmalıdır.');if(doc&&undo.length&&!confirm('Mevcut taslak değişiklikleri henüz kaydedilmemiş olabilir. Yeni XML açmak istiyor musunuz?'))return;const text=await file.text();const loaded=parse(text);doc=loaded;original=text;fileName=file.name;undo=[];redo=[];selected=doc.documentElement;openNodes=new Set([key(selected),...Array.from(selected.children).filter(n=>['chapter','annexes'].includes(n.localName)).map(key)]);render();notice('XML yerel olarak açıldı. Kalıcı kimlikler korunur, değişiklikler yeni 2.2 taslağına kaydedilir.');}catch(err){notice(err.message,true);}finally{e.target.value='';}};
$('pdfFile').onchange=e=>{const f=e.target.files[0];if(!f)return;if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(f);pdfFile=f;pdfDoc=null;$('pdfName').textContent=f.name;$('pdf').hidden=false;showPDF(pageOf(selected)||1);if(selected)renderProperties();};
async function showPDF(page){
 if(!pdfUrl||!pdfFile){notice('Önce kaynak PDF dosyasını seçin.',true);return;}
 const gen=++pdfGeneration;const canvas=$('pdfCanvas');$('pdfPage').value=page;
 try{
  const lib=await import('../src/vendor/pdfjs/pdf.min.mjs');
  const base=new URL('../src/vendor/pdfjs/',location.href);lib.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',base).href;
  if(!pdfDoc){const f=pdfFile;const next=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()).slice(),isEvalSupported:false,cMapUrl:new URL('cmaps/',base).href,cMapPacked:true,standardFontDataUrl:new URL('standard_fonts/',base).href,wasmUrl:new URL('wasm/',base).href}).promise;if(f!==pdfFile){await next.destroy();return;}pdfDoc=next;}
  if(gen!==pdfGeneration)return;
  page=Math.max(1,Math.min(pdfDoc.numPages,page));$('pdfPage').value=page;$('pdfPage').max=pdfDoc.numPages;
  const pdfPage=await pdfDoc.getPage(page);if(gen!==pdfGeneration)return;
  if(pdfRender)try{pdfRender.cancel();await pdfRender.promise;}catch{}
  const viewport=pdfPage.getViewport({scale:1.5});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  $('pdf').hidden=true;canvas.hidden=false;pdfRender=pdfPage.render({canvasContext:canvas.getContext('2d'),viewport});await pdfRender.promise;
 }catch(err){if(gen!==pdfGeneration||err?.name==='RenderingCancelledException')return;console.error('PDF preview',err);canvas.hidden=true;$('pdf').hidden=false;$('pdf').src=pdfUrl+'#page='+page;notice('Yerel PDF görüntüsü çizilemedi; tarayıcı PDF görüntüleyicisi deneniyor.',true);}
}
$('pdfZoom').onchange=()=>$('pdfCanvas').style.width=$('pdfZoom').value+'%';$('goPage').onclick=()=>showPDF(Math.max(1,Number($('pdfPage').value)||1));$('selectedPage').onclick=()=>showPDF(pageOf(selected)||1);
$('search').oninput=renderTree;$('expand').onclick=()=>{if(doc){Array.from(doc.getElementsByTagNameNS(NS,'*')).forEach(n=>openNodes.add(key(n)));renderTree();}};$('collapse').onclick=()=>{if(doc){openNodes=new Set([key(doc.documentElement)]);renderTree();}};
$('undo').onclick=()=>{if(undo.length){redo.push(snapshot());restore(undo.pop());notice('Son düzenleme geri alındı.');}};
$('redo').onclick=()=>{if(redo.length){undo.push(snapshot());restore(redo.pop());notice('Düzenleme yeniden uygulandı.');}};
$('up').onclick=()=>{const n=selected,p=n.parentElement,prev=n.previousElementSibling;if(prev)mutate('move',()=>p.insertBefore(n,prev),label(n)+' yukarı taşındı.');};
$('down').onclick=()=>{const n=selected,p=n.parentElement,next=n.nextElementSibling;if(next)mutate('move',()=>p.insertBefore(next,n),label(n)+' aşağı taşındı.');};
$('move').onclick=()=>{const n=selected,items=candidates(n);if(!items.length){notice('Bu tür için başka geçerli üst düğüm bulunamadı.',true);return;}const opts=items.map(x=>({value:key(x),label:label(x)+' ['+(x.getAttribute('id')||path(x))+']'}));showDialog('Üst düğümü değiştir',[['target','Yeni üst düğüm',opts[0].value,{options:opts}]],v=>{const target=lookup(v.target);if(!target||!canPlace(target,n)||ancestor(n,target))throw Error('Geçersiz üst düğüm.');const prev=n.parentElement.getAttribute('id')||'';mutate('move',()=>{place(target,n);openNodes.add(key(target));},label(n)+' → '+label(target),{fromParentId:prev,toParentRef:target.getAttribute('id')||null});});};
$('newAnnex').onclick=()=>annexInfo('Yeni ek oluştur',v=>mutate('create',()=>{let list=direct(doc.documentElement,'annexes');if(!list){list=elt('annexes');const review=direct(doc.documentElement,'reviewMetadata');doc.documentElement.insertBefore(list,review||null);}const a=makeAnnex(v);list.append(a);selected=a;openNodes.add(key(list));openNodes.add(key(a));},'EK-'+v.number+' oluşturuldu. İçerik kullanıcı tarafından eklenmelidir.'));
$('splitText').onclick=()=>{const n=selected;showDialog('Metni iki ayrı blok olarak böl',[['first','İlk metin',n.textContent,{textarea:true}],['second','İkinci metin','',{textarea:true}]],v=>{if(!v.first.trim()||!v.second.trim())throw Error('Her iki parça dolu olmalı.');mutate('split',()=>{n.textContent=v.first;const b=elt('text',{},v.second);n.after(b);selected=b;},'Metin iki ayrı bloğa bölündü.');});};
$('mergeText').onclick=()=>{const n=selected,m=n.nextElementSibling;if(m?.localName==='text'&&!hasReferences(m))mutate('merge',()=>{n.textContent+='\n'+m.textContent;m.remove();},'Ardışık iki metin bloğu birleştirildi.');};
$('splitAnnex').onclick=()=>{const n=selected,p=n.parentElement,old=p.localName==='annex'?p:p.parentElement;if(old.localName!=='annex')return;annexInfo('Seçili düğümden itibaren yeni ek oluştur',v=>mutate('split',()=>{const pg=ownPage(n);const a=makeAnnex(v);old.after(a);let target=a;if(p.localName==='technicalBody'){target=elt('technicalBody');a.append(target);}const siblings=Array.from(p.children).slice(Array.from(p.children).indexOf(n)).filter(x=>canContain(target,x.localName));for(const x of siblings)target.append(x);if(p.localName==='technicalBody'&&!p.children.length)p.remove();if(pg)a.setAttribute('sourcePage',pg);selected=a;openNodes.add(key(a));},'EK-'+old.getAttribute('number')+' bölündü; yeni EK-'+v.number+'. Taşınan kimlikler değiştirilmedi.'));};
$('mergeAnnex').onclick=()=>{const a=selected,b=a.nextElementSibling;if(b?.localName!=='annex'||hasReferences(b))return;if(!confirm(label(b)+' içerikleri '+label(a)+' altına taşınacak. Diğer ekin dış kimliği kalkacak; alt düğümlerin kimlikleri korunacak. Devam?'))return;const bid=b.getAttribute('id'), cap=direct(b,'title')?.textContent||'';if(byLocal(b,'references').length||byLocal(b,'correspondence').length){notice('İkinci ekin üst düzey atıfları var; güvenli birleştirme için düğümleri tek tek taşıyın.',true);return;}mutate('merge',()=>{if(cap)place(a,elt('text',{},cap));if(a.getAttribute('kind')!==b.getAttribute('kind'))a.setAttribute('kind','mixed');for(const child of Array.from(b.children).filter(x=>x.localName!=='title'))place(a,child);b.remove();},'İki ek birleştirildi. İkinci ekin üst kimliği kaldırıldı.',{previousNodeId:bid});};
$('addText').onclick=()=>showDialog('Yeni özgün metin',[['text','Kaynak metinden aktarılacak içerik','',{textarea:true}]],v=>{if(!v.text.trim())throw Error('Kaynak metni girin.');const n=selected;mutate('create',()=>{const b=elt('text',{},v.text);place(n,b);openNodes.add(key(n));selected=b;},label(n)+' altına metin bloğu eklendi.');});
$('addBody').onclick=()=>{const n=selected;mutate('create',()=>{const b=elt('technicalBody');place(n,b);selected=b;openNodes.add(key(n));},label(n)+' altına boş teknik gövde eklendi.');};
$('reclassify').onclick=()=>{const n=selected;if(n.localName==='guidance'&&(n.getAttribute('targetCode')||byLocal(n,'targetRef').length)){notice('Hedef atıfları mevcut. Atıfları kaybetmemek için otomatik tür dönüşümü engellendi.',true);return;}showDialog('Teknik düğüm türü',[['type','Yeni tür',n.localName==='requirement'?'guidance':'requirement',{options:[{value:'requirement',label:'Teknik gereklilik'},{value:'guidance',label:'AMC / GM / CS'}]}],['kind','Rehberlik türü (yalnız rehberlik için)','GM',{options:['GM','AMC','CS','other']}]],v=>{if(v.type===n.localName)throw Error('Farklı tür seçin.');if(v.type==='guidance'&&byLocal(n,'form').length)throw Error('Form içeren gereklilik önce form düğümü taşınmadan rehberliğe dönüştürülemez.');mutate('reclassify',()=>{const m=elt(v.type);for(const a of n.attributes)m.setAttribute(a.name,a.value);m.setAttribute('kind',v.type==='guidance'?v.kind:'national-technical');m.setAttribute('legalEffect','undetermined');while(n.firstChild)m.append(n.firstChild);n.replaceWith(m);selected=m;},label(n)+' türü '+v.type+' olarak değiştirildi.');});};
$('exclude').onclick=()=>{const n=selected;showDialog('Normatif olmayan kaynak metnini ayır',[['role','Kaynak blok rolü','watermark',{options:['watermark','toc','runningHeader','runningFooter','pageNumber','unclassified']}],['note','Gerekçe','']],v=>{if(!v.note.trim())throw Error('Ayırma gerekçesi girin.');mutate('exclude',()=>{let meta=direct(doc.documentElement,'reviewMetadata');if(!meta){meta=elt('reviewMetadata',{reviewStatus:'draft'});doc.documentElement.append(meta);}const page=ownPage(n),span=page?elt('sourceSpan',{id:nextId('SPAN'),page}):null;if(span)meta.append(span);meta.append(elt('sourceBlock',{id:nextId('BLOCK'),role:v.role,note:v.note,spanRef:span?.getAttribute('id')||null},n.textContent));selected=n.parentElement;n.remove();},'Kaynak metin ayrı inceleme bloğuna taşındı.');});};
function checks(){
 const out=[],ids=new Set(),nodes=Array.from(doc.getElementsByTagNameNS(NS,'*'));
 for(const n of nodes){const id=n.getAttribute('id');if(id){if(ids.has(id))out.push('Yinelenen kimlik: '+id);ids.add(id);}const s=n.getAttribute('sourcePage'),e=n.getAttribute('sourcePageEnd');if(e&&(!s||Number(e)<Number(s)))out.push('Kaynak sayfa aralığı geçersiz: '+label(n));if(['annex','subAnnex'].includes(n.localName)&&(!n.getAttribute('number')||!direct(n,'title')||!Array.from(n.children).some(c=>['text','resource','table','form','technicalBody','subAnnex','numberedList'].includes(c.localName))))out.push('Eksik ek içeriği: '+label(n));if(['technicalBody','unit','numberedList','entry'].includes(n.localName)&&!n.children.length)out.push('Boş yapısal düğüm: '+label(n));if(n.localName==='article'&&!n.getAttribute('number'))out.push('Madde numarası eksik.');if(['requirement','guidance'].includes(n.localName)&&!n.getAttribute('code'))out.push('Teknik kod eksik: '+label(n));}
 for(const n of nodes)for(const a of ['nodeRef','scopeRef','spanRef','sourceSpanRef','toParentRef','ref'])if(n.getAttribute(a)&&!ids.has(n.getAttribute(a)))out.push('Bozuk iç kimlik atfı: '+n.getAttribute(a));
 const nums=byLocal(direct(doc.documentElement,'annexes'),'annex').map(x=>x.getAttribute('number'));if(new Set(nums).size!==nums.length)out.push('Yinelenen ek numarası.');
 return out;
}
function showChecks(){const errors=checks(),box=$('validation');box.hidden=false;box.replaceChildren();const b=document.createElement('b');b.textContent=errors.length?'Ön kontrolde '+errors.length+' sorun':'Temel ön kontrol başarılı';box.append(b);const p=document.createElement('p');p.textContent='Tam XSD 2.2 ve anlamsal kontrolü çevrimdışı doğrulama aracıyla gerçekleştirin. Bu kontrol kaynak belge doğruluğunu onaylamaz.';box.append(p);if(errors.length){const ul=document.createElement('ul');for(const x of errors.slice(0,50)){const li=document.createElement('li');li.textContent=x;ul.append(li);}box.append(ul);}return errors;}
$('check').onclick=showChecks;
$('download').onclick=()=>{const errs=showChecks();if(errs.length){notice('Ön kontrol sorunları giderilmeden taslak indirilemez.',true);return;}const copy=parse(ser.serializeToString(doc));copy.documentElement.setAttribute('schemaVersion','2.2');const url=URL.createObjectURL(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n'+ser.serializeToString(copy).replace(/^\s*<\?xml[^?]*\?>\s*/i,'')],{type:'application/xml'}));const a=document.createElement('a');a.href=url;a.download=fileName.replace(/\.xml$/i,'')+'_v22_TASLAK.xml';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Yeni XML taslağı indirildi. Kaynak dosyaya veya buluta yazılmadı.');};
window.addEventListener('beforeunload',e=>{if(undo.length){e.preventDefault();e.returnValue='';}});
let integrated=false,applyCallback=null,cancelCallback=null;
window.EyuikStructureEditor={open(xml,file,apply,cancel){
 integrated=true;applyCallback=apply;cancelCallback=cancel;doc=parse(xml);original=xml;fileName=file?.name||'Mevzuat taslağı';undo=[];redo=[];selected=doc.documentElement;
 openNodes=new Set([key(selected),...Array.from(selected.children).filter(n=>['chapter','annexes'].includes(n.localName)).map(key)]);
 $('xmlFile').parentElement.hidden=true;$('applyToImport').hidden=false;$('returnToImport').hidden=false;
 if(file&&/\.pdf$/i.test(file.name)){if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(file);pdfFile=file;pdfDoc=null;$('pdfName').textContent=file.name;$('pdf').hidden=false;showPDF(1);}
 render();notice('Aktarım taslağı açık. Kaynakla karşılaştırıp düzenleyin. Uygula ve son onaya geç düğmesi düzenlenmiş XML’i ana uygulamaya aktarır.');
}};
$('applyToImport').onclick=()=>{if(!integrated)return;try{if($('properties').dataset.dirty==='true')throw Error('Önce seçili düğümdeki değişiklikleri Düğümü kaydet düğmesiyle uygulayın.');const errors=showChecks();if(errors.length)throw Error(errors.slice(0,5).join(' · '));applyCallback(ser.serializeToString(doc.documentElement));}catch(err){notice(err.message,true);}};
$('returnToImport').onclick=()=>{if(confirm('Editörün bu oturumundaki uygulanmamış değişikliklerinden vazgeçip geri dönmek istiyor musunuz?'))cancelCallback?.();};
$('addNode').onclick=()=>{
 const n=selected,types=(allowed[n.localName]||[]).filter(t=>['article','paragraph','item','unit','requirement','guidance','provision','numberedList','entry','table','resource','targetRef','subAnnex'].includes(t));
 if(!types.length)return notice('Bu düğüme yapısal öğe eklenemez.',true);
 showDialog('Yapısal öğe ekle',[['type','Öğe türü',types[0],{options:types.map(t=>({value:t,label:names[t]||t}))}],['marker','Numara / kod / özgün işaret',''],['title','Başlık / kaynak adı',''],['text','Kaynak metni (tablo için her satır yeni satır, sütunlar | ile)','',{textarea:true}]],v=>{
  const t=v.type,m=v.marker.trim(),title=v.title.trim(),text=v.text.trim();
  if(!['table','paragraph','numberedList'].includes(t)&&!m&&t!=='resource')throw Error('Numara, kod veya özgün işaret gerekli.');
  mutate('create',()=>{let e;const id=nextId(t.toUpperCase()),a={id};
   if(t==='article'){Object.assign(a,{number:m,kind:'normal',temporary:'false',heading:title});e=elt(t,a);const p=elt('paragraph',{id:nextId('F')});p.append(elt('text',{},text));e.append(p);}
   else if(t==='paragraph'){if(m)a.number=m;e=elt(t,a);e.append(elt('text',{},text));}
   else if(t==='item'){const alt=n.localName==='item';Object.assign(a,alt?{level:'alt-bent',number:m.replace(/\)$/,'')}:{level:'bent',label:m.replace(/\)$/,'')});e=elt(t,a);e.append(elt('text',{},text));}
   else if(t==='unit'){Object.assign(a,{kind:'section',code:m,title:title||m});e=elt(t,a);e.append(elt('text',{},text));}
   else if(t==='requirement'||t==='guidance'){Object.assign(a,{code:m,title,kind:t==='guidance'?'GM':'national-technical',legalEffect:'undetermined'});e=elt(t,a);e.append(elt('text',{},text));}
   else if(t==='provision'){Object.assign(a,{marker:m,label:m.replace(/[()]/g,''),kind:'clause'});e=elt(t,a);e.append(elt('text',{},text));}
   else if(t==='numberedList'){e=elt(t,a);const en=elt('entry',{id:nextId('ENTRY'),marker:m||'1)',label:(m||'1)').replace(/[()]/g,'')});en.append(elt('text',{},text));e.append(en);}
   else if(t==='entry'){e=elt(t,{...a,marker:m,label:m.replace(/[()]/g,'')});e.append(elt('text',{},text));}
   else if(t==='subAnnex'){e=elt(t,{...a,number:m,kind:'other',originalLabel:'EK-'+m});e.append(elt('title',{},title),elt('text',{},text));}
   else if(t==='resource'){if(!title)throw Error('Kaynak adı gerekli.');const url=/^https?:\/\//i.test(m)?m:'';e=elt(t,{...a,name:title,state:url?'external-url':'externally-published-unresolved',url,archived:'false'});}
   else if(t==='targetRef')e=elt(t,{code:m});
   else if(t==='table'){if(!text)throw Error('Tablo satırlarını girin.');e=elt(t,{...a,caption:title});for(const row of text.split('\n')){const r=elt('row');for(const cell of row.split('|'))r.append(elt('cell',{},cell.trim()));e.append(r);}}
   if(!e||!canPlace(n,e))throw Error('Bu yerleşim geçersiz.');place(n,e);openNodes.add(key(n));selected=e;
  },'Kaynakla karşılaştırılarak '+(names[t]||t)+' oluşturuldu.');
 });
};
