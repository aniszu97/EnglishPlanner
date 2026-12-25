/* Connects the planner to Google Drive through your own Apps Script, keeps a copy on this device so it opens
   without internet, and sends changes later if the internet is off. Nothing private is written in this file. */
(() => {
const LINK='planner-link',get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let cfg=get(LINK),rev=0,state=null,out={},pushing=false,last=0,lastErr='';
/* a small store on this device */
const idb=new Promise((ok,no)=>{const r=indexedDB.open('planner',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=async(m,...a)=>{const d=await idb;return new Promise((ok,no)=>{const t=d.transaction('kv',m==='get'?'readonly':'readwrite'),q=t.objectStore('kv')[m](...a);q.onerror=()=>no(q.error);if(m==='get')q.onsuccess=()=>ok(q.result);else{t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error)}})};
async function api(action,more={},c=cfg){let r;try{r=await fetch(c.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({key:c.key,action,...more})})}catch{throw{code:navigator.onLine?'server_unavailable':'offline'}}
 let j;try{j=await r.json()}catch{throw{code:'badlink'}}if(!j.ok)throw{code:j.error==='badkey'?'badkey':'tool_error',message:j.error};return j.data}

/* ---------- records ---------- */
const subs=[],snap=c=>({docs:Object.entries(state[c]||{}).map(([id,v])=>({id,data:()=>v})),metadata:{fromCache:false}});
const tell=c=>{for(const s of subs)if(state&&(!c||s.c===c))s.f(snap(s.c))};
const keep=()=>kv('put',{rev,state,out},'records').catch(()=>{});
const mix=d=>{for(const k in out){const[c,id]=k.split('|');(d[c]??={});if(out[k]===null)delete d[c][id];else d[c][id]=out[k]}return d};
async function pull(){const d=await api('pull',{rev:state?rev:0});last=Date.now();lastErr='';if(d.data){rev=d.rev;state=mix(d.data);await keep();tell()}pill()}
let pt=0;const later=(ms=900)=>{clearTimeout(pt);pt=setTimeout(push,ms)};
async function push(){if(pushing||!Object.keys(out).length)return;pushing=true;const sent={...out};try{const ops=Object.entries(sent).map(([k,v])=>{const i=k.indexOf('|');return[k.slice(0,i),k.slice(i+1),v]}),d=await api('push',{ops});
  for(const k in sent)if(out[k]===sent[k])delete out[k];if(d.from===rev)rev=d.rev;else rev=0;last=Date.now();lastErr='';await keep()}catch(e){lastErr=e.code}pushing=false;pill();if(Object.keys(out).length)later(lastErr?20000:900);else if(!rev)pull().catch(()=>{})}
const db={doc:p=>{const[,,c,...r]=p.split('/'),id=r.join('/'),put=async v=>{(state[c]??={});if(v===null)delete state[c][id];else state[c][id]=v;out[c+'|'+id]=v;await keep();pill();later()};return{set:v=>put(JSON.parse(JSON.stringify(v))),delete:()=>put(null)}},
 collection:p=>({onSnapshot:f=>{subs.push({c:p.split('/')[2],f});if(state)setTimeout(()=>f(snap(p.split('/')[2])),0);return()=>{}}})};
addEventListener('online',()=>{push();pull().catch(()=>{})});
document.addEventListener('visibilitychange',()=>{if(!cfg||!state)return;if(document.hidden)push();else pull().catch(e=>{lastErr=e.code;pill()})});
setInterval(()=>{if(cfg&&state&&!document.hidden&&!Object.keys(out).length)pull().catch(e=>{lastErr=e.code;pill()})},90000);
addEventListener('beforeunload',e=>{if(pushing)e.preventDefault()});

/* ---------- Drive ---------- */
const b64=b=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]||'');f.onerror=()=>no({code:'tool_error'});f.readAsDataURL(b)});
const mcp={listTools:async()=>({fileArgs:true}),callTool:async(s,t,i)=>{const input={...i};if(input.base64Content?.$file)input.base64Content=await b64(input.base64Content.$file.data);const d=await api(t,{input});return{payload:d,content:d?.blob?[{resource:{blob:d.blob}}]:[]}}};
window.claude={use:async n=>n==='db'?db:n==='mcp'?mcp:null};

/* ---------- lesson content: read from Drive once, then from this device ---------- */
async function content(name){const old=await kv('get',name).catch(()=>null);const fresh=()=>api('content',{name}).then(async d=>{await kv('put',d,name).catch(()=>{});return d});if(old)return old;return fresh()}
const net=window.fetch.bind(window);window.fetch=(u,o)=>{const m=/^plans-[456]\.json$/.exec(typeof u==='string'?u:'');return m?content(m[0]).then(d=>new Response(JSON.stringify(d))):net(u,o)};

