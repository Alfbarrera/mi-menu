/* Mi Menú 13: activate weekly calendar view on first opening. */
(()=>{'use strict';
let done=false,trying=false;
const oldRenderWeek=window.renderWeek;
if(typeof oldRenderWeek!=='function')return;
function switchToWeekly(){if(done||trying||typeof page!=='undefined'&&page!=='week')return;trying=true;
 try{
  const main=document.querySelector('#main');if(!main)return;
  const buttons=[...main.querySelectorAll('button')];
  const weekly=buttons.find(b=>/\bsemanal\b/i.test(b.textContent||'')&&!/\bdetallada\b/i.test(b.textContent||''));
  const detailed=buttons.find(b=>/\bdetallada\b/i.test(b.textContent||'')&&!/\bsemanal\b/i.test(b.textContent||''));
  if(!weekly)return;
  // If a grid is visible or weekly is already selected, nothing to change.
  if(main.querySelector('.gridwrap,.grid')||weekly.classList.contains('active')||weekly.getAttribute('aria-pressed')==='true'){done=true;return}
  // A paired toggle has explicit state; otherwise click the weekly control once.
  if(detailed?.classList.contains('active')||detailed?.getAttribute('aria-pressed')==='true'||!main.querySelector('.gridwrap,.grid')){
   done=true;weekly.click();
  }
 }finally{trying=false}}
window.renderWeek=function(...args){const result=oldRenderWeek(...args);if(!done)setTimeout(switchToWeekly,0);return result};
setTimeout(switchToWeekly,100);
})();
