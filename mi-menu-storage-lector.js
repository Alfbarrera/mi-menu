/* Mi Menú - Fase 2: verificación de lectura privada y preparación de referencias.
   Solo lectura: no altera localStorage, recetas ni payload de Supabase. */
(()=>{'use strict';
const BUCKET='mi-menu-fotos',CFG='mimenu-family-connection-v1',SES='mimenu-family-session-v1';
const $=s=>document.querySelector(s);let manifest=null,checked=new Map(),busy=false;
const settings=()=>{try{return JSON.parse(localStorage.getItem(CFG)||'{}')}catch{return {}}};
const session=()=>{try{return JSON.parse(sessionStorage.getItem(SES)||localStorage.getItem('mimenu-family-session-persistent-v1')||'null')}catch{return null}};
function auth(){const c=settings(),s=session();if(!c.url||!c.key||!s?.access_token)throw Error('No encuentro la sesión familiar. Abre Mi Menú con Familia conectada.');return {base:String(c.url).replace(/\/$/,''),key:c.key,token:s.access_token}}
function status(t){$('#mmP2Status').textContent=t}
async function check(item){
  // Use the authenticated download endpoint, already verified in phase 1.
  // No signed URL or relative URL reconstruction is needed.
  const a=auth();
  const encoded=item.path.split('/').map(encodeURIComponent).join('/');
  let response;
  try{
    response=await fetch(a.base+'/storage/v1/object/authenticated/'+BUCKET+'/'+encoded,{
      method:'GET',cache:'no-store',headers:{apikey:a.key,Authorization:'Bearer '+a.token}
    });
  }catch(e){throw Error('No se pudo conectar con Storage: '+e.message)}
  if(!response.ok)throw Error('Descarga privada HTTP '+response.status+': '+(await response.text()).slice(0,200));
  const blob=await response.blob();
  if(blob.size!==item.bytes)throw Error('Tamaño distinto: '+blob.size+' frente a '+item.bytes);
  const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer());
  const jpg=bytes[0]===255&&bytes[1]===216;
  const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;
  const webp=String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  if(!jpg&&!png&&!webp)throw Error('La cabecera del archivo no corresponde a una imagen');
  checked.set(item.sourceId,{sourceId:item.sourceId,recipeId:item.recipeId,path:item.path,bytes:blob.size});
  return blob
}
function download(value,name){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function open(){if($('#mmP2'))return;const overlay=document.createElement('div');overlay.id='mmP2';overlay.innerHTML=`<section class="mmP2card"><h2>Fotografías privadas · Fase 2</h2><p>Comprobaremos que Mi Menú puede leer las imágenes de Storage sin hacerlas públicas. <strong>No cambiaremos todavía las recetas ni sus fotografías locales.</strong></p><label>Manifiesto de fotografías<input id="mmP2File" type="file" accept=".json,application/json"></label><p id="mmP2Count"></p><button id="mmP2One" type="button" disabled>Verificar y mostrar una foto</button><button id="mmP2All" type="button" disabled>Verificar las 177 fotos</button><button id="mmP2Export" type="button" disabled>Exportar referencias verificadas</button><button id="mmP2Close" type="button">Cerrar</button><div id="mmP2Preview"></div><pre id="mmP2Status" role="status">Esperando manifiesto. No se ha modificado ningún dato.</pre></section>`;document.body.append(overlay);const css=document.createElement('style');css.textContent='#mmP2{position:fixed;inset:0;background:#201b18bb;z-index:9999;display:flex;justify-content:center;align-items:center;padding:12px}.mmP2card{background:#f6f0e7;color:#302a24;border-radius:16px;padding:20px;width:min(670px,100%);max-height:94dvh;overflow:auto;font:15px system-ui}.mmP2card label{display:block;margin:12px 0}.mmP2card input{display:block;margin-top:8px;max-width:100%}.mmP2card button{background:#59715f;color:white;border:0;border-radius:8px;padding:10px;margin:5px 4px 5px 0;cursor:pointer}.mmP2card button:disabled{opacity:.45}.mmP2card pre{white-space:pre-wrap;background:#fffaf3;padding:12px;border-radius:9px}.mmP2card img{display:block;max-width:min(100%,400px);max-height:260px;object-fit:contain;margin:12px auto}';document.head.append(css);
$('#mmP2Close').onclick=()=>{if(busy)return alert('Espera a que termine la comprobación');overlay.remove()};
$('#mmP2File').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;const j=JSON.parse(await f.text());if(j.format!=='mi-menu-storage-manifest-v1'||j.bucket!==BUCKET||!Array.isArray(j.photos))throw Error('Formato de manifiesto incorrecto');if(j.verified!==j.photos.length)throw Error('El número de verificadas no coincide');const ids=new Set(),paths=new Set();for(const x of j.photos){if(!x.sourceId||!x.path?.startsWith('recetas/')||!Number.isSafeInteger(x.bytes)||x.bytes<=0||ids.has(x.sourceId)||paths.has(x.path))throw Error('Hay identificadores, rutas o tamaños inválidos o duplicados');ids.add(x.sourceId);paths.add(x.path)}manifest=j;checked.clear();$('#mmP2Count').textContent=`${j.photos.length} fotografías únicas registradas en ${BUCKET}.`;$('#mmP2One').disabled=false;$('#mmP2All').disabled=false;$('#mmP2Export').disabled=true;status('Manifiesto válido. Ninguna receta modificada.')}catch(err){manifest=null;status('Error: '+err.message)}};
$('#mmP2One').onclick=async()=>{busy=true;try{const item=manifest.photos[0],blob=await check(item),url=URL.createObjectURL(blob),image=document.createElement('img');image.src=url;image.alt='Fotografía privada de '+item.name;image.onload=()=>setTimeout(()=>URL.revokeObjectURL(url),30000);image.onerror=()=>status('La imagen se ha descargado, pero el navegador no puede mostrarla.');$('#mmP2Preview').replaceChildren(image);$('#mmP2Export').disabled=false;status('Primera fotografía verificada y mostrada desde Storage: '+item.name+'\nComprobado: '+checked.size+' de '+manifest.photos.length+'.')}catch(e){status('Error de lectura privada: '+e.message)}finally{busy=false}};
$('#mmP2All').onclick=async()=>{if(!manifest)return;busy=true;$('#mmP2All').disabled=true;let failed=0;for(const item of manifest.photos){if(checked.has(item.sourceId))continue;try{await check(item)}catch(e){failed++;status('Detenido en '+item.name+': '+e.message);break}if(checked.size%10===0)status('Verificadas '+checked.size+' de '+manifest.photos.length)}busy=false;$('#mmP2All').disabled=false;$('#mmP2Export').disabled=checked.size===0;status('Verificadas '+checked.size+' de '+manifest.photos.length+'. Errores: '+failed+'.\nNo se ha cambiado la biblioteca ni Supabase.')};
$('#mmP2Export').onclick=()=>{if(checked.size!==manifest.photos.length){alert('Para exportar todas las referencias, primero verifica las fotografías restantes.');return}download({format:'mi-menu-storage-references-v2',bucket:BUCKET,count:checked.size,photos:[...checked.values()]},'mi-menu-referencias-verificadas.json');status('Referencias exportadas. NO las restaures como copia de Mi Menú. El siguiente paso será adaptar el lector de imágenes y migrar los datos sin sobrescribir la nube.')};
}
const btn=document.createElement('button');btn.type='button';btn.className='btn';btn.textContent='Comprobar fotos privadas';btn.style.margin='8px';btn.onclick=open;(document.querySelector('.app header')||document.querySelector('header')||document.body).append(btn);
})();
