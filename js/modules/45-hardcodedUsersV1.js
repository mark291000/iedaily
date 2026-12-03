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
  try{users=cloneUsers();}catch(_){window.users=cloneUsers();}
  window.users=cloneUsers();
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
