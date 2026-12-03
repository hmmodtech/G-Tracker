'use strict';
const VER='5.3';
const DEFAULT_GS='https://script.google.com/macros/s/AKfycbyYvEkXjEIUYE_E6Q9gvryh8Za5eXE7T2AJJuIwqkA-UDqiPzLc618ZohPjDLkoYwZ_jA/exec';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>Date.now(),p2=n=>String(n).padStart(2,'0'),cl=o=>JSON.parse(JSON.stringify(o));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const BR='\x3cbr>';
const fT=t=>{const d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes())};
const fD=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const fDT=t=>fD(t)+' '+fT(t);
const toast=(m,ms=3000)=>{const t=$('#toast');if(!t)return;t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,ms)};
const rv=n=>{const r=$(`input[name="${n}"]:checked`);return r?r.value:''};
const gv=id=>{const e=$('#'+id);return e?e.value:''};
const b64=blob=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(String(f.result).split(',')[1]);f.onerror=rej;f.readAsDataURL(blob)});
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(s))))].map(b=>b.toString(16).padStart(2,'0')).join('');
const DEV_ID=localStorage.sos_dev||(localStorage.sos_dev='D-'+Math.random().toString(36).slice(2,10)+'-'+now().toString(36));
const DEV_NAME=((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||'Device')+' / '+((navigator.userAgent.match(/(Android|iPhone|iPad|Windows|Mac|Linux)/i)||['','Web'])[1]);

/* ---------- IndexedDB ---------- */
let _db;
const dbo=()=>_db||(_db=new Promise((res,rej)=>{const q=indexedDB.open('sosg5',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
const tx=async(m,f)=>{const d=await dbo();return new Promise((res,rej)=>{const t=d.transaction('kv',m);const r=f(t.objectStore('kv'));t.oncomplete=()=>res(r.result);t.onerror=()=>rej(t.error)})};
const dbGet=k=>tx('readonly',s=>s.get(k));
const dbSet=(k,v)=>tx('readwrite',s=>s.put(v,k));
const dbDel=k=>tx('readwrite',s=>s.delete(k));
const dbAll=async p=>{const d=await dbo();return new Promise(res=>{const o=[];const q=d.transaction('kv').objectStore('kv').openCursor();q.onsuccess=()=>{const c=q.result;if(!c){res(o);return}if(String(c.key).startsWith(p))o.push({key:String(c.key),val:c.value});c.continue()}})};

/* ---------- Bilingual Helper (100% AR / EN) ---------- */
let LANG=localStorage.lang==='en'?'en':'ar';
const L=(ar,en)=>LANG==='en'?en:ar;
const applyDir=()=>{document.documentElement.lang=LANG;document.documentElement.dir=LANG==='en'?'ltr':'rtl'};

/* ---------- Training Mode ---------- */
let TRAIN=sessionStorage.sos_tr==='1';
const K=k=>(TRAIN?'tr:':'')+k;
const trBanner=()=>TRAIN?`<div class="tbar"><span>${L('🎓 وضع التدريب المعزول — لا إرسال للسحابة','🎓 Training Mode (Isolated — No Cloud Sync)')}</span><div class="top-act"><button class="b s k" data-a="tr_reset">${L('تصفير','Reset')}</button><button class="b s r" data-a="tr_toggle">${L('خروج','Exit')}</button></div></div>`:'';

/* ---------- Constants ---------- */
const POSTS={GATE:{ar:'البوابة الرئيسية',en:'Main Gate'},BLDG:{ar:'بجوار المبنى',en:'Beside the Building'}};
const SH={M:{ar:'صباحية',en:'Morning',from:7,to:15},E:{ar:'مسائية',en:'Evening',from:15,to:7}};
const ROLES={guard:['حارس','Guard'],leader:['قائد شفت','Shift Leader'],supervisor:['مشرف','Supervisor'],officer:['أوفيسر','Officer']};
const ST={n:['عادي','Normal','g'],y:['تنبيه / ملاحظة','Observation','y'],r:['حادث أمني / طارئ','Emergency / Incident','r']};
const PWN={grid:['كهرباء الشبكة','Grid'],gen:['مولد','Generator'],sol:['طاقة شمسية','Solar'],none:['لا توجد طاقة','No Power']};
const NET={w:['ضعيف','Weak','y'],g:['جيد','Good','g'],e:['ممتاز','Excellent','g']};
const STG={guard:['عند الحارس','At Guard'],at_leader:['بانتظار القائد','Pending Leader'],reviewed:['راجعه القائد','Leader Reviewed'],at_sup:['بانتظار المشرف','Pending Supervisor'],final:['معتمد عند الأوفيسر ✔','Approved / Officer ✔']};
const PL={start:['بدء المناوبات','Start Shifts'],insp:['الجولات التفتيشية','Spot Inspections'],stats:['التقارير والإحصائيات','Reports & Stats'],mgr:['إدارة الحسابات','Manage Accounts'],assign:['التوزيع والمهام','Roster & Tasks'],edit:['تعديل التقارير','Edit Reports'],time:['تعديل التوقيت','Shift Timing'],xexp:['تصدير Word','Word Export']};
const DEF={guard:['start'],leader:['start'],supervisor:['start','insp','stats','mgr','assign','edit','time','xexp'],officer:['insp','stats','mgr','assign','edit','time','xexp','en_review']};
const DSITES=['البوابة الرئيسية|Main Gate','بجوار المبنى|Beside the Building','منطقة الأمهات|Mothers Area','المخازن|Warehouses'];
const INC=[['محاولة اقتحام / تسلل','Intrusion Attempt','r'],['شخص مشبوه','Suspicious Person','y'],['إصابة / حالة طبية','Injury / Medical Case','r'],['حريق / دخان','Fire / Smoke','r'],['قصف / إطلاق نار قريب','Shelling / Gunfire Nearby','r'],['انقطاع الكهرباء','Power Outage','y'],['عطل فني','Technical Fault','y'],['اقتراب أشخاص من السور','People Near Fence','y'],['أخرى','Other','y']];
const Q=[
 {k:'perim',ar:'حالة الأسوار والمداخل',en:'Perimeter & Gates',qa:'هل جميع البوابات مغلقة ومؤمنة والأسوار سليمة؟',qe:'Are all gates locked/secured and perimeter intact?'},
 {k:'light',ar:'الإضاءة الخارجية والداخلية',en:'Lighting',qa:'هل الإنارة تعمل بشكل طبيعي في كافة النقاط الحيوية؟',qe:'Is lighting working normally across all key points?'},
 {k:'safety',ar:'معدات السلامة والطوارئ',en:'Fire & Safety Equipment',qa:'هل طفايات الحريق وصندوق الإسعافات الأولية في مكانها وصالحة؟',qe:'Are fire extinguishers & first-aid kit in place and ready?'}
];
const IC=[
 ['pos','التواجد في نقطة التمركز','Post Positioning','هل الحارس متواجد في النقطة المحددة له؟','Is the guard present at the assigned post?'],
 ['chal','الاستجابة عند الاقتراب','Challenge & Response','هل انتبه الحارس لاقتراب المشرف وقام بالتحقق؟','Did the guard notice approach and challenge properly?'],
 ['uni','الزي الرسمي والهوية','Uniform & ID','هل يرتدي الزي الرسمي/السترة العاكسة وبطاقة التعريف؟','Wearing proper uniform/vest and ID badge?'],
 ['gear','تجهيزات الحارس','Personal Gear','هل يحمل الكشاف وجهاز الاتصال وصفارة الطوارئ بحالة جاهزة؟','Carrying flashlight, comms & whistle in working order?'],
 ['log','تنظيم السجلات','Logbook Accuracy','هل سجل الزوار والمركبات وأحداث المناوبة محدّث بدقة؟','Is the visitor/vehicle & shift logbook up to date?'],
 ['acc','التحكم بالدخول','Access Control','هل البوابات مغلقة بإحكام ولا يوجد أشخاص غير مصرح لهم؟','Are gates secured with no unauthorized persons inside?']
];
const IL=[
 ['sup','الإشراف والتوزيع','Team Supervision','هل قام القائد بتوزيع الحراس ومتابعة دورياتهم؟','Did the leader distribute guards and monitor rounds?'],
 ['sit','الإلمام بالوضع الأمني','Situational Awareness','هل القائد على دراية بعدد الموظفين وخطة الإخلاء؟','Is the leader aware of headcount & evacuation plan?']
];
const AL={g:['يقظ ومنتبه تماماً','Fully Alert & Vigilant'],y:['تشتت جزئي (هاتف/حديث)','Partially Distracted'],r:['نائم أو غائب عن النقطة','Sleeping / Off-Post']};
const OV={4:['ممتاز','Excellent','g'],3:['جيد','Good','g'],2:['يحتاج تحسين','Needs Improvement','y'],1:['غير مقبول','Unacceptable','r']};
const LB={'perim.ok':['الأسوار والمداخل','Perimeter'],'perim.n':['تفاصيل الأسوار','Perimeter Details'],'light.ok':['الإضاءة','Lighting'],'light.n':['تفاصيل الإضاءة','Lighting Details'],'safety.ok':['معدات السلامة','Safety Equip'],'safety.n':['تفاصيل السلامة','Safety Details'],'comm.net':['جودة الإنترنت','Internet'],'comm.mbps':['سرعة الإنترنت','Speed Mbps'],'comm.pwr':['مصدر الطاقة','Power'],'access.done':['تسجيل الزوار','Access Log'],'access.vis':['عدد الزوار','Visitors'],'access.veh':['عدد المركبات','Vehicles'],'status':['الوضع الأمني','Status'],'ev.time':['وقت الحدث','Event Time'],'ev.desc':['وصف الحدث','Event Desc'],'hand.done':['تسليم العهدة','Handover'],'hand.to':['المستلم','Handed To'],'assist.yes':['مساعدة الموظفين','Staff Assist'],'assist.type':['نوع المساعدة','Assist Type'],'assist.staff':['الموظف/القسم','Staff/Dept'],'assist.det':['تفاصيل المساعدة','Assist Details'],'notes':['الملاحظات','Notes'],'rev.note':['ملاحظة القائد','Leader Note']};
const FOOT='<div class="foot">هذه الأداة صممت لقسم الأمن SOS'+BR+'تصميم Ahmed Abu Jami'+BR+"saftey and security officer - SOS children's villages</div>";
const BK=()=>`<button class="b s k" data-a="home">${L('← رجوع','← Back')}</button>`;
const BS=()=>`<button class="b s k" data-a="shift">${L('← رجوع للمناوبة','← Back to Shift')}</button>`;
const pn=p=>POSTS[p]?L(POSTS[p].ar,POSTS[p].en):p;
const shn=s=>SH[s]?L(SH[s].ar,SH[s].en):s;
const rl=r=>ROLES[r]?L(ROLES[r][0],ROLES[r][1]):r;
const stgLbl=s=>STG[s]?L(STG[s][0],STG[s][1]):s;
const siteLbl=s=>{const p=String(s||'').split('|');return LANG==='en'?(p[1]||p[0]):p[0]};

/* ---------- State ---------- */
let CFG,USERS=[],ME=null,TOKEN='',SHIFT=null,INS=null,PH={},TICK=0,SP='30',SP_FROM='',SP_TO='',CUR='',TASKS=[],BC=[],LIVE=[],LOGS=[],SESSIONS=[],BACKUPS=[],DRV_FILES=[],FLT_Q='',FLT_S='',DRV_Q='';
const V={},ACT={};
const user=id=>USERS.find(u=>u.id===id);
const pOf=(u,k)=>{if(!u)return false;if(u.role==='officer')return k!=='start';const pm=u.perm||{};return k in pm?!!pm[k]:(DEF[u.role]||[]).includes(k)};
const hp=k=>pOf(ME,k);
const shr=k=>(CFG&&CFG.shifts&&CFG.shifts[k])||[SH[k].from,SH[k].to];
const inSh=(k,h)=>{const[a,b]=shr(k);return a<b?h>=a&&h<b:h>=a||h<b};
const dc=()=>({perim:{ok:'',n:''},light:{ok:'',n:''},safety:{ok:'',n:''},comm:{net:'',pwr:'',mbps:''},access:{done:'',vis:'',veh:''},status:'',ev:{time:'',desc:'',photo:''},hand:{done:'',to:''},assist:{yes:'',type:'',staff:'',det:''},notes:''});

const fixCfg=()=>{
 CFG=CFG||{};CFG.gs=DEFAULT_GS;CFG.wa=CFG.wa||'';CFG.email=CFG.email||'';
 CFG.round=+CFG.round||45;CFG.grace=+CFG.grace||15;CFG.shifts=CFG.shifts||{M:[7,15],E:[15,7]};
 CFG.netw=+CFG.netw||2;CFG.nete=+CFG.nete||10;CFG.auto_backup=CFG.auto_backup!==false;
 CFG.backup_days=+CFG.backup_days||7;CFG.last_backup_at=+CFG.last_backup_at||0;
 CFG.sites=CFG.sites&&CFG.sites.length?CFG.sites:DSITES.slice();CFG.ver=+CFG.ver||1;
};

function normRep(r,ex){
 const d=(r&&r.data&&typeof r.data==='object')?r.data:{};
 const m={kind:'rep',...d,no:r.no||d.no,uid:r.uid||d.uid,uname:r.uname||d.uname,role:r.role||d.role||'guard',post:r.post||d.post||'GATE',sh:r.sh||d.sh||'M',date:r.date||d.date||'',stage:r.stage||d.stage||'guard',status:r.status||(d.check&&d.check.status)||'n',start:Number(d.start||r.start||0),end:Number(d.end||r.end||0),check:Object.assign(dc(),d.check||r.check||{}),rounds:Array.isArray(d.rounds)?d.rounds:(r.rounds||[]),inc:Array.isArray(d.inc)?d.inc:(r.inc||[]),tasks:Array.isArray(d.tasks)?d.tasks:(r.tasks||[]),amend:Array.isArray(d.amend)?d.amend:(r.amend||[]),log:Array.isArray(d.log)?d.log:(r.log||[]),rev:d.rev||r.rev||null,orig_data:r.orig_data||r.orig||(ex&&ex.orig_data)||null,en_review:r.en_review||d.en_review||(ex&&ex.en_review)||null,drive_links:Object.assign({},(ex&&ex.drive_links)||{},r.drive_links||d.drive_links||{})};
 delete m.data;return m;
}
function normIns(i,ex){
 const d=(i&&i.data&&typeof i.data==='object')?i.data:{};
 const m={kind:'insp',...d,id:i.id||d.id,byId:i.by_id||d.byId||'',by:i.by_name||d.by||'',who:i.who_id||d.who||'',whoName:i.who_name||d.whoName||'',whoRole:i.who_role||d.whoRole||'guard',site:i.site||d.site||'',al:i.al||d.al||'g',ov:String(i.ov||d.ov||'3'),arr:Number(d.arr||i.arr||0),dt:Number(d.dt||i.dt||0),ans:d.ans||i.ans||{},lead:!!(d.lead||i.lead),note:d.note||i.note||'',photo:d.photo||i.photo||'',sig:d.sig||i.sig||'',en_review:i.en_review||d.en_review||(ex&&ex.en_review)||null,drive_links:Object.assign({},(ex&&ex.drive_links)||{},i.drive_links||d.drive_links||{})};
 delete m.data;return m;
}

async function bootCache(){
 CFG=(await dbGet('cfg'))||{};fixCfg();USERS=(await dbGet('users'))||[];TASKS=(await dbGet('tasks'))||[];
 BC=(await dbGet('bc'))||[];LIVE=(await dbGet('live'))||[];LOGS=(await dbGet('logs'))||[];
 SESSIONS=(await dbGet('sessions'))||[];BACKUPS=(await dbGet('backups'))||[];DRV_FILES=(await dbGet('drv_files'))||[];
 TOKEN=(await dbGet('token'))||'';
 const sid=await dbGet('session');
 // إجبار الجوالات القديمة (4.9 بدون Token) على الدخول مرة واحدة لتفعيل المزامنة الفورية
 if(sid&&TOKEN){
  ME=(await dbGet('me'))||user(sid);
  if(ME){LANG=ME.lang||localStorage.lang||'ar';applyDir();SHIFT=(await dbGet(K('shift:'+ME.id)))||null}
 }else{
  if(sid&&!TOKEN)await dbDel('session');
  ME=null;applyDir();
 }
}

/* ---------- Cloud API & Instant Sync (Every 15s) ---------- */
async function api(payload){
 const r=await fetch(DEFAULT_GS,{method:'POST',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({token:TOKEN,...payload})});
 const j=await r.json();
 if(!j.ok&&j.msg==='unauthorized'&&TOKEN){TOKEN='';await dbDel('token');await dbDel('session');ME=null;go('login');toast(L('انتهت الجلسة — أعد تسجيل الدخول','Session expired — login again'),4500)}
 return j;
}

async function sendOrQueue(payload){
 if(TRAIN)return{ok:true,training:true};
 if(navigator.onLine&&TOKEN){
  try{const j=await api(payload);if(j.ok)return j;return{ok:false,msg:j.msg||'Server error'}}catch(e){}
 }
 await enqFast(payload);return{ok:true,queued:true};
}

async function fetchPublicUsers(showMsg){
 if(!navigator.onLine){if(showMsg)toast(L('لا يوجد اتصال بالإنترنت','No internet connection'));return}
 try{
  const j=await api({action:'users_public'});
  if(j.ok&&Array.isArray(j.users)&&j.users.length){
   USERS=j.users;await dbSet('users',USERS);
   if(CUR==='login'&&!gv('lp'))V.login();
   if(showMsg)toast(L('✔ تم تحديث الأسماء','✔ Accounts refreshed'));
  }
 }catch(e){if(showMsg)toast(L('تعذر الاتصال بالخادم','Cannot reach server'))}
}

async function enqFast(payload){if(TRAIN)return;const id='f_'+now()+'_'+Math.random().toString(36).slice(2,7);await dbSet(id,{id,t:now(),n:0,payload});flushFast()}
async function enqFile(payload){if(TRAIN)return;const id='q_'+now()+'_'+Math.random().toString(36).slice(2,7);await dbSet(id,{id,t:now(),n:0,payload});flushFiles()}

let FL_F=0,FL_Q=0;
async function flushFast(){
 if(FL_F||!navigator.onLine)return;FL_F=1;
 try{
  const items=(await dbAll('f_')).sort((a,b)=>a.val.t-b.val.t);
  for(const it of items){
   const d=it.val;if(!TOKEN&&d.payload.action!=='login'&&d.payload.action!=='users_public')continue;
   try{const j=await api(d.payload);if(j.ok)await dbDel(it.key);else{d.n=(d.n||0)+1;if(d.n>=80)await dbDel(it.key);else await dbSet(it.key,d)}}
   catch(e){d.n=(d.n||0)+1;if(d.n>=80)await dbDel(it.key);else await dbSet(it.key,d)}
  }
 }finally{FL_F=0}
}

async function flushFiles(){
 if(FL_Q||!navigator.onLine||!TOKEN)return;FL_Q=1;
 try{
  const items=(await dbAll('q_')).sort((a,b)=>a.val.t-b.val.t);
  for(const it of items){
   const d=it.val;
   try{
    const j=await api(d.payload);
    if(j.ok){
     await dbDel(it.key);
     if(j.links&&d.payload.ref_id){const k=d.payload.target_type==='insp'?'i:':'r:',rec=await dbGet(k+d.payload.ref_id);if(rec){rec.drive_links=Object.assign({},rec.drive_links||{},j.links);await dbSet(k+d.payload.ref_id,rec)}}
    }else{d.n=(d.n||0)+1;if(d.n>=50)await dbDel(it.key);else await dbSet(it.key,d)}
   }catch(e){d.n=(d.n||0)+1;if(d.n>=50)await dbDel(it.key);else await dbSet(it.key,d)}
  }
 }finally{FL_Q=0}
}

let PULL_BUSY=0;
async function pullAll(silent=true){
 if(PULL_BUSY||!navigator.onLine||!TOKEN)return;PULL_BUSY=1;
 try{
  const j=await api({action:'sync_pull'});if(!j.ok)return;
  const pendFast=(await dbAll('f_')).map(x=>x.val.payload);
  const dirtyReps=new Set(pendFast.filter(p=>p.action==='report_upsert'&&p.report).map(p=>p.report.no));
  const dirtyIns=new Set(pendFast.filter(p=>(p.action==='inspection_save'||p.action==='inspection_en_review')).map(p=>(p.inspection&&p.inspection.id)||p.id));
  const dirtyUsers=pendFast.some(p=>p.action==='user_save'||p.action==='user_add'||p.action==='user_delete');
  const dirtyCfg=pendFast.some(p=>p.action==='config_save');

  const prevVer=CFG.ver||0;
  if(!dirtyCfg){CFG={...(CFG||{}),...(j.cfg||{})};fixCfg();await dbSet('cfg',CFG)}
  if(!dirtyUsers&&Array.isArray(j.users)&&j.users.length){USERS=j.users;await dbSet('users',USERS)}
  TASKS=j.tasks||TASKS;BC=j.broadcasts||BC;LIVE=j.shifts_live||[];LOGS=j.audit_logs||LOGS;
  SESSIONS=j.sessions||SESSIONS;BACKUPS=j.backups||BACKUPS;
  if(j.me){ME=j.me;LANG=ME.lang||LANG;localStorage.lang=LANG;applyDir();await dbSet('me',ME)}
  await dbSet('tasks',TASKS);await dbSet('bc',BC);await dbSet('live',LIVE);await dbSet('logs',LOGS);
  await dbSet('sessions',SESSIONS);await dbSet('backups',BACKUPS);

  // مسح التقارير التي لم تعد ضمن صلاحية الدور وتحديث الباقي من السحابة
  if(Array.isArray(j.reports)){
   const srvNos=new Set(j.reports.map(x=>x.no));
   for(const r of j.reports){if(dirtyReps.has(r.no))continue;await dbSet('r:'+r.no,normRep(r,await dbGet('r:'+r.no)))}
   for(const loc of await dbAll('r:')){const no=loc.key.slice(2);if(!srvNos.has(no)&&!dirtyReps.has(no))await dbDel(loc.key)}
  }
  if(Array.isArray(j.inspections)){for(const i of j.inspections){if(dirtyIns.has(i.id))continue;await dbSet('i:'+i.id,normIns(i,await dbGet('i:'+i.id)))}}

  if(!silent)toast(L('✔ تمت المزامنة الفورية','✔ Synced with cloud'));
  else if(CFG.ver>prevVer&&prevVer>1)toast(L('🔄 تم تحديث الإعدادات تلقائياً','🔄 Settings auto-updated'),2200);
  const editing=document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if(!TRAIN&&!editing&&(CUR==='home'||CUR==='shift'))V[CUR]();
 }catch(e){}finally{PULL_BUSY=0}
}

const qCount=async()=>(await dbAll('f_')).length+(await dbAll('q_')).length;
setInterval(()=>{flushFast();flushFiles()},15000);
setInterval(()=>pullAll(true),15000);
addEventListener('online',()=>{flushFast();flushFiles();pullAll(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){flushFast();flushFiles();pullAll(true)}});

/* ---------- Media, UI, Crypto & Speed ---------- */
const mediaCache=new Map();
async function resolveImg(src){
 if(!src)return '';if(src.startsWith('data:')||src.startsWith('http')||src.startsWith('blob:'))return src;
 if(src.startsWith('drive:')){const fid=src.slice(6);if(mediaCache.has(fid))return mediaCache.get(fid);if(!navigator.onLine||!TOKEN)return '';try{const j=await api({action:'get_media',file_id:fid});if(j.ok&&j.dataUrl){mediaCache.set(fid,j.dataUrl);return j.dataUrl}}catch(e){}return ''}
 return src;
}
async function hydrateImages(){for(const el of $$('img[data-src]')){const u=await resolveImg(el.dataset.src);if(u){el.src=u;el.hidden=false}}}
function cond(){$$('[data-if]').forEach(e=>{const[n,v]=e.dataset.if.split('=');const r=$(`input[name="${n}"]:checked`);e.hidden=!(r&&v.split(',').includes(r.value))})}
const view=h=>{$('#view').innerHTML=trBanner()+h+FOOT;cond();hydrateImages()};
function go(v,a){clearInterval(TICK);CUR=v;window.scrollTo(0,0);return V[v](a)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a&&ACT[a.dataset.a]){e.preventDefault();ACT[a.dataset.a](a.dataset.v,a)}});
document.addEventListener('change',async e=>{
 cond();const t=e.target;
 if(t.id==='ity'){const r=$(`input[name="isv"][value="${INC[t.value][2]}"]`);if(r)r.checked=true}
 if(t.dataset&&t.dataset.ph&&t.files&&t.files[0]){PH[t.dataset.ph]=await shrink(t.files[0]);const pv=$('#pv_'+t.dataset.ph);if(pv)pv.innerHTML=`<img class="th" src="${PH[t.dataset.ph]}">`}
});
const seg=(n,v,o)=>`<div class="seg">${o.map(([val,t,cl])=>`<label class="${cl||''}"><input type="radio" name="${n}" value="${val}" ${String(v)===String(val)?'checked':''}><span>${t}</span></label>`).join('')}</div>`;
const sel=(id,o,v)=>`<select id="${id}">${o.map(([k,t])=>`<option value="${esc(k)}" ${v===k?'selected':''}>${t}</option>`).join('')}</select>`;
const shrink=f=>new Promise(res=>{const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,900/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.65))};i.src=r.result};r.readAsDataURL(f)});
let AC;const unlock=()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume&&AC.resume()}catch(e){}};
document.addEventListener('click',unlock);document.addEventListener('touchstart',unlock);
const beep=()=>{if(localStorage.snd!=='0'){try{for(let i=0;i<3;i++){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=880;o.connect(g);g.connect(AC.destination);g.gain.value=.3;o.start(AC.currentTime+i*.4);o.stop(AC.currentTime+i*.4+.25)}}catch(e){}}if(navigator.vibrate)navigator.vibrate([400,200,400,200,400])};
const gps=()=>new Promise(r=>{if(!navigator.geolocation)return r(null);navigator.geolocation.getCurrentPosition(p=>r({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6)}),()=>r(null),{enableHighAccuracy:true,timeout:9000,maximumAge:30000})});
const waLink=t=>'https://wa.me/'+((CFG&&CFG.wa)||'')+'?text='+encodeURIComponent(t);
const dl=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},4000)};
async function shareFile(blob,name,text){try{const file=new File([blob],name,{type:blob.type});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:text||'',title:'SOS Guard'});return true}}catch(e){if(e.name==='AbortError')return false}dl(blob,name);return true}
async function encryptJson(obj,pass){const enc=new TextEncoder(),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)))),hex=u=>[...u].map(b=>b.toString(16).padStart(2,'0')).join('');return JSON.stringify({app:'SOS Guard',v:1,alg:'AES-256-GCM+PBKDF2',at:now(),salt:hex(salt),iv:hex(iv),ct:await b64(new Blob([ct]))})}

