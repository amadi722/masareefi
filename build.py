"""يبني docs/ من src/app.html (نفس ملف نسخة Claude) مع التخزين المحلي. التشغيل: python3 build.py"""
import hashlib, json, pathlib, re
R=pathlib.Path(__file__).parent; D=R/'docs'
s=(R/'src/app.html').read_text(); store=(R/'src/store.js').read_text()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
s,n=re.subn(r'<meta name="claude:search"[^>]*>\n','',s); assert n==1
s,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','''<meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';object-src 'none';base-uri 'none';form-action 'none'">
<meta name="description" content="تطبيق لتسجيل المصاريف والدخل والقروض والديون. بياناتك تبقى في هاتفك.">
<meta name="theme-color" content="#23851a" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#17590f" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">''',s); assert n==1
r('initial-scale=1"','initial-scale=1,viewport-fit=cover"')
r('<style>\n',"""<style>
@font-face{font-family:"Readex Pro";font-weight:160 700;font-display:swap;src:url(arabic.woff2) format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:"Readex Pro";font-weight:160 700;font-display:swap;src:url(latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2212}
""")
r('header{background:var(--head);color:#fff;padding:8px 14px 14px}','header{background:var(--head);color:#fff;padding:calc(8px + env(safe-area-inset-top,0px)) 14px 14px}')
r('#toast{position:fixed;top:8px;','#toast{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));')
r('<script>\n{','<script>\n'+store+'</script>\n<script>\n{')
# إعدادات افتراضية عامة
r('rec:[],','rec:[],') if s.count('rec:[],')==1 else None
r('debts:[],day:24,','debts:[],day:1,')
r("['أسهم','قرض الجامعة','قرض السيارة']","['قرض شخصي','قرض السيارة','قرض السكن']")
# نصوص تخص هذه النسخة
s,n=re.subn(r"\['phone','بياناتك',\[.*?\]\]\];","""['phone','بياناتك',['بياناتك محفوظة في هذا الهاتف فقط، ولا تُرسل إلى أي مكان ولا يراها أحد غيرك.','التطبيق يعمل دون إنترنت بعد أول فتح.','إذا حذفت التطبيق أو ضاع الهاتف، تضيع البيانات. لذلك احفظ نسخة احتياطية من آخر الإعدادات كل فترة، في مكان خارج الهاتف.','للانتقال إلى هاتف جديد، افتح التطبيق فيه واختر «استعادة نسخة»، ثم اختر الملف.']]];""",s,flags=re.S); assert n==1
i=s.index("${dl?`<section class=\"card\"><h2>نسخة من بياناتك</h2>"); j=s.index("<p class=\"mut\" id=\"ver\"",i)
s=s[:i]+"""<section class="card"><h2>النسخ الاحتياطي</h2><p class="mut">بياناتك في هذا الهاتف فقط. ${STORE.last()?'آخر نسخة: '+sd(new Date(STORE.last())):'لم تحفظ نسخة بعد.'}</p><div class="act"><button class="pay" data-a="backup">حفظ نسخة</button><button class="ln" data-a="pickFile">استعادة نسخة</button></div><div class="act"><button class="ln" data-a="csv">تنزيل الحركات لبرنامج Excel</button></div></section>"""+s[j:]
r("const A={","""const inst=()=>STORE.installed()||STORE.os==='other'?'':`<section class="card"><h2>أضف التطبيق إلى شاشتك الرئيسية</h2><p>${STORE.os==='ios'?'في Safari اضغط زر المشاركة (مربع يخرج منه سهم)، ثم «إضافة إلى الشاشة الرئيسية»، ثم افتح التطبيق من أيقونته.':'في Chrome اضغط النقاط الثلاث، ثم «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».'}</p>${STORE.os==='ios'?'<p class="mut">افعل ذلك قبل إدخال بياناتك، لأن ما تسجله هنا في Safari لا ينتقل إلى الأيقونة.</p>':''}</section>`;
const remind=()=>tx.length>=15&&Date.now()-STORE.last()>30*864e5?'<section class="card"><h2>احفظ نسخة احتياطية</h2><div class="row"><span>بياناتك في هذا الهاتف فقط<small>احفظ نسخة خارج الهاتف حتى لا تضيع.</small></span><button class="pay" data-a="backup">حفظ</button></div></section>':'';
const fileIn=document.createElement('input');fileIn.type='file';fileIn.id='restoreFile';fileIn.hidden=true;fileIn.accept='.json,application/json';document.body.append(fileIn);
let pend=null;
fileIn.addEventListener('change',async()=>{const f=fileIn.files[0];fileIn.value='';if(!f)return;try{pend=STORE.clean(JSON.parse(await f.text()));open('restore')}catch{toast('هذا الملف ليس نسخة احتياطية من التطبيق')}});
const A={
 async backup(){try{await STORE.save({filename:'masareef-backup-'+iso(new Date())+'.json',data:STORE.file()});STORE.mark();render();toast('جُهزت النسخة. احتفظ بها خارج الهاتف')}catch{toast('لم تُحفظ النسخة')}},
 pickFile(){fileIn.click()},
 doRestore(){try{STORE.replace(pend.docs);made.clear();Object.keys(pend.docs).forEach(k=>made.add(k));pend=null;S.view='home';S.off=0;close();render();bar();toast('استُعيدت النسخة')}catch(e){fail(e)}},""")
r(" help:()=>["," restore:()=>['استعادة نسخة',`<p>في الملف ${ar(pend.count)} حركة. ستحل محل كل البيانات الموجودة الآن في هذا الهاتف${tx.length?`، وعددها ${ar(tx.length)} حركة`:''}، ولا يمكن التراجع.</p><div class=\"act\"><button type=\"button\" class=\"del\" data-a=\"doRestore\">استبدال البيانات</button><button type=\"button\" class=\"ln\" data-a=\"close\">إلغاء</button></div>`],\n help:()=>[")
r(" if(!cfgDoc)h+="," h+=inst()+remind();\n if(!cfgDoc)h+=")
r("إلى حسابك في Claude لعرض بياناتك وحفظها","ثم أعد المحاولة")
assert 'claude.ai' not in s and 'googleapis' not in s
(D/'index.html').write_text(s)
(D/'manifest.webmanifest').write_text(json.dumps({"name":"مصاريفي","short_name":"مصاريفي","id":"./","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","lang":"ar","dir":"rtl","background_color":"#ececec","theme_color":"#23851a","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},ensure_ascii=False,indent=1))
sw=(R/'src/sw.js').read_text(); h=hashlib.sha256(sw.encode())
for f in sorted(D.iterdir()):
    if f.name!='sw.js' and f.is_file(): h.update(f.name.encode()+f.read_bytes())
(D/'sw.js').write_text(sw.replace('__HASH__',h.hexdigest()[:12])); (D/'.nojekyll').write_text('')
print('ok',h.hexdigest()[:12])
