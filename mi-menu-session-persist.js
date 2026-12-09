/* Persist only Supabase session tokens already issued by Supabase.
   Must load before mi-menu-cloud-sync.js. Never stores passwords. */
(()=>{'use strict';
const KEY='mimenu-family-session-v1';
const BACKUP='mimenu-family-session-persistent-v1';
try{
 const current=sessionStorage.getItem(KEY);
 const saved=localStorage.getItem(BACKUP);
 if(!current&&saved){const parsed=JSON.parse(saved);if(parsed&&typeof parsed.access_token==='string'&&typeof parsed.refresh_token==='string')sessionStorage.setItem(KEY,saved)}
 else if(current&&!saved){const parsed=JSON.parse(current);if(parsed?.access_token&&parsed?.refresh_token)localStorage.setItem(BACKUP,current)}
}catch(e){console.warn('Mi Menú: no se pudo restaurar la sesión persistente',e)}
const originalSet=Storage.prototype.setItem;
const originalRemove=Storage.prototype.removeItem;
Storage.prototype.setItem=function(k,v){originalSet.call(this,k,v);if(this===sessionStorage&&k===KEY){try{const parsed=JSON.parse(v);if(parsed?.access_token&&parsed?.refresh_token)originalSet.call(localStorage,BACKUP,v)}catch{}}};
Storage.prototype.removeItem=function(k){originalRemove.call(this,k);if(this===sessionStorage&&k===KEY)originalRemove.call(localStorage,BACKUP)};
})();