async function speedTest(){const ctl=new AbortController(),t0=performance.now();let got=0;const tm=setTimeout(()=>ctl.abort(),8000);try{const r=await fetch('https://speed.cloudflare.com/__down?bytes=4000000&r='+now(),{cache:'no-store',signal:ctl.signal});if(r.body&&r.body.getReader){const rd=r.body.getReader();for(;;){const x=await rd.read();if(x.done)break;got+=x.value.length}}else got=(await r.arrayBuffer()).byteLength}catch(e){}clearTimeout(tm);const s=(performance.now()-t0)/1000;return got>20000&&s>0?+(got*8/s/1e6).toFixed(1):null}
ACT.spd=async()=>{const b=$('#bspd'),o=$('#spr');if(!b||!o)return;if(!navigator.onLine){o.textContent=L('لا يوجد إنترنت — اختر الجودة يدوياً','Offline — select manually');return}b.disabled=true;o.textContent=L('⏳ جاري القياس…','⏳ Testing…');const m=await speedTest();b.disabled=false;if(m==null){o.textContent=L('تعذر القياس — اختر يدوياً','Failed — select manually');return}$('#mbps').value=m;const k=m<CFG.netw?'w':m<CFG.nete?'g':'e',r=$(`input[name="net"][value="${k}"]`);if(r)r.checked=true;o.textContent='⬇ '+m+' Mbps ← '+L(NET[k][0],NET[k][1]);cond()};

/* ---------- QR & Code-128 Barcode ---------- */
const QEC=[10,16,26,18,24,16,18,22,22,26],QBL=[1,1,1,2,2,4,4,4,5,5];
function qrMake(txt){
 const bytes=[...new TextEncoder().encode(txt)],raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
 let ver=0,cap=0;for(let v=1;v<=10;v++){cap=Math.floor(raw(v)/8)-QEC[v-1]*QBL[v-1];if(bytes.length*8+4+(v<10?8:16)<=cap*8){ver=v;break}}if(!ver)throw new Error('qr too long');
 const size=ver*4+17,bits=[],put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
 put(4,4);put(bytes.length,ver<10?8:16);bytes.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
 const dat=[];for(let i=0;i<bits.length;i+=8)dat.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0xEC;dat.length<cap;p^=0xEC^0x11)dat.push(p);
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
 const ne=QEC[ver-1],nb=QBL[ver-1],gen=Array(ne).fill(0);gen[ne-1]=1;let rt=1;for(let i=0;i<ne;i++){for(let j=0;j<ne;j++){gen[j]=mul(gen[j],rt);if(j+1<ne)gen[j]^=gen[j+1]}rt=mul(rt,2)}
 const rem=d=>{const r=Array(ne).fill(0);d.forEach(b=>{const f=b^r.shift();r.push(0);gen.forEach((c,i)=>{r[i]^=mul(c,f)})});return r};
 const rc=Math.floor(raw(ver)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),blocks=[];for(let i=0,k=0;i<nb;i++){const d=dat.slice(k,k+sl-ne+(i<ns?0:1));k+=d.length;const e=rem(d);if(i<ns)d.push(0);blocks.push(d.concat(e))}
 const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-ne||j>=ns)all.push(b[i])});
 const M=Array.from({length:size},()=>Array(size).fill(false)),F=Array.from({length:size},()=>Array(size).fill(false)),sf=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
 for(let i=0;i<size;i++){sf(6,i,i%2===0);sf(i,6,i%2===0)}
 const fin=(x,y)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=x+dx,yy=y+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)sf(xx,yy,d!==2&&d!==4)}};
 fin(3,3);fin(size-4,3);fin(3,size-4);
 const na=ver>1?Math.floor(ver/7)+2:0,ap=[];if(na){const st=Math.ceil((ver*4+4)/(na*2-2))*2;ap.push(6);for(let p=size-7;ap.length<na;p-=st)ap.splice(1,0,p)}
 ap.forEach((a,i)=>ap.forEach((b,j)=>{if(!((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0)))for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)sf(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
 const fb=m=>{let r=m;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((m<<10)|r)^0x5412,g=i=>((b>>>i)&1)===1;for(let i=0;i<=5;i++)sf(8,i,g(i));sf(8,7,g(6));sf(8,8,g(7));sf(7,8,g(8));for(let i=9;i<15;i++)sf(14-i,8,g(i));for(let i=0;i<8;i++)sf(size-1-i,8,g(i));for(let i=8;i<15;i++)sf(8,size-15+i,g(i));sf(8,size-8,true)};
 fb(0);if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const d=((b>>>i)&1)===1,a=size-11+i%3,c=Math.floor(i/3);sf(a,c,d);sf(c,a,d)}}
 let k=0;for(let r=size-1;r>=1;r-=2){if(r===6)r=5;for(let v=0;v<size;v++)for(let j=0;j<2;j++){const x=r-j,y=((r+1)&2)===0?size-1-v:v;if(!F[y][x]&&k<all.length*8){M[y][x]=((all[k>>>3]>>>(7-(k&7)))&1)===1;k++}}}
 const mk=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i;switch(m){case 0:i=(x+y)%2===0;break;case 1:i=y%2===0;break;case 2:i=x%3===0;break;case 3:i=(x+y)%3===0;break;case 4:i=(Math.floor(x/3)+Math.floor(y/2))%2===0;break;case 5:i=x*y%2+x*y%3===0;break;case 6:i=(x*y%2+x*y%3)%2===0;break;default:i=((x+y)%2+x*y%3)%2===0}if(!F[y][x]&&i)M[y][x]=!M[y][x]}};
 const pen=()=>{let p=0;for(let a=0;a<size;a++)for(const h of[0,1]){let run=1;for(let b=1;b<size;b++){const c=h?M[b][a]:M[a][b],d=h?M[b-1][a]:M[a][b-1];if(c===d){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++)if(M[y][x]===M[y][x+1]&&M[y][x]===M[y+1][x]&&M[y][x]===M[y+1][x+1])p+=3;return p};
 let best=0,bp=1e9;for(let m=0;m<8;m++){mk(m);fb(m);const p=pen();if(p<bp){bp=p;best=m}mk(m)}mk(best);fb(best);return M}

const C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
function code128(text){const s=String(text||'').replace(/[^\x20-\x7e]/g,'').slice(0,32)||'SOS',codes=[104];let sum=104;for(let i=0;i<s.length;i++){const v=s.charCodeAt(i)-32;codes.push(v);sum+=v*(i+1)}codes.push(sum%103);codes.push(106);const bars=[];codes.forEach((c,idx)=>{const pat=C128[c]||C128[0];for(let j=0;j<pat.length;j++){const w=+pat[j];for(let k=0;k<w;k++)bars.push(j%2===0);if(idx===codes.length-1&&j===pat.length-1)bars.push(true)}});return{bars,text:s}}
function drawBarcodeToCanvas(canvas,text){const b=code128(text),x=canvas.getContext('2d'),mod=3,pad=16,w=b.bars.length*mod+pad*2,h=92;canvas.width=w;canvas.height=h;x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#000';b.bars.forEach((d,i)=>{if(d)x.fillRect(pad+i*mod,10,mod,52)});x.font='bold 16px monospace';x.textAlign='center';x.fillText(b.text,w/2,82)}

const fpR=async r=>(await sha(JSON.stringify([r.no,r.uname,r.role,r.post,r.sh,r.date,r.start,r.end,r.rounds,r.inc,r.tasks||[],r.check,r.rev||null,r.amend||[],r.en_review||null]))).slice(0,16);
const fpI=async i=>{const{arch,drive_links,...c}=i;return(await sha(JSON.stringify(c))).slice(0,16)};
const vqOf=(no,fp,lbl)=>({no,fp,lbl:(TRAIN?'[TRAINING] ':'')+lbl,url:location.origin+location.pathname+'?v='+encodeURIComponent(no)+'.'+fp});

function scan(post,cb){
 const want='SOS|'+post;let st,iv,done=0;const ov=document.createElement('div');ov.className='ov';
 ov.innerHTML=`<video playsinline muted autoplay></video><div class="sc"><b>${L('وجّه الكاميرا إلى QR: ','Point camera to QR: ')}${pn(post)}</b><div><button class="b" id="sm">${L('تأكيد يدوي','Manual Confirm')}</button><button class="b k" id="sx">${L('إلغاء','Cancel')}</button></div></div>`;
 document.body.appendChild(ov);
 const end=r=>{if(done)return;done=1;clearInterval(iv);st&&st.getTracks().forEach(t=>t.stop());ov.remove();cb(r)};
 $('#sx',ov).onclick=()=>end(null);$('#sm',ov).onclick=()=>end({manual:true});
 const v=$('video',ov),cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
 navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false}).then(async s=>{
  if(done){s.getTracks().forEach(t=>t.stop());return}
  st=s;v.srcObject=s;await v.play().catch(()=>{});
  const bd=window.BarcodeDetector?new BarcodeDetector({formats:['qr_code']}):null;let busy=0;
  iv=setInterval(async()=>{if(busy||done||!v.videoWidth)return;busy=1;let t=null;
   try{if(bd){const r=await bd.detect(v);if(r[0])t=r[0].rawValue}else if(window.jsQR){const k=Math.min(1,640/v.videoWidth);cv.width=v.videoWidth*k;cv.height=v.videoHeight*k;cx.drawImage(v,0,0,cv.width,cv.height);const q=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);if(q)t=q.data}}catch(e){}
   busy=0;if(t){if(t.trim()===want)end({manual:false});else toast(L('هذا QR لموقع آخر: ','Wrong site QR: ')+t,1500)}},300);
 }).catch(()=>toast(L('تعذر فتح الكاميرا — استخدم التأكيد اليدوي','Camera unavailable — use manual confirm')));
}

/* ---------- Navigation, Login & Self Account Settings ---------- */
ACT.lang=async()=>{LANG=LANG==='en'?'ar':'en';localStorage.lang=LANG;applyDir();if(ME){ME.lang=LANG;await dbSet('me',ME);sendOrQueue({action:'set_lang',lang:LANG})}if(CUR&&V[CUR])V[CUR]()};
ACT.tr_toggle=async()=>{TRAIN=!TRAIN;sessionStorage.sos_tr=TRAIN?'1':'0';SHIFT=ME?(await dbGet(K('shift:'+ME.id)))||null:null;toast(TRAIN?L('🎓 وضع التدريب المعزول مفعّل','🎓 Training Mode On'):L('✔ العودة للوضع التشغيلي','✔ Live Mode'),3000);go(SHIFT?'shift':'home')};
ACT.tr_reset=async()=>{if(!confirm(L('مسح بيانات التدريب؟','Clear training data?')))return;for(const it of await dbAll('tr:'))await dbDel(it.key);SHIFT=null;toast(L('✔ تم التصفير','✔ Cleared'));go('home')};

V.login=()=>{
 const hasU=USERS.length>0;
 view(`<div class="top"><b>SOS Guard v${VER}</b><button class="b s k" data-a="lang">${L('EN','عربي')}</button></div>
 <img class="lg" src="icon-512.png" alt="SOS">
 <div class="card c"><h3>${L('تسجيل الدخول','Sign In')}</h3>
 ${hasU?`<select id="lu">${USERS.map(u=>`<option value="${u.id}" ${u.id===localStorage.lu?'selected':''}>${esc(u.name)} — ${rl(u.role)}</option>`).join('')}</select>
 <input id="lp" type="password" inputmode="numeric" placeholder="${L('الرقم السري PIN','PIN Code')}" style="margin-top:8px">
 <button class="b big" data-a="login">${L('دخول','Login')}</button>`:
 `<p class="mut">${L('جاري تحميل الحسابات من السحابة… (يتطلب إنترنت لأول مرة)','Loading accounts from cloud…')}</p>`}
 <button class="b s k" style="margin-top:8px" data-a="refu">${L('🔄 تحديث الأسماء من السحابة','🔄 Refresh Accounts')}</button></div>`);
 fetchPublicUsers(false);
};
ACT.refu=()=>fetchPublicUsers(true);

ACT.login=async()=>{
 const uid=gv('lu'),pin=gv('lp');if(!uid||!pin)return toast(L('اختر الحساب وأدخل الرقم السري','Select account & enter PIN'));
 const localHash=await sha('sos_off:'+uid+':'+pin);
 if(navigator.onLine){
  toast(L('جاري التحقق…','Verifying…'));
  try{
   const j=await api({action:'login',user_id:uid,pin,device_id:DEV_ID,device_name:DEV_NAME});
   if(!j.ok)return toast(j.msg||L('الرقم السري غير صحيح','Invalid PIN'),4500);
   TOKEN=j.token;ME=j.me;LANG=ME.lang||LANG;localStorage.lang=LANG;localStorage.lu=ME.id;applyDir();
   await dbSet('token',TOKEN);await dbSet('session',ME.id);await dbSet('me',ME);await dbSet('offpin:'+uid,localHash);
   SHIFT=(await dbGet(K('shift:'+ME.id)))||null;
   await pullAll(true);flushFast();flushFiles();return go(SHIFT?'shift':'home');
  }catch(e){}
 }
 const savedPin=await dbGet('offpin:'+uid),cachedMe=await dbGet('me');
 if(savedPin&&savedPin===localHash&&cachedMe&&cachedMe.id===uid){ME=cachedMe;LANG=ME.lang||LANG;applyDir();await dbSet('session',ME.id);SHIFT=(await dbGet(K('shift:'+ME.id)))||null;toast(L('دخول أوفلاين','Offline login'));return go(SHIFT?'shift':'home')}
 toast(L('يتطلب تسجيل الدخول الأول إنترنت','First login requires internet'));
};

ACT.logout=async()=>{if(navigator.onLine&&TOKEN){try{await api({action:'logout'})}catch(e){}}TOKEN='';ME=null;SHIFT=null;TRAIN=false;sessionStorage.removeItem('sos_tr');await dbDel('token');await dbDel('session');go('login')};
ACT.home=()=>go('home');ACT.shift=()=>go('shift');ACT.start=()=>go('start');ACT.incf=()=>go('incf');ACT.endq=()=>go('end');
ACT.insp=()=>go('insp');ACT.inl=()=>go('inl');ACT.mgr=()=>go('mgr');ACT.set=()=>go('set');ACT.stats=()=>go('stats');ACT.asg=()=>go('asg');
ACT.me=()=>go('me');ACT.drv=()=>go('drv');
ACT.rep=n=>go('rep',n);ACT.ins=n=>go('ins',n);ACT.edit=n=>go('edit',n);ACT.cmp=n=>go('cmp',n);ACT.enrev=n=>go('enrev',n);ACT.inenrev=n=>go('inenrev',n);
ACT.snd=()=>{localStorage.snd=localStorage.snd==='0'?'1':'0';const msg=localStorage.snd==='0'?'كتم صوت التنبيهات':'تفعيل صوت التنبيهات';if(ME&&ME.role!=='officer')sendOrQueue({action:'self_save',sound_note:msg});toast(localStorage.snd==='0'?L('🔕 الصوت مكتوم','🔕 Muted'):L('🔔 الصوت مفعّل','🔔 Unmuted'));if(CUR==='shift'||CUR==='me')V[CUR]()};
ACT.sync=async()=>{if(TRAIN)return toast(L('المزامنة معطّلة في التدريب','Disabled in training'));toast(L('جاري المزامنة…','Syncing…'));await flushFast();await flushFiles();await pullAll(false)};

