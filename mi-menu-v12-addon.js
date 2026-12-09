/* Mi Menú 12: vista semanal predeterminada y selector visible de colección.
   Se carga después de mi-menu-v11-addon.js. No cambia datos de Supabase. */
(()=>{'use strict';
const COLLECTIONS=[['nutricional','🥗 Plan nutricional'],['personal','👨‍🍳 Mis recetas'],['todas','🍽️ Combinada']];
let switched=false,rendering=false;
const baseRenderWeek=window.renderWeek;
if(typeof baseRenderWeek!=='function')return;
function currentWeek(){try{return w()}catch{return null}}
function chooseCollection(value){const wk=currentWeek();if(!wk||!COLLECTIONS.some(([v])=>v===value))return;wk.collection=value;save();render()}
function addSelector(){const main=document.querySelector('#main');if(!main||document.querySelector('#v12collection'))return;
 const wk=currentWeek();if(!wk)return;
 const label=document.createElement('label');label.id='v12collection';label.className='v12collection';label.textContent='Colección de esta semana: ';
 const select=document.createElement('select');select.setAttribute('aria-label','Colección de recetas para esta semana');
 for(const [value,text] of COLLECTIONS){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option)}
 select.value=COLLECTIONS.some(([v])=>v===wk.collection)?wk.collection:'nutricional';select.addEventListener('change',()=>chooseCollection(select.value));label.append(select);
 const weekbar=main.querySelector('.weekbar')||main.querySelector('.actions');if(weekbar)weekbar.insertAdjacentElement('afterend',label);else main.prepend(label);
}
function tryWeeklyDefault(){if(switched)return;const main=document.querySelector('#main');if(!main)return;
 // Only act when the app currently shows the detailed day view and offers an explicit weekly-view control.
 const buttons=[...main.querySelectorAll('button')];const weekly=buttons.find(b=>/^(?:vista\s+)?semanal$/i.test(b.textContent.trim())||/^semana\s+completa$/i.test(b.textContent.trim()));
 if(!weekly)return;
 const details=main.querySelector('.days');const grid=main.querySelector('.gridwrap');
 if(details&&!grid){switched=true;weekly.click()}
}
window.renderWeek=function(...args){if(rendering)return baseRenderWeek(...args);rendering=true;try{const result=baseRenderWeek(...args);addSelector();tryWeeklyDefault();return result}finally{rendering=false}};
const css=document.createElement('style');css.textContent='.v12collection{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:11px 13px;margin:10px 0;background:#fffcf7;border:1px solid #e1d5c6;border-radius:13px;font-weight:600}.v12collection select{flex:1;min-width:180px;max-width:320px;padding:10px;border:1px solid #c8b6a3;border-radius:9px;background:#fff;color:#574335;font:inherit}';document.head.append(css);
if(typeof page!=='undefined'&&page==='week')window.renderWeek();
})();
