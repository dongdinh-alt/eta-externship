(() => {
  // assets/js/modules/motion.js
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function splitWords(root2 = document) {
    root2.querySelectorAll("[data-split]").forEach((el) => {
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
  function initReveal(root2 = document) {
    const targets = root2.querySelectorAll("[data-reveal], [data-split]");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-in"));
      return;
    }
    root2.querySelectorAll("[data-stagger]").forEach((group) => {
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
  function initSelects(root2 = document) {
    root2.querySelectorAll("select.lp-select").forEach(enhance);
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
  function countWords(text) {
    return (text.trim().match(/\S+/g) || []).length;
  }

  // assets/js/modules/widgets.js
  function initCarousels() {
    document.querySelectorAll("[data-carousel]").forEach((root2) => {
      const slides = [...root2.querySelectorAll("[data-slide]")];
      if (slides.length < 2) return;
      const dots = root2.querySelector("[data-dots]");
      const live = root2.querySelector("[data-carousel-live]");
      let index = slides.findIndex((s) => s.classList.contains("is-active"));
      if (index < 0) index = 0;
      let timer = 0;
      const interval = parseInt(root2.dataset.carousel, 10) || 5e3;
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
        root2.style.setProperty("--index", index);
      };
      const go = (i, dir = 1) => {
        root2.classList.add("is-animated");
        const prev = slides[index];
        index = (i + slides.length) % slides.length;
        render(dir, prev);
        restart();
      };
      const restart = () => {
        clearInterval(timer);
        if (reducedMotion || root2.dataset.autoplay === "false") return;
        timer = setInterval(() => go(index + 1, 1), interval);
      };
      root2.querySelector("[data-prev]")?.addEventListener("click", () => go(index - 1, -1));
      root2.querySelector("[data-next]")?.addEventListener("click", () => go(index + 1, 1));
      root2.addEventListener("pointerenter", () => clearInterval(timer));
      root2.addEventListener("pointerleave", restart);
      root2.addEventListener("focusin", () => clearInterval(timer));
      root2.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") go(index - 1, -1);
        if (e.key === "ArrowRight") go(index + 1, 1);
      });
      let startX = 0;
      root2.addEventListener("pointerdown", (e) => startX = e.clientX);
      root2.addEventListener("pointerup", (e) => {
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

  // assets/js/register.js
  var root = document.querySelector("[data-reg]");
  var params = new URLSearchParams(location.search);
  var FLOWS = {
    pce: ["info", "application", "cv"],
    other: ["info", "timing"]
  };
  var STEP_NAMES = {
    info: "Th\xF4ng tin c\xE1 nh\xE2n",
    application: "\u0110\u01A1n \u1EE9ng tuy\u1EC3n",
    cv: "T\u1EA3i l\xEAn CV",
    timing: "Th\u1EDDi \u0111i\u1EC3m tham gia"
  };
  var MAX_CV_BYTES = 10 * 1024 * 1024;
  var DRAFT_KEY = "eta-registration-draft";
  var IS_REVIEW = ["localhost", "127.0.0.1", "[::1]", ""].includes(location.hostname) || location.hostname.endsWith(".vercel.app");
  function resolveWindow() {
    const now = Date.now();
    const opensAt = Date.parse(root.dataset.opensAt);
    const closesAt = Date.parse(root.dataset.closesAt);
    const nextOpensAt = Date.parse(root.dataset.nextOpensAt);
    const forced = params.get("state");
    let state = now >= opensAt && now <= closesAt ? "open" : "closed";
    if (forced === "open" || forced === "closed") state = forced;
    const reopen = now < opensAt ? opensAt : nextOpensAt;
    return { state, closesAt, reopen };
  }
  function showView(state) {
    root.querySelectorAll("[data-view]").forEach((v) => v.hidden = v.dataset.view !== state);
    root.dataset.state = state;
  }
  function startCountdown(el, target) {
    if (!el || !target) return;
    const units = {
      d: el.querySelector('[data-unit="d"]'),
      h: el.querySelector('[data-unit="h"]'),
      m: el.querySelector('[data-unit="m"]'),
      s: el.querySelector('[data-unit="s"]')
    };
    const prev = {};
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const values = {
        d: Math.floor(diff / 864e5),
        h: Math.floor(diff / 36e5 % 24),
        m: Math.floor(diff / 6e4 % 60),
        s: Math.floor(diff / 1e3 % 60)
      };
      Object.entries(values).forEach(([k, v]) => {
        const text = String(v).padStart(2, "0");
        if (prev[k] === text) return;
        prev[k] = text;
        const span = document.createElement("span");
        span.textContent = text;
        units[k].replaceChildren(span);
        if (!reducedMotion) {
          units[k].classList.remove("is-tick");
          void units[k].offsetWidth;
          units[k].classList.add("is-tick");
        }
      });
      el.setAttribute("aria-label", `${values.d} ng\xE0y ${values.h} gi\u1EDD ${values.m} ph\xFAt`);
    };
    tick();
    setInterval(tick, 1e3);
  }
  function formatDate(ts) {
    return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(ts);
  }
  function initForm() {
    const form = document.getElementById("reg-form");
    if (!form) return;
    const panelsWrap = form.querySelector("[data-panels]");
    const panels = Object.fromEntries([...form.querySelectorAll("[data-panel]")].map((p) => [p.dataset.panel, p]));
    const stepItems = [...document.querySelectorAll("[data-step-item]")];
    const announcer = form.querySelector("[data-step-announcer]");
    const progress = form.querySelector("[data-progress]");
    const stepCount = form.querySelector("[data-step-count]");
    const confirmDialog = document.getElementById("reg-confirm");
    const otherBox = form.querySelector("[data-other-school]");
    const otherInput = form.querySelector("#r-school-name");
    let flow = "pce";
    let current = "info";
    bindLiveValidation(form);
    const steps = () => FLOWS[flow];
    function renderStepper() {
      const list = steps();
      const idx = list.indexOf(current);
      stepItems.forEach((item) => {
        const key = item.dataset.stepItem;
        const inFlow = list.includes(key);
        item.hidden = !inFlow;
        if (!inFlow) return;
        const i = list.indexOf(key);
        item.classList.toggle("is-current", i === idx);
        item.classList.toggle("is-done", i < idx);
        item.querySelector(".lp-stepper__num").textContent = String(i + 1);
        if (i === idx) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      });
      if (progress) {
        if (progress.children.length !== list.length) progress.innerHTML = list.map(() => "<span><i></i></span>").join("");
        [...progress.children].forEach((seg, i) => seg.classList.toggle("is-filled", i <= idx));
      }
      if (stepCount) stepCount.textContent = `B\u01B0\u1EDBc ${idx + 1}/${list.length}`;
    }
    function setFlow(next) {
      if (flow === next) return;
      flow = next;
      const isOther = flow === "other";
      otherBox.dataset.open = String(isOther);
      otherInput.disabled = !isOther;
      if (!isOther) {
        otherInput.closest(".lp-field").classList.remove("is-invalid");
      }
      renderStepper();
    }
    function goTo(next, dir = 1) {
      if (next === current) return;
      const from = panels[current];
      const to = panels[next];
      const startH = panelsWrap.offsetHeight;
      current = next;
      if (reducedMotion) {
        from.hidden = true;
        to.hidden = false;
      } else {
        from.classList.add("is-leaving");
        from.classList.toggle("is-back", dir < 0);
        to.hidden = false;
        to.classList.add("is-entering");
        to.classList.toggle("is-back", dir < 0);
        const endH = to.offsetHeight;
        panelsWrap.style.height = `${startH}px`;
        requestAnimationFrame(() => panelsWrap.style.height = `${endH}px`);
        const done = () => {
          from.hidden = true;
          from.classList.remove("is-leaving", "is-back");
          to.classList.remove("is-entering", "is-back");
          panelsWrap.style.height = "";
        };
        setTimeout(done, 360);
      }
      renderStepper();
      const list = steps();
      announcer.textContent = `B\u01B0\u1EDBc ${list.indexOf(next) + 1} tr\xEAn ${list.length}: ${STEP_NAMES[next]}`;
      form.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      setTimeout(() => to.querySelector("input:not([type=hidden]):not(:disabled), select, textarea")?.focus({ preventScroll: true }), 380);
      saveDraft();
    }
    form.addEventListener("click", (e) => {
      const nextBtn = e.target.closest("[data-next]");
      const backBtn = e.target.closest("[data-back]");
      const list = steps();
      const idx = list.indexOf(current);
      if (nextBtn) {
        if (!validatePanel(panels[current])) return;
        goTo(list[idx + 1], 1);
      }
      if (backBtn && idx > 0) goTo(list[idx - 1], -1);
    });
    form.addEventListener("change", (e) => {
      if (e.target.name === "school") {
        setFlow(e.target.dataset.flowValue);
        validateInput(e.target);
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validatePanel(panels[current])) return;
      fillSummary();
      openModal(confirmDialog);
      confirmDialog.querySelector("[data-confirm-send]").focus();
    });
    confirmDialog.querySelector("[data-confirm-send]").addEventListener("click", () => {
      closeModal(confirmDialog);
      send();
    });
    function fillSummary() {
      const val = (name) => form.elements[name]?.value?.trim() || "\u2014";
      const text = (name) => {
        const el = form.elements[name];
        return el?.selectedOptions?.[0]?.value ? el.selectedOptions[0].textContent.trim() : "\u2014";
      };
      const school = form.querySelector('[name="school"]:checked');
      const schoolName = flow === "other" ? val("schoolName") : school?.closest("label").querySelector("strong").textContent;
      const rows = [["Tr\u01B0\u1EDDng", schoolName], ["H\u1ECD v\xE0 t\xEAn", val("fullName")], ["Email", val("email")], ["S\u1ED1 \u0111i\u1EC7n tho\u1EA1i", val("phone")]];
      if (flow === "pce") {
        const prefs = [1, 2, 3].map((n) => text(`pref${n}Job`)).filter((t) => t !== "\u2014");
        rows.push(["Nguy\u1EC7n v\u1ECDng", prefs.length ? prefs.map((t, i) => `${i + 1}. ${t}`) : "\u2014"]);
        rows.push(["CV", form.elements.cv?.files?.[0]?.name || "\u2014"]);
      } else {
        rows.push(["Th\u1EDDi \u0111i\u1EC3m", text("joinWhen")]);
      }
      const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
      confirmDialog.querySelector("[data-confirm-summary]").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${[].concat(v).map(esc).join("<br>")}</dd></div>`).join("");
    }
    async function send() {
      const btn = panels[current].querySelector('[type="submit"]');
      btn.classList.add("is-loading");
      await new Promise((r) => setTimeout(r, 1200));
      btn.classList.remove("is-loading");
      clearDraft();
      openModal(document.getElementById(flow === "pce" ? "reg-success-pce" : "reg-success-other"));
    }
    function validatePanel(panel) {
      panel.querySelectorAll("[data-words]").forEach(checkWords);
      checkUniqueJobs(panel);
      return validateScope(panel);
    }
    function checkWords(textarea) {
      const [min, max] = textarea.dataset.words.split("-").map(Number);
      const n = countWords(textarea.value);
      let msg = "";
      if (textarea.value && n < min) msg = `C\u1EA7n t\u1ED1i thi\u1EC3u ${min} t\u1EEB (hi\u1EC7n c\xF3 ${n})`;
      if (n > max) msg = `T\u1ED1i \u0111a ${max} t\u1EEB (hi\u1EC7n c\xF3 ${n})`;
      textarea.setCustomValidity(msg);
    }
    function checkUniqueJobs(scope) {
      const selects = [...scope.querySelectorAll("[data-job-select]")];
      selects.forEach((s) => {
        const dup = s.value && selects.some((o) => o !== s && o.value === s.value);
        s.setCustomValidity(dup ? "M\u1ED7i nguy\u1EC7n v\u1ECDng c\u1EA7n m\u1ED9t c\xF4ng vi\u1EC7c kh\xE1c nhau" : "");
      });
    }
    form.querySelectorAll("[data-words]").forEach((ta) => {
      const counter = form.querySelector(`[data-counter-for="${ta.id}"]`);
      const [min, max] = ta.dataset.words.split("-").map(Number);
      const update = () => {
        const n = countWords(ta.value);
        counter.style.setProperty("--k", Math.min(1, n / min).toFixed(3));
        counter.querySelector("span").textContent = n < min ? `${n}/${min}` : `${n}/${max}`;
        counter.classList.toggle("is-ok", n >= min && n <= max);
        counter.classList.toggle("is-over", n > max);
        checkWords(ta);
      };
      ta.addEventListener("input", update);
      update();
    });
    const jobSelects = [...form.querySelectorAll("[data-job-select]")];
    const syncJobs = () => {
      const chosen = jobSelects.map((s) => s.value).filter(Boolean);
      jobSelects.forEach((s) => {
        [...s.options].forEach((o) => {
          if (!o.value) return;
          o.disabled = o.value !== s.value && chosen.includes(o.value);
        });
      });
    };
    jobSelects.forEach((s) => s.addEventListener("change", () => {
      syncJobs();
      checkUniqueJobs(form);
    }));
    const prefsWrap = form.querySelector("[data-prefs]");
    const renumber = () => {
      [...prefsWrap.querySelectorAll("[data-pref]")].forEach((card, i) => {
        const n = i + 1;
        card.querySelector("[data-pref-rank]").textContent = n;
        card.querySelector("[data-pref-title]").textContent = `Nguy\u1EC7n v\u1ECDng ${n}`;
        const [up, down] = card.querySelectorAll("[data-move]");
        up.disabled = i === 0;
        down.disabled = i === 2;
        up.setAttribute("aria-label", `\u0110\u01B0a nguy\u1EC7n v\u1ECDng ${n} l\xEAn`);
        down.setAttribute("aria-label", `\u0110\u01B0a nguy\u1EC7n v\u1ECDng ${n} xu\u1ED1ng`);
        card.querySelectorAll("select, textarea").forEach((el) => {
          el.name = el.name.replace(/^pref\d/, `pref${n}`);
        });
      });
    };
    prefsWrap?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-move]");
      if (!btn) return;
      const card = btn.closest("[data-pref]");
      const cards = [...prefsWrap.querySelectorAll("[data-pref]")];
      const i = cards.indexOf(card);
      const j = i + Number(btn.dataset.move);
      if (j < 0 || j >= cards.length) return;
      const other = cards[j];
      const first = new Map(cards.map((c) => [c, c.getBoundingClientRect().top]));
      if (j < i) prefsWrap.insertBefore(card, other);
      else prefsWrap.insertBefore(other, card);
      renumber();
      if (!reducedMotion) {
        [card, other].forEach((c) => {
          const dy = first.get(c) - c.getBoundingClientRect().top;
          c.classList.toggle("is-moving", c === card);
          c.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }).finished.then(() => c.classList.remove("is-moving"));
        });
      }
      btn.focus();
      announcer.textContent = `${card.querySelector("[data-pref-title]").textContent}`;
    });
    renumber();
    initDropzone(form);
    const DRAFT_FIELDS = ["school", "schoolName", "fullName", "phone", "email", "studentId", "major", "gradYear", "gpa", "preferredLanguage", "source"];
    function saveDraft() {
      try {
        const data = Object.fromEntries(DRAFT_FIELDS.map((k) => [k, form.elements[k]?.value ?? ""]));
        const checked = form.querySelector('[name="school"]:checked');
        data.school = checked ? checked.value : "";
        localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
      } catch {
      }
    }
    function clearDraft() {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
      }
    }
    function restoreDraft() {
      let data;
      try {
        data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      } catch {
        data = null;
      }
      if (!data) return;
      DRAFT_FIELDS.forEach((k) => {
        if (k === "school" || !data[k] || !form.elements[k]) return;
        form.elements[k].value = data[k];
      });
      if (data.school) {
        const radio = form.querySelector(`[name="school"][value="${data.school}"]`);
        if (radio) {
          radio.checked = true;
          setFlow(radio.dataset.flowValue);
          if (data.schoolName) otherInput.value = data.schoolName;
        }
      }
    }
    form.addEventListener("input", debounce(saveDraft, 400));
    restoreDraft();
    renderStepper();
    if (params.has("demo") || IS_REVIEW) mountDemoBar(form, { setFlow, goTo, steps: () => steps(), current: () => current });
  }
  function initDropzone(form) {
    const drop = form.querySelector("[data-drop]");
    if (!drop) return;
    const input = drop.querySelector('input[type="file"]');
    const idle = drop.querySelector("[data-drop-idle]");
    const fileBox = drop.querySelector("[data-drop-file]");
    const file = drop.querySelector("[data-file]");
    const bar = file.querySelector(".lp-file__bar i");
    let timer = 0;
    const fmt = (b) => b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
    const reset = () => {
      clearInterval(timer);
      input.value = "";
      input.setCustomValidity("");
      idle.hidden = false;
      fileBox.hidden = true;
      input.hidden = false;
      file.classList.remove("is-done");
    };
    const accept = (f) => {
      const okType = /\.(pdf|docx?)$/i.test(f.name);
      if (!okType) return "Ch\u1EC9 h\u1ED7 tr\u1EE3 \u0111\u1ECBnh d\u1EA1ng .pdf, .doc, .docx";
      if (f.size > MAX_CV_BYTES) return `File ${fmt(f.size)} v\u01B0\u1EE3t qu\xE1 gi\u1EDBi h\u1EA1n 10MB`;
      return "";
    };
    const show = (f) => {
      const err = accept(f);
      input.setCustomValidity(err);
      validateInput(input, { shake: Boolean(err) });
      if (err) {
        input.value = "";
        return;
      }
      idle.hidden = true;
      fileBox.hidden = false;
      input.hidden = true;
      file.querySelector("[data-file-name]").textContent = f.name;
      file.querySelector("[data-file-size]").textContent = fmt(f.size);
      file.querySelector("[data-file-ext]").textContent = f.name.split(".").pop().toUpperCase().slice(0, 4);
      let p = 0;
      file.classList.remove("is-done");
      bar.style.setProperty("--up", 0);
      clearInterval(timer);
      timer = setInterval(() => {
        p = Math.min(1, p + 0.08 + Math.random() * 0.12);
        bar.style.setProperty("--up", p.toFixed(2));
        if (p >= 1) {
          clearInterval(timer);
          file.classList.add("is-done");
          file.querySelector("[data-file-size]").textContent = `${fmt(f.size)} \xB7 T\u1EA3i l\xEAn th\xE0nh c\xF4ng`;
        }
      }, reducedMotion ? 1 : 110);
    };
    input.addEventListener("change", () => input.files[0] && show(input.files[0]));
    ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => {
      e.preventDefault();
      drop.classList.add("is-over");
    }));
    ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => {
      e.preventDefault();
      drop.classList.remove("is-over");
    }));
    drop.addEventListener("drop", (e) => {
      const f = e.dataTransfer?.files?.[0];
      if (!f) return;
      const dt = new DataTransfer();
      dt.items.add(f);
      input.files = dt.files;
      show(f);
    });
    drop.querySelector("[data-file-remove]").addEventListener("click", () => {
      reset();
      input.focus();
    });
    drop.querySelector("[data-file-replace]").addEventListener("click", () => {
      input.hidden = false;
      input.click();
    });
  }
  function mountDemoBar(form, api) {
    const bar = document.createElement("div");
    bar.className = "lp-demo";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "C\xF4ng c\u1EE5 demo");
    bar.innerHTML = `<span>Tr\u1EA1ng th\xE1i</span>
    <button type="button" data-demo-state="open">Form m\u1EDF</button>
    <button type="button" data-demo-state="closed">Form \u0111\xF3ng</button>
    ${params.has("demo") ? `<button type="button" data-demo-fill="pce">\u0110i\u1EC1n m\u1EABu \xB7 WSU</button>
    <button type="button" data-demo-fill="other">\u0110i\u1EC1n m\u1EABu \xB7 Tr\u01B0\u1EDDng kh\xE1c</button>` : ""}`;
    document.body.append(bar);
    bar.querySelectorAll("[data-demo-state]").forEach((b) => {
      b.setAttribute("aria-pressed", String(root.dataset.state === b.dataset.demoState));
      b.addEventListener("click", () => {
        const url = new URL(location.href);
        url.searchParams.set("state", b.dataset.demoState);
        location.href = url;
      });
    });
    const lorem = Array.from({ length: 120 }, (_, i) => ["T\xF4i", "mong", "mu\u1ED1n", "h\u1ECDc", "h\u1ECFi", "th\u1EF1c", "t\u1EBF", "doanh", "nghi\u1EC7p"][i % 9]).join(" ");
    bar.querySelectorAll("[data-demo-fill]").forEach((b) => b.addEventListener("click", () => {
      const pce = b.dataset.demoFill === "pce";
      const set = (name, v) => {
        if (form.elements[name]) form.elements[name].value = v;
      };
      form.querySelector(`[name="school"][value="${pce ? "wsu" : "other"}"]`).click();
      set("schoolName", "\u0110\u1EA1i h\u1ECDc V\u0103n Lang");
      set("fullName", "Nguy\u1EC5n V\u0103n A");
      set("phone", "0889229299");
      set("email", pce ? "a.nguyen@westernsydney.edu.vn" : "a.nguyen@vlu.edu.vn");
      set("studentId", "28381398381");
      set("major", "Marketing");
      set("gradYear", "2028");
      set("gpa", "3.5");
      set("preferredLanguage", "vi");
      set("source", "LinkedIn");
      [1, 2, 3].forEach((n) => {
        set(`pref${n}Job`, `job-0${n}`);
        set(`pref${n}Time`, form.elements[`pref${n}Time`]?.options[1].value);
        set(`pref${n}Why`, lorem);
        set(`pref${n}Know`, lorem);
        form.elements[`pref${n}Why`]?.dispatchEvent(new Event("input", { bubbles: true }));
        form.elements[`pref${n}Know`]?.dispatchEvent(new Event("input", { bubbles: true }));
      });
      form.elements.pref1Job?.dispatchEvent(new Event("change", { bubbles: true }));
      form.querySelectorAll("input, select").forEach((el) => el.name && el.value && el.type !== "radio" && el.type !== "file" && validateInput(el));
    }));
  }
  function debounce(fn, ms) {
    let t = 0;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  }
  if (root) {
    const { state, closesAt, reopen } = resolveWindow();
    showView(state);
    if (state === "closed") {
      root.querySelector("[data-next-date]").textContent = formatDate(reopen);
      startCountdown(root.querySelector('[data-countdown="next"]'), reopen);
    } else {
      startCountdown(root.querySelector('[data-countdown="close"]'), closesAt);
    }
    initForm();
  }
})();
