(() => {
  const story = document.getElementById("home");
  const stage = story.querySelector(".portrait-stage");
  const portrait = document.getElementById("portrait");
  const caption = stage.querySelector(".story-caption");
  const keywords = stage.querySelector(".research-marquees");
  const note = stage.querySelector(".hero-note");
  const down = stage.querySelector(".down");

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, low=0, high=1) => Math.min(high, Math.max(low, value));
  const smooth = n => n*n*(3-2*n);
  const mix = (a,b,n) => a + (b-a)*n;
  const set = (name,value) => stage.style.setProperty(name,value);

  // Two identical runs keep each marquee seamless at any viewport width.
  for (const track of keywords.querySelectorAll(".keyword-track")) {
    const copy = track.firstElementChild.cloneNode(true);
    copy.setAttribute("aria-hidden","true");
    track.append(copy);
  }

  let scrollFrame=0, lastLayout="";
  function renderStory() {
    scrollFrame=0;
    const bounds=story.getBoundingClientRect();
    const h=stage.clientHeight, w=stage.clientWidth;
    const progress=clamp(-bounds.top/Math.max(1,bounds.height-h));
    const outside=bounds.bottom<=0 || bounds.top>=innerHeight || document.hidden;
    const layoutKey=[w,h,progress,outside,reduced.matches].join(",");
    if(layoutKey===lastLayout) return;
    lastLayout=layoutKey;
    story.classList.toggle("offscreen",outside);
    story.dataset.view=progress===0 ? "home" : progress===1 ? "about" : "transition";

    // Narrow the viewfinder from 16:9 to 3:2. Its lower
    // boundary travels from the jacket hem to just beneath the chin.
    const t=smooth(progress);
    const narrow=w<=700;
    const startHeight=Math.min(h*.93,w*(narrow?1.28:.85),940);
    const endWidth=Math.min(w*(narrow?.61:.35),h*.63,680);
    const ratio=mix(16/9,3/2,t);
    const frameHeight=mix(startHeight,endWidth/(3/2),t);
    const top=mix(-58,73,t), bottom=mix(1003,657,t);
    const scale=frameHeight/(bottom-top);
    const endCenter=h*(narrow?.445:.45);
    set("--frame-width",frameHeight*ratio+"px");
    set("--frame-ratio",ratio);
    set("--plane-width",1096*scale+"px");
    set("--plane-top",-top*scale+"px");
    set("--photo-bottom",mix(0,h-endCenter-frameHeight/2,t)+"px");
    set("--keyword-y",endCenter+"px");

    set("--color-drain",t);

    set("--fx-opacity",1-smooth(clamp(progress/.52)));
    set("--corner-opacity",1-smooth(clamp(progress/.40)));
    set("--about-opacity",smooth(clamp((progress-.13)/.78)));
    set("--matte-opacity",smooth(clamp((progress-.48)/.46)));
    set("--caption-opacity",smooth(clamp((progress-.65)/.32)));

    const inactive=progress>.025 || outside;
    portrait.disabled=inactive;
    caption.inert=progress<.70;
    keywords.inert=progress<.40;
    note.inert=progress>.40;
    down.inert=progress>.40;

  }
  function scheduleStory(){if(!scrollFrame)scrollFrame=requestAnimationFrame(renderStory);}
  window.addEventListener("scroll",scheduleStory,{passive:true});
  window.addEventListener("resize",scheduleStory);
  window.addEventListener("pageshow",scheduleStory);
  document.addEventListener("visibilitychange",scheduleStory);
  reduced.addEventListener("change",scheduleStory);
  renderStory();
})();
