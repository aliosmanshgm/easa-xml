'use strict';
window.ERULES_APP_BUILD='3.13.0';
const ICONS={library:'<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="13" y="4" width="8" height="16" rx="1"/><path d="M6 8h1M16 8h2M16 12h2"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',upload:'<path d="M12 16V3m-5 5 5-5 5 5"/><path d="M4 16v4h16v-4"/>',bookmark:'<path d="M5 4h14v17l-7-4-7 4z"/>',history:'<path d="M3 11a9 9 0 1 1 2 6"/><path d="M3 4v7h7m2-4v5l4 2"/>',file:'<path d="M6 2h8l5 5v15H6zM14 2v6h5M9 12h7M9 16h7"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4 4l2 2m12 12 2 2M2 12h3m14 0h3M4 20l2-2M18 6l2-2"/>',chevron:'<path d="m9 18 6-6-6-6"/>',forward:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 18-6-6 6-6"/>',plus:'<path d="M12 5v14M5 12h14"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',check:'<path d="m4 12 5 5L20 6"/>',layers:'<path d="m12 2 9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',download:'<path d="M12 3v13m-5-5 5 5 5-5M4 18v3h16v-3"/>',compare:'<path d="M8 4H4v16h4M16 4h4v16h-4M12 4v16"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',folder:'<path d="M2 6h8l2 3h10v12H2z"/>',external:'<path d="M13 3h8v8M21 3l-11 11M20 13v8H3V4h8"/>',print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/>',alert:'<path d="m12 2 10 19H2zM12 9v5M12 18h.01"/>',notebook:'<rect x="5" y="2" width="16" height="20" rx="2"/><path d="M9 7h8M9 11h8M9 15h5M3 6h4M3 12h4M3 18h4"/>',filter:'<path d="M4 7h16M7 12h10M10 17h4"/>',x:'<path d="M5 5l14 14M19 5 5 19"/>',cloud:'<path d="M7 18a5 5 0 0 1 0-10 7 7 0 0 1 13 4 3 3 0 0 1-1 6z"/>'};
function icon(name,size=''){return `<svg class="icon ${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]||ICONS.file}</svg>`;}
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function norm(value){return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').toLowerCase().replace(/\s+/g,' ').trim();}
function slugDate(s){if(!s)return 'Tarih bilgisi yok';const d=new Date(s);return Number.isFinite(+d)?d.toLocaleDateString('tr-TR',{day:'2-digit',month:'long',year:'numeric'}):String(s);}
function shortDate(s){if(!s)return '—';const d=new Date(s);return Number.isFinite(+d)?d.toLocaleDateString('tr-TR'):String(s);}
function short(s,n=125){s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s;}
function displayTitle(rec){return rec.title||short(rec.plain?.split('\n').find(x=>x.trim())||rec.source||rec.path?.at(-1)||'Başlıksız kayıt',110);}
function pill(kind){return `<span class="kind-badge kind-${esc(kind||'OTHER')}">${esc(kind==='OTHER'?'DİĞER':kind)}</span>`;}
function versionLabel(meta){return slugDate(meta.published);}
function extractCode(text){const m=/^(?:(?:AMC|GM|CS)\d+\s*)?(?:[A-Z]{3}\.[A-Z]{3}\.[0-9]+[A-Za-z]?|Article\s+\d+[a-z]?)/i.exec(text||'');return m?m[0]:'';}
function htmlHighlighted(text,query){const q=norm(query).split(' ').filter(x=>x.length>1)[0];const safe=esc(text);if(!q)return safe;const toks=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');try{return safe.replace(new RegExp(`(${toks})`,'ig'),'<mark>$1</mark>');}catch{return safe;}}
function safeFilename(s){return String(s).replace(/[^A-Za-z0-9._-]+/g,'_').slice(0,100)||'easa-rules';}
function saveFile(name,data,type='text/plain;charset=utf-8'){const blob=data instanceof Blob?data:new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function bytesFromB64(str){const b=atob(str);const out=new Uint8Array(b.length);for(let i=0;i<b.length;i++)out[i]=b.charCodeAt(i);return out;}
function b64FromBytes(arr){const a=arr instanceof Uint8Array?arr:new Uint8Array(arr);let parts=[];for(let i=0;i<a.length;i+=32768)parts.push(String.fromCharCode(...a.subarray(i,i+32768)));return btoa(parts.join(''));}
async function compressJson(obj){let blob=new Blob([JSON.stringify(obj)],{type:'application/json'});if('CompressionStream' in window){const zipped=await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();return {binary:new Uint8Array(zipped),compressed:true};}return {binary:new Uint8Array(await blob.arrayBuffer()),compressed:false};}
async function decompressJson(binary,compressed){let stream=new Blob([binary]).stream();if(compressed){if(!('DecompressionStream' in window))throw Error('Bu tarayıcı gzip açmayı desteklemiyor. Güncel Chrome veya Edge kullanın.');stream=stream.pipeThrough(new DecompressionStream('gzip'));}return JSON.parse(await new Response(stream).text());}
const DBNAME='easa_erules_cloud_cache_v3';let db=null;const ephemeral={releases:new Map(),annotations:new Map(),settings:new Map()};let persistent=false;const EasaCloud=window.EasaCloud;let cloudConnected=false;let cloudStarting=false;let syncPromise=null;
async function startDB(){try{db=await new Promise((resolve,reject)=>{const r=indexedDB.open(DBNAME,1);r.onupgradeneeded=()=>{for(const name of ['releases','annotations','settings'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:name==='releases'?'versionId':name==='annotations'?'id':'key'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Veritabanı başka sekmede açık olabilir.'));});persistent=true;}catch(err){db=null;persistent=false;console.warn('IndexedDB not available',err);}}
async function storeGet(name,key){if(!db)return ephemeral[name].get(key);return new Promise((resolve,reject)=>{const r=db.transaction(name,'readonly').objectStore(name).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function storeAll(name){if(!db)return [...ephemeral[name].values()];return new Promise((resolve,reject)=>{const r=db.transaction(name,'readonly').objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function storePut(name,value){if(!db){ephemeral[name].set(value[name==='releases'?'versionId':name==='annotations'?'id':'key'],value);return;}return new Promise((resolve,reject)=>{const tx=db.transaction(name,'readwrite');tx.objectStore(name).put(value);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
async function storeDel(name,key){if(!db){ephemeral[name].delete(key);return;}return new Promise((resolve,reject)=>{const tx=db.transaction(name,'readwrite');tx.objectStore(name).delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
const state={view:'library',familyId:null,releaseId:null,readerQuery:'',readerCategory:'ALL',readerKind:'ALL',readerLimit:90,selectedKey:null,globalQuery:'',globalKind:'ALL',globalFamily:'ALL',globalLimit:70,diffFamily:null,diffOld:null,diffNew:null,diffFilter:'ALL',diffRows:[],diffSelected:0,busy:false,openClause:null,openClauseRecord:null,clauseIndexOpen:false};
let releaseRows=[];let familyRows=[];let annotations=new Map();let settings=new Map();const cache=new Map();let activeDoc=null;let modalLocked=false;let pendingSearch=null;
// v3.10.1: Word/PDF importer is optional at bootstrap; a missing deployment file
// must not prevent the rest of the application from receiving click handlers.
let trImporterReady=false;
let trHierarchyRecovery=null; // v3.10.4: in-memory, explicit confirmation required
let editingReleaseDates=null; // v3.11.1: current Firestore date-edit revision


// v3.5: reader and page navigation using the browser's native history.
// Only lightweight route/filter/scroll information is held here; cloud data
// and personal notes remain in their existing Firebase/Drive locations.
const ROUTE_MARKER='easa-erules-v3.5-route';
const routeTrail={entries:[],index:0,ready:false};
function routeSnapshot(){
  return {view:state.view,familyId:state.familyId,releaseId:state.releaseId,
    selectedKey:state.selectedKey,readerQuery:state.readerQuery,
    readerCategory:state.readerCategory,readerKind:state.readerKind,
    readerLimit:state.readerLimit,globalQuery:state.globalQuery,
    globalKind:state.globalKind,globalFamily:state.globalFamily,
    globalLimit:state.globalLimit,scrollY:Math.round(window.scrollY||0),
    listScroll:document.getElementById('readerList')?.scrollTop||0};
}
function historyPayload(index,snapshot){return {[ROUTE_MARKER]:true,index,snapshot};}
function initRouteTrail(){
  routeTrail.entries=[routeSnapshot()];routeTrail.index=0;routeTrail.ready=true;
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  history.replaceState(historyPayload(0,routeTrail.entries[0]),'',location.href);
}
function storeCurrentRoute(){
  if(!routeTrail.ready)return;
  const snapshot=routeSnapshot();routeTrail.entries[routeTrail.index]=snapshot;
  history.replaceState(historyPayload(routeTrail.index,snapshot),'',location.href);
}
function pushRoute(){
  if(!routeTrail.ready)return;
  routeTrail.entries.length=routeTrail.index+1;
  routeTrail.index++;
  const snapshot=routeSnapshot();
  // A newly opened rule begins at the top; the previous record's scroll is saved.
  snapshot.scrollY=0;snapshot.listScroll=0;
  routeTrail.entries.push(snapshot);
  history.pushState(historyPayload(routeTrail.index,snapshot),'',location.href);
}
function routeDescription(route){
  if(!route)return '';
  if(route.view==='reader'){
    const record=(activeDoc?.versionId===route.releaseId)?activeDoc.records.find(r=>r.key===route.selectedKey):null;
    return record?displayTitle(record):(getFamily(route.familyId)?.title||'Mevzuat okuyucu');
  }
  return {library:'Mevzuat kütüphanesi',search:'Arama sonuçları',bookmarks:'Yer imleri ve notlarım',versions:'Sürümler',compare:'Sürüm karşılaştırması',publish:'Yayın oluşturucu',settings:'Hesap ve bağlantı'}[route.view]||'Önceki ekran';
}
function readerHistoryControls(){
  const prev=routeTrail.index>0?routeTrail.entries[routeTrail.index-1]:null;
  const next=routeTrail.index<routeTrail.entries.length-1?routeTrail.entries[routeTrail.index+1]:null;
  const prevText=prev?'Önceki: '+routeDescription(prev):'Önceki kayıt yok';
  return `<div class="rule-history-bar" aria-label="Madde gezinme geçmişi">
    <div class="rule-history-buttons">
      <button type="button" class="btn small" data-action="history-back" ${prev?'':'disabled'} aria-label="Önceki madde veya ekrana dön" title="${esc(prevText)}">${icon('back','sm')} Geri</button>
      <button type="button" class="btn small" data-action="history-forward" ${next?'':'disabled'} aria-label="İleri git" title="${esc(next?'Sonraki: '+routeDescription(next):'Sonraki kayıt yok')}">İleri ${icon('forward','sm')}</button>
    </div>
    <span class="rule-history-context" title="${esc(prevText)}">${esc(prevText)}</span>
  </div>`;
}
function navigateRoute(direction){
  const target=routeTrail.index+direction;
  if(!routeTrail.ready||target<0||target>=routeTrail.entries.length)return;
  storeCurrentRoute();
  history.go(direction);
}
async function restoreRoute(snapshot){
  if(!snapshot)return;
  // A removed release or signed-out session must not open an invalid document.
  const validReader=snapshot.view!=='reader'||(EasaCloud.user()&&getFamily(snapshot.familyId)?.releases.some(r=>r.versionId===snapshot.releaseId));
  Object.assign(state,{
    view:validReader?snapshot.view:'library',familyId:validReader?snapshot.familyId:null,
    releaseId:validReader?snapshot.releaseId:null,selectedKey:validReader?snapshot.selectedKey:null,
    readerQuery:snapshot.readerQuery||'',readerCategory:snapshot.readerCategory||'ALL',
    readerKind:snapshot.readerKind||'ALL',readerLimit:snapshot.readerLimit||90,
    globalQuery:snapshot.globalQuery||'',globalKind:snapshot.globalKind||'ALL',
    globalFamily:snapshot.globalFamily||'ALL',globalLimit:snapshot.globalLimit||70,
    openClause:null,openClauseRecord:null});
  document.getElementById('sidebar').classList.remove('open');
  await renderScreen();
  requestAnimationFrame(()=>{
    const list=document.getElementById('readerList');
    if(list)list.scrollTop=snapshot.listScroll||0;
    window.scrollTo({top:validReader?snapshot.scrollY||0:0,behavior:'instant'});
  });
}
function openRuleInReader(key,fromRelated=false){
  if(state.view!=='reader'||!activeDoc||!activeDoc.records.some(r=>r.key===key)||key===state.selectedKey)return;
  storeCurrentRoute();state.selectedKey=key;state.openClause=null;state.openClauseRecord=null;
  pushRoute();refreshReaderList(true);
  if(fromRelated){
    const detail=document.getElementById('readerDetail');
    if(detail)detail.scrollIntoView({block:'start',behavior:'instant'});
  }
}

function buildFamilies(){const grouped=new Map();for(const r of releaseRows){if(!grouped.has(r.familyId))grouped.set(r.familyId,{id:r.familyId,title:r.title,releases:[]});grouped.get(r.familyId).releases.push(r);}familyRows=[...grouped.values()].map(f=>{f.releases.sort((a,b)=>String(b.published).localeCompare(String(a.published)));f.active=settings.get('active:'+f.id)||f.releases[0]?.versionId;if(!f.releases.some(r=>r.versionId===f.active))f.active=f.releases[0]?.versionId;f.current=f.releases.find(r=>r.versionId===f.active);return f;}).sort((a,b)=>a.title.localeCompare(b.title));}
// v3.11.1: a non-destructive metadata overlay. User-confirmed legal dates live
// in the Firestore release record, not in the archived XML/JSON; provision IDs
// and individual exceptional entry-into-force dates are never overwritten.
function withReleaseDates(doc,meta){
 if(doc?.language!=='tr'||!meta?.legalDates)return doc;
 const overrides=meta.legalDates, originalEffective=doc.metadata?.effectiveDate||'',originalApplicable=doc.metadata?.applicabilityDate||'';
 const records=doc.records.map(r=>({
   ...r,
   effective:(r.effective && r.effective!==originalEffective)?r.effective:overrides.effectiveDate,
   applicability:(r.applicability && r.applicability!==originalApplicable)?r.applicability:overrides.applicabilityDate
 }));
 return {...doc,records,metadata:{...doc.metadata,legalDates:overrides}};
}
function effectiveDateHint(doc){return doc?.language==='tr'?window.EasaTrDates?.suggestEffective(doc,doc.published)||null:null;}
function legalDateCardValue(date,original,hint=''){
 if(date)return `<span>${esc(shortDate(date))}</span>${original?`<small class="legal-date-small">${esc(original)}</small>`:''}`;
 if(hint)return `<span class="legal-date-suggestion">Öneri: ${esc(shortDate(hint))}</span><small class="legal-date-small">Yürürlük maddesinden · henüz onaylanmadı</small>`;
 return '<span>Belirtilmemiş</span>';
}
function getFamily(id){return familyRows.find(f=>f.id===id);}
function getReleaseMeta(id){return releaseRows.find(r=>r.versionId===id);}
// v3.10.3: validate the actual cached TR hierarchy rather than trusting only
// the Firestore schema field. This does not modify any saved notes or release.
function clauseProfile(record){
  const blocks=Array.isArray(record?.blocks)?record.blocks:[];
  const marked=blocks.filter(b=>typeof b?.t==='string'&&EasaClauses.marker(b.t));
  const nodes=EasaClauses.outline(blocks).filter(n=>n.type==='clause');
  const explicit=marked.length>0&&marked.every(b=>Number.isInteger(b.level)&&b.level>=0&&b.level<=5);
  const anchorsUnique=new Set(nodes.map(n=>n.anchor)).size===nodes.length&&nodes.every(n=>!/~\d+$/.test(n.anchor));
  const count=[0,1,2].map(level=>nodes.filter(n=>level===2?n.level>=2:n.level===level).length);
  return {explicit:explicit&&anchorsUnique&&nodes.length===marked.length, count, total:nodes.length, nodes};
}
function hasTrustedClauseHierarchy(doc,record){
  if(doc?.language==='tr')return clauseProfile(record).explicit;
  return Number(getReleaseMeta(state.releaseId)?.schema||3)>=4;
}
function needsHierarchyRepair(doc,meta){
  // For TR, complete explicit levels are more authoritative than a potentially
  // stale catalog schema value. Older EASA releases still use schema gating.
  if(doc?.language==='tr')return doc.records.some(r=>{
    const p=clauseProfile(r);
    return p.total>0&&!p.explicit;
  });
  return Number(meta?.schema||3)<4;
}
function activeMeta(familyId){return getFamily(familyId)?.current;}
function pinnedCount(){return [...annotations.values()].filter(a=>a.bookmarked).length;}
async function refreshMetadata(){if(!EasaCloud.user()){releaseRows=[];annotations=new Map();settings=new Map();buildFamilies();updateSidebar();return;}const [rels,anns,active]=await Promise.all([EasaCloud.listReleases(),EasaCloud.listAnnotations(),EasaCloud.listActive()]);releaseRows=rels;annotations=new Map(anns.map(a=>[a.id,a]));settings=new Map(Object.entries(active).map(([family,version])=>['active:'+family,version]));buildFamilies();updateSidebar();}
function rowForDoc(doc,binary,compressed,meta){return {versionId:doc.versionId,familyId:doc.familyId,title:doc.title,published:doc.published,guid:doc.guid,count:doc.records.length,binary,compressed,dataFileId:meta.dataFileId,ownerId:EasaCloud.user()?.uid};}
/* v3 starts with zero documents; no bundled XML and no default records. */
async function getDoc(releaseId){const owner=EasaCloud.user();if(!owner)throw Error('Önce Google hesabınızla giriş yapın.');const meta=getReleaseMeta(releaseId);if(!meta)throw Error('İstenen mevzuat sürümü bulut kataloğunda bulunamadı.');const key=owner.uid+'|'+releaseId;if(cache.has(key))return cache.get(key);let row=await storeGet('releases',key);if(!row||row.dataFileId!==meta.dataFileId){const binary=await EasaCloud.getFile(meta.dataFileId);if(meta.dataHash&&await EasaCloud.sha256(binary)!==meta.dataHash)throw Error('İndirilen mevzuat dosyasının bütünlük kontrolü başarısız oldu.');row={...meta,versionId:key,binary,compressed:!!meta.dataCompressed,dataFileId:meta.dataFileId,ownerId:owner.uid};try{await storePut('releases',row);}catch(e){console.warn('Önbellek yazılamadı, bulut verisi kullanılacak:',e);}}const doc=withReleaseDates(await decompressJson(row.binary,row.compressed),meta);if(doc.versionId!==releaseId)throw Error('İndirilen içerik, katalogdaki sürüm kimliğiyle eşleşmiyor.');cache.set(key,doc);if(cache.size>5)cache.delete(cache.keys().next().value);return doc;}
async function setActive(familyId,versionId){if(!getFamily(familyId)?.releases.some(r=>r.versionId===versionId))throw Error('Sürüm bu yayına ait değil.');await EasaCloud.saveActive(familyId,versionId);settings.set('active:'+familyId,versionId);buildFamilies();if(state.familyId===familyId){state.releaseId=versionId;activeDoc=await getDoc(versionId);state.selectedKey=null;}updateSidebar();}
function annotId(familyId,record){return familyId+'::'+record.key;}
function getAnnotation(familyId,record){return annotations.get(annotId(familyId,record))||{};}
async function updateAnnotation(id,patch){const prior=annotations.get(id)||{id,note:'',bookmarked:false};const val={...prior,...patch,id,updatedAt:new Date().toISOString()};await EasaCloud.saveAnnotation(val);annotations.set(id,val);updateSidebar();}
function updateSidebar(){document.querySelectorAll('[data-view]').forEach(n=>n.classList.toggle('active',n.dataset.view===state.view));const a=document.getElementById('bookmarksTotal');if(a)a.textContent=pinnedCount();const b=document.getElementById('catalogTotal');if(b)b.textContent=familyRows.length;const c=document.getElementById('storageMessage');const u=EasaCloud.user();if(c)c.innerHTML=`<span class="status-dot" style="background:${u?(EasaCloud.driveReady()?'#39c6aa':'#e9a14d'):EasaCloud.configured(readCloudConfig())?'#7ea6de':'#d45e63'}"></span>${u?(EasaCloud.driveReady()?'Firebase + Drive bağlı':'Firebase bağlı · Drive bekliyor'):EasaCloud.configured(readCloudConfig())?'Proje hazır · Giriş bekleniyor':'İlk bağlantı kurulumu gerekli'}`;const box=document.getElementById('cloudAccount');if(box)box.textContent=u?(u.email||'Google hesabı'):'Oturum açılmadı';const signIn=document.getElementById('authButton');if(signIn){signIn.textContent='Google ile giriş';signIn.hidden=!!u;}const driveButton=document.getElementById('driveButton');if(driveButton)driveButton.hidden=!u||EasaCloud.driveReady();const outButton=document.getElementById('logoutButton');if(outButton)outButton.hidden=!u;}
function breadcrumb(){const list={library:'Mevzuat kütüphanesi',reader:'Mevzuat okuyucu',search:'Tüm mevzuatta arama',bookmarks:'Yer imleri ve notlar',mappings:'TR–EASA eşleştirmeleri',temporal:'Yürürlük ve Geçiş Takibi',versions:'Sürüm yönetimi',compare:'Sürüm karşılaştırması',publish:'Yayın oluşturucu',settings:'Hesap ve bağlantı'};const text=state.view==='reader'?getFamily(state.familyId)?.title: list[state.view];return `Mevzuat Hub <span>/</span> <b>${esc(short(text||list.library,70))}</b>`;}
function uiPage(title,subtitle,eyebrow='MEVZUAT YÖNETİMİ',actions=''){return `<div class="page-head"><div><div class="eyebrow">${esc(eyebrow)}</div><h1 class="page-title">${title}</h1><p class="lead">${subtitle}</p></div>${actions?`<div class="page-actions">${actions}</div>`:''}</div>`;}
function btn(label,action,kind='',ico='',extra=''){return `<button type="button" class="btn ${kind}" data-action="${action}" ${extra}>${ico?icon(ico):''}${label}</button>`;}
function nav(to,track=true){const changed=state.view!==to;if(track&&changed)storeCurrentRoute();state.view=to;state.busy=false;document.getElementById('sidebar').classList.remove('open');if(track&&changed)pushRoute();updateSidebar();document.getElementById('breadcrumbs').innerHTML=breadcrumb();window.scrollTo(0,0);renderScreen().catch(showError);}
function showLoading(message){document.getElementById('screen').innerHTML=`<div class="loading"><div><div class="spinner"></div>${esc(message)}</div></div>`;}
function showToast(message,kind=''){const p=document.getElementById('toasts');const n=document.createElement('div');n.className='toast '+kind;n.innerHTML=icon(kind==='error'?'alert':'check')+'<span>'+esc(message)+'</span>';p.appendChild(n);setTimeout(()=>n.remove(),5100);}
function showError(e){console.error(e);if(e?.code==='EASA_DRIVE_SCOPE_MISSING'){
  modal(`<h2>${icon('alert')} Google Drive erişim izni eksik</h2><p>Google oturumu açılmış olabilir; ancak Drive klasörlerini yönetme yetkisi doğrulanamadı. XML dosyanızda bir sorun yok.</p><div class="info-strip">${icon('info')}<div><b>Google Cloud Console</b> → <b>Google Auth Platform</b> → <b>Data Access</b> → <b>Add or remove scopes</b><br><code>https://www.googleapis.com/auth/drive.file</code> iznini ekleyip kaydedin. Google izin ekranında Drive erişimine onay verin.</div></div><div class="modal-actions">${btn('Kapat','close-modal')} ${btn('Drive için yeniden izin ver','drive','primary','cloud')}</div>`);return;}
  if(e?.code==='EASA_DRIVE_SERVICE_DISABLED'){
    const number = /^\d+$/.test(String(e.projectNumber||'')) ? String(e.projectNumber) : '';
    const configuredProject = readCloudConfig()?.projectId || '-';
    const openApi = number ? `<p><a href="https://console.cloud.google.com/apis/api/drive.googleapis.com/overview?project=${number}" target="_blank" rel="noopener noreferrer">Google Drive API'yi bu projede kontrol et</a></p>` : '';
    modal(`<h2>${icon('alert')} Google Drive API / Cloud proje kontrol\u00fc</h2>
      <p>Google, <b>bu iste\u011fin kullan\u0131ld\u0131\u011f\u0131 projede</b> Drive API eri\u015fimini etkin g\u00f6rm\u00fcyor. API ba\u015fka bir Cloud projesinde etkinle\u015ftirilmi\u015f olabilir.</p>
      <div class="info-strip">${icon('info')}<div><b>Uygulamada ayarl\u0131 Firebase Project ID:</b> <code>${esc(configuredProject)}</code><br>
      <b>Google'in istekte g\u00f6rd\u00fc\u011f\u00fc Cloud proje numarasi:</b> <code>${esc(number || 'Yan\u0131tta bulunamad\u0131')}</code></div></div>
      ${openApi}
      <p><b>Kontrol:</b> Firebase Console &gt; Project settings &gt; General alanindaki Project number ile yukaridaki numarayi kar\u015f\u0131la\u015ft\u0131r\u0131n. Ardindan ayn\u0131 projede Google Drive API'nin etkin oldu\u011fundan emin olun.</p>
      <details><summary>Google API teknik yan\u0131t\u0131</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px;max-height:150px;overflow:auto">${esc(e.googleMessage||e.message)}</pre></details>
      <div class="modal-actions">${btn('Kapat','close-modal','primary')}</div>`);
    return;
  }
  showToast(e?.message||String(e),'error');}

function modal(html,lock=false){modalLocked=lock;document.getElementById('modalBody').innerHTML=html;document.getElementById('modalLayer').hidden=false;}
function closeModal(){if(modalLocked)return;document.getElementById('modalLayer').hidden=true;document.getElementById('modalBody').innerHTML='';}
function initLibrary(){const total=familyRows.reduce((s,f)=>s+(f.current?.count||0),0),versions=releaseRows.length;const card=f=>{const title=f.title.replace(/^Easy Access Rules for\s*/i,'');return `<section class="pub-card"><div class="pub-card-top"><div class="pub-icon">${icon('file','lg')}</div><span class="chip teal">${f.releases.length} sürüm</span></div><h3>${esc(title)}</h3><p class="pub-subtitle">${esc(f.title)}</p><div class="pub-meta"><span class="chip">${icon('calendar','sm')}${esc(shortDate(f.current?.published))}</span><span class="chip">${(f.current?.count||0).toLocaleString('tr-TR')} kayıt</span></div><div class="pub-bottom"><span>${esc(shortDate(f.current?.published))} · bulutta kayıtlı</span><button type="button" class="btn primary small" data-open-family="${esc(f.id)}">Mevzuatı aç ${icon('chevron','sm')}</button></div></section>`;};
const u=EasaCloud.user(),configured=EasaCloud.configured(readCloudConfig());const cards=familyRows.map(card).join('');const emptyMessage=!configured?`<h3>İlk kurulum gerekli</h3><p>GitHub deposunun kök dizinine Firebase ayarlarını içeren config.js dosyasını koyun. Daha önce giriş yaptığınız bilgisayardan Hesap ve bağlantı bölümünde dosyayı oluşturabilirsiniz.</p>${btn('Kurulum adımlarını aç','go-settings','primary','settings')}`:!u?`<h3>Bulut kütüphanesine giriş yapın</h3><p>Google hesabınızı bağlayarak Firebase kataloğunu ve Drive dosyalarınızı görüntüleyin.</p>${btn('Google ile giriş','signin','primary','cloud')}`:!EasaCloud.driveReady()?`<h3>Google Drive'ı bağlayın</h3><p>Kütüphaneye yeni mevzuat yüklemek için Drive erişim iznini yenileyin.</p>${btn('Drive bağla','drive','primary','cloud')}`:`<h3>İlk mevzuatınızı yükleyin</h3><p>EASA XML, Türkiye mevzuatı için PDF, DOCX veya yapılandırılmış XML seçin. Türk mevzuatının hiyerarşisini yayımlamadan önce kontrol edeceksiniz.</p>${btn('Mevzuat dosyası seç','upload','primary','upload')}`;document.getElementById('screen').innerHTML=uiPage('Dijital Mevzuat Kütüphanesi','Bütün mevzuat yayınlarını ve sürümlerini Google Drive + Firebase üzerinden yönetin.','BULUT TABANLI HAVACILIK MEVZUATI KÜTÜPHANESİ',btn('Yeni mevzuat yükle','upload','','upload')+btn('Bulutu yenile','sync-cloud','subtle','cloud')+btn('Tümünde ara','go-search','subtle','search'))+`<div class="stats-grid"><div class="stat"><div class="stat-label">Mevzuat yayını</div><div class="stat-val">${familyRows.length}</div><div class="stat-desc">Farklı yayın ailesi</div></div><div class="stat"><div class="stat-label">Kayıtlı hükümler</div><div class="stat-val">${total.toLocaleString('tr-TR')}</div><div class="stat-desc">Seçili sürümlerdeki kayıtlar</div></div><div class="stat"><div class="stat-label">Arşivlenen sürüm</div><div class="stat-val">${versions}</div><div class="stat-desc">Buluttaki sürümler</div></div><div class="stat"><div class="stat-label">Yer imlerim</div><div class="stat-val">${pinnedCount()}</div><div class="stat-desc">Firebase'de saklanır</div></div></div><div class="section-heading"><h2>Mevzuat yayınları</h2><span class="hint">${familyRows.length} yayın · ${versions} sürüm</span></div><div class="pub-grid">${cards}<div class="empty-card"><div class="pub-icon">${icon(u?'plus':'cloud','lg')}</div>${emptyMessage}</div></div><div class="info-strip">${icon('info')}<div>Bu sürümün HTML kodunda örnek mevzuat veya XML metni bulunmaz. Orijinal XML, Word/PDF kaynakları ve işlenmiş veri dosyaları Drive'da, mevzuat kataloğu ile notlar Firestore'da saklanır. XML güncellemeleri otomatik olarak EASA'dan çekilmez.</div></div>`;}
async function openFamily(familyId,releaseId=null,recordKey=null){const f=getFamily(familyId);if(!f){showToast('Mevzuat yayını bulunamadı.','error');return;}storeCurrentRoute();state.familyId=familyId;state.releaseId=releaseId||f.active;state.view='reader';state.readerQuery='';state.readerCategory='ALL';state.readerKind='ALL';state.readerLimit=90;state.selectedKey=recordKey;state.openClause=null;state.openClauseRecord=null;pushRoute();nav('reader',false);}
function getCategories(doc){
  // XML topic order is authoritative; a popularity-based sort obscures the
  // EASA Cover regulation -> Definitions -> ARO -> ORO -> CAT sequence.
  const counts=new Map();
  for(const r of doc.records){const key=r.category||'Genel';counts.set(key,(counts.get(key)||0)+1);}
  const ordered=[...counts.entries()];
  return [...ordered.filter(([name])=>name!=='Genel'),...ordered.filter(([name])=>name==='Genel')];
}
async function renderReader(){const f=getFamily(state.familyId);if(!f){nav('library');return;}showLoading('Mevzuat sürümü açılıyor…');const currentId=state.releaseId||f.active;try{activeDoc=await getDoc(currentId);}catch(e){document.getElementById('screen').innerHTML=uiPage('Mevzuat açılamadı',f.title,'BULUT DOSYA ERİŞİMİ',btn('Drive bağla','drive','primary','cloud')+btn('Kütüphaneye dön','go-library','','back'))+`<div class="panel"><h3>${icon('alert')} Dosya indirilemedi</h3><p>${esc(e.message)}</p><p class="muted">Bu sürümün orijinal XML'i ve işlenmiş dosyası Google Drive'da saklanır. Drive erişimini etkinleştirdikten sonra yeniden açabilirsiniz.</p></div>`;return;}if(state.view!=='reader'||state.releaseId!==currentId)return;const doc=activeDoc;const versions=f.releases.map(x=>`<option value="${esc(x.versionId)}" ${x.versionId===currentId?'selected':''}>${esc(shortDate(x.published))}${x.versionId===f.active?' · aktif':''}</option>`).join('');const categories=getCategories(doc).map(([v,n])=>`<option value="${esc(v)}">${esc(v)} (${n})</option>`).join('');const needsReindex=needsHierarchyRepair(doc,getReleaseMeta(currentId));const sourceLocale=doc.language==='tr'?'TR mevzuatı':'EASA';
const title=doc.title.replace(/^Easy Access Rules for\s*/i,'');document.getElementById('screen').innerHTML=`<div class="reader-container"><div class="reader-toolbar"><div class="reader-toolbar-left"><button class="btn icon-only" data-action="go-library" aria-label="Kütüphaneye dön">${icon('back')}</button><div class="ellipsis"><div class="reader-toolbar-title">${esc(title)}</div><div class="reader-toolbar-sub">${doc.records.length.toLocaleString('tr-TR')} kayıt · ${esc(slugDate(doc.published))} ${esc(sourceLocale)} yayını</div></div></div><div class="page-actions"><label class="sr-only" for="readerVersion">Mevzuat sürümü</label><select class="form-field" id="readerVersion" style="width:174px;min-width:0">${versions}</select>${needsReindex?btn('XML hiyerarşisini güncelle','reindex-release','small','layers'):''}${doc.language==='tr'?btn('Buluttan yenile','reload-release','small','cloud'):''}${btn('Bu yayından derle','go-publish','small','file')}${btn('Sürümleri yönet','go-versions','small','history')}</div></div><div class="reader-main"><section class="browser-panel"><div class="browser-tools"><div class="browser-heading"><span>Mevzuat gezgini</span>${icon('filter','sm')}</div><div class="form-search">${icon('search')}<input class="form-field" id="readerQuery" placeholder="Madde kodu, başlık veya içerik…" autocomplete="off" aria-label="Bu mevzuatta ara" /></div><div class="select-wrap"><label class="sr-only" for="readerCategory">Bölüm filtresi</label><select class="form-field" id="readerCategory"><option value="ALL">Tüm mevzuat bölümleri</option>${categories}</select></div><div class="filter-chips" id="readerKinds"></div></div><div class="browser-result"><span id="readerCount"></span><span>Seçilen: ${esc(shortDate(doc.published))}</span></div><div class="rule-list" id="readerList"></div></section><article class="detail-panel" id="readerDetail" aria-live="polite"></article></div></div>`;
document.getElementById('readerCategory').value=state.readerCategory;document.getElementById('readerQuery').value=state.readerQuery;paintReaderChips();refreshReaderList(!!state.selectedKey);}
function paintReaderChips(){const el=document.getElementById('readerKinds');if(!el)return;el.innerHTML=['ALL','IR','DR','AMC','GM','CS','OTHER'].map(k=>`<button class="filter-chip ${state.readerKind===k?'active':''}" data-reader-kind="${k}">${k==='ALL'?'Tümü':k==='OTHER'?'Diğer':k}</button>`).join('');}
function readerMatches(record){if(state.readerCategory!=='ALL'&&record.category!==state.readerCategory)return false;if(state.readerKind!=='ALL'&&record.kind!==state.readerKind)return false;const q=norm(state.readerQuery);if(!q)return true;const hay=norm(`${record.title} ${record.source} ${record.plain}`);return q.split(/\s+/).every(w=>hay.includes(w));}
function refreshReaderList(keepSelection=false){
  const el=document.getElementById('readerList');if(!el||!activeDoc)return;
  const matches=activeDoc.records.filter(readerMatches),selected=activeDoc.records.find(x=>x.key===state.selectedKey);
  if(!selected||(!matches.includes(selected)&&!keepSelection)){
    const first=matches.find(x=>x.kind==='IR'&&x.title)||matches.find(x=>x.title)||matches[0];state.selectedKey=first?.key||null;
  }
  document.getElementById('readerCount').textContent=matches.length.toLocaleString('tr-TR')+' kayıt';
  const items=matches.slice(0,state.readerLimit),current=activeDoc.records.find(x=>x.key===state.selectedKey);
  const pinned=(keepSelection&&current&&!items.some(r=>r.key===current.key))?current:null;
  const row=rec=>`<button type="button" class="rule-row ${state.selectedKey===rec.key?'active':''}" data-open-rule="${esc(rec.key)}"><span class="rule-row-title"><span>${esc(short(displayTitle(rec),104))}</span>${pill(rec.kind)}</span><span class="rule-row-sub">${esc(short(rec.plain?.replace(/\s+/g,' '),120))}</span><span class="rule-row-path">${esc(short(rec.category,65))}</span></button>`;
  const pinnedHtml=pinned?`<div class="linked-rule-label">${icon('info','sm')} Bağlantıyla açılan hüküm</div>${row(pinned)}`:'';
  el.innerHTML=pinnedHtml+items.map(row).join('')+(matches.length>items.length?`<button class="load-more" data-action="more-reader">${(matches.length-items.length).toLocaleString('tr-TR')} kayıt daha · Daha fazla göster</button>`:'')||`<div class="empty-state">${icon('search')}<b>Sonuç bulunamadı</b>Filtreleri veya arama ifadenizi değiştirin.</div>`;
  refreshDetail();
}
function refreshReaderSelection(){document.querySelectorAll('.rule-row').forEach(x=>x.classList.toggle('active',x.dataset.openRule===state.selectedKey));refreshDetail();}
// v3.10.2: explicit and discoverable annotation targets for each TR legal level.
// Existing anchors (e.g. "1/s/2") are retained; no Firestore data migration.
function clauseKind(block,isTr=false){
  const level=Number(block?.level||0);
  if(isTr)return level===0?'Fıkra':level===1?'Bent':'Alt bent';
  return level===0?'Gereklilik':'Alt gereklilik';
}
function clausePath(block,isTr=false){
  const anchor=String(block?.anchor||block||'');
  if(!isTr)return block?.reference||anchor.replaceAll('/',' › ');
  const parts=anchor.replace(/~\d+$/,'').split('/').filter(Boolean);
  return parts.map((token,i)=>token==='_'?'':i===0?'('+token+')':token+')').filter(Boolean).join(' › ')||anchor;
}
function clauseEditor(anchor,annotation,block=null,isTr=false){
  if(state.openClause!==anchor)return '';
  const note=EasaClauses.noteText(annotation?.subnotes?.[anchor]);
  const ref=clausePath(block||anchor,isTr),kind=clauseKind(block,isTr);
  return `<div class="law-clause-editor"><label class="clause-editor-label" for="clauseNoteDraft">${esc(ref)} · ${esc(kind)} notu</label><textarea id="clauseNoteDraft" class="form-field" maxlength="12000" placeholder="Bu ${isTr?kind.toLocaleLowerCase('tr-TR'):'gereklilik'} için kişisel yorum ve değerlendirme…">${esc(note)}</textarea><div class="clause-editor-actions"><span class="inline-hint">Not yalnızca bu hükme bağlanır ve Firebase hesabınızda saklanır.</span><button type="button" class="btn small" data-cancel-clause="1">İptal</button><button type="button" class="btn primary small" data-save-clause="${esc(anchor)}">${icon('check','sm')} Kaydet</button></div></div>`;
}
function renderBlocks(blocks,annotation,canEditClauses,isTr=false){
  if(!blocks?.length)return `<p class="muted">Metin bulunamadı.</p>`;
  const outline=EasaClauses.outline(blocks),subnotes=annotation?.subnotes||{};
  return outline.map(b=>{
    if(b.type==='table')return '<div class="table-scroll"><table><tbody>'+(b.tableCells?b.tableCells.map(r=>'<tr>'+r.map(c=>'<td rowspan="'+Math.max(1,Number(c.rowSpan)||1)+'" colspan="'+Math.max(1,Number(c.colSpan)||1)+'">'+esc(c.text)+'</td>').join('')+'</tr>').join(''):b.rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join(''))+'</tbody></table></div>';
    if(b.type==='heading')return `<h4>${esc(b.text)}</h4>`;
    if(b.type==='text')return `<p class="${b.level!==undefined?'law-text-indent law-indent-'+b.level:''}">${esc(b.text)}</p>`;
    const saved=subnotes[b.anchor],noted=!!EasaClauses.noteText(saved).trim();
    const edited=!!(saved?.sourceFingerprint?saved.sourceFingerprint!==EasaClauses.fingerprint(b.text):saved?.sourcePreview&&norm(saved.sourcePreview)!==norm(b.text.slice(0,300)));
    const kind=clauseKind(b,isTr),ref=clausePath(b,isTr);
    const label=noted?'Notu düzenle':'Not ekle';
    return `<div class="law-clause law-indent-${b.level} law-kind-${b.level}" data-clause-anchor="${esc(b.anchor)}"><span class="law-clause-label">${esc(b.label)}</span><div class="law-clause-content"><p>${esc(b.text)}</p>${noted?`<div class="law-clause-note-preview">${icon('notebook','sm')}<span>${esc(short(EasaClauses.noteText(saved),180))}</span>${edited?'<span class="chip amber">Metin farklı olabilir</span>':''}</div>`:''}${clauseEditor(b.anchor,annotation,b,isTr)}</div>${canEditClauses?`<button type="button" class="law-clause-note-button ${noted?'is-noted':''}" data-edit-clause="${esc(b.anchor)}" title="${esc(ref+' · '+kind+' için '+label)}" aria-label="${esc(ref+' · '+kind+' için '+label)}">${icon('notebook','sm')}<span>${esc(label)}</span></button>`:''}</div>`;
  }).join('');
}
function renderClauseNotebook(blocks,annotation,canEditClauses,isTr=false){
  if(!isTr||!canEditClauses)return '';
  const nodes=EasaClauses.outline(blocks).filter(b=>b.type==='clause');
  if(!nodes.length)return '';
  const count=[0,1,2].map(level=>nodes.filter(b=>level===2?b.level>=2:b.level===level).length);
  const noted=nodes.filter(b=>EasaClauses.noteText(annotation?.subnotes?.[b.anchor]).trim()).length;
  return `<section class="clause-notebook" aria-label="Fıkra, bent ve alt bent notları"><details ${(state.clauseIndexOpen||state.openClause)?'open':''}>
    <summary><span class="clause-notebook-title">${icon('notebook','sm')} Fıkra, bent ve alt bent notları <small>${count[0]} fıkra · ${count[1]} bent · ${count[2]} alt bent${noted?' · '+noted+' not':''}</small></span><span class="clause-notebook-open">Not hedeflerini göster</span></summary>
    <div class="clause-notebook-intro">Her hüküm için bağımsız not tutabilirsiniz. Bir satıra tıklayarak ilgili hükmün yanındaki not editörünü açın.</div>
    <div class="clause-notebook-list">${nodes.map(b=>{
      const note=annotation?.subnotes?.[b.anchor],hasNote=!!EasaClauses.noteText(note).trim();
      return `<button type="button" class="clause-notebook-target level-${Math.min(2,b.level)} ${hasNote?'has-note':''}" data-edit-clause="${esc(b.anchor)}" title="${esc(clausePath(b,true))} için ${hasNote?'notu düzenle':'not ekle'}"><span class="clause-notebook-ref">${esc(clausePath(b,true))}</span><span class="clause-notebook-excerpt">${esc(short(b.text,105))}</span><span class="clause-notebook-action">${hasNote?'Notu düzenle':'Not ekle'}</span></button>`;
    }).join('')}</div>
  </details></section>`;
}
function renderOrphanClauseNotes(blocks,annotation){
  const active=new Set(EasaClauses.outline(blocks).filter(b=>b.type==='clause').map(b=>b.anchor));
  const orphans=Object.entries(annotation?.subnotes||{}).filter(([key,value])=>!active.has(key)&&EasaClauses.noteText(value).trim());
  if(!orphans.length)return '';
  return `<div class="orphan-notes"><div class="note-row">${icon('alert','sm')}<b>Bu sürümde karşılığı bulunamayan alt notlar (${orphans.length})</b></div><p>Numaralandırma değişmiş olabilir. Notlar silinmedi; yeni gerekliliklere otomatik olarak bağlanmaz.</p>${orphans.map(([key,value])=>`<div class="orphan-note-item"><div><strong>${esc(value?.reference||value?.label||key)}</strong> <span class="inline-hint">${esc(key)}</span></div><div>${esc(EasaClauses.noteText(value))}</div><button type="button" class="btn small" data-edit-clause="${esc(key)}">Notu düzenle</button>${clauseEditor(key,annotation)}</div>`).join('')}</div>`;
}
function relatedRecords(doc,rec){if(!rec||!(rec.kind==='IR'||rec.kind==='DR'||rec.kind==='CS'))return [];const name=norm(rec.title),code=extractCode(rec.title),related=doc.records.filter(x=>x!==rec&&(x.kind==='AMC'||x.kind==='GM'||x.kind==='CS')&&(norm(x.parentIR)===name||(code&&norm(x.parentIR).startsWith(norm(code)+' '))));return related.slice(0,35);}
function findParentRule(doc,rec){
  if(!rec||!(rec.kind==='AMC'||rec.kind==='GM'||rec.kind==='CS')||!rec.parentIR)return null;
  const parent=norm(rec.parentIR);
  if(!parent)return null;
  return doc.records.find(r=>r!==rec&&(r.kind==='IR'||r.kind==='DR'||r.kind==='CS')&&norm(r.title)===parent)
    ||doc.records.find(r=>r!==rec&&(r.kind==='IR'||r.kind==='DR'||r.kind==='CS')&&extractCode(r.title)&&parent.startsWith(norm(extractCode(r.title))+' '))
    ||null;
}

function refreshDetail(){
  const el=document.getElementById('readerDetail');if(!el||!activeDoc)return;
  const r=activeDoc.records.find(x=>x.key===state.selectedKey);
  if(!r){el.innerHTML='<div class="empty-state">Seçilecek kayıt bulunamadı.</div>';return;}
  if(state.openClauseRecord!==r.key){state.openClause=null;state.openClauseRecord=r.key;}
  const a=getAnnotation(activeDoc.familyId,r),related=relatedRecords(activeDoc,r),parentRule=findParentRule(activeDoc,r),subcount=EasaClauses.countNotes(a),hierarchyTrusted=hasTrustedClauseHierarchy(activeDoc,r),profile=activeDoc.language==='tr'?clauseProfile(r):null;
  const dateMeta=getReleaseMeta(state.releaseId)?.legalDates, dateHint=!dateMeta?effectiveDateHint(activeDoc):null;
  const effectiveHtml=legalDateCardValue(r.effective,dateMeta?'Kullanıcı kaydı':(r.effective?'Kaynak XML':'') ,!r.effective?dateHint?.date:'');
  const applicabilityHtml=legalDateCardValue(r.applicability,dateMeta?'Kullanıcı kaydı':(r.applicability?'Kaynak XML':''));
  el.innerHTML=`${readerHistoryControls()}${parentRule?`<div class="parent-rule-link"><span>BAĞLI ANA GEREKLİLİK</span><button type="button" data-open-rule="${esc(parentRule.key)}" class="btn small parent-rule-button">${icon('back','sm')} ${esc(displayTitle(parentRule))}</button></div>`:''}<div class="detail-kicker">${pill(r.kind)}<span>${esc(r.path?.join(' › ')||r.category)}</span></div><h1>${esc(displayTitle(r))}</h1><div class="detail-desc">${esc(activeDoc.title)} · ${esc(slugDate(activeDoc.published))}</div><div class="detail-controls"><button class="btn small" data-action="toggle-bookmark">${icon('bookmark','sm')}${a.bookmarked?'Yer iminden çıkar':'Yer imlerine ekle'}</button><button class="btn small" data-action="copy-rule">${icon('copy','sm')}Metni kopyala</button><button class="btn small" data-action="publish-current">${icon('file','sm')}Derlemeye ekle</button><button class="btn small" data-action="map-current">${icon('layers','sm')}Eşleştir</button><button class="btn small" data-action="temporal-current">${icon('calendar','sm')}Yürürlük / geçiş kaydı</button><button class="btn small" data-action="download-rule">${icon('download','sm')}TXT indir</button><button class="btn small" data-action="print-rule">${icon('print','sm')}Yazdır</button><span class="text-id">ID: ${esc(r.erules||r.id)}</span></div><div class="detail-meta"><div class="detail-meta-box"><div class="detail-meta-label">Düzenleyici kaynak</div><div class="detail-meta-val">${esc(r.source||'Belirtilmemiş')}</div></div><div class="detail-meta-box"><div class="detail-meta-label">Uygulanabilirlik tarihi</div><div class="detail-meta-val">${applicabilityHtml}</div></div><div class="detail-meta-box"><div class="detail-meta-label">Yürürlüğe giriş</div><div class="detail-meta-val">${effectiveHtml}</div></div></div>${activeDoc.language==='tr'?`<div class="legal-dates-actions"><span>Yürürlük ve uygulanabilirlik tarihlerini ilk yüklemeden sonra da düzenleyebilirsin. Tarihler mevzuat metninden ayrı saklanır.</span>${btn('Tarihleri düzenle','edit-release-dates','small','calendar')}</div>`:''}<div class="body-label">ORİJİNAL DÜZENLEME METNİ · ${activeDoc.language==='tr'?'TR':'EN'}</div>${profile?`<div class="clause-status"><span><b>Not hedefleri:</b> ${profile.count[0]} fıkra · ${profile.count[1]} bent · ${profile.count[2]} alt bent</span><small>Uygulama kodu: v${esc(window.ERULES_APP_BUILD||'bilinmiyor')} · Kaynak şema: ${esc(getReleaseMeta(state.releaseId)?.schema||'belirtilmemiş')}</small>${profile.total&&!hierarchyTrusted?`<span class="chip amber">Hiyerarşi doğrulanmalı</span>`:''}${getReleaseMeta(state.releaseId)?.rawFileId?`<button type="button" class="btn small" data-action="tr-check-structure">${icon('search','sm')} Kaynak XML ile kontrol et</button>`:''}</div>`:''}${profile&&profile.count[1]===0?`<div class="hierarchy-hint is-missing-bents">${icon('alert','sm')} <span><b>Bentler kayıtlı madde yapısında görünmüyor.</b> Bu nedenle not alanları sadece fıkralar için açılıyor olabilir. <b>Kaynak XML ile kontrol et</b> ile asıl arşivdeki hiyerarşiyi karşılaştırın. Bu kontrol mevcut notları değiştirmez.</span></div>`:''}${!hierarchyTrusted?`<div class="hierarchy-hint">${icon('info','sm')} Bu sürümde güvenilir alt gereklilik numaralandırması doğrulanamadı. Önce <b>Buluttan yenile</b>, sorun sürerse <b>XML hiyerarşisini güncelle</b> işlemini kullanın. Orijinal dosyayı veya notlarınızı silmeyin.</div>`:''}<div class="legal-text" id="currentRuleText">${renderBlocks(r.blocks,a,hierarchyTrusted,activeDoc.language==='tr')}</div>${renderClauseNotebook(r.blocks,a,hierarchyTrusted,activeDoc.language==='tr')}${related.length?`<section class="related-wrap"><div class="body-label">BAĞLANTILI AMC / GM / CS (${related.length})</div><div class="related-items">${related.map(x=>`<button class="related-link" data-open-rule="${esc(x.key)}">${pill(x.kind)}<span>${esc(displayTitle(x))}</span>${icon('chevron','sm')}</button>`).join('')}</div></section>`:''}<section class="notes-wrap"><div class="note-row">${icon('notebook')}<b>Bu maddeye ilişkin notlarım</b><span class="muted" style="margin-left:auto;font-size:10px">${subcount?subcount+' alt gereklilik notu · ':''}Sürümden bağımsız</span></div><textarea class="form-field" id="ruleNote" placeholder="Genel inceleme notu, yorum veya takip edilmesi gereken hususlar…">${esc(a.note||'')}</textarea><div style="display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:10px"><span id="noteStatus" class="inline-hint">${a.updatedAt?'Son kayıt: '+esc(shortDate(a.updatedAt)):''}</span>${btn('Genel notu kaydet','save-note','primary small','check')}</div></section>${renderOrphanClauseNotes(r.blocks,a)}<div class="info-strip" style="margin-top:20px">${icon('info')}<span>Bu kayıt ${esc(shortDate(activeDoc.published))} tarihli ${activeDoc.language==='tr'?'Türkiye mevzuatı':'EASA eRules'} sürümünden alınmıştır. Alt notlar madde kimliği ve bent numarası ile ilişkilidir. Yeni sürümlerde aynı numara farklı bir içeriğe karşılık gelirse kontrol edin. Hukuki uygulanabilirlik ve güncellik resmî düzenlemelerden doğrulanmalıdır.</span></div>`;
}
function renderSearchShell(){document.getElementById('screen').innerHTML=uiPage('Tüm mevzuatta ara','Birden fazla EASA yayınında madde kodu, kavram, düzenleme veya metin araması yapın.','ORTAK ARAMA MOTORU')+`<div class="panel"><div class="toolbar"><div class="form-search" style="flex:1;min-width:220px">${icon('search')}<input id="globalQuery" class="form-field" style="width:100%" placeholder="Örn. safety management, ERCS, ARO.GEN.305…" value="${esc(state.globalQuery)}" aria-label="Tüm mevzuatta ara" /></div><label class="sr-only" for="globalFamily">Yayın</label><select class="form-field" id="globalFamily"><option value="ALL">Tüm yayınlar</option>${familyRows.map(f=>`<option value="${esc(f.id)}" ${state.globalFamily===f.id?'selected':''}>${esc(short(f.title.replace('Easy Access Rules for ','') ,34))}</option>`).join('')}</select><label class="sr-only" for="globalKind">Kayıt türü</label><select class="form-field" id="globalKind">${['ALL','IR','DR','AMC','GM','CS','OTHER'].map(k=>`<option value="${k}" ${state.globalKind===k?'selected':''}>${k==='ALL'?'Tüm türler':k}</option>`).join('')}</select></div><div class="inline-hint" id="globalStatus">Yüklü aktif sürümlerde aranır. Arşivlenmiş sürümler karşılaştırma ekranındadır.</div></div><div id="globalResults" style="margin-top:15px"></div>`;runGlobalSearch().catch(showError);}
async function runGlobalSearch(){const el=document.getElementById('globalResults'),status=document.getElementById('globalStatus');if(!el)return;const q=norm(state.globalQuery);if(!q){el.innerHTML=`<div class="empty-state" style="background:#fff;border-radius:12px;border:1px solid var(--border)">${icon('search')}<b>Bir terim veya madde kodu yazın</b>Bulut kütüphanenizdeki kayıtlı yayınların etkin sürümlerinde arama yapabilirsiniz.</div>`;status.textContent='Arama yalnızca etkin seçili sürümlerde yapılır.';return;}const stamp=q+'|'+state.globalKind+'|'+state.globalFamily;state._searchStamp=stamp;status.textContent='Kütüphane taranıyor…';el.innerHTML='<div class="loading"><div><div class="spinner"></div>Sonuçlar hazırlanıyor…</div></div>';let results=[];const tokens=q.split(' ').filter(Boolean);for(const f of familyRows){if(state.globalFamily!=='ALL'&&f.id!==state.globalFamily)continue;let doc;try{doc=await getDoc(f.active);}catch(e){if(state._searchStamp!==stamp)return;status.textContent='Mevzuat verisi Drive’dan indirilemedi.';el.innerHTML=`<div class="empty-state">${icon('alert')}<b>Bulut dosyası okunamadı</b>${esc(e.message)}<div style="margin-top:12px">${btn('Drive bağla','drive','primary','cloud')}</div></div>`;return;}for(const rec of doc.records){if(state.globalKind!=='ALL'&&rec.kind!==state.globalKind)continue;const title=norm(displayTitle(rec)),body=norm(rec.plain),source=norm(rec.source);if(tokens.every(t=>title.includes(t)||body.includes(t)||source.includes(t))){const score=tokens.reduce((n,t)=>n+(title.includes(t)?20:0)+(norm(extractCode(rec.title)).includes(t)?10:0)+(source.includes(t)?5:0),0);results.push({familyId:f.id,releaseId:doc.versionId,title:displayTitle(rec),recordKey:rec.key,rec,docTitle:f.title,score});}}}
if(state._searchStamp!==stamp||state.view!=='search')return;results.sort((a,b)=>b.score-a.score||a.docTitle.localeCompare(b.docTitle)||a.title.localeCompare(b.title));state.searchMatches=results;status.textContent=results.length.toLocaleString('tr-TR')+' eşleşme · '+familyRows.length+' yayının seçili sürümleri';drawGlobalResults();}
function excerptWithQuery(text,query){const s=String(text||'').replace(/\s+/g,' ');const t=norm(query).split(' ')[0];const ix=norm(s).indexOf(t);const p=ix>=0?Math.max(0,ix-80):0;return (p>0?'…':'')+short(s.slice(p),260);}
function drawGlobalResults(){const el=document.getElementById('globalResults');if(!el)return;const arr=state.searchMatches||[];const shown=arr.slice(0,state.globalLimit);el.innerHTML=`<div class="global-results">${shown.map(x=>`<button class="result-card" data-global-open="${esc(x.familyId)}" data-record-key="${esc(x.recordKey)}" data-release-id="${esc(x.releaseId)}"><div class="result-row-top">${pill(x.rec.kind)}<span class="chip">${esc(short(x.docTitle.replace(/^Easy Access Rules for /i,''),50))}</span><span class="chip">${esc(short(x.rec.category,50))}</span></div><div class="result-title">${htmlHighlighted(x.title,state.globalQuery)}</div><div class="result-sub">${esc(x.rec.source||'EASA eRules')} · ${esc(shortDate(getReleaseMeta(x.releaseId)?.published))}</div><div class="result-snippet">${htmlHighlighted(excerptWithQuery(x.rec.plain,state.globalQuery),state.globalQuery)}</div></button>`).join('')||'<div class="empty-state">Eşleşme bulunamadı.</div>'}</div>${arr.length>shown.length?`<div style="text-align:center;margin-top:20px">${btn('Daha fazla sonuç göster ('+(arr.length-shown.length)+')','more-global','','plus')}</div>`:''}`;}
function renderBookmarks(){const anns=[...annotations.values()].filter(a=>a.bookmarked||a.note?.trim()||EasaClauses.countNotes(a)).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));let rows=[];for(const a of anns){const [familyId,key]=a.id.split('::');const fam=getFamily(familyId);rows.push({a,fam,familyId,key});}document.getElementById('screen').innerHTML=uiPage('Yer imlerim ve notlarım','Maddelerin genel notları ve alt gereklilik notları burada birlikte listelenir.','KİŞİSEL ÇALIŞMA ALANI')+`<div class="section-heading"><h2>${anns.length} kayıt</h2><span class="hint">${pinnedCount()} yer imi</span></div><div class="global-results">${rows.map(({a,fam,familyId,key})=>`<div class="result-card" style="cursor:default"><div class="result-row-top"><span class="chip ${a.bookmarked?'teal':''}">${icon('bookmark','sm')} ${a.bookmarked?'Yer imi':'Not'}</span><span class="chip">${esc(fam?.title||'Kütüphaneden kaldırılmış yayın')}</span></div><div class="result-title">${esc(a.title||key.replace(/^e:/,''))}</div>${a.note?.trim()?`<div class="result-snippet" style="white-space:pre-wrap">${esc(short(a.note,400))}</div>`:''}${EasaClauses.countNotes(a)?`<div class="subnote-summary"><b>${EasaClauses.countNotes(a)} alt gereklilik notu</b>${Object.entries(a.subnotes||{}).filter(([,v])=>EasaClauses.noteText(v).trim()).slice(0,3).map(([k,v])=>`<div><span>${esc(v?.reference||v?.label||k)}</span> ${esc(short(EasaClauses.noteText(v),180))}</div>`).join('')}</div>`:''}<div class="pub-bottom" style="margin-top:10px"><span>Güncelleme: ${esc(shortDate(a.updatedAt))}</span>${fam?`<button class="btn small" data-open-annotation="${esc(familyId)}" data-record-key="${esc(key)}">Maddeye git ${icon('chevron','sm')}</button>`:'<span class="chip amber">Yayın bulunamadı</span>'}</div></div>`).join('')||`<div class="panel"><div class="empty-state">${icon('bookmark')}<b>Henüz kayıt yok</b>Bir mevzuat maddesinin içinden yer imi ekleyebilir veya not yazabilirsiniz.</div></div>`}</div>`;}
function renderVersions(){const groups=familyRows.map(f=>`<div class="version-group"><div class="version-group-header"><div><h3>${esc(f.title)}</h3><div class="sub">${f.releases.length} arşivlenmiş sürüm · ${f.releases[0]?.count.toLocaleString('tr-TR')} kayıt (en yeni)</div></div><div class="page-actions"><button class="btn small" data-compare-family="${esc(f.id)}">${icon('compare','sm')} Karşılaştır</button><button class="btn primary small" data-open-family="${esc(f.id)}">${icon('file','sm')} Aç</button></div></div><div class="version-group-body table-scroll"><table class="data-table"><thead><tr><th>Yayın tarihi</th><th>Madde sayısı</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>${f.releases.map(r=>`<tr><td><b>${esc(shortDate(r.published))}</b><div class="inline-hint">${esc(short(r.guid||'',30))}</div></td><td>${r.count.toLocaleString('tr-TR')}</td><td>${r.versionId===f.active?'<span class="chip green">Aktif sürüm</span>':'<span class="chip">Arşiv</span>'}</td><td><div class="row-buttons"><button class="btn small" data-open-release="${esc(r.versionId)}" data-family-id="${esc(f.id)}">Görüntüle</button>${r.versionId!==f.active?`<button class="btn small" data-activate-release="${esc(r.versionId)}" data-family-id="${esc(f.id)}">Aktif yap</button>`:''}<button class="btn small" data-download-raw="${esc(r.versionId)}" title="Yapılandırılmış XML dosyasını Drive'dan indir">XML indir</button>${f.id.startsWith('tr-')?`<button class="btn small" data-edit-release-dates="${esc(r.versionId)}">Tarihleri düzenle</button>`:''}<button class="btn small" data-temporal-release="${esc(r.versionId)}" data-temporal-family="${esc(f.id)}">Yürürlük / geçiş</button>${r.sourceFileId?`<button class="btn small" data-download-source="${esc(r.versionId)}" title="Orijinal Word/PDF kaynağını Drive'dan indir">Orijinal ${esc(/\.pdf$/i.test(r.sourceName||'')?'PDF':/\.docx$/i.test(r.sourceName||'')?'Word':'dosya')}</button>`:''}<button class="btn small danger" data-remove-release="${esc(r.versionId)}" aria-label="Sürümü sil">${icon('trash','sm')}</button></div></td></tr>`).join('')}</tbody></table></div></div>`).join('');document.getElementById('screen').innerHTML=uiPage('Sürüm yönetimi','Her mevzuat ailesinin sürümlerini ayrı saklayın; yeni ve eski metinleri karşılaştırın.','MEVZUAT ARŞİVİ',btn('Yeni mevzuat yükle','upload','primary','upload')+btn('Katalog yedeği','backup','','download'))+`${groups||'<div class="panel">Henüz bir mevzuat sürümü bulunamadı.</div>'}<div class="info-strip">${icon('info')}<div>Yeni XML yüklendiğinde yayın kimliği üzerinden ait olduğu mevzuat ailesine eklenir. Tarihi daha yeni olan sürüm varsayılan olarak aktif olur. Sürümler arasındaki değişiklikler metin/metadata düzeyinde hesaplanır; hukuki yorum içermez.</div></div>`;}
function renderCompareShell(){const f=getFamily(state.diffFamily);if(!f){nav('versions');return;}if(!state.diffNew)state.diffNew=f.releases[0]?.versionId;if(!state.diffOld)state.diffOld=f.releases[1]?.versionId||f.releases[0]?.versionId;const options=(sel)=>f.releases.map(r=>`<option value="${esc(r.versionId)}" ${r.versionId===sel?'selected':''}>${esc(shortDate(r.published))}</option>`).join('');document.getElementById('screen').innerHTML=uiPage('Sürüm karşılaştırması',esc(f.title),'DEĞİŞİKLİK ANALİZİ',btn('Sürüm listesine dön','go-versions','','back'))+`<div class="panel"><div class="toolbar"><div><label class="inline-hint" for="diffOld">Eski sürüm</label><select class="form-field" id="diffOld" style="min-width:225px">${options(state.diffOld)}</select></div>${icon('compare','lg')}<div><label class="inline-hint" for="diffNew">Yeni sürüm</label><select class="form-field" id="diffNew" style="min-width:225px">${options(state.diffNew)}</select></div>${btn('Karşılaştır','start-compare','primary','compare')}</div><div class="inline-hint">Eşleştirmede EASA ERulesId kimliği, gerektiğinde düzenleyici kaynak ve başlık birlikte kullanılır. Değişen kayıtların tarih veya kaynak metaverileri de karşılaştırılır.</div></div><div id="compareResults"></div>`;if(state.diffRows.length)drawCompareResults();}
function naturalRecordKey(r){return norm([r.category,r.source,r.path?.join('>'),r.title].join('|'));}
function compareDocs(oldDoc,newDoc){const oldById=new Map(oldDoc.records.map((r,i)=>[r.key,{r,i}]));const newById=new Map(newDoc.records.map((r,i)=>[r.key,{r,i}]));const newNatural=new Map();newDoc.records.forEach((r,i)=>{const k=naturalRecordKey(r);if(!newNatural.has(k))newNatural.set(k,[]);newNatural.get(k).push({r,i});});const visited=new Set(),rows=[];const contentKey=r=>JSON.stringify([r.title,r.plain,r.kind,r.source,r.applicability,r.effective,r.category,r.path]);
for(const old of oldDoc.records){let newEntry=newById.get(old.key);if(!newEntry||visited.has(newEntry.i)){newEntry=(newNatural.get(naturalRecordKey(old))||[]).find(e=>!visited.has(e.i));}if(newEntry){visited.add(newEntry.i);const newRec=newEntry.r;const status=contentKey(old)===contentKey(newRec)?'unchanged':'changed';rows.push({status,old,new:newRec,title:displayTitle(newRec),category:newRec.category});}else rows.push({status:'removed',old,new:null,title:displayTitle(old),category:old.category});}
newDoc.records.forEach((r,i)=>{if(!visited.has(i))rows.push({status:'added',old:null,new:r,title:displayTitle(r),category:r.category});});return rows;}
async function runCompare(){if(state.diffOld===state.diffNew){showToast('Karşılaştırmak için iki farklı sürüm seçin.','warn');return;}const el=document.getElementById('compareResults');el.innerHTML='<div class="loading"><div><div class="spinner"></div>Sürümler karşılaştırılıyor…</div></div>';const [oldDoc,newDoc]=await Promise.all([getDoc(state.diffOld),getDoc(state.diffNew)]);state.diffRows=compareDocs(oldDoc,newDoc);state.diffSelected=state.diffRows.findIndex(r=>r.status==='changed');if(state.diffSelected<0)state.diffSelected=state.diffRows.findIndex(r=>r.status!=='unchanged');if(state.diffSelected<0)state.diffSelected=0;state.diffFilter='CHANGES';drawCompareResults();}
const STATUS_LABEL={added:'Eklendi',removed:'Kaldırıldı',changed:'Değişti',unchanged:'Aynı'};
function statusPill(s){const classes={added:'green',removed:'red',changed:'amber',unchanged:''};return `<span class="chip ${classes[s]}">${STATUS_LABEL[s]}</span>`;}
function drawCompareResults(){const el=document.getElementById('compareResults');if(!el)return;const stats={added:0,removed:0,changed:0,unchanged:0};state.diffRows.forEach(r=>stats[r.status]++);const filters=['CHANGES','changed','added','removed','unchanged','ALL'];const filterText={CHANGES:'Yalnızca farklı',ALL:'Tümü',changed:'Değişen',added:'Eklenen',removed:'Kaldırılan',unchanged:'Aynı'};el.innerHTML=`<div class="section-heading"><h2>Karşılaştırma sonuçları</h2><div class="compare-stats">${statusPill('added')} ${stats.added} ${statusPill('removed')} ${stats.removed} ${statusPill('changed')} ${stats.changed} <span class="chip">Aynı ${stats.unchanged}</span></div></div><div class="toolbar">${filters.map(f=>`<button class="filter-chip ${state.diffFilter===f?'active':''}" data-diff-filter="${f}">${filterText[f]}</button>`).join('')}</div><div class="diff-layout"><div class="diff-list" id="diffItems"></div><div class="diff-preview" id="diffPreview"></div></div>`;drawDiffList();}
function visibleDiffIndexes(){return state.diffRows.map((r,i)=>({...r,i})).filter(r=>state.diffFilter==='ALL'||state.diffFilter==='CHANGES'&&r.status!=='unchanged'||r.status===state.diffFilter);}
function drawDiffList(){const el=document.getElementById('diffItems');if(!el)return;const rows=visibleDiffIndexes();if(rows.length&&!rows.some(r=>r.i===state.diffSelected))state.diffSelected=rows[0].i;el.innerHTML=rows.slice(0,800).map(r=>`<button class="diff-item ${r.i===state.diffSelected?'active':''}" data-diff-index="${r.i}"><div style="display:flex;gap:8px;align-items:center;justify-content:space-between"><b>${esc(short(r.title,98))}</b>${statusPill(r.status)}</div><small>${esc(short(r.category,75))}</small></button>`).join('')+(rows.length>800?'<div class="inline-hint" style="padding:12px">İlk 800 kayıt gösteriliyor; filtreyi daraltın.</div>':'')||'<div class="empty-state">Bu filtrede farklı kayıt yok.</div>';drawDiffPreview();}
function diffMarked(oldTxt,newTxt,isOld){if(!oldTxt&&!newTxt)return '';if(!oldTxt)return esc(newTxt);if(!newTxt)return esc(oldTxt);const a=String(oldTxt),b=String(newTxt),limit=Math.min(a.length,b.length);let start=0;while(start<limit&&a[start]===b[start])start++;let endA=a.length-1,endB=b.length-1;while(endA>=start&&endB>=start&&a[endA]===b[endB]){endA--;endB--;}const t=isOld?a:b,stop=isOld?endA:endB;return esc(t.slice(0,start))+(isOld?'<del>':'<ins>')+esc(t.slice(start,stop+1))+(isOld?'</del>':'</ins>')+esc(t.slice(stop+1));}
function drawDiffPreview(){const el=document.getElementById('diffPreview');if(!el)return;const row=state.diffRows[state.diffSelected];if(!row){el.innerHTML='<div class="empty-state">Karşılaştırılacak kayıt bulunamadı.</div>';return;}let oldTxt=row.old?.plain||'',newTxt=row.new?.plain||'';el.innerHTML=`<div class="result-row-top">${statusPill(row.status)} ${row.new?pill(row.new.kind):row.old?pill(row.old.kind):''}</div><h3 class="compact-head">${esc(row.title)}</h3><div class="inline-hint" style="margin-bottom:16px">${esc(row.category)} · ${esc(row.new?.source||row.old?.source||'EASA')}</div><div class="comparison-columns"><div class="comparison-pane"><header>${icon('history','sm')} ESKİ SÜRÜM · ${esc(shortDate(getReleaseMeta(state.diffOld)?.published))}</header><div class="diff-text">${row.old?diffMarked(oldTxt,newTxt,true):'<i>Bu sürümde kayıt yok.</i>'}</div><div class="inline-hint" style="margin-top:13px">Uygulanabilirlik: ${esc(row.old?.applicability||'—')}</div></div><div class="comparison-pane"><header>${icon('file','sm')} YENİ SÜRÜM · ${esc(shortDate(getReleaseMeta(state.diffNew)?.published))}</header><div class="diff-text">${row.new?diffMarked(oldTxt,newTxt,false):'<i>Bu sürümde kayıt yok.</i>'}</div><div class="inline-hint" style="margin-top:13px">Uygulanabilirlik: ${esc(row.new?.applicability||'—')}</div></div></div><div class="info-strip" style="margin-top:16px">${icon('info')}<span>İşaretli alanlar iki XML sürümü arasındaki metin farkını gösterir. Yalnızca madde numarası veya içeriğin değişmesi mevzuatın mutlaka yürürlüğe girdiği anlamına gelmez.</span></div>`;}
function renderSettings(){
  const status=cloudConfigStatus(),cfg=status.config;
  const configured=EasaCloud.configured(cfg),u=EasaCloud.user();
  const fields=[['apiKey','Firebase API Key'],['authDomain','Auth Domain'],['projectId','Project ID'],['appId','App ID']]
    .map(([k,title])=>`<label class="cloud-label">${title}<input class="form-field" name="${k}" value="${esc(cfg[k]||'')}" placeholder="${esc(k==='authDomain'?'proje.firebaseapp.com':k)}" autocomplete="off" required></label>`).join('');
  // Keep the config export action visible regardless of whether settings are
  // supplied by GitHub (published) or by the existing browser (local).
  const configActions=configured
    ? btn('config.js indir','export-config','primary','download') + btn('Kodunu kopyala','copy-config','','copy')
    : '';
  const common=uiPage('Hesap ve bağlantı','Google hesabınızla giriş yapın; mevzuatlarınız Firebase ve Google Drive üzerinden cihazlar arasında senkronize edilir.','BULUT HESABI',configActions);
  const setup=status.source==='published'?`
    <div class="section-heading"><h2>Firebase bağlantısı</h2><span class="chip green">GitHub üzerinden otomatik</span></div>
    <div class="config-success">${icon('check','lg')}<div><b>Hazır: bu cihazda Firebase bilgisi girmenize gerek yok.</b><br>
    <span>Proje: <code>${esc(cfg.projectId)}</code> · Kaynak: <code>config.js</code></span><br>
    <span>Farklı bir telefonda ya da bilgisayarda aynı GitHub Pages adresini açıp Google hesabınızla giriş yapabilirsiniz. Bu durumda config.js dosyasını yeniden yüklemeniz gerekmez; üstteki "config.js indir" düğmesi isteğe bağlı yedek almak içindir.</span></div></div>
    ${status.different?`<div class="info-strip">${icon('info')}<div>Bu cihazda eski bir yerel proje ayarı da var. GitHub'daki yapılandırma öncelikli kullanılır. Geçerli proje <b>${esc(cfg.projectId)}</b>; yerel ayarlar veri silinmeden korunur.</div></div>`:''}
    <details class="advanced-config"><summary>Teknik bağlantı bilgileri</summary><p>Firebase Project ID: <code>${esc(cfg.projectId)}</code><br>
    Auth Domain: <code>${esc(cfg.authDomain)}</code></p><p>Bu bilgileri değiştirmek isterseniz GitHub deposunun kök dizinindeki <code>config.js</code> dosyasını güncelleyin. API anahtarlarını ve App ID'yi her cihazda tekrar girmeniz gerekmez.</p></details>`:
    status.source==='local'?`
    <div class="section-heading"><h2>Tek seferlik cihazlar arası kurulum</h2><span class="chip amber">Yalnızca bu cihazda kayıtlı</span></div>
    <p>Firebase bağlantınız <b>${esc(cfg.projectId)}</b> projesine çalışıyor, ancak bilgiler henüz GitHub Pages üzerinden paylaşılmıyor. Telefonunuzun aynı ayarları otomatik alması için aşağıdaki işlemi <b>bir kez</b> yapmanız yeterli.</p>
    <div class="setup-steps"><div><b>1</b><span>Bu bilgisayardan <strong>config.js indir</strong> düğmesine basın. Dosya mevcut çalışan Firebase ayarlarınızı içerir.</span></div>
    <div><b>2</b><span>GitHub deposunun <strong>kök dizinindeki config.js</strong> dosyasını indirdiğiniz dosyayla değiştirip kaydedin. <code>src/</code> içine koymayın.</span></div>
    <div><b>3</b><span>GitHub Pages güncellendikten sonra telefondan aynı adresi açın. Artık yalnızca <strong>Google ile giriş</strong> yapmanız gerekir.</span></div></div>
    <p class="inline-hint">Üstteki <strong>config.js indir</strong> düğmesi mevcut tarayıcı ayarlarınızdan dosyayı oluşturur; alternatif olarak <strong>Kodunu kopyala</strong> seçeneğini kullanabilirsiniz.</p>
    <p class="inline-hint">Firebase Web App yapılandırması gizli sunucu anahtarı değildir. Ancak Google OAuth client secret, erişim belirteci, parola veya servis hesabı anahtarı bu dosyaya eklenmemelidir.</p>
    <details class="advanced-config"><summary>Gelişmiş: bu cihazdaki Firebase bilgilerini düzenle</summary><form id="firebaseForm" class="cloud-form">${fields}<button class="btn primary" type="submit">Bu cihazda kaydet</button></form><p class="inline-hint">Bu alanlar yalnızca bu tarayıcıda saklanır. Diğer cihazlarda tekrar girmemek için yukarıdaki config.js aktarımını tamamlayın.</p></details>`:`
    <div class="section-heading"><h2>İlk bağlantı kurulumu</h2><span class="chip amber">Yapılandırma bulunamadı</span></div>
    <p>Bu cihaz henüz paylaşılan <code>config.js</code> dosyasını alamadı. Kütüphanenin daha önce çalıştığı <b>bilgisayardan</b> <strong>Hesap ve bağlantı → config.js indir</strong> adımını uygulayın ve dosyayı GitHub depo köküne yükleyin. Sonrasında bu cihazda ayar girmenize gerek kalmayacak.</p>
    <details class="advanced-config"><summary>Alternatif: ilk kurulumu bu cihazda manuel yap</summary><p class="muted">Firebase Console → Project settings → Your apps → Web app bölümünden Web App bilgilerini girebilirsiniz. Bu işlem yalnızca bu cihaz içindir.</p><form id="firebaseForm" class="cloud-form">${fields}<button class="btn primary" type="submit">Bu cihazda kaydet</button></form></details>`;
  document.getElementById('screen').innerHTML=common+`
    <div class="setting-grid">
    <section class="panel"><div class="pub-icon">${icon('cloud')}</div><h3>Google hesabı ve Drive</h3>
      <p>${u?'Oturum: <b>'+esc(u.email||u.uid)+'</b>':'Henüz Google hesabıyla giriş yapılmadı.'}</p>
      <p>Drive: <b>${EasaCloud.driveReady()?'Bağlı':'Bağlantı bekliyor'}</b>. Güvenlik nedeniyle Drive yetkisi gerektiğinde yeniden alınabilir.</p>
      <div class="settings-actions">${configured?btn(u?'Drive erişimini yenile':'Google ile giriş','signin','primary','cloud'):btn('İlk bağlantı kurulumu','go-settings','','settings')}${u?btn('Drive klasörünü aç','open-drive','','external'):''}</div></section>
    <section class="panel"><div class="pub-icon">${icon('download')}</div><h3>Katalog yedeği</h3>
      <p>Mevzuat kataloğunu, notlarınızı ve yer imlerinizi JSON olarak indirir. <b>Orijinal XML dosyaları Drive'da kalır.</b></p>
      ${btn('Katalog yedeğini indir','backup','primary','download')}${u?btn('Notları yedekten aktar','restore','','upload'):''}</section>
    <section class="panel"><div class="pub-icon">${icon('settings')}</div><h3>Yerel önbellek</h3>
      <p>${persistent?'Okunan mevzuatlar bu cihazda IndexedDB ile önbelleğe alınır.':'IndexedDB kullanılamıyor; okumak için Drive bağlantısı gerekebilir.'}</p>
      <span class="chip ${persistent?'green':'amber'}">${persistent?'Önbellek hazır':'Önbellek kapalı'}</span></section>
    <section class="panel"><div class="pub-icon">${icon('info')}</div><h3>Mevzuat kaynağı</h3>
      <p>EASA eRules XML ve Türkiye mevzuatına ait XML, Word, PDF dosyaları desteklenir. Kaynak sürümleri ayrı izlenir.</p><span class="chip">v3.13.0 · TR XML Şeması v2.2</span></section></div>
    <section class="panel cloud-config-panel">${setup}</section>
    <div class="info-strip">${icon('info')}<div>Orijinal XML, DOCX ve PDF dosyalarınız Google Drive'da, mevzuat kayıtları ve notlarınız Firebase'de saklanır. Bu güncelleme mevcut verileri taşımaz veya silmez. Firebase bağlantı bilgileri herkese açık GitHub Pages üzerinden paylaşılacağı için erişim güvenliği Firestore kuralları ve Google hesap izinleriyle sağlanmalıdır.</div></div>`;
}

async function renderScreen(){document.getElementById('breadcrumbs').innerHTML=breadcrumb();updateSidebar();switch(state.view){case 'library':initLibrary();break;case 'reader':await renderReader();break;case 'search':renderSearchShell();break;case 'bookmarks':renderBookmarks();break;case 'versions':renderVersions();break;case 'publish':if(window.EasaPublisherUI?.render)await EasaPublisherUI.render();else document.getElementById('screen').innerHTML='<div class="panel"><h3>Yayın Oluşturucu modülü bulunamadı</h3><p>GitHub içindeki src/publisher-ui.js dosyasını kontrol edin.</p></div>';break;case 'mappings':if(window.EasaMappingsUI?.render)await EasaMappingsUI.render();else document.getElementById('screen').innerHTML='<div class="panel"><h3>Eşleştirme modülü bulunamadı</h3><p>GitHub içindeki src/mappings-ui.js dosyasını kontrol edin.</p></div>';break;case 'temporal':if(window.EasaTemporalUI?.render)await EasaTemporalUI.render();else document.getElementById('screen').innerHTML='<div class="panel"><h3>Yürürlük takip modülü bulunamadı</h3><p>GitHub içindeki src/temporal-ui.js dosyasını kontrol edin.</p></div>';break;case 'compare':renderCompareShell();break;case 'settings':renderSettings();break;default:initLibrary();}}
async function parseFile(file,onProgress){
  const header=await file.slice(0,4096).text();
  if(/<(?:[A-Za-z][\w.-]*:)?legislation[\s>]/.test(header)){
    onProgress?.(20,'Türkiye mevzuatı hiyerarşisi okunuyor…');
    return parseTrXml(await file.text(),onProgress);
  }
  return parseEasaFileWithWorker(file,onProgress);
}
function parseEasaFileWithWorker(file,onProgress){return new Promise(async(resolve,reject)=>{let worker=null,src=null;try{if(window.EASA_PARSER_WORKER_SOURCE){src=URL.createObjectURL(new Blob([window.EASA_PARSER_WORKER_SOURCE],{type:'text/javascript'}));worker=new Worker(src);}else worker=new Worker(new URL('./src/parser.worker.js',document.baseURI));worker.onmessage=e=>{const v=e.data;if(v.type==='progress')onProgress?.(v.percent,v.label);else if(v.type==='success'){worker.terminate();if(src)URL.revokeObjectURL(src);resolve(v.doc);}else if(v.type==='error'){worker.terminate();if(src)URL.revokeObjectURL(src);reject(new Error(v.message));}};worker.onerror=e=>{worker.terminate();if(src)URL.revokeObjectURL(src);reject(Error('XML işleyici hatası: '+e.message));};worker.postMessage({file});}catch(err){if(worker)worker.terminate();if(src)URL.revokeObjectURL(src);try{const doc=parseEasaXml(await file.text(),onProgress);resolve(doc);}catch(error){reject(error);}}});}
async function importFiles(files){if(!files?.length)return;if(!EasaCloud.user())throw Error('XML yüklemek için Google hesabınızla oturum açın.');if(!EasaCloud.driveReady())throw Error('Önce Drive bağla ile Google Drive erişimini etkinleştirin.');const list=[...files].filter(f=>/\.xml$/i.test(f.name));if(!list.length)throw Error('EASA eRules veya yapılandırılmış Türkiye mevzuatı XML (.xml) dosyası seçin.');modal(`<h2>${icon('upload')} XML dosyaları buluta aktarılıyor</h2><p id="progressLabel">Dosyalar kontrol ediliyor…</p><div class="progress-track"><div class="progress-fill" id="progressFill"></div></div><div class="inline-hint" id="progressCount">0 / ${list.length}</div>`,true);const errors=[],added=[],skipped=[];for(let i=0;i<list.length;i++){const f=list[i],label=document.getElementById('progressLabel'),bar=document.getElementById('progressFill'),count=document.getElementById('progressCount');count.textContent=`${i+1} / ${list.length} dosya`;try{if(f.size>280*1024*1024)throw Error('Dosya 280 MB sınırını aşıyor.');const doc=await parseFile(f,(pct,txt)=>{label.textContent=short(f.name,54)+' · '+txt;bar.style.width=(((i+(pct*.40)/100)/list.length)*100)+'%';});if(doc.metadata?.trSchemaVersion==='2.2'&&doc.metadata?.reviewStatus!=='confirmed')throw Error('XML v2.2 taslağı henüz kaynak kontrolüyle onaylanmadı. Word/PDF aktarımında yapı editörü ve son onay aşamasını tamamlayın.');if(releaseRows.some(r=>r.versionId===doc.versionId)){skipped.push(doc.title+' ('+shortDate(doc.published)+')');continue;}label.textContent='Sıkıştırılıyor: '+short(f.name,52);const {binary,compressed}=await compressJson(doc);const meta=await EasaCloud.uploadVersion(doc,f,binary,compressed,(pct,txt)=>{label.textContent=short(f.name,50)+' · '+txt;bar.style.width=(((i+0.40+pct*.60/100)/list.length)*100)+'%';});const key=EasaCloud.user().uid+'|'+doc.versionId;try{await storePut('releases',{...rowForDoc(doc,binary,compressed,meta),versionId:key});}catch(e){console.warn('İçe aktarma önbelleğe yazılamadı:',e);}cache.set(key,doc);const previous=getFamily(doc.familyId);if(!previous||String(doc.published)>String(previous.current?.published))await EasaCloud.saveActive(doc.familyId,doc.versionId);added.push(doc.title+' ('+shortDate(doc.published)+')');releaseRows.push(meta);buildFamilies();}catch(err){errors.push(f.name+': '+(err.message||String(err)));}finally{bar.style.width=(((i+1)/list.length)*100)+'%';}}await refreshMetadata();modalLocked=false;closeModal();if(added.length)showToast(added.length+' XML sürümü Google Drive ve Firebase’e kaydedildi.');if(skipped.length)showToast(skipped.length+' sürüm zaten bulutta kayıtlı.','warn');if(errors.length)modal(`<h2>${icon('alert')} Yükleme uyarıları</h2><p>${errors.map(s=>esc(s)).join('<br>')}</p><div class="modal-actions">${btn('Kapat','close-modal','primary')}</div>`);if(state.view==='reader'&&state.familyId&&getFamily(state.familyId)){state.releaseId=activeMeta(state.familyId).versionId;state.selectedKey=null;}if(state.view==='compare')state.diffRows=[];await renderScreen();}



// v3.10.4: Compare the CURRENT saved article with the archived source (not with
// a hardcoded SHY-OLAY sample).  Never rewrite a legal text or any annotation
// during diagnosis.  Only an explicitly approved, text-identical block repair
// can update the processed data pointer.
function legalTextEqual(a,b){return String(a||'').replace(/\s+/g,' ').trim()===String(b||'').replace(/\s+/g,' ').trim();}
function hierarchyCounts(rec){return clauseProfile(rec).count;}
function countsLabel(count){return `${count[0]} fıkra · ${count[1]} bent · ${count[2]} alt bent`;}
function currentHierarchyTarget(){
 const r=selectedRecord(), meta=getReleaseMeta(state.releaseId);
 if(!r||!activeDoc||activeDoc.language!=='tr')throw Error('Lütfen önce Türk mevzuatında bir madde açın.');
 if(!meta)throw Error('Mevzuat sürümü bulut kataloğunda bulunamadı.');
 if(!EasaCloud.driveReady())throw Error('Kaynak hiyerarşisini doğrulamak için Drive bağlantısını yenileyin.');
 return {r,meta,doc:activeDoc};
}
function hierarchyMessage(title,body,controls){
 modal(`<h2>${icon('layers')} ${esc(title)}</h2><p style="line-height:1.65">${body}</p><div class="modal-actions">${controls}</div>`,false);
}
function downloadTrHierarchyDiagnostic(){
 const {r,meta}=currentHierarchyTarget();
 const nodes=EasaClauses.outline(r.blocks||[]).filter(x=>x.type==='clause');
 const report={appVersion:window.ERULES_APP_BUILD,code:activeDoc.code,language:activeDoc.language,releaseDate:activeDoc.published,
   recordKey:r.key,article:r.title,storedBlocks:r.blocks?.length||0,
   outlineCount:hierarchyCounts(r), sourceXmlAvailable:!!meta.rawFileId,originalDocumentAvailable:!!meta.sourceFileId,
   sourceType:meta.sourceName?.split('.').pop()||'',
   trMarkerEngine:{version:window.EasaClauses?.version||'eski/belirsiz',bent:!!window.EasaClauses?.marker?.('a) Deneme'),altBent:!!window.EasaClauses?.marker?.('1) Deneme')},
   preview:nodes.slice(0,10).map(x=>({level:x.level,anchor:x.anchor,label:x.label})),
   sourceCheck:trHierarchyRecovery?{from:trHierarchyRecovery.from,count:trHierarchyRecovery.sourceCount,compatible:trHierarchyRecovery.compatible,reason:trHierarchyRecovery.reason}:null};
 saveFile('Mevzuat_Hiyerarsi_Tani.json',JSON.stringify(report,null,2),'application/json;charset=utf-8');
}
function downloadTrCandidateXml(){
 if(!trHierarchyRecovery?.xml)throw Error('Önce kaynakla hiyerarşi kontrolünü yapın.');
 saveFile('TR_Mevzuat_Yeniden_Ayrismis_Taslak.xml',trHierarchyRecovery.xml,'application/xml;charset=utf-8');
}
async function checkTrHierarchyFromSource(from='xml'){
 const {r,meta,doc}=currentHierarchyTarget();trHierarchyRecovery=null;
 if(from==='original'&&!meta.sourceFileId)throw Error('Bu sürümün orijinal Word/PDF dosyası Drive’da kayıtlı değil.');
 if(from==='xml'&&!meta.rawFileId)throw Error('Kaynak XML Drive’da kayıtlı değil.');
 const saved={releaseId:state.releaseId,key:r.key};
 modal(`<h2>Kaynak belge hiyerarşisi kontrol ediliyor</h2><p id="trHierarchyProgress">${from==='xml'?'Orijinal XML':'Orijinal Word / PDF'} Google Drive’dan indiriliyor…</p><div class="progress-track"><div class="progress-fill" id="trHierarchyProgressBar" style="width:12%"></div></div>`,true);
 try{
  let sourceDoc, xmlText='';
  if(from==='xml'){
    const blob=await EasaCloud.getXmlFile(meta.rawFileId);
    xmlText=await blob.text();
    sourceDoc=parseTrXml(xmlText);
  }else{
    const binary=await EasaCloud.getFile(meta.sourceFileId);
    if(meta.sourceSha256&&await EasaCloud.sha256(binary)!==meta.sourceSha256)throw Error('Orijinal Word/PDF dosyasının bütünlük kontrolü başarısız.');
    const name=meta.sourceName||'kaynak.pdf';
    const file=new File([binary],name,{type:meta.sourceMime||(/\.pdf$/i.test(name)?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document')});
    const extraction=await EasaTrDocuments.readFile(file,(n,msg)=>{
      const el=document.getElementById('trHierarchyProgress');if(el)el.textContent=msg;
      const bar=document.getElementById('trHierarchyProgressBar');if(bar)bar.style.width=(12+n*.7)+'%';
    });
    const options={code:doc.code,title:doc.title,publicationDate:doc.published,
      gazetteNumber:doc.metadata?.gazetteNumber||'',effectiveDate:doc.metadata?.effectiveDate||'',
      issuer:doc.metadata?.issuer||'',sourceUrl:doc.metadata?.sourceUrl||'',
      filename:name,sha256:meta.sourceSha256||''};
    const parsed=EasaTrDocuments.parseText(extraction.lines,options);
    if(parsed.critical?.length)throw Error('Orijinal dosya yeniden ayrıştırılırken yapısal sorun: '+parsed.critical.join('; '));
    xmlText=EasaTrDocuments.makeXml(parsed,options,{extraction});
    sourceDoc=parseTrXml(xmlText);
  }
  if(state.releaseId!==saved.releaseId||state.selectedKey!==saved.key)throw Error('Kontrol sırasında seçili mevzuat değişti. Yeniden deneyin.');
  if(sourceDoc.familyId!==doc.familyId||sourceDoc.code!==doc.code)throw Error('Arşivdeki kaynak, seçili mevzuat ailesiyle uyuşmuyor. Hiçbir kayıt değiştirilmedi.');
  if(from==='xml'&&sourceDoc.versionId!==meta.versionId)throw Error('Arşiv XML içeriğinin sürüm kimliği katalogla uyuşmuyor. Başka sürümün hükümlerini yanlışlıkla bağlamamak için onarım durduruldu.');
  const next=sourceDoc.records.find(x=>x.key===r.key);
  if(!next)throw Error('Kaynak dosyada aynı madde kimliği bulunamadı. Mevcut kayıt korunuyor.');
  const oldCount=hierarchyCounts(r),nextCount=hierarchyCounts(next);
  const oldNodes=EasaClauses.outline(r.blocks||[]).filter(x=>x.type==='clause');
  const nextNodes=EasaClauses.outline(next.blocks||[]).filter(x=>x.type==='clause');
  const anchors=new Map(nextNodes.map(x=>[x.anchor,x]));
  const savedNotes=getAnnotation(doc.familyId,r)?.subnotes||{};
  const brokenNotes=Object.keys(savedNotes).filter(k=>!anchors.has(k)&&EasaClauses.noteText(savedNotes[k]).trim());
  const reason=[];
  if(!legalTextEqual(r.plain,next.plain))reason.push('Mevcut ve yeniden çıkarılmış madde metni birebir aynı değil');
  if(!legalTextEqual(r.title,next.title))reason.push('Madde başlığı değişmiş');
  if(brokenNotes.length)reason.push(`${brokenNotes.length} kayıtlı alt notun numarası yeni yapıda bulunamadı`);
  if(nextCount[1]<=oldCount[1]&&nextCount[2]<=oldCount[2])reason.push('Kaynak belgede daha fazla bent veya alt bent tanınmadı');
  const compatible=reason.length===0;
  const merged=compatible?{...doc,records:doc.records.map(x=>x.key===r.key?{...x,blocks:next.blocks}:x),parseSchema:4}:null;
  trHierarchyRecovery={releaseId:saved.releaseId,recordKey:saved.key,from,sourceCount:nextCount,
      priorCount:oldCount,compatible,reason,merged,xml:xmlText,originalNodes:oldNodes.length};
  const info=`<b>Kayıtlı madde:</b> ${esc(countsLabel(oldCount))}<br><b>${from==='xml'?'Arşiv XML':'Orijinal Word/PDF'}:</b> ${esc(countsLabel(nextCount))}<br><small>${esc(r.title)}</small>`;
  const common=btn('Tanı raporunu indir','tr-diagnostic','','download')+
      (from==='xml'&&meta.sourceFileId?btn('Orijinal Word/PDF’yi de kontrol et','tr-check-original','','file'):'');
  if(!compatible){
    hierarchyMessage('Kaynak yapısı karşılaştırıldı',info+`<div class="hierarchy-compare-warning"><b>İşlenmiş kayıt değiştirilmedi.</b><ul>${reason.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div><p>Mevzuat metninin veya kayıtlı notların yanlış bir hükme bağlanmaması için otomatik onarım yapılmadı.</p>`,
      common+btn('Kontrol amaçlı XML indir','tr-download-candidate','','download')+btn('Kapat','close-modal','primary'));
  }else{
    hierarchyMessage('Bentler için güvenli onarım mümkün',info+`<p>İki sürümün <b>madde başlığı ve hüküm metni aynı</b>; yalnızca ayrıştırılmış fıkra/bent blokları farklı. Kaydedilmiş genel notlar ve alt not kimlikleri korunacak. Diğer maddeler, orijinal XML/PDF ve önceki işlenmiş dosya silinmeyecek.</p>`,
      common+btn('Onayla: bu maddenin bentlerini bulutta düzelt','tr-apply-repair','primary','check')+btn('İptal','close-modal'));
  }
 }catch(e){modalLocked=false;closeModal();throw e;}
}
async function applyTrHierarchyRecovery(){
 const pending=trHierarchyRecovery;
 if(!pending||!pending.compatible||!pending.merged)throw Error('Önce kaynak XML ile uyumlu bir madde yapısını doğrulayın.');
 if(state.releaseId!==pending.releaseId||state.selectedKey!==pending.recordKey)throw Error('Seçili madde değişmiş. Yeniden kaynak kontrolü yapın.');
 const {r,meta}=currentHierarchyTarget();
 const note=document.getElementById('ruleNote'),original=getAnnotation(activeDoc.familyId,r).note||'';
 if(note&&note.value!==original)throw Error('Genel madde notunda kaydedilmemiş değişiklik var. Önce notu kaydedin.');
 if(!confirm(`${r.title}\n\n${countsLabel(pending.priorCount)} → ${countsLabel(pending.sourceCount)}\n\nYalnızca bu maddenin işlenmiş bent hiyerarşisi güncellenecek. Orijinal XML/PDF, diğer maddeler ve Firebase notları silinmeyecek. İşleme devam edilsin mi?`))return;
 modal(`<h2>Bent hiyerarşisi güncelleniyor</h2><p id="trHierarchyProgress">İşlenmiş veri hazırlanıyor…</p><div class="progress-track"><div class="progress-fill" id="trHierarchyProgressBar"></div></div>`,true);
 try{
   const {binary,compressed}=await compressJson(pending.merged);
   const updated=await EasaCloud.reindexVersion(meta,pending.merged,binary,compressed,(n,msg)=>{
      const label=document.getElementById('trHierarchyProgress'),bar=document.getElementById('trHierarchyProgressBar');
      if(label)label.textContent=msg;if(bar)bar.style.width=n+'%';
   });
   const key=EasaCloud.user().uid+'|'+pending.releaseId;
   cache.set(key,pending.merged);
   try{await storePut('releases',{...rowForDoc(pending.merged,binary,compressed,updated),versionId:key});}
   catch(e){console.warn('Yerel onarım önbelleği güncellenemedi',e);}
   trHierarchyRecovery=null;
   await refreshMetadata();modalLocked=false;closeModal();await renderReader();
   showToast('Bent ve alt bent not hedefleri güncellendi. Mevcut notlar korundu.');
 }catch(e){modalLocked=false;closeModal();throw e;}
}

async function reindexCurrentRelease(){
  const releaseId=state.releaseId,meta=getReleaseMeta(releaseId);
  if(!meta)throw Error('Yeniden işlenecek sürüm bulunamadı.');
  if(!meta.rawFileId)throw Error('Bu sürüm için Google Drive’da orijinal XML bulunamadı.');
  if(!EasaCloud.driveReady())throw Error('İşlem için Google Drive bağlantısını yenileyin.');
  if(!needsHierarchyRepair(activeDoc,meta)){showToast('Bu sürümde doğrulanmış hiyerarşi zaten mevcut. Not hedefleri görünmüyorsa Buluttan yenile seçeneğini kullanın.');return;}
  if(!confirm(`${meta.title} (${shortDate(meta.published)}) sürümünün işlenmiş verisi orijinal XML üzerinden yeniden oluşturulacak.\n\nOrijinal XML, diğer sürümler ve notlar korunur. Büyük XML dosyaları için işlemi masaüstü bilgisayarda yapmanız önerilir. Devam edilsin mi?`))return;
  modal(`<h2>${icon('layers')} XML hiyerarşisi güncelleniyor</h2><p id="progressLabel">Google Drive orijinal XML dosyası indiriliyor…</p><div class="progress-track"><div class="progress-fill" id="progressFill"></div></div><p class="inline-hint">Önceki işlenmiş veri, güncelleme başarıyla tamamlanıncaya kadar korunur.</p>`,true);
  const label=document.getElementById('progressLabel'),bar=document.getElementById('progressFill');
  const move=(pct,text)=>{if(label)label.textContent=text;if(bar)bar.style.width=Math.min(100,pct)+'%';};
  try{
    const raw=await EasaCloud.getXmlFile(meta.rawFileId);
    if(raw.size>280*1024*1024)throw Error('Orijinal XML boyutu bu sürümün 280 MB işleme sınırını aşıyor.');
    move(13,'XML yeniden ayrıştırılıyor…');
    const parsed=await parseFile(raw,(n,text)=>move(13+n*.33,text));
    if(parsed.versionId!==meta.versionId)throw Error('Orijinal XML, katalogdaki sürüm kimliğiyle eşleşmiyor. Mevcut veriler değiştirilmedi.');
    move(48,'Yapılandırılmış metin sıkıştırılıyor…');
    const {binary,compressed}=await compressJson(parsed);
    const updated=await EasaCloud.reindexVersion(meta,parsed,binary,compressed,(pct,text)=>move(48+pct*.50,text));
    const cacheKey=EasaCloud.user().uid+'|'+releaseId;
    cache.set(cacheKey,parsed);if(cache.size>5)cache.delete(cache.keys().next().value);
    try{await storePut('releases',{...rowForDoc(parsed,binary,compressed,updated),versionId:cacheKey});}catch(err){console.warn('Yeni yerel önbellek güncellenemedi',err);}
    await refreshMetadata();modalLocked=false;closeModal();
    await renderScreen();
    showToast(updated.cleanupWarning?'Hiyerarşi güncellendi; eski işlenmiş dosya Drive’da kalmış olabilir.':'XML hiyerarşisi güncellendi. Notlar ve sürümler korundu.',updated.cleanupWarning?'warn':'');
  }catch(err){modalLocked=false;closeModal();throw err;}
}
// Only the local cached *processed* copy is discarded. All Firestore notes,
// published releases, source PDFs and Drive objects remain untouched.
async function reloadCurrentRelease(){
  if(!state.releaseId||!EasaCloud.user())throw Error('Önce mevzuatı ve Google hesabınızı açın.');
  if(!EasaCloud.driveReady())throw Error('Mevzuat verisini yeniden indirmek için Google Drive bağlantısını etkinleştirin.');
  const current=selectedRecord(),general=document.getElementById('ruleNote');
  if(current&&general&&general.value!==String(getAnnotation(activeDoc.familyId,current).note||'')
    &&!confirm('Genel madde notunda henüz kaydedilmemiş değişiklikler var. Veriyi yenilemeden önce kaydetmek ister misiniz? Kaydetmeden devam edilsin mi?'))return;
  const versionId=state.releaseId,recordKey=state.selectedKey,cacheKey=EasaCloud.user().uid+'|'+versionId;
  cache.delete(cacheKey);
  await storeDel('releases',cacheKey); // local IndexedDB only
  await refreshMetadata();
  if(state.view==='reader'&&state.releaseId===versionId){
    state.selectedKey=recordKey;
    await renderReader();
  }
  showToast('Mevzuatın işlenmiş verisi Google Drive’dan yeniden alındı. Mevcut notlar ve XML korundu.');
}
async function editReleaseDates(versionId){
 const meta=getReleaseMeta(versionId);if(!meta)throw Error('Mevzuat sürümü bulunamadı.');
 if(!meta.familyId?.startsWith('tr-'))throw Error('Bu ekran Türkiye mevzuatı tarihleri içindir. EASA madde tarihleri kaynak XML üzerinden izlenir.');
 if(!EasaCloud.user())throw Error('Tarihleri kaydetmek için hesabınızla oturum açın.');
 let doc=activeDoc?.versionId===versionId?activeDoc:null;
 if(!doc && EasaCloud.driveReady())try{doc=await getDoc(versionId);}catch(e){console.warn('Tarih önerisi için XML okunamadı:',e);}
 const suggested=effectiveDateHint(doc),current=meta.legalDates||null;
 const effective=current?current.effectiveDate:(doc?.metadata?.effectiveDate||suggested?.date||'');
 const applicable=current?current.applicabilityDate:(doc?.metadata?.applicabilityDate||'');
 const ref=current?current.reference:(suggested?.date?suggested.ref:'');
 const note=current?current.note:'';
 editingReleaseDates={versionId,revision:Number(current?.revision)||0};
 modal(`<div class="legal-date-dialog"><h2>${icon('calendar')} Mevzuat tarihlerini düzenle</h2>
  <p><b>${esc(meta.title)}</b><br>${esc(shortDate(meta.published))} tarihli sürüm. Bu işlem yalnızca Firebase'deki tarihlere ilişkin üst veriyi değiştirir.</p>
  ${suggested?.date?`<div class="date-extract-note"><b>Kaynak hükümden önerilen yürürlük:</b> ${esc(shortDate(suggested.date))}<br><span>${esc(suggested.ref)} · ${esc(suggested.reason)}. Bu tarih kaydedilmeden önce doğrulanmalıdır.</span><button type="button" class="btn small" id="useEffectiveSuggestion" data-suggest-date="${esc(suggested.date)}">Öneriyi al</button></div>`:`<div class="date-extract-note">Kaynak hükümden güvenilir tek bir yürürlük tarihi otomatik belirlenemedi. Tarihi resmî metne göre girin.</div>`}
  <form id="legalDatesForm" autocomplete="off" class="legal-dates-form">
    <label>Yürürlüğe giriş tarihi <input class="form-field" type="date" name="effectiveDate" value="${esc(effective)}"></label>
    <label>Uygulanabilirlik tarihi <input class="form-field" type="date" name="applicabilityDate" value="${esc(applicable)}"></label>
    <div class="legal-date-help">Uygulanabilirlik, yürürlükten farklı bir tarihte başlayabilir. Mevzuatta ayrı bir tarih belirtilmiyorsa boş bırakabilirsiniz; otomatik olarak yürürlük tarihiyle eşitlenmez.</div>
    <label>Kaynak madde / dayanak <input class="form-field" name="reference" maxlength="300" placeholder="Örn. MADDE 28 – Yürürlük" value="${esc(ref)}"></label>
    <label>Açıklama (isteğe bağlı) <textarea class="form-field" rows="3" maxlength="1500" name="note" placeholder="Örn. Yayım tarihi + 6 ay. Geçiş hükmü ayrı değerlendirilir.">${esc(note)}</textarea></label>
  </form><div class="modal-actions">${btn('İptal','close-modal')} ${btn('Tarihleri kaydet','save-release-dates','primary','check')}</div></div>`,false);
}
async function saveEditedReleaseDates(){
 const editing=editingReleaseDates,form=document.getElementById('legalDatesForm');
 if(!editing||!form)return;
 const data=Object.fromEntries(new FormData(form));
 if(!window.EasaTrDates?.validDate)throw Error('TR tarih doğrulama modülü bulunamadı: src/tr-dates.js');
 for(const field of ['effectiveDate','applicabilityDate'])if(data[field]&&!window.EasaTrDates.validDate(data[field]))throw Error('Geçersiz tarih: '+field);
 const updated=await EasaCloud.saveReleaseDates(editing.versionId,data,editing.revision);
 const release=getReleaseMeta(editing.versionId);if(release)release.legalDates=updated;
 const cacheKey=EasaCloud.user().uid+'|'+editing.versionId;cache.delete(cacheKey);
 editingReleaseDates=null;closeModal();
 if(state.view==='reader'&&state.releaseId===editing.versionId){activeDoc=await getDoc(editing.versionId);refreshDetail();}
 else if(state.view==='versions')renderVersions();
 showToast("Mevzuat tarihleri Firebase'e kaydedildi. Kaynak XML ve önceki notlar değişmedi.");
}
async function exportBackup(){if(!EasaCloud.user())throw Error('Önce bulut hesabına giriş yapın.');const drafts=await EasaCloud.listPublicationDrafts();const mappings=await EasaCloud.listMappings();const temporalEvents=await EasaCloud.listTemporalEvents();const data={format:'easa-erules-cloud-manifest',schema:3,createdAt:new Date().toISOString(),uid:EasaCloud.user().uid,releases:releaseRows.map(({stats,...r})=>({...r,stats})),annotations:[...annotations.values()],publicationDrafts:drafts,mappings,temporalEvents,active:Object.fromEntries([...settings].filter(([k])=>k.startsWith('active:')))};saveFile(`EASA_Bulut_Katalog_Yedek_${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),'application/json;charset=utf-8');showToast('Katalog, notlar ve kayıtlı derlemeler yedeklendi. Orijinal XML dosyaları Drive’da kalır.');}
async function restoreBackup(file){if(!file)return;if(!EasaCloud.user())throw Error('Önce bulut hesabına giriş yapın.');if(file.size>30*1024*1024)throw Error('Katalog yedeği 30 MB sınırını aşıyor.');const data=JSON.parse(await file.text());if(data.format!=='easa-erules-cloud-manifest'||data.schema!==3)throw Error('Yalnızca v3 katalog yedeği destekleniyor. XML verisi içeren v2 yedeklerini doğrudan buluta aktaramazsınız.');if(data.uid!==EasaCloud.user().uid)throw Error('Bu yedek farklı bir kullanıcı hesabına ait.');const ann=Array.isArray(data.annotations)?data.annotations:[];const drafts=Array.isArray(data.publicationDrafts)?data.publicationDrafts:[];const mappings=Array.isArray(data.mappings)?data.mappings:[];const temporalEvents=Array.isArray(data.temporalEvents)?data.temporalEvents:[];if(!confirm(`${ann.length} not/yer imi ve ${drafts.length} kayıtlı derleme ve ${mappings.length} mevzuat eşleştirmesi ve ${temporalEvents.length} yürürlük/geçiş kaydı ve ${Array.isArray(data.releases)?data.releases.filter(r=>r?.legalDates).length:0} tarih kaydı değerlendirilecek. Var olan derlemelerin üzerine yazılmayacak. Devam edilsin mi?`))return;let count=0;for(const a of ann){if(!a?.id||typeof a.id!=='string')continue;const old=annotations.get(a.id);if(!old||String(a.updatedAt||'')>String(old.updatedAt||'')){await EasaCloud.saveAnnotation(a);count++;}}const active=data.active||{};for(const [key,id] of Object.entries(active)){const family=key.startsWith('active:')?key.slice(7):null;if(family&&getFamily(family)?.releases.some(r=>r.versionId===id))await EasaCloud.saveActive(family,id);}const existing=await EasaCloud.listPublicationDrafts();const known=new Set(existing.map(x=>x.id));let restoredDrafts=0,skippedDrafts=0;for(const d of drafts){if(!d||typeof d.id!=='string'||known.has(d.id)){skippedDrafts++;continue;}try{await EasaCloud.savePublicationDraft(d,0);known.add(d.id);restoredDrafts++;}catch(err){console.warn('Yedekten derleme atlandı:',d?.id,err);skippedDrafts++;}}const oldMappings=await EasaCloud.listMappings();const mappingIds=new Set(oldMappings.map(x=>x.id));let restoredMappings=0;
  for(const mapping of mappings){if(!mapping?.id||mappingIds.has(mapping.id))continue;
    try{await EasaCloud.saveMapping(mapping,0);restoredMappings++;mappingIds.add(mapping.id);}catch(e){console.warn('Yedekten eşleştirme atlandı',e);}
  }
  // v3.11.2: Import temporal records only when the current release exists. Never
  // overwrite an existing event; all records remain tied to their original XML version.
  const existingTemporal=await EasaCloud.listTemporalEvents();const temporalIds=new Set(existingTemporal.map(x=>x.id));
  let restoredTemporal=0,skippedTemporal=0;
  for(const event of temporalEvents){
    if(!event?.id||temporalIds.has(event.id)||!getReleaseMeta(event.versionId)||getReleaseMeta(event.versionId).familyId!==event.familyId){skippedTemporal++;continue;}
    try{await EasaCloud.saveTemporalEvent(event,0);temporalIds.add(event.id);restoredTemporal++;}
    catch(e){console.warn('Yedekten zaman kaydı atlandı:',event?.id,e);skippedTemporal++;}
  }
  // v3.11.1: Restore missing legal-date metadata only for already-existing releases.
  // Never replace dates present on the current cloud version. The Drive contents
  // and legal text remain unchanged; each imported entry needs owner confirmation.
  let restoredDates=0,skippedDates=0;
  for(const saved of (Array.isArray(data.releases)?data.releases:[])){
    if(!saved?.versionId||!saved.legalDates)continue;
    const live=getReleaseMeta(saved.versionId);
    if(!live||live.legalDates||!live.familyId?.startsWith('tr-')){skippedDates++;continue;}
    try{
      const newDates=await EasaCloud.saveReleaseDates(saved.versionId,saved.legalDates,0);
      live.legalDates=newDates;
      cache.delete(EasaCloud.user().uid+'|'+saved.versionId);
      restoredDates++;
    }catch(e){console.warn('Yedekten tarih kaydı atlandı:',saved.versionId,e);skippedDates++;}
  }
  EasaPublisherUI.resetSavedCache();await EasaMappingsUI.refresh();if(window.EasaTemporalUI?.refresh)await EasaTemporalUI.refresh();await refreshMetadata();await renderScreen();showToast(count+' not/yer imi ve '+restoredDrafts+' derleme ve '+restoredMappings+' eşleştirme ve '+restoredTemporal+' yürürlük/geçiş olayı ve '+restoredDates+' tarih kaydı aktarıldı'+(skippedDrafts?' · '+skippedDrafts+' derleme atlandı':'')+(skippedDates?' · '+skippedDates+' tarih kaydı atlandı':'')+(skippedTemporal?' · '+skippedTemporal+' zaman kaydı atlandı':'')+'.');}
async function removeRelease(id){const meta=getReleaseMeta(id);if(!meta)return;if(!EasaCloud.driveReady())throw Error('Silme işlemi için Google Drive bağlantısı gereklidir.');const title=`${meta.title} – ${shortDate(meta.published)}`;if(!confirm(`DİKKAT: Bu sürüm Firebase kataloğundan ve Google Drive'dan kalıcı olarak silinecek!\n\n${title}\n\nDiğer sürümler korunur. Bu işlem geri alınamaz. Devam edilsin mi?`))return;const result=await EasaCloud.removeVersion(meta);const key=EasaCloud.user().uid+'|'+id;await storeDel('releases',key);cache.delete(key);await refreshMetadata();if(state.view==='reader'&&state.releaseId===id){state.familyId=getFamily(meta.familyId)?.id||null;state.releaseId=state.familyId?getFamily(state.familyId).active:null;if(!state.familyId)state.view='library';}showToast(result.orphaned?'Katalogdan silindi; Drive’da bazı artık dosyalar kalmış olabilir.':'Sürüm ve arşivlenmiş kaynak dosyaları buluttan silindi.',result.orphaned?'warn':'');await renderScreen();}
function selectedRecord(){return activeDoc?.records.find(r=>r.key===state.selectedKey);}
async function toggleBookmark(){const r=selectedRecord();if(!r)return;const id=annotId(activeDoc.familyId,r);const before=getAnnotation(activeDoc.familyId,r);await updateAnnotation(id,{bookmarked:!before.bookmarked,title:displayTitle(r)});refreshDetail();showToast(!before.bookmarked?'Madde yer imlerine eklendi.':'Yer imi kaldırıldı.');}
async function saveNote(){const r=selectedRecord(),textarea=document.getElementById('ruleNote');if(!r||!textarea)return;const id=annotId(activeDoc.familyId,r);await updateAnnotation(id,{note:textarea.value,title:displayTitle(r)});const hint=document.getElementById('noteStatus');if(hint)hint.textContent='Kaydedildi · '+shortDate(new Date().toISOString());showToast('Madde notu kaydedildi.');}
async function saveClauseNote(anchor){
  const r=selectedRecord(),textarea=document.getElementById('clauseNoteDraft');
  if(r&&!hasTrustedClauseHierarchy(activeDoc,r))throw Error('Bu maddenin fıkra/bent hiyerarşisi doğrulanamadı. XML hiyerarşisini güncelleyin.');
  if(!r||!textarea||state.openClause!==anchor||state.openClauseRecord!==r.key)return;
  const text=textarea.value;
  if(text.length>12000)throw Error('Alt gereklilik notu en fazla 12.000 karakter olabilir.');
  const id=annotId(activeDoc.familyId,r),old=getAnnotation(activeDoc.familyId,r);
  const all={...(old.subnotes||{})};
  const block=EasaClauses.outline(r.blocks).find(b=>b.type==='clause'&&b.anchor===anchor);
  if(!block && !Object.prototype.hasOwnProperty.call(all,anchor))throw Error('Alt gereklilik bu maddede bulunamadı.');
  if(!text.trim())delete all[anchor];
  else all[anchor]={text, label:block?.label||all[anchor]?.label||anchor, reference:block?clausePath(block,activeDoc.language==='tr'):all[anchor]?.reference||anchor, nodeType:block?clauseKind(block,activeDoc.language==='tr'):all[anchor]?.nodeType||'', sourcePreview:block?.text.slice(0,300)||all[anchor]?.sourcePreview||'',sourceFingerprint:block?EasaClauses.fingerprint(block.text):all[anchor]?.sourceFingerprint||'',updatedAt:new Date().toISOString()};
  await updateAnnotation(id,{subnotes:all,title:displayTitle(r)});
  state.openClause=null;refreshDetail();showToast(text.trim()?'Alt gereklilik notu Firebase’e kaydedildi.':'Alt gereklilik notu silindi.');
}
function editClauseNote(anchor){
  const general=document.getElementById('ruleNote'),r=selectedRecord();if(!r)return;
  if(!hasTrustedClauseHierarchy(activeDoc,r)){showToast('Bu maddenin hiyerarşisi doğrulanamadı; XML hiyerarşisini güncelleyin.','warn');return;}
  if(general&&general.value!==String(getAnnotation(activeDoc.familyId,r).note||'')&&!confirm('Genel madde notunuzda kaydedilmemiş değişiklikler var. Önce genel notu kaydedebilirsiniz. Değişiklikleri kaydetmeden devam edilsin mi?'))return;
  state.openClauseRecord=r.key;state.openClause=anchor;refreshDetail();
  const input=document.getElementById('clauseNoteDraft');if(input){input.focus({preventScroll:true});input.scrollIntoView({block:'nearest',behavior:'smooth'});}
}
function recordText(r){return `${displayTitle(r)}\nKaynak: ${r.source||'Resmî mevzuat'}\nYayın: ${activeDoc.title} (${shortDate(activeDoc.published)})\n\n${r.plain||''}`;}
async function copyRecord(){const r=selectedRecord();if(!r)return;const text=recordText(r);try{await navigator.clipboard.writeText(text);showToast('Madde metni panoya kopyalandı.');}catch{const area=document.createElement('textarea');area.value=text;document.body.appendChild(area);area.select();const ok=document.execCommand('copy');area.remove();showToast(ok?'Madde metni kopyalandı.':'Kopyalama kısıtlı: TXT indir seçeneğini kullanın.',ok?'':'warn');}}
function downloadRecord(){const r=selectedRecord();if(!r)return;saveFile(safeFilename(displayTitle(r))+'.txt',recordText(r));}

// v3.3: Keep the v3 localStorage key for a lossless migration from v3.2.
// A valid public config.js always takes priority on all devices; old local settings
// remain available as a fallback until the owner publishes the shared config.
const CLOUD_SETTINGS_KEY='easa-cloud-firebase-config-v3';
function localCloudConfig(){
  try {const cfg=JSON.parse(localStorage.getItem(CLOUD_SETTINGS_KEY)||'null');return EasaCloud.configured(cfg)?cfg:null;}
  catch {return null;}
}
function cloudConfigStatus(){
  const published=EasaCloud.configured(window.EASA_CONFIG)?window.EASA_CONFIG:null;
  const local=localCloudConfig();
  const config=published||local||{};
  return {config,source:published?'published':local?'local':'missing',published,local,
    different:!!(published&&local&&['apiKey','authDomain','projectId','appId'].some(k=>published[k]!==local[k]))};
}
function readCloudConfig(){return cloudConfigStatus().config;}
function sharedConfigText(cfg){
  if(!EasaCloud.configured(cfg))throw Error('Önce bu bilgisayarda geçerli Firebase bağlantısı bulunmalıdır.');
  // Firebase Web App identifiers are public client-side configuration. Never
  // export OAuth tokens, passwords, OAuth client secrets or service-account keys.
  const publicConfig=Object.fromEntries(['apiKey','authDomain','projectId','appId'].map(k=>[k,String(cfg[k]).trim()]));
  return '/* EASA eRules Hub v3.4 - paylaşılan Firebase Web App ayarları.\n'+
    '   GitHub Pages repo köküne config.js adıyla yükleyin.\n'+
    '   Bu dosyaya OAuth client secret, erişim belirteci veya servis hesabı anahtarı koymayın.\n*/\n'+
    'window.EASA_CONFIG = '+JSON.stringify(publicConfig,null,2)+';\n';
}
function exportSharedConfig(){
  const {config}=cloudConfigStatus();
  if(!EasaCloud.configured(config))throw Error('Bu cihazda Firebase ayarları bulunmuyor. Hâlihazırda giriş yaptığınız bilgisayardan tekrar deneyin.');
  saveFile('config.js',sharedConfigText(config),'application/javascript;charset=utf-8');
  showToast('config.js indirildi. GitHub deposunun kök dizinindeki config.js dosyasını bununla değiştirin.');
}
async function copySharedConfig(){
  const content=sharedConfigText(readCloudConfig());
  if(!navigator.clipboard?.writeText)throw Error('Bu tarayıcıda panoya kopyalama desteklenmiyor. config.js indir seçeneğini kullanın.');
  await navigator.clipboard.writeText(content);
  showToast('Firebase yapılandırması kopyalandı. GitHub’da config.js dosyasına yapıştırıp kaydedin.');
}
async function saveCloudConfig(data){
  const cfg={apiKey:String(data.apiKey||'').trim(),authDomain:String(data.authDomain||'').trim(),projectId:String(data.projectId||'').trim(),appId:String(data.appId||'').trim()};
  if(!EasaCloud.configured(cfg))throw Error('Firebase yapılandırmasında eksik veya geçersiz alan var.');
  if(EasaCloud.configured(window.EASA_CONFIG))throw Error('GitHub üzerinden paylaşılan Firebase ayarları etkin. Projeyi değiştirmek için GitHub\'daki config.js dosyasını düzenleyin.');
  localStorage.setItem(CLOUD_SETTINGS_KEY,JSON.stringify(cfg));
  showToast('Firebase ayarları bu tarayıcıya kaydedildi. Uygulama yeniden başlatılıyor.');
  location.reload();
}

async function syncCloud(){if(syncPromise)return syncPromise;syncPromise=(async()=>{EasaPublisherUI.reset();window.EasaTemporalUI?.reset?.();cache.clear();activeDoc=null;state.view='library';state.familyId=null;state.releaseId=null;await refreshMetadata();await renderScreen();})();try{return await syncPromise;}finally{syncPromise=null;}}
async function handleCloudUserChange(){try{await syncCloud();}catch(e){showError(e);}}
async function connectGoogle(){if(cloudStarting)return;cloudStarting=true;try{if(!cloudConnected){const cfg=readCloudConfig();if(!EasaCloud.configured(cfg)){nav('settings');throw Error('Önce GitHub üzerinde config.js bağlantısını yayımlayın veya Hesap ve bağlantı bölümünden ilk kurulumu yapın.');}await EasaCloud.init(cfg,handleCloudUserChange);cloudConnected=true;}await EasaCloud.signIn();await syncCloud();showToast('Google hesabı bağlandı; Drive dosya erişim izni doğrulandı.');}finally{cloudStarting=false;updateSidebar();}}
async function disconnectGoogle(){await EasaCloud.signOut();cache.clear();await syncCloud();showToast('Oturum kapatıldı. Bulut verileri korunur.');}
async function openDriveFolder(){if(!EasaCloud.driveReady())throw Error('Önce Drive hesabınızı bağlayın.');const folders=await EasaCloud.getOrCreateFolders();const url=await EasaCloud.getFolderUrl();if(!url)throw Error('Drive klasör bağlantısı bulunamadı.');window.open(url,'_blank','noopener,noreferrer');}
async function downloadOriginalXml(id){const row=getReleaseMeta(id);if(!row?.rawFileId)throw Error('Bu sürümün orijinal XML dosyası bulunamadı.');const data=await EasaCloud.getXmlFile(row.rawFileId);saveFile(row.rawName||'easa-original.xml',data,'application/xml');showToast('Orijinal XML indirildi.');}
async function downloadOriginalSource(id){const row=getReleaseMeta(id);if(!row?.sourceFileId)throw Error('Bu sürüm için Word/PDF kaynak dosyası arşivlenmemiş.');const bytes=await EasaCloud.getFile(row.sourceFileId);if(row.sourceSha256&&await EasaCloud.sha256(bytes)!==row.sourceSha256)throw Error('Orijinal kaynağın bütünlük doğrulaması başarısız.');saveFile(row.sourceName||'original-source',new Blob([bytes],{type:row.sourceMime||'application/octet-stream'}));showToast('Orijinal Word/PDF kaynağı indirildi.');}
async function uploadReviewedTrDoc(doc,xmlFile,sourceFile,onProgress){
 if(!EasaCloud.user()||!EasaCloud.driveReady())throw Error('Google hesabı ve Drive bağlantısı gereklidir.');
 if(releaseRows.some(r=>r.versionId===doc.versionId))throw Error('Bu mevzuatın aynı metin ve tarihteki sürümü zaten arşivlenmiş. Mevcut sürüme zarar verilmedi.');
 const sameDate=releaseRows.filter(r=>r.familyId===doc.familyId&&r.published===doc.published);
 if(sameDate.length&&!confirm('Bu mevzuatın aynı yayım tarihli bir sürümü zaten kayıtlı.\n\nEk ayrıştırması değiştiği için yeni işlenmiş sürüm AYRI kayıt olarak eklenecek. Eski kaynak, notlar ve eşleştirmeler silinmeyecek; ancak eski sürüme yazılmış notlar yeni kayda otomatik kopyalanmayacak.\n\nYeni kaydı oluşturmaya devam edilsin mi?'))throw Error('Yeni sürüm kaydı kullanıcı tarafından iptal edildi; eski kayıt korundu.');
 const {binary,compressed}=await compressJson(doc);
 const meta=await EasaCloud.uploadVersion(doc,xmlFile,binary,compressed,onProgress,sourceFile);
 const key=EasaCloud.user().uid+'|'+doc.versionId;
 try{await storePut('releases',{...rowForDoc(doc,binary,compressed,meta),versionId:key});}catch(e){console.warn('Önbellek yazılamadı',e);}
 cache.set(key,doc);
 const prior=getFamily(doc.familyId);
 if(!prior||String(doc.published)>=String(prior.current?.published||''))await EasaCloud.saveActive(doc.familyId,doc.versionId);
 await refreshMetadata();
 if(state.view==='reader'&&state.familyId===doc.familyId){state.releaseId=doc.versionId;state.selectedKey=null;}
 await renderScreen();showToast('Word/PDF ve XML Drive’a arşivlendi; yeni mevzuat sürümü eklendi.');
 return meta;
}


function handleAction(action){switch(action){case 'history-back':navigateRoute(-1);break;case 'history-forward':navigateRoute(1);break;case 'upload':if(!EasaCloud.user())return nav('settings');if(!EasaCloud.driveReady())return showToast('Mevzuat yüklemek için önce Drive bağla.','warn');document.getElementById('xmlFiles').click();break;case 'restore':document.getElementById('backupFile').click();break;case 'backup':exportBackup().catch(showError);break;case 'reindex-release':reindexCurrentRelease().catch(showError);break;case 'reload-release':reloadCurrentRelease().catch(showError);break;case 'tr-check-structure':checkTrHierarchyFromSource('xml').catch(showError);break;case 'tr-check-original':checkTrHierarchyFromSource('original').catch(showError);break;case 'tr-apply-repair':applyTrHierarchyRecovery().catch(showError);break;case 'tr-diagnostic':downloadTrHierarchyDiagnostic();break;case 'tr-download-candidate':downloadTrCandidateXml();break;case 'export-config':try{exportSharedConfig();}catch(e){showError(e);}break;case 'copy-config':copySharedConfig().catch(showError);break;case 'sync-cloud':syncCloud().then(()=>showToast('Bulut kataloğu güncellendi.')).catch(showError);break;case 'signin':connectGoogle().catch(showError);break;case 'drive':closeModal();connectGoogle().catch(showError);break;case 'signout':disconnectGoogle().catch(showError);break;case 'open-drive':openDriveFolder().catch(showError);break;case 'go-search':nav('search');break;case 'go-library':nav('library');break;case 'go-versions':nav('versions');break;case 'go-publish':nav('publish');break;case 'go-mappings':nav('mappings');break;case 'go-temporal':nav('temporal');break;case 'temporal-current':if(activeDoc&&selectedRecord()&&window.EasaTemporalUI?.choose){EasaTemporalUI.choose(state.familyId,state.releaseId,selectedRecord().key);nav('temporal');}break;case 'map-current':if(activeDoc&&selectedRecord()){EasaMappingsUI.choose(state.familyId,state.releaseId,selectedRecord().key);nav('mappings');}break;case 'publish-current':if(activeDoc&&selectedRecord()){EasaPublisherUI.choose(state.familyId,state.releaseId,selectedRecord().key);nav('publish');}break;case 'edit-release-dates':if(state.releaseId)editReleaseDates(state.releaseId).catch(showError);break;case 'save-release-dates':saveEditedReleaseDates().catch(showError);break;case 'go-settings':nav('settings');break;case 'more-reader':state.readerLimit+=90;refreshReaderList();break;case 'more-global':state.globalLimit+=70;drawGlobalResults();break;case 'toggle-bookmark':toggleBookmark().catch(showError);break;case 'save-note':saveNote().catch(showError);break;case 'copy-rule':copyRecord().catch(showError);break;case 'download-rule':downloadRecord();break;case 'print-rule':window.print();break;case 'start-compare':runCompare().catch(showError);break;case 'close-modal':closeModal();break;}}
function bindEvents(){document.addEventListener('click',e=>{const target=e.target.closest('button');if(!target)return;
if(target.dataset.view){nav(target.dataset.view);return;}if(target.dataset.editClause!==undefined){editClauseNote(target.dataset.editClause);return;}if(target.dataset.saveClause!==undefined){saveClauseNote(target.dataset.saveClause).catch(showError);return;}if(target.dataset.cancelClause!==undefined){state.openClause=null;refreshDetail();return;}if(target.dataset.action){handleAction(target.dataset.action);return;}
if(target.dataset.openFamily){openFamily(target.dataset.openFamily).catch(showError);return;}
if(target.dataset.openRelease){openFamily(target.dataset.familyId,target.dataset.openRelease).catch(showError);return;}
if(target.dataset.activateRelease){(async()=>{await setActive(target.dataset.familyId,target.dataset.activateRelease);showToast('Aktif mevzuat sürümü değiştirildi.');await renderScreen();})().catch(showError);return;}
if(target.dataset.temporalRelease){if(window.EasaTemporalUI?.choose){EasaTemporalUI.choose(target.dataset.temporalFamily,target.dataset.temporalRelease);nav('temporal');}else showError(Error('Yürürlük takip modülü yüklenmedi.'));return;}if(target.dataset.removeRelease){removeRelease(target.dataset.removeRelease).catch(showError);return;}if(target.dataset.downloadSource){downloadOriginalSource(target.dataset.downloadSource).catch(showError);return;}if(target.dataset.downloadRaw){downloadOriginalXml(target.dataset.downloadRaw).catch(showError);return;}if(target.dataset.editReleaseDates){editReleaseDates(target.dataset.editReleaseDates).catch(showError);return;}if(target.dataset.suggestDate){const input=document.querySelector('#legalDatesForm [name=effectiveDate]');if(input)input.value=target.dataset.suggestDate;return;}
if(target.dataset.openRule){openRuleInReader(target.dataset.openRule,target.classList.contains('related-link')||target.classList.contains('parent-rule-button'));return;}
if(target.dataset.readerKind){state.readerKind=target.dataset.readerKind;state.readerLimit=90;paintReaderChips();refreshReaderList();return;}
if(target.dataset.globalOpen){openFamily(target.dataset.globalOpen,target.dataset.releaseId,target.dataset.recordKey).catch(showError);return;}
if(target.dataset.openAnnotation){openFamily(target.dataset.openAnnotation,null,target.dataset.recordKey).catch(showError);return;}
if(target.dataset.compareFamily){state.diffFamily=target.dataset.compareFamily;state.diffOld=null;state.diffNew=null;state.diffRows=[];state.diffFilter='CHANGES';nav('compare');return;}
if(target.dataset.diffFilter){state.diffFilter=target.dataset.diffFilter;document.querySelectorAll('[data-diff-filter]').forEach(x=>x.classList.toggle('active',x.dataset.diffFilter===state.diffFilter));drawDiffList();return;}
if(target.dataset.diffIndex!==undefined){state.diffSelected=Number(target.dataset.diffIndex);drawDiffList();return;}
});
document.addEventListener('input',e=>{if(e.target.id==='readerQuery'){state.readerQuery=e.target.value;state.readerLimit=90;clearTimeout(pendingSearch);pendingSearch=setTimeout(()=>refreshReaderList(),170);}if(e.target.id==='globalQuery'){state.globalQuery=e.target.value;state.globalLimit=70;clearTimeout(pendingSearch);pendingSearch=setTimeout(()=>runGlobalSearch().catch(showError),250);}});
document.addEventListener('toggle',e=>{if(e.target.matches?.('.clause-notebook details'))state.clauseIndexOpen=e.target.open;},true);
document.addEventListener('change',e=>{if(e.target.id==='readerCategory'){state.readerCategory=e.target.value;state.readerLimit=90;refreshReaderList();}if(e.target.id==='readerVersion'){if(state.releaseId!==e.target.value){storeCurrentRoute();state.releaseId=e.target.value;state.selectedKey=null;state.readerQuery='';state.readerCategory='ALL';state.readerKind='ALL';state.openClause=null;state.openClauseRecord=null;pushRoute();renderReader().catch(showError);}}if(e.target.id==='globalFamily'){state.globalFamily=e.target.value;state.globalLimit=70;runGlobalSearch().catch(showError);}if(e.target.id==='globalKind'){state.globalKind=e.target.value;state.globalLimit=70;runGlobalSearch().catch(showError);}if(e.target.id==='diffOld')state.diffOld=e.target.value;if(e.target.id==='diffNew')state.diffNew=e.target.value;});
document.getElementById('xmlFiles').addEventListener('change',e=>{
 const files=[...e.target.files];e.target.value='';if(!files.length)return;
 const docs=files.filter(f=>/\.(docx|pdf|txt)$/i.test(f.name)),xml=files.filter(f=>/\.xml$/i.test(f.name));
 if(xml.length===files.length){importFiles(files).catch(err=>{modalLocked=false;closeModal();showError(err);});return;}
 if(docs.length===1&&files.length===1){if(!trImporterReady)return showError(Error('Word/PDF içe aktarma modülü yüklenemedi. GitHub deposunda src/tr-import-ui.js ve src/tr-document-import.js dosyalarının bulunduğunu kontrol edin. Ana kütüphane ve EASA XML aktarımı kullanılabilir.'));window.EasaTrImportUI.start(docs[0]).catch(showError);return;}
 showError(Error('Word/PDF mevzuatını kontrol etmek için her seferinde bir belge seçin. XML dosyalarını ise toplu yükleyebilirsiniz.'));
});document.getElementById('backupFile').addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';restoreBackup(f).catch(showError);});document.getElementById('menuButton').addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));document.getElementById('topQuery').addEventListener('keydown',e=>{if(e.key==='Enter'){state.globalQuery=e.target.value;nav('search');}});document.getElementById('modalLayer').addEventListener('click',e=>{if(e.target.id==='modalLayer')closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});document.addEventListener('submit',e=>{if(e.target.id==='firebaseForm'){e.preventDefault();const data=Object.fromEntries(new FormData(e.target));saveCloudConfig(data).catch(showError);}});
window.addEventListener('popstate',e=>{
  const route=e.state;
  if(!route?.[ROUTE_MARKER]||!routeTrail.ready)return;
  routeTrail.index=Number.isInteger(route.index)?route.index:0;
  if(route.snapshot)routeTrail.entries[routeTrail.index]=route.snapshot;
  restoreRoute(route.snapshot).catch(showError);
});
}
(async function startup(){
// Bind core controls before any optional module is configured. Previously an
// absent tr-import-ui.js raised ReferenceError and rendered every menu inert.
bindEvents();
window.ERULES_APP_EVENTS_READY=true;
if(window.EasaTrImportUI?.configure && window.EasaTrDocuments?.readFile && window.EasaTrSchema?.validateXml && window.EasaTrAnnexes?.splitSource){
  try{
    window.EasaTrImportUI.configure({modal,close:()=>{modalLocked=false;closeModal();},modalLocked:value=>{modalLocked=value;},toast:showToast,error:showError,saveFile,parseXml:parseTrXml,ready:()=>!!EasaCloud.user()&&EasaCloud.driveReady(),publish:uploadReviewedTrDoc});
    trImporterReady=true;
  }catch(err){console.error('TR import failed to initialise',err);window.erulesBootReport?.('Word/PDF içe aktarma modülü başlatılamadı: '+err.message);}
}else{
  const missing=[!window.EasaTrDocuments?.readFile?'src/tr-document-import.js':null,!window.EasaTrImportUI?.configure?'src/tr-import-ui.js':null,!window.EasaTrSchema?.validateXml?'src/tr-schema.js':null,!window.EasaTrAnnexes?.splitSource?'src/tr-annex.js':null].filter(Boolean);
  window.erulesBootReport?.('Word/PDF yükleme için gerekli dosya eksik veya çalışmıyor: '+missing.join(', ')+'. Güncelleme paketini aynı klasör yapısıyla GitHub’a yükleyin. Diğer menüler kullanılabilir.');
}
if(window.EasaPublisherUI?.configure){
  EasaPublisherUI.configure({families:()=>familyRows,loadDoc:getDoc,annotations:()=>annotations,loggedIn:()=>!!EasaCloud.user(),currentView:()=>state.view,date:shortDate,toast:showToast,error:showError,listDrafts:()=>EasaCloud.listPublicationDrafts(),saveDraft:(draft,expectedRevision)=>EasaCloud.savePublicationDraft(draft,expectedRevision),deleteDraft:(id)=>EasaCloud.deletePublicationDraft(id)});
}else window.erulesBootReport?.('Yayın Oluşturucu modülü yüklenemedi: src/publisher-ui.js.');
if(window.EasaMappingsUI?.configure){
  EasaMappingsUI.configure({families:()=>familyRows,loadDoc:getDoc,currentView:()=>state.view,loggedIn:()=>!!EasaCloud.user(),toast:showToast,error:showError,listMappings:()=>EasaCloud.listMappings(),saveMapping:(data,rev)=>EasaCloud.saveMapping(data,rev),deleteMapping:id=>EasaCloud.deleteMapping(id)});
}else window.erulesBootReport?.('Eşleştirme modülü yüklenemedi: src/mappings-ui.js.');
if(window.EasaTemporalUI?.configure && window.EasaTemporal?.suggest){
  EasaTemporalUI.configure({families:()=>familyRows,loadDoc:getDoc,currentView:()=>state.view,loggedIn:()=>!!EasaCloud.user(),
    toast:showToast,error:showError,saveFile,
    listEvents:()=>EasaCloud.listTemporalEvents(),
    saveEvent:(data,revision)=>EasaCloud.saveTemporalEvent(data,revision),
    deleteEvent:(id,revision)=>EasaCloud.deleteTemporalEvent(id,revision)});
}else window.erulesBootReport?.('Yürürlük ve geçiş modülü eksik: src/temporal.js veya src/temporal-ui.js.');

showLoading('Bulut kütüphanesi başlatılıyor…');
try{
  if(window.EASA_CONFIG_READY)await window.EASA_CONFIG_READY;
  await startDB();
  const config=readCloudConfig();
  if(EasaCloud.configured(config)){
    try{await EasaCloud.init(config,handleCloudUserChange);cloudConnected=true;}
    catch(e){showError(e);}
  }
  await refreshMetadata();
  await renderScreen();
  initRouteTrail();
  if(!persistent)showToast('Tarayıcı önbelleği geçici. Bulut verileri korunur ancak çevrimdışı okuma çalışmayabilir.','warn');
}catch(err){showError(err);nav('settings');}
})();
