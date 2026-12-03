(window.__appFiles=window.__appFiles||{})['20-multiTeamRolesV2']='2.0.0';
(function(){
'use strict';
const N=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
const $=id=>document.getElementById(id);
const allUsers=()=>window.getHardcodedCsvUsers?.()||[];
const allTeams=()=>[...new Set(allUsers().map(u=>String(u.team||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
window.computeKnownTeams=function(){return allTeams();};
window.getUserMemberships=function(u){if(!u||u.role==='Admin')return [];return u.team?[{team:u.team,role:u.role||'Member',primary:true}]:[];};
window.mtrApplySessionTeam=function(){if(!currentUser)return;window.activeTeamView=window.activeTeamView||currentUser.team;};
window.applyTeamScopeToState=function(){
  const base=allUsers();const team=String(window.activeTeamView||currentUser?.team||'').trim();
  users=(currentUser?.role==='Admin'?base:base.filter(u=>N(u.team)===N(team))).map(u=>({...u}));window.users=users;
  if(typeof window.scopeRowsToTeam==='function'){capacityData=window.scopeRowsToTeam(capacityData);dailyTasks=window.scopeRowsToTeam(dailyTasks);timeoffOtList=window.scopeRowsToTeam(timeoffOtList);projectsList=window.scopeRowsToTeam(projectsList);}
};
function isAdmin(){return !!currentUser&&!currentUser.isReadOnly&&currentUser.role==='Admin';}
function isTA(){return !!currentUser&&!currentUser.isReadOnly&&currentUser.role==='Team Admin';}
function ensureBox(){let box=$('mtrSwitchBox');if(box)return box;const card=$('teamSwitcherCard');if(!card)return null;box=document.createElement('div');box.id='mtrSwitchBox';box.setAttribute('data-mtr-free','1');box.innerHTML='<label for="mtrScopeSel" class="sr-only">Active team</label><select id="mtrScopeSel"></select><p class="mt-1.5 text-[10px] text-slate-400" id="mtrScopeHint"></p>';($('teamStaticLabel')||card).insertAdjacentElement('afterend',box);box.querySelector('select').addEventListener('change',e=>window.switchTeamView(e.target.value));return box;}
const inheritedRender=window.renderTeamSwitcher;
window.renderTeamSwitcher=function(){const r=inheritedRender?.apply(this,arguments);if(!currentUser)return r;const box=ensureBox();if(!box)return r;const canSwitch=isAdmin()||isTA();if(!canSwitch){box.classList.add('hidden');return r;}const teams=allTeams();const sel=box.querySelector('select');sel.innerHTML=teams.map(t=>'<option value="'+t.replace(/"/g,'&quot;')+'">'+t+(isTA()&&N(t)!==N(currentUser.__base?.team||currentUser.team)?' · View':'')+'</option>').join('');sel.value=teams.find(t=>N(t)===N(window.activeTeamView||currentUser.team))||teams[0]||'';box.classList.remove('hidden');$('teamStaticLabel')?.classList.add('hidden');const h=$('mtrScopeHint');if(h)h.textContent=isAdmin()?'App Admin · all teams':'Own team editable · other teams view only';return r;};
const inheritedSwitch=window.switchTeamView;
window.switchTeamView=async function(value){
  const team=allTeams().find(t=>N(t)===N(value));if(!team||!currentUser)return;
  if(!isAdmin()&&!isTA())return inheritedSwitch?.apply(this,arguments);
  const base=currentUser.__viewAs||currentUser;const own=N(team)===N(base.__base?.team||base.team);
  if(base.role==='Team Admin'&&!own)currentUser={id:'readonly-viewer',name:base.name,username:base.name,role:'Viewer',status:'Active',team,isReadOnly:true,__viewAs:base,__base:{...base.__base}};
  else{currentUser=base;currentUser.team=team;currentUser.role=base.__base?.role||base.role;currentUser.isReadOnly=false;}
  window.activeTeamView=team;window.__loadedTaskKey=null;
  const ok=await window.fetchAllDataFromSheet({background:false,forceRender:true});if(!ok)return;
  if(currentUser.isReadOnly)window.applyViewerReadOnlyMode?.();else document.body.classList.remove('viewer-read-only');
  try{initUserSession();populateFilterOptions();updateDashboardCharts();}catch(_){}window.renderTeamSwitcher();
};
window.mtrManageableTeams=()=>isAdmin()?allTeams():(isTA()?[currentUser.__base?.team||currentUser.team]:[]);
const oldLogout=window.logout;if(typeof oldLogout==='function'){window.logout=function(){window.activeTeamView='';return oldLogout.apply(this,arguments);};try{logout=window.logout;}catch(_){}}
})();
