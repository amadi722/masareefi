/* التخزين المحلي: يقدّم للتطبيق نفس واجهة قاعدة البيانات، ويحفظ في هذا الجهاز فقط */
const STORE=(()=>{
 const KEY='masareef:v1',TYPES=['exp','inc','save','out','mv','rep','bor','col','len'];
 const read=()=>{const r=localStorage.getItem(KEY);return r?JSON.parse(r):{}};
 const write=m=>{try{localStorage.setItem(KEY,JSON.stringify(m))}catch(e){throw{code:'quota_exceeded',message:String(e)}}};
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const merge=(a,b)=>{const o={...a};for(const k of Object.keys(b))o[k]=obj(b[k])?merge(obj(o[k])?o[k]:{},b[k]):b[k];return o};
 let next=null;
 const fire=()=>{if(!next)return;const m=read();next({docs:Object.keys(m).map(id=>({id,exists:true,data:()=>m[id]})),metadata:{fromCache:false}})};
 const put=(id,v,upd)=>{const m=read();if(upd&&!m[id])throw{code:'invalid_argument'};m[id]=upd?merge(m[id],v):v;if(m[id].items)for(const k of Object.keys(m[id].items))if(m[id].items[k]===null)delete m[id].items[k];write(m);fire()};
 const col={doc:id=>({set:async v=>put(id,v),update:async v=>put(id,v,1)}),onSnapshot:(f,err)=>{next=f;try{fire()}catch(e){err(e)}}};
 addEventListener('storage',e=>{if(e.key===KEY)fire()});
 const save=async({filename,data})=>{
  const type=filename.endsWith('.csv')?'text/csv':'application/json',f=new File([data],filename,{type});
  if(navigator.maxTouchPoints>0&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]});
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
 /* ملف الاستعادة قد يأتي من أي مكان: نعيد بناء كل قيمة بنوعها المتوقع ونرفض ما سواها */
 const S=(x,n=200)=>typeof x==='string'?x.slice(0,n):'',N=x=>Number.isFinite(x)?x:0,I=x=>Math.max(0,Math.trunc(N(x))),L=x=>Array.isArray(x)?x.filter(obj):[];
 const D=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return'';const d=new Date(x+'T00:00:00Z');return!isNaN(d)&&d.toISOString().startsWith(x)?x:''};
 const named=y=>({id:S(y.id,60),n:S(y.n),...(y.x?{x:true}:{})});
 const clean=raw=>{
  if(!obj(raw)||raw.app!=='masareef'||!obj(raw.docs))throw Error('format');
  const out={};let count=0;
  for(const[k,d]of Object.entries(raw.docs)){
   if(k==='cfg'&&obj(d)){const c={...(I(d.cv)?{cv:I(d.cv)}:{}),day:Math.min(28,Math.max(1,I(d.day)||1)),cur:S(d.cur,20),inc:N(d.inc),bal0:N(d.bal0),sav0:N(d.sav0),
     ...(obj(d.theme)&&/^#[0-9a-f]{6}$/i.test(d.theme.c)&&['auto','light','dark'].includes(d.theme.m)?{theme:{c:d.theme.c,m:d.theme.m}}:{}),...(d.nu===1?{nu:1}:{}),...(Array.isArray(d.yrs)?{yrs:d.yrs.filter(x=>obj(x)&&Number.isInteger(x.y)&&x.y>=1990&&x.y<=2200).slice(0,100).map(x=>({y:x.y,i:Math.max(0,N(x.i)),e:Math.max(0,N(x.e)),s:Math.max(0,N(x.s))}))}:{}),
     rec:L(d.rec).filter(r=>N(r.a)>0).map(r=>({id:S(r.id,60),a:N(r.a),c:S(r.c,60),s:S(r.s,60),k:S(r.k,60),left:I(r.left),pd:Math.trunc(N(r.pd)),lb:Number.isFinite(r.lb)?r.lb:null})),
     debts:L(d.debts).filter(x=>D(x.d)).map(x=>({...named(x),o:x.o?1:0,note:S(x.note),d:D(x.d),due:D(x.due),b:N(x.b)}))};
    if(Array.isArray(d.cats))c.cats=L(d.cats).map(x=>({...named(x),i:S(x.i,20),b:N(x.b),s:L(x.s).map(named)}));
    if(Array.isArray(d.src))c.src=L(d.src).map(named);
    const acc=L(d.acc).map(x=>({...named(x),b:N(x.b)}));if(acc.some(a=>!a.x))c.acc=acc;
    out.cfg=c}
   else if(/^m-\d{4}-\d{2}$/.test(k)&&obj(d)&&obj(d.items))for(const[id,t]of Object.entries(d.items)){
    if(!obj(t)||!TYPES.includes(t.t)||!(N(t.a)>0)||!D(t.d)||!/^[\w-]{1,60}$/.test(id))continue;
    const v={t:t.t,a:t.a,d:t.d,at:N(t.at)};for(const f of['c','s','n','k','k2','r','g','src'])if(typeof t[f]==='string')v[f]=S(t[f]);
    ((out['m-'+t.d.slice(0,7)]??={items:{}}).items)[id]=v;count++}}
  if(!out.cfg)throw Error('format');return{docs:out,count}};
 /* قفل الشاشة يخص هذا الهاتف، فلا يدخل في النسخة الاحتياطية */
 const noLock=m=>{if(!m.cfg)return m;const{lock,...c}=m.cfg;return{...m,cfg:c}};
 const os=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?'ios':/Android/.test(navigator.userAgent)?'android':'other';
 return{os,installed:()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,
  file:()=>JSON.stringify({app:'masareef',v:1,at:new Date().toISOString(),docs:noLock(read())}),clean,replace:d=>{const k=read().cfg?.lock;write(k?{...d,cfg:{...d.cfg,lock:k}}:d);fire()},wipe:()=>{localStorage.removeItem(KEY);localStorage.removeItem('masareef:backup');location.reload()},save,
  last:()=>{try{return+localStorage.getItem('masareef:backup')||0}catch{return 0}},mark:()=>{try{localStorage.setItem('masareef:backup',Date.now())}catch{}},
  claude:{use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>'me'}:n==='downloads'?{save}:null}};
})();
self.claude=STORE.claude;
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
