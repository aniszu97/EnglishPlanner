/* Changes the words inside an RPH Word file and leaves everything else in the file as it was. */
const RPHDOC=(()=>{
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',XS='http://www.w3.org/XML/1998/namespace';
const T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return ~c>>>0};
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
function unzip(b){const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw{code:'baddoc'};
 let p=v.getUint32(e+16,true);const o=[];for(let i=v.getUint16(e+10,true);i>0;i--){const nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),cs=v.getUint32(p+20,true),lo=v.getUint32(p+42,true),st=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);
  o.push({nb:b.slice(p+46,p+46+nl),name:new TextDecoder().decode(b.slice(p+46,p+46+nl)),m:v.getUint16(p+10,true),tm:v.getUint32(p+12,true),crc:v.getUint32(p+16,true),us:v.getUint32(p+24,true),at:v.getUint32(p+38,true),d:b.slice(st,st+cs)});p+=46+nl+xl+cl}return o}
function zip(es){const a=[],c=[];let off=0,cz=0;for(const e of es){const h=new DataView(new ArrayBuffer(30)),k=new DataView(new ArrayBuffer(46));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(8,e.m,true);h.setUint32(10,e.tm,true);h.setUint32(14,e.crc,true);h.setUint32(18,e.d.length,true);h.setUint32(22,e.us,true);h.setUint16(26,e.nb.length,true);
  k.setUint32(0,0x02014b50,true);k.setUint16(4,20,true);k.setUint16(6,20,true);k.setUint16(8,0x800,true);k.setUint16(10,e.m,true);k.setUint32(12,e.tm,true);k.setUint32(16,e.crc,true);k.setUint32(20,e.d.length,true);k.setUint32(24,e.us,true);k.setUint16(28,e.nb.length,true);k.setUint32(38,e.at,true);k.setUint32(42,off,true);
  a.push(h.buffer,e.nb,e.d);c.push(k.buffer,e.nb);off+=30+e.nb.length+e.d.length;cz+=46+e.nb.length}
 const z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,es.length,true);z.setUint16(10,es.length,true);z.setUint32(12,cz,true);z.setUint32(16,off,true);return new Blob([...a,...c,z.buffer]).arrayBuffer().then(x=>new Uint8Array(x))}

const isW=(n,l)=>n.namespaceURI===W&&n.localName===l,up=(n,l)=>{while(n&&!(n.nodeType===1&&isW(n,l)))n=n.parentNode;return n};
function linesOf(x){const o=[];for(const p of x.getElementsByTagNameNS(W,'p')){let L={p,ts:[],text:''};o.push(L);const w=n=>{for(const c of n.childNodes){if(c.nodeType!==1||(c.namespaceURI===W&&c.localName==='p'))continue;
   if(isW(c,'t')){L.ts.push({n:c,a:L.text.length});L.text+=c.textContent}else if(isW(c,'br')&&!c.getAttributeNS(W,'type')){L={p,ts:[],text:'',br:c};o.push(L)}else if(isW(c,'tab')&&isW(n,'r')){L.text+='\t'}else if(!isW(c,'pPr')&&!isW(c,'rPr'))w(c)}};w(p)}
 o.forEach((l,i)=>{l.i=i});return o}
const HD={ob:/^\s*OBJECTIVES?\b/,pre:/^\s*PRE\s*-?\s*LESSON/,del:/^\s*LESSON DELIVERY/,diff:/^\s*DIFFERENTIATION/,lp:/^\s*LESS PROFICIENT/,mp:/^\s*MORE PROFICIENT/,tk:/^\s*THINKING SKILL/,a21:/^\s*21\s*ST/,aid:/^\s*TEACHING AIDS?/,ref:/^\s*REFLECTION/};
const REG={ob:['ob',['pre','del']],pre:['pre',['del','diff']],body:['del',['diff','lp','tk']],lp:['lp',['mp','tk','aid']],mp:['mp',['tk','a21','aid']],aid:['aid',['ref']]};
const region=(L,k)=>{const[a,z]=REG[k],s=L.findIndex(l=>HD[a].test(l.text));if(s<0)return null;let e=L.length;for(let i=s+1;i<L.length;i++)if(z.some(h=>HD[h].test(L[i].text))){e=i;break}return[s,e]};
const NC=/[\p{L}\p{N}]/u;
function find(L,[s,e],items){let str='';const map=[];for(let i=s;i<e;i++){const t=L[i].text;for(let j=0;j<t.length;j++)if(NC.test(t[j])){str+=t[j].toLowerCase()[0];map.push([i,j])}}
 let cur=0;return items.map(it=>{const n=[...it].filter(c=>NC.test(c)).map(c=>c.toLowerCase()[0]).join('');if(!n)return null;const at=str.indexOf(n,cur);if(at<0)return null;cur=at+n.length;const[a,b]=map[at],[c,d]=map[cur-1];let z=d+1;const t=L[c].text;while(z<t.length&&/[.!?)\]'"”’…]/.test(t[z]))z++;let y=b;while(y>0&&/[(\['"“‘]/.test(L[a].text[y-1])&&/[(\['"“‘]/.test(it[0]))y--;return{a,b:y,c,d:z}})}
