// Measure the browser's real text rows. The original inline links, emphasis,
// text wrapping and accessibility tree remain in place underneath the masks.
(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const targets=[...document.querySelectorAll([
    '.keyword-row','.story-caption h2','.story-caption p','#research > h2','#research > p',
    '.experience-entry > p','.experience-entry h3','.experience-years a',
    '.section-line h2','#projectCount','.project-text h3','.project-text p',
    '#lifeHeading','.life-social p','.life-social a','#contactHeading','.contact-links a','.phd-note','.credit p'
  ].join(','))];
  const nearby=new Set(), played=new Set(), timers=new Map();
  let frame=0;
  function lines(el) {
    const bounds=el.getBoundingClientRect();
    if(el.classList.contains('keyword-row')) return [{x:0,y:0,w:bounds.width,h:bounds.height}];
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const rects=[], range=document.createRange();
    for(let text=walker.nextNode();text;text=walker.nextNode()) {
      if(!text.textContent.trim()) continue;
      range.selectNodeContents(text);
      for(const rect of range.getClientRects()) if(rect.width && rect.height) rects.push(rect);
    }
    const rows=[];
    for(const rect of rects.sort((a,b)=>a.top-b.top)) {
      const center=(rect.top+rect.bottom)/2;
      let row=rows.find(r=>Math.abs(r.center-center)<Math.min(rect.height,r.bottom-r.top)*.5);
      if(!row) {row={center,left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom};rows.push(row);}
      row.left=Math.min(row.left,rect.left);row.right=Math.max(row.right,rect.right);
      row.top=Math.min(row.top,rect.top);row.bottom=Math.max(row.bottom,rect.bottom);
    }
    return rows.map((r,i)=>{
      const top=i ? Math.max(r.top,(rows[i-1].center+r.center)/2) : r.top;
      const bottom=i+1<rows.length ? Math.min(r.bottom,(rows[i+1].center+r.center)/2) : r.bottom;
      return {x:r.left-bounds.left-1,y:top-bounds.top,w:r.right-r.left+2,h:bottom-top};
    });
  }
  function clear(el) {
    clearTimeout(timers.get(el));timers.delete(el);
    el.querySelectorAll(':scope > .line-wipe').forEach(n=>n.remove());
  }
  function reveal(el) {
    const rows=lines(el);
    if(!rows.length) return;
    played.add(el);
    for(const [i,row] of rows.entries()) {
      const bar=document.createElement('span');
      bar.className='line-wipe';bar.setAttribute('aria-hidden','true');
      Object.assign(bar.style,{left:row.x+'px',top:row.y+'px',width:row.w+'px',
        height:Math.ceil(row.h)+'px',animationDelay:(110+i*180)+'ms'});
      el.append(bar);
    }
    el.classList.remove('wipe-pending');
    el.lastElementChild.addEventListener('animationend',()=>clear(el),{once:true});
    timers.set(el,setTimeout(()=>clear(el),1500+rows.length*180));
  }
  function update() {
    frame=0;
    if(reduced.matches) return;
    for(const el of nearby) {
      if(played.has(el) || el.closest('[inert]')) continue;
      reveal(el);
    }
  }
  function queue(){if(!frame)frame=requestAnimationFrame(update);}
  function reset(el) {
    clear(el);played.delete(el);
    el.classList.toggle('wipe-pending',!reduced.matches);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if(isIntersecting) nearby.add(target);
      else {nearby.delete(target);reset(target);}
    }
    queue();
  },{threshold:.045});
  for(const el of targets) {
    if(getComputedStyle(el).position==='static') el.classList.add('wipe-host');
    reset(el);observer.observe(el);
    el.addEventListener('focusin',()=>{clear(el);el.classList.remove('wipe-pending');played.add(el);});
  }
  const gated=new MutationObserver(entries=>{
    for(const {target} of entries) {
      if(target.inert) targets.filter(el=>target.contains(el)).forEach(reset);
    }
    queue();
  });
  document.querySelectorAll('.story-caption,.research-marquees,.project-text article').forEach(el=>{
    gated.observe(el,{attributes:true,attributeFilter:['inert']});
  });
  const counter=document.getElementById('projectCount');
  new MutationObserver(entries=>{
    if(entries.some(entry=>[...entry.addedNodes].some(n=>n.nodeType===Node.TEXT_NODE))) {reset(counter);queue();}
  }).observe(counter,{childList:true});
  function refresh(){for(const el of [...timers.keys()]) reset(el);queue();}
  window.addEventListener('resize',refresh);
  document.fonts?.ready.then(refresh);
  reduced.addEventListener('change',()=>{targets.forEach(reset);queue();});
})();
