/* Mi Menu: auditoria de recetas personales. Solo lectura de recetas; no migra ni guarda cambios en ellas. */
(()=>{'use strict';
const ROOT_ID='mm-review-overlay', KEY='mimenu-review-status-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const getRecipes=()=>{try{return typeof RECIPES!=='undefined'?RECIPES.filter(r=>r&&r.collection==='personal'):[]}catch{return []}};
const getIngredients=r=>{try{const custom=typeof state!=='undefined'?state.custom?.[r.id]?.ingredients:null;return Array.isArray(custom)?custom:Array.isArray(r.ingredients)?r.ingredients:[]}catch{return Array.isArray(r.ingredients)?r.ingredients:[]}};
const keyFor=r=>String(r.id);
const fingerprint=r=>JSON.stringify([r.name,r.servingsOriginal,r.quantityBasis,getIngredients(r)]);
function readMarks(){try{let v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}}
function writeMarks(m){try{localStorage.setItem(KEY,JSON.stringify(m));return true}catch{return false}}
function analyze(r,marks){
 const ing=getIngredients(r), servings=Number(r.servingsOriginal),basis=r.quantityBasis;
 const warnings=[];
 if(basis!=='original')warnings.push('Formato antiguo o sin clasificar');
 if(!Number.isInteger(servings)||servings<1)warnings.push('Raciones sin especificar');
 if(!ing.length)warnings.push('Sin ingredientes');
 const numeric=ing.filter(x=>/^\s*\d+(?:[,.]\d+)?\s*(?:kg|g|gr|ml|l|ud|uds|unidades?|cucharadas?|cdtas?)\b/i.test(String(x))).length;
 if(ing.length&&numeric===0)warnings.push('Cantidades no reconocibles al inicio de los ingredientes');
 const marker=marks[keyFor(r)],verified=marker&&marker.fingerprint===fingerprint(r);
 return {r,ing,warnings,verified:!!verified,status:verified?'reviewed':warnings.length?'pending':'likely'};
}
function show(){
 document.getElementById(ROOT_ID)?.remove();
 const backdrop=document.createElement('div');backdrop.id=ROOT_ID;backdrop.innerHTML=`<section class="mm-review-dialog" role="dialog" aria-modal="true" aria-labelledby="mm-review-title"><header><h2 id="mm-review-title">Revisión de recetas personales</h2><button type="button" id="mm-review-close" aria-label="Cerrar">Cerrar</button></header><p>Esta revisión <strong>no cambia recetas ni cantidades</strong>. Detecta datos que conviene comprobar; no puede saber si una cantidad fue dividida antiguamente sin compararla con la receta original.</p><div class="mm-review-stats" id="mm-review-stats" aria-live="polite"></div><label>Mostrar <select id="mm-review-filter"><option value="pending">Pendientes</option><option value="likely">Sin alertas (no verificadas)</option><option value="reviewed">Revisadas</option><option value="all">Todas</option></select></label><label>Buscar receta <input id="mm-review-search" type="search" placeholder="Nombre de la receta"></label><div id="mm-review-list"></div><p class="mm-review-foot">La marca «Revisada» solo se guarda en este navegador. Si editas una receta, se invalidará automáticamente. No se modifica Supabase.</p></section>`;
 document.body.append(backdrop);
 const q=s=>backdrop.querySelector(s),close=()=>backdrop.remove();q('#mm-review-close').addEventListener('click',close);
 backdrop.addEventListener('click',e=>{if(e.target===backdrop)close()});backdrop.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 function render(){const marks=readMarks(),all=getRecipes().map(r=>analyze(r,marks));const counts={pending:0,likely:0,reviewed:0};all.forEach(x=>counts[x.status]++);
 q('#mm-review-stats').textContent=`${all.length} recetas · ${counts.pending} pendientes · ${counts.likely} sin alertas · ${counts.reviewed} revisadas`;
 const filter=q('#mm-review-filter').value,search=q('#mm-review-search').value.trim().toLocaleLowerCase('es');const rows=all.filter(x=>(filter==='all'||x.status===filter)&&x.r.name.toLocaleLowerCase('es').includes(search)).slice(0,150);
 const list=q('#mm-review-list');list.replaceChildren();if(!rows.length){list.textContent='No hay recetas en este grupo.';return}
 for(const x of rows){const article=document.createElement('article');article.className='mm-review-item';const sample=x.ing.slice(0,3).map(v=>String(v)).join(' · ');
 article.innerHTML=`<h3>${esc(x.r.name)}</h3><p><b>Raciones:</b> ${Number(x.r.servingsOriginal)>0?esc(x.r.servingsOriginal):'Sin especificar'} · <b>Cantidades:</b> ${x.r.quantityBasis==='original'?'Receta completa':'Por persona / sin clasificar'}</p><p>${esc(x.warnings.join(' · ')||'Sin alertas automáticas; verifica igualmente con la fuente.')}</p><p class="mm-review-sample">${esc(sample||'Sin ingredientes')}</p><div class="mm-review-actions"><button type="button" data-action="open">Abrir receta</button><button type="button" data-action="mark">${x.verified?'Quitar revisión':'Marcar revisada'}</button></div>`;
 article.querySelector('[data-action="mark"]').addEventListener('click',()=>{const next=readMarks();if(x.verified)delete next[keyFor(x.r)];else next[keyFor(x.r)]={fingerprint:fingerprint(x.r),at:new Date().toISOString()};if(!writeMarks(next))alert('No se pudo guardar la marca local.');render()});
 article.querySelector('[data-action="open"]').addEventListener('click',()=>{close();try{if(typeof window.detail==='function')window.detail(x.r.id,false,false);else alert('Abre la receta desde Mis recetas.')}catch{alert('Abre esta receta desde Mis recetas para editarla.')}});
 list.append(article)} }
 q('#mm-review-filter').addEventListener('change',render);q('#mm-review-search').addEventListener('input',render);render();q('#mm-review-close').focus();
}
function addButton(){if(typeof page!=='undefined'&&page!=='recipes')return;const main=document.querySelector('#main');if(!main||main.querySelector('#mm-review-launch'))return;const btn=document.createElement('button');btn.type='button';btn.id='mm-review-launch';btn.className='btn';btn.textContent='🔎 Revisar recetas';btn.addEventListener('click',show);const bar=main.querySelector('.v9bar');if(bar)bar.append(btn);else main.prepend(btn)}
const css=document.createElement('style');css.textContent=`#mm-review-overlay{position:fixed;inset:0;z-index:99999;background:#0008;display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px}#mm-review-overlay .mm-review-dialog{background:#fffaf3;color:#35291e;border-radius:14px;padding:18px;width:min(760px,100%);max-height:94vh;overflow:auto;box-sizing:border-box}#mm-review-overlay header{display:flex;justify-content:space-between;gap:10px;align-items:center}#mm-review-overlay h2{font-size:20px;margin:0}#mm-review-overlay label{display:block;margin:12px 0;font-weight:600}#mm-review-overlay input,#mm-review-overlay select{display:block;width:100%;box-sizing:border-box;padding:10px;margin-top:4px;border:1px solid #a08a75;border-radius:8px;background:white;color:#35291e}#mm-review-overlay button{border:1px solid #8d7968;background:#f1e5d7;color:#302419;padding:8px 12px;border-radius:8px;cursor:pointer}#mm-review-overlay button:focus-visible,#mm-review-launch:focus-visible{outline:3px solid #3179c7;outline-offset:2px}#mm-review-overlay .mm-review-stats{font-weight:bold;padding:10px;background:#e5efe5;border-radius:8px}#mm-review-overlay .mm-review-item{border-top:1px solid #d2c1b0;padding:12px 0}#mm-review-overlay .mm-review-item h3{margin:0 0 6px;font-size:16px}#mm-review-overlay .mm-review-item p{margin:5px 0;font-size:13px}#mm-review-overlay .mm-review-sample{color:#625246;overflow-wrap:anywhere}#mm-review-overlay .mm-review-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}#mm-review-overlay .mm-review-foot{font-size:12px;color:#65584c}@media(prefers-color-scheme:dark){#mm-review-overlay .mm-review-dialog{background:#302820;color:#fff5e7}#mm-review-overlay input,#mm-review-overlay select{background:#46382b;color:#fff5e7}#mm-review-overlay .mm-review-stats{background:#294632}#mm-review-overlay button{background:#4b3d30;color:#fff5e7}#mm-review-overlay .mm-review-sample,#mm-review-overlay .mm-review-foot{color:#d5c6b7}}`;document.head.append(css);
const previous=window.renderRecipes;if(typeof previous==='function')window.renderRecipes=function(...args){const result=previous.apply(this,args);addButton();return result};
if(typeof page!=='undefined'&&page==='recipes')addButton();
})();