const put=(n,s)=>{n.textContent=s;n.setAttributeNS(XS,'xml:space','preserve')};
function splice(l,a,b,s,atStart){// replace characters a..b of one line, touching only the runs that hold them
 let done=false;const pick=l.ts.filter(t=>{const z=t.a+t.n.textContent.length;return a===b?(atStart?t.a<=a&&a<z:t.a<a&&a<=z):t.a<b&&z>a});const use=pick.length?pick:l.ts.slice(-1);if(!use.length)return false;
 for(const t of use.slice(0,a===b?1:undefined)){const x=t.n.textContent,i=Math.max(0,Math.min(x.length,a-t.a)),j=Math.max(i,Math.min(x.length,b-t.a));put(t.n,x.slice(0,i)+(done?'':s)+x.slice(j));done=true}return true}
const fit=(old,item,s)=>/^\p{Ll}/u.test(old)&&/^\p{Lu}/u.test(item)&&/^\p{Lu}(?!\p{Lu})/u.test(s)&&!/^I\b/.test(s)?s[0].toLowerCase()+s.slice(1):s;
const lead=t=>/^\s*\d+\.\s+$/.test(t)?t:/^\s*[•\-–]\s*$/.test(t)?t:/\bpupils will be able to\s+$/i.test(t)&&t.length<90?t:'';
function setText(L,r,item,s){const l=L[r.a];const z=r.a===r.c?r.d:l.text.length,old=l.text.slice(r.b,z);s=fit(old,item,s);
 for(let i=r.c;i>r.a;i--){if(i===r.c&&r.d<L[i].text.trimEnd().length)splice(L[i],0,r.d,'');else dropLine(L[i])}
 const it=fit(old,item,item),pq=(a,b)=>{let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;let q=0;while(q<a.length-p&&q<b.length-p&&a[a.length-1-q]===b[b.length-1-q])q++;return[p,q]};
 let[p,q]=pq(old,s);if(it!==old&&r.a===r.c){// the file has spacing or blanks that the planner shows shorter: keep them, change only the edited words
  let[u,v]=pq(it,s);const at=(t,n)=>{let c=0,i=0;for(;i<t.length&&c<n;i++)if(NC.test(t[i]))c++;return i},cn=t=>[...t].filter(c=>NC.test(c)).length;while(u>0&&!NC.test(it[u-1]))u--;while(v>0&&!NC.test(it[it.length-v]))v--;
  const tot=cn(old);if(tot===cn(it)){const i=at(old,cn(it.slice(0,u))),n=cn(it.slice(it.length-v));let j=old.length,c=0;while(c<n&&j>0)if(NC.test(old[--j]))c++;if(j>=i){splice(l,r.b+i,r.b+j,s.slice(u,s.length-v),i===0);return}}}
 splice(l,r.b+p,z-q,s.slice(p,s.length-q),p===0)}
const stripIds=n=>{for(const x of[n,...n.getElementsByTagName('*')])for(const a of[...x.attributes])if(/paraId|textId|^w:rsid/.test(a.name))x.removeAttributeNode(a)};
function blankLike(p,run,text){const c=p.cloneNode(false);stripIds(c);const pr=[...p.children].find(x=>isW(x,'pPr'));if(pr)c.append(pr.cloneNode(true));const d=p.ownerDocument,r=d.createElementNS(W,'w:r'),rp=run&&[...run.children].find(x=>isW(x,'rPr'));if(rp)r.append(rp.cloneNode(true));const t=d.createElementNS(W,'w:t');put(t,text);r.append(t);c.append(r);return{p:c,t}}
function dropLine(l){const sib=[...l.p.getElementsByTagNameNS(W,'br')].some(b=>!b.getAttributeNS(W,'type'));
 if(!sib){const box=l.p.parentNode,ps=[...box.children].filter(x=>isW(x,'p'));if(ps.length>1&&box.lastElementChild!==l.p)l.p.remove();else for(const t of l.ts)put(t.n,'')}
 else{for(const t of l.ts)t.n.remove();if(l.br)l.br.remove();else{const b=[...l.p.getElementsByTagNameNS(W,'br')].find(b=>!b.getAttributeNS(W,'type'));b?.remove()}}}
