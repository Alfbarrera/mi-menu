/* Mi Menú: auditoría previa a migración. Solo lectura: sin escrituras locales ni remotas. */
(()=>{'use strict';
const CFG='mimenu-family-connection-v1',SES='mimenu-family-session-v1',LOCAL='mimenu-v9-recetas';
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const btn=make('button','Auditar migración (solo lectura)');btn.type='button';btn.className='btn';btn.style.margin='8px';
(document.querySelector('.app header')||document.querySelector('header')||document.body).append(btn);
btn.addEventListener('click',()=>{
 if(document.getElementById('mmAuditOverlay'))return;
 const overlay=make('div');overlay.id='mmAuditOverlay';overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#0009;display:flex;justify-content:center;align-items:center;padding:12px';
 const box=make('section');box.style.cssText='background:#fff;color:#222;border-radius:12px;padding:18px;max-width:640px;width:100%;max-height:90vh;overflow:auto;font:15px system-ui';
 box.append(make('h2','Auditoría previa, sin cambios'),make('p','Selecciona la copia completa y las referencias verificadas. Los archivos se leen solo en este navegador; no se suben.'));
 function picker(label){const l=make('label',label);l.style.cssText='display:block;margin:12px 0';const i=make('input');i.type='file';i.accept='.json,application/json';i.style.cssText='display:block;width:100%;margin-top:5px';l.append(i);box.append(l);return i}
 const backup=picker('1. mi-menu-familiar-completo (2).json');const refs=picker('2. mi-menu-referencias-verificadas.json');
 const run=make('button','Comprobar sin modificar');run.type='button';run.style.cssText='padding:10px;margin:8px 8px 8px 0';const close=make('button','Cerrar');close.type='button';close.style.cssText='padding:10px';const out=make('pre','Esperando archivos.');out.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f5f5;padding:12px;border-radius:8px';out.setAttribute('aria-live','polite');box.append(run,close,out);overlay.append(box);document.body.append(overlay);
 close.addEventListener('click',()=>{if(!run.disabled)overlay.remove()});
 const ids=(a,k)=>new Set(a.map(x=>String(x[k])));
 const unique=(a,k)=>ids(a,k).size===a.length;
 const compare=(a,b)=>{const sa=ids(a,'id'),sb=ids(b,'id');return {onlyA:[...sa].filter(x=>!sb.has(x)),onlyB:[...sb].filter(x=>!sa.has(x)),both:[...sa].filter(x=>sb.has(x))}};
 run.addEventListener('click',async()=>{
  run.disabled=true;out.textContent='Leyendo datos...';
  try{
   if(!backup.files[0]||!refs.files[0])throw Error('Selecciona ambos archivos JSON.');
   const [b,m]=await Promise.all([backup.files[0].text().then(JSON.parse),refs.files[0].text().then(JSON.parse)]);
   const base=b.customRecipes,photos=m.photos;
   if(!Array.isArray(base)||!Array.isArray(photos)||m.format!=='mi-menu-storage-references-v2'||m.bucket!=='mi-menu-fotos'||m.count!==photos.length)throw Error('La copia o el manifiesto no tienen el formato esperado.');
   if(!unique(base,'id')||!unique(photos,'sourceId')||!unique(photos,'recipeId')||!unique(photos,'path'))throw Error('Hay identificadores o rutas duplicadas. No continuar.');
   const original=ids(base,'id');const matched=photos.filter(p=>original.has(String(p.recipeId))&&base.some(r=>String(r.id)===String(p.recipeId)&&String(r.sourceId)===String(p.sourceId))&&p.path.startsWith('recetas/')&&Number(p.bytes)>0);
   let local;try{local=JSON.parse(localStorage.getItem(LOCAL)||'null')}catch{throw Error('No se puede leer el JSON de recetas de Chrome')}
   if(!Array.isArray(local))throw Error('Chrome no contiene una lista de recetas válida');
   const lc=compare(base,local);
   let lines=[`COPIA: ${base.length} recetas, IDs únicos.`,`REFERENCIAS: ${photos.length}; correspondencias correctas con copia: ${matched.length}.`,`CHROME: ${local.length} recetas.`,`En copia y Chrome: ${lc.both.length}; solo en copia: ${lc.onlyA.length}; solo en Chrome: ${lc.onlyB.length}.`];
   if(lc.onlyA.length)lines.push('IDs solo en copia (primeros 12): '+lc.onlyA.slice(0,12).join(', '));
   if(lc.onlyB.length)lines.push('IDs solo en Chrome (primeros 12): '+lc.onlyB.slice(0,12).join(', '));
   const cfg=JSON.parse(localStorage.getItem(CFG)||'{}'),ses=JSON.parse(sessionStorage.getItem(SES)||'null');
   if(!cfg.url||!cfg.key||!cfg.family||!ses?.access_token){lines.push('SUPABASE: no se pudo consultar. Abre sesión familiar en Mi Menú y repite la auditoría.');out.textContent=lines.join('\n');return}
   const u=String(cfg.url).replace(/\/$/,'');if(!/^https:\/\/[\w.-]+\.supabase\.co$/.test(u))throw Error('URL de Supabase no válida');
   const q=u+'/rest/v1/mi_menu_family_state?family_id=eq.'+encodeURIComponent(cfg.family)+'&select=payload,revision';
   const resp=await fetch(q,{method:'GET',headers:{apikey:cfg.key,Authorization:'Bearer '+ses.access_token,Accept:'application/json'},cache:'no-store'});
   if(!resp.ok)throw Error('Lectura de Supabase fallida (HTTP '+resp.status+'). No se ha escrito nada.');
   const rows=await resp.json();if(!Array.isArray(rows)||rows.length!==1||!Array.isArray(rows[0].payload?.customRecipes))throw Error('Respuesta remota inesperada');
   const remote=rows[0].payload.customRecipes,rc=compare(base,remote),lr=compare(local,remote);
   lines.push(`SUPABASE: ${remote.length} recetas; revisión ${rows[0].revision}.`,`En copia y Supabase: ${rc.both.length}; solo en copia: ${rc.onlyA.length}; solo en Supabase: ${rc.onlyB.length}.`,`En Chrome y Supabase: ${lr.both.length}; solo en Chrome: ${lr.onlyA.length}; solo en Supabase: ${lr.onlyB.length}.`);
   if(rc.onlyA.length)lines.push('IDs solo en copia frente a Supabase (primeros 12): '+rc.onlyA.slice(0,12).join(', '));
   if(rc.onlyB.length)lines.push('IDs solo en Supabase frente a copia (primeros 12): '+rc.onlyB.slice(0,12).join(', '));
   const remoteById=new Map(remote.map(r=>[String(r.id),r]));let changed=0;for(const r of base){const rr=remoteById.get(String(r.id));if(rr&&JSON.stringify(r)!==JSON.stringify(rr))changed++}
   lines.push(`Recetas con el mismo ID pero contenido diferente entre copia y Supabase: ${changed}.`);
   lines.push('RESULTADO: solo diagnóstico. No se han guardado ni sustituido recetas o imágenes.');
   out.textContent=lines.join('\n');
  }catch(e){out.textContent='AUDITORÍA INCOMPLETA: '+e.message+'\nNo se han realizado escrituras.'}
  finally{run.disabled=false}
 });
});
})();
