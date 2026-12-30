// Page-level widgets shared by several pages: carousel, chat mock,
// lead form (partner), blog filter, reading progress + TOC.

import { reducedMotion } from "./motion.js";
import { bindLiveValidation, validateScope } from "./validate.js";
import { openModal } from "./ui.js";

/* Carousel: [data-carousel] > [data-slide]*, [data-prev], [data-next], [data-dots]
   Slides crossfade with a clip-path wipe; autoplay pauses on hover/focus. */
export function initCarousels() {
  document.querySelectorAll("[data-carousel]").forEach((root) => {
    const slides = [...root.querySelectorAll("[data-slide]")];
    if (slides.length < 2) return;
    const dots = root.querySelector("[data-dots]");
    const live = root.querySelector("[data-carousel-live]");
    let index = slides.findIndex((s) => s.classList.contains("is-active"));
    if (index < 0) index = 0;
    let timer = 0;
    const interval = parseInt(root.dataset.carousel, 10) || 5000;

    const dotButtons = slides.map((_, i) => {
      if (!dots) return null;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lp-dots__dot";
      b.setAttribute("aria-label", `Ảnh ${i + 1} / ${slides.length}`);
      b.addEventListener("click", () => go(i, i > index ? 1 : -1));
      dots.append(b);
      return b;
    });

    const render = (dir = 1, prev = null) => {
      slides.forEach((s, i) => {
        s.classList.toggle("is-active", i === index);
        // keep the outgoing slide visible underneath while the new one animates in
        s.classList.toggle("is-prev", s === prev);
        s.classList.toggle("is-rev", dir < 0);
        s.setAttribute("aria-hidden", String(i !== index));
      });
      dotButtons.forEach((d, i) => d && d.setAttribute("aria-current", String(i === index)));
      if (live) live.textContent = `${index + 1} / ${slides.length}`;
      root.style.setProperty("--index", index);
    };
    const go = (i, dir = 1) => {
      root.classList.add("is-animated"); // no curtain on first paint
      const prev = slides[index];
      index = (i + slides.length) % slides.length;
      render(dir, prev);
      restart();
    };
    const restart = () => {
      clearInterval(timer);
      if (reducedMotion || root.dataset.autoplay === "false") return;
      timer = setInterval(() => go(index + 1, 1), interval);
    };
    root.querySelector("[data-prev]")?.addEventListener("click", () => go(index - 1, -1));
    root.querySelector("[data-next]")?.addEventListener("click", () => go(index + 1, 1));
    root.addEventListener("pointerenter", () => clearInterval(timer));
    root.addEventListener("pointerleave", restart);
    root.addEventListener("focusin", () => clearInterval(timer));
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(index - 1, -1);
      if (e.key === "ArrowRight") go(index + 1, 1);
    });
    // Swipe
    let startX = 0;
    root.addEventListener("pointerdown", (e) => (startX = e.clientX));
    root.addEventListener("pointerup", (e) => {
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    render();
    restart();
  });
}

/* Switcher: [data-switch] buttons update a target's image + caption ----- */
export function initSwitchers() {
  document.querySelectorAll("[data-switch]").forEach((group) => {
    const target = document.getElementById(group.dataset.switch);
    const buttons = [...group.querySelectorAll("button")];
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        const img = target.querySelector("img");
        const title = target.querySelector("[data-switch-title]");
        const sub = target.querySelector("[data-switch-sub]");
        target.classList.remove("is-swapping");
        void target.offsetWidth;
        target.classList.add("is-swapping");
        if (img && btn.dataset.img) img.src = btn.dataset.img;
        if (title) title.textContent = btn.dataset.title || "";
        if (sub) sub.textContent = btn.dataset.sub || "";
      });
    });
  });
}

/* Chat mock: bubbles appear in sequence with a typing indicator ---------- */
export function initChat() {
  document.querySelectorAll("[data-chat]").forEach((chat) => {
    const bubbles = [...chat.querySelectorAll("[data-msg]")];
    const typing = chat.querySelector("[data-typing]");
    if (reducedMotion) {
      bubbles.forEach((b) => b.classList.add("is-shown"));
      return;
    }
    let played = false;
    const play = async () => {
      if (played) return;
      played = true;
      for (const b of bubbles) {
        if (b.dataset.msg === "bot" && typing) {
          b.before(typing);
          typing.classList.add("is-shown");
          await wait(900);
          typing.classList.remove("is-shown");
        }
        b.classList.add("is-shown");
        await wait(520);
      }
    };
    new IntersectionObserver((entries, io) => {
      if (entries[0].isIntersecting) {
        play();
        io.disconnect();
      }
    }, { threshold: 0.4 }).observe(chat);
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* Lead form (Become a partner) ------------------------------------------ */
export function initLeadForms() {
  document.querySelectorAll("[data-lead-form]").forEach((form) => {
    bindLiveValidation(form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validateScope(form)) return;
      const btn = form.querySelector('[type="submit"]');
      btn.classList.add("is-loading");
      // TODO(integration): POST new FormData(form) to the CRM endpoint.
      await wait(1100);
      btn.classList.remove("is-loading");
      form.reset();
      form.querySelectorAll(".is-valid").forEach((f) => f.classList.remove("is-valid"));
      openModal(document.getElementById(form.dataset.leadForm));
    });
  });
}

/* Blog filter chips with FLIP-style fade -------------------------------- */
export function initBlogFilter() {
  const bar = document.querySelector("[data-filter]");
  if (!bar) return;
  const cards = [...document.querySelectorAll("[data-cat]")];
  const empty = document.querySelector("[data-filter-empty]");
  const chips = [...bar.querySelectorAll("button")];
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      const cat = chip.dataset.value;
      let shown = 0;
      cards.forEach((card, i) => {
        const match = cat === "all" || card.dataset.cat === cat;
        card.classList.toggle("is-filtered-out", !match);
        card.hidden = !match;
        if (match) {
          card.style.setProperty("--i", shown++);
          card.classList.remove("is-in");
          requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add("is-in")));
        }
      });
      if (empty) empty.hidden = shown > 0;
    });
  });
}

/* Reading progress + active TOC item (blog detail) ---------------------- */
export function initArticle() {
  const article = document.querySelector("[data-article]");
  if (!article) return;
  const bar = document.querySelector("[data-progress]");
  const links = [...document.querySelectorAll("[data-toc] a")];
  const heads = links.map((l) => document.getElementById(l.getAttribute("href").slice(1))).filter(Boolean);
  const update = () => {
    const r = article.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
    let active = heads[0];
    heads.forEach((h) => {
      if (h.getBoundingClientRect().top < 160) active = h;
    });
    links.forEach((l) => l.setAttribute("aria-current", String(l.getAttribute("href") === `#${active?.id}`)));
  };
  window.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  update();

  document.querySelectorAll("[data-copy-link]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        btn.classList.add("is-done");
        btn.querySelector("[data-copy-label]").textContent = "Đã sao chép";
        setTimeout(() => {
          btn.classList.remove("is-done");
          btn.querySelector("[data-copy-label]").textContent = "Sao chép link";
        }, 1800);
      } catch {
        /* clipboard blocked — no-op */
      }
    });
  });
}