function lcs(a,b){const m=a.map(()=>0).concat(0).map(()=>Array(b.length+1).fill(0));for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)m[i][j]=a[i]===b[j]?m[i+1][j+1]+1:Math.max(m[i+1][j],m[i][j+1]);const o=[];let i=0,j=0;while(i<a.length&&j<b.length)if(a[i]===b[j])o.push([i++,j++]);else if(m[i+1][j]>=m[i][j+1])i++;else j++;return o}
function plan(A,B){// for every original item: its new text, or null when removed, and any items added after it
 const out=A.map(x=>({t:null,add:[]})),k=[...lcs(A,B),[A.length,B.length]];let i=0,j=0;for(const[x,y]of k){while(i<x&&j<y)out[i++].t=B[j++];while(j<y){if(i>0)out[i-1].add.push(B[j++]);else{const n=B.slice(0,y);out[0].t=n[0];out[0].add.push(...n.slice(1),A[0]);j=y;i=1}}if(i<=x&&x<A.length){if(!(i>x))out[x].t=A[x];i=x+1;j=y+1}else{i=x+1;j=y+1}}return out}
// objectives and pre-lesson steps sit side by side in their own cells, so they are matched by position
const cellPlan=(A,B)=>A.map((_,i)=>({t:i<B.length?B[i]:null,add:i===A.length-1?B.slice(A.length):[]}));
function edit(x,p0,p1,o={}){const miss=[];let L=linesOf(x);const seq=new Map();let sq=0;for(const l of L){const m=/^\s*(\d+)\.\s/.exec(l.text);if(m&&l.ts[0]){if(+m[1]===1||!sq)sq++;seq.set(l.ts[0].n,sq)}}
 const base=(()=>{const r=region(L,'pre'),l=r&&L.slice(r[0]+1,r[1]).find(l=>l.ts.length);return l&&up(l.ts[l.ts.length-1].n,'r')})();
 const groups=[['ob',p0.ob,p1.ob],['pre',p0.pre,p1.pre],['lp',[p0.lp],[p1.lp]],['mp',[p0.mp],[p1.mp]],['aid',[p0.aid],[p1.aid]]].map(([k,a,b])=>[k,a.filter(Boolean),b.filter(Boolean)]);
 const bA=[],bB=p1.body.map(b=>b[1].filter(Boolean));p0.body.forEach(([,a],gi)=>a.forEach(t=>bA.push([gi,t])));
 const work=[];
 for(const[k,a,b]of groups){if(JSON.stringify(a)===JSON.stringify(b))continue;const r=region(L,k);if(!r){miss.push(k);continue}if(!a.length)work.push({k,r,fill:b});else work.push({k,A:a,at:find(L,r,a),ops:k==='ob'||k==='pre'?cellPlan(a,b):b.length?plan(a,b):a.map(()=>({t:null,add:[]}))})}
 if(JSON.stringify(p0.body.map(b=>b[1]))!==JSON.stringify(p1.body.map(b=>b[1]))){const r=region(L,'body');if(!r)miss.push('body');else{const at=find(L,r,bA.map(z=>z[1]));p0.body.forEach(([h,a],gi)=>{const b=bB[gi];if(JSON.stringify(a)===JSON.stringify(b))return;if(!a.length){miss.push(h);return}work.push({k:h,A:a,at:at.filter((_,i)=>bA[i][0]===gi),ops:b.length?plan(a,b):a.map(()=>({t:null,add:[]}))})})}}
 const jobs=[];for(const w of work){if(w.fill){jobs.push({w,line:w.r[0]});continue}w.ops.forEach((op,i)=>{const same=op.t===w.A[i]&&!op.add.length;if(same)return;if(!w.at[i]){miss.push(w.k);return}jobs.push({w,r:w.at[i],op,item:w.A[i],line:w.at[i].a,col:w.at[i].b})})}
 if(miss.length)return{miss:[...new Set(miss)]};
 jobs.sort((a,b)=>b.line-a.line||(b.col||0)-(a.col||0));
 for(const j of jobs){L=linesOf(x);if(j.w.fill){const h=L[j.w.r[0]],[s,e]=j.w.r;let ref=null;const em=L.slice(s+1,e).find(l=>!l.text.trim()&&!l.br);const N=j.w.fill;let from=0;if(em){const own=[...em.p.children].find(c=>isW(c,'r')),b=blankLike(em.p,own&&[...own.children].some(c=>isW(c,'rPr'))?own:base,N[0]);em.p.replaceWith(b.p);ref=b.p;from=1}else ref=h.p;for(const t of N.slice(from)){const b=blankLike(ref===h.p?up(base,'p'):ref,base,t);ref.after(b.p);ref=b.p}continue}
  const r=j.r,l=L[r.a],last=L[r.c],pre=l.text.slice(0,r.b),ld=lead(pre),tn=(last.ts.filter(t=>t.a<r.d&&t.n.textContent).pop()||l.ts[0]).n,run=up(tn,'r'),sid=seq.get(l.ts[0].n),tail=last.text.slice(r.d);
  // additions first, so the ranges on this line stay valid
  if(j.op.add.length){if(NC.test(tail))splice(last,r.d,r.d,' '+j.op.add.join(' '));else{const multi=!!l.br||[...l.p.getElementsByTagNameNS(W,'br')].some(b=>!b.getAttributeNS(W,'type'));let ref=multi?last.ts[last.ts.length-1].n:last.p;for(const a of j.op.add){const txt=ld+(/able to\s+$/i.test(ld)?fit('x','X',a):a);if(multi){const d=x,b=d.createElementNS(W,'w:br'),t=d.createElementNS(W,'w:t');put(t,txt);ref.after(b);b.after(t);ref=t;if(sid&&/\d/.test(ld))seq.set(t,sid)}else{const b=blankLike(l.p,run,txt);ref.after(b.p);ref=b.p;if(sid&&/\d/.test(ld))seq.set(b.t,sid)}}}}
  if(j.op.t===null){const whole=!NC.test(tail)&&(ld===pre||!pre.trim());if(whole)for(let i=r.c;i>=r.a;i--)dropLine(L[i]);else{for(let i=r.c;i>r.a;i--)dropLine(L[i]);splice(l,r.b,r.a===r.c?r.d:l.text.length,'')}}
  else if(j.op.t!==j.item)setText(L,r,j.item,j.op.t)}
 const n={};if(jobs.some(j=>j.op&&(j.op.add.length||j.op.t===null)))for(const l of linesOf(x)){const s=l.ts[0]&&seq.get(l.ts[0].n),m=s&&/^(\s*)(\d+)(?=\.\s)/.exec(l.text);if(m){n[s]=(n[s]||0)+1;if(+m[2]!==n[s])splice(l,m[1].length,m[1].length+m[2].length,''+n[s],true)}}
 L=linesOf(x);if(o.day||o.date){const th=L.findIndex(l=>HD.ob.test(l.text)),H=L.slice(0,th<0?15:th);for(const l of H){let m;if(o.day&&(m=/^\s*(MON|TUES|WEDNES|THURS|FRI)DAY\b/i.exec(l.text))&&m[0].trim().toUpperCase()!==o.day)splice(l,m[0].length-m[0].trim().length,m[0].length,o.day,true);if(o.date&&(m=/^\s*\d\d\/\d\d\/\d{4}/.exec(l.text))&&m[0].trim()!==o.date)splice(l,m[0].length-m[0].trim().length,m[0].length,o.date,true)}}
 for(const[lab,txt]of[['TIME',o.time],['YEAR',o.cls]])if(txt){L=linesOf(x);const i=L.findIndex(l=>l.text.trim()===lab&&up(l.p,'tc'));if(i<0)continue;let c=up(L[i].p,'tc').nextElementSibling;while(c&&!isW(c,'tc'))c=c.nextElementSibling;const v=c&&L.find(l=>up(l.p,'tc')===c);if(!v)continue;const old=v.text.trim();if(old===txt||old.startsWith(txt+' '))continue;
  if(!old){const dy=L.findIndex(l=>l.text.trim()==='DAY'),run=dy>=0&&L[dy+1].ts[0]?up(L[dy+1].ts[0].n,'r'):base;v.p.replaceWith(blankLike(v.p,run,txt).p)}else if(lab==='TIME'&&/^\(/.test(old))splice(v,0,0,txt+' ',true);else splice(v,0,v.text.length,txt,true)}
 if(o.ref){L=linesOf(x);const i=L.findIndex(l=>HD.ref.test(l.text));if(i>=0){const c=up(L[i].p,'tc'),R=L.slice(i+1).filter(l=>up(l.p,'tc')&&(up(l.p,'tc')===c||l.i===i+1)),em=R.find(l=>!l.text.trim()),b=blankLike((em||L[i]).p,base,o.ref);if(em)em.p.replaceWith(b.p);else(R[R.length-1]||L[i]).p.after(b.p)}}
 return{miss:[]}}
async function apply(bytes,p0,p1,o){const es=unzip(bytes),e=es.find(e=>e.name==='word/document.xml');if(!e)throw{code:'baddoc'};const src=new TextDecoder().decode(e.m===8?await pipe(e.d,new DecompressionStream('deflate-raw')):e.d),x=new DOMParser().parseFromString(src,'application/xml');if(x.getElementsByTagName('parsererror').length)throw{code:'baddoc'};
 const r=edit(x,p0,p1,o);if(r.miss.length)throw{code:'nomatch',miss:r.miss};const out=new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(x.documentElement));e.crc=crc(out);e.us=out.length;e.d=await pipe(out,new CompressionStream('deflate-raw'));e.m=8;return zip(es)}
return{apply,unzip}})();
