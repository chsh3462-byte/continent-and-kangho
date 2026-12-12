// The journal portrait uses the same idle rig, clock and foot pivot as the field.
(() => {
  'use strict';
  const canvas=document.getElementById('profileActor');
  const pane=document.getElementById('worldPane');
  const ctx=canvas.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const desktop=matchMedia('(min-width: 1101px)');
  let visible=false, timer=0, job='';

  function paint(){
    clearTimeout(timer);
    if(!visible||!desktop.matches||document.hidden||pane.hidden||document.querySelector('dialog[open]'))return;
    const id=pane.dataset.job||'adventurer';
    if(job!==id){
      job=id;
      CaladorActors.load(id).then(img=>{if(img&&id===job)paint();});
    }
    ctx.clearRect(0,0,canvas.width,canvas.height);
    CaladorActors.draw(ctx,id,112,118,{pose:'idle',facing:'right',scale:2,timeMs:performance.now(),reducedMotion:reduce.matches});
    if(!reduce.matches)timer=setTimeout(paint,120);
  }
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;paint();}).observe(canvas);
  // The top-layer dialog temporarily hides the dossier, even when it intersects.
  new MutationObserver(paint).observe(document.getElementById('panel'),{attributes:true,attributeFilter:['open']});
  for(const media of [desktop,reduce])media.addEventListener('change',paint);
  document.addEventListener('visibilitychange',paint);
  window.addEventListener('calador:progress',paint);
})();
