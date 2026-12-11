(() => {
  const layer=document.getElementById('terrain');
  const svg=layer.querySelector('svg');
  const hero=document.getElementById('home');
  const journey=document.getElementById('journey');
  const contact=document.getElementById('contact');
  const mark=document.querySelector('.wordmark');
  const endName=document.getElementById('contactHeading');
  const mast=mark.closest('.mast');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const ns='http://www.w3.org/2000/svg';
  const clamp=n=>Math.max(0,Math.min(1,n));
  function element(tag,attrs) {
    const n=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
    return n;
  }

  // Two successive spatial shears turn straight iso-lines into folded contours.
  // Adjacent fills reuse the exact same rounded cubic coordinates as the strokes.
  const tau=Math.PI*2, seed=Math.random()*tau, samples=24;
  function curve(index,t) {
    const x=(index-4)*175;
    const pts=Array.from({length:19},(_,i)=>{
      const y=(i-4)*105;
      const bend=x+215*Math.sin(y*.0059+.72*Math.sin(t+seed)+x*.0009)
        +105*Math.sin(y*.0098+x*.0011+.78*Math.cos(t+seed));
      return [bend, y+156*Math.sin(bend*.0046+.69*Math.cos(t-seed))
        +60*Math.sin(bend*.008+.62*Math.sin(t-seed))];
    });
    const pt=p=>p.map(Math.round).join(' ');
    const segments=pts.slice(1).map((b,i)=>{
      const a=pts[i], prev=pts[Math.max(0,i-1)], next=pts[Math.min(pts.length-1,i+2)];
      return [a,a.map((v,k)=>v+(b[k]-prev[k])/6),b.map((v,k)=>v-(next[k]-a[k])/6),b].map(pt);
    });
    return {
      forward:segments[0][0]+segments.map(e=>'C'+e[1]+' '+e[2]+' '+e[3]).join(''),
      backward:segments.at(-1)[3]+segments.slice().reverse().map(e=>'C'+e[2]+' '+e[1]+' '+e[0]).join('')
    };
  }
  const frames=Array.from({length:samples},(_,i)=>Array.from({length:18},(_,j)=>curve(j,tau*i/samples)));
  frames.push(frames[0]);
  function animated(values) {
    const path=element('path',{d:values[0]});
    path.append(element('animate',{attributeName:'d',values:values.join(';'),dur:'64s',repeatCount:'indefinite',calcMode:'linear'}));
    return path;
  }

  const defs=element('defs',{});
  for(const id of ['terrain-liquid','visor-liquid','visor-sweep']){
    const clip=element('clipPath',{id,clipPathUnits:id==='visor-sweep'?'objectBoundingBox':'userSpaceOnUse'});
    clip.append(element('path',{d:'M0 0Z'}));defs.append(clip);
  }
  const wash=element('g',{class:'contour-wash','clip-path':'url(#terrain-liquid)'});
  const lines=element('g',{class:'terrain-lines',fill:'none',stroke:'currentColor'});
  frames[0].forEach((_,i)=>{
    const path=animated(frames.map(f=>'M'+f[i].forward));
    path.setAttribute('vector-effect','non-scaling-stroke'); lines.append(path);
    if(!i) return;
    const band=animated(frames.map(f=>'M'+f[i-1].forward+'L'+f[i].backward+'Z'));
    band.setAttribute('fill',i%2?'#c3eae5':'#e1f3ef'); wash.append(band);
  });
  svg.append(defs,wash,lines);
  let faded=false, previousY=scrollY, lastInput=performance.now(), boost=0, lastPaint=0, tick=0;
  function playback() {
    if(reduce.matches || faded || document.hidden) {
      svg.pauseAnimations();cancelAnimationFrame(tick);tick=0;boost=0;lastPaint=0;
    } else if(svg.animationsPaused()) svg.unpauseAnimations();
  }
  // The SVG clock runs on its own at rest. Add time to that same clock while
  // scrolling so that changing speed never resets or replaces the geometry.
  function accelerate(now) {
    const dt=Math.min(50,Math.max(0,now-lastPaint)); lastPaint=now;
    svg.setCurrentTime(svg.getCurrentTime()+dt*boost/1000);
    boost*=Math.exp(-dt/185);
    tick=boost>.025 ? requestAnimationFrame(accelerate) : 0;
  }
  function theme() {
    const height=window.innerHeight;
    const home=hero.getBoundingClientRect(), exp=journey.getBoundingClientRect();
    const intro=clamp(-home.top/Math.max(1,home.height-hero.firstElementChild.clientHeight));
    const light=clamp(-exp.top/Math.max(1,exp.height-height));
    const dark=intro*intro*(3-2*intro)*(1-light);
    const opacity=clamp(contact.getBoundingClientRect().top/height);
    layer.style.setProperty('--dark-fraction',dark);
    layer.style.setProperty('--terrain-opacity',opacity);
    layer.classList.toggle('home',intro===0);
    const mastWhite=intro*intro*(3-2*intro)*(1-light)**2.4;
    mast.style.setProperty('--mast-white',(mastWhite*100)+'%');
    const journeyEntry=clamp(1-exp.top/height);
    mast.style.setProperty('--action-white',(journeyEntry*(1-light)**2.4*100)+'%');
    const nameEntry=clamp((height-endName.getBoundingClientRect().top)/(height*.44));
    mark.style.opacity=1-nameEntry*nameEntry*(3-2*nameEntry);
    mark.inert=nameEntry>=1;
    faded=opacity===0;playback();
  }
  window.addEventListener('scroll',()=>{
    theme();
    const now=performance.now(),delta=Math.abs(scrollY-previousY);
    if(delta && !svg.animationsPaused()){
      const elapsed=Math.max(12,now-lastInput);
      boost=Math.max(boost,Math.min(5,delta/elapsed*1.8));
      if(!tick){lastPaint=now;tick=requestAnimationFrame(accelerate);}
    }
    previousY=scrollY;lastInput=now;
  },{passive:true});
  window.addEventListener('resize',theme);
  new ResizeObserver(theme).observe(journey);
  window.addEventListener('pageshow',theme);
  document.addEventListener('visibilitychange',playback);
  reduce.addEventListener('change',theme);
  theme();
})();