/* شاشة الإعدادات الشخصية لكل مستخدم — أي تعديل يُرسل إشعاراً فورياً للأوفيسر */
V.me=()=>{
 view(BK()+`<h3>${L('👤 إعدادات حسابي','👤 My Account Settings')}</h3>
 <div class="card">
  <div class="rw"><b>${L('الاسم','Name')}</b><span>${esc(ME.name)} (${esc(ME.id)})</span></div>
  <div class="rw"><b>${L('الدور','Role')}</b><span>${rl(ME.role)}</span></div>
  <div class="rw"><b>${L('الموقع / الشفت','Post / Shift')}</b><span>${pn(ME.post)} · ${shn(ME.sh)}</span></div>
 </div>
 <div class="card">
  <label>${L('لغة التطبيق','App Language')}</label>
  ${seg('mlang',LANG,[['ar','العربية (AR)'],['en','English (EN)']])}
  <label style="margin-top:10px">${L('تغيير الرقم السري الشخصي (4-8 أرقام — اتركه فارغاً للإبقاء)','Change Personal PIN (4-8 digits — leave blank to keep)')}</label>
  <input id="mpin" type="password" inputmode="numeric" maxlength="8" placeholder="****">
  <button class="b big ok" style="margin-top:10px" data-a="self_save">${L('💾 حفظ التعديلات','💾 Save My Settings')}</button>
  <button class="b k" data-a="snd">${localStorage.snd==='0'?L('🔕 الصوت مكتوم (اضغط للتفعيل)','🔕 Muted (Tap to Unmute)'):L('🔔 الصوت مفعّل (اضغط للكتم)','🔔 Sound On (Tap to Mute)')}</button>
  <p class="mut">${L('ملاحظة: أي تعديل على حسابك يُسجَّل ويُشعَر به الأوفيسر تلقائياً.','Note: Any account change is logged and reported to the Officer.')}</p>
 </div>`);
};

ACT.self_save=async()=>{
 const nl=rv('mlang')||LANG,np=gv('mpin').trim();
 if(np&&!/^\d{4,8}$/.test(np))return toast(L('الرقم السري 4-8 أرقام','PIN must be 4-8 digits'));
 toast(L('⏳ جاري الحفظ…','⏳ Saving…'));
 const res=await sendOrQueue({action:'self_save',lang:nl,new_pin:np});
 if(!res.ok)return toast('✘ '+res.msg,5000);
 LANG=nl;localStorage.lang=nl;ME.lang=nl;applyDir();await dbSet('me',ME);
 if(np)await dbSet('offpin:'+ME.id,await sha('sos_off:'+ME.id+':'+np));
 toast(L('✔ تم حفظ إعدادات حسابك','✔ Account settings saved'));V.me();
};

/* ---------- Direct Google Drive Archive Screen (Files Straight from Drive) ---------- */
function renderDrvList(){
 const box=$('#drvlist');if(!box)return;
 const q=DRV_Q.trim().toLowerCase();
 const list=DRV_FILES.filter(f=>!q||(`${f.name} ${f.path}`).toLowerCase().includes(q));
 box.innerHTML=list.length?list.map(f=>`<div class="card"><div class="rw"><span><b>${esc(f.name)}</b><small>📁 ${esc(f.path||'/')} · ${fDT(f.at)} · ${Math.round((f.size||0)/1024)} KB</small></span><a class="b s ok" href="${esc(f.url)}" target="_blank" rel="noopener">${L('فتح','Open')}</a></div></div>`).join(''):`<p class="mut c">${L('لا توجد ملفات مطابقة في Drive','No matching files in Drive')}</p>`;
}
V.drv=async()=>{
 view(BK()+`<h3>${L('🗄 أرشيف Google Drive المباشر','🗄 Direct Google Drive Archive')}</h3>
 <div class="flt"><input id="dq" placeholder="${L('بحث باسم الملف أو الشهر…','Search file or month…')}" value="${esc(DRV_Q)}"><button class="b s k" data-a="drv_ref">🔄</button></div>
 <div id="drvlist"><p class="mut c">${L('⏳ جاري جلب الملفات من Drive…','⏳ Loading files from Drive…')}</p></div>`);
 $('#dq').oninput=e=>{DRV_Q=e.target.value;renderDrvList()};
 if(DRV_FILES.length)renderDrvList();
 await ACT.drv_ref(true);
};
ACT.drv_ref=async silent=>{
 if(!navigator.onLine){if(!silent)toast(L('يتطلب إنترنت','Internet required'));return renderDrvList()}
 try{
  const j=await api({action:'drive_list'});
  if(j.ok&&Array.isArray(j.files)){DRV_FILES=j.files;await dbSet('drv_files',DRV_FILES);renderDrvList();if(!silent)toast(L('✔ تم تحديث قائمة Drive','✔ Drive list updated'))}
 }catch(e){renderDrvList()}
};

/* ---------- Broadcasts & Tasks ---------- */
const bcCard=()=>{if(TRAIN||!BC||!BC.length)return'';return BC.filter(b=>!(b.ack_by&&b.ack_by[ME.id])).map(b=>`<div class="card warn-box"><b>📢 ${esc(b.text)}<small>${esc(b.created_by)} · ${fDT(new Date(b.created_at).getTime()||now())}</small></b><button class="b s ok" style="margin-top:6px" data-a="back_ok" data-v="${esc(b.id)}">${L('✔ قرأت وفهمت','✔ Acknowledge')}</button></div>`).join('')};
ACT.back_ok=async id=>{const b=BC.find(x=>x.id===id);if(b){b.ack_by={...(b.ack_by||{}),[ME.id]:now()};await dbSet('bc',BC)}await sendOrQueue({action:'broadcast_ack',id});toast(L('✔ تم التأكيد','✔ Acknowledged'));V[CUR]()};
const taskCard=()=>{if(!ME||ME.role==='officer')return'';const l=(TASKS||[]).filter(t=>(t.assigned_to==='ALL'||t.assigned_to===ME.id)&&!(t.done_by&&t.done_by[ME.id]));return l.length?`<div class="card"><h4>${L('📌 مهامي','📌 My Tasks')} (${l.length})</h4>${l.map(t=>`<div class="rw"><span>${esc(t.text)}${t.due?'<small>'+L('حتى ','Due ')+esc(t.due)+'</small>':''}<small>${L('من ','By ')+esc(t.created_by)}</small></span><button class="b s ok" data-a="tdone" data-v="${esc(t.id)}">${L('✔ تم','✔ Done')}</button></div>`).join('')}</div>`:''};
ACT.tdone=async id=>{const t=TASKS.find(x=>x.id===id);if(t){t.done_by={...(t.done_by||{}),[ME.id]:now()};await dbSet('tasks',TASKS)}await sendOrQueue({action:'task_done',id});toast(L('✔ تم تسجيل التنفيذ','✔ Done'));V[CUR]()};

/* ---------- Home ---------- */
let _homeReps=[];
function renderRepList(){
 const box=$('#replist');if(!box)return;const q=FLT_Q.trim().toLowerCase(),s=FLT_S;
 const list=_homeReps.filter(r=>(!s||r.stage===s)&&(!q||(`${r.no} ${r.uname} ${r.date} ${r.post}`).toLowerCase().includes(q)));
 box.innerHTML=list.length?list.map(r=>{const st=(r.check&&r.check.status)||r.status||'n';return `<div class="card li" data-a="rep" data-v="${esc(r.no)}"><b>${esc(r.uname)}</b> <span class="${(ST[st]||ST.n)[2]}">●</span> <span class="pill">${stgLbl(r.stage)}</span>${r.en_review?' <span class="pill ok">EN ✔</span>':''}<small>${esc(r.no)} · ${pn(r.post)} · ${esc(r.date||'')}</small></div>`}).join(''):`<p class="mut c">${L('لا توجد تقارير بعد','No reports yet')}</p>`;
}

V.home=async()=>{
 const allR=(await dbAll(K('r:'))).map(x=>x.val);
 _homeReps=allR.filter(r=>ME.role==='guard'?r.uid===ME.id:(ME.role==='leader'?(r.uid===ME.id||r.sh===ME.sh):true)).sort((a,b)=>(b.start||0)-(a.start||0));
 const qc=await qCount(),B=(a,t,v)=>`<button class="b" data-a="${a}"${v?` data-v="${v}"`:''}>${t}</button>`;
 const stBadge=TRAIN?`<span class="y">${L('🎓 تدريب','🎓 Training')}</span>`:navigator.onLine?(qc?`<span class="y">🟡 ${L('بانتظار الرفع','Pending')} (${qc})</span>`:`<span class="g">● ${L('متصل','Online')}</span>`):`<span class="r">● ${L('أوفلاين','Offline')} (${qc})</span>`;

 let h=`<div class="top"><div><b>${esc(ME.name)}</b><small>${rl(ME.role)} · ${pn(ME.post)} | ${stBadge}</small></div><div class="top-act"><button class="b s k" data-a="lang">${L('EN','عربي')}</button><button class="b s k" data-a="logout">${L('خروج','Logout')}</button></div></div>`;
 h+=bcCard();
 if(!TRAIN&&ME.role==='officer'&&CFG.backup_days>0&&(now()-(CFG.last_backup_at||0))>CFG.backup_days*864e5){
  h+=`<div class="card warn-box"><b>${L('💾 تذكير النسخ الاحتياطي','💾 Backup Reminder')}</b><small>${CFG.last_backup_at?L('آخر نسخة: ','Last: ')+fDT(CFG.last_backup_at):L('لم تُؤخذ نسخة بعد','No backup yet')}</small><button class="b s ok" style="margin-top:6px" data-a="bkp_now">${L('💾 نسخ احتياطي الآن','💾 Backup Now')}</button></div>`;
 }
 if(SHIFT)h+=`<button class="b big ok" data-a="shift">${L('⏱ العودة إلى المناوبة الجارية','⏱ Resume Active Shift')}</button>`;
 else if(hp('start')||TRAIN)h+=`<button class="b big" data-a="start">${L('▶ بدء مناوبة','▶ Start Shift')}</button>`;
 h+=taskCard();

 if(!TRAIN&&ME.role!=='guard'&&LIVE.length){
  h+=`<div class="card"><h4>${L('🟢 المناوبون حالياً','🟢 On-Duty Now')} (${LIVE.length})</h4>`+LIVE.map(s=>{const d=Math.round((s.next_round_at-now())/60000);return `<div class="rw"><span><b>${esc(s.uname)}</b> (${pn(s.post)} / ${shn(s.sh)})<small>${L('جولات','Rounds')}: ${s.rounds_count} · ${L('حوادث','Inc')}: ${s.inc_count}</small></span><span class="${d<0?'r':'g'}">${d<0?L('متأخر ','Late ')+Math.abs(d)+'m':L('خلال ','In ')+d+'m'}</span></div>`}).join('')+`</div>`;
 }
 if(hp('insp')||TRAIN)h+=`<div class="grid"><button class="b big" data-a="insp">${L('🔍 جولة تفتيشية','🔍 Spot Inspection')}</button><button class="b big" data-a="inl">${L('📋 سجل التفتيش','📋 Inspections Log')}</button></div>`;
 h+=`<div class="grid">`+B('drv',L('🗄 أرشيف Drive','🗄 Drive Archive'))+B('me',L('👤 حسابي','👤 My Account'))+B('sync',L('☁ مزامنة الآن','☁ Sync Now'))+(hp('stats')?B('stats',L('📊 التقارير والإحصائيات','📊 Reports & Stats')):'')+(hp('assign')||hp('time')?B('asg',L('🗂 التوزيع والمهام والتوقيت','🗂 Roster, Tasks & Timing')):'')+(hp('mgr')?B('mgr',L('👥 الحسابات والصلاحيات','👥 Accounts & Roles')):'')+(ME.role==='officer'?B('set',L('⚙ الإعدادات والأمان','⚙ Settings & Security')):'')+B('tr_toggle',TRAIN?L('✔ إنهاء التدريب','✔ Exit Training'):L('🎓 وضع التدريب','🎓 Training Mode'))+`</div>`;

 h+=`<h4>${L('التقارير','Shift Reports')} (${_homeReps.length})</h4>
 <div class="flt"><input id="fq" placeholder="${L('بحث بالاسم أو الرقم…','Search guard or report no…')}" value="${esc(FLT_Q)}"><select id="fs"><option value="">${L('كل المراحل','All Stages')}</option>${Object.keys(STG).map(k=>`<option value="${k}" ${FLT_S===k?'selected':''}>${stgLbl(k)}</option>`).join('')}</select></div>
 <div id="replist"></div>`;
 view(h);renderRepList();
 $('#fq').oninput=e=>{FLT_Q=e.target.value;renderRepList()};
 $('#fs').onchange=e=>{FLT_S=e.target.value;renderRepList()};
};

/* ---------- Shift & Incidents ---------- */
V.start=()=>{if(!hp('start')&&!TRAIN)return go('home');const h=new Date().getHours(),ds=inSh('M',h)?'M':inSh('E',h)?'E':ME.sh;
 view(BK()+`<div class="card"><h3>${L('▶ بدء مناوبة','▶ Start Shift')}</h3><label>${L('موقع التمركز','Assigned Post')}</label>${seg('sp',ME.post,Object.entries(POSTS).map(([k,v])=>[k,L(v.ar,v.en)]))}<label>${L('المناوبة','Shift')}</label>${seg('ss',ds,Object.entries(SH).map(([k,v])=>{const a=shr(k);return[k,L(v.ar,v.en)+' ('+p2(a[0])+'–'+p2(a[1])+')']}))}<button class="b big ok" data-a="sgo">${L('ابدأ','Start')}</button></div>`)};

ACT.sgo=async()=>{const post=rv('sp'),sh=rv('ss');if(!post||!sh)return toast(L('اختر الموقع والمناوبة','Select post and shift'));const t=now();
 SHIFT={no:`${TRAIN?'TR':'GR'}-${fD(t).replace(/-/g,'')}-${ME.id}${sh}`,uid:ME.id,uname:ME.name,post,sh,date:fD(t),start:t,rounds:[],inc:[],next:t+(CFG.round||45)*60000};
 await dbSet(K('shift:'+ME.id),SHIFT);try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 enqFast({action:'shift_heartbeat',event:'start',shift:SHIFT});go('shift')};

const incText=i=>['🚨 SOS PALESTINE — INCIDENT ALERT','Type: '+i.en+' / '+i.ar,'Guard: '+SHIFT.uname,'Site: '+POSTS[SHIFT.post].en,'Time: '+fT(i.t),i.desc?'Details: '+i.desc:'',i.pos?'Location: https://maps.google.com/?q='+i.pos.lat+','+i.pos.lng:''].filter(Boolean).join('\n');

V.shift=()=>{clearInterval(TICK);const s=SHIFT;
 const rlHtml=s.rounds.map((o,i)=>`<div class="rw"><span>${i+1}) ${fT(o.t)} · ${o.manual?L('يدوي','Manual'):'QR'}${o.late>2?L(' · متأخرة ',' · Late ')+o.late+'m':''}</span><span>${o.pos?'📍':''}</span></div>`).join('')||`<p class="mut">${L('لا توجد جولات بعد','No rounds yet')}</p>`;
 const ilHtml=s.inc.map(i=>`<div class="rw"><span class="${i.sev}">${fT(i.t)} · ${esc(L(i.ar,i.en))}</span>${(!TRAIN&&CFG.wa)?`<a class="b s ${i.sev==='r'?'r':'y'}" href="${waLink(incText(i))}" target="_blank" rel="noopener">📲 WhatsApp</a>`:''}</div>`).join('')||`<p class="mut">${L('لا توجد حوادث','No incidents')}</p>`;
 view(`<div class="top"><button class="b s k" data-a="home">☰</button><div class="top-act"><button class="b s k" data-a="lang">${L('EN','عربي')}</button><button class="b s k" data-a="snd">${localStorage.snd==='0'?'🔕':'🔔'}</button><button class="b s k" data-a="logout">${L('خروج','Logout')}</button></div></div>
 ${bcCard()}
 <div class="card c"><span class="pill">${pn(s.post)}</span><small>${shn(s.sh)} · ${esc(s.no)}</small><div class="cdl" id="cd">--:--</div><small id="cdt"></small><div class="bar"><i id="pb"></i></div></div>
 <div class="grid"><button class="b big" data-a="round">${L('📍 تسجيل جولة','📍 Log Round')}</button><button class="b big y" data-a="incf">${L('⚠ تسجيل حادث','⚠ Log Incident')}</button><button class="b big r" data-a="sos">${L('🆘 طوارئ','🆘 SOS')}</button><button class="b big ok" data-a="endq">${L('⏹ إنهاء المناوبة','⏹ End Shift')}</button></div>
 ${taskCard()}<div class="card"><h4>${L('الجولات','Rounds')} (${s.rounds.length})</h4>${rlHtml}</div><div class="card"><h4>${L('الحوادث','Incidents')} (${s.inc.length})</h4>${ilHtml}</div>`);
 tick();TICK=setInterval(tick,1000)};

function tick(){const s=SHIFT;if(!s||!$('#cd'))return;const iv=(CFG.round||45)*60000,d=s.next-now(),a=Math.abs(d);
 $('#cd').textContent=(d<0?'-':'')+p2(Math.floor(a/60000))+':'+p2(Math.floor(a%60000/1000));
 $('#cd').className='cdl'+(d<0?' late':d<600000?' warn':'');$('#cdt').textContent=d<0?L('الجولة متأخرة!','Round Overdue!'):L('للجولة القادمة','Until Next Round');
 $('#pb').style.width=Math.max(0,Math.min(100,(1-d/iv)*100))+'%';
 if(d<=0&&(!s.al||now()-s.al>=60000)){s.al=now();beep();toast(L('⏰ حان وقت الجولة','⏰ Patrol round due'),5000)}
 if(d<-(CFG.grace||15)*60000&&s.esc!==s.next){s.esc=s.next;dbSet(K('shift:'+s.uid),s);enqFast({action:'shift_heartbeat',event:'late',late_min:Math.round(a/60000),shift:s})}}

ACT.round=()=>scan(SHIFT.post,async r=>{if(!r)return;toast(L('جاري تحديد الموقع…','Getting GPS…'));const pos=await gps(),late=Math.max(0,Math.round((now()-SHIFT.next)/60000));
 SHIFT.rounds.push({t:now(),manual:!!r.manual,pos,late});SHIFT.next=now()+(CFG.round||45)*60000;
 await dbSet(K('shift:'+ME.id),SHIFT);enqFast({action:'shift_heartbeat',event:'round',shift:SHIFT});toast(L('✔ تم تسجيل الجولة','✔ Round logged'));V.shift()});

ACT.sos=async()=>{if(!confirm(TRAIN?L('محاكاة SOS؟','Simulate SOS?'):L('إرسال نداء طوارئ SOS؟','Send SOS Alert?')))return;const pos=await gps(),i={ar:'نداء طوارئ SOS',en:'SOS Emergency',sev:'r',t:now(),desc:'',pos,photo:''};
 SHIFT.inc.push(i);await dbSet(K('shift:'+ME.id),SHIFT);if(TRAIN){toast(L('🎓 تمت المحاكاة','🎓 Simulated'));return V.shift()}
 enqFast({action:'incident',report_no:SHIFT.no,post:SHIFT.post,incident:i});await Promise.race([flushFast(),sleep(2500)]);if(CFG.wa)location.href=waLink(incText(i));else V.shift()};

V.incf=()=>{PH={};view(BS()+`<div class="card"><h3>${L('⚠ تسجيل حادث','⚠ Log Incident')}</h3><label>${L('نوع الحدث','Type')}</label><select id="ity">${INC.map((x,i)=>`<option value="${i}">${L(x[0],x[1])}</option>`).join('')}</select><label>${L('الخطورة','Severity')}</label>${seg('isv',INC[0][2],[['y',L('🟡 تنبيه / ملاحظة','🟡 Observation'),'y'],['r',L('🔴 طارئ','🔴 Emergency'),'r']])}<label>${L('الوقت','Time')}</label><input id="itm" type="time" value="${fT(now())}"><label>${L('الوصف والإجراء','Description & Action')}</label><textarea id="ides"></textarea><label>${L('صورة (اختياري) — لا تصوّر الأطفال','Photo (Optional) — No children')}</label><input type="file" accept="image/*" capture="environment" data-ph="inc"><div id="pv_inc"></div><button class="b big ok" data-a="isave">${L('حفظ وإرسال التنبيه','Save & Alert')}</button></div>`)};

ACT.isave=async()=>{const i=+gv('ity'),P=INC[i],desc=gv('ides').trim();if(i===INC.length-1&&!desc)return toast(L('اكتب الوصف','Enter description'));
 const[h,m]=(gv('itm')||fT(now())).split(':'),d=new Date();d.setHours(+h,+m,0,0);toast(L('جاري تحديد الموقع…','Getting GPS…'));const pos=await gps();
 const rec={ar:P[0],en:P[1],sev:rv('isv')||P[2],t:d.getTime(),desc,photo:PH.inc||'',pos};
 SHIFT.inc.push(rec);await dbSet(K('shift:'+ME.id),SHIFT);
 enqFast({action:'incident',report_no:SHIFT.no,post:SHIFT.post,incident:rec});
 if(rec.photo)enqFile({action:'shift_heartbeat',event:'inc_photo',shift:SHIFT});
 toast(L('✔ تم حفظ الحادث وإرسال التنبيه','✔ Incident saved & alert sent'));go('shift')};