/* ---------- small message when something waits to be sent ---------- */
function pill(){let e=document.getElementById('plpill');if(!e){e=document.createElement('div');e.id='plpill';e.setAttribute('role','status');document.body.append(e)}const n=Object.keys(out).length;
 e.textContent=lastErr==='badkey'?'The key was not accepted. Open Settings to connect again.':lastErr&&n?`${n} change${n===1?'':'s'} saved on this tablet. Waiting for the internet.`:'';e.hidden=!e.textContent;const c=document.getElementById('plcard');if(c)c.innerHTML=card()}
const card=()=>`<h2>Connection</h2><p>${lastErr==='badkey'?'The key was not accepted.':Object.keys(out).length?`${Object.keys(out).length} changes are waiting to be sent.`:last?`Up to date with Drive at ${new Date(last).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}.`:'Using the copy on this tablet.'}</p><div class="row"><button class="b" data-pl="sync">Update now</button><button class="b" data-pl="content">Reload lesson files</button><button class="b t" data-pl="off">Disconnect this tablet</button></div>`;
window.PLANNER={card};
document.addEventListener('click',async e=>{const a=e.target.closest?.('[data-pl]')?.dataset.pl;if(!a)return;e.preventDefault();e.stopPropagation();
 if(a==='sync'){await push();await pull().catch(x=>{lastErr=x.code;pill()})}
 if(a==='content'){try{for(const n of['content.json','plans-4.json','plans-5.json','plans-6.json'])await kv('put',await api('content',{name:n}),n);location.reload()}catch(x){lastErr=x.code;pill()}}
 if(a==='off'){const b=e.target.closest('button');if(!b.dataset.sure){b.dataset.sure=1;b.textContent=Object.keys(out).length?'Changes not sent yet will be lost. Press again to disconnect':'Press again to disconnect';return}await kv('clear').catch(()=>{});localStorage.removeItem(LINK);location.reload()}},true);

/* ---------- start ---------- */
const script=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=no;document.body.append(e)});
const why=c=>({offline:'There is no internet. Connect to the internet and try again.',server_unavailable:'The web app did not answer. Check the URL and that access is set to Anyone.',badlink:'This URL did not answer as the planner. Use the web app URL that ends in /exec, with access set to Anyone.',badkey:'The key is not right. Copy it again from the Apps Script log.'}[c]||'It did not work. Check that the files are in the English Planner App folder, then try again.');
function connect(msg=''){document.getElementById('shell').hidden=true;const d=document.createElement('main');d.id='plset';d.innerHTML=`<img src="icon-192.png" alt="" width="120" height="120"><h1>English planner</h1><p>Connect this tablet to your Google Drive. You do this once.</p><form><label>Web app URL<input id="plu" type="url" required placeholder="https://script.google.com/macros/s/.../exec" autocomplete="off"></label><label>Key<input id="plk" required autocomplete="off" autocapitalize="off" spellcheck="false"></label><p id="plm" role="alert"></p><button class="b p">Connect</button></form>`;document.body.append(d);d.querySelector('#plm').textContent=msg;if(cfg){d.querySelector('#plu').value=cfg.url}
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();const m=d.querySelector('#plm'),b=d.querySelector('button'),c={url:d.querySelector('#plu').value.trim(),key:d.querySelector('#plk').value.trim()};if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url)&&!/^http:\/\/localhost/.test(c.url)){m.textContent='Use the web app URL that starts with https://script.google.com and ends in /exec.';return}
  b.disabled=true;m.textContent='Connecting…';try{await api('ping',{},c);cfg=c;set(LINK,c);m.textContent='Connected. Reading your lessons from Drive. The first time takes about a minute.';await content('content.json');await pull();d.remove();document.getElementById('shell').hidden=false;run()}catch(x){m.textContent=why(x.code);b.disabled=false}}}
async function run(){window.DATA=await content('content.json');await script('docx.js');await script('app.js');pill();for(const y of[4,5,6])content(`plans-${y}.json`).catch(()=>{});if(state)pull().catch(e=>{lastErr=e.code;pill()});later(400)}
(async()=>{const old=await kv('get','records').catch(()=>null);if(old){rev=old.rev;state=old.state;out=old.out||{}}
 if(!cfg)return connect();
 try{if(!state)await pull();await run()}catch(e){if(e.code==='badkey'||!state)connect(why(e.code));else document.getElementById('msg').textContent=why(e.code)}})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
