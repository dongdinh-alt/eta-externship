// Scroll + pointer driven micro-interactions. Every effect is opt-in through a
// data attribute so markup stays the single source of truth.

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* Split headings into words so each can animate on its own ------------- */
export function splitWords(root = document) {
  root.querySelectorAll("[data-split]").forEach((el) => {
    if (el.dataset.splitDone) return;
    let index = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.append(document.createTextNode(" "));
              return;
            }
            const outer = document.createElement("span");
            outer.className = "lp-w";
            outer.style.setProperty("--wi", index++);
            const inner = document.createElement("span");
            inner.textContent = part;
            outer.append(inner);
            frag.append(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches("br, svg, img")) {
          walk(child);
        }
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    [...el.children].forEach((c) => c.setAttribute("aria-hidden", "true"));
    el.dataset.splitDone = "1";
  });
}

/* Reveal on enter ------------------------------------------------------- */
export function initReveal(root = document) {
  const targets = root.querySelectorAll("[data-reveal], [data-split]");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-in"));
    return;
  }
  // Stagger siblings that share a [data-stagger] parent
  root.querySelectorAll("[data-stagger]").forEach((group) => {
    [...group.querySelectorAll(":scope > [data-reveal]")].forEach((el, i) => el.style.setProperty("--i", i));
  });
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
  );
  targets.forEach((el) => io.observe(el));
}

/* Count up from 0 when visible: data-count-to="800" --------------------- */
export function initCountUp() {
  const items = [...document.querySelectorAll("[data-count-to]")];
  if (!items.length || reducedMotion || !("IntersectionObserver" in window)) return;
  const run = (el) => {
    const to = parseFloat(el.dataset.countTo);
    const dur = 1600;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));  // ease-out cubic
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        run(entry.target);
      });
    },
    { threshold: 0.6 }
  );
  items.forEach((el) => {
    el.style.minWidth = `${el.dataset.countTo.length}ch`;  // reserve the final width
    el.textContent = "0";
    io.observe(el);
  });
}

/* Scroll loop: one rAF handler drives all scroll-linked effects --------- */
const scrollEffects = [];
let ticking = false;
function runScroll() {
  ticking = false;
  const vh = window.innerHeight;
  scrollEffects.forEach((fx) => fx(vh));
}
function requestScroll() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(runScroll);
  }
}
export function onScrollFrame(fn) {
  scrollEffects.push(fn);
  if (scrollEffects.length === 1) {
    window.addEventListener("scroll", requestScroll, { passive: true });
    window.addEventListener("resize", requestScroll);
  }
  requestScroll();
}

/* Rotate with scroll: data-rotate-scroll="0.05" (deg per px) ----------- */
export function initScrollRotate() {
  const items = [...document.querySelectorAll("[data-rotate-scroll]")];
  if (!items.length || reducedMotion) return;
  onScrollFrame(() => {
    items.forEach((el) => {
      const k = parseFloat(el.dataset.rotateScroll) || 0.04;
      el.style.setProperty("--rot", `${(window.scrollY * k).toFixed(2)}deg`);
    });
  });
}

/* Spotlight glow follows pointer inside cards --------------------------- */
export function initSpotlight() {
  if (!finePointer) return;
  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest?.("[data-spotlight]");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--px", `${e.clientX - r.left}px`);
    card.style.setProperty("--py", `${e.clientY - r.top}px`);
  }, { passive: true });
}

/* Pointer parallax scene: [data-scene] [data-depth="20"] ---------------- */
export function initScenes() {
  if (!finePointer || reducedMotion) return;
  document.querySelectorAll("[data-scene]").forEach((scene) => {
    const layers = [...scene.querySelectorAll("[data-depth]")];
    let raf = 0;
    scene.addEventListener("pointermove", (e) => {
      const r = scene.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        layers.forEach((l) => {
          const d = parseFloat(l.dataset.depth);
          l.style.transform = `translate3d(${(x * d).toFixed(1)}px, ${(y * d).toFixed(1)}px, 0)`;
        });
      });
    });
    scene.addEventListener("pointerleave", () => layers.forEach((l) => (l.style.transform = "")));
  });
}

