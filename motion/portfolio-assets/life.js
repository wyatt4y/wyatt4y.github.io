(() => {
  const gallery = document.querySelector(".life-fan");
  if (!gallery) return;
  const cards = Array.from(gallery.querySelectorAll(".life-frame"));
  // Show the pile as it enters, then let the outer cards spring into place.
  gallery.classList.add("is-stacked");
  let pending=0;
  const opener=new IntersectionObserver(([entry])=>{
    clearTimeout(pending);
    if(entry.isIntersecting && entry.intersectionRatio>=.18)
      pending=setTimeout(()=>gallery.classList.remove("is-stacked"),300);
  },{rootMargin:"0px 0px -32% 0px",threshold:.18});
  const reset=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting){clearTimeout(pending);gallery.classList.add("is-stacked");}
  });
  opener.observe(gallery);
  reset.observe(gallery);
  let hovered=null, focused=null, selected=null;
  function highlight() {
    const active=hovered || focused || selected;
    const index=cards.indexOf(active);
    cards.forEach((card,i)=>{
      card.classList.toggle("is-active",card===active);
      const distance=i-index;
      card.style.setProperty("--avoid",index>=0 && Math.abs(distance)===1 ? Math.sign(distance) : 0);
      card.querySelector("button")?.setAttribute("aria-pressed",String(card===selected));
    });
  }
  gallery.addEventListener("pointermove",event=>{
    if(event.pointerType==="touch" || gallery.classList.contains("is-stacked")) return;
    const card=event.target.closest(".life-frame");
    if(card!==hovered){hovered=card;highlight();}
  });
  gallery.addEventListener("pointerleave",()=>{hovered=null;highlight();});
  gallery.addEventListener("focusin",event=>{
    if(event.target.matches(":focus-visible")){
      focused=event.target.closest(".life-frame");highlight();
    }
  });
  gallery.addEventListener("focusout",()=>{focused=null;highlight();});
  cards.forEach((card, index) => {
    const filename = card.dataset.file.trim();
    if (!filename) return;
    const photo = new Image();
    photo.alt = card.dataset.alt || "";
    photo.onload = () => {
      card.removeAttribute("aria-hidden");
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", photo.alt || ("Life photo " + (index + 1)));
      button.setAttribute("aria-pressed", "false");
      button.append(photo);
      card.append(button);
      button.addEventListener("click",()=>{
        selected=selected===card ? null : card;
        highlight();
      });
      button.addEventListener("keydown", event => {
        if(event.key==="Escape"){selected=hovered=focused=null;highlight();}
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const controls = Array.from(gallery.querySelectorAll("button"));
        const offset = event.key === "ArrowLeft" ? -1 : 1;
        const next = controls[(controls.indexOf(button) + offset + controls.length) % controls.length];
        event.preventDefault();
        next.focus();
      });
    };
    photo.src = "portfolio-assets/life-photos/" + encodeURIComponent(filename);
  });
})();
