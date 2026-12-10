/* Hiyori V1.5: Supabase Auth + revision-checked sync. No privileged key. */
(()=>{
'use strict';
const URL='https://mesqnerhcqmoagytmfoz.supabase.co';
const KEY='sb_publishable_6llqSXLGNEQX32o8Vei_Mw_I4_v8NGw';
const TABLE='hiyori_learning_state', PREFIX='hiyori-cloud-v1:';
const SDK='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0';
function loadSDK(){if(window.supabase?.createClient)return Promise.resolve();return new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=SDK;tag.async=true;const timeout=setTimeout(()=>{tag.remove();reject(Error('SDK 載入逾時'))},10000);tag.onload=()=>{clearTimeout(timeout);resolve()};tag.onerror=()=>{clearTimeout(timeout);reject(Error('SDK 無法載入'))};document.head.append(tag)})}
let client, app, user=null, meta=null, busy=false, timer, ready=false, conflict=false, message='尚未登入，資料僅在本機。', epoch=0;
const copy=x=>JSON.parse(JSON.stringify(x));
const key=()=>PREFIX+user.id;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function valid(x){return x&&x.version===1&&Array.isArray(x.items)&&Array.isArray(x.days)&&x.progress&&typeof x.progress==='object'&&Array.isArray(x.stars)&&x.settings&&Array.isArray(x.log)}
function persist(){try{localStorage.setItem(key(),JSON.stringify(meta));return true}catch(e){message='本機儲存失敗，請立即匯出備份。';return false}}
function load(){try{const x=JSON.parse(localStorage.getItem(key())||'null');return x&&valid(x.data)&&Number.isInteger(x.revision)?x:null}catch{return null}}
function status(s){message=s;draw()}
function draw(){const el=document.getElementById('cloudStatus');if(el)el.textContent=message;const btn=document.getElementById('cloudSync');if(btn)btn.disabled=busy||!ready||conflict;const resolve=document.getElementById('cloudResolve');if(resolve)resolve.hidden=!conflict;const out=document.getElementById('cloudLogout');if(out)out.disabled=busy;}
function panel(){return `<section class="panel stack"><h2>帳號與雲端同步</h2><p id="cloudStatus" class="muted" role="status"></p>${user?`<div class="toolbar"><button class="primary" id="cloudSync" data-cloud="sync">立即同步</button><button data-cloud="logout" id="cloudLogout">登出</button></div><div id="cloudResolve" hidden><p>兩台裝置修改了不同版本。先匯出本機完整備份，再選擇載入雲端。未經確認不會覆蓋任何雲端資料。</p><div class="toolbar"><button data-cloud="backup">匯出本機備份</button><button data-cloud="resolve">備份後載入雲端</button></div></div>`:`<form id="cloudLogin" class="stack"><label>電子郵件<input type="email" name="email" autocomplete="username" required></label><label>密碼<input type="password" name="password" autocomplete="current-password" required></label><button class="primary" type="submit">登入</button></form><small>首次使用請先在 Supabase Dashboard 建立自己的帳號；不開放網站註冊。</small>`}<small>登入後同步教材、收藏、熟悉度、複習日期及歷史；離線時暫存本機。衝突不自動覆蓋。請勿在共用電腦保存登入。</small></section>`}
function renderPanel(){const host=document.getElementById('cloudPanel');if(host){host.innerHTML=panel();draw()}}
function schedule(){clearTimeout(timer);if(ready&&!conflict&&user)timer=setTimeout(()=>sync(false),800)}
function changed(data){if(!user||!meta)return false;if(!same(meta.data,data)){meta.data=copy(data);meta.dirty=true;if(!persist())return true;status('本機已儲存，等待雲端同步…');schedule()}return true}
function apply(data){meta.data=copy(data);if(!persist())throw Error('本機儲存失敗，請先備份');app.apply(copy(data));}
async function remote(uid){const {data,error}=await client.from(TABLE).select('revision,payload,updated_at').eq('user_id',uid).maybeSingle();if(error)throw error;if(data&&!valid(data.payload))throw Error('雲端資料格式不符，停止同步');return data}
async function sync(pull=true){if(!user||!ready||busy||conflict||!meta)return;if(pull&&app.active()&&!meta.dirty){status('目前正在練習或編輯，結束後再讀取雲端。');return}busy=true;draw();const uid=user.id, token=epoch;try{
  if(meta.dirty){const sent=copy(meta.data), rev=meta.revision;let result;
    if(rev===0){result=await client.from(TABLE).insert({user_id:uid,payload:sent}).select('revision').single();if(result.error?.code==='23505'){conflict=true;throw Error('雲端已有資料，請先備份並載入雲端。')}}
    else result=await client.from(TABLE).update({payload:sent}).eq('user_id',uid).eq('revision',rev).select('revision').maybeSingle();
    if(token!==epoch)return;if(result.error)throw result.error;if(!result.data){conflict=true;throw Error('偵測到其他裝置已更新，未覆蓋雲端。')}
    meta.revision=result.data.revision;meta.dirty=!same(meta.data,sent);persist();status(meta.dirty?'尚有新修改，等待同步…':'已同步至雲端');if(meta.dirty)schedule();
  }else if(pull){const row=await remote(uid);if(token!==epoch)return;if(meta.dirty){schedule();return}if(row&&row.revision!==meta.revision){if(app.active()){status('雲端有更新，練習結束後再同步。');return}meta.revision=row.revision;apply(row.payload);status('已取得最新雲端資料')}else status('雲端已是最新版本')}
}catch(e){if(token===epoch)status(conflict?'同步衝突：'+e.message:'尚未同步：'+(e.message||'網路或資料庫錯誤')+'。本機資料保留。')}finally{if(token===epoch){busy=false;draw()}}}
async function enter(u){if(user?.id===u.id&&meta)return;clearTimeout(timer);epoch++;const token=epoch;user=u;ready=false;conflict=false;busy=true;const cached=load();const guest=app.guest();meta=cached||{revision:0,dirty:false,data:app.fresh()};app.apply(copy(meta.data));renderPanel();status('正在確認雲端資料…');app.lock(true);try{const row=await remote(u.id);if(token!==epoch)return;
  if(row){if(cached?.dirty){if(cached.revision!==row.revision){conflict=true;status('同步衝突：本機有未同步資料，雲端版本不同。')}else status('有待同步的本機資料')}else{meta={revision:row.revision,dirty:false,data:copy(row.payload)};apply(meta.data);status('已載入雲端紀錄')}}
  else if(cached?.dirty&&cached.revision===0){status('本機資料等待首次上傳')}
  else if(cached&&cached.revision>0){conflict=true;status('雲端紀錄不存在；本機保留，請備份後確認資料庫。')}
  else{const useGuest=confirm('尚無雲端紀錄。是否將此瀏覽器的訪客教材與學習紀錄匯入帳號？\n確定：匯入訪客資料；取消：以空白學習紀錄開始。');meta={revision:0,dirty:true,data:copy(useGuest?guest:app.fresh())};apply(meta.data);status('等待首次上傳')}
  ready=true;
}catch(e){if(token!==epoch)return;ready=!!cached;status('雲端無法連線：'+(e.message||'未知錯誤')+(cached?'。使用本機帳號快取。':'。尚未載入資料，請重新登入或重整。'))}finally{if(token===epoch){app.lock(false);busy=false;draw();if(meta?.dirty&&!conflict&&ready)schedule()}}}
function leave(){app.lock(false);clearTimeout(timer);epoch++;user=null;meta=null;busy=false;ready=false;conflict=false;app.apply(app.guest());renderPanel();status('已登出，顯示訪客本機資料。')}
async function resolve(){if(!user||busy||!conflict)return;const uid=user.id,token=epoch;busy=true;draw();try{app.backup();if(!confirm('請確認備份已下載。確定以雲端資料取代本機帳號快取？'))return;const row=await remote(uid);if(token!==epoch)return;if(!row)throw Error('沒有可載入的雲端紀錄，保留本機。');meta={revision:row.revision,dirty:false,data:copy(row.payload)};apply(meta.data);conflict=false;ready=true;status('已載入雲端資料；原本機資料請從備份取回。')}catch(e){status(e.message||'讀取失敗')}finally{if(token===epoch){busy=false;draw()}}}
async function init(adapter){app=adapter;renderPanel();document.addEventListener('submit',async e=>{if(e.target.id!=='cloudLogin')return;e.preventDefault();if(!client||busy){status('登入服務尚未就緒，請確認網路後重整。');return}const form=e.target,fd=new FormData(form);busy=true;status('登入中…');try{const {data,error}=await client.auth.signInWithPassword({email:fd.get('email'),password:fd.get('password')});if(error)throw error;form.reset();await enter(data.user)}catch(e){status('登入失敗：'+(e.message||'請檢查帳密'))}finally{busy=false;draw()}});
 document.addEventListener('click',async e=>{const action=e.target.closest('[data-cloud]')?.dataset.cloud;if(!action)return;if(action==='sync')await sync(true);if(action==='backup')app.backup();if(action==='resolve')await resolve();if(action==='logout'){if(busy)return;if(meta?.dirty&&!confirm('仍有未同步資料，建議先匯出備份。確定登出？'))return;try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;leave()}catch(e){status('登出失敗：'+e.message)}}});
 try{await loadSDK();if(!window.supabase?.createClient)throw Error('Supabase SDK 尚未載入');client=window.supabase.createClient(URL,KEY,{auth:{storageKey:'hiyori-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});const {data,error}=await client.auth.getSession();if(error)throw error;if(data.session?.user)await enter(data.session.user);client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'&&user)setTimeout(leave,0);if(event==='SIGNED_IN'&&session?.user&&user?.id!==session.user.id)setTimeout(()=>enter(session.user),0)});window.addEventListener('online',()=>sync(true));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync(true)});setInterval(()=>{if(document.visibilityState==='visible')sync(true)},30000)}catch(e){status('雲端服務未就緒：'+e.message+'；目前為訪客模式。若原本使用帳號，請連網重整後再複習。')}}
window.HiyoriCloud={init,changed,renderPanel,draw,isAccount:()=>!!user};
})();
