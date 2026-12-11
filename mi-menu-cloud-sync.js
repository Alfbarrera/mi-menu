/* Mi Menú cloud bridge, loaded after app.js and mi-menu-v9-addon.js. */
(()=>{'use strict';
const SETTINGS='mimenu-family-connection-v1', SESSION='mimenu-family-session-v1', READY='mimenu-family-ready-v1';
const LOCAL='mimenu-v2', CUSTOM='mimenu-v9-recetas';
let config={};try{config=JSON.parse(localStorage.getItem(SETTINGS)||'{}')}catch{}
let session=null;try{session=JSON.parse(sessionStorage.getItem(SESSION)||'null')}catch{}
let activated=sessionStorage.getItem(READY)==='yes',revision=null,remoteSnapshot=null,dirty=false,conflict=false,busy=false,timer=null,interval=null,muted=false;
const $=s=>document.querySelector(s);
function url(){return String(config.url||'').replace(/\/$/,'')}
function headers(token){return {'apikey':config.key,'Authorization':'Bearer '+(token||session?.access_token||config.key),'Content-Type':'application/json'}}
async function request(path,options={}){const h={...headers(),...(options.headers||{})};if(!h.Authorization)delete h.Authorization;const r=await fetch(url()+path,{...options,headers:h});let data=null;let text=await r.text();try{data=text?JSON.parse(text):null}catch{data={message:text.slice(0,200)}}if(!r.ok)throw Error(data?.message||data?.error_description||data?.error||'HTTP '+r.status);return data}
function localSnapshot(){let state={};try{state=JSON.parse(localStorage.getItem(LOCAL)||'{}')}catch{}let recipes=[];try{recipes=JSON.parse(localStorage.getItem(CUSTOM)||'[]')}catch{}if(!Array.isArray(recipes))recipes=[];return {...state,customRecipes:recipes}}
function validPayload(v){return v&&typeof v==='object'&&!Array.isArray(v)&&v.weeks&&typeof v.weeks==='object'&&Array.isArray(v.customRecipes||[])}
function saveLocal(payload){if(!validPayload(payload))throw Error('Datos compartidos no válidos');muted=true;try{const {customRecipes,...state}=payload;localStorage.setItem(LOCAL,JSON.stringify(state));localStorage.setItem(CUSTOM,JSON.stringify(customRecipes||[]))}finally{muted=false}}
const originalSetItem=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){originalSetItem.call(this,k,v);if(!muted&&this===localStorage&&(k===LOCAL||k===CUSTOM)&&session&&activated&&revision!==null&&!conflict){dirty=true;clearTimeout(timer);timer=setTimeout(push,1200);status()}};
function status(){const b=$('#cloudSyncButton');if(!b)return;b.textContent=conflict?'⚠ Conflicto':dirty?'☁ Guardando…':session&&activated&&revision!==null?'☁ Familia conectada':session?'☁ Iniciar sincronización':'☁ Conectar familia'}
function persistSession(){if(session)sessionStorage.setItem(SESSION,JSON.stringify(session));else sessionStorage.removeItem(SESSION)}
async function ensureAuth(){if(!session)return false;if(session.expires_at&&Date.now()/1000>session.expires_at-75){let s=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token}),headers:{apikey:config.key,Authorization:''}});session=s;persistSession()}return true}
async function readRemote(){await ensureAuth();let rows=await request('/rest/v1/mi_menu_family_state?family_id=eq.'+encodeURIComponent(config.family)+'&select=payload,revision');if(!Array.isArray(rows)||rows.length!==1)throw Error('No tienes acceso a esta familia o no existe su registro');return rows[0]}
async function login(){try{if(session)throw Error('Cierra sesión antes de iniciar con otra cuenta');if(!config.url||!config.key||!config.family)throw Error('Guarda primero la configuración');let email=$('#cloudEmail').value.trim(),password=$('#cloudPassword').value;if(!email||!password)throw Error('Introduce correo y contraseña');const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password}),headers:{apikey:config.key,Authorization:''}});session=s;activated=false;sessionStorage.removeItem(READY);persistSession();const row=await readRemote();revision=row.revision;remoteSnapshot=row.payload;dirty=false;conflict=false;close();showWelcome();status()}catch(e){session=null;persistSession();alert('No se pudo iniciar sesión: '+e.message);status()}}
function close(){const d=$('#cloudDialog');if(d)d.remove()}
function open(){close();let div=document.createElement('div');div.id='cloudDialog';div.className='cloud-overlay';div.innerHTML=`<div class="cloud-card"><div class="cloud-head"><h2>☁ Mi Menú familiar</h2><button type="button" class="btn" id="cloudClose">Cerrar</button></div><p>Conecta tu cuenta y comparte menús, recetas personales y compras con los mismos permisos.</p><label>API URL<input id="cloudUrl" type="url" placeholder="https://xxxx.supabase.co"></label><label>Publishable key<input id="cloudKey" type="text" autocomplete="off" placeholder="sb_publishable_..."></label><label>Family ID<input id="cloudFamily" type="text" placeholder="UUID de familia"></label><button type="button" class="btn" id="cloudSaveConfig">Guardar configuración</button><hr><label>Correo de Mi Menú<input id="cloudEmail" type="email" autocomplete="username"></label><label>Contraseña de Mi Menú<input id="cloudPassword" type="password" autocomplete="current-password"></label><button type="button" class="btn mainbtn" id="cloudLogin">Iniciar sesión</button><button type="button" class="btn" id="cloudLogout">Cerrar sesión</button><p class="cloud-note">No introduzcas la contraseña de la base de datos ni claves secretas. Solo la clave pública.</p></div>`;document.body.append(div);
 $('#cloudUrl').value=config.url||'';$('#cloudKey').value=config.key||'';$('#cloudFamily').value=config.family||'';
 $('#cloudClose').onclick=close;$('#cloudSaveConfig').onclick=saveConfig;$('#cloudLogin').onclick=login;$('#cloudLogout').onclick=logout;
}
function saveConfig(){let u=$('#cloudUrl').value.trim(),key=$('#cloudKey').value.trim(),family=$('#cloudFamily').value.trim();if(!/^https:\/\/[\w.-]+\.supabase\.co\/?$/.test(u)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)||!/^[0-9a-f-]{36}$/i.test(family)){alert('Comprueba la API URL, la clave pública y el Family ID');return false}if(session&&(u!==config.url||family!==config.family||key!==config.key)){alert('Cierra sesión antes de cambiar la conexión');return false}config={url:u,key,family};localStorage.setItem(SETTINGS,JSON.stringify(config));alert('Configuración guardada');return true}
function showWelcome(){let d=document.createElement('div');d.id='cloudDialog';d.className='cloud-overlay';d.innerHTML=`<div class="cloud-card"><h2>¿Qué datos quieres usar?</h2><p>Has iniciado sesión. Para proteger tus menús, elige cómo empezar.</p><button type="button" class="btn mainbtn" id="cloudLoad">Cargar los datos familiares en este dispositivo</button><button type="button" class="btn" id="cloudUpload">Subir mis datos actuales a la familia</button><button type="button" class="btn" id="cloudLater">Decidir después</button><p class="cloud-note">Recomendación: en el dispositivo con las recetas y menús actuales, sube primero tus datos. En el segundo dispositivo, cárgalos desde la familia. Conserva tu copia de seguridad JSON.</p></div>`;document.body.append(d);$('#cloudLoad').onclick=loadFamily;$('#cloudUpload').onclick=uploadInitial;$('#cloudLater').onclick=()=>{close();status()}}
async function loadFamily(){try{const row=await readRemote();if(!validPayload(row.payload))throw Error('Los datos familiares no tienen formato válido');if(!confirm('¿Cargar los datos familiares? Sustituirá los datos locales de este dispositivo. Asegúrate de tener copia de seguridad.'))return;saveLocal(row.payload);revision=row.revision;remoteSnapshot=row.payload;dirty=false;conflict=false;activated=true;sessionStorage.setItem(READY,'yes');persistSession();location.reload()}catch(e){alert(e.message)}}
async function uploadInitial(){if(!confirm('¿Subir los datos de ESTE dispositivo como datos familiares? Se sustituirán los datos actualmente compartidos. Comprueba que este es el dispositivo principal y que tienes una copia de seguridad.'))return;try{let row=await readRemote();revision=row.revision;const payload=localSnapshot();if(!validPayload(payload))throw Error('Datos locales incompletos');await patch(payload,true);activated=true;sessionStorage.setItem(READY,'yes');close();startPoll();status();alert('Datos subidos a la familia. Ya puedes iniciar sesión desde el otro móvil.')}catch(e){alert('No se pudieron subir: '+e.message)}}
// Three-way merge: preserves independent edits, including products with stable IDs.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function merge(base,local,remote,path=''){
 if(same(local,remote))return local===undefined?undefined:structuredClone(local);
 if(same(local,base))return remote===undefined?undefined:structuredClone(remote);
 if(same(remote,base))return local===undefined?undefined:structuredClone(local);
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 if(plain(local)&&plain(remote)&&plain(base)){
  let result={};for(const k of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
   const b=base[k],l=local[k],r=remote[k];
   // Deletions are meaningful; don't silently resurrect removed slots or products.
   if(!(k in local)||!(k in remote)){
    if(!(k in local)&&!(k in remote))continue;
    if(!(k in local)){if(!(k in base)){result[k]=structuredClone(r);continue}if(same(r,b))continue;throw Error('Cambios simultáneos incompatibles en '+path+'/'+k)}
    if(!(k in base)){result[k]=structuredClone(l);continue}if(same(l,b))continue;throw Error('Cambios simultáneos incompatibles en '+path+'/'+k)
   }
   result[k]=merge(b,l,r,path+'/'+k)
  }return result
 }
 if(Array.isArray(local)&&Array.isArray(remote)&&Array.isArray(base)){
  const keyed=a=>a.every(x=>plain(x)&&typeof x.id==='string'||plain(x)&&typeof x.id==='number');
  if(keyed(local)&&keyed(remote)&&keyed(base)){
   const b=Object.fromEntries(base.map(x=>[String(x.id),x])),l=Object.fromEntries(local.map(x=>[String(x.id),x])),r=Object.fromEntries(remote.map(x=>[String(x.id),x]));
   const result=[];for(const id of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
    if(!(id in l)||!(id in r)){
     if(!(id in l)&&!(id in r))continue;
     if(!(id in l)){if(!(id in b)){result.push(structuredClone(r[id]));continue}if(same(r[id],b[id]))continue;throw Error('Conflicto al eliminar '+id)}
     if(!(id in b)){result.push(structuredClone(l[id]));continue}if(same(l[id],b[id]))continue;throw Error('Conflicto al eliminar '+id)
    }
    result.push(merge(b[id],l[id],r[id],path+'/'+id))
   }return result
  }
 }
 throw Error('Ambos dispositivos han modificado el mismo dato: '+(path||'raíz'))
}
function updateVisible(payload){
 // Do not interrupt an open recipe or product editor.
 const modal=document.querySelector('#modal');if(modal?.classList.contains('show'))return false;
 if(document.querySelector('#cloudDialog'))return false;
 const main=document.querySelector('#main');const oldY=window.scrollY,oldTop=main?.scrollTop||0;
 const currentPage=typeof page!=='undefined'?page:null;
 const currentWeek=typeof week!=='undefined'?week:null;
 const {customRecipes,...newState}=payload;
 // Update global lexical state used by the application, not just localStorage.
 if(typeof state!=='undefined')state=newState;
 if(typeof RECIPES!=='undefined'&&Array.isArray(customRecipes)){
  const oldPersonal=RECIPES.filter(r=>r.collection==='personal');
  const ids=new Set(customRecipes.map(r=>String(r.id)));
  for(let i=RECIPES.length-1;i>=0;i--)if(RECIPES[i].collection==='personal'&&!ids.has(String(RECIPES[i].id)))RECIPES.splice(i,1);
  for(const r of customRecipes){let idx=RECIPES.findIndex(x=>String(x.id)===String(r.id));if(idx>=0)Object.assign(RECIPES[idx],r);else RECIPES.push(r)}
 }
 try{if(currentPage==='shop'&&typeof window.renderShop==='function')window.renderShop();else if(currentPage==='week'&&typeof window.renderWeek==='function')window.renderWeek();else if(currentPage==='recipes'&&typeof window.renderRecipes==='function')window.renderRecipes();else if(currentPage==='history'&&typeof render==='function')render();}catch(e){console.warn('Mi Menú: actualización visual pendiente',e)}
 if(main)main.scrollTop=oldTop;
 requestAnimationFrame(()=>window.scrollTo(0,oldY));
 return true
}
function applyRemote(payload){saveLocal(payload);return updateVisible(payload)}
async function patch(payload,explicit=false){if(busy)throw Error('Sincronización ocupada');busy=true;try{
 await ensureAuth();let candidate=payload;
 for(let attempt=0;attempt<4;attempt++){
  const r=await request('/rest/v1/mi_menu_family_state?family_id=eq.'+encodeURIComponent(config.family)+'&revision=eq.'+revision,{method:'PATCH',headers:{...headers(),Prefer:'return=representation'},body:JSON.stringify({payload:candidate,revision:Number(revision)+1,updated_at:new Date().toISOString()})});
  if(Array.isArray(r)&&r.length===1){revision=r[0].revision;remoteSnapshot=candidate;conflict=false;
   if(same(localSnapshot(),payload)){if(!same(payload,candidate))applyRemote(candidate);dirty=false}
   else{dirty=!same(localSnapshot(),candidate);if(dirty){clearTimeout(timer);timer=setTimeout(push,600)}}status();return}
  // Someone wrote first: merge only independent edits and retry against latest revision.
  const row=await readRemote();
  try{candidate=merge(remoteSnapshot||row.payload,candidate,row.payload)}catch(e){conflict=true;dirty=true;throw e}
  revision=row.revision;remoteSnapshot=row.payload;
 }
 conflict=true;dirty=true;throw Error('Demasiados cambios simultáneos; no se ha sobrescrito ningún dato')
}finally{busy=false}}
async function push(){if(!session||!activated||revision===null||conflict||busy||!dirty)return;try{await patch(localSnapshot())}catch(e){conflict=true;status();console.warn('Mi Menú sync:',e.message);alert('No se han sincronizado los cambios: '+e.message)}}
async function poll(){if(!session||!activated||revision===null||busy||document.hidden||document.querySelector('#modal')?.classList.contains('show'))return;try{
 let row=await readRemote();if(Number(row.revision)===Number(revision))return;
 let local=localSnapshot(),incoming=row.payload;
 if(dirty){try{let combined=merge(remoteSnapshot||incoming,local,incoming);revision=row.revision;remoteSnapshot=incoming;applyRemote(combined);dirty=!same(combined,incoming);if(dirty){clearTimeout(timer);timer=setTimeout(push,300)}conflict=false;status()}catch(e){conflict=true;status();console.warn('Conflicto:',e.message)}return}
 if(document.querySelector('#cloudDialog'))return;
 revision=row.revision;remoteSnapshot=incoming;conflict=false;
 if(!same(incoming,local))applyRemote(incoming);status()
}catch(e){console.warn('Sincronización:',e.message)}}
function startPoll(){clearInterval(interval);interval=setInterval(poll,5000)}
function logout(){clearInterval(interval);clearTimeout(timer);session=null;activated=false;sessionStorage.removeItem(READY);revision=null;dirty=false;conflict=false;persistSession();close();status()}
function install(){const header=document.querySelector('.app header')||document.querySelector('header');if(!header)return;const button=document.createElement('button');button.type='button';button.id='cloudSyncButton';button.className='status';button.style.marginLeft='6px';button.onclick=()=>{if(conflict){if(confirm('Hay cambios simultáneos. ¿Descartar los cambios locales y cargar los datos de la familia?'))loadFamily();else open()}else open()};header.append(button);const css=document.createElement('style');css.textContent='.cloud-overlay{position:fixed;inset:0;background:#241b14aa;z-index:1000;display:flex;align-items:center;justify-content:center;padding:12px}.cloud-card{background:#f8f3ea;color:#574335;width:min(540px,100%);max-height:94dvh;overflow:auto;border-radius:16px;padding:20px}.cloud-head{display:flex;justify-content:space-between;align-items:center}.cloud-card label{display:block;font-weight:600;margin:12px 0}.cloud-card input{display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #b9aa98;border-radius:8px;background:white;color:#2e241e}.cloud-card button{margin:5px 4px 5px 0}.cloud-note{font-size:13px;color:#776654}.cloud-card hr{border:0;border-top:1px solid #d7c7b6;margin:15px 0}';document.head.append(css);status();if(session&&config.url&&config.key&&config.family){readRemote().then(row=>{revision=row.revision;remoteSnapshot=row.payload;if(activated)startPoll();else showWelcome();status()}).catch(()=>{logout()})}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