/* ---------- Checklist ---------- */
function checkForm(c,edit){
 const OK=[[1,L('✔ سليم','✔ OK'),'g'],[0,L('✖ يوجد خلل','✖ Defect'),'r']],YN=[[1,L('نعم','Yes')],[0,L('لا','No')]];let h='';
 Q.forEach(q=>{h+=`<div class="card"><b>${L(q.ar,q.en)}</b><p class="q">${L(q.qa,q.qe)}</p>${seg(q.k,c[q.k].ok,OK)}<div data-if="${q.k}=0"><input id="${q.k}_n" placeholder="${L('اذكر الخلل','Describe defect')}" value="${esc(c[q.k].n)}" style="margin-top:8px"></div></div>`});
 h+=`<div class="card"><b>${L('وسائل الاتصال والطاقة','Comms & Power')}</b><label>${L('جودة الإنترنت','Internet Quality')}</label>${seg('net',c.comm.net,Object.entries(NET).map(([k,v])=>[k,L(v[0],v[1]),v[2]]))}${edit?'':`<button class="b" id="bspd" data-a="spd" style="margin-top:8px">${L('📶 قياس سرعة الإنترنت','📶 Test Speed')}</button>`}<input type="hidden" id="mbps" value="${esc(c.comm.mbps||'')}"><p class="mut c" id="spr">${c.comm.mbps?'⬇ '+esc(c.comm.mbps)+' Mbps':L('اضغط قياس أو اختر يدوياً','Tap test or choose manually')}</p><label>${L('مصدر الطاقة','Power Source')}</label>${seg('pwr',c.comm.pwr,Object.entries(PWN).map(([k,v])=>[k,L(v[0],v[1])]))}</div>`;
 h+=`<div class="card"><b>${L('سجل الزوار والمركبات','Access Log')}</b><p class="q">${L('هل تم تسجيل كافة الزوار والمركبات؟','Were all visitors & vehicles logged?')}</p>${seg('acc',c.access.done,YN)}<label>${L('عدد الزوار (اختياري)','Visitors (Optional)')}</label><input id="vis" type="number" inputmode="numeric" value="${esc(c.access.vis)}"><label>${L('عدد المركبات (اختياري)','Vehicles (Optional)')}</label><input id="veh" type="number" inputmode="numeric" value="${esc(c.access.veh)}"></div>`;
 h+=`<div class="card"><b>${L('مستوى الوضع الأمني','Security Status')}</b>${seg('st',c.status,[['n',L('🟢 عادي','🟢 Normal'),'g'],['y',L('🟡 تنبيه','🟡 Observation'),'y'],['r',L('🔴 طارئ','🔴 Emergency'),'r']])}
 <div data-if="st=y,r"><label>${L('وقت الحدث','Event Time')}</label><input id="evt" type="time" value="${esc(c.ev.time||fT(now()))}"><label>${L('الوصف والإجراء','Description & Action')}</label><textarea id="evd">${esc(c.ev.desc)}</textarea><label>${L('صورة (اختياري)','Photo (Optional)')}</label><input type="file" accept="image/*" capture="environment" data-ph="ev"><div id="pv_ev">${c.ev.photo?`<img class="th" data-src="${esc(c.ev.photo)}" hidden>`:''}</div></div></div>`;
 h+=`<div class="card"><b>${L('التسليم والاستلام','Handover')}</b><p class="q">${L('هل تم تسليم العهدة للحارس التالي؟','Were keys/devices/logs handed over?')}</p>${seg('hd',c.hand.done,YN)}<div data-if="hd=1"><input id="hto" list="ul" placeholder="${L('اسم المستلم','Receiving guard')}" value="${esc(c.hand.to)}" style="margin-top:8px"><datalist id="ul">${USERS.filter(u=>u.role!=='officer').map(u=>`<option value="${esc(u.name)}">`).join('')}</datalist></div></div>`;
 h+=`<div class="card"><b>${L('مساعدة الموظفين','Staff Assistance')}</b><p class="q">${L('هل قُدّمت مساعدة لموظف؟','Any staff assistance provided?')}</p>${seg('as',c.assist.yes,YN)}<div data-if="as=1"><label>${L('نوع المساعدة','Type')}</label><input id="ast" value="${esc(c.assist.type)}"><label>${L('الموظف / القسم','Staff / Dept')}</label><input id="asf" value="${esc(c.assist.staff)}"><label>${L('تفاصيل','Details')}</label><textarea id="asd">${esc(c.assist.det)}</textarea></div></div>`;
 h+=`<div class="card"><label>${L('ملاحظات عامة','General Notes')}</label><textarea id="nt">${esc(c.notes)}</textarea></div>`;
 return h}

function readCheck(prev){const c=dc();let miss='';
 Q.forEach(q=>{const v=rv(q.k);if(v==='')miss=miss||L(q.ar,q.en);c[q.k]={ok:v,n:v==='0'?gv(q.k+'_n').trim():''}});
 const nq=rv('net');if(!nq)miss=miss||L('جودة الإنترنت','Internet');
 const pw=rv('pwr');if(!pw)miss=miss||L('مصدر الطاقة','Power');c.comm={net:nq,pwr:pw,mbps:gv('mbps')};
 const ac=rv('acc');if(ac==='')miss=miss||L('سجل الزوار','Access Log');c.access={done:ac,vis:gv('vis'),veh:gv('veh')};
 const st=rv('st');if(!st)miss=miss||L('الوضع الأمني','Status');c.status=st;
 if(st&&st!=='n'){const d=gv('evd').trim();if(!d)miss=miss||L('وصف الحدث','Event Desc');c.ev={time:gv('evt'),desc:d,photo:PH.ev||(prev&&prev.ev&&prev.ev.photo)||''}}
 const hd=rv('hd');if(hd==='')miss=miss||L('تسليم العهدة','Handover');const to=gv('hto').trim();if(hd==='1'&&!to)miss=miss||L('اسم المستلم','Receiving Guard');c.hand={done:hd,to:hd==='1'?to:''};
 const as=rv('as');if(as==='')miss=miss||L('مساعدة الموظفين','Staff Assist');const at=gv('ast').trim();if(as==='1'&&!at)miss=miss||L('نوع المساعدة','Assist Type');
 c.assist=as==='1'?{yes:'1',type:at,staff:gv('asf').trim(),det:gv('asd').trim()}:{yes:'0',type:'',staff:'',det:''};c.notes=gv('nt').trim();
 if(miss){toast(L('أكمل: ','Complete: ')+miss,3500);return null}return c}

V.end=()=>{PH={};const c=dc();c.status=SHIFT.inc.some(i=>i.sev==='r')?'r':SHIFT.inc.length?'y':'';
 view(BS()+`<h3>${L('⏹ إنهاء المناوبة','⏹ End Shift')}</h3><p class="mut">${L('الجولات','Rounds')}: ${SHIFT.rounds.length} · ${L('الحوادث','Incidents')}: ${SHIFT.inc.length}</p>`+checkForm(c)+`<button class="b big ok" data-a="fin">${L('✔ إنهاء ورفع التقرير','✔ Finish & Submit')}</button>`)};

ACT.fin=async()=>{const c=readCheck();if(!c)return;const s=SHIFT,end=now();
 const tk=(TASKS||[]).filter(t=>(t.assigned_to==='ALL'||t.assigned_to===ME.id)&&t.done_by&&t.done_by[ME.id]>=s.start).map(t=>({text:t.text,t:t.done_by[ME.id]}));
 const stage=ME.role==='guard'?'at_leader':ME.role==='leader'?'at_sup':'final';
 const r={kind:'rep',no:s.no,uid:s.uid,uname:s.uname,role:ME.role,post:s.post,sh:s.sh,date:fD(s.start),start:s.start,end,rounds:s.rounds,inc:s.inc,tasks:tk,check:c,stage,status:c.status,amend:[],orig_data:null,rev:null,en_review:null,log:[{by:ME.name,at:now(),to:stage}],drive_links:{}};
 r.orig_data=cl(r);await dbSet(K('r:'+r.no),r);await dbDel(K('shift:'+ME.id));SHIFT=null;
 const fp=await fpR(r);enqFast({action:'report_upsert',mode:'ORIGINAL',report:r,fp});queueArchive('rep',r,'ORIGINAL',true);
 toast(L('✔ تم حفظ التقرير ومزامنته','✔ Report saved & syncing'));go('rep',r.no)};

/* ---------- Report Content, PDF & DOCX ---------- */
const flat=(o,p='',out={})=>{for(const k in o){if(k==='photo')continue;const v=o[k];if(v&&typeof v==='object')flat(v,p+k+'.',out);else out[p+k]=v}return out};
const sv=(k,v)=>{if(/\.ok$/.test(k))return v==1?L('سليم','OK'):L('خلل','Defect');if(/(done|\.yes)$/.test(k))return v==1?L('نعم','Yes'):L('لا','No');if(k==='status')return ST[v]?L(ST[v][0],ST[v][1]):v;if(k==='comm.pwr')return PWN[v]?L(PWN[v][0],PWN[v][1]):v;if(k==='comm.net')return NET[v]?L(NET[v][0],NET[v][1]):v;return v===''||v==null?'—':v};
const chTxt=x=>(LB[x.k]?L(LB[x.k][0],LB[x.k][1]):x.k)+': ('+sv(x.k,x.f)+') → ('+sv(x.k,x.t)+')';
const hasAr=s=>/[\u0600-\u06FF]/.test(String(s||''));

function secsAR(r){
 const c=r.check||dc(),st=ST[c.status]||ST.n,S=[],ok=o=>[(o&&o.ok==1?'سليم · OK':'يوجد خلل · Defect')+(o&&o.ok==0&&o.n?'\n'+o.n:''),(o&&o.ok==1)?'g':'r'];
 S.push({t:['بيانات المناوبة','Shift Information'],r:[['الاسم','Name',r.uname+' — '+(ROLES[r.role]?ROLES[r.role][0]+' · '+ROLES[r.role][1]:r.role)],['الموقع','Site',POSTS[r.post]?POSTS[r.post].ar+' · '+POSTS[r.post].en:r.post],['المناوبة','Shift',SH[r.sh]?SH[r.sh].ar+' · '+SH[r.sh].en:r.sh],['التاريخ','Date',r.date],['من / إلى','From / To',fT(r.start)+' → '+fT(r.end)],['الوضع الأمني العام','Security Status',st[0]+' · '+st[1],st[2]]]});
 S.push({t:['الجولات الدورية','Patrol Rounds'],r:[['عدد الجولات','Rounds',String((r.rounds||[]).length)],...(r.rounds||[]).map((o,i)=>['جولة '+(i+1),'Round '+(i+1),fT(o.t)+' — '+(o.manual?'يدوي · Manual':'QR ✔')+(o.late>2?'\nمتأخرة '+o.late+' د':'')+(o.pos?'\nGPS '+o.pos.lat+', '+o.pos.lng:''),o.late>2?'y':''])]});
 if(r.inc&&r.inc.length)S.push({t:['الحوادث المسجلة','Logged Incidents'],r:r.inc.map(i=>[i.ar,i.en,fT(i.t)+' — '+(i.sev==='r'?'طارئ · Emergency':'ملاحظة · Observation')+(i.desc?'\n'+i.desc:'')+(i.pos?'\nGPS '+i.pos.lat+', '+i.pos.lng:''),i.sev,i.photo])});
 const L0=Q.map(q=>{const o=ok(c[q.k]);return[q.ar,q.en,o[0],o[1]]}),nt=NET[c.comm&&c.comm.net];
 L0.push(['جودة الإنترنت','Internet Quality',nt?nt[0]+' · '+nt[1]+(c.comm.mbps?'\n⬇ '+c.comm.mbps+' Mbps':''):'—',nt?nt[2]:'']);
 L0.push(['حالة الطاقة','Power Status',(PWN[c.comm&&c.comm.pwr]||['—','—']).join(' · ')]);
 L0.push(['سجل الزوار والمركبات','Access Log',(c.access&&c.access.done==1?'نعم · Yes':'لا · No')+(c.access&&c.access.vis?'\nالزوار: '+c.access.vis:'')+(c.access&&c.access.veh?'\nالمركبات: '+c.access.veh:''),(c.access&&c.access.done==1)?'g':'r']);
 S.push({t:['قائمة الفحص','Checklist'],r:L0});
 if(c.status!=='n'&&c.ev)S.push({t:['تفاصيل الحدث','Event Details'],r:[['وقت الحدث','Event Time',c.ev.time],['الوصف والإجراء','Description & Action',c.ev.desc,st[2],c.ev.photo]]});
 S.push({t:['التسليم والمساعدة','Handover & Assistance'],r:[['تسليم العهدة','Handover',c.hand&&c.hand.done==1?'نعم · Yes — إلى: '+c.hand.to+' ('+fT(r.end)+')':'لا · No',(c.hand&&c.hand.done==1)?'g':'y'],['مساعدة الموظفين','Staff Assistance',c.assist&&c.assist.yes==1?'نعم · Yes — '+c.assist.type+(c.assist.staff?' — '+c.assist.staff:'')+(c.assist.det?' — '+c.assist.det:''):'لا · No']]});
 if(r.tasks&&r.tasks.length)S.push({t:['المهام المنفذة','Completed Tasks'],r:r.tasks.map((x,i)=>['مهمة '+(i+1),'Task '+(i+1),x.text+'\n'+fT(x.t)+' ✔','g'])});
 if(c.notes)S.push({t:['ملاحظات','Notes'],r:[['ملاحظات عامة','General Notes',c.notes]]});
 if(r.rev)S.push({t:['مراجعة قائد الشفت','Shift Leader Review'],r:[['القائد','Leader',r.rev.by],['الوقت','Time',fDT(r.rev.at)],['الملاحظة','Note',r.rev.note||'تم الاطلاع']]});
 if(r.amend&&r.amend.length)S.push({t:['تعديلات المشرف','Supervisor Amendments'],r:r.amend.map((a,i)=>['تعديل '+(i+1),'Amendment '+(i+1),a.by+' — '+fDT(a.at)+'\nالسبب: '+a.reason+'\n'+(a.ch||[]).map(chTxt).join('\n')])});
 if(r.en_review&&r.en_review.officer_remarks)S.push({t:['ملاحظات الأوفيسر','Officer Remarks'],r:[['الأوفيسر','Officer',r.en_review.by||'Officer'],['الملاحظات','Remarks',r.en_review.officer_remarks]]});
 return S;
}

function secsEN(r){
 const en=r.en_review||{},trMap=en.tr||{},c=r.check||dc(),tf=(k,v,bc='')=>{if(!v)return['—',bc];const t=trMap[k]&&String(trMap[k]).trim();if(t)return[t,bc];return hasAr(v)?['[Translate to EN / يحتاج ترجمة]: '+v,'f']:[v,bc]};
 const stMap={n:['Normal','g'],y:['Observation','y'],r:['Emergency / Incident','r']},st=stMap[c.status]||stMap.n,S=[];
 S.push({t:['Shift Information','بيانات المناوبة'],r:[['Guard / Role','الاسم والدور',r.uname+' ('+(ROLES[r.role]?ROLES[r.role][1]:r.role)+')'],['Site','الموقع',POSTS[r.post]?POSTS[r.post].en:r.post],['Shift','المناوبة',SH[r.sh]?SH[r.sh].en:r.sh],['Date','التاريخ',r.date],['Shift Window','الفترة',fT(r.start)+' - '+fT(r.end)],['Security Status','الوضع الأمني',st[0],st[1]]]});
 S.push({t:['Patrol Rounds','الجولات الدورية'],r:[['Total Rounds','عدد الجولات',String((r.rounds||[]).length)],...(r.rounds||[]).map((o,i)=>['Round '+(i+1),'جولة '+(i+1),fT(o.t)+' — '+(o.manual?'Manual':'QR Verified')+(o.late>2?' (Late '+o.late+'m)':'')+(o.pos?'\nGPS: '+o.pos.lat+', '+o.pos.lng:''),o.late>2?'y':''])]});
 if(r.inc&&r.inc.length)S.push({t:['Logged Incidents','الحوادث المسجلة'],r:r.inc.map((i,idx)=>{const[dTxt,dCol]=i.desc?tf('inc_'+idx,i.desc,i.sev):['',i.sev];return[i.en,i.ar,fT(i.t)+' — '+(i.sev==='r'?'Emergency':'Observation')+(dTxt?'\n'+dTxt:'')+(i.pos?'\nGPS: '+i.pos.lat+', '+i.pos.lng:''),dCol,i.photo]})});
 const L0=Q.map(q=>{const o=c[q.k]||{ok:1,n:''};if(o.ok==1)return[q.en,q.ar,'OK','g'];const[nTxt,nCol]=o.n?tf('def_'+q.k,o.n,'r'):['','r'];return[q.en,q.ar,'Defect'+(nTxt?'\n'+nTxt:''),nCol]}),nt=NET[c.comm&&c.comm.net];
 L0.push(['Internet Quality','جودة الإنترنت',nt?nt[1]+(c.comm.mbps?' ('+c.comm.mbps+' Mbps)':''):'—',nt?nt[2]:'']);
 L0.push(['Power Status','حالة الطاقة',(PWN[c.comm&&c.comm.pwr]||['—','—'])[1]]);
 L0.push(['Access Control','سجل الزوار والمركبات',(c.access&&c.access.done==1?'Yes':'No')+(c.access&&c.access.vis?' | Visitors: '+c.access.vis:'')+(c.access&&c.access.veh?' | Vehicles: '+c.access.veh:''),(c.access&&c.access.done==1)?'g':'r']);
 S.push({t:['Checklist','قائمة الفحص'],r:L0});
 if(c.status!=='n'&&c.ev){const[evTxt,evCol]=tf('ev_desc',c.ev.desc,st[1]);S.push({t:['Event Details','تفاصيل الحدث'],r:[['Time','الوقت',c.ev.time],['Description & Action','الوصف والإجراء',evTxt,evCol,c.ev.photo]]})}
 const[htTxt,htCol]=c.hand&&c.hand.done==1?tf('hand_to',c.hand.to,'g'):['No','y'];
 let asTxt='No',asCol='';if(c.assist&&c.assist.yes==1){const[t1,c1]=tf('as_type',c.assist.type,''),[t2,c2]=c.assist.staff?tf('as_staff',c.assist.staff,''):['',''],[t3,c3]=c.assist.det?tf('as_det',c.assist.det,''):['',''];asTxt='Yes — '+t1+(t2?' ('+t2+')':'')+(t3?'\n'+t3:'');asCol=(c1==='f'||c2==='f'||c3==='f')?'f':''}
 S.push({t:['Handover & Assistance','التسليم والمساعدة'],r:[['Handover','تسليم العهدة',c.hand&&c.hand.done==1?'Yes — To: '+htTxt+' ('+fT(r.end)+')':'No',htCol],['Staff Assistance','مساعدة الموظفين',asTxt,asCol]]});
 if(r.tasks&&r.tasks.length)S.push({t:['Completed Tasks','المهام المنفذة'],r:r.tasks.map((x,i)=>{const[t,col]=tf('tk_'+i,x.text,'g');return['Task '+(i+1),'مهمة '+(i+1),t+' ('+fT(x.t)+')',col]})});
 if(c.notes){const[ntTxt,ntCol]=tf('notes',c.notes,'');S.push({t:['General Notes','ملاحظات عامة'],r:[['Notes','ملاحظات',ntTxt,ntCol]]})}
 if(r.rev){const[rnTxt,rnCol]=tf('rev_note',r.rev.note||'Reviewed','');S.push({t:['Shift Leader Review','مراجعة قائد الشفت'],r:[['Leader','القائد',r.rev.by],['Time','الوقت',fDT(r.rev.at)],['Note','ملاحظة',rnTxt,rnCol]]})}
 if(r.amend&&r.amend.length)S.push({t:['Supervisor Amendments','تعديلات المشرف'],r:r.amend.map((a,idx)=>{const[rsTxt,rsCol]=tf('amd_'+idx,a.reason,'');return['Amendment '+(idx+1),'تعديل '+(idx+1),a.by+' — '+fDT(a.at)+'\nReason: '+rsTxt,rsCol]})});
 if(en.officer_remarks)S.push({t:['Officer Remarks','ملاحظات الأوفيسر'],r:[['Officer','الأوفيسر',en.by||'Officer'],['Remarks','ملاحظات',en.officer_remarks]]});
 return S;
}

const secHTML=s=>`<div class="card"><h4>${esc(s.t[0])} · ${esc(s.t[1])}</h4>${s.r.map(x=>{const isF=x[3]==='f';return `<div class="rw"><b>${esc(x[0])}<small>${esc(x[1])}</small></b><span class="${isF?'mut':(x[3]||'')}"${isF?' style="opacity:.6;border:1px dashed var(--y);padding:4px 6px;border-radius:6px"':''}>${esc(x[2]==null||x[2]===''?'—':x[2])}</span></div>${x[4]?`<img class="th" data-src="${esc(x[4])}" hidden>`:''}`}).join('')}</div>`;
function waText(r){const c=r.check||{},E={n:'🟢 NORMAL',y:'🟡 OBSERVATION',r:'🔴 INCIDENT'}[c.status||'n'],bad=o=>'DEFECT'+(o&&o.n?' ('+o.n+')':'');const notes=[];(r.inc||[]).forEach(i=>notes.push('- '+fT(i.t)+' '+i.en+(i.sev==='r'?' [RED]':'')+(i.desc?': '+i.desc:'')));if(c.status&&c.status!=='n'&&c.ev)notes.push('- '+c.ev.time+' '+c.ev.desc);if(c.notes)notes.push(c.notes);if(!notes.length)notes.push('No security incidents reported.');return['🛡️ SOS PALESTINE - GUARD SHIFT REPORT','👤 Guard: '+r.uname,'📍 Site: '+(POSTS[r.post]?POSTS[r.post].en:r.post),'🕒 Shift: '+(SH[r.sh]?SH[r.sh].en:r.sh)+' | '+r.date,'📊 Status: '+E,'Rounds: '+(r.rounds||[]).length,'Gates: '+((c.perim&&c.perim.ok==1)?'Secure':bad(c.perim)),'Lighting: '+((c.light&&c.light.ok==1)?'OK':bad(c.light)),'Safety: '+((c.safety&&c.safety.ok==1)?'Ready':bad(c.safety)),'Notes:',...notes,'Report No: '+r.no].join('\n')}

