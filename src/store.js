/* التخزين المحلي: يقدّم للتطبيق نفس واجهة قاعدة البيانات، ويحفظ في هذا الجهاز فقط */
const STORE=(()=>{
 const KEY='masareef:v1';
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
 const os=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?'ios':/Android/.test(navigator.userAgent)?'android':'other';
 return{os,installed:()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,
  replace:d=>{write(d);fire()},wipe:()=>{localStorage.removeItem(KEY);localStorage.removeItem('masareef:backup');location.reload()},save,
  claude:{use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>'me'}:n==='downloads'?{save}:null}};
})();
self.claude=STORE.claude;
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
