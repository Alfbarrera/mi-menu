/* Mi Menú: lectura privada automática, solo DOM, nunca modifica recetas ni almacenamiento. */
(()=>{'use strict';
const CFG='mimenu-family-connection-v1',SES='mimenu-family-session-v1',PERSIST='mimenu-family-session-persistent-v1',BUCKET='mi-menu-fotos';
const urls=new Map(),pending=new Map();let scheduled=false;
function auth(){const c=JSON.parse(localStorage.getItem(CFG)||'{}');const s=JSON.parse(sessionStorage.getItem(SES)||localStorage.getItem(PERSIST)||'null');if(!c.url||!c.key||!s?.access_token)throw Error('No hay sesión familiar');return {base:String(c.url).replace(/\/$/,''),key:c.key,token:s.access_token}}
function recipes(){try{return JSON.parse(localStorage.getItem('mimenu-v9-recetas')||'[]')}catch{return []}}
function label(node){const card=node.closest('.tile,.meal,.mm-meal-btn,.mm-history-row,#dialog');if(!card)return '';const title=card.querySelector('b,.mm-meal-name,h2');return title?.textContent?.trim()||''}
async function fetchPhoto(r){const k=String(r.storageBucket)+'/'+String(r.storagePath);if(urls.has(k))return urls.get(k);if(pending.has(k))return pending.get(k);const promise=(async()=>{const a=auth(),path=r.storagePath.split('/').map(encodeURIComponent).join('/');const resp=await fetch(a.base+'/storage/v1/object/authenticated/'+BUCKET+'/'+path,{headers:{apikey:a.key,Authorization:'Bearer '+a.token},cache:'no-store'});if(!resp.ok)throw Error('Storage HTTP '+resp.status);const blob=await resp.blob();if(!blob.type.startsWith('image/'))throw Error('El objeto no es una imagen');const url=URL.createObjectURL(blob);urls.set(k,url);return url})();pending.set(k,promise);try{return await promise}finally{pending.delete(k)}}
async function hydrate(img,r){const k=BUCKET+'/'+r.storagePath;if(img.dataset.mmStorageKey===k)return;img.dataset.mmStorageKey=k;try{const url=await fetchPhoto(r);if(img.isConnected&&img.dataset.mmStorageKey===k)img.src=url}catch(e){delete img.dataset.mmStorageKey;console.warn('Mi Menú: fotografía privada no disponible',r.name,e.message)}}
function scan(){scheduled=false;const rs=recipes().filter(r=>r.collection==='personal'&&r.storageBucket===BUCKET&&typeof r.storagePath==='string'&&r.storagePath.startsWith('recetas/'));if(!rs.length)return;const byName=new Map();for(const r of rs){const name=String(r.name||'').trim();if(!byName.has(name))byName.set(name,r)}
for(const img of document.querySelectorAll('#main img,#dialog img')){const r=byName.get(label(img));if(!r)continue;if(img.dataset.mmStorageKey===BUCKET+'/'+r.storagePath)continue;hydrate(img,r)}}
function schedule(){if(scheduled)return;scheduled=true;setTimeout(scan,100)}
const observer=new MutationObserver(schedule);observer.observe(document.body,{subtree:true,childList:true});schedule();
window.addEventListener('pageshow',schedule);window.addEventListener('pagehide',()=>{for(const u of urls.values())URL.revokeObjectURL(u);urls.clear()});
})();
