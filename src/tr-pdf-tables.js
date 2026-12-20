/* Ruled-table candidate detector for PDF.js 5.x. Conservative: closed rectangular
   grids only. It never guesses unruled/irregular tables or overwrites source. */
(function(root){
'use strict';
const tol=1.25,close=(a,b)=>Math.abs(a-b)<=tol, mm=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
function cluster(vals){const out=[];for(const a of vals.sort((a,b)=>a-b)){const p=out.at(-1);if(p&&Math.abs(a-p[0])<=tol){p.push(a);}else out.push([a]);}return out.map(ar=>ar.reduce((a,b)=>a+b,0)/ar.length);}
function unionCoverage(segs,a,b){let end=a,total=0;for(const s of segs.map(s=>[Math.max(a,s[0]),Math.min(b,s[1])]).filter(s=>s[1]>s[0]).sort((a,b)=>a[0]-b[0])){if(s[0]>end)end=s[0];if(s[1]>end){total+=s[1]-end;end=s[1];}}return total>=Math.max(0,(b-a)-Math.max(1.7,(b-a)*.06));}
function extractLines(op,OPS){
 let m=[1,0,0,1,0,0],stack=[],lines=[];
 const point=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
 const add=(x,y,X,Y)=>{const a=point(x,y),b=point(X,Y),w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);if(w>5&&h<2)lines.push({dir:'h',at:(a[1]+b[1])/2,a:Math.min(a[0],b[0]),b:Math.max(a[0],b[0])});else if(h>5&&w<2)lines.push({dir:'v',at:(a[0]+b[0])/2,a:Math.min(a[1],b[1]),b:Math.max(a[1],b[1])});};
 for(let i=0;i<op.fnArray.length;i++){const f=op.fnArray[i],args=op.argsArray[i];
  if(f===OPS.save)stack.push(m.slice());else if(f===OPS.restore)m=stack.pop()||[1,0,0,1,0,0];else if(f===OPS.transform)m=mm(m,args);
  else if(f===OPS.constructPath&&args?.[0]!==OPS.endPath&&args?.[2]){
   const [x,y,X,Y]=args[2],w=X-x,h=Y-y;
   if(w>5&&h<=1.8)add(x,(y+Y)/2,X,(y+Y)/2);else if(h>5&&w<=1.8)add((x+X)/2,y,(x+X)/2,Y);
   else if([OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(args[0])){
     for(const path of args[1]||[]){let prev=null,first=null;for(let j=0;j<path.length;){const k=path[j++];if(k===0||k===1){const pt=[path[j++],path[j++]];if(k===1&&prev)add(...prev,...pt);if(k===0)first=pt;prev=pt;}else if(k===4){if(first&&prev)add(...prev,...first);prev=first;}else break;}}
   }
  }
 }
 return lines;
}
function tables(op,OPS,fragments,page){
 const lines=extractLines(op,OPS);if(lines.length<6||lines.length>5000)return [];
 // Connect overlapping/intersecting rulings. Disjoint grids on same page remain distinct.
 const parent=lines.map((_,i)=>i),find=i=>parent[i]===i?i:parent[i]=find(parent[i]),join=(i,j)=>{i=find(i);j=find(j);if(i!==j)parent[j]=i;};
 for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){let a=lines[i],b=lines[j];if(a.dir===b.dir){if(close(a.at,b.at)&&Math.min(a.b,b.b)+tol>=Math.max(a.a,b.a))join(i,j);}else{if(a.dir==='v')[a,b]=[b,a];if(b.at>=a.a-tol&&b.at<=a.b+tol&&a.at>=b.a-tol&&a.at<=b.b+tol)join(i,j);}}
 const comps=new Map();for(let i=0;i<lines.length;i++){const k=find(i);if(!comps.has(k))comps.set(k,[]);comps.get(k).push(lines[i]);}
 let seq=0;const out=[];
 for(const c of comps.values()){
  const hor=c.filter(l=>l.dir==='h'),ver=c.filter(l=>l.dir==='v');const xs=cluster(ver.map(l=>l.at)),ys=cluster(hor.map(l=>l.at)).reverse();
  if(xs.length<3||ys.length<3||xs.length>30||ys.length>120||xs.at(-1)-xs[0]<40||ys[0]-ys.at(-1)<20)continue;
  const nx=xs.length-1,ny=ys.length-1,hh=(y,x1,x2)=>unionCoverage(hor.filter(l=>close(l.at,y)).map(l=>[l.a,l.b]),x1,x2),vv=(x,y1,y2)=>unionCoverage(ver.filter(l=>close(l.at,x)).map(l=>[l.a,l.b]),y1,y2);
  if(!hh(ys[0],xs[0],xs.at(-1))||!hh(ys.at(-1),xs[0],xs.at(-1))||!vv(xs[0],ys.at(-1),ys[0])||!vv(xs.at(-1),ys.at(-1),ys[0]))continue;
  const p=Array.from({length:nx*ny},(_,i)=>i),f=i=>p[i]===i?i:p[i]=f(p[i]),u=(i,j)=>{p[f(j)]=f(i);};
  for(let r=0;r<ny;r++)for(let col=0;col<nx;col++){const i=r*nx+col;if(col+1<nx&&!vv(xs[col+1],ys[r+1],ys[r]))u(i,i+1);if(r+1<ny&&!hh(ys[r+1],xs[col],xs[col+1]))u(i,i+nx);}
  const spans=new Map();for(let r=0;r<ny;r++)for(let col=0;col<nx;col++){const k=f(r*nx+col),old=spans.get(k)||{r,R:r,c:col,C:col,n:0};old.r=Math.min(old.r,r);old.R=Math.max(old.R,r);old.c=Math.min(old.c,col);old.C=Math.max(old.C,col);old.n++;spans.set(k,old);}
  if([...spans.values()].some(s=>(s.R-s.r+1)*(s.C-s.c+1)!==s.n))continue;
  const rows=Array.from({length:ny},()=>[]);let written=0;
  for(const s of spans.values()){const x=xs[s.c],X=xs[s.C+1],y=ys[s.R+1],Y=ys[s.r],parts=fragments.filter(t=>t.x+t.w*.45>=x-.6&&t.x+t.w*.45<=X+.6&&t.y>=y-1&&t.y<Y+1).sort((a,b)=>b.y-a.y||a.x-b.x);
   const text=[];let last=null;for(const t of parts){if(last===null||Math.abs(last.y-t.y)>3){text.push(t.text);}else text[text.length-1]+=(t.x-(last.x+last.w)>Math.max(1.5,(last.h||10)*.10)?' ':'')+t.text;last=t;}
   const value=text.join('\n').trim();if(value)written++;
   rows[s.r].push({column:s.c+1,colSpan:s.C-s.c+1,rowSpan:s.R-s.r+1,text:value});
  }
  // Every row must have a physical starting cell and meaningful text overall.
  if(rows.some(r=>!r.length)||written<3)continue;
  rows.forEach(r=>r.sort((a,b)=>a.column-b.column));
  out.push({id:'P'+page+'T'+(++seq),page,columns:nx,bbox:[xs[0],ys.at(-1),xs.at(-1),ys[0]],xs,rows});
 }
 return out;
}
root.EasaPdfTables={tables};
})(window);
