// Site-styled dropdown on top of a native <select class="lp-select">.
// The <select> stays in the DOM as the single source of truth (name, value, required,
// validation, FormData); only what the user sees and operates is replaced.
// Pattern: ARIA select-only combobox. Without JS the native control still works.

const CHEVRON = '<svg class="lp-dd__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK = '<svg class="lp-dd__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const MENU_MAX = 280;
const GAP = 8;

// "Đại học" → "dai hoc", so typing without accents finds Vietnamese options
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();

let uid = 0;
let openOne = null; // close() of the menu that is open, if any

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
    label.id ||= `${id}-label`;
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
  // The empty first option is the placeholder, not a choice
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

  /** Next enabled option from `from`, walking in `dir`; stays put at the ends. */
  function step(from, dir) {
    const opts = choices();
    for (let i = from + dir; i >= 0 && i < opts.length; i += dir) if (!opts[i].disabled) return i;
    return from;
  }

  function open() {
    if (isOpen() || btn.disabled) return;
    openOne?.();
    render();
    // Open upwards only when there is no room below and more room above
    const r = btn.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - GAP * 2;
    // The fixed header covers the top of the window, so that part is not free space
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
    btn.focus({ preventScroll: true }); // Safari does not focus a button on click; keys and blur need it
    if (isOpen()) close();
    else open();
  });
  btn.addEventListener("keydown", (e) => {
    if (e.altKey && e.key === "ArrowUp" && isOpen()) { e.preventDefault(); return choose(active); }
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
    if (printable || typing) { e.preventDefault(); return typeahead(e.key); }
    if (e.key === "Tab") return choose(active);
    const moves = {
      ArrowDown: () => setActive(step(active, 1)),
      ArrowUp: () => setActive(step(active, -1)),
      Home: () => setActive(step(-1, 1)),
      End: () => setActive(step(choices().length, -1)),
      Enter: () => choose(active),
      " ": () => choose(active),
      Escape: () => { e.stopPropagation(); close(); },
    };
    if (moves[e.key]) {
      e.preventDefault();
      moves[e.key]();
    }
  });
  // Leaving the control: hand the blur to the <select> so live validation runs as before
  btn.addEventListener("blur", () => {
    close();
    select.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  });

  const indexOf = (e) => [...list.children].indexOf(e.target.closest(".lp-dd__opt"));
  list.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus on the button
  list.addEventListener("click", (e) => choose(indexOf(e)));
  list.addEventListener("pointermove", (e) => {
    const i = indexOf(e);
    if (i >= 0 && i !== active && !choices()[i].disabled) setActive(i, false);
  });

  // Code elsewhere keeps using the <select>: .focus() and .value = … still work
  select.focus = (opts) => btn.focus(opts);
  const native = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  Object.defineProperty(select, "value", {
    configurable: true,
    get() { return native.get.call(this); },
    set(v) { native.set.call(this, v); sync(); },
  });
  select.addEventListener("change", sync);
  select.form?.addEventListener("reset", () => setTimeout(sync));
  new MutationObserver(sync).observe(select, { attributes: true, attributeFilter: ["disabled", "aria-invalid", "aria-describedby"] });
  sync();
}

export function initSelects(root = document) {
  root.querySelectorAll("select.lp-select").forEach(enhance);
  document.addEventListener("pointerdown", (e) => {
    if (openOne && !e.target.closest(".lp-dd")) openOne();
  });
}
