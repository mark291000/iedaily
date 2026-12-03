(window.__appFiles=window.__appFiles||{})['45-hardcodedUsersV2']='2.0.0';
(function(){
'use strict';
const N=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
const CSV_URL='data/users_rows.csv';
let csvUsers=[];
function parseCSV(text){
  const lines=String(text||'').replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);
  if(!lines.length)return [];
  const split=line=>{const out=[];let s='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){out.push(s);s='';}else s+=c;}out.push(s);return out;};
  const h=split(lines[0]).map(x=>N(x).replace(/[^a-z0-9_]/g,''));
  return lines.slice(1).map(line=>{const a=split(line),r={};h.forEach((k,i)=>r[k]=a[i]??'');return r;}).filter(r=>String(r.name||'').trim());
}
function role(v){v=N(v);return v==='admin'||v==='app admin'?'Admin':v==='team admin'?'Team Admin':v==='viewer'?'Viewer':'Member';}
function bool(v){return !['false','0','no','n','off'].includes(N(v));}
function map(r){return {id:Number(r.id)||r.id,name:String(r.name||'').trim(),username:String(r.name||'').trim(),password:String(r.password??''),role:role(r.role),team:String(r.team||'').trim(),status:N(r.status)==='inactive'?'Inactive':'Active',show:bool(r.show_in_reports),isReadOnly:false,__base:{team:String(r.team||'').trim(),role:role(r.role)}};}
async function loadCsvUsers(force=false){
  if(csvUsers.length&&!force)return csvUsers;
  const res=await fetch(CSV_URL,{cache:'no-store'});if(!res.ok)throw new Error('Cannot load '+CSV_URL+' (HTTP '+res.status+').');
  csvUsers=parseCSV(await res.text()).map(map);
  if(!csvUsers.length)throw new Error('CSV has no valid accounts.');
  window.HARDCODED_CSV_USERS=csvUsers.map(x=>({...x}));
  return csvUsers;
}
function cloneUsers(){return csvUsers.map(x=>({...x,__base:{...x.__base}}));}
function restoreCsvUsers(){if(csvUsers.length){users=cloneUsers();window.users=users;try{window.invalidateHiddenMembers?.();}catch(_){}}}
window.loadHardcodedCsvUsers=loadCsvUsers;
window.getHardcodedCsvUsers=()=>cloneUsers();
const originalFetch=window.fetchAllDataFromSheet;
if(typeof originalFetch==='function'){
  const wrapped=async function(){const ok=await originalFetch.apply(this,arguments);restoreCsvUsers();try{window.applyTeamScopeToState?.();}catch(_){}return ok;};
  window.fetchAllDataFromSheet=wrapped;try{fetchAllDataFromSheet=wrapped;}catch(_){}
}
const oldSet=window.setLoginMode;
window.setLoginMode=function(){try{oldSet?.('member');}catch(_){};const t=document.getElementById('loginTeam');if(t){t.required=false;t.disabled=true;}};
try{setLoginMode=window.setLoginMode;}catch(_){}
async function handleLoginCsv(e){
  e?.preventDefault?.();const err=document.getElementById('loginError'),btn=document.getElementById('loginSubmitBtn');
  err?.classList.add('hidden');if(err)err.style.display='none';if(btn){btn.disabled=true;btn.textContent='Loading CSV...';}
  try{
    await loadCsvUsers();
    const name=String(document.getElementById('loginUsername')?.value||'').trim();
    const password=String(document.getElementById('loginPassword')?.value||'').trim();
    if(!name||!password)throw new Error('Please enter both username and password.');
    const found=csvUsers.find(u=>N(u.name)===N(name)&&String(u.password)===password);
    if(!found)throw new Error('Invalid username or password.');
    if(N(found.status)!=='active')throw new Error('This account is inactive.');
    if(found.role!=='Admin'&&!found.team)throw new Error('This account has no Team in CSV.');
    restoreCsvUsers();currentUser={...found,__base:{...found.__base}};
    if(currentUser.role==='Admin'&&!currentUser.team)currentUser.team=[...new Set(csvUsers.map(u=>u.team).filter(Boolean))][0]||'';
    window.activeTeamView=currentUser.team;
    const loaded=await window.fetchAllDataFromSheet({background:false,forceRender:true});
    if(!loaded)throw new Error('Unable to load application data from Supabase database.');
    restoreCsvUsers();
    document.getElementById('loginScreen')?.classList.add('hidden');
    initUserSession();subscribeSupabaseRealtime();startMultiUserAutoSync();applyGlobalFilters();switchTab('overall');
  }catch(ex){console.error('CSV login error:',ex);if(err){err.textContent=ex?.message||'Unable to sign in.';err.classList.remove('hidden');err.style.display='block';}currentUser=null;window.activeTeamView='';}
  finally{if(btn){btn.disabled=false;btn.textContent='Log In';}}
}
window.handleLogin=handleLoginCsv;try{handleLogin=handleLoginCsv;}catch(_){}
document.addEventListener('DOMContentLoaded',()=>{window.setLoginMode('member');loadCsvUsers().then(()=>{restoreCsvUsers();try{populateFilterOptions();}catch(_){}}).catch(ex=>console.error(ex));},{once:true});
})();