const FF='"Segoe UI",Tahoma,Arial,sans-serif';
const li=async src=>{const u=await resolveImg(src);if(!u)return null;return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u})};
class Doc{
 constructor(isEn=false){this.W=1240;this.H=1754;this.M=70;this.pg=[];this.isEn=!!isEn;this.np()}
 np(){const c=document.createElement('canvas');c.width=this.W;c.height=this.H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,this.W,this.H);x.direction=this.isEn?'ltr':'rtl';x.textAlign=this.isEn?'left':'right';this.c=c;this.x=x;this.y=this.M;this.pg.push(c)}
 need(h){if(this.y+h>this.H-130)this.np()}
 wrap(t,w,f){const x=this.x;x.font=f;const o=[];String(t).split('\n').forEach(p=>{let l='';p.split(' ').forEach(wd=>{const s=l?l+' '+wd:wd;if(l&&x.measureText(s).width>w){o.push(l);l=wd}else l=s});o.push(l)});return o}
 async head(mainTitle,subTitle,no,col){const x=this.x,en=this.isEn;let lg=await li('logo.png');if(!lg)lg=await li('icon-512.png');if(lg){const iw=lg.width||130,ih=lg.height||130,k=Math.min(480/iw,125/ih),w=iw*k,h=ih*k;try{x.drawImage(lg,en?(this.W-this.M-w):this.M,48,w,h)}catch(e){}}const tx=en?this.M:(this.W-this.M);x.fillStyle='#0b2a44';x.font='bold 42px '+FF;x.fillText((TRAIN?'[TRAINING] ':'')+mainTitle,tx,92);x.fillStyle='#009edb';x.font='28px '+FF;x.fillText(subTitle,tx,136);x.fillStyle='#678';x.font='22px '+FF;x.fillText(no,tx,176);x.fillStyle='#cfcfcf';x.fillRect(this.M,214,this.W-2*this.M,3);x.fillStyle=col;x.fillRect(en?this.M:(this.W-this.M-260),211,260,9);this.y=250}
 sec(t1,t2){this.need(120);const x=this.x;this.y+=14;x.fillStyle='#0b3a5c';x.fillRect(this.M,this.y,this.W-2*this.M,56);x.fillStyle='#fff';x.font='bold 27px '+FF;x.fillText(t1+(t2?'  ·  '+t2:''),this.isEn?(this.M+16):(this.W-this.M-16),this.y+38);this.y+=56}
 row(a,e,v,col,alt){const W=this.W-2*this.M,lw=W*.38,vw=W*.62-24,x=this.x,en=this.isEn,isF=col==='f',la=this.wrap(a,lw-20,'bold 25px '+FF),le=e?this.wrap(e,lw-20,'20px '+FF):[],vl=this.wrap(v===''||v==null?'—':v,vw-12,'25px '+FF),h=Math.max(la.length*35+le.length*27,vl.length*35)+22;this.need(h);const y=this.y;x.fillStyle=isF?'#fffbeb':(alt?'#f2f8fc':'#fff');x.fillRect(this.M,y,W,h);x.strokeStyle=isF?'#f0c040':'#cfe0ea';x.lineWidth=1;x.strokeRect(this.M,y,W,h);const divX=en?(this.M+lw):(this.M+vw+20);x.beginPath();x.moveTo(divX,y);x.lineTo(divX,y+h);x.stroke();let yy=y+35;x.fillStyle='#0b2a44';x.font='bold 25px '+FF;la.forEach(l=>{x.fillText(l,en?(this.M+12):(this.W-this.M-14),yy);yy+=35});x.fillStyle='#678';x.font='20px '+FF;yy-=6;le.forEach(l=>{x.fillText(l,en?(this.M+12):(this.W-this.M-14),yy);yy+=27});yy=y+35;x.fillStyle={g:'#08843f',r:'#c4122f',y:'#a87400',f:'#8a99a8'}[col]||'#111';x.font=(col&&!isF?'bold ':'')+'25px '+FF;vl.forEach(l=>{x.fillText(l,en?(divX+14):(divX-12),yy);yy+=35});this.y+=h}
 async img(src,mw=520,mh=360){const i=await li(src);if(!i)return;const k=Math.min(mw/i.width,mh/i.height,1),w=i.width*k,h=i.height*k;this.need(h+28);this.x.drawImage(i,this.isEn?(this.M+12):(this.W-this.M-w-12),this.y+10,w,h);this.y+=h+22}
 ver(q){this.need(390);const x=this.x,y=this.y+20,W=this.W-2*this.M,BH=360,en=this.isEn;x.fillStyle='#f2f8fc';x.fillRect(this.M,y,W,BH);x.strokeStyle='#cfe0ea';x.lineWidth=1;x.strokeRect(this.M,y,W,BH);let mods=null,t=0;try{mods=qrMake(q.url)}catch(e){}const qx=en?(this.M+18):(this.W-this.M-268);if(mods){const m=Math.floor(250/(mods.length+6));t=m*(mods.length+6);x.fillStyle='#fff';x.fillRect(qx,y+16,t,t);x.fillStyle='#000';mods.forEach((r,j)=>r.forEach((d,i)=>{if(d)x.fillRect(qx+(i+3)*m,y+16+(j+3)*m,m,m)}))}const bc=code128(q.no),bw=Math.max(220,t),bScale=(bw-16)/bc.bars.length;x.fillStyle='#fff';x.fillRect(qx,y+24+t,bw,64);x.fillStyle='#000';bc.bars.forEach((d,i)=>{if(d)x.fillRect(qx+8+i*bScale,y+28+t,Math.max(1,bScale),42)});x.font='bold 14px monospace';x.textAlign='center';x.fillText(bc.text,qx+bw/2,y+84+t);x.textAlign=en?'left':'right';const rx=en?(this.M+bw+40):(this.W-this.M-bw-40),tw=W-bw-60;let yy=y+52;x.fillStyle='#0b2a44';x.font='bold 26px '+FF;x.fillText(en?'Authenticity Verification · QR & Barcode':'رمز التحقق والأصالة · QR & Barcode',rx,yy);yy+=40;x.fillStyle='#456';x.font='21px '+FF;this.wrap(en?'Scan QR code to verify authenticity online. Barcode encodes the document ID.':'امسح رمز QR للتحقق من الأصالة عبر الإنترنت، والباركود يمثل رقم المستند.',tw,'21px '+FF).forEach(l=>{x.fillText(l,rx,yy);yy+=30});yy+=8;x.fillStyle='#0b3a5c';x.font='bold 21px '+FF;x.fillText(q.lbl,rx,yy);yy+=34;x.fillStyle='#678';x.font='19px '+FF;x.fillText('ID: '+q.no+' · FP: '+q.fp,rx,yy);this.y=y+BH+10}
 async blob(){const n=this.pg.length,out=[];this.pg.forEach((c,i)=>{const x=c.getContext('2d');x.direction='rtl';x.textAlign='center';x.fillStyle='#e8f0f5';x.fillRect(0,this.H-120,this.W,120);x.fillStyle='#456';x.font='20px '+FF;x.fillText('هذه الأداة صممت لقسم الأمن SOS / تصميم Ahmed Abu Jami',this.W/2,this.H-78);x.fillText("saftey and security officer - SOS children's villages",this.W/2,this.H-48);x.fillText((i+1)+' / '+n,this.W/2,this.H-18)});for(const c of this.pg){const b=atob(c.toDataURL('image/jpeg',.85).split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);out.push({jpg:u,w:c.width,h:c.height})}return buildPDF(out)}}
function buildPDF(pages){const enc=new TextEncoder(),parts=[],off=[];let len=0;const add=d=>{const b=typeof d==='string'?enc.encode(d):d;parts.push(b);len+=b.length};const N=pages.length;add('%PDF-1.4\n');off[1]=len;add('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');off[2]=len;add(`2 0 obj\n<</Type/Pages/Count ${N}/Kids[${pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')}]>>\nendobj\n`);pages.forEach((p,i)=>{const a=3+3*i,cs='q 595 0 0 842 0 0 cm /Im0 Do Q';off[a]=len;add(`${a} 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</Im0 ${a+2} 0 R>>>>/Contents ${a+1} 0 R>>\nendobj\n`);off[a+1]=len;add(`${a+1} 0 obj\n<</Length ${cs.length}>>\nstream\n${cs}\nendstream\nendobj\n`);off[a+2]=len;add(`${a+2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>\nstream\n`);add(p.jpg);add('\nendstream\nendobj\n')});const tot=3+3*N,xr=len;add(`xref\n0 ${tot}\n0000000000 65535 f \n`);for(let i=1;i<tot;i++)add(String(off[i]).padStart(10,'0')+' 00000 n \n');add(`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`);return new Blob(parts,{type:'application/pdf'})}
async function mkPDF(S,t1,t2,no,col,vq,isEn=false){const d=new Doc(isEn);await d.head(t1,t2,no,col);for(const s of S){d.sec(s.t[0],s.t[1]);let k=0;for(const x of s.r){d.row(x[0],x[1],x[2],x[3],k++%2);if(x[4])await d.img(x[4])}}if(vq)d.ver(vq);return d.blob()}
const repPDF_AR=async r=>mkPDF(secsAR(r),'تقرير مناوبة حارس','Guard Shift Report',r.no,{n:'#00b86b',y:'#ffc400',r:'#e0102f'}[(r.check&&r.check.status)||r.status]||'#00b86b',vqOf(r.no,await fpR(r),r.amend&&r.amend.length?'نسخة معدّلة · Amended':r.rev?'راجعه القائد · Reviewed':'نسخة أصلية · Original'),false);
const repPDF_EN=async r=>mkPDF(secsEN(r),'Guard Shift Report','تقرير مناوبة حارس',r.no,{n:'#00b86b',y:'#ffc400',r:'#e0102f'}[(r.check&&r.check.status)||r.status]||'#00b86b',vqOf(r.no,await fpR(r),'Officer Approved English Copy'),true);

const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t[i]=c}return b=>{let c=-1;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return(c^-1)>>>0}})();
function makeZip(entries){const enc=new TextEncoder(),parts=[],cent=[];let off=0;entries.forEach(e=>{const nameB=enc.encode(e.name),dataB=typeof e.data==='string'?enc.encode(e.data):e.data,crc=CRC(dataB),lh=new Uint8Array(30+nameB.length),dv=new DataView(lh.buffer);dv.setUint32(0,0x04034b50,true);dv.setUint16(4,20,true);dv.setUint16(6,0x0800,true);dv.setUint32(14,crc,true);dv.setUint32(18,dataB.length,true);dv.setUint32(22,dataB.length,true);dv.setUint16(26,nameB.length,true);lh.set(nameB,30);parts.push(lh,dataB);const ch=new Uint8Array(46+nameB.length),cd=new DataView(ch.buffer);cd.setUint32(0,0x02014b50,true);cd.setUint16(4,20,true);cd.setUint16(6,20,true);cd.setUint16(8,0x0800,true);cd.setUint32(16,crc,true);cd.setUint32(20,dataB.length,true);cd.setUint32(24,dataB.length,true);cd.setUint16(28,nameB.length,true);cd.setUint32(42,off,true);ch.set(nameB,46);cent.push(ch);off+=lh.length+dataB.length});const cSize=cent.reduce((a,x)=>a+x.length,0),eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,cSize,true);ev.setUint32(16,off,true);return new Blob([...parts,...cent,eocd],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
const xesc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const runsXml=(txt,en,colorHex,bold)=>String(txt==null||txt===''?'—':txt).split('\n').map((ln,idx)=>`<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${en?'':'<w:rtl/>'}${bold?'<w:b/>':''}${colorHex?`<w:color w:val="${colorHex}"/>`:''}<w:sz w:val="22"/></w:rPr>${idx>0?'<w:br/>':''}<w:t xml:space="preserve">${xesc(ln)}</w:t></w:r>`).join('');
const drawXml=(rid,cx,cy,id)=>`<w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Img${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Img${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
async function assetToPngDataUrl(path){const img=await li(path);if(!img)return '';const c=document.createElement('canvas');c.width=img.width||200;c.height=img.height||80;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/png')}
async function buildDocx(S,title,sub,no,vq,isEn=false){
 const media=[],addPic=async(src,maxW,maxH)=>{let u=await resolveImg(src);if(u&&!u.startsWith('data:image/'))u=await assetToPngDataUrl(u);if(!u||!u.startsWith('data:image/'))return null;const m=/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(u);if(!m)return null;const bin=atob(m[2]),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const ext=m[1].includes('png')?'png':'jpeg',img=await new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.onerror=()=>r({width:400,height:250});im.src=u}),k=Math.min(maxW/(img.width||400),maxH/(img.height||250),1),cx=Math.round((img.width||400)*k*9525),cy=Math.round((img.height||250)*k*9525),idx=media.length+1,target=`media/img${idx}.${ext}`,rid=`rId${10+idx}`;media.push({idx,target,rid,ext,bytes,cx,cy});return{rid,cx,cy,id:10+idx}};
 let bodyXml='';const logoPic=await addPic('logo.png',240,70);if(logoPic)bodyXml+=`<w:p><w:pPr><w:jc w:val="${isEn?'right':'left'}"/></w:pPr>${drawXml(logoPic.rid,logoPic.cx,logoPic.cy,logoPic.id)}</w:p>`;
 bodyXml+=`<w:p><w:pPr>${isEn?'':'<w:bidi/>'}<w:jc w:val="${isEn?'left':'right'}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${isEn?'':'<w:rtl/>'}<w:b/><w:sz w:val="34"/><w:color w:val="0B2A44"/></w:rPr><w:t>${xesc((TRAIN?'[TRAINING] ':'')+title)}</w:t></w:r></w:p>`;
 bodyXml+=`<w:p><w:pPr>${isEn?'':'<w:bidi/>'}<w:jc w:val="${isEn?'left':'right'}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${isEn?'':'<w:rtl/>'}<w:sz w:val="24"/><w:color w:val="009EDB"/></w:rPr><w:t>${xesc(sub+' — '+no)}</w:t></w:r></w:p>`;
 for(const s of S){
  bodyXml+=`<w:p><w:pPr>${isEn?'':'<w:bidi/>'}<w:shd w:val="clear" w:color="auto" w:fill="0B3A5C"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${isEn?'':'<w:rtl/>'}<w:b/><w:sz w:val="24"/><w:color w:val="FFFFFF"/></w:rPr><w:t xml:space="preserve"> ${xesc(s.t[0]+' · '+s.t[1])}</w:t></w:r></w:p><w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/>${isEn?'':'<w:bidiVisual/>'}<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="CFE0EA"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="CFE0EA"/><w:left w:val="single" w:sz="4" w:space="0" w:color="CFE0EA"/><w:right w:val="single" w:sz="4" w:space="0" w:color="CFE0EA"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="CFE0EA"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="CFE0EA"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="3400"/><w:gridCol w:w="5600"/></w:tblGrid>`;
  let k=0;for(const x of s.r){const isF=x[3]==='f',fill=isF?'FFFBEB':((k++%2)?'F2F8FC':'FFFFFF'),colHex={g:'08843F',r:'C4122F',y:'A87400',f:'8A99A8'}[x[3]]||'111111';bodyXml+=`<w:tr><w:tc><w:tcPr><w:tcW w:w="3400" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/></w:tcPr><w:p><w:pPr>${isEn?'':'<w:bidi/>'}</w:pPr>${runsXml(x[0],isEn,'0B2A44',true)}${x[1]?runsXml('\n'+x[1],isEn,'667788',false):''}</w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="5600" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/></w:tcPr><w:p><w:pPr>${isEn?'':'<w:bidi/>'}</w:pPr>${runsXml(x[2],isEn,colHex,!!x[3]&&!isF)}</w:p></w:tc></w:tr>`;if(x[4]){const pic=await addPic(x[4],420,260);if(pic)bodyXml+=`<w:tr><w:tc><w:tcPr><w:tcW w:w="3400" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/></w:tcPr><w:p>${runsXml('Attachment / مرفق',isEn,'667788',false)}</w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="5600" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/></w:tcPr><w:p>${drawXml(pic.rid,pic.cx,pic.cy,pic.id)}</w:p></w:tc></w:tr>`}}bodyXml+='</w:tbl><w:p/>';
 }
 if(vq){const qCv=document.createElement('canvas'),mods=qrMake(vq.url),m=8,sz=mods.length*m;qCv.width=sz;qCv.height=sz;const qx=qCv.getContext('2d');qx.fillStyle='#fff';qx.fillRect(0,0,sz,sz);qx.fillStyle='#000';mods.forEach((r,j)=>r.forEach((d,i)=>{if(d)qx.fillRect(i*m,j*m,m,m)}));const qPic=await addPic(qCv.toDataURL('image/png'),150,150),bCv=document.createElement('canvas');drawBarcodeToCanvas(bCv,vq.no);const bPic=await addPic(bCv.toDataURL('image/png'),260,80);bodyXml+=`<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F2F8FC"/></w:pPr>${runsXml(isEn?'Verification QR & Barcode':'رمز التحقق QR والباركود',isEn,'0B2A44',true)}</w:p><w:p>${runsXml(vq.lbl+' | ID: '+vq.no+' | FP: '+vq.fp+'\n',isEn,'445566',false)}${qPic?drawXml(qPic.rid,qPic.cx,qPic.cy,qPic.id):''}${bPic?drawXml(bPic.rid,bPic.cx,bPic.cy,bPic.id):''}</w:p><w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:pPr>${runsXml(isEn?'Management Comments / Review Notes: ':'تعليقات وملاحظات الإدارة: ',isEn,'0B3A5C',true)}</w:p><w:p/>`}
 bodyXml+=`<w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:rtl/><w:sz w:val="18"/><w:color w:val="667788"/></w:rPr><w:t xml:space="preserve">${xesc("هذه الأداة صممت لقسم الأمن SOS / تصميم Ahmed Abu Jami — saftey and security officer - SOS children's villages")}</w:t></w:r></w:p>`;
 const docXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${bodyXml}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>`,relsXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${media.map(m=>`<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.target}"/>`).join('')}</Relationships>`,rootRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,exts=[...new Set(media.map(m=>m.ext))],ctXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${exts.map(x=>`<Default Extension="${x}" ContentType="image/${x==='jpg'?'jpeg':x}"/>`).join('')}</Types>`;
 return makeZip([{name:'[Content_Types].xml',data:ctXml},{name:'_rels/.rels',data:rootRels},{name:'word/document.xml',data:docXml},{name:'word/_rels/document.xml.rels',data:relsXml},...media.map(m=>({name:'word/'+m.target,data:m.bytes}))]);
}

