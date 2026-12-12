/* Mi Menú · rediseño estructural progresivo de las cuatro pantallas.
   No reemplaza los controladores existentes ni escribe en Supabase. */
(()=>{'use strict';
const main=document.querySelector('#main');if(!main)return;
const css=document.createElement('style');css.textContent=`
body:not(.mm-duotono-home){background:#ede3d5!important;color:#332a24!important;font-family:system-ui,-apple-system,'Segoe UI',sans-serif!important}
body:not(.mm-duotono-home) .app{background:#ede3d5!important}
body:not(.mm-duotono-home) .brand{font-family:system-ui,-apple-system,'Segoe UI',sans-serif!important;font-size:25px!important;letter-spacing:-.5px}
body:not(.mm-duotono-home) #main{--mm-paper:#f6f0e7;--mm-sage:#59715f;--mm-border:#dfd1c3}
body:not(.mm-duotono-home) #main h2{font:650 23px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif!important;letter-spacing:-.5px;margin:10px 0 12px;color:#332a24}
body:not(.mm-duotono-home) #main h2:after{content:'';display:block;width:46px;height:3px;background:#59715f;border-radius:6px;margin-top:8px}
body:not(.mm-duotono-home) #main .card,body:not(.mm-duotono-home) #main .tile{background:var(--mm-paper);border:1px solid var(--mm-border);box-shadow:none;border-radius:13px}
body:not(.mm-duotono-home) #main .btn{border-radius:10px;background:#eadbc9;color:#423428;border:1px solid #dac8b5;box-shadow:none;font-weight:600}
body:not(.mm-duotono-home) #main .mainbtn,body:not(.mm-duotono-home) #main .btn.mainbtn,body:not(.mm-duotono-home) #main .active{background:#59715f!important;color:#fffaf1!important;border-color:#59715f!important}
body:not(.mm-duotono-home) #main .danger{background:#f0ded5!important;color:#874d3e!important}
body:not(.mm-duotono-home) #main input,body:not(.mm-duotono-home) #main select,body:not(.mm-duotono-home) #main textarea{background:#fffaf3;color:#352b25;border-color:#cdbca9;border-radius:9px}
body:not(.mm-duotono-home) #main .weekbar{display:flex;align-items:center;gap:6px;margin:6px 0;flex-wrap:nowrap;min-height:40px}
body:not(.mm-duotono-home) #main .weekbar strong{font-size:14px;white-space:nowrap}
body:not(.mm-duotono-home) #main .weekbar .btn{padding:7px 9px}
body:not(.mm-duotono-home) #main .v12collection{display:flex;align-items:center;gap:8px;background:var(--mm-paper);border:1px solid var(--mm-border);border-radius:11px;padding:7px 10px;margin:7px 0;font-size:13px}
body:not(.mm-duotono-home) #main .v12collection select{padding:8px;min-width:0;flex:1;max-width:100%}
body:not(.mm-duotono-home) #main .actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:7px 0}
body:not(.mm-duotono-home) #main .actions .btn{min-height:42px;padding:8px 6px;font-size:13px}
body:not(.mm-duotono-home) #main .gridwrap{background:var(--mm-paper);border:1px solid var(--mm-border);border-radius:13px;padding:4px;overflow-x:auto}
body:not(.mm-duotono-home) #main .grid{border-spacing:3px;width:100%;table-layout:fixed;font-size:11px}
body:not(.mm-duotono-home) #main .grid th{background:#dce6d4;color:#3e503f;padding:6px 2px;line-height:1.1;overflow-wrap:anywhere}
body:not(.mm-duotono-home) #main .grid td{background:#fffaf3;border:1px solid #eee3d5;border-radius:6px;padding:3px;overflow-wrap:anywhere}
body:not(.mm-duotono-home) #main .grid td:first-child{width:38px;background:#e7ebdd;font-weight:700;color:#493c30}
body:not(.mm-duotono-home) #main .grid button{min-height:53px;font-size:11px;padding:2px;line-height:1.12}
body:not(.mm-duotono-home) #main .grid img{width:100%;max-width:86px;height:34px;object-fit:cover;border-radius:5px;margin:0 auto 3px}
body:not(.mm-duotono-home) #main .v11-shopnav{display:flex;align-items:center;justify-content:space-between;gap:5px;background:var(--mm-paper);border:1px solid var(--mm-border);border-radius:11px;padding:6px;margin:7px 0}
body:not(.mm-duotono-home) #main .v11-shopnav .btn{font-size:12px;padding:8px 6px}
body:not(.mm-duotono-home) #main .shop-item{background:var(--mm-paper);border-color:var(--mm-border)}
body:not(.mm-duotono-home) #main .check{border-color:var(--mm-border)}
body:not(.mm-duotono-home) #main input[type=checkbox]{accent-color:#59715f}
body:not(.mm-duotono-home) #main .drag-handle{background:#dce6d4;border-color:#c8d1c2;color:#526a56}
body:not(.mm-duotono-home) #main .tile{overflow:hidden}
body:not(.mm-duotono-home) #main .tile img{width:100%;height:110px;object-fit:cover;border-radius:9px}
body:not(.mm-duotono-home) #main .tiles{gap:9px;grid-template-columns:repeat(2,minmax(0,1fr))}
body:not(.mm-duotono-home) #main .tile b{font-size:13px;min-height:0}
body:not(.mm-duotono-home) #main .v9bar{gap:8px}
body:not(.mm-duotono-home) #main .v9tabs{display:flex;flex-wrap:wrap;gap:5px}
body:not(.mm-duotono-home) #main .v9tabs .btn{font-size:12px;padding:8px 9px}
body:not(.mm-duotono-home) #main .v14manualrow{border-color:var(--mm-border)}
body:not(.mm-duotono-home) #nav{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));background:#f6f0e7;border-top:1px solid #dfd1c3;box-shadow:0 -3px 12px #382c1a0b;gap:0}
body:not(.mm-duotono-home) #nav button{min-width:0;padding:7px 2px;font-size:11px;color:#473a2e;font-weight:600}
body:not(.mm-duotono-home) #nav button.active,body:not(.mm-duotono-home) #nav button[aria-current=page]{background:#59715f;color:#fffaf1}
body.mm-duotono-home #nav{display:none!important}
body:not(.mm-duotono-home) .dialog{background:#ede3d5;color:#332a24}
body:not(.mm-duotono-home) .dialog .v14details{background:#f6f0e7;border-color:#dfd1c3}
body:not(.mm-duotono-home) #status{display:none!important}
@media(min-width:700px){body:not(.mm-duotono-home) #main .grid img{height:55px;max-width:110px}body:not(.mm-duotono-home) #main .grid button{min-height:74px}body:not(.mm-duotono-home) #main .tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:390px){body:not(.mm-duotono-home) #main .grid{font-size:10px}body:not(.mm-duotono-home) #main .grid button{font-size:10px}body:not(.mm-duotono-home) #main .grid td:first-child{width:32px}body:not(.mm-duotono-home) #main .grid img{height:28px}body:not(.mm-duotono-home) #main .weekbar strong{font-size:12px}}
`;document.head.append(css);
// Keep the original four navigation handlers. Change only their appearance.
const nav=document.querySelector('#nav');if(nav){const labels={week:'Semana',shop:'Compra',recipes:'Recetas',history:'Historial'};for(const [k,label] of Object.entries(labels)){const b=nav.querySelector(`[data-p="${k}"]`);if(b)b.setAttribute('aria-label',label)}}
// One unified status indicator. The existing cloud button remains functional.
function status(){const b=document.querySelector('#cloudSyncButton');if(!b)return;const t=b.textContent||'';if(/Familia conectada/i.test(t))b.textContent='☁ Familia conectada';else if(/Guardando|Sincronizando/i.test(t))b.textContent='↻ Sincronizando';else if(/Conflicto|Error/i.test(t))b.textContent='⚠ Error de sincronización';else if(/Conectar|Iniciar/i.test(t))b.textContent='☁ Sin conexión'}
// The app updates the status itself. Avoid modifying buttons while a user interacts with them.
const observer=new MutationObserver(()=>{if(document.body.classList.contains('mm-duotono-home'))return;const b=document.querySelector('#cloudSyncButton');if(!b)return;const t=b.textContent||'';if(/^(?:☁ Familia conectada|↻ Sincronizando|⚠ Error de sincronización|☁ Sin conexión)$/.test(t))return;status()});
const header=document.querySelector('.app header');if(header)observer.observe(header,{childList:true,subtree:true,characterData:true});status();
})();
