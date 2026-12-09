/* Mi Menú: persiste sesión y confirmación de sincronización familiar.
   Se carga ANTES de mi-menu-cloud-sync.js. No guarda contraseñas. */
(()=>{'use strict';
const SESSION='mimenu-family-session-v1';
const SESSION_BACKUP='mimenu-family-session-persistent-v1';
const READY='mimenu-family-ready-v1';
const READY_BACKUP='mimenu-family-ready-persistent-v1';
const validSession=value=>{try{const s=JSON.parse(value);return typeof s?.access_token==='string'&&typeof s?.refresh_token==='string'}catch{return false}};
const set=Storage.prototype.setItem;
const remove=Storage.prototype.removeItem;
try{
 const active=sessionStorage.getItem(SESSION),saved=localStorage.getItem(SESSION_BACKUP);
 if(!active&&validSession(saved))set.call(sessionStorage,SESSION,saved);
 else if(validSession(active)&&!validSession(saved))set.call(localStorage,SESSION_BACKUP,active);
 // Restore the user's explicit initial choice, but only with a valid session.
 const hasSession=validSession(sessionStorage.getItem(SESSION));
 if(hasSession&&localStorage.getItem(READY_BACKUP)==='yes')set.call(sessionStorage,READY,'yes');
 else if(hasSession&&sessionStorage.getItem(READY)==='yes')set.call(localStorage,READY_BACKUP,'yes');
}catch(e){console.warn('Mi Menú: no se pudo restaurar la sesión',e)}
Storage.prototype.setItem=function(k,v){set.call(this,k,v);
 if(this!==sessionStorage)return;
 if(k===SESSION&&validSession(v))set.call(localStorage,SESSION_BACKUP,v);
 if(k===READY){if(v==='yes')set.call(localStorage,READY_BACKUP,'yes');else remove.call(localStorage,READY_BACKUP)}
};
Storage.prototype.removeItem=function(k){remove.call(this,k);
 if(this!==sessionStorage)return;
 if(k===SESSION){remove.call(localStorage,SESSION_BACKUP);remove.call(localStorage,READY_BACKUP)}
 if(k===READY)remove.call(localStorage,READY_BACKUP)
};
})();
