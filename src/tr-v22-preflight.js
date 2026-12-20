/* Schema-specific browser preflight from generated XSD grammar. Authoritative full
   XSD/semantic validation remains tools/validate_v22.py (lxml). */
(function(root){
'use strict';
const NS='urn:eyuik:legislation:tr:v1';
function check(main,fail){
 const types=root.EasaTrV22Rules;if(!types){fail('XSD_RULES','/','v2.2 şema kontrol dosyası eksik.');return;}
 const ids=new Set(),refs=[];
 function simple(t,v,n){
  const ty=types[t];if(ty){if(ty.enum?.length&&!ty.enum.includes(v))return false;if(ty.pattern&&!new RegExp('^(?:'+ty.pattern+')$','u').test(v))return false;return simple(ty.simple||'xs:string',v,n);}
  if(t==='xs:positiveInteger')return /^\+?\d+$/.test(v)&&Number(v)>0;
  if(t==='xs:nonNegativeInteger')return /^\+?\d+$/.test(v);
  if(t==='xs:boolean')return ['true','false','1','0'].includes(v);
  if(t==='xs:decimal')return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v);
  if(t==='xs:ID'){if(!/^[\p{L}_][\p{L}\p{N}_.-]*$/u.test(v)||ids.has(v))return false;ids.add(v);return true;}
  if(t==='xs:IDREF'){refs.push([v,n]);return /^[\p{L}_][\p{L}\p{N}_.-]*$/u.test(v);}
  if(t==='xs:date'){const d=new Date(v+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(+d)&&d.toISOString().slice(0,10)===v;}
  if(t==='xs:dateTime')return /^\d{4}-\d{2}-\d{2}T/.test(v)&&Number.isFinite(Date.parse(v));
  if(t==='xs:language')return /^[a-zA-Z]{1,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(v);
  return true;
 }
 function visit(n,type){
  const ty=types[type],where=n.getAttribute('id')||n.localName;
  if(!ty||!ty.attrs){if(n.children.length||!simple(type,n.textContent,n))fail('XSD_VALUE',where,'Geçersiz şema değeri: '+n.localName);return;}
  for(const a of n.attributes){if(a.namespaceURI==='http://www.w3.org/2000/xmlns/')continue;const x=ty.attrs[a.name];if(!x||!simple(x[0],a.value,n))fail('XSD_ATTR',where,'Şemaya uygun olmayan nitelik: '+a.name);}
  for(const [a,v] of Object.entries(ty.attrs))if(v[1]&&!n.hasAttribute(a))fail('XSD_ATTR',where,'Zorunlu nitelik eksik: '+a);
  if(ty.simple&&(!simple(ty.simple,n.textContent,n)||n.children.length))fail('XSD_VALUE',where,'Metin değeri şemaya uygun değil.');
  if(!ty.mixed&&!ty.simple&&Array.from(n.childNodes).some(c=>c.nodeType===3&&c.textContent.trim()))fail('XSD_TEXT',where,'Bu düzeyde doğrudan metin kullanılamaz.');
  const children=Array.from(n.children);let i=0;
  function starts(rule){if(rule[0]==='element')return children[i]?.namespaceURI===NS&&children[i]?.localName===rule[3];return rule[3].some(starts);}
  function consume(rule){const [kind,min,max,body,target]=rule;let count=0;
   if(kind==='element'){while((max<0||count<max)&&starts(rule)){visit(children[i++],target);count++;}}
   else if(kind==='choice'){while(max<0||count<max){const c=body.find(starts);if(!c)break;const old=i;consume(c);if(i===old)break;count++;}}
   else {while(count<min||((max<0||count<max)&&starts(rule))){const old=i;for(const c of body)consume(c);count++;if(i===old)break;}}
   if(count<min)fail('XSD_ORDER',where,'Eksik veya sırasız öğe: '+(kind==='element'?body:kind));
  }
  if(ty.content)consume(ty.content);
  if(i!==children.length)fail('XSD_ORDER',where,'Beklenmeyen öğe veya sıra: '+children[i]?.localName);
 }
 visit(main,'tr:LegislationType');for(const [v,n] of refs)if(!ids.has(v))fail('XSD_IDREF',n.localName,'Çözülemeyen XML kimlik atfı: '+v);
}
root.EasaTrV22Preflight={check};
})(window);
