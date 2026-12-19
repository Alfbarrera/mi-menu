/* Mi Menu: retirada de revision temporal y mejora del editor personal.
   Sustituye el anterior mi-menu-revision.js; cargar despues de los complementos. */
(()=>{'use strict';
const originalDetail=window.detail;
const originalDismiss=window.dismissDialog;
if(typeof originalDetail!=='function'||typeof originalDismiss!=='function')return;
let editSnapshot=null;
function currentForm(){
 const ing=document.querySelector('#ings');
 if(!ing||ing.readOnly||!document.querySelector('#v9editname'))return null;
 const value=id=>document.querySelector(id)?.value??'';
 return JSON.stringify({name:value('#v9editname'),cat:value('#v9editcat'),sub:value('#v9editsub'),ings:value('#ings'),steps:value('#steps'),servings:value('#v9editservings'),basis:value('#v9editbasis'),people:value('#slotpeople')});
}
function simplifyPersonalEditor(){
 const basis=document.querySelector('#v9editbasis');
 if(!basis)return;
 // Keep the select in the DOM: the existing save handler reads it.
 // Only hide it for recipes already converted to original quantities.
 if(basis.value==='original'){
   basis.value='original';
   const label=basis.closest('label');
   if(label)label.style.display='none';
 }
}
window.detail=function(...args){
 editSnapshot=null;
 const result=originalDetail.apply(this,args);
 simplifyPersonalEditor();
 editSnapshot=currentForm();
 return result;
};
window.dismissDialog=function(...args){
 const now=currentForm();
 if(now!==null&&editSnapshot!==null&&now===editSnapshot){
   const ing=document.querySelector('#ings');
   // Bypass the old unconditional "unsaved changes" check only when nothing changed.
   ing.readOnly=true;
   try{return originalDismiss.apply(this,args)}finally{ing.readOnly=false;editSnapshot=null}
 }
 return originalDismiss.apply(this,args);
};
})();
