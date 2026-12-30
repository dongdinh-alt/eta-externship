// Site chrome and shared widgets: header, nav, language menu, mobile menu,
// modal, buttons, back-to-top.

import { reducedMotion } from "./motion.js";

/* Header: shrink (minimize) after scrolling — stays visible ---------- */
export function initHeader() {
  const header = document.querySelector(".lp-header");
  if (!header) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

/* Nav hover pill slides between links ----------------------------------- */
export function initNavPill() {
  const list = document.querySelector(".lp-nav__list");
  if (!list) return;
  const pill = list.querySelector(".lp-nav__pill");
  const links = [...list.querySelectorAll(".lp-nav__link")];
  const current = links.find((l) => l.getAttribute("aria-current") === "page");
  const moveTo = (link, visible = true) => {
    if (!link) {
      pill.style.setProperty("--o", 0);
      return;
    }
    pill.style.setProperty("--x", `${link.offsetLeft}px`);
    pill.style.setProperty("--w", `${link.offsetWidth}px`);
    pill.style.setProperty("--o", visible ? 1 : 0);
  };
  links.forEach((link) => {
    link.addEventListener("pointerenter", () => moveTo(link));
    link.addEventListener("focus", () => moveTo(link));
  });
  list.addEventListener("pointerleave", () => moveTo(current, Boolean(current)));
  // Place the pill on the current page instantly (no slide-in on load);
  // hover still animates via the CSS transition. Wait for fonts so offsets are correct.
  const placeInstantly = () => {
    pill.style.transition = "none";
    moveTo(current, Boolean(current));
    void pill.offsetWidth;
    requestAnimationFrame(() => (pill.style.transition = ""));
  };
  placeInstantly();
  document.fonts?.ready.then(placeInstantly);
}

/* Disclosure dropdown (language) ---------------------------------------- */
export function initDisclosures() {
  document.querySelectorAll("[data-disclosure]").forEach((btn) => {
    const menu = btn.nextElementSibling;
    const close = () => btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      btn.setAttribute("aria-expanded", String(btn.getAttribute("aria-expanded") !== "true"));
    });
    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        close();
        btn.focus();
      }
    });
  });
}

/* Mobile menu ----------------------------------------------------------- */
export function initMobileMenu() {
  const btn = document.querySelector(".lp-burger");
  const panel = document.getElementById("mobile-nav");
  const header = document.querySelector(".lp-header");
  if (!btn || !panel) return;
  const set = (open) => {
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    panel.classList.toggle("is-open", open);
    header.classList.toggle("is-menu-open", open);
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) panel.querySelector("a")?.focus({ preventScroll: true });
  };
  btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  panel.addEventListener("click", (e) => {
    if (e.target.closest("a")) set(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.classList.contains("is-open")) {
      set(false);
      btn.focus();
    }
  });
}

/* Buttons: duplicate label for the hover text-roll ---------------------- */
export function initButtons() {
  document.querySelectorAll(".lp-btn__label").forEach((label) => {
    if (!label.dataset.text) label.dataset.text = label.textContent.trim();
  });
}

/* Back to top ------------------------------------------------------------ */
export function initToTop() {
  document.querySelectorAll("[data-to-top]").forEach((btn) =>
    btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }))
  );
}

/* Smooth in-page anchors that respect the fixed header ------------------ */
export function initAnchors() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });
}

/* Modal (native <dialog>) with exit animation --------------------------- */
export function openModal(dialog) {
  if (!dialog) return;
  dialog.classList.remove("is-closing");
  dialog.showModal();
  burstConfetti(dialog);
}
export function closeModal(dialog) {
  if (!dialog?.open) return;
  if (reducedMotion) {
    dialog.close();
    return;
  }
  dialog.classList.add("is-closing");
  dialog.addEventListener("animationend", () => {
    dialog.classList.remove("is-closing");
    dialog.close();
  }, { once: true });
}
export function initModals() {
  document.querySelectorAll("dialog.lp-modal").forEach((dialog) => {
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog || e.target.closest("[data-close]")) closeModal(dialog);
    });
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeModal(dialog);
    });
  });
}

function burstConfetti(dialog) {
  const host = dialog.querySelector(".lp-confetti");
  if (!host || reducedMotion) return;
  host.innerHTML = "";
  const colors = ["--color-blue-500", "--color-orange-500", "--color-navy-800", "--color-blue-100", "--color-amber-300"].map((t) => `var(${t})`);
  for (let i = 0; i < 36; i++) {
    const p = document.createElement("i");
    const angle = Math.random() * Math.PI * 2;
    const dist = 120 + Math.random() * 180;
    p.style.setProperty("--c", colors[i % colors.length]);
    p.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--y", `${Math.sin(angle) * dist - 60}px`);
    p.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    p.style.setProperty("--d", `${Math.random() * 120}ms`);
    host.append(p);
  }
}
