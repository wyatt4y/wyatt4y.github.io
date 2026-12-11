"use strict";

(() => {
  const section = document.querySelector(".experience");
  const stage = section.querySelector(".experience-stage");
  const viewport = section.querySelector(".experience-window");
  const track = section.querySelector(".experience-track");
  const cards = [...track.children];
  const links = [...section.querySelectorAll(".experience-years a")];
  const ids = cards.map(card => card.id);
  const anchors = cards.map(() => {
    const anchor = document.createElement("span");
    anchor.className = "experience-anchor";
    anchor.setAttribute("aria-hidden", "true");
    section.append(anchor);
    return anchor;
  });

  const staticMode = matchMedia("(prefers-reduced-motion: reduce), (max-height: 520px)");
  let travel = 0;
  let stops = [];
  let frame = 0;
  let active = -1;
  let drag = null;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  function smoothStep(value) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function display() {
    frame = 0;
    const distance = travel || Math.max(1, section.offsetHeight - window.innerHeight);
    const top = section.getBoundingClientRect().top;
    const progress = clamp(-top / distance, 0, 1);
    // Lead the paper change slightly; a narrow halo keeps letterforms legible
    // when foreground and background pass through nearby luminance values.
    const ink = 1 - (1 - progress) ** 2.4;
    stage.style.setProperty("--ink-mix", (ink * 100) + "%");
    stage.style.setProperty("--ink-edge", Math.exp(-(((progress-.37)/.18)**2)) * .92);
    if (!travel) return;
    const height = stage.clientHeight;
    const fadeIn = smoothStep((height * .91 - top) / (height * .45));
    const fadeOut = smoothStep((travel + top) / Math.min(height * .48, travel * .3));
    stage.style.setProperty("--heading-opacity", fadeIn * fadeOut);

    // Bring the first photo across the right edge before the pinned timeline takes over.
    const arrival = smoothStep((height * .65 - top) / (height * .65));
    const offset = clamp(-top, 0, travel);
    track.style.setProperty("--gallery-x", ((1 - arrival) * viewport.clientWidth - offset) + "px");
    const nearest = stops.reduce((best, at, i) =>
      Math.abs(offset - at) < Math.abs(offset - stops[best]) ? i : best, 0);
    if (nearest !== active) {
      links.forEach((link, i) => {
        if (i === nearest) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      active = nearest;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(display);
  }

  function measure() {
    section.classList.toggle("pinned", !staticMode.matches);
    travel = staticMode.matches ? 0 : Math.max(0, track.scrollWidth - viewport.clientWidth);
    section.classList.toggle("pinned", travel > 0);
    section.style.setProperty("--gallery-travel", travel + "px");

    cards.forEach((card, i) => {
      card.removeAttribute("id");
      anchors[i].removeAttribute("id");
      (travel ? anchors[i] : card).id = ids[i];
    });
    if (!travel) {
      track.style.removeProperty("--gallery-x");
      display();
      return;
    }

    const centers = cards.map(card => card.offsetLeft + card.offsetWidth / 2);
    const span = centers[centers.length - 1] - centers[0];
    stops = centers.map(center => (center - centers[0]) / span * travel);
    anchors.forEach((anchor, i) => { anchor.style.top = stops[i] + "px"; });
    display();
  }

  // Vertical scrolling remains native. Horizontal drags/wheel gestures pan the same canvas.
  function panTo(offset) {
    const start = window.scrollY + section.getBoundingClientRect().top;
    window.scrollTo({ top: start + clamp(offset, 0, travel), behavior: "instant" });
  }
  viewport.addEventListener("pointerdown", event => {
    if (!travel || !event.isPrimary || event.button !== 0) return;
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      offset: clamp(-section.getBoundingClientRect().top, 0, travel), engaged: false
    };
  });
  viewport.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.engaged) {
      const dy = Math.abs(event.clientY - drag.y);
      if (Math.abs(dx) < 5 || Math.abs(dx) < dy) return;
      drag.engaged = true;
      viewport.setPointerCapture(drag.id);
      viewport.classList.add("dragging");
    }
    panTo(drag.offset - dx);
  });
  function finishDrag() {
    if (drag && viewport.hasPointerCapture(drag.id)) viewport.releasePointerCapture(drag.id);
    drag = null;
    viewport.classList.remove("dragging");
  }
  window.addEventListener("pointerup", finishDrag);
  viewport.addEventListener("pointercancel", finishDrag);
  viewport.addEventListener("lostpointercapture", finishDrag);
  window.addEventListener("blur", finishDrag);
  viewport.addEventListener("wheel", event => {
    if (event.ctrlKey || !travel) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) && !event.shiftKey) return;
    const change = (event.deltaX || event.deltaY) *
      (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    const offset = clamp(-section.getBoundingClientRect().top, 0, travel);
    if ((offset === 0 && change < 0) || (offset === travel && change > 0)) return;
    event.preventDefault();
    panTo(offset + change);
  }, { passive: false });

  measure();
  new ResizeObserver(measure).observe(viewport);
  staticMode.addEventListener("change", measure);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("pageshow", schedule);
})();
