/* Havacılık Mevzuatı Hub v3.12.2: PDF/DOCX -> reviewed v2.1 TR XML.
 * All publications require explicit human confirmation and browser structural
 * validation. The authoritative XSD can be checked offline using lxml.
 */
(function(root){
'use strict';
let api=null,session=null;
const D=root.EasaTrDocuments,S=root.EasaTrSchema;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeName=s=>String(s||'TR_Mevzuat').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,70);
function makeName(){return safeName(session?.opts.code)+'_'+(session?.opts.publicationDate||'tarihsiz')+'_v21.xml';}
function guessOpts(ext){
 const title=ext.suggestions.title||'',name=ext.filename.toLocaleUpperCase('tr-TR');
 let kind='yonetmelik';
 if(/GENELGE/.test(name+' '+title))kind='genelge';else if(/TEBLİĞ|TEBLIG/.test(name+' '+title))kind='teblig';
 else if(/TALİMAT|TALIMAT/.test(name+' '+title))kind='talimat';else if(/YÖNERGE|YONERGE/.test(name+' '+title))kind='yonerge';
 else if(/KARARNAME/.test(title))kind='cumhurbaskanligi-kararnamesi';else if(/\bKANUN\b|KANUNU/.test(title))kind='kanun';
 const frame=/DEĞİŞİKLİK\s+YAPILMASI|DEĞİŞİKLİK\s+YAPILMASINA/.test(title);
 return {code:ext.suggestions.code||'',title,kind,form:frame?'cerceve':'mustakil',stage:/TASLAĞI\b/.test(title)?'taslak':'yayinlanmis',
   publicationChannel:ext.suggestions.gazetteNumber?'resmi-gazete':'kurumsal',publicationDate:ext.suggestions.publicationDate||'',effectiveDate:'',applicabilityDate:'',budgetImpactExpected:'false',articleJustifications:{},impactAnalysisRef:'',budgetImpactRef:'',
   gazetteNumber:ext.suggestions.gazetteNumber||'',issuer:'',sourceUrl:'',generalJustification:'',filename:ext.filename,sha256:ext.sha256};
}
function optionField(label,name,value,placeholder='',type='text',required=false){return `<label class="tr-field"><span>${e(label)}</span><input class="form-field" type="${type}" name="${name}" value="${e(value||'')}" placeholder="${e(placeholder)}" ${required?'required':''} maxlength="${name==='title'?280:240}"></label>`;}
function selectField(label,name,value,items){return `<label class="tr-field"><span>${e(label)}</span><select class="form-field" name="${name}">${items.map(([key,caption])=>`<option value="${e(key)}" ${key===value?'selected':''}>${e(caption)}</option>`).join('')}</select></label>`;}
function editingData(){if(!session)return;const form=document.getElementById('trImportForm');if(!form)return;
 const entries=Object.fromEntries(new FormData(form)),justifications={...(session.opts.articleJustifications||{})};
 for(const key of Object.keys(entries))if(key.startsWith('aj__')){justifications[key.slice(4)]=entries[key];delete entries[key];}
 if(Object.hasOwn(entries,'effectiveDate') && entries.effectiveDate!==session.opts.effectiveDate)session.dateTouched=true;
 session.opts={...session.opts,...entries,articleJustifications:justifications};const t=document.getElementById('trSourceText');if(t)session.text=t.value;
}
function statsHtml(p){const x=p.stats;return `<div class="tr-stats"><span><b>${x.books||0}</b> kitap</span><span><b>${x.parts||0}</b> kısım</span><span><b>${x.chapters||0}</b> bölüm</span><span><b>${x.articles}</b> madde</span><span><b>${x.paragraphs}</b> fıkra</span><span><b>${x.items}</b> bent</span><span><b>${x.subitems}</b> alt bent</span>${x.segments?`<span><b>${x.segments}</b> genelge bölümü</span>`:''}${x.annexes?`<span><b>${x.annexes}</b> ek</span>`:''}${x.technical?`<span><b>${x.technical}</b> teknik gereklilik</span>`:''}${x.guidance?`<span><b>${x.guidance}</b> AMC/GM/CS</span>`:''}${x.definitions?`<span><b>${x.definitions}</b> tanım</span>`:''}</div>`;}
function warnHtml(){
 const p=session.parsed,extra=[session.extraction.warning,...(session.extraction.warnings||[])].filter(Boolean),all=[...extra,...p.warnings];
 const critical=p.critical||[];
 return `<div class="tr-review-alert ${critical.length?'is-critical':''}"><strong>${critical.length?'Yayımlama engeli – yapıyı düzeltin':'Mevzuat biçimi kontrolü'}</strong><div>${critical.length?e(critical.join(' | ')):e(all.length?`${all.length} uyarı; metni ve özellikle ekleri kontrol edin.`:'Temel hiyerarşi tanındı. Kaynak belgedeki tüm hükümleri ayrıca kontrol edin.')}</div>${all.length?`<details><summary>Uyarılar (${all.length})</summary><ol>${all.slice(0,90).map(t=>`<li>${e(t)}</li>`).join('')}</ol></details>`:''}</div>`;
}
function summaryArticle(a){
 const label=a.kind==='gecici'?'GEÇİCİ MADDE':a.kind==='ek'?'EK MADDE':'MADDE',parts=[];
 for(const pa of a.paragraphs){parts.push((pa.number===null?'':'('+pa.number+') ')+pa.text);
  for(const b of pa.bents){parts.push(b.label+') '+b.text);for(const sub of b.children)parts.push(sub.number+') '+sub.text);}
  if(pa.closing)parts.push(pa.closing);
 }
 return `<details class="tr-article"><summary><b>${label} ${e(a.number)}</b><span>${e(a.heading|| (a.kind==='cerceve'?'Çerçeve madde':'(Başlık tespit edilemedi)'))}</span><small>${a.paragraphs.length} fıkra</small></summary><pre>${e(parts.join('\n'))}</pre></details>`;
}
function renderPreview(){const p=session.parsed;
 const sections=(p.chapters||[]).map(ch=>{
   const heading=[ch.book?.ordinal?ch.book.ordinal+' KİTAP · '+ch.book.title:'',ch.part?.ordinal?ch.part.ordinal+' KISIM · '+ch.part.title:'',!ch.virtual?ch.ordinal+' BÖLÜM · '+ch.title:''].filter(Boolean).join(' / ');
   return `<section class="tr-preview-chapter"><h4>${e(heading||'Doğrudan maddeler')}</h4>${ch.articles.slice(0,120).map(summaryArticle).join('')}${ch.articles.length>120?'<p>İlk 120 madde gösteriliyor; tamamı XML içine alınır.</p>':''}</section>`;
 }).join('');
 const segments=(p.segments||[]).map(s=>`<section class="tr-preview-chapter"><h4>${e(s.heading)}</h4><details class="tr-article"><summary>Maddesiz düzenleme metni</summary><pre>${e(s.text)}</pre></details></section>`).join('');
 return `<div class="tr-preview-list">${sections}${segments}</div>`;
}
function qualitySummary(){
 if(!session.opts.code||(!session.opts.title && !(session.opts.kind==='genelge'&&session.opts.stage==='taslak'))||!session.opts.publicationDate)return '<div class="tr-validation-inline">Mevzuat kodu, tam ad ve yayım/sürüm tarihini doldurduğunda XML doğrulama raporu gösterilir.</div>';
 try{
  const xml=D.makeXml(session.parsed,session.opts),q=S?.validateXml(xml,{allowLegacy:false});
  if(!q)return '<div class="tr-validation-inline">Doğrulama modülü eksik: src/tr-schema.js.</div>';
  return `<div class="tr-validation-inline ${q.valid?'is-valid':'is-invalid'}"><b>${q.valid?'Yapısal kontrol başarılı':'Yapısal hatalar bulundu'}</b> · ${q.errors.length} hata · ${q.warnings.length} uyarı<br><small>Tarayıcı kontrolü: Yönetmelik 10–16 ve diğer seçilmiş şekil kuralları. Tam XSD denetimi için paketteki çevrimdışı doğrulama aracı kullanılabilir.</small>${q.errors.length?`<ul>${q.errors.slice(0,12).map(x=>`<li>${e(x.message)}</li>`).join('')}</ul>`:''}${q.warnings.length?`<details><summary>${q.warnings.length} ek uyarıyı gör</summary><ul>${q.warnings.slice(0,20).map(x=>`<li>${e(x.message)}</li>`).join('')}</ul></details>`:''}</div>`;
 }catch(err){return `<div class="tr-validation-inline is-invalid"><b>XML henüz yayıma hazır değil:</b> ${e(err.message)}</div>`;}
}
function annexSummary(a){
 const pages=a.page?`PDF s. ${a.page}${a.pageEnd&&a.pageEnd!==a.page?'–'+a.pageEnd:''}`:'Sayfa bilgisi bulunmuyor';
 const families=(a.allowedFamilies||[]).join(', ')||'Kod ailesi otomatik belirlenemedi';
 const issue=a.critical?.length?`<div class="tr-validation-inline is-invalid"><b>Ek sınırı doğrulanamadı.</b> ${e(a.critical.join(' | '))}</div>`:'';
 return `<div class="tr-annex-summary"><b>EK-${e(a.number)} — ${e(a.title)}</b><span>${e(a.kind)} · ${e(pages)} · Kod ailesi: ${e(families)} · ${a.stats.requirements||0} gereklilik · ${a.stats.guidance||0} AMC/GM · ${a.stats.definitions||0} tanım · ${a.stats.provisions||0} alt hüküm</span>${a.stats.ignoredReferences?`<small>${a.stats.ignoredReferences} atıf/tablo satırı yanlış teknik hüküm olarak kaydedilmedi. Özgün metin korunur.</small>`:''}</div>${issue}`;
}
function annexTree(a){
 const lines=[],limit=Math.min(session?.annexLimit||75,1500);let more=false;
 const visit=(n,depth=0)=>{
   if(lines.length>=limit){more=true;return;}
   if(n.type==='unit'){lines.push([depth,n.code||n.title,n.title||'',n.page]);for(const ch of n.children||[])visit(ch,depth+1);}
   else if(['requirement','guidance','definition'].includes(n.type)){
     lines.push([depth,n.code||n.marker||n.label,n.title||n.text||'',n.page]);
     for(const ch of n.provisions||[])visit(ch,depth+1);
   }else if(n.type==='provision'){lines.push([depth,n.marker,n.text||'',n.page]);for(const ch of n.children||[])visit(ch,depth+1);}
   else if(n.type==='subAnnex')lines.push([depth,'İç EK-'+n.number,n.title,n.page]);
   else if(n.type==='text')lines.push([depth,'Metin',n.text||'',n.page]);
 };
 for(const n of a.items||[])visit(n);
 return `<div class="tr-annex-tree" role="list">${lines.map(([depth,code,title,page])=>`<div class="tr-annex-line" role="listitem" style="--indent:${Math.min(depth,5)}"><b>${e(code)}</b> <span>${e(String(title).slice(0,190))}</span>${page?`<small>s.${page}</small>`:''}</div>`).join('')}</div>${more?`<div class="tr-validation-inline">İlk ${lines.length} satır gösteriliyor; sonraki hükümler XML’de korunuyor. <button class="btn small" type="button" data-tr-import="moreAnnex">Daha fazla göster</button></div>`:`<div class="tr-validation-inline">${lines.length} satırlık ek önizlemesi görüntülendi.</div>`}`;
}

function annexStage(){const s=session,arr=s.parsed.annexes||[];if(!arr.length)return '<p>Bu belgede bağımsız ek başlığı algılanmadı. Ana mevzuatı kontrol ederek son aşamaya geçebilirsin.</p>';
 let i=Math.min(arr.length-1,Math.max(0,s.selectedAnnex||0)),a=arr[i];
 return `<div class="tr-review-alert"><strong>Ekleri tek tek kontrol et</strong><div>Part/Bölüm/Altbölüm, teknik madde kodları ve AMC/GM/CS başlıklarını kaynak dosyadan doğrula. Yanlış bir ayrım varsa ilgili ek metnini düzenleyip yeniden analiz et.</div></div>
 <div class="tr-annex-picker">${arr.map((a,j)=>`<button class="btn small ${j===i?'primary':''}" type="button" data-tr-choose="${j}">${session.annexApproved?.[a.number]?'✓ ':''}EK-${e(a.number)} <small>${e(a.kind)}</small></button>`).join('')}</div>
 ${annexSummary(a)}
 <div class="tr-form-grid tr-annex-attributes">
 ${optionField('Ek başlığı','annexTitle',a.title,'Part-M veya Teknik Gereklilikler')}
 ${selectField('Ek türü','annexKind',a.kind,[['technical','Kodlu teknik hükümler'],['definitions','Tanımlar'],['external','Haricî düzenleme'],['other','Diğer metin/form']])}
 </div>
 ${annexTree(a)}
 <details class="tr-source-editor"><summary>EK-${e(a.number)} özgün metnini incele ve düzelt</summary>
 <p>Yalnız bu ek üzerinde düzeltme yapabilirsin. <b>Metni yeniden analiz et</b> düğmesini kullanmadan başka eke geçme. PDF'deki tablo, form ve görsellerin özgün düzenini ayrıca kontrol et.</p>
 <textarea id="trAnnexSource" spellcheck="false" class="form-field" rows="14">${e(s.annexOverrides?.[a.number]??a.sourceText)}</textarea>
 <button class="btn" type="button" data-tr-import="reanalyzeAnnex">Bu eki yeniden analiz et</button></details>
 ${a.warnings?.length?`<details class="tr-review-alert"><summary>Bu eke ilişkin uyarılar (${a.warnings.length})</summary><ul>${a.warnings.map(x=>`<li>${e(x)}</li>`).join('')}</ul></details>`:''}
 <label class="tr-confirm"><input id="trAnnexApproved" data-tr-approve-annex="${e(a.number)}" type="checkbox" ${s.annexApproved?.[a.number]?'checked':''}><span><b>EK-${e(a.number)} kontrol edildi.</b> Kodların, alt gerekliliklerin ve özgün metnin doğruluğunu PDF/Word kaynağıyla karşılaştırdım.</span></label>`;
}
function reviewStage(){const s=session,p=s.parsed;const count=p.annexes.filter(a=>s.annexApproved?.[a.number]).length;
 return `<h3>Son kontrol ve kaydetme</h3><p><b>${e(s.opts.code)}</b> · ${e(s.opts.title)} · ${e(s.opts.publicationDate||'Tarih bekleniyor')}</p>${statsHtml(p)}
 <div class="tr-validation-inline"><b>Ek kontrol durumu:</b> ${count}/${p.annexes.length} onaylı · Orijinal ${e(s.extraction.format)} ve v2.1 XML arşivlenecek.</div>
 ${warnHtml()}${qualitySummary()}
 <label class="tr-confirm"><input id="trImportApproved" type="checkbox" ${s.approved?'checked':''}><span>Ana mevzuatı ve ${p.annexes.length} eki kaynak belge üzerinden kontrol ettim. Bu aktarımın otomatik bir hukukî uygunluk onayı olmadığını biliyorum. Hükümlerin hiçbirinin sessizce atlanmadığını doğruladım.</span></label>`;
}
function paint(){if(!session)return;const s=session,p=s.parsed,o=s.opts;
 const steps=['main','annex','review'],step=steps.indexOf(s.step||'main');
 const stages=`<nav class="tr-import-steps" aria-label="Mevzuat aktarım aşamaları">${['1. Ana mevzuat','2. Mevzuat ekleri','3. Onay ve arşiv'].map((x,j)=>`<span class="${step===j?'active':''}">${x}</span>`).join('')}</nav>`;
 const content=s.step==='annex'?annexStage():s.step==='review'?reviewStage():`<form id="trImportForm" autocomplete="off"><div class="tr-form-grid">
 ${optionField('Mevzuat kodu *','code',o.code,'SHY-OLAY','text',true)}
 ${optionField('Yayım / sürüm tarihi *','publicationDate',o.publicationDate,'','date',true)}
 <div class="tr-span-2">${optionField('Mevzuatın tam adı *','title',o.title,'SİVİL HAVACILIK … YÖNETMELİĞİ','text',true)}</div>
 ${selectField('Mevzuat türü *','kind',o.kind,[['kanun','Kanun'],['cumhurbaskanligi-kararnamesi','Cumhurbaşkanlığı Kararnamesi'],['cumhurbaskani-karari','Cumhurbaşkanı Kararı'],['yonetmelik','Yönetmelik'],['karar','Karar'],['teblig','Tebliğ'],['genelge','Genelge'],['talimat','Talimat'],['yonerge','Yönerge'],['diger','Diğer']])}
 ${selectField('Düzenleme biçimi *','form',o.form,[['mustakil','Müstakil'],['cerceve','Çerçeve / Değişiklik']])}
 ${selectField('Belgenin durumu *','stage',o.stage,[['yayinlanmis','Yayımlanmış'],['taslak','Taslak'],['konsolide','Konsolide']])}
 ${selectField('Yayım kanalı *','publicationChannel',o.publicationChannel,[['resmi-gazete','Resmî Gazete'],['kurumsal','Kurumsal'],['diger','Diğer'],['bilinmiyor','Bilinmiyor']])}
 ${optionField('Resmî Gazete sayısı','gazetteNumber',o.gazetteNumber,'33374')}
 ${optionField('Yürürlüğe giriş tarihi','effectiveDate',o.effectiveDate,'','date')}
 ${optionField('Uygulanabilirlik tarihi (ayrı bir tarih belirtilmişse)','applicabilityDate',o.applicabilityDate,'','date')}
 ${s.effectiveSuggestion?.date?`<div class="tr-span-2 date-extract-note"><b>Yürürlük maddesinden hesaplanan tarih:</b> ${e(s.effectiveSuggestion.date)} · ${e(s.effectiveSuggestion.ref)} · ${e(s.effectiveSuggestion.reason)} <span>Öneri otomatik dolduruldu; belgeyi kontrol ederek onaylayın.</span></div>`:`<div class="tr-span-2 date-extract-note">Yürürlük hükmünden tek bir tarih çıkarılamadı. Yürürlüğe giriş ve varsa uygulanabilirlik tarihini belgeye göre elle girebilirsiniz.</div>`}
 ${optionField('Yayımlayan kurum','issuer',o.issuer,'İlgili kurum')}
 <div class="tr-span-2">${optionField('Kaynak bağlantısı','sourceUrl',o.sourceUrl,'https://...')}</div>
 ${o.stage==='taslak'?`<label class="tr-field tr-span-2"><span>Genel gerekçe (genelge istisnası hariç)</span><textarea name="generalJustification" class="form-field" rows="3">${e(o.generalJustification)}</textarea></label>
 ${['kanun','cumhurbaskanligi-kararnamesi'].includes(o.kind)?`<div class="tr-span-2 tr-draft-guidance"><b>Kanun / CBK taslağına özel ek bilgiler (m.10 ve m.23)</b><p>Madde gerekçelerini ayrı ayrı yaz. Etki analizi referansı, dosyanın kendisini yüklemez; asıl belgenin ayrıca arşivlenmesini gerektirir.</p>
 ${(p.articles||[]).map(a=>`<label class="tr-field"><span>MADDE ${e(a.number)} gerekçesi *</span><textarea class="form-field" rows="3" name="aj__${e(a.number)}">${e(o.articleJustifications?.[String(a.number)]||'')}</textarea></label>`).join('')}
 ${optionField('Düzenleyici etki analizi dosya adı / URL *','impactAnalysisRef',o.impactAnalysisRef,'etki-analizi.pdf')}
 </div>`:''}
 ${selectField('Bütçe etkisi bekleniyor mu?','budgetImpactExpected',o.budgetImpactExpected||'false',[['false','Hayır'],['true','Evet']])}
 ${o.budgetImpactExpected==='true'?optionField('Bütçe etki formu dosyası / URL *','budgetImpactRef',o.budgetImpactRef,'butce-etki-formu.pdf'):''}
 `:''}
 </div>
</form>
 <div class="tr-preview-header"><div><h3>Ana mevzuat – bölüm/madde yapısı</h3><p>Eklerden önceki hükümleri kontrol et. Gerekirse metni düzenleyip yeniden analiz et.</p></div><button type="button" class="btn small" data-tr-import="reanalyze">Metni yeniden analiz et</button></div>
 ${statsHtml(p)}${warnHtml()}${renderPreview()}
 <details class="tr-source-editor" ${s.editorOpen?'open':''}><summary>Ana kaynak metnini incele ve düzelt</summary><p>Belgenin tamamı burada bulunur; EK başlıklarını kaldırma. Düzeltmeden sonra yeniden analiz et.</p><textarea id="trSourceText" spellcheck="false" rows="14" class="form-field">${e(s.text)}</textarea></details>
 <label class="tr-confirm"><input id="trMainApproved" type="checkbox" ${s.mainApproved?'checked':''}><span>Ana mevzuatın madde, fıkra, bent ve alt bentlerini kaynak belge ile karşılaştırdım. Ekler sonraki aşamada ayrıca incelenecek.</span></label>`;
 const footer=`<div class="tr-import-footer"><span class="inline-hint">Özgün dosya + XML Google Drive'a kaydedilir. Mevcut yayınlar değiştirilmez.</span><div class="page-actions">
 <button class="btn" type="button" data-tr-import="cancel">İptal</button>
 ${step>0?'<button class="btn" type="button" data-tr-import="prev">Geri</button>':''}
 ${step<2?'<button class="btn primary" type="button" data-tr-import="next">Sonraki aşama</button>':`<button class="btn" type="button" data-tr-import="download">XML indir</button><button class="btn primary" type="button" data-tr-import="publish" ${p.critical.length?'disabled':''}>Kontrol ettim, buluta kaydet</button>`}
 </div></div>`;
 api.modal(`<div class="tr-import-modal" id="trImportRoot"><div class="tr-import-head"><div><div class="eyebrow">Türkiye mevzuatı · XML Standardı v2.1</div><h2>Word / PDF mevzuat aktarımı</h2><p>${e(s.file.name)} · ${(s.file.size/1024).toFixed(0)} KB · ${e(s.extraction.format)}${s.extraction.pages?' · '+s.extraction.pages+' sayfa':''}</p></div><button class="btn icon-only" type="button" data-tr-import="cancel" aria-label="Pencereyi kapat">✕</button></div>
 ${stages}<div class="tr-import-body">${content}</div>${footer}</div>`,false);
}
function collect(){
 const latest=document.getElementById('trSourceText')?.value,changed=latest!==undefined&&latest!==session.text;
 editingData();
 const final=document.getElementById('trImportApproved');if(final)session.approved=!changed&&final.checked;
 const main=document.getElementById('trMainApproved');if(main)session.mainApproved=!changed&&main.checked;
 if(latest!==undefined)session.editorOpen=!!document.querySelector('.tr-source-editor')?.open;
 return changed;
}
function analyzed(){const s=session,clean=s.text===s.extraction.text?s.extraction.lines:s.text;s.parsed=D.parseText(clean,{...s.opts});
 for(const a of s.parsed.annexes||[]){
   const replacement=s.annexOverrides?.[a.number];if(replacement!==undefined){
     Object.assign(a,root.EasaTrAnnexes.parseAnnex(replacement,{number:a.number,originalLabel:a.originalLabel,code:s.opts.code,page:a.page,title:s.annexTitles?.[a.number]||a.title,kind:s.annexKinds?.[a.number]}));
   }
 }
 s.effectiveSuggestion=root.EasaTrDates?.suggestEffective(s.parsed,s.opts.publicationDate)||null;
 if(!s.dateTouched&&!s.opts.effectiveDate&&s.effectiveSuggestion?.date)s.opts.effectiveDate=s.effectiveSuggestion.date;
 if(s.text!==s.extraction.text&&s.extraction.pages)s.parsed.warnings.unshift('Kaynak metni düzenlendi: PDF sayfa referansları yeniden hesaplanmaz.');}
async function start(file){if(!api)throw Error('Mevzuat aktarım ekranı başlatılamadı.');session=null;api.modal('<h2>Word / PDF okunuyor</h2><p id="trImportProgress">Dosya yerel olarak okunuyor; henüz buluta yazılmıyor.</p><div class="progress-track"><div class="progress-fill" id="trImportProgressBar"></div></div>',true);
 try{const ext=await D.readFile(file,(percent,message)=>{const x=document.getElementById('trImportProgress'),bar=document.getElementById('trImportProgressBar');if(x)x.textContent=message;if(bar)bar.style.width=Math.min(100,percent)+'%';});session={file,extraction:ext,text:ext.text,opts:guessOpts(ext),approved:false,mainApproved:false,annexApproved:{},annexOverrides:{},annexTitles:{},annexKinds:{},step:'main',selectedAnnex:0,annexLimit:75,editorOpen:false,parsed:null,dateTouched:false,effectiveSuggestion:null};analyzed();paint();}
 catch(err){api.modalLocked?.(false);api.close();api.error(err);session=null;}
}
function getXml(){if(!session)throw Error('Mevzuat henüz okunmadı.');const changed=collect();if(changed)throw Error('Kaynak metin değişti. Önce Metni yeniden analiz et seçeneğini kullanın.');analyzed();const xml=D.makeXml(session.parsed,session.opts);if(!S?.validateXml)throw Error('v2.1 doğrulama dosyası eksik: src/tr-schema.js');const report=S.validateXml(xml,{allowLegacy:false});if(!report.valid)throw Error('Yapısal doğrulama: '+report.errors.slice(0,4).map(x=>x.message).join(' · '));return xml;}
async function perform(action){
 if(action==='finish'){api.close();return;}
 if(!session)return;
 if(action==='cancel'){session=null;api.close();return;}
 if(action==='reanalyze'){
  const changed=collect();session.approved=false;session.mainApproved=false;
  if(changed){session.annexOverrides={};session.annexApproved={};session.annexTitles={};session.annexKinds={};}
  analyzed();paint();api.toast('Ana mevzuat ve ekler yeniden analiz edildi. Seçimleri tekrar gözden geçirin.');return;
 }
 if(action==='next'){
   const changed=collect();if(changed)throw Error('Kaynak metin değişti. Önce Metni yeniden analiz et seçeneğini kullanın.');
   if(session.step==='main'){
     if(!session.mainApproved)throw Error('Önce ana mevzuatın incelendiğini onayla.');
     if(!session.opts.code||!session.opts.publicationDate||!session.opts.title)throw Error('Mevzuat kodu, adı ve yayım/sürüm tarihini doldur.');
     analyzed();session.step=session.parsed.annexes.length?'annex':'review';
   }else if(session.step==='annex'){
     const cur=session.parsed.annexes[session.selectedAnnex||0],editor=document.getElementById('trAnnexSource');
     if(cur&&(editor?.value!==(session.annexOverrides[cur.number]??cur.sourceText)||document.querySelector('[name=annexTitle]')?.value!==cur.title||document.querySelector('[name=annexKind]')?.value!==cur.kind))throw Error('Bu ekteki değişiklikleri önce Bu eki yeniden analiz et düğmesiyle işle.');
     const remaining=session.parsed.annexes.filter(a=>!session.annexApproved[a.number]);
     if(remaining.length)throw Error('Önce şu ekleri tek tek kontrol ederek onayla: '+remaining.map(a=>'EK-'+a.number).join(', '));
     session.step='review';
   }
   paint();return;
 }
 if(action==='prev'){collect();session.step=session.step==='review'?(session.parsed.annexes.length?'annex':'main'):'main';session.approved=false;paint();return;}
 if(action==='moreAnnex'){
   const a=session.parsed.annexes[session.selectedAnnex||0],editor=document.getElementById('trAnnexSource');
   if(a&&(editor?.value!==(session.annexOverrides[a.number]??a.sourceText)||document.querySelector('[name=annexTitle]')?.value!==a.title||document.querySelector('[name=annexKind]')?.value!==a.kind))
      throw Error('Önizlemeyi genişletmeden önce bu ekteki değişikliklerini Bu eki yeniden analiz et ile işle.');
   session.annexLimit=Math.min(1500,(session.annexLimit||75)+225);paint();return;
 }
 if(action==='reanalyzeAnnex'){
   const index=Math.min(session.parsed.annexes.length-1,session.selectedAnnex||0),a=session.parsed.annexes[index],txt=document.getElementById('trAnnexSource')?.value;
   if(!a||txt===undefined)throw Error('Ek metni bulunamadı.');
   session.annexOverrides[a.number]=txt;session.annexTitles[a.number]=document.querySelector('[name=annexTitle]')?.value||a.title;session.annexKinds[a.number]=document.querySelector('[name=annexKind]')?.value||a.kind;
   const updated=root.EasaTrAnnexes.parseAnnex(txt,{number:a.number,originalLabel:a.originalLabel,code:session.opts.code,page:a.page,title:session.annexTitles[a.number],kind:session.annexKinds[a.number]});
   session.parsed.annexes[index]=updated;session.annexApproved[a.number]=false;session.approved=false;
   paint();api.toast('EK-'+a.number+' yeniden analiz edildi. Sonucu inceleyip yeniden onayla.');return;
 }

 if(action==='download'){const xml=getXml();api.saveFile(makeName(),xml,'application/xml;charset=utf-8');api.toast('Doğrulanmış XML indirildi. Bulut kaydı henüz yapılmadı.');return;}
 if(action==='publish'){
  const xml=getXml();if(!session.mainApproved||session.parsed.annexes.some(a=>!session.annexApproved[a.number]))throw Error('Ana mevzuat ve bütün ekler ayrı ayrı onaylanmalı.');if(!session.approved)throw Error('Kaynak belge ve hükümleri kontrol ettiğini onayla.');
  if(!api.ready())throw Error('Mevzuatı kaydetmek için Google hesabı ve Drive bağlantısı gerekiyor.');
  const generated=new File([xml],makeName(),{type:'application/xml'}),doc=api.parseXml(xml),source=session.file;
  api.modal(`<h2>Mevzuat arşivleniyor</h2><p id="trImportProgress">XML ve ${e(source.name)} Drive'a yükleniyor.</p><div class="progress-track"><div class="progress-fill" id="trImportProgressBar"></div></div>`,true);
  try{await api.publish(doc,generated,source,(percent,message)=>{const x=document.getElementById('trImportProgress'),b=document.getElementById('trImportProgressBar');if(x)x.textContent=message;if(b)b.style.width=percent+'%';});session=null;api.modal('<h2>Yeni sürüm kaydedildi</h2><p>Özgün belge, v2.1 XML ve işlenmiş teknik ek hükümleri arşivlendi. Önceki sürüm ve notlar değiştirilmedi.</p><div class="modal-actions"><button class="btn primary" type="button" data-tr-import="finish">Tamam</button></div>',false);}
  catch(err){api.modal(`<h2>Kaydetme tamamlanamadı</h2><p>${e(err.message||String(err))}</p><div class="modal-actions"><button class="btn" type="button" data-tr-import="back">Önizlemeye dön</button></div>`,false);api.error(err);}
  return;
 }
 if(action==='back'){session.step='review';paint();return;}
}
function configure(callbacks){api=callbacks;document.addEventListener('click',event=>{
   const choice=event.target.closest('[data-tr-choose]');
   if(choice&&session){event.preventDefault();const a=session.parsed.annexes[session.selectedAnnex||0];const editor=document.getElementById('trAnnexSource');
     if(editor&&a&&(editor.value!==(session.annexOverrides[a.number]??a.sourceText)||document.querySelector('[name=annexTitle]')?.value!==a.title||document.querySelector('[name=annexKind]')?.value!==a.kind)){api.error(Error('Bu ekte değişiklik yaptın. Başka eke geçmeden önce Bu eki yeniden analiz et düğmesine bas.'));return;}
     session.selectedAnnex=Number(choice.dataset.trChoose);session.annexLimit=75;paint();return;}
   const node=event.target.closest('[data-tr-import]');if(!node)return;event.preventDefault();perform(node.dataset.trImport).catch(api.error);
 });
 document.addEventListener('change',event=>{
   if(!session)return;
   const approval=event.target.closest('[data-tr-approve-annex]');if(approval){
     const a=session.parsed.annexes[session.selectedAnnex||0],editor=document.getElementById('trAnnexSource');
     if(a&&(editor?.value!==(session.annexOverrides[a.number]??a.sourceText)||document.querySelector('[name=annexTitle]')?.value!==a.title||document.querySelector('[name=annexKind]')?.value!==a.kind)){
       approval.checked=false;api.error(Error('Önce değiştirdiğin ek metnini yeniden analiz et.'));return;
     }
     session.annexApproved[approval.dataset.trApproveAnnex]=approval.checked;session.approved=false;
     return;
   }
   const f=event.target.closest('#trImportForm');if(!f)return;const name=event.target.name;
  if(['kind','form','stage','budgetImpactExpected'].includes(name)){collect();session.approved=false;session.mainApproved=false;session.annexApproved={};analyzed();paint();}
 });
}
root.EasaTrImportUI={configure,start};
})(typeof window!=='undefined'?window:globalThis);
