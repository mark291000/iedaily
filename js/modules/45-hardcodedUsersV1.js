(window.__appFiles=window.__appFiles||{})['45-hardcodedUsersV1']='1.5.0';
(function(){
'use strict';
const CSV_URL='data/users_rows.csv';
const N=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
let csvUsers=[];
function splitCSV(line){
  const out=[];let value='',quoted=false;
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(c==='"'){
      if(quoted&&line[i+1]==='"'){value+='"';i++;}
      else quoted=!quoted;
    }else if(c===','&&!quoted){out.push(value);value='';}
    else value+=c;
  }
  out.push(value);return out;
}
function parseCSV(text){
  const lines=String(text||'').replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());
  if(!lines.length)return [];
  const headers=splitCSV(lines[0]).map(x=>N(x).replace(/[^a-z0-9_]/g,''));
  return lines.slice(1).map(line=>{
    const fields=splitCSV(line),row={};
    headers.forEach((h,i)=>row[h]=fields[i]??'');
    return row;
  }).filter(r=>String(r.name||r.member||'').trim());
}
function mapRole(v){
  const r=N(v);
  if(r==='admin'||r==='app admin')return 'Admin';
  if(r==='team admin')return 'Team Admin';
  if(r==='viewer')return 'Viewer';
  return 'Member';
}
function asBool(v){return !['false','0','no','n','off'].includes(N(v));}
function mapUser(r){
  const name=String(r.name||r.member||'').trim();
  const team=String(r.team||'').trim();
  const role=mapRole(r.role);
  return {id:Number(r.id)||r.id||name,name,username:name,password:String(r.password??''),team,role,status:N(r.status)==='inactive'?'Inactive':'Active',show:asBool(r.show_in_reports??r.report),isReadOnly:false,__base:{team,role}};
}
async function loadHardcodedCsvUsers(force=false){
  if(csvUsers.length&&!force)return csvUsers;
  let rows=[];
  if(typeof window.__hcLoadUsersDb==='function'){rows=await window.__hcLoadUsersDb();}
  else{
    const response=await fetch(CSV_URL,{cache:'no-store'});
    if(!response.ok)throw new Error('Không thể tải '+CSV_URL+' (HTTP '+response.status+').');
    rows=parseCSV(await response.text());
  }
  csvUsers=rows.map(r=>mapUser({...r,show_in_reports:String(r.show_in_reports)}));
  if(!csvUsers.length)throw new Error('Không có tài khoản hợp lệ trong data/users_rows.csv.');
  window.HARDCODED_CSV_USERS=csvUsers.map(u=>({...u,__base:{...u.__base}}));
  return csvUsers;
}
function cloneUsers(){return csvUsers.map(u=>({...u,__base:{...u.__base}}));}
function applyCsvUsers(){
  if(!csvUsers.length)return;
  const all=cloneUsers();
  try{users=all;}catch(_){}
  window.users=all;
  if(typeof window.applyTeamScopeToState==='function'){
    try{window.applyTeamScopeToState();}catch(ex){console.error(ex);}
  }else if(currentUser){
    const t=N(window.activeTeamView||currentUser.team);
    const scoped=all.filter(u=>N(u.team)===t);
    try{users=scoped;}catch(_){}
    window.users=scoped;
  }
  try{window.invalidateHiddenMembers?.();}catch(_){}
}
window.loadHardcodedCsvUsers=loadHardcodedCsvUsers;
window.getHardcodedCsvUsers=cloneUsers;
const originalFetch=window.fetchAllDataFromSheet;
if(typeof originalFetch==='function'){
  const wrapped=async function(){
    const result=await originalFetch.apply(this,arguments);
    applyCsvUsers();
    try{window.applyTeamScopeToState?.();}catch(_){}
    return result;
  };
  window.fetchAllDataFromSheet=wrapped;
  try{fetchAllDataFromSheet=wrapped;}catch(_){}
}
const oldSetLoginMode=window.setLoginMode;
window.setLoginMode=function(){
  try{oldSetLoginMode?.('member');}catch(_){}
  const team=document.getElementById('loginTeam');
  if(team){team.required=false;team.disabled=true;}
};
try{setLoginMode=window.setLoginMode;}catch(_){}
async function hardcodedHandleLogin(event){
  event?.preventDefault?.();
  const error=document.getElementById('loginError');
  const button=document.getElementById('loginSubmitBtn');
  if(error){error.classList.add('hidden');error.style.display='none';}
  if(button){button.disabled=true;button.textContent='Loading CSV...';}
  try{
    await loadHardcodedCsvUsers();
    const name=String(document.getElementById('loginUsername')?.value||'').trim();
    const password=String(document.getElementById('loginPassword')?.value||'').trim();
    if(!name||!password)throw new Error('Vui lòng nhập tài khoản và mật khẩu.');
    const found=csvUsers.find(u=>N(u.name)===N(name)&&String(u.password)===password);
    if(!found)throw new Error('Tài khoản hoặc mật khẩu không đúng.');
    if(N(found.status)!=='active')throw new Error('Tài khoản đã bị khóa.');
    if(found.role!=='Admin'&&!found.team)throw new Error('Tài khoản chưa được gán Team trong CSV.');
    applyCsvUsers();
    currentUser={...found,__base:{...found.__base}};
    if(currentUser.role==='Admin'&&!currentUser.team)currentUser.team=[...new Set(csvUsers.map(u=>u.team).filter(Boolean))][0]||'';
    window.activeTeamView=currentUser.team;
    const loaded=await window.fetchAllDataFromSheet({background:false,forceRender:true});
    if(loaded===false)throw new Error('Không thể tải dữ liệu ứng dụng.');
    applyCsvUsers();
    document.getElementById('loginScreen')?.classList.add('hidden');
    initUserSession();
    subscribeSupabaseRealtime();
    startMultiUserAutoSync();
    applyGlobalFilters();
    switchTab('overall');
  }catch(ex){
    console.error('Hardcoded CSV login error:',ex);
    if(error){error.textContent=ex?.message||'Không thể đăng nhập.';error.classList.remove('hidden');error.style.display='block';}
    try{currentUser=null;}catch(_){}
    window.activeTeamView='';
  }finally{
    if(button){button.disabled=false;button.textContent='Log In';}
  }
}
window.handleLogin=hardcodedHandleLogin;
try{handleLogin=hardcodedHandleLogin;}catch(_){}
document.addEventListener('DOMContentLoaded',()=>{
  window.setLoginMode('member');
  loadHardcodedCsvUsers().then(applyCsvUsers).catch(console.error);
},{once:true});
})();

