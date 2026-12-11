"use strict";

// Chapter text and images are kept together for editing.
const projects = [
  {id:"petmaster", title:"PetMaster", image:"petmaster.webp", alt:"PetMaster prototype and exhibition board", description:"PetMaster connects multiple sensors, hardware devices and a companion mobile app in one IoT system for pet care."},
  {id:"talking-garments", title:"Talking Garments", image:"garments.webp", alt:"Garment prototypes with embedded electronics", description:"In a physical store, multiple agents use data from multimodal sensors to hold a conversation with the shopper. The agents coordinate their roles across turns and offer personalized shopping advice."},
  {id:"uivla", title:"UiVLA", image:"uivla.webp", alt:"First-person HoloLens view of a notification positioned in the room", description:"UiVLA uses a fine-tuned vision-language-action model to place interface elements in mixed reality. Users can adjust their placement with voice commands."}
];
const byId = id => document.getElementById(id);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function node(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text) result.textContent = text;
  return result;
}
function image(path, alt) {
  const result = node("img");
  result.src = "portfolio-assets/deck/" + path;
  result.alt = alt;
  result.decoding = "async";
  return result;
}
function stop(parent, id) {
  const result = node("div","stop");
  result.id = id;
  parent.append(result);
}
function anchor(parent, id, title, text) {
  const result = node("a","",text);
  result.href = "#" + id;
  result.setAttribute("aria-label",title);
  parent.append(result);
}
const poses = [["-2%","-2%","-6deg"],["1%","1%","4deg"],["4%","3%","-1deg"]];
projects.forEach((item,index) => {
  const card = node("figure","card");
  ["--x","--y","--tilt"].forEach((key,axis) => card.style.setProperty(key,poses[index][axis]));
  card.append(image(item.image,item.alt));
  byId("stack").append(card);
  const article = node("article");
  article.append(node("h3","",item.title),node("p","",item.description));
  byId("projectText").append(article);
  anchor(byId("projectNav"),item.id,item.title);
  stop(byId("projectStops"),item.id);
});

// A naturally scrolling page drives the pinned chapters. Anchors work with touch,
// keyboard, the navigation menu, and the browser's Back/Forward buttons.
const counters = new Intl.NumberFormat("en",{minimumIntegerDigits:2});
function selectItem(nav,index) {
  [...nav.children].forEach((link,i)=>{
    if(i===index) link.setAttribute("aria-current","true");
    else link.removeAttribute("aria-current");
  });
}
function selectProject(index) {
  [...byId("stack").children].forEach((card,i)=>{
    card.classList.toggle("seen",i<=index);
    card.setAttribute("aria-hidden",String(i!==index));
  });
  [...byId("projectText").children].forEach((panel,i)=>{
    panel.classList.toggle("current",i===index);
    panel.inert=i!==index;
  });
  selectItem(byId("projectNav"),index);
  byId("projectCount").textContent=counters.format(index+1)+" / 03";
}
const projectSection = byId("projects");
let currentProject = -1;
let scrollFrame = 0;
function updateScene() {
  scrollFrame = 0;
  const bounds = projectSection.getBoundingClientRect();
  const stepHeight = bounds.height / projects.length;
  const index = Math.min(projects.length-1, Math.max(0, Math.round(-bounds.top/stepHeight)));
  if (index !== currentProject) {
    selectProject(index);
    currentProject = index;
  }
}
function queueScene() { if(!scrollFrame) scrollFrame=requestAnimationFrame(updateScene); }
window.addEventListener("scroll",queueScene,{passive:true});
window.addEventListener("resize",queueScene);
window.addEventListener("pageshow",queueScene);
motion.addEventListener("change",queueScene);
const clone=byId("logoBelt").firstElementChild.cloneNode(true);
clone.setAttribute("aria-hidden","true");clone.inert=true;
byId("logoBelt").append(clone);
const toggle=byId("menuButton"), menu=byId("menu");
function setMenu(open) {
  toggle.setAttribute("aria-expanded",String(open));
  toggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");
  menu.hidden=!open;
}
toggle.addEventListener("click",()=>setMenu(menu.hidden));
document.addEventListener("click",e=>{
  if(!menu.hidden && e.target!==toggle && !toggle.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape" && !menu.hidden){setMenu(false);toggle.focus();}
});
window.addEventListener("hashchange",()=>{setMenu(false);queueScene();});
updateScene();

// Keep the last signed scroll speed between gestures. The two equal logo
// groups make wrapping in either direction visually continuous.
(() => {
  const belt = byId("logoBelt");
  const ribbon = belt.parentElement;
  const unit = belt.firstElementChild;
  let speed=34, target=34, shift=0, width=0, lastPaint=0, frame=0, visible=false;
  let previousY=window.scrollY, previousTime=performance.now(), lastWheel=0;
  function setSpeed(delta,elapsed) {
    if(Math.abs(delta)<.5) return;
    const rate=Math.abs(delta)/Math.min(80,Math.max(12,elapsed));
    target=Math.sign(delta)*Math.min(280,27+rate*60);
  }
  function paint(now) {
    const dt=lastPaint ? Math.min(60,now-lastPaint) : 0;
    lastPaint=now;
    speed+=(target-speed)*(1-Math.exp(-dt/120));
    if(width) {
      shift=((shift+speed*dt/1000)%width+width)%width;
      belt.style.transform='translate3d('+(shift-width)+'px,0,0)';
    }
    frame=requestAnimationFrame(paint);
  }
  function resume() {
    if(visible && !document.hidden && !motion.matches) {
      if(!frame) frame=requestAnimationFrame(paint);
    } else {
      cancelAnimationFrame(frame); frame=0; lastPaint=0;
      if(motion.matches) belt.style.removeProperty('transform');
    }
  }
  new ResizeObserver(()=>{ width=unit.getBoundingClientRect().width; }).observe(unit);
  new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; resume(); }).observe(ribbon);
  window.addEventListener('scroll',()=>{
    const now=performance.now(), y=window.scrollY;
    if(now-lastWheel>90) setSpeed(y-previousY,now-previousTime);
    previousY=y; previousTime=now;
  },{passive:true});
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey || !event.deltaY) return;
    const now=performance.now(), factor=event.deltaMode===1 ? 16 : event.deltaMode===2 ? innerHeight : 1;
    setSpeed(event.deltaY*factor,now-lastWheel); lastWheel=now;
  },{passive:true});
  let touchY=0, touchTime=0;
  window.addEventListener('touchstart',event=>{
    touchY=event.touches[0].clientY; touchTime=performance.now();
  },{passive:true});
  window.addEventListener('touchmove',event=>{
    if(event.touches.length!==1) return;
    const now=performance.now(), y=event.touches[0].clientY;
    setSpeed(touchY-y,now-touchTime);
    touchY=y; touchTime=now;
  },{passive:true});
  motion.addEventListener('change',resume);
  document.addEventListener('visibilitychange',resume);
})();
