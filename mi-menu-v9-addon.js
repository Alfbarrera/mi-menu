/* Mi Menú 9 - extensión local, carga DESPUÉS de app.js. No sustituye la biblioteca nutricional. */
(()=>{
'use strict';
const KEY='mimenu-v9-recetas';
const CATS=['desayuno','comida','merienda','cena'];
const LABEL={desayuno:'Desayuno',comida:'Comida',merienda:'Merienda',cena:'Cena'};
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let extras=[];try{extras=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}
if(!Array.isArray(extras))extras=[];
const known=new Set(RECIPES.map(r=>r.id));
function store(){try{localStorage.setItem(KEY,JSON.stringify(extras))}catch(e){alert('No hay espacio para guardar esta receta. Reduce la imagen o exporta tus datos.')}}
function refresh(){
  // Supabase writes newly synchronized personal recipes to localStorage after this
  // module has initialized. Always re-read that storage before rendering the library.
  let latest=[];try{latest=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}
  if(!Array.isArray(latest))return;
  const byId=new Map(latest.map(r=>[String(r.id),r]));
  // Preserve the original nutritional recipes, and reconcile only personal ones.
  for(let i=RECIPES.length-1;i>=0;i--){const r=RECIPES[i];if(r.collection==='personal'&&!byId.has(String(r.id))){RECIPES.splice(i,1);known.delete(r.id)}}
  for(const r of latest){const index=RECIPES.findIndex(x=>String(x.id)===String(r.id));if(index<0){RECIPES.push(r);known.add(r.id)}else if(RECIPES[index].collection==='personal'){Object.assign(RECIPES[index],r)}}
  extras=latest;
 }
refresh();
const baseRenderRecipes=renderRecipes,basePicker=picker,baseGenerate=generate,baseSettings=settings,baseApplySettings=applySettings,baseRenderWeek=renderWeek,baseBackup=backup,baseRestoreFile=restoreFile;
const pickCollection=r=>r.collection||'nutricional';
let libraryCollection='nutricional';
function collectionForWeek(){return w().collection||'nutricional'}
function allowed(r){let col=collectionForWeek();return col==='todas'||pickCollection(r)===col}
function withFilteredRecipes(fn){refresh();const hidden=[];for(let i=RECIPES.length-1;i>=0;i--)if(!allowed(RECIPES[i]))hidden.push([i,RECIPES.splice(i,1)[0]]);try{return fn()}finally{hidden.sort((a,b)=>a[0]-b[0]).forEach(([i,r])=>RECIPES.splice(i,0,r))}}
// Selection and automatic generation respect collection, including favorites and exclusions.
window.picker=function(){return withFilteredRecipes(()=>basePicker())};
window.generate=function(){return withFilteredRecipes(()=>baseGenerate())};
// Library: preserve existing filters and editing, but offer collection tabs and new recipe actions.
window.renderRecipes=function(){
 refresh();const hidden=[];if(libraryCollection!=='todas')for(let i=RECIPES.length-1;i>=0;i--)if(pickCollection(RECIPES[i])!==libraryCollection)hidden.push([i,RECIPES.splice(i,1)[0]]);
 try{baseRenderRecipes()}finally{hidden.sort((a,b)=>a[0]-b[0]).forEach(([i,r])=>RECIPES.splice(i,0,r))}
 const content=document.querySelector('#main');if(!content)return;
 const bar=document.createElement('div');bar.className='v9bar';bar.innerHTML=`<div class="v9tabs">${[['nutricional','🥗 Plan nutricional'],['personal','👨‍🍳 Mis recetas'],['todas','🍽️ Todas']].map(([k,v])=>`<button type="button" class="btn ${libraryCollection===k?'active':''}" data-collection="${k}">${v}</button>`).join('')}</div><button class="btn mainbtn" type="button" id="v9add">＋ Añadir receta</button>`;
 content.prepend(bar);
 bar.querySelectorAll('[data-collection]').forEach(b=>b.addEventListener('click',()=>{libraryCollection=b.dataset.collection;window.renderRecipes()}));
 bar.querySelector('#v9add').addEventListener('click',showAdd);
};
// Set collection on each week without touching any other setting.
window.settings=function(){baseSettings();const dialog=document.querySelector('#dialog');if(!dialog)return;const wrapper=document.createElement('label');wrapper.className='field';wrapper.innerHTML=`Colección para esta semana<select id="v9weekcollection"><option value="nutricional">🥗 Plan nutricional</option><option value="personal">👨‍🍳 Mis recetas</option><option value="todas">🍽️ Combinada</option></select>`;
 const button=[...dialog.querySelectorAll('button')].find(x=>/Guardar/.test(x.textContent));if(button)button.before(wrapper);else dialog.append(wrapper);
 wrapper.querySelector('select').value=collectionForWeek();
};
window.applySettings=function(){const sel=document.querySelector('#v9weekcollection');const value=sel?.value;const result=baseApplySettings();if(value&&CATS.length){w().collection=value;save();render()}return result};
// Show per-slot diners controls next to each selected dish in BOTH calendar views.
function enhanceWeek(){const root=document.querySelector('#main');if(!root)return;root.querySelectorAll('button[onclick^="choose("]').forEach(btn=>{
 const m=btn.getAttribute('onclick').match(/choose\((\d+),\s*'([^']+)'\)/);if(!m)return;
 const dayIndex=Number(m[1]),cat=m[2],s=slot(dayIndex,cat);if(!s)return;
 const wrap=document.createElement('div');wrap.className='v9slot';btn.parentNode.insertBefore(wrap,btn);wrap.append(btn);
 const control=document.createElement('label');control.className='v9people';control.innerHTML=`👥 <select aria-label="Comensales de ${LABEL[cat]} del ${dayIndex+1}" title="Comensales de este plato">${Array.from({length:16},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select>`;
 const select=control.querySelector('select');select.value=String(s.people||w().people);
 select.addEventListener('change',()=>{let n=Number(select.value);if(!Number.isInteger(n)||n<1||n>16)return;s.people=n;s.peopleOverride=true;save();render()});
 wrap.append(control);
 });}
window.renderWeek=function(){refresh();baseRenderWeek();enhanceWeek()};

// Edit and delete personal recipes from the ordinary recipe detail.
const baseDetail=window.detail;
function personalById(id){refresh();return extras.find(r=>String(r.id)===String(id))}
function personalDetail(id,from=false,editing=false){
 const r=personalById(id);if(!r)return baseDetail(id,from,editing);
 const custom=state.custom[id]||{},slotValue=target&&slot(target.i,target.m);
 const title=editing?`<label class="field">Título<input id="v9editname" maxlength="180" value="${escapeHTML(r.name)}"></label>`:`<h2>${escapeHTML(r.name)}</h2>`;
 const category=editing?`<label class="field">Categoría<select id="v9editcat"><option value="">Sin clasificar</option>${CATS.map(x=>`<option value="${x}" ${r.category===x?'selected':''}>${LABEL[x]}</option>`).join('')}</select></label>`:`<p class="muted">${r.category&&LABEL[r.category]?LABEL[r.category]:'Sin clasificar'}${r.subcategory?' · '+(r.subcategory==='dulce'?'Dulce':'Salado'):''}</p>`;
 const subtype=editing?`<label class="field">Tipo<select id="v9editsub"><option value="">Sin especificar</option><option value="dulce" ${r.subcategory==='dulce'?'selected':''}>Dulce</option><option value="salado" ${r.subcategory==='salado'?'selected':''}>Salado</option></select></label>`:'';
 modal(`<div class="row between"><div>${title}${category}</div><button class="btn" type="button" onclick="${from?'picker()':'dismissDialog()'}">Volver</button></div><img src="${escapeHTML(r.image||'recipe-placeholder.svg')}" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px">${subtype}${editing?`<label class="field">Raciones originales<input id="v9editservings" type="number" min="1" max="50" placeholder="Sin especificar" value="${r.servingsOriginal??''}"></label><label class="field">Las cantidades escritas corresponden a<select id="v9editbasis"><option value="original" ${r.quantityBasis==='original'?'selected':''}>La receta completa (raciones originales)</option><option value="perPerson" ${r.quantityBasis!=='original'?'selected':''}>Una persona (formato antiguo)</option></select></label>`:`<p class="muted">Raciones originales: ${r.servingsOriginal??'sin especificar'} · Cantidades: ${r.quantityBasis==='original'?'receta completa':'por persona (formato antiguo)'}</p>`}<div class="row" style="margin-top:9px"><button class="btn" onclick="toggle('fav',${id});detail(${id},${from},${editing})">${state.fav.includes(id)?'♥ Favorita':'♡ Favorita'}</button><button class="btn" onclick="toggle('excluded',${id});detail(${id},${from},${editing})">${state.excluded.includes(id)?'Recuperar':'🚫 No incluir'}</button></div><label class="field">Ingredientes, uno por línea<input type="hidden" id="rid" value="${id}"><textarea id="ings" ${editing?'':'readonly'}>${escapeHTML((custom.ingredients||r.ingredients||[]).join('\n'))}</textarea></label><label class="field">Elaboración / notas<textarea id="steps" ${editing?'':'readonly'}>${escapeHTML(custom.steps??r.steps??'')}</textarea></label>${slotValue&&String(slotValue.id)===String(id)?`<label class="field">Comensales de este plato<input type="number" id="slotpeople" min="1" max="30" value="${slotValue.people||w().people}"></label>`:''}${editing?`<div class="row"><button class="btn mainbtn" onclick="savePersonalDetail(${id},${from})">💾 Guardar</button><button class="btn" onclick="cancelEdit(${id},${from})">Cancelar edición</button></div>`:`<div class="row"><button class="btn mainbtn" onclick="detail(${id},${from},true)">✏️ Editar</button><button class="btn danger" onclick="deletePersonalRecipe(${id})">🗑 Eliminar receta</button>${from?`<button class="btn" onclick="assign(${id})">Elegir plato</button>`:''}</div>`}`)
}
window.detail=function(id,from=false,editing=false){return personalById(id)?personalDetail(id,from,editing):baseDetail(id,from,editing)};
window.savePersonalDetail=function(id,from=false){
 const r=personalById(id);if(!r)return;
 const name=document.querySelector('#v9editname')?.value.trim(),category=document.querySelector('#v9editcat')?.value||'',subcategory=document.querySelector('#v9editsub')?.value||'';
 const ingredients=document.querySelector('#ings').value.split('\n').map(x=>x.trim()).filter(Boolean),steps=document.querySelector('#steps').value.trim();
 if(!name)return alert('El título no puede quedar vacío');if(!CATS.includes(category)&&category!=='')return alert('Categoría no válida');if(!['','dulce','salado'].includes(subcategory))return alert('Tipo no válido');
 if(document.querySelector('#slotpeople')){const n=Number(document.querySelector('#slotpeople').value);if(!Number.isInteger(n)||n<1||n>30)return alert('Comensales no válidos');const current=slot(target.i,target.m);if(current){current.people=n;current.peopleOverride=true}}
 const servingsText=document.querySelector('#v9editservings')?.value.trim()??'';const servings=servingsText===''?null:Number(servingsText);if(servings!==null&&(!Number.isInteger(servings)||servings<1||servings>50))return alert('Las raciones deben estar entre 1 y 50');r.servingsOriginal=servings;r.quantityBasis=document.querySelector('#v9editbasis')?.value==='original'?'original':'perPerson';r.name=name;r.category=category||'sin clasificar';r.subcategory=subcategory;r.ingredients=ingredients;r.steps=steps;delete state.custom[id];
 store();refresh();save();if(from)picker();else{dismissDialog();window.renderRecipes()}
};
window.deletePersonalRecipe=function(id){
 const r=personalById(id);if(!r)return alert('La receta ya no existe');
 if(!confirm(`¿Eliminar definitivamente "${r.name}" de Mis recetas? También se quitará de las semanas donde esté planificada.`))return;
 extras=extras.filter(x=>String(x.id)!==String(id));
 for(const weekData of Object.values(state.weeks||{}))for(const [slotKey,value] of Object.entries(weekData.slots||{}))if(String(value?.id)===String(id))delete weekData.slots[slotKey];
 state.fav=(state.fav||[]).filter(x=>String(x)!==String(id));state.excluded=(state.excluded||[]).filter(x=>String(x)!==String(id));delete state.custom[id];
 store();refresh();save();dismissDialog();libraryCollection='personal';window.renderRecipes();alert('Receta eliminada de Mis recetas')
};

function showAdd(){refresh();
 const dialog=document.querySelector('#dialog');if(!dialog)return;
 document.querySelector('#modal').classList.add('show');
 dialog.innerHTML=`<h2>➕ Añadir a Mis recetas</h2><p>Importa desde una web compatible, introduce una receta o duplica una existente.</p><div class="v9tabs"><button class="btn" type="button" id="v9urltab">🔗 Enlace</button><button class="btn" type="button" id="v9manualtab">✏️ Manual</button><button class="btn" type="button" id="v9assisttab">📋 Pegar texto</button><button class="btn" type="button" id="v9copytab">📋 Duplicar</button></div><div id="v9form"></div><button class="btn" type="button" id="v9close">Cerrar</button>`;
 dialog.querySelector('#v9close').onclick=()=>document.querySelector('#modal').classList.remove('show');
 dialog.querySelector('#v9urltab').onclick=()=>showURL();dialog.querySelector('#v9manualtab').onclick=()=>editForm();dialog.querySelector('#v9assisttab').onclick=()=>showAssisted();dialog.querySelector('#v9copytab').onclick=()=>showCopy();showURL();
}
function showURL(){const host=document.querySelector('#v9form');const configured=localStorage.getItem('mimenu-import-service')||'';host.innerHTML=`<label class="field">Dirección del servicio de importación (se configura una sola vez)<input id="v9service" type="url" placeholder="https://mi-menu-importador.tucuenta.workers.dev" value="${escapeHTML(configured)}"></label><label class="field">Enlace de la receta<input id="v9url" type="url" placeholder="https://ejemplo.com/receta"></label><button type="button" class="btn mainbtn" id="v9import">Importar desde enlace</button><div class="notice" id="v9notice">Para importar webs que bloquean el navegador, usa el servicio Cloudflare Worker incluido en el paquete. No necesitas Supabase.</div>`;host.querySelector('#v9import').onclick=importURL}
function normalizeRecipeObject(o){if(Array.isArray(o))o=o.find(x=>o&&(/Recipe$/.test(String(o['@type']))||String(o['@type']).includes('Recipe')))||o[0];if(!o||typeof o!=='object')return null;let type=o['@type'];if(!(Array.isArray(type)?type.includes('Recipe'):String(type||'').includes('Recipe')))return null;let steps=o.recipeInstructions||[];if(typeof steps==='string')steps=[steps];const name=o.name||'';const ingredients=Array.isArray(o.recipeIngredient)?o.recipeIngredient:[];const image=typeof o.image==='string'?o.image:Array.isArray(o.image)?(typeof o.image[0]==='string'?o.image[0]:o.image[0]?.url):o.image?.url;let yieldText=String(Array.isArray(o.recipeYield)?o.recipeYield[0]??'':o.recipeYield??'');let servings=Number((yieldText.match(/\d+/)||[])[0]);return {name:String(name),ingredients:ingredients.map(String),steps:steps.map(x=>typeof x==='string'?x:x.text||'').filter(Boolean).join('\n'),imageUrl:image||'',servings:Number.isFinite(servings)&&servings>0?servings:null}}
function findRecipe(data){if(!data)return null;if(Array.isArray(data)){for(const x of data){let r=findRecipe(x);if(r)return r}return null}let r=normalizeRecipeObject(data);if(r)return r;if(data['@graph'])return findRecipe(data['@graph']);return null}
// Clean invisible characters introduced by mobile copy/paste, without changing the actual URL.
function cleanImportAddress(value){return String(value??'').replace(/[\u200B-\u200D\uFEFF\u2060]/g,'').trim()}
function checkedImportURL(value,label){
 const cleaned=cleanImportAddress(value);
 if(!cleaned)throw Error('Falta '+label+'. Comprueba el campo correspondiente');
 let parsed;
 try{parsed=new URL(cleaned)}catch{throw Error('La '+label+' no es una URL válida. Revisa que empiece por https:// y no tenga espacios dentro')}
 if(parsed.protocol!=='https:')throw Error('La '+label+' debe empezar por https://');
 return parsed;
}
async function importURL(){
 const notice=document.querySelector('#v9notice');
 const urlField=document.querySelector('#v9url'),serviceField=document.querySelector('#v9service');
 try{
  const target=checkedImportURL(urlField?.value,'dirección de la receta');
  const endpoint=checkedImportURL(serviceField?.value,'dirección del servicio de importación');
  if(!endpoint.hostname.endsWith('.workers.dev'))throw Error('Indica la dirección workers.dev de tu servicio Cloudflare');
  localStorage.setItem('mimenu-import-service',endpoint.origin);
  notice.textContent='Consultando la página desde el importador…';
  const requestURL=endpoint.origin+'/import?url='+encodeURIComponent(target.href);
  let response;
  try{response=await fetch(requestURL)}catch(e){throw Error('No se pudo conectar con Cloudflare: '+(e?.message||e))}
  let data;
  try{data=await response.json()}catch{throw Error('Cloudflare no devolvió una respuesta JSON válida (HTTP '+response.status+')')}
  if(!response.ok||!data.recipe)throw Error(data.error||'No se pudo extraer la receta (HTTP '+response.status+')');
  const recipe=data.recipe;
  if(!recipe.name)throw Error('La página no contiene título');
  if(recipe.sourceType==='social-partial'){showAssisted(recipe.caption||'',target.href,recipe);return}
  if(!Array.isArray(recipe.ingredients)||!recipe.ingredients.length)throw Error('No se han identificado ingredientes');
  editForm({...recipe,servings:recipe.servings??null,source:target.href});
  if(!recipe.servings){const form=document.querySelector('#v9form');const warn=document.createElement('div');warn.className='notice';warn.textContent='No se ha podido confirmar el número de raciones. Revisa el valor antes de guardar.';form.prepend(warn)}
 }catch(e){
  if(notice)notice.textContent='No se ha podido importar: '+(e?.message||String(e))+'. Puedes corregir el campo indicado y volver a intentarlo.';
 }
}
function parseAssisted(text){
 const lines=String(text||'').replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
 let mode='',ing=[],steps=[],other=[];
 for(const line of lines){const t=line.replace(/^[#*\s]+|[:*\s]+$/g,'').toLowerCase();
 if(/^(ingredientes|ingredients)$/.test(t)){mode='ing';continue}
 if(/^(elaboración|elaboracion|preparación|preparacion|proceso|pasos|instrucciones)$/.test(t)){mode='steps';continue}
 if(/^(consejos|petitconsejos|notas|comentarios)$/.test(t)){mode='ignore';continue}
 const clean=line.replace(/^[\s•*\-–]+/,'').trim();
 if(mode==='ing')ing.push(clean);else if(mode==='steps')steps.push(clean);else if(mode==='')other.push(clean)
 }
 return {name:(other[0]||'').slice(0,180),ingredients:ing,steps:steps.join('\n'),unclassified:!ing.length&&!steps.length?lines.join('\n'):''}
}
function showAssisted(text='',source='',partial={}){const host=document.querySelector('#v9form');if(!host)return;
 host.innerHTML=`<p class="notice">Pega todo el texto de la receta una sola vez. Separamos los apartados «Ingredientes» y «Proceso/Elaboración» cuando están identificados. Revisa antes de guardar.</p><label class="field">Texto de la publicación<textarea id="v9assistedtext" rows="11"></textarea></label><button type="button" class="btn mainbtn" id="v9parse">Preparar ficha editable</button>`;
 host.querySelector('#v9assistedtext').value=text;
 host.querySelector('#v9parse').onclick=()=>{const value=host.querySelector('#v9assistedtext').value.trim();if(!value)return alert('Pega el texto de la receta');const p=parseAssisted(value);editForm({name:partial.name||p.name,ingredients:p.ingredients,steps:p.steps,source:source||partial.source||'',imageUrl:partial.imageUrl||'',servings:partial.servings??null,unclassified:p.unclassified})}
}
function showCopy(){const host=document.querySelector('#v9form');host.innerHTML=`<label class="field">Selecciona una receta<select id="v9source"><option value="">Seleccionar…</option>${RECIPES.map(r=>`<option value="${r.id}">${escapeHTML(r.name)}</option>`).join('')}</select></label><button class="btn mainbtn" type="button" id="v9duplicate">Crear copia editable</button>`;host.querySelector('#v9duplicate').onclick=()=>{let r=RECIPES.find(x=>String(x.id)===host.querySelector('#v9source').value);if(!r)return alert('Elige una receta');editForm({name:r.name+' (mi versión)',category:r.category,ingredients:(state.custom[r.id]?.ingredients||r.ingredients).slice(),steps:state.custom[r.id]?.steps||r.steps,servings:1,source:'Copia de '+r.name})}}
function editForm(data={}){const host=document.querySelector('#v9form');if(!host)return;host.innerHTML=`<form id="v9recipeform"><label class="field">Nombre<input id="v9name" required maxlength="180"></label><label class="field">Categoría<select id="v9cat">${CATS.map(x=>`<option value="${x}">${LABEL[x]}</option>`).join('')}</select></label><label class="field">Raciones originales<input id="v9servings" type="number" min="1" max="50" placeholder="Sin especificar"></label><label class="field">Ingredientes, uno por línea<textarea id="v9ingredients" required rows="7"></textarea></label><label class="field">Elaboración<textarea id="v9steps" rows="7"></textarea></label><label class="field">Fotografía desde el móvil<input id="v9photo" type="file" accept="image/*"></label><div class="v9preview" id="v9preview"></div><button type="submit" class="btn mainbtn">💾 Guardar en Mis recetas</button></form>`;
 const form=host.querySelector('form');form.querySelector('#v9name').value=data.name||'';form.querySelector('#v9cat').value=CATS.includes(data.category)?data.category:'comida';form.querySelector('#v9servings').value=data.servings??'';form.querySelector('#v9ingredients').value=(data.ingredients||[]).join('\n');form.querySelector('#v9steps').value=data.steps||'';
 if(data.unclassified){const label=document.createElement('label');label.className='field';label.textContent='Texto pendiente de separar (no se guardará automáticamente)';const area=document.createElement('textarea');area.rows=6;area.value=data.unclassified;label.append(area);host.querySelector('#v9recipeform').prepend(label)}
 if(data.imageUrl){const img=document.createElement('img');const service=localStorage.getItem('mimenu-import-service');img.src=service?service+'/image?url='+encodeURIComponent(data.imageUrl):data.imageUrl;img.style.cssText='max-height:120px;max-width:100%;border-radius:10px';host.querySelector('#v9preview').append(img)}
 form.onsubmit=async e=>{e.preventDefault();const name=form.querySelector('#v9name').value.trim(),cat=form.querySelector('#v9cat').value,servingsText=form.querySelector('#v9servings').value.trim(),servings=servingsText===''?null:Number(servingsText),ingredients=form.querySelector('#v9ingredients').value.split('\n').map(x=>x.trim()).filter(Boolean),steps=form.querySelector('#v9steps').value.trim();if(!name||!ingredients.length||(servings!==null&&(!Number.isInteger(servings)||servings<1||servings>50)))return alert('Completa nombre e ingredientes. Si indicas raciones, deben estar entre 1 y 50');
 if(RECIPES.some(r=>r.name.toLocaleLowerCase('es-ES')===name.toLocaleLowerCase('es-ES'))&&!confirm('Ya existe una receta con ese nombre. ¿Guardar otra versión?'))return;
 const id=Date.now()+Math.floor(Math.random()*10000);const file=form.querySelector('#v9photo').files[0];let storagePath;
 try{storagePath=await uploadPhoto(file,file?null:data.imageUrl,id)}catch(err){alert('No se ha guardado la receta: '+err.message+'. Puedes seleccionar una fotografía local o quitarla.');return}
 const recipe={id,name,category:cat,collection:'personal',image:'',imageUrl:'',photo:'',ingredients,steps,source:data.source||'',servingsOriginal:servings,quantityBasis:'original'};
 if(storagePath){recipe.storagePath=storagePath;recipe.storageBucket='mi-menu-fotos'}
 extras.push(recipe);store();refresh();document.querySelector('#modal').classList.remove('show');libraryCollection='personal';page='recipes';filter='all';search='';render();alert('Receta guardada en Mis recetas')};
}
function scaleLines(lines,servings){if(servings===1)return lines;return lines.map(line=>{let m=line.match(/^(\d+(?:[,.]\d+)?|\d+\/\d+)\s*(g|kg|ml|l|ud|uds|unidades?|cucharaditas?|cdtas?|cucharadas?)?\s+(.*)$/i);if(!m){let end=line.match(/^(.+?)\s+(\d+(?:[,.]\d+)?)$/);if(!end)return line;return (Number(end[2].replace(',','.'))/servings).toLocaleString('es-ES',{maximumFractionDigits:3})+' ud de '+end[1]}let num=m[1].includes('/')?Number(m[1].split('/')[0])/Number(m[1].split('/')[1]):Number(m[1].replace(',','.'));let amount=num/servings;return amount.toLocaleString('es-ES',{maximumFractionDigits:3})+' '+(m[2]||'ud')+' '+m[3]})}
async function uploadPhoto(file,remoteUrl,id){
 if(!file&&!remoteUrl)return null;
 const c=JSON.parse(localStorage.getItem('mimenu-family-connection-v1')||'{}');const session=JSON.parse(sessionStorage.getItem('mimenu-family-session-v1')||'null');
 if(!c.url||!c.key||!session?.access_token)throw Error('Inicia sesión familiar para guardar fotografías');
 let photo;
 if(file){if(file.size>7000000)throw Error('La fotografía supera 7 MB');photo=file}
 else {const u=new URL(remoteUrl);if(u.protocol!=='https:')throw Error('URL de imagen no segura');const service=localStorage.getItem('mimenu-import-service');if(!service)throw Error('No está configurado el importador Cloudflare');const proxy=new URL(service);if(proxy.protocol!=='https:'||!proxy.hostname.endsWith('.workers.dev'))throw Error('Servicio de importación no válido');const response=await fetch(proxy.origin+'/image?url='+encodeURIComponent(u.href));if(!response.ok){let message='HTTP '+response.status;try{const error=await response.json();message=error.error||message}catch{}throw Error('No se pudo recuperar la fotografía: '+message)}photo=await response.blob();if(!photo.type.startsWith('image/'))throw Error('La URL no devuelve una fotografía')}
 const root=String(c.url).replace(/\/$/,'');const path='recetas/manual-'+id+'.jpg';const headers={apikey:c.key,Authorization:'Bearer '+session.access_token};
 const r=await fetch(root+'/storage/v1/object/mi-menu-fotos/'+path,{method:'POST',headers:{...headers,'Content-Type':photo.type||'image/jpeg','x-upsert':'true'},body:photo});if(!r.ok)throw Error('Error de Storage HTTP '+r.status);
 const check=await fetch(root+'/storage/v1/object/authenticated/mi-menu-fotos/'+path,{headers,cache:'no-store'});if(!check.ok)throw Error('No se pudo verificar la fotografía');const got=await check.blob();if(got.size!==photo.size)throw Error('La fotografía verificada no coincide');return path
}
function resizeImage(file){return new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>{let image=new Image();image.onload=()=>{let canvas=document.createElement('canvas');let scale=Math.min(1,600/Math.max(image.width,image.height));canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.73))};image.onerror=()=>reject(Error('Imagen no válida'));image.src=reader.result};reader.onerror=reject;reader.readAsDataURL(file)})}
// Save custom recipes in existing JSON backup as well, so a device change can restore them.
window.backup=function(){let snapshot={...state,customRecipes:extras};const blob=new Blob([JSON.stringify(snapshot)],{type:'application/json'});let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='mi-menu-con-recetas-personales.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
window.restoreFile=async function(input){try{const file=input.files?.[0];if(!file)return;const value=JSON.parse(await file.text());if(!value.weeks||!Array.isArray(value.fav))throw Error('Formato no válido');if(!confirm('¿Restaurar los datos y las recetas personales?'))return;const imported=Array.isArray(value.customRecipes)?value.customRecipes:[];for(const r of imported)if(!extras.some(x=>x.id===r.id))extras.push(r);store();refresh();delete value.customRecipes;state=value;save();render()}catch(e){alert('No se pudo importar: '+e.message)}};
const style=document.createElement('style');style.textContent=`.v9bar{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin:10px 0 16px}.v9tabs{display:flex;gap:6px;flex-wrap:wrap}.v9tabs .btn{font-size:13px;padding:9px}.v9slot{display:flex;align-items:center;gap:6px;min-width:0}.v9slot>.meal,.v9slot>.cell{flex:1;min-width:0}.v9people{white-space:nowrap;background:#e9d9c5;border-radius:10px;padding:6px;font-size:12px;display:flex;align-items:center}.v9people select{max-width:55px;background:#fffcf7;border:1px solid #c8b6a3;border-radius:7px;padding:7px;color:#493729}.v9slot .cell img{max-width:100%}@media(max-width:430px){.v9slot{flex-wrap:wrap}.v9people{margin-left:auto}}`;document.head.append(style);
// Initial view was rendered by app.js before this extension loaded.
if(page==='week')window.renderWeek();else if(page==='recipes')window.renderRecipes();
})();