async function queueArchive(targetType,obj,tag,sendEmail,customPdfBlob,customDocxBlob,isEn){
 if(TRAIN||!TOKEN)return;
 try{
  const refId=targetType==='insp'?obj.id:obj.no,month=targetType==='insp'?fD(obj.arr||now()).slice(0,7):String(obj.date||fD(now())).slice(0,7),files=[],suffix=isEn?'-EN':'-'+tag;
  const pdfBlob=customPdfBlob||(targetType==='insp'?await ipdfAR(obj):await repPDF_AR(obj));
  files.push({key:'pdf_'+tag,name:refId+suffix+'.pdf',mime:'application/pdf',b64:await b64(pdfBlob),keep:tag==='ORIGINAL',attachEmail:!!sendEmail,sendTg:true});
  const docxBlob=customDocxBlob||(targetType==='insp'?await buildDocx(isecsAR(obj),'تقرير جولة تفتيشية','Surprise Inspection Report',refId,vqOf(refId,await fpI(obj),tag),false):await buildDocx(secsAR(obj),'تقرير مناوبة حارس','Guard Shift Report',refId,vqOf(refId,await fpR(obj),tag),false));
  files.push({key:'docx_'+tag,name:refId+suffix+'.docx',mime:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',b64:await b64(docxBlob),keep:tag==='ORIGINAL',attachEmail:!!sendEmail,sendTg:false});
  enqFile({action:'archive_upload',target_type:targetType,ref_id:refId,tag,month,files,send_email:!!sendEmail,email_subject:`SOS Guard — ${refId} (${suffix.slice(1)})`,email_body:targetType==='insp'?iWa(obj):waText(obj),tg_caption:`📎 ${refId} (${suffix.slice(1)})`});
 }catch(e){}
}

/* ---------- Report View, Review & Edit ---------- */
function NEXT(r){
 if(r.stage==='at_leader'&&ME.role==='leader')return{mode:'REVIEWED',label:L('✔ اعتماد مراجعة القائد ورفع للمشرف','✔ Approve Leader Review & Forward')};
 if((r.stage==='at_leader'||r.stage==='reviewed'||r.stage==='at_sup')&&ME.role==='supervisor')return{mode:'SUBMITTED',label:L('📨 اعتماد ورفع التقرير للأوفيسر','📨 Approve & Submit to Officer')};
 return null;
}

V.rep=async no=>{
 const r=await dbGet(K('r:'+no));if(!r)return go('home');
 const nx=NEXT(r),off=ME.role==='officer',canCmp=off||(ME.role==='supervisor'&&hp('edit')),links=r.drive_links||{};
 const linkHtml=Object.keys(links).length?`<div class="card"><h4>${L('🗄 روابط Drive','🗄 Drive Links')}</h4>${Object.entries(links).map(([k,u])=>`<div class="rw"><b>${esc(k)}</b><a class="b s k" href="${esc(u)}" target="_blank" rel="noopener">${L('فتح','Open')}</a></div>`).join('')}</div>`:'';
 let h=BK()+`<h3>${L('تقرير','Report')} ${esc(no)}</h3><div class="card c"><span class="pill">${stgLbl(r.stage)}</span>${r.en_review?' <span class="pill ok">EN Approved ✔</span>':''}</div>`+(LANG==='en'?secsEN(r):secsAR(r)).map(secHTML).join('');
 if(r.en_review&&LANG!=='en')h+=`<div class="card" style="border-color:var(--g)"><h4>🇬🇧 النسخة الإنجليزية المعتمدة</h4>`+secsEN(r).map(secHTML).join('')+`</div>`;
 h+=linkHtml;
 h+=`<div class="card"><h4>${L('📤 التصدير والمشاركة','📤 Export & Share')}</h4>
  <button class="b big" data-a="exp_pdf_ar" data-v="${esc(no)}">${L('📄 تصدير PDF عربي (QR + باركود)','📄 Arabic PDF (QR + Barcode)')}</button>
  ${(hp('xexp')||TRAIN)?`<button class="b big ok" data-a="exp_docx_ar" data-v="${esc(no)}">${L('📝 تصدير Word عربي (.docx)','📝 Arabic Word (.docx)')}</button>`:''}
  ${(r.en_review||off||TRAIN)?`<div class="grid"><button class="b" data-a="exp_pdf_en" data-v="${esc(no)}">📄 PDF (English)</button><button class="b ok" data-a="exp_docx_en" data-v="${esc(no)}">📝 Word EN (.docx)</button></div>`:''}
  ${!TRAIN?`<div class="grid">${CFG.wa?`<a class="b k" href="${waLink(waText(r))}" target="_blank" rel="noopener">💬 WhatsApp</a>`:''}${CFG.email?`<a class="b k" href="mailto:${esc(CFG.email)}?subject=${encodeURIComponent('Guard Shift Report '+r.no)}&body=${encodeURIComponent(waText(r))}">✉ Email</a>`:''}</div>`:''}
 </div>`;
 if(r.stage==='at_leader'&&ME.role==='leader')h+=`<div class="card"><h4>${L('مراجعة قائد الشفت','Shift Leader Review')}</h4><textarea id="rn" placeholder="${L('ملاحظة قائد الشفت (اختياري)','Leader note (optional)')}"></textarea></div>`;
 if(nx)h+=`<div class="card"><h4>${L('➡ الخطوة التالية','➡ Next Step')}</h4><button class="b big ok" data-a="adv" data-v="${esc(no)}">${nx.label}</button></div>`;
 if(canCmp)h+=`<button class="b big" data-a="cmp" data-v="${esc(no)}">${L('🔍 مقارنة مع الأصل','🔍 Compare with Original')}</button>`;
 if(off||(ME.role==='supervisor'&&hp('edit')))h+=`<button class="b big y" data-a="edit" data-v="${esc(no)}">${L('✏ تعديل التقرير','✏ Edit Report')}</button>`;
 if(off||TRAIN)h+=`<button class="b big" style="border-color:var(--g);color:var(--g)" data-a="enrev" data-v="${esc(no)}">${L('🇬🇧 مراجعة الأوفيسر وإصدار النسخة الإنجليزية','🇬🇧 Officer Review & English Export')}</button>`;
 if(off||TRAIN)h+=`<button class="b s r" data-a="rdel" data-v="${esc(no)}">${L('🗑 حذف التقرير','🗑 Delete Report')}</button>`;
 view(h);
};

ACT.exp_pdf_ar=async no=>{const r=await dbGet(K('r:'+no));if(r){toast(L('جاري التجهيز…','Generating…'));await shareFile(await repPDF_AR(r),no+'.pdf','')}};
ACT.exp_docx_ar=async no=>{const r=await dbGet(K('r:'+no));if(r){toast(L('جاري التجهيز…','Generating…'));await shareFile(await buildDocx(secsAR(r),'تقرير مناوبة حارس','Guard Shift Report',no,vqOf(no,await fpR(r),'Word Report Copy'),false),no+'.docx','')}};
ACT.exp_pdf_en=async no=>{const r=await dbGet(K('r:'+no));if(r){toast(L('جاري التجهيز…','Generating…'));await shareFile(await repPDF_EN(r),no+'-EN.pdf','')}};
ACT.exp_docx_en=async no=>{const r=await dbGet(K('r:'+no));if(r){toast(L('جاري التجهيز…','Generating…'));await shareFile(await buildDocx(secsEN(r),'Guard Shift Report','تقرير مناوبة حارس',no,vqOf(no,await fpR(r),'Officer Approved English Copy'),true),no+'-EN.docx','')}};

ACT.adv=async no=>{
 const r=await dbGet(K('r:'+no));if(!r)return;const nx=NEXT(r);if(!nx)return;
 if(nx.mode==='REVIEWED'){r.rev={by:ME.name,at:now(),note:gv('rn').trim()};r.stage='at_sup';r.log.push({by:ME.name,at:now(),to:'at_sup'});await dbSet(K('r:'+no),r);await sendOrQueue({action:'report_upsert',mode:'REVIEWED',report:r,fp:await fpR(r)});queueArchive('rep',r,'REVIEWED',true)}
 else{r.stage='final';r.log.push({by:ME.name,at:now(),to:'final'});await dbSet(K('r:'+no),r);await sendOrQueue({action:'report_upsert',mode:'SUBMITTED',report:r,fp:await fpR(r)});queueArchive('rep',r,'SUBMITTED',true)}
 toast(L('✔ تم التحديث','✔ Updated'));go('rep',no);
};

V.enrev=async no=>{
 if(ME.role!=='officer'&&!TRAIN)return go('home');const r=await dbGet(K('r:'+no));if(!r)return go('home');
 const prev=r.en_review||{tr:{},officer_remarks:''},tr0=prev.tr||{},c=r.check||dc(),freeFields=[];
 if(c.perim&&c.perim.n)freeFields.push(['def_perim','Perimeter Defect','خلل الأسوار',c.perim.n]);
 if(c.light&&c.light.n)freeFields.push(['def_light','Lighting Defect','خلل الإضاءة',c.light.n]);
 if(c.safety&&c.safety.n)freeFields.push(['def_safety','Safety Defect','خلل السلامة',c.safety.n]);
 (r.inc||[]).forEach((ic,i)=>{if(ic.desc)freeFields.push(['inc_'+i,'Incident #'+(i+1)+' Details','تفاصيل الحادث '+(i+1),ic.desc])});
 if(c.ev&&c.ev.desc)freeFields.push(['ev_desc','Event Description & Action','وصف الحدث والإجراء',c.ev.desc]);
 if(c.hand&&c.hand.to)freeFields.push(['hand_to','Handed Over To','المستلم',c.hand.to]);
 if(c.assist&&c.assist.yes==1){freeFields.push(['as_type','Assistance Type','نوع المساعدة',c.assist.type]);if(c.assist.staff)freeFields.push(['as_staff','Staff / Dept','الموظف/القسم',c.assist.staff]);if(c.assist.det)freeFields.push(['as_det','Assistance Details','تفاصيل المساعدة',c.assist.det])}
 (r.tasks||[]).forEach((tk,i)=>{if(tk.text)freeFields.push(['tk_'+i,'Task #'+(i+1),'مهمة '+(i+1),tk.text])});
 if(c.notes)freeFields.push(['notes','General Notes','ملاحظات عامة',c.notes]);
 if(r.rev&&r.rev.note)freeFields.push(['rev_note','Leader Note','ملاحظة القائد',r.rev.note]);
 (r.amend||[]).forEach((am,i)=>{if(am.reason)freeFields.push(['amd_'+i,'Amendment #'+(i+1)+' Reason','سبب تعديل المشرف '+(i+1),am.reason])});
 const fieldsHtml=freeFields.length?freeFields.map(([k,enLbl,arLbl,arVal])=>`<div class="tr-box"><span class="hint-tag">⚠ Hint: ${L('ترجم النص العربي الباهت أدناه للإنجليزية','Translate faded Arabic text to English')} (${esc(L(arLbl,enLbl))})</span><div class="faded-ar">${esc(arVal)}</div><label>${esc(enLbl)}</label><input dir="ltr" data-tr="${esc(k)}" value="${esc(tr0[k]||'')}" placeholder="Type English translation..."></div>`).join(''):`<p class="mut">${L('لا توجد نصوص حرة عربية — كافة البنود مترجمة تلقائياً.','No free Arabic text — all standard fields auto-translated.')}</p>`;
 view(`<button class="b s k" data-a="rep" data-v="${esc(no)}">${L('← رجوع','← Back')}</button><h3>${L('🇬🇧 مراجعة الأوفيسر والنسخة الإنجليزية','🇬🇧 Officer Review & English Export')} — ${esc(no)}</h3>${fieldsHtml}<div class="card"><h4>${L('ملاحظات الأوفيسر','Officer Remarks')}</h4><textarea id="off_rem" dir="ltr" placeholder="Write official Officer remarks...">${esc(prev.officer_remarks||'')}</textarea></div><button class="b big ok" data-a="enrev_save" data-v="${esc(no)}">${L('✔ اعتماد وإصدار PDF + Word الإنجليزي','✔ Approve & Export English PDF + Word')}</button>`);
};

ACT.enrev_save=async no=>{
 const r=await dbGet(K('r:'+no));if(!r)return;
 const trOut={};$$('[data-tr]').forEach(inp=>{const v=inp.value.trim();if(v)trOut[inp.dataset.tr]=v});
 r.en_review={by:ME.name,at:now(),tr:trOut,officer_remarks:gv('off_rem').trim()};r.stage='final';
 await dbSet(K('r:'+no),r);const fp=await fpR(r);
 await sendOrQueue({action:'report_upsert',mode:'EN_FINAL',report:r,en_review:r.en_review,fp});
 if(!TRAIN){toast(L('جاري إنشاء وأرشفة النسخة الإنجليزية…','Generating & archiving English copy…'));await queueArchive('rep',r,'EN_FINAL',true,await repPDF_EN(r),await buildDocx(secsEN(r),'Guard Shift Report','تقرير مناوبة حارس',no,vqOf(no,fp,'Officer Approved English Copy'),true),true)}
 toast(L('✔ تم اعتماد النسخة الإنجليزية','✔ English version approved'));go('rep',no);
};

V.cmp=async no=>{
 const r=await dbGet(K('r:'+no));if(!r)return go('home');
 const orig=r.orig_data,back=`<button class="b s k" data-a="rep" data-v="${esc(no)}">${L('← رجوع','← Back')}</button>`;
 if(!orig||!orig.check)return view(back+`<h3>${L('🔍 مقارنة مع الأصل','🔍 Compare with Original')}</h3><p class="mut c">${L('لا توجد نسخة أصلية محفوظة.','No original copy stored.')}</p>`);
 const A=flat(orig.check),B=flat(r.check),ks=[...new Set([...Object.keys(A),...Object.keys(B)])],g=v=>v==null?'':String(v),rows=ks.map(k=>({k,a:g(A[k]),b:g(B[k])})),ch=rows.filter(x=>x.a!==x.b);
 const gr='display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:6px;padding:6px;border-bottom:1px solid #1d4a63;',line=(x,d)=>`<div style="${gr}${d?'background:rgba(255,196,0,.13)':''}"><b>${esc(LB[x.k]?L(LB[x.k][0],LB[x.k][1]):x.k)}</b><span class="${d?'r':''}">${esc(sv(x.k,x.a))}</span><span class="${d?'g':''}">${esc(sv(x.k,x.b))}</span></div>`,hd=`<div style="${gr}font-weight:bold"><span>${L('البند','Field')}</span><span>${L('الأصل','Original')}</span><span>${L('الحالي','Current')}</span></div>`;
 view(back+`<h3>${L('🔍 مقارنة مع الأصل','🔍 Compare with Original')} — ${esc(no)}</h3><div class="card"><h4>${L('الفروقات','Differences')} (${ch.length})</h4>${ch.length?hd+ch.map(x=>line(x,1)).join(''):`<p class="mut">${L('مطابق للأصل','Identical to original')}</p>`}</div><details class="card"><summary>${L('عرض جميع البنود','Show all fields')}</summary>${hd}${rows.map(x=>line(x,x.a!==x.b)).join('')}</details>`);
};

ACT.rdel=async no=>{if(!confirm(L('حذف التقرير نهائياً؟','Delete report permanently?')))return;await dbDel(K('r:'+no));await sendOrQueue({action:'report_delete',no});toast(L('تم الحذف','Deleted'));go('home')};

V.edit=async no=>{PH={};const r=await dbGet(K('r:'+no));if(!r)return;
 view(`<button class="b s k" data-a="rep" data-v="${esc(no)}">${L('✖ إلغاء','✖ Cancel')}</button><h3>${L('✏ تعديل','✏ Edit')} ${esc(no)}</h3>`+checkForm(r.check,1)+(r.rev?`<div class="card"><label>${L('ملاحظة القائد','Leader Note')}</label><textarea id="ln">${esc(r.rev.note)}</textarea></div>`:'')+(ME.role==='supervisor'?`<div class="card"><label>${L('سبب التعديل (إلزامي)','Amendment Reason (Required)')}</label><textarea id="rs"></textarea></div>`:`<p class="mut c">${L('تعديل أوفيسر','Officer Edit')}</p>`)+`<button class="b big ok" data-a="esave" data-v="${esc(no)}">${L('حفظ','Save')}</button>`)};

ACT.esave=async no=>{
 const r=await dbGet(K('r:'+no)),rs=gv('rs').trim();if(ME.role==='supervisor'&&!rs)return toast(L('سبب التعديل إلزامي','Reason is required'));
 const nc=readCheck(r.check);if(!nc)return;if(!r.orig_data)r.orig_data=cl(r);
 const ln=r.rev?gv('ln'):null,A=flat(r.check),B=flat(nc),ch=[];
 for(const k in B)if(String(A[k]==null?'':A[k])!==String(B[k]))ch.push({k,f:A[k]==null?'':A[k],t:B[k]});
 if(r.rev&&ln!==r.rev.note)ch.push({k:'rev.note',f:r.rev.note,t:ln});
 if(!ch.length&&nc.ev.photo===r.check.ev.photo)return toast(L('لا توجد تغييرات','No changes'));
 if(ME.role==='supervisor'){r.amend=r.amend||[];r.amend.push({by:ME.name,at:now(),reason:rs,ch})}
 r.check=nc;r.status=nc.status;if(ln!==null)r.rev.note=ln;await dbSet(K('r:'+no),r);
 await sendOrQueue({action:'report_upsert',mode:'AMENDED',report:r,reason:rs,diff_text:ch.map(chTxt).join('\n'),fp:await fpR(r)});
 if(ME.role==='supervisor')queueArchive('rep',r,'AMENDED',true);
 toast(L('✔ تم الحفظ','✔ Saved'));go('rep',no);
};

/* ---------- Inspections ---------- */
V.insp=()=>{if(!hp('insp')&&!TRAIN)return go('home');const d=new Date(),dtl=fD(d)+'T'+fT(d);
 view(BK()+`<div class="card"><h3>${L('🔍 جولة تفتيشية مفاجئة','🔍 Spot Inspection')}</h3><label>${L('المشرف القائم بالجولة','Inspector')}</label><input value="${esc(ME.name)}" readonly><label>${L('التاريخ والوقت','Date & Time')}</label><input id="idt" type="datetime-local" value="${dtl}"><label>${L('الموقع','Site')}</label><select id="ist">${CFG.sites.map((s,i)=>`<option value="${i}">${esc(siteLbl(s))}</option>`).join('')}</select><label>${L('الحارس / القائد المناوب','On-Duty Guard / Leader')}</label><select id="ipr">${USERS.filter(u=>u.role==='guard'||u.role==='leader').map(u=>`<option value="${u.id}">${esc(u.name)} (${rl(u.role)})</option>`).join('')}</select><button class="b big" data-a="istart">${L('▶ بدء التفتيش','▶ Start Inspection')}</button></div>`)};

ACT.istart=()=>{const t=now(),u=user(gv('ipr')),d=new Date(t);INS={kind:'insp',id:`${TRAIN?'TI':'IN'}-${fD(t).replace(/-/g,'')}-${p2(d.getHours())}${p2(d.getMinutes())}-${ME.id}`,by:ME.name,byId:ME.id,arr:t,dt:new Date(gv('idt')).getTime()||t,site:CFG.sites[+gv('ist')]||CFG.sites[0],who:u?u.id:'',whoName:u?u.name:'',whoRole:u?u.role:'guard'};go('insp2')};

V.insp2=()=>{PH={};const A=INS,item=([k,a,e,qa,qe])=>`<div class="card"><b>${L(a,e)}</b><p class="q">${L(qa,qe)}</p>${seg('i_'+k,'',[[1,L('نعم','Yes'),'g'],[0,L('لا','No'),'r']])}</div>`;
 view(`<button class="b s k" data-a="home">${L('✖ إلغاء','✖ Cancel')}</button><h3>🔍 ${esc(A.whoName)} — ${esc(siteLbl(A.site))}</h3><small>${L('وصول: ','Arrival: ')}${fDT(A.arr)}</small>
 <div class="card"><b>${L('حالة اليقظة','Alertness Status')}</b>${seg('ial','',Object.entries(AL).map(([k,v])=>[k,L(v[0],v[1]),k]))}</div>`
 +IC.map(item).join('')+(A.whoRole==='leader'?`<h4>${L('تقييم قائد الفريق','Leader Assessment')}</h4>`+IL.map(item).join(''):'')
 +`<div class="card"><b>${L('التقييم العام','Overall Rating')}</b>${seg('iov','',Object.entries(OV).map(([k,v])=>[k,L(v[0],v[1]),v[2]]))}</div>
 <div class="card"><label>${L('ملاحظات فورية','Immediate Corrective Action')}</label><textarea id="icn"></textarea><label>${L('صورة (اختياري)','Photo (Optional)')}</label><input type="file" accept="image/*" capture="environment" data-ph="insp"><div id="pv_insp"></div></div>
 <div class="card"><label>${L('توقيع بالإصبع (اختياري)','Signature (Optional)')}</label><canvas id="sig" width="600" height="220"></canvas><button class="b s k" data-a="sclr">${L('مسح','Clear')}</button></div>
 <button class="b big ok" data-a="ifin">${L('✔ حفظ التفتيش','✔ Save Inspection')}</button>`);sigInit()};

function sigInit(){const c=$('#sig'),x=c.getContext('2d');let d=0;x.lineWidth=3;x.lineCap='round';x.strokeStyle='#000';const p=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};c.onpointerdown=e=>{d=1;c.hasInk=1;const[a,b]=p(e);x.beginPath();x.moveTo(a,b);c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!d)return;const[a,b]=p(e);x.lineTo(a,b);x.stroke()};c.onpointerup=()=>d=0}
ACT.sclr=()=>{const c=$('#sig');c.getContext('2d').clearRect(0,0,c.width,c.height);c.hasInk=0};

ACT.ifin=async()=>{const A=INS,al=rv('ial'),ov=rv('iov');if(!al||!ov)return toast(L('أكمل اليقظة والتقييم','Complete alertness & rating'));
 const lead=A.whoRole==='leader',ans={};for(const x of IC.concat(lead?IL:[])){const v=rv('i_'+x[0]);if(v==='')return toast(L('أجب: ','Answer: ')+L(x[1],x[2]));ans[x[0]]=+v}
 const sg=$('#sig'),rec={...A,al,ans,lead,ov,note:gv('icn').trim(),photo:PH.insp||'',sig:sg.hasInk?sg.toDataURL('image/png'):'',en_review:null,drive_links:{}};
 await dbSet(K('i:'+rec.id),rec);INS=null;
 enqFast({action:'inspection_save',inspection:rec,fp:await fpI(rec)});queueArchive('insp',rec,'INSPECTION',true);
 toast(L('✔ تم حفظ التفتيش','✔ Saved'));go('ins',rec.id)};

function isecsAR(i){const yn=(k,L0)=>{const a=L0.find(x=>x[0]===k);return[a[1],a[2],i.ans[k]==1?'نعم · Yes':'لا · No',i.ans[k]==1?'g':'r']},al=AL[i.al]||['—','—'],ov=OV[i.ov]||['—','—',''],S=[];
 S.push({t:['بيانات التفتيش','Inspection Metadata'],r:[['المشرف','Inspector',i.by],['وقت الوصول','Arrival',fDT(i.arr)],['تاريخ التفتيش','Date/Time',fDT(i.dt)],['الموقع','Site',i.site.replace('|',' · ')],['المفتَّش','On Duty',i.whoName+' — '+(ROLES[i.whoRole]?ROLES[i.whoRole][0]:i.whoRole)]]});
 S.push({t:['اليقظة والانضباط','Alertness'],r:[['اليقظة','Alertness',al[0]+' · '+al[1],i.al],yn('pos',IC),yn('chal',IC)]});
 S.push({t:['المظهر والجاهزية','Readiness'],r:[yn('uni',IC),yn('gear',IC)]});
 S.push({t:['الالتزام بالإجراءات','Compliance'],r:[yn('log',IC),yn('acc',IC)]});
 if(i.lead)S.push({t:['تقييم القائد','Leader Assessment'],r:[yn('sup',IL),yn('sit',IL)]});
 S.push({t:['النتائج','Findings'],r:[['التقييم العام','Overall',ov[0]+' · '+ov[1],ov[2]],['ملاحظات فورية','Action',i.note,'',i.photo],...(i.sig?[['التوقيع','Signature','تم التوقيع · Signed','g',i.sig]]:[])]});
 if(i.en_review&&i.en_review.officer_remarks)S.push({t:['ملاحظات الأوفيسر','Officer Remarks'],r:[['الأوفيسر','Officer',i.en_review.by||'Officer'],['الملاحظات','Remarks',i.en_review.officer_remarks]]});
 return S}

