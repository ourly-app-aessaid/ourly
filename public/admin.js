
const o=document.getElementById('o');
const fmt=(t)=>t?new Date(t).toLocaleString('ar-MA-u-nu-latn',{dateStyle:'short',timeStyle:'short'}):'-';
const mk=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
function loginForm(msg){o.textContent='';o.append(mk('p',msg||'دخول المالك'));const e=mk('input');e.type='email';e.placeholder='البريد الإلكتروني';e.dir='ltr';e.autocomplete='email';const p=mk('input');p.type='password';p.placeholder='كلمة السر';p.dir='ltr';p.autocomplete='current-password';const b=mk('button','دخول');
 b.onclick=async()=>{const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e.value,password:p.value})});if(!r.ok)return loginForm('البريد أو كلمة السر غير صحيحة');const j=await r.json();sessionStorage.adminToken=j.token;load(j.token)};o.append(e,p,b)}
let hide=true,D=null,TK='';
async function act(path,body){const r=await fetch('/api/admin/'+path,{method:'POST',headers:{'content-type':'application/json',Authorization:'Bearer '+TK},body:JSON.stringify(body)});if(!r.ok){alert('خطأ '+r.status);return}await load(TK)}
function draw(){
 o.textContent='';const d=D,s=d.stats;
 const g=mk('div','','g');
 [['المستخدمون',s.users],['مرتبطون',s.paired],['الأزواج',s.pairs],['نشطون (24 ساعة)',s.active24h],['نشطون (7 أيام)',s.active7d],['الطلبات',s.orders]].forEach(([k,v])=>{const c=mk('div','','c');c.append(mk('b',v),mk('span',k));g.append(c)});
 const e=s.earnings||{};
 o.append(g,mk('p','التخزين: '+s.storage+' · طلبات مدفوعة: '+e.mockOrdersPaid+' ('+e.mockMAD+' درهم) · أرباح الإعلانات: قريبًا','t'));
 const bi=mk('input');bi.placeholder='رسالة لجميع المستخدمين (فارغ = حذف)';bi.maxLength=200;bi.value=(s.notice&&s.notice.text)||'';const bb=mk('button','نشر الإعلان');bb.onclick=()=>act('broadcast',{text:bi.value});o.append(bi,bb);
 const bk=mk('button','⬇️ نسخة احتياطية (JSON)');bk.onclick=async()=>{const r=await fetch('/api/admin/backup',{headers:{Authorization:'Bearer '+TK}});if(!r.ok){alert('خطأ');return}const u=URL.createObjectURL(await r.blob());const l=document.createElement('a');l.href=u;l.download='ar-cheriki-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)};o.append(bk);
 const b=mk('button',hide?'إظهار حسابات الاختبار':'إخفاء حسابات الاختبار');b.onclick=()=>{hide=!hide;draw()};o.append(b);
 const us=d.users.filter(u=>!hide||!/@(t|test)\.example$|\.example$/i.test(u.email||''));
 o.append(mk('p','عدد المعروضين: '+us.length,'t'));
 us.forEach(u=>{const c=mk('div','','u');c.append(mk('b',u.name||'-'),mk('div',u.email,'em'),mk('div','التسجيل: '+fmt(u.created)),mk('div','آخر نشاط: '+fmt(u.lastSeen)),mk('div',(u.paired?'مرتبط':'غير مرتبط')+' · '+u.lang+' · '+u.coins+' عملة'));if(!u.owner){const r=mk('div');const bl=mk('button',u.blocked?'إلغاء الحظر':'حظر');bl.style.margin='6px 4px 0 0';bl.onclick=()=>{if(confirm((u.blocked?'إلغاء حظر ':'حظر ')+u.name+'؟'))act('block',{id:u.id,block:!u.blocked})};const gr=mk('button','هدية عملات');gr.style.margin='6px 0 0 0';gr.onclick=()=>{const n=prompt('عدد العملات (1-100000)','50');if(n)act('grant',{id:u.id,coins:Number(n)})};const mb=mk('button',u.music?'🎵 الموسيقى: مفعّلة (إلغاء)':'🎵 الموسيقى: متوقفة (تفعيل)');mb.style.margin='6px 4px 0 0';mb.onclick=()=>act('music',{id:u.id,on:!u.music});const pb=mk('button',u.priv?'🔒 القسم الخاص: مفعّل (إلغاء)':'🔒 القسم الخاص: متوقف (تفعيل)');pb.style.margin='6px 4px 0 0';pb.onclick=()=>act('priv',{id:u.id,on:!u.priv});r.append(bl,gr,mb,pb);c.append(r)}else c.append(mk('div','👑 المالك'));if(u.blocked)c.append(mk('div','🚫 محظور'));o.append(c)});
}
async function load(tk){
 if(!tk)return loginForm();
 const r=await fetch('/api/admin/stats',{headers:{Authorization:'Bearer '+tk}});
 if(!r.ok){sessionStorage.removeItem('adminToken');return loginForm('هذا الحساب ليس حساب المالك. ادخل ببريد المالك.')}
 TK=tk;D=await r.json();draw();
}
load(sessionStorage.adminToken||localStorage.token||'').catch(()=>loginForm());