(function(){
'use strict';
function nowPeriod(){
  const d=new Date();
  let week='',month=String(d.getMonth()+1);
  try{
    const w=getIsoWeekNumber(formatDateLocal(d));
    week=String(w);
    const r=getIsoWeekRange(d.getFullYear(),w);
    if(r)month=String(Number(r.end.slice(5,7)));
  }catch(_){}
  return {year:String(d.getFullYear()),month,week};
}
function selOf(key){
  try{const s=bomTopFilterState[key];return s instanceof Set?[...s].map(String):[];}catch(_){return [];}
}
function isCurrentSelection(key){
  if(key!=='Month'&&key!=='Week')return false;
  const p=nowPeriod(),v=selOf(key),y=selOf('Year');
  if(v.length!==1)return false;
  if(y.length&&!(y.length===1&&y[0]===p.year))return false;
  return v[0]===(key==='Month'?p.month:p.week);
}
if(typeof updateBomFilterButtons==='function'){
  const prev=updateBomFilterButtons;
  const wrapped=function(){
    const r=prev.apply(this,arguments);
    document.querySelectorAll('.bom-multi[data-filter-key="Month"],.bom-multi[data-filter-key="Week"]').forEach(bar=>{
      if(bar.closest('#tab-projects'))return;
      const key=bar.dataset.filterKey;
      const span=bar.querySelector('.bom-multi-btn span');
      if(!span||!isCurrentSelection(key))return;
      const label=`${key}: ${selOf(key)[0]} (Current)`;
      span.textContent=label;span.title=label;
    });
    return r;
  };
  try{updateBomFilterButtons=wrapped;}catch(_){}
  window.updateBomFilterButtons=wrapped;
}
if(typeof bomFilterBarOptions==='function'){
  const prev=bomFilterBarOptions;
  const wrapped=function(bar,key){
    const r=prev.apply(this,arguments);
    if((key==='Month'||key==='Week')&&bar&&!bar.closest('#tab-projects')){
      const p=nowPeriod(),cur=key==='Month'?p.month:p.week;
      bar.querySelectorAll('.bom-multi-option input[type="checkbox"]').forEach(cb=>{
        if(String(cb.value)!==cur)return;
        const sp=cb.nextElementSibling;
        if(sp&&!sp.querySelector('.hc-cur'))sp.insertAdjacentHTML('beforeend',' <em class="hc-cur" style="font-style:normal;font-size:10px;font-weight:700;color:#4f46e5;margin-left:4px">Current</em>');
      });
    }
    return r;
  };
  try{bomFilterBarOptions=wrapped;}catch(_){}
  window.bomFilterBarOptions=wrapped;
}
function placeMenu(btn,menu){
  const rect=btn.getBoundingClientRect();
  const w=menu.offsetWidth||240;
  const h=Math.min(menu.scrollHeight||280,280);
  let left=rect.left,top=rect.bottom+4;
  if(left+w>window.innerWidth-8)left=Math.max(8,window.innerWidth-w-8);
  if(top+h>window.innerHeight-8)top=Math.max(8,rect.top-h-4);
  menu.style.left=left+'px';menu.style.top=top+'px';
  const real=menu.getBoundingClientRect();
  const dx=real.left-left,dy=real.top-top;
  if(Math.abs(dx)>1||Math.abs(dy)>1){menu.style.left=(left-dx)+'px';menu.style.top=(top-dy)+'px';}
}
if(typeof toggleBomFilter==='function'){
  const prev=toggleBomFilter;
  const wrapped=function(btn){
    const r=prev.apply(this,arguments);
    const menu=btn&&btn.parentElement&&btn.parentElement.querySelector('.bom-multi-menu');
    if(menu&&!menu.classList.contains('hidden')){menu.__hcBtn=btn;placeMenu(btn,menu);}
    return r;
  };
  try{toggleBomFilter=wrapped;}catch(_){}
  window.toggleBomFilter=wrapped;
}
let q=0;
function reflow(){
  if(q)return;
  q=requestAnimationFrame(()=>{q=0;document.querySelectorAll('.bom-multi-menu:not(.hidden)').forEach(m=>{if(m.__hcBtn&&m.__hcBtn.isConnected)placeMenu(m.__hcBtn,m);});});
}
window.addEventListener('scroll',reflow,true);
window.addEventListener('resize',reflow);
try{updateBomFilterButtons();}catch(_){}
})();