function isecsEN(i){
 const en=i.en_review||{},trMap=en.tr||{},tf=(k,v,bc='')=>{if(!v)return['—',bc];const t=trMap[k]&&String(trMap[k]).trim();if(t)return[t,bc];return hasAr(v)?['[Translate to EN / يحتاج ترجمة]: '+v,'f']:[v,bc]};
 const yn=(k,L0)=>{const a=L0.find(x=>x[0]===k);return[a[2],a[1],i.ans[k]==1?'Yes':'No',i.ans[k]==1?'g':'r']},al=AL[i.al]||['—','—'],ov=OV[i.ov]||['—','—',''],sp=String(i.site||'').split('|'),S=[];
 S.push({t:['Inspection Metadata','بيانات التفتيش'],r:[['Inspector','المشرف',i.by],['Arrival Time','وقت الوصول',fDT(i.arr)],['Inspection Time','وقت التفتيش',fDT(i.dt)],['Site / Post','الموقع',sp[1]||sp[0]],['On-Duty Personnel','المفتَّش',i.whoName+' ('+(ROLES[i.whoRole]?ROLES[i.whoRole][1]:i.whoRole)+')']]});
 S.push({t:['Alertness & Conduct','اليقظة والانضباط'],r:[['Alertness','اليقظة',al[1],i.al],yn('pos',IC),yn('chal',IC)]});
 S.push({t:['Appearance & Readiness','المظهر والجاهزية'],r:[yn('uni',IC),yn('gear',IC)]});
 S.push({t:['SOP Compliance','الالتزام بالإجراءات'],r:[yn('log',IC),yn('acc',IC)]});
 if(i.lead)S.push({t:['Shift Leader Assessment','تقييم القائد'],r:[yn('sup',IL),yn('sit',IL)]});
 const[nTxt,nCol]=i.note?tf('note',i.note,''):['—',''];
 S.push({t:['Findings & Corrective Actions','النتائج'],r:[['Overall Rating','التقييم العام',ov[1],ov[2]],['Immediate Corrective Action','ملاحظات فورية',nTxt,nCol,i.photo],...(i.sig?[['Guard Acknowledgement','التوقيع','Signed','g',i.sig]]:[])]});
 if(en.officer_remarks)S.push({t:['Officer Remarks','ملاحظات الأوفيسر'],r:[['Officer','الأوفيسر',en.by||'Officer'],['Remarks','ملاحظات',en.officer_remarks]]});
 return S;
}

const ipdfAR=async i=>mkPDF(isecsAR(i),'تقرير جولة تفتيشية','Surprise Inspection Report',i.id,{g:'#00b86b',y:'#ffc400',r:'#e0102f'}[(OV[i.ov]||['','','g'])[2]],vqOf(i.id,await fpI(i),'Registered Inspection'),false);
const ipdfEN=async i=>mkPDF(isecsEN(i),'Surprise Inspection Report','تقرير جولة تفتيشية',i.id,{g:'#00b86b',y:'#ffc400',r:'#e0102f'}[(OV[i.ov]||['','','g'])[2]],vqOf(i.id,await fpI(i),'Officer Approved English Inspection'),true);
const iWa=i=>['🔍 SOS PALESTINE - SPOT INSPECTION','Inspector: '+i.by,'Arrival: '+fDT(i.arr),'Post: '+i.site.replace('|',' / '),'On duty: '+i.whoName,'Alertness: '+(AL[i.al]?AL[i.al][1]:i.al),'Overall: '+(OV[i.ov]?OV[i.ov][1]:i.ov),i.note?'Note: '+i.note:'','No: '+i.id].filter(Boolean).join('\n');

V.ins=async id=>{const i=await dbGet(K('i:'+id));if(!i)return go('home');
 const off=ME.role==='officer',links=i.drive_links||{},linkHtml=Object.keys(links).length?`<div class="card"><h4>${L('🗄 روابط Drive','🗄 Drive Links')}</h4>${Object.entries(links).map(([k,u])=>`<div class="rw"><b>${esc(k)}</b><a class="b s k" href="${esc(u)}" target="_blank" rel="noopener">${L('فتح','Open')}</a></div>`).join('')}</div>`:'';
 view(BK()+`<h3>${L('تفتيش','Inspection')} ${esc(id)} ${i.en_review?'<span class="pill ok">EN ✔</span>':''}</h3>`+(LANG==='en'?isecsEN(i):isecsAR(i)).map(secHTML).join('')+linkHtml+
 `<div class="card"><h4>${L('📤 التصدير','📤 Export')}</h4><button class="b big" data-a="exp_ipdf" data-v="${esc(id)}">${L('📄 PDF عربي','📄 Arabic PDF')}</button><button class="b big ok" data-a="exp_idocx" data-v="${esc(id)}">${L('📝 Word عربي (.docx)','📝 Arabic Word (.docx)')}</button>${(i.en_review||off||TRAIN)?`<div class="grid"><button class="b" data-a="exp_ipdf_en" data-v="${esc(id)}">📄 PDF (English)</button><button class="b ok" data-a="exp_idocx_en" data-v="${esc(id)}">📝 Word EN (.docx)</button></div>`:''}</div>`+
 ((off||TRAIN)?`<button class="b big" style="border-color:var(--g);color:var(--g)" data-a="inenrev" data-v="${esc(id)}">${L('🇬🇧 مراجعة الأوفيسر والنسخة الإنجليزية للتفتيش','🇬🇧 Officer Review & English Export')}</button>`:''))};

ACT.exp_ipdf=async id=>{const i=await dbGet(K('i:'+id));if(i)await shareFile(await ipdfAR(i),id+'.pdf','')};
ACT.exp_idocx=async id=>{const i=await dbGet(K('i:'+id));if(i)await shareFile(await buildDocx(isecsAR(i),'تقرير جولة تفتيشية','Surprise Inspection Report',id,vqOf(id,await fpI(i),'Inspection Copy'),false),id+'.docx','')};
ACT.exp_ipdf_en=async id=>{const i=await dbGet(K('i:'+id));if(i)await shareFile(await ipdfEN(i),id+'-EN.pdf','')};
ACT.exp_idocx_en=async id=>{const i=await dbGet(K('i:'+id));if(i)await shareFile(await buildDocx(isecsEN(i),'Surprise Inspection Report','تقرير جولة تفتيشية',id,vqOf(id,await fpI(i),'Officer Approved English Inspection'),true),id+'-EN.docx','')};

V.inenrev=async id=>{
 if(ME.role!=='officer'&&!TRAIN)return go('home');const i=await dbGet(K('i:'+id));if(!i)return go('home');
 const prev=i.en_review||{tr:{},officer_remarks:''},tr0=prev.tr||{};
 const noteBox=i.note?`<div class="tr-box"><span class="hint-tag">⚠ Hint: ${L('ترجم ملاحظات التفتيش الباهتة للإنجليزية','Translate faded note to English')}</span><div class="faded-ar">${esc(i.note)}</div><label>Immediate Corrective Action (EN)</label><input dir="ltr" data-tr="note" value="${esc(tr0.note||'')}" placeholder="Type English translation..."></div>`:`<p class="mut">${L('لا توجد ملاحظات نصية حرة.','No free-text notes.')}</p>`;
 view(`<button class="b s k" data-a="ins" data-v="${esc(id)}">${L('← رجوع','← Back')}</button><h3>${L('🇬🇧 مراجعة الأوفيسر لتقرير التفتيش','🇬🇧 Officer Inspection Review')} — ${esc(id)}</h3>${noteBox}<div class="card"><h4>${L('ملاحظات الأوفيسر','Officer Remarks')}</h4><textarea id="off_irem" dir="ltr" placeholder="Write Officer remarks...">${esc(prev.officer_remarks||'')}</textarea></div><button class="b big ok" data-a="inenrev_save" data-v="${esc(id)}">${L('✔ اعتماد وإصدار النسخة الإنجليزية','✔ Approve & Export English Copy')}</button>`);
};

ACT.inenrev_save=async id=>{
 const i=await dbGet(K('i:'+id));if(!i)return;
 const trOut={};$$('[data-tr]').forEach(inp=>{const v=inp.value.trim();if(v)trOut[inp.dataset.tr]=v});
 i.en_review={by:ME.name,at:now(),tr:trOut,officer_remarks:gv('off_irem').trim()};await dbSet(K('i:'+id),i);
 const fp=await fpI(i);await sendOrQueue({action:'inspection_en_review',id,en_review:i.en_review,fp});
 if(!TRAIN){toast(L('جاري أرشفة النسخة الإنجليزية…','Archiving English copy…'));await queueArchive('insp',i,'INSP_EN_FINAL',true,await ipdfEN(i),await buildDocx(isecsEN(i),'Surprise Inspection Report','تقرير جولة تفتيشية',id,vqOf(id,fp,'Officer Approved English Inspection'),true),true)}
 toast(L('✔ تم الاعتماد','✔ Approved'));go('ins',id);
};

V.inl=async()=>{if(!hp('insp')&&!TRAIN)return go('home');const l=(await dbAll(K('i:'))).map(x=>x.val).sort((a,b)=>(b.arr||0)-(a.arr||0));
 view(BK()+`<h3>${L('📋 سجل التفتيش','📋 Inspections Log')}</h3>`+(l.length?l.map(i=>`<div class="card li" data-a="ins" data-v="${esc(i.id)}"><b>${esc(i.whoName)}</b> <span class="${(OV[i.ov]||['','',''])[2]}">${OV[i.ov]?L(OV[i.ov][0],OV[i.ov][1]):i.ov}</span>${i.en_review?' <span class="pill ok">EN ✔</span>':''}<small>${fDT(i.arr)} · ${esc(siteLbl(i.site))} · ${esc(i.by)}</small></div>`).join(''):`<p class="mut c">${L('لا توجد تفتيشات','No inspections yet')}</p>`))};

/* ---------- Periodic Reports & Stats ---------- */
function periodRange(){const td=fD(now());if(SP==='7')return{from:fD(now()-6*864e5),to:td,lbl:L('أسبوعي (7 أيام)','Weekly (7 Days)')};if(SP==='30')return{from:fD(now()-29*864e5),to:td,lbl:L('شهري (30 يوماً)','Monthly (30 Days)')};if(SP==='m')return{from:td.slice(0,8)+'01',to:td,lbl:L('الشهر الحالي ','Current Month ')+'('+td.slice(0,7)+')'};if(SP==='c')return{from:SP_FROM||td.slice(0,8)+'01',to:SP_TO||td,lbl:(SP_FROM||'-')+' → '+(SP_TO||td)};return{from:'',to:'',lbl:L('كل الفترات','All Time')}}
async function collectPeriod(){
 const rg=periodRange(),R=(await dbAll(K('r:'))).map(x=>x.val).filter(r=>(!rg.from||r.date>=rg.from)&&(!rg.to||r.date<=rg.to)).sort((a,b)=>(b.start||0)-(a.start||0)),I=(await dbAll(K('i:'))).map(x=>x.val).filter(i=>{const d=fD(i.arr||0);return(!rg.from||d>=rg.from)&&(!rg.to||d<=rg.to)});
 const per={};let rounds=0,late=0,inc=0,redInc=0;
 R.forEach(r=>{const l=(r.rounds||[]).filter(o=>o.late>2).length,ri=(r.inc||[]).filter(x=>x.sev==='r').length;rounds+=(r.rounds||[]).length;late+=l;inc+=(r.inc||[]).length;redInc+=ri;const p=per[r.uid]=per[r.uid]||{n:r.uname,rep:0,rd:0,late:0,inc:0,red:0};p.rep++;p.rd+=(r.rounds||[]).length;p.late+=l;p.inc+=(r.inc||[]).length;if(((r.check&&r.check.status)||r.status)==='r')p.red++});
 return{rg,R,I,per:Object.values(per).sort((a,b)=>b.rep-a.rep),rounds,late,onTime:rounds?Math.round((rounds-late)*100/rounds):100,inc,redInc,avgOv:I.length?(I.reduce((a,x)=>a+(+x.ov||0),0)/I.length).toFixed(2):'—'};
}
ACT.sp=v=>{SP=v;V.stats()};ACT.sp_apply=()=>{SP='c';SP_FROM=gv('spf');SP_TO=gv('spt');V.stats()};

V.stats=async()=>{
 if(!hp('stats'))return go('home');const D=await collectPeriod(),n=s=>D.R.filter(r=>((r.check&&r.check.status)||r.status)===s).length;
 view(BK()+`<h3>${L('📊 التقارير الدورية والإحصائيات','📊 Periodic Reports & Stats')}</h3>
 <div class="grid">${[['7',L('أسبوعي (7 أيام)','Weekly (7d)')],['30',L('شهري (30 يوماً)','Monthly (30d)')],['m',L('الشهر الحالي','Current Month')],['0',L('الكل','All Time')]].map(([v,t])=>`<button class="b ${SP===v?'ok':'k'}" data-a="sp" data-v="${v}">${t}</button>`).join('')}</div>
 <div class="card"><div class="flt"><input type="date" id="spf" value="${esc(SP_FROM||D.rg.from)}"><input type="date" id="spt" value="${esc(SP_TO||D.rg.to)}"></div><button class="b s k" data-a="sp_apply">${L('تطبيق فترة مخصصة','Apply Custom Range')}</button><small style="margin-top:4px">${esc(D.rg.lbl)}</small></div>
 <div class="kpi"><div class="card"><div class="num">${D.R.length}</div><small>${L('تقارير المناوبات','Shift Reports')}</small></div><div class="card"><div class="num g">${D.onTime}%</div><small>${L('الالتزام بالجولات','On-Time Rounds')}</small></div><div class="card"><div class="num">${D.rounds}</div><small>${L('الجولات (متأخرة: ','Rounds (Late: ')}${D.late})</small></div><div class="card"><div class="num ${D.redInc?'r':D.inc?'y':'g'}">${D.inc}</div><small>${L('الحوادث (طارئة: ','Incidents (Red: ')}${D.redInc})</small></div></div>
 <div class="card"><h4>${L('الوضع الأمني','Security Status')}</h4><div class="rw"><span>🟢 ${L('عادي','Normal')}</span><b>${n('n')}</b></div><div class="rw"><span>🟡 ${L('تنبيه','Observation')}</span><b>${n('y')}</b></div><div class="rw"><span>🔴 ${L('طارئ','Emergency')}</span><b>${n('r')}</b></div></div>
 <div class="card"><h4>${L('أداء الطاقم','Guard Performance')}</h4>${D.per.length?D.per.map(p=>`<div class="rw"><b>${esc(p.n)}</b><span>${L('شفتات','Shifts')} ${p.rep} · ${L('جولات','Rounds')} ${p.rd} · ${L('متأخرة','Late')} ${p.late} · ${L('حوادث','Inc')} ${p.inc}</span></div>`).join(''):`<p class="mut">${L('لا بيانات','No data')}</p>`}</div>
 <div class="card"><h4>${L('الجولات التفتيشية','Spot Inspections')} (${D.I.length} · ${L('المتوسط','Avg')}: ${D.avgOv}/4)</h4>${[4,3,2,1].map(k=>`<div class="rw"><span class="${OV[k][2]}">${L(OV[k][0],OV[k][1])}</span><b>${D.I.filter(i=>+i.ov===k).length}</b></div>`).join('')}</div>
 <div class="card"><h4>${L('📤 تصدير التقرير الدوري المجمّع','📤 Export Periodic Summary')}</h4><div class="grid"><button class="b ok" data-a="sum_pdf">${L('📄 تصدير PDF مجمّع','📄 Summary PDF')}</button><button class="b" data-a="sum_csv">${L('📊 تصدير Excel (CSV)','📊 Excel (CSV)')}</button></div></div>`);
};

