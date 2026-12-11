// Both highlights use the same moving silhouette, projected from screen
// coordinates into the terrain SVG and the registered visor image.
(() => {
  const terrain=document.querySelector('#terrain svg');
  const home=document.getElementById('home');
  const stage=home.querySelector('.portrait-stage');
  const portrait=document.getElementById('portrait');
  const terrainPath=document.querySelector('#terrain-liquid path');
  const visorPath=document.querySelector('#visor-liquid path');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let x=0,y=0, targetX=0,targetY=0, vx=0,vy=0, radius=0;
  let frame=0,lastFrame=0, lastMove=0, holdUntil=0;
  const point=p=>p.map(n=>n.toFixed(2)).join(' ');

  // Store the recent centreline in display pixels. A brush turn bends the tail
  // along the gesture instead of rotating a rigid shape around the cursor.
  const spine=[];
  let heading=-.35, seed=0;
  function recordTip(spine,x,y) {
    const tip=spine[0];
    if(!tip || Math.hypot(x-tip.x,y-tip.y)>2) spine.unshift({x,y});
    if(spine.length>110) spine.pop();
  }
  function outline({spine,x,y,speed,radius,heading,seed},now) {
    recordTip(spine,x,y);
    const nib=radius*(.54+.10*Math.abs(Math.sin(heading+.6)));
    const reach=radius*(1.65+speed*.81);
    const step=reach/12;
    const knots=[{x,y}];
    let edge=1, traversed=0, from={x,y};
    let dx=-Math.cos(heading),dy=-Math.sin(heading);
    for(let i=1;i<=12;i++){
      const distance=i*step;
      while(edge<spine.length){
        const next=spine[edge], ex=next.x-from.x, ey=next.y-from.y;
        const len=Math.hypot(ex,ey);
        if(len<.1){edge++;continue;}
        // After a sharp reversal, finish this stroke with a short flick.
        if(dx*ex/len+dy*ey/len<-.55){edge=spine.length;break;}
        dx=ex/len;dy=ey/len;
        if(traversed+len>=distance) break;
        traversed+=len;from=next;edge++;
      }
      const t=i/12, offset=distance-traversed;
      const curl=radius*(.12+.11*Math.sin(seed))*t*t + nib*.095*Math.sin(t*5+seed+now*.0014)*t;
      knots.push({x:from.x+dx*offset-dy*curl,y:from.y+dy*offset+dx*curl});
    }
    const left=[],right=[];
    let headX,headY;
    for(let i=0;i<knots.length;i++){
      const t=i/12,p=knots[i],a=knots[Math.max(0,i-1)],b=knots[Math.min(12,i+1)];
      const len=Math.hypot(b.x-a.x,b.y-a.y)||1, tx=(b.x-a.x)/len,ty=(b.y-a.y)/len;
      if(i===0){headX=-tx;headY=-ty;}
      const width=nib*(.90+.28*Math.sin(t*Math.PI*1.6))*((1-t)**.83);
      const bias=.13*Math.sin(seed+4*t);
      left.push([p.x+ty*width*(1+bias),p.y-tx*width*(1+bias)]);
      right.push([p.x-ty*width*(1-bias),p.y+tx*width*(1-bias)]);
    }
    // A rounded wet head flows into an asymmetric shoulder and a pointed tip.
    const tip=left.pop();right.pop();
    const points=[...left,tip,...right.reverse()];
    const last=points.length-1;
    let d='M'+point(points[0]);
    for(let i=0;i<last;i++){
      const p=points[i],q=points[i+1];
      const before=points[Math.max(0,i-1)],after=points[Math.min(last,i+2)];
      let c1=p===tip ? p : p.map((v,k)=>v+(q[k]-before[k])/6);
      let c2=q===tip ? q : q.map((v,k)=>v-(after[k]-p[k])/6);
      if(i===0) c1=[p[0]-headX*step/3,p[1]-headY*step/3];
      if(i+1===last) c2=[q[0]-headX*step/3,q[1]-headY*step/3];
      d+='C'+point(c1)+' '+point(c2)+' '+point(q);
    }
    // Ease each shoulder into an off-centre crown. The leading tangent varies
    // slightly with the gesture while both joins meet the brush body smoothly.
    const a=points[last], b=points[0], nx=-headY, ny=headX;
    const skew=.10+.08*Math.sin(seed+now*.0016);
    const depth=nib*(.99+.09*Math.cos(seed+now*.0012));
    const crown=[(a[0]+b[0])/2+headX*depth+nx*nib*skew,
                 (a[1]+b[1])/2+headY*depth+ny*nib*skew];
    const offset=(p,along,across)=>[p[0]+headX*along+nx*across,p[1]+headY*along+ny*across];
    d+='C'+point(offset(a,depth*.70,0))+' '+point(offset(crown,0,-nib*.60))+' '+point(crown);
    d+='C'+point(offset(crown,0,nib*.43))+' '+point(offset(b,depth*.47,0))+' '+point(b);
    return d+'Z';
  }
  function close() {
    spine.length=0;
    cancelAnimationFrame(frame);frame=0;lastFrame=0;radius=0;vx=vy=0;lastMove=holdUntil=0;
    terrainPath.setAttribute('d','M0 0Z');visorPath.setAttribute('d','M0 0Z');
    portrait.classList.remove('open');
  }
  function draw(now) {
    if(home.dataset.view!=='home' || document.hidden){close();return;}
    const dt=Math.min(42,Math.max(1,now-lastFrame));lastFrame=now;
    const active=now<holdUntil;
    const gain=1-Math.exp(-dt/(reduced.matches?1:33));
    x+=(targetX-x)*gain;y+=(targetY-y)*gain;
    if(now-lastMove>30){const drag=Math.exp(-dt/95);vx*=drag;vy*=drag;}
    const targetRadius=active ? Math.min(196,117+Math.hypot(vx,vy)*20) : 0;
    radius+=(targetRadius-radius)*(1-Math.exp(-dt/(active?49:54)));
    if(!active && (radius<.5 || reduced.matches)){close();return;}
    const m=terrain.getScreenCTM();
    if(!m){close();return;}
    const inv=m.inverse(), plane=portrait.getBoundingClientRect(), d=outline({spine,x,y,speed:Math.min(3.6,Math.hypot(vx,vy)),radius,heading,seed},now);
    terrainPath.setAttribute('transform','matrix('+[inv.a,inv.b,inv.c,inv.d,inv.e,inv.f].join(' ')+')');
    visorPath.setAttribute('transform','translate('+(-plane.left)+' '+(-plane.top)+')');
    terrainPath.setAttribute('d',d);visorPath.setAttribute('d',d);
    portrait.classList.toggle('open',x>=plane.left && x<=plane.right && y>=plane.top && y<=plane.bottom);
    frame=requestAnimationFrame(draw);
  }
  function move(px,py,hold) {
    const now=performance.now();
    if(!frame){x=targetX=px;y=targetY=py;lastFrame=now-16;seed=Math.random()*Math.PI*2;}
    const dt=Math.max(8,now-lastMove);
    vx=.55*vx+.45*(px-targetX)/dt;vy=.55*vy+.45*(py-targetY)/dt;
    if(Math.hypot(vx,vy)>.08) heading=Math.atan2(vy,vx);
    targetX=px;targetY=py;lastMove=now;holdUntil=now+hold;
    if(!frame) frame=requestAnimationFrame(draw);
  }
  // The automatic pass uses the same brush in native portrait coordinates.
  // Its own trail rounds the two Z turns, independently of pointer input.
  const sweepPath=document.querySelector('#visor-sweep path');
  const sweepImage=portrait.querySelector('.visor-auto');
  sweepPath.setAttribute('transform','scale('+1/1096+' '+1/1003+')');
  const sweepTrail=[];
  // Measure the rounded route in portrait pixels so a change of direction
  // does not stall the brush head where the two strokes meet.
  const route=document.createElementNS('http://www.w3.org/2000/svg','path');
  route.setAttribute('d','M260 269 L762 277 Q826 278 770 301 L316 469 Q253 494 320 493 L817 483');
  const routeLength=route.getTotalLength();
  const period=5000, duration=2600;
  let sweepFrame=0,sweepTimer=0,start=0,running=false;
  function sweepPoint(t){
    const clock=Math.max(0,Math.min(1,t));
    const progress=clock-.30*Math.sin(6*Math.PI*clock)/(6*Math.PI);
    const position=route.getPointAtLength(progress*routeLength);
    return [position.x,position.y];
  }
  function sweep(now){
    const age=now-start;
    if(age>=duration){
      sweepImage.style.opacity=0;sweepPath.setAttribute('d','M0 0Z');
      sweepTrail.length=0;
      start+=period;
      sweepTimer=setTimeout(()=>{sweepFrame=requestAnimationFrame(sweep);},Math.max(0,start-now));
      return;
    }
    const t=Math.max(0,age/duration), [sx,sy]=sweepPoint(t),next=sweepPoint(t+.002),prev=sweepPoint(t-.002);
    const dx=next[0]-prev[0],dy=next[1]-prev[1];
    const edge=Math.min(1,t/.085,(1-t)/.105);
    const swell=edge*edge*(3-2*edge);
    const brush={spine:sweepTrail,x:sx,y:sy,heading:Math.atan2(dy,dx),speed:Math.hypot(dx,dy)/(.004*duration),
      radius:(196+12*Math.sin(t*Math.PI*2))*swell,seed:1.82};
    sweepPath.setAttribute('d',outline(brush,now));
    sweepImage.style.opacity=.95*swell;
    sweepFrame=requestAnimationFrame(sweep);
  }
  function syncSweep(){
    const enabled=home.dataset.view==='home' && !document.hidden && !reduced.matches;
    if(enabled===running) return;
    running=enabled;
    clearTimeout(sweepTimer);cancelAnimationFrame(sweepFrame);
    sweepTrail.length=0;sweepImage.style.opacity=0;sweepPath.setAttribute('d','M0 0Z');
    if(enabled){
      start=performance.now()+period;
      sweepTimer=setTimeout(()=>{sweepFrame=requestAnimationFrame(sweep);},period);
    }
  }
  new MutationObserver(syncSweep).observe(home,{attributes:true,attributeFilter:['data-view']});
  document.addEventListener('visibilitychange',syncSweep);
  reduced.addEventListener('change',syncSweep);
  syncSweep();
  stage.addEventListener('pointermove',e=>{
    if(home.dataset.view==='home' && e.pointerType!=='touch') move(e.clientX,e.clientY,65);
  },{passive:true});
  stage.addEventListener('pointerleave',()=>{holdUntil=0;});
  stage.addEventListener('pointercancel',close);
  portrait.addEventListener('click',()=>{
    if(portrait.disabled) return;
    const box=portrait.getBoundingClientRect();
    move(box.left+box.width*.495,box.top+box.height*.39,600);
  });
  portrait.addEventListener('blur',close);
  window.addEventListener('blur',close);
  window.addEventListener('keydown',e=>{if(e.key==='Escape') close();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) close();});
})();
