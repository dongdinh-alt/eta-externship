(() => {
  // assets/js/modules/motion.js
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function splitWords(root = document) {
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
  function initReveal(root = document) {
    const targets = root.querySelectorAll("[data-reveal], [data-split]");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-in"));
      return;
    }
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
  function initCountUp() {
    const items = [...document.querySelectorAll("[data-count-to]")];
    if (!items.length || reducedMotion || !("IntersectionObserver" in window)) return;
    const run = (el) => {
      const to = parseFloat(el.dataset.countTo);
      const dur = 1600;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min((now - start) / dur, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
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
      el.style.minWidth = `${el.dataset.countTo.length}ch`;
      el.textContent = "0";
      io.observe(el);
    });
  }
  var scrollEffects = [];
  var ticking = false;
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
  function onScrollFrame(fn) {
    scrollEffects.push(fn);
    if (scrollEffects.length === 1) {
      window.addEventListener("scroll", requestScroll, { passive: true });
      window.addEventListener("resize", requestScroll);
    }
    requestScroll();
  }
  function initScrollRotate() {
    const items = [...document.querySelectorAll("[data-rotate-scroll]")];
    if (!items.length || reducedMotion) return;
    onScrollFrame(() => {
      items.forEach((el) => {
        const k = parseFloat(el.dataset.rotateScroll) || 0.04;
        el.style.setProperty("--rot", `${(window.scrollY * k).toFixed(2)}deg`);
      });
    });
  }
  function initSpotlight() {
    if (!finePointer) return;
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest?.("[data-spotlight]");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--px", `${e.clientX - r.left}px`);
      card.style.setProperty("--py", `${e.clientY - r.top}px`);
    }, { passive: true });
  }
  function initScenes() {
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
      scene.addEventListener("pointerleave", () => layers.forEach((l) => l.style.transform = ""));
    });
  }

  // assets/js/modules/ui.js
  function initHeader() {
    const header = document.querySelector(".lp-header");
    if (!header) return;
    let ticking2 = false;
    const update = () => {
      ticking2 = false;
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", () => {
      if (!ticking2) {
        ticking2 = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }
  function initNavPill() {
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
    const placeInstantly = () => {
      pill.style.transition = "none";
      moveTo(current, Boolean(current));
      void pill.offsetWidth;
      requestAnimationFrame(() => pill.style.transition = "");
    };
    placeInstantly();
    document.fonts?.ready.then(placeInstantly);
  }
  function initDisclosures() {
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
  function initMobileMenu() {
    const btn = document.querySelector(".lp-burger");
    const panel = document.getElementById("mobile-nav");
    const header = document.querySelector(".lp-header");
    if (!btn || !panel) return;
    const set = (open) => {
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "\u0110\xF3ng menu" : "M\u1EDF menu");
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
  function initButtons() {
    document.querySelectorAll(".lp-btn__label").forEach((label) => {
      if (!label.dataset.text) label.dataset.text = label.textContent.trim();
    });
  }
  function initToTop() {
    document.querySelectorAll("[data-to-top]").forEach(
      (btn) => btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }))
    );
  }
  function initAnchors() {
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
  function openModal(dialog) {
    if (!dialog) return;
    dialog.classList.remove("is-closing");
    dialog.showModal();
    burstConfetti(dialog);
  }
  function closeModal(dialog) {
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
  function initModals() {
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

  // assets/js/modules/select.js
  var CHEVRON = '<svg class="lp-dd__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var CHECK = '<svg class="lp-dd__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var MENU_MAX = 280;
  var GAP = 8;
  var plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
  var uid = 0;
  var openOne = null;
  function enhance(select) {
    const id = select.id || `lp-dd-${++uid}`;
    const label = select.labels?.[0];
    const wrap = document.createElement("div");
    wrap.className = "lp-dd";
    select.before(wrap);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = `${id}-btn`;
    btn.className = "lp-select lp-dd__btn";
    btn.setAttribute("role", "combobox");
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", `${id}-list`);
    if (select.required) btn.setAttribute("aria-required", "true");
    btn.innerHTML = `<span class="lp-dd__value"></span>${CHEVRON}`;
    const valueEl = btn.firstElementChild;
    const list = document.createElement("div");
    list.id = `${id}-list`;
    list.className = "lp-dd__menu";
    list.setAttribute("role", "listbox");
    if (label) {
      label.id || (label.id = `${id}-label`);
      btn.setAttribute("aria-labelledby", label.id);
      list.setAttribute("aria-labelledby", label.id);
      label.addEventListener("click", (e) => {
        e.preventDefault();
        btn.focus();
      });
    }
    select.classList.remove("lp-select");
    select.classList.add("lp-dd__native");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    wrap.append(btn, list, select);
    let active = -1;
    let typed = "";
    let typedAt = 0;
    const isOpen = () => btn.getAttribute("aria-expanded") === "true";
    const choices = () => [...select.options].filter((o) => o.value !== "");
    function sync() {
      const opt = select.selectedOptions[0];
      valueEl.textContent = opt ? opt.textContent : "";
      btn.classList.toggle("is-placeholder", !select.value);
      btn.disabled = select.disabled;
      ["aria-invalid", "aria-describedby"].forEach((a) => {
        if (select.hasAttribute(a)) btn.setAttribute(a, select.getAttribute(a));
        else btn.removeAttribute(a);
      });
    }
    function render() {
      list.replaceChildren(...choices().map((o, i) => {
        const el = document.createElement("div");
        el.id = `${id}-opt-${i}`;
        el.className = "lp-dd__opt";
        el.setAttribute("role", "option");
        el.setAttribute("aria-selected", String(o.selected));
        if (o.disabled) el.setAttribute("aria-disabled", "true");
        el.innerHTML = `<span></span>${CHECK}`;
        el.firstElementChild.textContent = o.textContent;
        return el;
      }));
    }
    function setActive(i, scroll = true) {
      list.children[active]?.classList.remove("is-active");
      active = i;
      const el = list.children[i];
      if (!el) return btn.removeAttribute("aria-activedescendant");
      el.classList.add("is-active");
      btn.setAttribute("aria-activedescendant", el.id);
      if (!scroll) return;
      if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop - GAP;
      else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight + GAP;
    }
    function step(from, dir) {
      const opts = choices();
      for (let i = from + dir; i >= 0 && i < opts.length; i += dir) if (!opts[i].disabled) return i;
      return from;
    }
    function open() {
      if (isOpen() || btn.disabled) return;
      openOne?.();
      render();
      const r = btn.getBoundingClientRect();
      const below = window.innerHeight - r.bottom - GAP * 2;
      const headerBottom = document.querySelector(".lp-header__bar")?.getBoundingClientRect().bottom ?? 0;
      const above = r.top - Math.max(0, headerBottom) - GAP * 2;
      const need = Math.min(list.scrollHeight, MENU_MAX);
      const up = below < need && above > below;
      wrap.classList.toggle("is-up", up);
      list.style.maxHeight = `${Math.max(120, Math.min(MENU_MAX, up ? above : below))}px`;
      btn.setAttribute("aria-expanded", "true");
      openOne = close;
      const selected = choices().findIndex((o) => o.selected);
      setActive(selected >= 0 ? selected : step(-1, 1));
    }
    function close() {
      if (!isOpen()) return;
      btn.setAttribute("aria-expanded", "false");
      btn.removeAttribute("aria-activedescendant");
      active = -1;
      if (openOne === close) openOne = null;
    }
    function choose(i) {
      const opt = choices()[i];
      if (!opt || opt.disabled) return;
      const changed = select.value !== opt.value;
      select.value = opt.value;
      close();
      if (changed) {
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    function typeahead(key) {
      const now = Date.now();
      typed = now - typedAt > 700 ? key : typed + key;
      typedAt = now;
      const opts = choices();
      const q = plain(typed);
      const start = typed.length > 1 ? Math.max(active, 0) : active + 1;
      for (let k = 0; k < opts.length; k++) {
        const i = (start + k) % opts.length;
        if (!opts[i].disabled && plain(opts[i].textContent).startsWith(q)) return setActive(i);
      }
    }
    btn.addEventListener("click", () => {
      btn.focus({ preventScroll: true });
      if (isOpen()) close();
      else open();
    });
    btn.addEventListener("keydown", (e) => {
      if (e.altKey && e.key === "ArrowUp" && isOpen()) {
        e.preventDefault();
        return choose(active);
      }
      if (e.ctrlKey || e.metaKey) return;
      const printable = e.key.length === 1 && e.key !== " ";
      const typing = e.key === " " && typed && Date.now() - typedAt < 700;
      if (!isOpen()) {
        if (["ArrowDown", "ArrowUp", "Enter", " ", "Home", "End"].includes(e.key) || printable) {
          e.preventDefault();
          open();
          if (e.key === "Home") setActive(step(-1, 1));
          if (e.key === "End") setActive(step(choices().length, -1));
          if (printable) typeahead(e.key);
        }
        return;
      }
      if (printable || typing) {
        e.preventDefault();
        return typeahead(e.key);
      }
      if (e.key === "Tab") return choose(active);
      const moves = {
        ArrowDown: () => setActive(step(active, 1)),
        ArrowUp: () => setActive(step(active, -1)),
        Home: () => setActive(step(-1, 1)),
        End: () => setActive(step(choices().length, -1)),
        Enter: () => choose(active),
        " ": () => choose(active),
        Escape: () => {
          e.stopPropagation();
          close();
        }
      };
      if (moves[e.key]) {
        e.preventDefault();
        moves[e.key]();
      }
    });
    btn.addEventListener("blur", () => {
      close();
      select.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    });
    const indexOf = (e) => [...list.children].indexOf(e.target.closest(".lp-dd__opt"));
    list.addEventListener("mousedown", (e) => e.preventDefault());
    list.addEventListener("click", (e) => choose(indexOf(e)));
    list.addEventListener("pointermove", (e) => {
      const i = indexOf(e);
      if (i >= 0 && i !== active && !choices()[i].disabled) setActive(i, false);
    });
    select.focus = (opts) => btn.focus(opts);
    const native = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    Object.defineProperty(select, "value", {
      configurable: true,
      get() {
        return native.get.call(this);
      },
      set(v) {
        native.set.call(this, v);
        sync();
      }
    });
    select.addEventListener("change", sync);
    select.form?.addEventListener("reset", () => setTimeout(sync));
    new MutationObserver(sync).observe(select, { attributes: true, attributeFilter: ["disabled", "aria-invalid", "aria-describedby"] });
    sync();
  }
  function initSelects(root = document) {
    root.querySelectorAll("select.lp-select").forEach(enhance);
    document.addEventListener("pointerdown", (e) => {
      if (openOne && !e.target.closest(".lp-dd")) openOne();
    });
  }

  // assets/js/modules/validate.js
  var MESSAGES = {
    valueMissing: "Vui l\xF2ng \u0111i\u1EC1n th\xF4ng tin n\xE0y",
    typeMismatchEmail: "Email ch\u01B0a \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng",
    patternMismatch: "Gi\xE1 tr\u1ECB ch\u01B0a \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng",
    rangeUnderflow: "Gi\xE1 tr\u1ECB qu\xE1 nh\u1ECF",
    rangeOverflow: "Gi\xE1 tr\u1ECB qu\xE1 l\u1EDBn",
    checkbox: "Vui l\xF2ng \u0111\u1ED3ng \xFD v\u1EDBi \u0111i\u1EC1u kho\u1EA3n \u0111\u1EC3 ti\u1EBFp t\u1EE5c",
    select: "Vui l\xF2ng ch\u1ECDn m\u1ED9t ph\u01B0\u01A1ng \xE1n"
  };
  function fieldOf(input) {
    return input.closest(".lp-field");
  }
  function errorEl(input) {
    const field = fieldOf(input);
    if (!field) return null;
    let el = field.querySelector(".lp-error");
    if (!el) {
      el = document.createElement("p");
      el.className = "lp-error";
      el.id = `${input.id || input.name}-error`;
      el.setAttribute("aria-live", "polite");
      field.append(el);
    }
    const ids = new Set((input.getAttribute("aria-describedby") || "").split(" ").filter(Boolean));
    ids.add(el.id);
    input.setAttribute("aria-describedby", [...ids].join(" "));
    return el;
  }
  function messageFor(input) {
    const v = input.validity;
    if (input.dataset.customError) return input.dataset.customError;
    if (v.valueMissing) {
      if (input.type === "checkbox") return MESSAGES.checkbox;
      if (input.tagName === "SELECT" || input.type === "radio") return MESSAGES.select;
      return input.dataset.msgRequired || MESSAGES.valueMissing;
    }
    if (v.typeMismatch && input.type === "email") return MESSAGES.typeMismatchEmail;
    if (v.patternMismatch) return input.dataset.msgPattern || MESSAGES.patternMismatch;
    if (v.rangeUnderflow) return input.dataset.msgRange || MESSAGES.rangeUnderflow;
    if (v.rangeOverflow) return input.dataset.msgRange || MESSAGES.rangeOverflow;
    if (v.customError) return input.validationMessage;
    return "";
  }
  function validateInput(input, { shake = false } = {}) {
    const field = fieldOf(input);
    if (!field || input.disabled || input.closest("[hidden]")) return true;
    const msg = input.checkValidity() ? "" : messageFor(input);
    const err = errorEl(input);
    if (err) err.textContent = msg;
    const ok = !msg;
    input.setAttribute("aria-invalid", String(!ok));
    field.classList.toggle("is-invalid", !ok);
    const hasValue = input.type === "checkbox" ? input.checked : Boolean(input.value);
    field.classList.toggle("is-valid", ok && hasValue && input.classList.contains("lp-input"));
    if (!ok && shake) {
      field.classList.remove("is-shaking");
      void field.offsetWidth;
      field.classList.add("is-shaking");
    }
    return ok;
  }
  function validateScope(scope) {
    const inputs = [...scope.querySelectorAll("input, select, textarea")].filter((i) => i.name && !i.closest("[hidden]"));
    let firstInvalid = null;
    inputs.forEach((input) => {
      const ok = validateInput(input, { shake: true });
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) firstInvalid.focus({ preventScroll: false });
    return !firstInvalid;
  }
  function bindLiveValidation(form) {
    form.setAttribute("novalidate", "");
    form.addEventListener("focusout", (e) => {
      const input = e.target;
      if (!input.name || input.type === "checkbox") return;
      input.dataset.touched = "1";
      validateInput(input);
    });
    form.addEventListener("input", (e) => {
      const input = e.target;
      if (input.dataset.touched || fieldOf(input)?.classList.contains("is-invalid")) validateInput(input);
    });
    form.addEventListener("change", (e) => {
      const input = e.target;
      if (input.type === "checkbox" || input.tagName === "SELECT") validateInput(input);
    });
  }

  // assets/js/modules/widgets.js
  function initCarousels() {
    document.querySelectorAll("[data-carousel]").forEach((root) => {
      const slides = [...root.querySelectorAll("[data-slide]")];
      if (slides.length < 2) return;
      const dots = root.querySelector("[data-dots]");
      const live = root.querySelector("[data-carousel-live]");
      let index = slides.findIndex((s) => s.classList.contains("is-active"));
      if (index < 0) index = 0;
      let timer = 0;
      const interval = parseInt(root.dataset.carousel, 10) || 5e3;
      const dotButtons = slides.map((_, i) => {
        if (!dots) return null;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "lp-dots__dot";
        b.setAttribute("aria-label", `\u1EA2nh ${i + 1} / ${slides.length}`);
        b.addEventListener("click", () => go(i, i > index ? 1 : -1));
        dots.append(b);
        return b;
      });
      const render = (dir = 1, prev = null) => {
        slides.forEach((s, i) => {
          s.classList.toggle("is-active", i === index);
          s.classList.toggle("is-prev", s === prev);
          s.classList.toggle("is-rev", dir < 0);
          s.setAttribute("aria-hidden", String(i !== index));
        });
        dotButtons.forEach((d, i) => d && d.setAttribute("aria-current", String(i === index)));
        if (live) live.textContent = `${index + 1} / ${slides.length}`;
        root.style.setProperty("--index", index);
      };
      const go = (i, dir = 1) => {
        root.classList.add("is-animated");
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
      let startX = 0;
      root.addEventListener("pointerdown", (e) => startX = e.clientX);
      root.addEventListener("pointerup", (e) => {
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      });
      render();
      restart();
    });
  }
  function initSwitchers() {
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
  function initChat() {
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
  var wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function initLeadForms() {
    document.querySelectorAll("[data-lead-form]").forEach((form) => {
      bindLiveValidation(form);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!validateScope(form)) return;
        const btn = form.querySelector('[type="submit"]');
        btn.classList.add("is-loading");
        await wait(1100);
        btn.classList.remove("is-loading");
        form.reset();
        form.querySelectorAll(".is-valid").forEach((f) => f.classList.remove("is-valid"));
        openModal(document.getElementById(form.dataset.leadForm));
      });
    });
  }
  function initBlogFilter() {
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
  function initArticle() {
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
          btn.querySelector("[data-copy-label]").textContent = "\u0110\xE3 sao ch\xE9p";
          setTimeout(() => {
            btn.classList.remove("is-done");
            btn.querySelector("[data-copy-label]").textContent = "Sao ch\xE9p link";
          }, 1800);
        } catch {
        }
      });
    });
  }

  // assets/js/main.js
  function init() {
    initButtons();
    splitWords();
    initHeader();
    initNavPill();
    initDisclosures();
    initMobileMenu();
    initToTop();
    initAnchors();
    initModals();
    initReveal();
    initCountUp();
    initScrollRotate();
    initSpotlight();
    initScenes();
    initCarousels();
    initChat();
    initSwitchers();
    initSelects();
    initLeadForms();
    initBlogFilter();
    initArticle();
    document.documentElement.classList.add("is-ready");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