ACT.sum_pdf=async()=>{const D=await collectPeriod(),n=s=>D.R.filter(r=>((r.check&&r.check.status)||r.status)===s).length,no='SUM-'+fD(now()).replace(/-/g,'');toast(L('جاري التجهيز…','Generating…'));const S=[{t:['Period Summary','ملخص الفترة'],r:[['Period','الفترة',D.rg.lbl],['Shift Reports','تقارير المناوبات',String(D.R.length)],['Total Rounds','الجولات',D.rounds+' (On-time: '+D.onTime+'% · Late: '+D.late+')',D.late?'y':'g'],['Total Incidents','الحوادث',D.inc+' (Emergency: '+D.redInc+')',D.redInc?'r':D.inc?'y':'g'],['Status','الوضع الأمني','Normal: '+n('n')+' | Obs: '+n('y')+' | Red: '+n('r')],['Inspections','التفتيشات',D.I.length+' (Avg: '+D.avgOv+'/4)']]},{t:['Guard Performance','أداء الحراس'],r:D.per.length?D.per.map(p=>[p.n,'Guard','Shifts: '+p.rep+' | Rounds: '+p.rd+' | Late: '+p.late+' | Inc: '+p.inc]):[['—','','No records']]}];const fp=(await sha(JSON.stringify([no,D.rg,D.R.length,D.rounds,D.inc]))).slice(0,16);await shareFile(await mkPDF(S,L('التقرير الأمني الدوري','Periodic Security Summary'),L('Periodic Security Summary','التقرير الأمني الدوري'),no,'#009edb',vqOf(no,fp,'Periodic Summary'),LANG==='en'),no+'.pdf','')};
ACT.sum_csv=async()=>{const D=await collectPeriod(),q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"',rows=[['Report No','Date','Guard','Role','Site','Shift','Stage','Status','Rounds','Late','Incidents','EN Approved'].map(q).join(',')];D.R.forEach(r=>rows.push([r.no,r.date,r.uname,r.role,r.post,r.sh,r.stage,(r.check&&r.check.status)||r.status,(r.rounds||[]).length,(r.rounds||[]).filter(o=>o.late>2).length,(r.inc||[]).length,r.en_review?'Yes':'No'].map(q).join(',')));await shareFile(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'}),'SOS-Summary-'+fD(now())+'.csv','')};

/* ---------- Roster, Tasks, Broadcasts & Timing ---------- */
const asgList=()=>USERS.filter(u=>u.role!=='officer'&&(ME.role==='officer'||u.role==='guard'||u.role==='leader'));
V.asg=()=>{
 const A=hp('assign'),T0=hp('time');if(!A&&!T0)return go('home');
 const L0=asgList(),m=shr('M'),e=shr('E'),hi=(id,v)=>`<input id="${id}" type="number" inputmode="numeric" min="0" max="24" value="${v}">`;
 const PO=Object.entries(POSTS).map(([k,v])=>[k,L(v.ar,v.en)]),SO=Object.entries(SH).map(([k,v])=>[k,L(v.ar,v.en)]);
 let h=BK()+`<h3>${L('🗂 التوزيع والمهام والتوقيت','🗂 Roster, Tasks & Timing')}</h3>`;
 if(T0)h+=`<div class="card"><h4>${L('⏱ التوقيت','⏱ Shift Timing')}</h4><label>${L('مدة الجولة (دقيقة)','Round Interval (min)')}</label><input id="trd" type="number" value="${CFG.round||45}"><label>${L('سماح التأخير (دقيقة)','Grace Period (min)')}</label><input id="tgr" type="number" value="${CFG.grace||15}"><label>${L('الصباحي (من / إلى)','Morning Shift (From / To)')}</label><div class="grid">${hi('tm1',m[0])}${hi('tm2',m[1])}</div><label>${L('المسائي (من / إلى)','Evening Shift (From / To)')}</label><div class="grid">${hi('te1',e[0])}${hi('te2',e[1])}</div><button class="b ok" data-a="tsave">${L('💾 حفظ التوقيت','💾 Save Timing')}</button></div>`;
 if(A){
  h+=`<div class="card"><h4>${L('توزيع الأفراد','Personnel Roster')}</h4>${L0.map(u=>`<div class="card"><b>${esc(u.name)}<small>${rl(u.role)} · ${u.id}</small></b><div class="grid">${sel('ap_'+u.id,PO,u.post)}${sel('as_'+u.id,SO,u.sh)}</div></div>`).join('')}<button class="b big ok" data-a="asave">${L('💾 حفظ التوزيع','💾 Save Roster')}</button></div>`;
  h+=`<div class="card"><h4>${L('➕ مهمة جديدة','➕ New Task')}</h4><label>${L('المكلَّف','Assignee')}</label>${sel('tto',[['ALL',L('الجميع','All Staff')],...L0.map(u=>[u.id,esc(u.name)])],'ALL')}<label>${L('نص المهمة','Task Description')}</label><textarea id="ttx"></textarea><label>${L('الموعد النهائي','Due Date')}</label><input id="tdu" type="date"><button class="b" data-a="tadd">${L('إضافة المهمة','Add Task')}</button></div>`;
  h+=`<div class="card"><h4>${L('المهام الحالية','Active Tasks')} (${(TASKS||[]).length})</h4>${(TASKS||[]).map(t=>`<div class="rw"><span>${esc(t.text)}<small>← ${esc(t.assigned_to)}</small></span><button class="b s r" data-a="tdel" data-v="${esc(t.id)}">${L('حذف','Delete')}</button></div>`).join('')||`<p class="mut">${L('لا توجد مهام','No tasks')}</p>`}</div>`;
 }
 if(ME.role==='officer'||ME.role==='supervisor')h+=`<div class="card"><h4>${L('📢 تعميم فوري لكل الأجهزة','📢 Instant Broadcast')}</h4><textarea id="bctx" placeholder="${L('اكتب التعميم…','Write broadcast…')}"></textarea><button class="b y" data-a="bcadd">${L('نشر التعميم','Send Broadcast')}</button></div>`;
 view(h);
};

ACT.tsave=async()=>{const[r,g,a1,a2,b1,b2]=['trd','tgr','tm1','tm2','te1','te2'].map(k=>+gv(k));
 if(!(r>=5&&r<=480)||!(g>=1&&g<=240)||[a1,a2,b1,b2].some(x=>!Number.isInteger(x)||x<0||x>24)||a1===a2||b1===b2)return toast(L('تحقق من قيم التوقيت','Invalid timing'));
 toast(L('⏳ جاري الحفظ…','⏳ Saving…'));
 const res=await sendOrQueue({action:'config_save',patch:{round:r,grace:g,shifts:{M:[a1,a2],E:[b1,b2]}},summary:`Timing: round ${r}m · grace ${g}m · M ${a1}-${a2} · E ${b1}-${b2}`});
 if(!res.ok)return toast('✘ '+res.msg,5000);
 CFG.round=r;CFG.grace=g;CFG.shifts={M:[a1,a2],E:[b1,b2]};await dbSet('cfg',CFG);
 toast(L('✔ تم حفظ التوقيت في السحابة','✔ Saved to cloud'));V.asg()};

ACT.asave=async()=>{toast(L('⏳ جاري حفظ التوزيع…','⏳ Saving…'));for(const u of asgList()){const post=gv('ap_'+u.id)||u.post,sh=gv('as_'+u.id)||u.sh;if(post!==u.post||sh!==u.sh){const res=await sendOrQueue({action:'user_save',id:u.id,post,sh});if(!res.ok)return toast('✘ '+res.msg,5000);u.post=post;u.sh=sh}}await dbSet('users',USERS);toast(L('✔ تم حفظ التوزيع','✔ Roster saved'));V.asg()};
ACT.tadd=async()=>{const text=gv('ttx').trim(),to=gv('tto'),due=gv('tdu');if(!text)return toast(L('اكتب المهمة','Enter task'));const res=await sendOrQueue({action:'task_create',to,text,due});if(!res.ok)return toast('✘ '+res.msg,5000);toast(L('✔ تمت الإضافة','✔ Added'));$('#ttx').value='';await pullAll(true);V.asg()};
ACT.tdel=async id=>{if(!confirm(L('حذف المهمة؟','Delete task?')))return;const res=await sendOrQueue({action:'task_delete',id});if(!res.ok)return toast('✘ '+res.msg,5000);TASKS=TASKS.filter(x=>x.id!==id);await dbSet('tasks',TASKS);V.asg()};
ACT.bcadd=async()=>{const text=gv('bctx').trim();if(!text)return toast(L('اكتب التعميم','Enter message'));const res=await sendOrQueue({action:'broadcast_create',text});if(!res.ok)return toast('✘ '+res.msg,5000);toast(L('✔ تم نشر التعميم','✔ Broadcast sent'));$('#bctx').value='';await pullAll(true)};

/* ---------- Accounts & Permissions ---------- */
const permBlock=u=>ME.role==='officer'&&u.role!=='officer'?`<label>${L('الصلاحيات','Permissions')}</label>${Object.entries(PL).map(([k,t])=>`<label style="display:flex;align-items:center;gap:8px;margin:6px 0"><input type="checkbox" style="width:auto;margin:0" id="pm_${u.id}_${k}" ${pOf(u,k)?'checked':''}> ${L(t[0],t[1])}</label>`).join('')}`:'';
const mcard=u=>`<div class="card"><b>${u.id} · ${rl(u.role)} ${u.bound_device?'🔒':''}</b><label>${L('الاسم','Full Name')}</label><input id="n_${u.id}" value="${esc(u.name)}"><label>${L('رقم سري جديد (4-8 أرقام — اختياري)','New PIN (4-8 digits — optional)')}</label><input id="p_${u.id}" inputmode="numeric" maxlength="8"><div class="grid"><div><label>${L('الموقع','Post')}</label><select id="po_${u.id}">${Object.entries(POSTS).map(([k,v])=>`<option value="${k}" ${u.post===k?'selected':''}>${L(v.ar,v.en)}</option>`).join('')}</select></div><div><label>${L('المناوبة','Shift')}</label><select id="sh_${u.id}">${Object.entries(SH).map(([k,v])=>`<option value="${k}" ${u.sh===k?'selected':''}>${L(v.ar,v.en)}</option>`).join('')}</select></div></div>${ME.role==='officer'?`<label>${L('الدور','Role')}</label><select id="ro_${u.id}">${Object.entries(ROLES).map(([k,v])=>`<option value="${k}" ${u.role===k?'selected':''}>${L(v[0],v[1])}</option>`).join('')}</select>`:''}${permBlock(u)}<button class="b ok" data-a="usave" data-v="${u.id}">${L('💾 حفظ','💾 Save')}</button>${ME.role==='officer'&&u.id!==ME.id?` <button class="b r" data-a="udel" data-v="${u.id}">${L('إيقاف','Disable')}</button>`:''}</div>`;

V.mgr=()=>{if(!hp('mgr'))return go('home');const can=u=>ME.role==='officer'||u.role==='guard'||u.role==='leader';
 view(BK()+`<h3>${L('👥 الحسابات والصلاحيات','👥 Accounts & Permissions')}</h3>`+USERS.map(u=>can(u)?mcard(u):`<div class="card"><b>${esc(u.name)}</b><small>${rl(u.role)}</small></div>`).join('')
 +`<div class="card"><h4>${L('➕ إضافة حساب جديد','➕ Add Account')}</h4><label>${L('الاسم','Full Name')}</label><input id="an"><label>${L('الرقم السري (4-8 أرقام)','PIN (4-8 digits)')}</label><input id="ap" inputmode="numeric" maxlength="8"><label>${L('الدور','Role')}</label><select id="ar">${Object.entries(ROLES).filter(([k])=>ME.role==='officer'||k==='guard'||k==='leader').map(([k,v])=>`<option value="${k}">${L(v[0],v[1])}</option>`).join('')}</select><button class="b ok" data-a="uadd">${L('إضافة','Add')}</button></div>`)};

ACT.usave=async(id,btn)=>{
 const u=user(id),n=gv('n_'+id).trim(),p=gv('p_'+id).trim();
 if(!n)return toast(L('الاسم مطلوب','Name required'));if(p&&!/^\d{4,8}$/.test(p))return toast(L('الرقم السري 4-8 أرقام','PIN 4-8 digits'));
 const pay={action:'user_save',id,name:n,post:gv('po_'+id),sh:gv('sh_'+id)};
 if(p)pay.pin=p;
 if(ME.role==='officer'){pay.role=gv('ro_'+id);if(pay.role!=='officer'){const pm={};Object.keys(PL).forEach(k=>{const e=$('#pm_'+id+'_'+k);if(e)pm[k]=e.checked});pay.perm=pm}}
 if(btn)btn.disabled=true;toast(L('⏳ جاري الحفظ في السحابة…','⏳ Saving to cloud…'));
 const res=await sendOrQueue(pay);if(btn)btn.disabled=false;
 if(!res.ok)return toast('✘ '+res.msg,5000);
 u.name=n;u.post=pay.post;u.sh=pay.sh;if(pay.role)u.role=pay.role;if(pay.perm)u.perm=pay.perm;await dbSet('users',USERS);
 toast(res.queued?L('🟡 حُفظ محلياً (أوفلاين)','🟡 Saved offline'):L('✔ تم الحفظ في السحابة ويتزامن لكل الأجهزة','✔ Saved & syncing to all devices'));
};
ACT.udel=async id=>{if(!confirm(L('إيقاف الحساب ','Disable account ')+id+'?'))return;const res=await sendOrQueue({action:'user_delete',id});if(!res.ok)return toast('✘ '+res.msg,5000);USERS=USERS.filter(u=>u.id!==id);await dbSet('users',USERS);toast(L('✔ تم الإيقاف','✔ Disabled'));V.mgr()};
ACT.uadd=async()=>{const n=gv('an').trim(),p=gv('ap').trim(),ro=gv('ar');if(!n||!/^\d{4,8}$/.test(p))return toast(L('أدخل الاسم ورقم سري 4-8 أرقام','Enter name & 4-8 digit PIN'));toast(L('⏳ جاري الإضافة…','⏳ Adding…'));const res=await sendOrQueue({action:'user_add',name:n,pin:p,role:ro});if(!res.ok)return toast('✘ '+res.msg,5000);toast(L('✔ تمت الإضافة','✔ Added'));await pullAll(true);V.mgr()};

/* ---------- Verification ---------- */
V.ver=async()=>{
 const p=new URLSearchParams(location.search),s=p.get('v')||'',i=s.lastIndexOf('.'),no=s.slice(0,i),fp=s.slice(i+1),bc=code128(no||'SOS');
 view(`<div class="card c"><h3>🔎 ${L('التحقق من الأصالة','Authenticity Check')}</h3><p>${esc(no)}</p><div class="bc-card">${bc.bars.map(d=>`<span style="display:inline-block;width:2px;height:40px;background:${d?'#000':'#fff'}"></span>`).join('')}<small style="color:#0b2a44;font-family:monospace">${esc(bc.text)}</small></div><div id="vr" class="mut" style="margin-top:10px">${L('⏳ جاري التحقق…','⏳ Verifying…')}</div></div><button class="b k" data-a="vgo">${L('فتح التطبيق','Open App')}</button>`);
 const o=$('#vr');if(!no||!/^[0-9a-f]{16}$/.test(fp))return o.innerHTML='<b class="r">✘ Invalid Code</b>';
 try{const j=await(await fetch(DEFAULT_GS+'?a=ver&no='+encodeURIComponent(no)+'&fp='+fp)).json();if(!j.ok)throw 0;if(j.found){const T={ORIGINAL:'✔ Original Copy',REVIEWED:'✔ Leader Reviewed',AMENDED:'✔ Officially Amended',SUBMITTED:'✔ Submitted',EN_FINAL:'✔ Officer Approved EN',INSPECTION:'✔ Registered Inspection',INSP_EN_FINAL:'✔ Officer Approved EN Inspection'}[j.tag]||'✔ Verified';o.innerHTML=`<b class="g">${T}</b>${j.signed?'<small class="g">🔒 HMAC-SHA256 Signed</small>':''}<p>${fDT(j.at)}</p>`+(j.latest?'':'<p class="y">⚠ Newer version exists</p>')}else if(j.known)o.innerHTML='<b class="r">✘ Mismatch — Altered</b>';else o.innerHTML='<b class="r">✘ Not Found in Archive</b>'}catch(e){o.textContent=L('تعذر الاتصال','Connection failed')}
};
ACT.vgo=()=>{history.replaceState(null,'',location.pathname);location.reload()};

/* ---------- Officer Settings ---------- */
V.set=async()=>{
 if(!ME||ME.role!=='officer')return go('home');const qc=await qCount();
 const devHtml=SESSIONS.length?SESSIONS.map(s=>{const u=user(s.user_id),bound=u&&u.bound_device&&u.bound_device===s.device_id;return `<div class="rw"><span><b>${esc(u?u.name:s.user_id)}</b> (${esc(s.user_id)}) ${bound?'🔒':''}<small>${esc(s.device_name||'Device')} · ${fDT(new Date(s.created_at).getTime()||now())}</small></span><div class="top-act">${s.device_id?`<button class="b s ${bound?'y':'k'}" data-a="${bound?'dev_unbind':'dev_bind'}" data-v="${esc(s.user_id+'|'+s.device_id)}">${bound?L('فك الربط','Unbind'):L('ربط 🔒','Bind 🔒')}</button>`:''}<button class="b s r" data-a="dev_kick" data-v="${esc(s.user_id)}">${L('طرد','Kick')}</button></div></div>`}).join(''):`<p class="mut">${L('لا توجد جلسات — اضغط مزامنة','No active sessions')}</p>`;
 const bkpHtml=BACKUPS.length?BACKUPS.slice(0,8).map(b=>`<div class="rw"><span>${esc(b.name)}<small>${fDT(b.at)} · ${Math.round((b.size||0)/1024)} KB</small></span><a class="b s k" href="${esc(b.url)}" target="_blank" rel="noopener">Drive</a></div>`).join(''):`<p class="mut">${L('لا توجد نسخ بعد','No backups yet')}</p>`;

 view(BK()+`<h3>${L('⚙ الإعدادات والأمان','⚙ Settings & Security')} <small>v${VER}</small></h3>
 <div class="card"><h4>${L('⚙ الإعدادات العامة','⚙ General Settings')}</h4>
  <label>${L('رقم واتساب الأوفيسر','Officer WhatsApp')}</label><input id="swa" value="${esc(CFG.wa)}">
  <label>${L('البريد الإلكتروني للأوفيسر','Officer Email')}</label><input id="sem" value="${esc(CFG.email)}">
  <label>${L('فترة الجولة (دقيقة)','Round Interval (min)')}</label><input id="srd" type="number" value="${CFG.round||45}">
  <label>${L('حد الإنترنت الضعيف (Mbps)','Weak Internet Threshold')}</label><input id="snw" type="number" step="0.1" value="${CFG.netw}">
  <label>${L('حد الإنترنت الممتاز (Mbps)','Excellent Internet Threshold')}</label><input id="sne" type="number" step="0.1" value="${CFG.nete}">
  <button class="b ok" data-a="ssave">${L('💾 حفظ ونشر للجميع','💾 Save & Publish')}</button>
  <button class="b" data-a="stest">${L('🧪 اختبار تلجرام + إيميل','🧪 Test Telegram + Email')}</button>
  <p class="mut">${L('بانتظار المزامنة: ','Pending Sync: ')}${qc}</p>${qc?`<button class="b k" data-a="sflush">${L('⬆ رفع المعلّق الآن','⬆ Flush Queue')}</button>`:''}
 </div>
 <div class="card"><h4>${L('💾 النسخ الاحتياطي التلقائي والمشفّر','💾 Auto & Encrypted Backups')}</h4>
  <label style="display:flex;align-items:center;gap:8px"><input type="checkbox" style="width:auto;margin:0" id="sab" ${CFG.auto_backup?'checked':''}> ${L('تفعيل النسخ اليومي التلقائي في Drive (03:00 ص)','Enable Daily Auto Backup (03:00 AM)')}</label>
  <label>${L('التذكير كل (يوم)','Remind every (days)')}</label><input id="sbd" type="number" min="1" max="90" value="${CFG.backup_days||7}">
  <p class="mut">${L('آخر نسخة: ','Last backup: ')}${CFG.last_backup_at?fDT(CFG.last_backup_at):L('لا يوجد','None')}</p>
  <div class="grid"><button class="b ok" data-a="bkp_now">${L('💾 نسخ احتياطي الآن','💾 Backup Now')}</button><button class="b" data-a="bkp_enc">${L('🔐 نسخة مشفّرة (AES)','🔐 Encrypted Backup')}</button></div>
  <h4 style="margin-top:12px">${L('أحدث النسخ في Drive (00_Backups)','Recent Drive Backups')}</h4>${bkpHtml}
 </div>
 <div class="card"><h4>${L('🔒 الأجهزة والجلسات النشطة','🔒 Active Devices')} (${SESSIONS.length})</h4>${devHtml}</div>
 <div class="card"><h4>${L('📍 مواقع التفتيش','📍 Inspection Sites')}</h4>${CFG.sites.map((s,i)=>`<div class="rw"><span>${esc(s.replace('|',' · '))}</span><button class="b s r" data-a="sdel" data-v="${i}">${L('حذف','Delete')}</button></div>`).join('')}<input id="sa" placeholder="${L('الاسم بالعربي','Arabic Name')}" style="margin-top:8px"><input id="se" placeholder="English Name" style="margin-top:6px"><button class="b" data-a="sadd">${L('إضافة موقع','Add Site')}</button></div>
 <div class="card c"><h4>${L('🖨 رموز QR للمواقع','🖨 Site QR Codes')}</h4><div id="qr_posts" class="grid"></div></div>
 <div class="card"><h4>${L('📜 سجل التدقيق','📜 Audit Log')} (${LOGS.length})</h4>${LOGS.slice(0,50).map(l=>`<div class="rw"><span><b>${esc(l.action)}</b> — ${esc(l.actor_name||'')}<small>${esc(l.details)}</small></span><small>${fDT(new Date(l.created_at).getTime()||now())}</small></div>`).join('')||`<p class="mut">${L('لا توجد سجلات','No logs')}</p>`}</div>`);
 const box=$('#qr_posts');
 if(box)Object.keys(POSTS).forEach(k=>{const c=document.createElement('canvas'),m=qrMake('SOS|'+k),sc=6;c.width=m.length*sc;c.height=m.length*sc;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';m.forEach((r,j)=>r.forEach((d,i)=>{if(d)x.fillRect(i*sc,j*sc,sc,sc)}));const d=document.createElement('div');d.className='bc-card';d.appendChild(c);const sm=document.createElement('small');sm.style.color='#0b2a44';sm.textContent=pn(k)+' — SOS|'+k;d.appendChild(sm);box.appendChild(d)});
};

ACT.ssave=async()=>{CFG.wa=gv('swa').replace(/\D/g,'');CFG.email=gv('sem').trim();CFG.round=Math.max(5,+gv('srd')||45);const w=+gv('snw'),e=+gv('sne');CFG.netw=w>0?w:2;CFG.nete=e>CFG.netw?e:10;const ab=$('#sab');if(ab)CFG.auto_backup=ab.checked;CFG.backup_days=Math.max(1,+gv('sbd')||7);toast(L('⏳ جاري الحفظ…','⏳ Saving…'));const res=await sendOrQueue({action:'config_save',patch:{wa:CFG.wa,email:CFG.email,round:CFG.round,netw:CFG.netw,nete:CFG.nete,auto_backup:CFG.auto_backup,backup_days:CFG.backup_days},summary:'Settings updated'});if(!res.ok)return toast('✘ '+res.msg,5000);await dbSet('cfg',CFG);toast(L('✔ تم الحفظ في السحابة','✔ Saved to cloud'))};
ACT.bkp_now=async()=>{if(!navigator.onLine)return toast(L('يتطلب إنترنت','Internet required'));toast(L('⏳ جاري النسخ…','⏳ Backing up…'),5000);try{const j=await api({action:'backup_now'});if(!j.ok)return toast('✘ '+(j.msg||'Error'));CFG.last_backup_at=j.at;await dbSet('cfg',CFG);toast('✔ '+j.name,5000);await pullAll(true);V.set()}catch(e){toast(L('فشل النسخ','Failed'))}};
ACT.bkp_enc=async()=>{const pass=prompt(L('كلمة مرور التشفير (6+ أحرف):','Encryption password (6+ chars):'));if(!pass||pass.length<6)return toast(L('6 أحرف على الأقل','Min 6 chars'));toast(L('🔐 جاري التشفير…','🔐 Encrypting…'));try{let snap=null;if(navigator.onLine){const j=await api({action:'backup_export'});if(j.ok&&j.snapshot)snap=j.snapshot}if(!snap)snap={local:true,at:now(),cfg:CFG,users:USERS,reports:(await dbAll('r:')).map(x=>x.val),inspections:(await dbAll('i:')).map(x=>x.val)};await shareFile(new Blob([await encryptJson(snap,pass)],{type:'application/json'}),'SOS-Backup-'+fD(now())+'.sosbak','');toast(L('✔ تم التنزيل','✔ Downloaded'))}catch(e){toast('✘ '+e.message)}};
ACT.dev_kick=async uid=>{if(!confirm(L('طرد جلسات ','Kick ')+uid+'?'))return;const j=await api({action:'session_revoke',user_id:uid});if(j.ok){toast(L('🚫 تم الطرد','🚫 Kicked'));await pullAll(true);V.set()}};
ACT.dev_bind=async v=>{const[uid,did]=v.split('|');const j=await api({action:'user_bind',user_id:uid,device_id:did});if(j.ok){toast(L('🔒 تم الربط','🔒 Bound'));await pullAll(true);V.set()}};
ACT.dev_unbind=async v=>{const[uid]=v.split('|');const j=await api({action:'user_bind',user_id:uid,device_id:''});if(j.ok){toast(L('🔓 تم فك الربط','🔓 Unbound'));await pullAll(true);V.set()}};
ACT.stest=async()=>{await ACT.ssave();toast(L('جاري الاختبار…','Testing…'));try{const j=await api({action:'test_all'});toast('Telegram: '+(j.tg_ok?'✔':'✘ '+(j.tg_err||''))+' | Email: '+(j.mail_ok?'✔':'✘ '+(j.mail_err||'')),7000)}catch(e){toast('✘ '+e.message,5000)}};
ACT.sflush=async()=>{toast(L('جاري الرفع…','Flushing…'));await flushFast();await flushFiles();V.set()};
ACT.sadd=async()=>{const a=gv('sa').trim(),e=gv('se').trim();if(!a)return toast(L('اكتب الاسم','Enter name'));CFG.sites.push(a+'|'+(e||a));const res=await sendOrQueue({action:'config_save',patch:{sites:CFG.sites},summary:'Added site: '+a});if(!res.ok)return toast('✘ '+res.msg,5000);await dbSet('cfg',CFG);V.set()};
ACT.sdel=async i=>{if(!confirm(L('حذف الموقع؟','Delete site?')))return;CFG.sites.splice(+i,1);const res=await sendOrQueue({action:'config_save',patch:{sites:CFG.sites},summary:'Removed site'});if(!res.ok)return toast('✘ '+res.msg,5000);await dbSet('cfg',CFG);V.set()};

/* ---------- Boot ---------- */
(async()=>{
 await bootCache();
 if('serviceWorker' in navigator){
  const had=navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){const b=$('#banner');b.innerHTML=L('يوجد تحديث جديد <button onclick="location.reload()">تحديث الآن</button>','New update available <button onclick="location.reload()">Reload</button>');b.hidden=false}});
 }
 if(/[?&]v=/.test(location.search)){go('ver');return}
 if(ME){go(SHIFT?'shift':'home');pullAll(true);flushFast();flushFiles()}
 else go('login');
})();
