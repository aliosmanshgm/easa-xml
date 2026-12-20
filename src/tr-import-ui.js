/* v3.13.0: same-session candidate -> structure editor -> per-scope approval -> archive. */
(function(root){
'use strict';
let api=null,session=null;
const D=root.EasaTrDocuments,S=root.EasaTrSchema;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const field=(label,name,v,type='text',required=false)=>'<label class="tr-field"><span>'+esc(label)+'</span><input class="form-field" name="'+name+'" type="'+type+'" value="'+esc(v||'')+'" '+(required?'required':'')+'></label>';
const select=(label,name,v,opts)=>'<label class="tr-field"><span>'+esc(label)+'</span><select class="form-field" name="'+name+'">'+opts.map(([val,txt])=>'<option value="'+val+'" '+(val===v?'selected':'')+'>'+esc(txt)+'</option>').join('')+'</select></label>';
const area=(label,name,text)=>'<label class="tr-field tr-span-2"><span>'+esc(label)+'</span><textarea class="form-field" name="'+name+'" rows="3">'+esc(text||'')+'</textarea></label>';
const kinds=[['kanun','Kanun'],['cumhurbaskanligi-kararnamesi','Cumhurbaşkanlığı Kararnamesi'],['cumhurbaskani-karari','Cumhurbaşkanı Kararı'],['yonetmelik','Yönetmelik'],['karar','Karar'],['teblig','Tebliğ'],['genelge','Genelge'],['talimat','Talimat'],['yonerge','Yönerge'],['diger','Diğer']];
function guess(ext){let title=ext.suggestions.title||'',name=(ext.filename+' '+title).toLocaleUpperCase('tr-TR'),kind=/GENELGE|^(?:GM|UED|UOD)[-_]/.test(name)?'genelge':/TALİMAT|SHT[-_]/.test(name)?'talimat':/TEBLİĞ/.test(name)?'teblig':/YÖNERGE/.test(name)?'yonerge':'yonetmelik';return {code:ext.suggestions.code||'',title,kind,form:/DEĞİŞİKLİK YAPILMASI/.test(name)?'cerceve':'mustakil',stage:/TASLAĞI/.test(name)?'taslak':'yayinlanmis',publicationChannel:ext.suggestions.gazetteNumber?'resmi-gazete':'kurumsal',publicationDate:ext.suggestions.gazetteNumber?ext.suggestions.publicationDate:'',versionDate:ext.suggestions.gazetteNumber?ext.suggestions.publicationDate:'',effectiveDate:'',applicabilityDate:'',issuer:'',gazetteNumber:ext.suggestions.gazetteNumber||'',sourceUrl:'',filename:ext.filename,sha256:ext.sha256,budgetImpactExpected:'false',articleJustifications:{}};}
function filename(){return String(session.opts.code||'TR').replace(/[^\p{L}\p{N}_.-]/gu,'_')+'_'+(session.opts.versionDate||session.opts.publicationDate)+'_v22.xml';}
function button(action,label,primary=false){return '<button class="btn '+(primary?'primary':'')+'" type="button" data-tr-import="'+action+'">'+esc(label)+'</button>'}
function shell(step,body,footer){
 const s=session;
 api.modal('<div class="tr-import-modal"><div class="tr-import-head"><div><div class="eyebrow">Türkiye mevzuatı · XML v2.2</div><h2>Word / PDF mevzuat aktarımı</h2><p>'+esc(s.file.name)+' · '+esc(s.extraction.format)+(s.extraction.pages?' · '+s.extraction.pages+' sayfa':'')+'</p></div>'+button('cancel','İptal')+'</div><nav class="tr-import-steps">'+['Üst bilgiler ve ayrıştırma','Yapı editörü','Onay ve arşiv'].map((x,i)=>'<span class="'+(i===step?'active':'')+'">'+(i+1)+'. '+x+'</span>').join('')+'</nav><div class="tr-import-body">'+body+'</div><div class="tr-import-footer"><span class="inline-hint">Özgün dosya korunur; bulut kaydı yalnız son onayla yapılır.</span><div class="page-actions">'+footer+'</div></div></div>',true);
}
function collect(){
 const f=document.querySelector('#trImportForm');if(!f)return false;
 const entries=Object.fromEntries(new FormData(f)),o=session.opts;
 for(const key of Object.keys(entries))if(key.startsWith('aj__')){o.articleJustifications[key.slice(4)]=entries[key];delete entries[key];}
 session.opts={...o,...entries};
 const src=document.getElementById('trSourceText');const changed=src&&src.value!==session.text;if(src)session.text=src.value;return changed;
}
function analyze(){
 const s=session;s.parsed=D.parseText(s.text===s.extraction.text?s.extraction.lines:s.text,s.opts);
 if(s.text!==s.extraction.text)s.parsed.warnings.unshift('Kaynak metin elle değiştirildi; sayfa referansları yeniden hesaplanmadı. Özgün metin katmanı arşivde korunur.');
 s.candidate=null;s.edited=null;s.approvals={};
}
function alerts(){
 const s=session,p=s.parsed,all=[s.extraction.warning,...(s.extraction.warnings||[]),...(p.warnings||[]),...(p.critical||[])].filter(Boolean);
 return '<div class="tr-review-alert '+(p.critical.length?'is-critical':'')+'"><strong>'+ (p.critical.length?'Ayrıştırma sorunları — editörde düzeltin':'Kaynak karşılaştırması gerekli')+'</strong><div>'+esc(p.critical.join(' · ')||'Otomatik yapı bir taslaktır. Tablo, form, görsel, numaralandırma ve tarihleri özgün belgeyle karşılaştırın.')+'</div><details><summary>'+all.length+' ayrıştırma bildirimi</summary><ul>'+all.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details></div>';
}
function main(){
 const s=session,o=s.opts,p=s.parsed;
 let form=field('Mevzuat kodu *','code',o.code,'text',true)+field('Sürüm tarihi *','versionDate',o.versionDate,'date',true)+field('Yayım tarihi (biliniyorsa)','publicationDate',o.publicationDate,'date')+field('Mevzuatın tam adı *','title',o.title,'text',true)+select('Mevzuat türü','kind',o.kind,kinds)+select('Düzenleme biçimi','form',o.form,[['mustakil','Müstakil'],['cerceve','Çerçeve / değişiklik']])+select('Belge durumu','stage',o.stage,[['yayinlanmis','Yayımlanmış'],['taslak','Taslak'],['konsolide','Konsolide']])+select('Yayım kanalı','publicationChannel',o.publicationChannel,[['kurumsal','Kurumsal'],['resmi-gazete','Resmî Gazete'],['diger','Diğer'],['bilinmiyor','Bilinmiyor']])+field('Resmî Gazete sayısı','gazetteNumber',o.gazetteNumber)+field('Yayımlayan kurum','issuer',o.issuer)+field('Yürürlüğe giriş tarihi','effectiveDate',o.effectiveDate,'date')+field('Uygulanabilirlik tarihi','applicabilityDate',o.applicabilityDate,'date')+field('Kaynak bağlantısı','sourceUrl',o.sourceUrl,'url');
 if(o.stage==='taslak'){form+=area('Genel gerekçe','generalJustification',o.generalJustification)+select('Bütçe etkisi','budgetImpactExpected',o.budgetImpactExpected,[['false','Hayır'],['true','Evet']]);if(o.budgetImpactExpected==='true')form+=field('Bütçe etkisi formu referansı','budgetImpactRef',o.budgetImpactRef);if(['kanun','cumhurbaskanligi-kararnamesi'].includes(o.kind)){form+=field('Etki analizi referansı','impactAnalysisRef',o.impactAnalysisRef);for(const a of p.articles)form+=area('MADDE '+a.number+' gerekçesi','aj__'+a.number,o.articleJustifications[a.number]);}}
 const suggestion=root.EasaTrDates?.suggestEffective?.(p,o.publicationDate);
 if(suggestion?.date&&!o.effectiveDate)form+='<div class="tr-span-2 date-extract-note"><b>Yürürlük önerisi: '+esc(suggestion.date)+'</b> · '+esc(suggestion.ref||'')+' '+button('suggestDate','Öneriyi kullan')+'</div>';
 const articles=p.articles.map(a=>'<li>'+esc((a.kind==='gecici'?'GEÇİCİ MADDE ':'MADDE ')+a.number+' — '+(a.heading||'Başlık kaynaktan kontrol edilmeli'))+'</li>').join('');
 const annexes=p.annexes.map(a=>'<li>EK-'+esc(a.number)+' — '+esc(a.title)+' · '+esc(a.kind)+(a.page?' · s. '+a.page+'–'+a.pageEnd:'')+'</li>').join('');
 shell(0,'<form id="trImportForm" autocomplete="off"><div class="tr-form-grid">'+form+'</div></form>'+alerts()+'<div class="tr-stats"><span><b>'+p.stats.chapters+'</b> bölüm</span><span><b>'+p.stats.articles+'</b> madde</span><span><b>'+p.stats.annexes+'</b> ek</span><span><b>'+p.stats.guidance+'</b> AMC/GM/CS</span></div><details><summary>Ana mevzuat taslağı</summary><ol>'+articles+'</ol></details><details open><summary>Algılanan ek sınırları</summary><ul>'+annexes+'</ul></details><details class="tr-source-editor"><summary>Kaynak metni incele / yeniden ayrıştır</summary><textarea id="trSourceText" class="form-field" rows="14" spellcheck="false">'+esc(s.text)+'</textarea>'+button('reanalyze','Metni yeniden analiz et')+'</details>',button('next','Yapı editörünü aç',true));
}
function openEditor(){
 const s=session;if(!s.candidate)s.candidate=D.makeXml(s.parsed,s.opts,{draft:true,extraction:s.extraction});
 api.modal('<div class="tr-import-modal tr-structure-modal"><div class="tr-import-head"><div><div class="eyebrow">Türkiye mevzuatı · XML v2.2</div><h2>2. Yapı editörü</h2><p>Kaynakla karşılaştırın, düzenleyin ve son onaya geçin.</p></div></div><iframe id="trStructureFrame" title="Mevzuat yapı editörü" src="./editor/index.html?v=3.13.0"></iframe></div>',true);
 const frame=document.getElementById('trStructureFrame');
 frame.addEventListener('load',()=>{try{if(!frame.contentWindow.EyuikStructureEditor)throw Error('Yapı editörü yüklenemedi. editor/ klasörünü kontrol edin.');frame.contentWindow.EyuikStructureEditor.open(s.edited||s.candidate,s.file,xml=>{
  const q=S.validateXml(xml,{allowLegacy:false});if(!q.valid)throw Error(q.errors.slice(0,6).map(x=>x.message).join(' · '));s.edited=xml;s.approvals={};review();
 },()=>{if(s.edited)review();else main();});}catch(e){api.error(e);main();}},{once:true});
}
function documentXml(){return new DOMParser().parseFromString(session.edited,'application/xml');}
function annexNodes(d){return Array.from(d.documentElement.getElementsByTagNameNS(d.documentElement.namespaceURI,'annex')).filter(a=>a.parentElement.localName==='annexes');}
function checkbox(id,label){return '<label class="tr-confirm"><input type="checkbox" data-final-check="'+esc(id)+'" '+(session.approvals[id]?'checked':'')+'><span>'+esc(label)+'</span></label>';}
function review(){
 const s=session,d=documentXml(),q=S.validateXml(s.edited,{allowLegacy:false}),annexes=annexNodes(d);
 const checks=checkbox('MAIN','Ana mevzuatın tüm hükümlerini özgün kaynakla karşılaştırdım.')+annexes.map(a=>checkbox(a.getAttribute('id'),'EK-'+a.getAttribute('number')+' — '+Array.from(a.children).find(n=>n.localName==='title')?.textContent+' kaynakla karşılaştırıldı.')).join('')+checkbox('FINAL','Ayrıştırma bildirimlerini, tabloları, görselleri, haricî kaynakları ve tarih adaylarını kontrol ettim; belgenin doğruluğunu kaynakla teyit ettim. Otomatik hukukî uygunluk onayı değildir.');
 shell(2,'<h3>Son kontrol ve arşiv</h3><p><b>'+esc(s.opts.code)+'</b> · '+esc(s.opts.title)+'</p><div class="tr-validation-inline '+(q.valid?'is-valid':'is-invalid')+'"><b>'+ (q.valid?'Tarayıcı yapısal kontrolü başarılı':'Yapısal hata var')+'</b> · '+q.stats.articles+' madde · '+annexes.length+' ek · '+q.errors.length+' hata · '+q.warnings.length+' uyarı. Tam XSD doğrulaması için çevrimdışı araç pakettedir.<details><summary>Doğrulama bildirimleri</summary><ul>'+[...q.errors,...q.warnings].map(a=>'<li>'+esc(a.message)+'</li>').join('')+'</ul></details></div>'+alerts()+checks+'<p class="inline-hint">Editörde uyguladığınız XML aynen kaydedilir; yeniden ayrıştırma yapılmaz.</p>',button('restart','Üst bilgileri / metni değiştir')+button('edit','Yapı editörüne dön')+button('download','XML indir')+button('publish','Kontrol ettim, buluta kaydet',true));
}
function approvedXml(){
 const s=session;const d=documentXml(),r=d.documentElement;
 if(!s.approvals.MAIN||!s.approvals.FINAL||annexNodes(d).some(a=>!s.approvals[a.getAttribute('id')]))throw Error('Ana mevzuat, her ek ve son kontrol onayı gerekli.');
 const meta=Array.from(r.children).find(n=>n.localName==='reviewMetadata');if(meta)meta.setAttribute('reviewStatus','confirmed');
 const xml='<?xml version="1.0" encoding="utf-8"?>\n'+new XMLSerializer().serializeToString(r);
 const q=S.validateXml(xml,{allowLegacy:false});if(!q.valid)throw Error(q.errors.slice(0,6).map(x=>x.message).join(' · '));return xml;
}
async function perform(action){
 if(action==='finish'){api.close();return;}if(!session)return;
 if(action==='cancel'){if(confirm('Kaydedilmemiş aktarım oturumu iptal edilsin mi?')){session=null;api.close();}return;}
 if(action==='suggestDate'){collect();const v=root.EasaTrDates?.suggestEffective?.(session.parsed,session.opts.publicationDate);if(v?.date){session.opts.effectiveDate=v.date;main();}return;}
 if(action==='reanalyze'){collect();analyze();main();return;}
 if(action==='next'){if(collect())throw Error('Kaynak metni değişti; önce Metni yeniden analiz et seçeneğini kullanın.');if(!session.opts.code||!(session.opts.versionDate||session.opts.publicationDate)||!session.opts.title)throw Error('Mevzuat kodu, adı ve sürüm tarihi zorunlu.');analyze();openEditor();return;}
 if(action==='edit'){openEditor();return;}
 if(action==='restart'){if(confirm('Üst bilgileri veya kaynak metni yeniden analiz etmek editör düzenlemelerini sıfırlar. Devam?')){analyze();main();}return;}
 if(action==='back'){review();return;}
 if(action==='download'){api.saveFile(filename(),approvedXml(),'application/xml;charset=utf-8');api.toast('Onaylanan XML indirildi. Bulut kaydı yapılmadı.');return;}
 if(action==='publish'){
   const xml=approvedXml();if(!api.ready())throw Error('Bulut kaydı için Google hesabı ve Drive bağlantısı gerekli.');
   const doc=api.parseXml(xml),file=new File([xml],filename(),{type:'application/xml'}),source=session.file;
   api.modal('<h2>Mevzuat arşivleniyor</h2><p id="trImportProgress">Özgün kaynak ve XML yükleniyor.</p><div class="progress-track"><div class="progress-fill" id="trImportProgressBar"></div></div>',true);
   try{await api.publish(doc,file,source,progress);session=null;api.modal('<h2>Yeni sürüm kaydedildi</h2><p>Özgün kaynak ve v2.2 XML arşivlendi.</p>'+button('finish','Tamam',true),false);}
   catch(e){api.error(e);api.modal('<h2>Kaydetme tamamlanamadı</h2><p>'+esc(e.message)+'</p>'+button('back','Son kontrole dön'),true);}
 }
}
function progress(p,m){const x=document.getElementById('trImportProgress'),b=document.getElementById('trImportProgressBar');if(x)x.textContent=m;if(b)b.style.width=p+'%';}
async function start(file){if(!api)throw Error('Aktarım modülü başlatılmadı.');api.modal('<h2>Kaynak belge okunuyor</h2><p id="trImportProgress">Yerel okuma başlatıldı.</p><div class="progress-track"><div class="progress-fill" id="trImportProgressBar"></div></div>',true);try{const extraction=await D.readFile(file,progress);session={file,extraction,text:extraction.text,opts:guess(extraction)};analyze();main();}catch(e){session=null;api.close();api.error(e);}}
function configure(callbacks){api=callbacks;document.addEventListener('click',e=>{const b=e.target.closest('[data-tr-import]');if(b){e.preventDefault();perform(b.dataset.trImport).catch(api.error);}});document.addEventListener('change',e=>{if(!session)return;const c=e.target.closest('[data-final-check]');if(c){session.approvals[c.dataset.finalCheck]=c.checked;return;}if(e.target.closest('#trImportForm')&&['kind','form','stage','budgetImpactExpected'].includes(e.target.name)){collect();analyze();main();}});}
root.EasaTrImportUI={configure,start};
})(window);
