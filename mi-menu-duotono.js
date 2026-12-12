/* Mi Menú - Inicio Dúo de tonos. Extensión visual sin cambios de datos. */
(()=>{'use strict';
const icons={
 week:'<rect x="5" y="7" width="26" height="25" rx="3"/><path d="M11 4v7m14-7v7M5 14h26"/><rect x="10" y="18" width="5" height="5" rx="1" fill="#8ca18b"/><rect x="19" y="18" width="5" height="5" rx="1"/><rect x="10" y="26" width="5" height="4" rx="1"/>',
 shop:'<path d="M9 15h18l-2 17H11L9 15Z"/><path d="M13 15V10a5 5 0 0 1 10 0v5"/><path d="M15 21v6m6-6v6" stroke="#8ca18b" stroke-width="3"/>',
 recipes:'<rect x="7" y="9" width="21" height="23" rx="2" transform="rotate(-8 7 9)"/><rect x="12" y="6" width="19" height="23" rx="2" fill="#f3e5d8"/><path d="M19 12v10m-4-8h8m-5 11h7"/>',
 history:'<rect x="4" y="5" width="25" height="24" rx="3"/><path d="M10 3v6m13-6v6M4 13h25m-19 6h4m5 0h4m-13 6h4"/><circle cx="27" cy="27" r="7" fill="#dfe2ce"/><path d="M27 23v4l3 2"/>'
};
const svg=k=>`<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">${icons[k]}</svg>`;
const destinations=[['week','Menú semanal','sage'],['shop','Lista de la compra','sand'],['recipes','Recetas','clay'],['history','Historial','olive']];
const css=document.createElement('style');css.textContent=`
#mm-duotono{max-width:580px;margin:0 auto;padding:35px 15px 24px;color:#332a24;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
#mm-duotono .mm-intro{margin:24px 0 22px}#mm-duotono h2{font-family:inherit;font-size:clamp(23px,5.4vw,29px);font-weight:600;letter-spacing:-.5px;margin:0}
#mm-duotono .mm-rule{height:3px;width:56px;background:#779273;border-radius:6px;margin-top:12px}
#mm-duotono .mm-menu{background:#f6f0e7;border:1px solid #e5d9ca;border-radius:22px;padding:10px 13px}
#mm-duotono .mm-item{width:100%;display:flex;align-items:center;gap:15px;text-align:left;border:0;background:transparent;color:#352b25;padding:14px 9px;min-height:83px;font:600 clamp(16px,4vw,19px) system-ui;cursor:pointer;border-radius:13px}
#mm-duotono .mm-item+.mm-item{border-top:1px solid #dfd1c3;border-radius:0}#mm-duotono .mm-item:first-child{background:#e7ebdd;border-radius:14px}
#mm-duotono .mm-icon{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;flex-shrink:0}
#mm-duotono svg{width:32px;height:32px;stroke:#523b2b;stroke-width:1.7;fill:none;stroke-linecap:round;stroke-linejoin:round}
#mm-duotono .sage{background:#dce6d4}#mm-duotono .sand{background:#f1dfc6}#mm-duotono .clay{background:#efd7ca}#mm-duotono .olive{background:#dfe2ce}
#mm-duotono .mm-arrow{margin-left:auto;font-size:27px;font-weight:300;color:#6e5948}
#mm-duotono button:focus-visible{outline:3px solid #59725c;outline-offset:2px}
body.mm-duotono-home{background:#ede3d5!important}body.mm-duotono-home .app{background:#ede3d5}body.mm-duotono-home .brand{font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
@media(max-width:365px){#mm-duotono .mm-icon{width:46px;height:46px}#mm-duotono .mm-item{gap:10px;padding:12px 6px}}
`;document.head.append(css);
let active=false,root=null,originalRender=null;
function navigate(dest){hide();try{page=dest;filter='all';if(typeof render==='function')render()}catch(e){console.error('Mi Menú: navegación',e)}}
function show(){const main=document.querySelector('#main');if(!main)return;
 if(!root){root=document.createElement('section');root.id='mm-duotono';root.setAttribute('aria-label','Inicio de Mi Menú');root.innerHTML=`<div class="mm-intro"><h2>Organiza tu semana</h2><div class="mm-rule"></div></div><nav class="mm-menu" aria-label="Accesos principales">${destinations.map(([k,label,tone])=>`<button class="mm-item" type="button" data-mm-dest="${k}"><span class="mm-icon ${tone}">${svg(k)}</span><span>${label}</span><span class="mm-arrow" aria-hidden="true">›</span></button>`).join('')}</nav>`;root.querySelectorAll('[data-mm-dest]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.mmDest)))}
 main.hidden=true;main.insertAdjacentElement('afterend',root);root.hidden=false;active=true;document.body.classList.add('mm-duotono-home');
}
function hide(){if(!active)return;active=false;document.body.classList.remove('mm-duotono-home');if(root)root.hidden=true;const main=document.querySelector('#main');if(main)main.hidden=false}
function install(){const main=document.querySelector('#main');if(!main)return;
 // Keep existing calendar, shopping and Supabase behavior untouched.
 const brand=document.querySelector('.brand');if(brand&&!brand.dataset.mmHome){brand.dataset.mmHome='1';brand.title='Volver al inicio';brand.style.cursor='pointer';brand.tabIndex=0;brand.setAttribute('role','button');brand.setAttribute('aria-label','Volver al inicio');brand.addEventListener('click',e=>{if(e.target.closest('button'))return;show()});brand.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}})}
 const nav=document.querySelector('#nav');if(nav)nav.addEventListener('click',e=>{if(e.target.closest('[data-p]'))hide()},true);
 // Render is called by existing navigation and by Supabase; do not block it.
 if(typeof render==='function'){originalRender=render;window.render=function(...args){const keepHome=active;const result=originalRender(...args);if(keepHome)show();return result}}
 show();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
