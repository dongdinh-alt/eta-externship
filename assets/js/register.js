// Registration page: open/closed window, PCE vs other-school flows,
// animated multi-step form, word counters, CV dropzone, draft autosave.

import { reducedMotion } from "./modules/motion.js";
import { bindLiveValidation, validateScope, validateInput, countWords } from "./modules/validate.js";
import { openModal, closeModal } from "./modules/ui.js";

const root = document.querySelector("[data-reg]");
const params = new URLSearchParams(location.search);

/* Flow definition — the school choice decides which steps exist ------- */
const FLOWS = {
  pce: ["info", "application", "cv"],
  other: ["info", "timing"],
};
const STEP_NAMES = {
  info: "Thông tin cá nhân",
  application: "Đơn ứng tuyển",
  cv: "Tải lên CV",
  timing: "Thời điểm tham gia",
};
const MAX_CV_BYTES = 10 * 1024 * 1024;
const DRAFT_KEY = "eta-registration-draft";
/* Review hosts (local + *.vercel.app) show the floating open/closed switch (see mountDemoBar).
   A custom domain never does; to hide it on Vercel too, drop the .vercel.app check. */
const IS_REVIEW = ["localhost", "127.0.0.1", "[::1]", ""].includes(location.hostname) || location.hostname.endsWith(".vercel.app");

/* 1. Open / closed window ------------------------------------------------ */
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
  root.querySelectorAll("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== state));
  root.dataset.state = state;
}

function startCountdown(el, target) {
  if (!el || !target) return;
  const units = {
    d: el.querySelector('[data-unit="d"]'),
    h: el.querySelector('[data-unit="h"]'),
    m: el.querySelector('[data-unit="m"]'),
    s: el.querySelector('[data-unit="s"]'),
  };
  const prev = {};
  const tick = () => {
    const diff = Math.max(0, target - Date.now());
    const values = {
      d: Math.floor(diff / 864e5),
      h: Math.floor((diff / 36e5) % 24),
      m: Math.floor((diff / 6e4) % 60),
      s: Math.floor((diff / 1e3) % 60),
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
    el.setAttribute("aria-label", `${values.d} ngày ${values.h} giờ ${values.m} phút`);
  };
  tick();
  setInterval(tick, 1000);
}

function formatDate(ts) {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(ts);
}

/* 2. Multi-step form ---------------------------------------------------- */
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
    // Segmented progress: one bar per step of the active flow, filled up to the current step
    if (progress) {
      if (progress.children.length !== list.length) progress.innerHTML = list.map(() => "<span><i></i></span>").join("");
      [...progress.children].forEach((seg, i) => seg.classList.toggle("is-filled", i <= idx));
    }
    if (stepCount) stepCount.textContent = `Bước ${idx + 1}/${list.length}`;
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
      // animate container height
      const endH = to.offsetHeight;
      panelsWrap.style.height = `${startH}px`;
      requestAnimationFrame(() => (panelsWrap.style.height = `${endH}px`));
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
    announcer.textContent = `Bước ${list.indexOf(next) + 1} trên ${list.length}: ${STEP_NAMES[next]}`;
    form.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    // focus the first field of the new step without jumping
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

  // Submit → confirm dialog → send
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
    const val = (name) => form.elements[name]?.value?.trim() || "—";
    const text = (name) => {
      const el = form.elements[name];
      return el?.selectedOptions?.[0]?.value ? el.selectedOptions[0].textContent.trim() : "—";
    };
    const school = form.querySelector('[name="school"]:checked');
    const schoolName = flow === "other" ? val("schoolName") : school?.closest("label").querySelector("strong").textContent;
    const rows = [["Trường", schoolName], ["Họ và tên", val("fullName")], ["Email", val("email")], ["Số điện thoại", val("phone")]];
    if (flow === "pce") {
      const prefs = [1, 2, 3].map((n) => text(`pref${n}Job`)).filter((t) => t !== "—");
      rows.push(["Nguyện vọng", prefs.length ? prefs.map((t, i) => `${i + 1}. ${t}`) : "—"]);
      rows.push(["CV", form.elements.cv?.files?.[0]?.name || "—"]);
    } else {
      rows.push(["Thời điểm", text("joinWhen")]);
    }
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    confirmDialog.querySelector("[data-confirm-summary]").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${[].concat(v).map(esc).join("<br>")}</dd></div>`).join("");
  }

  async function send() {
    const btn = panels[current].querySelector('[type="submit"]');
    btn.classList.add("is-loading");
    // TODO(integration): send only the fields of the active flow, e.g.
    //   const data = new FormData(form); await fetch("/api/registrations", { method: "POST", body: data });
    await new Promise((r) => setTimeout(r, 1200));
    btn.classList.remove("is-loading");
    clearDraft();
    openModal(document.getElementById(flow === "pce" ? "reg-success-pce" : "reg-success-other"));
  }

  /* Panel validation incl. word counts + unique job choices ------------ */
  function validatePanel(panel) {
    panel.querySelectorAll("[data-words]").forEach(checkWords);
    checkUniqueJobs(panel);
    return validateScope(panel);
  }

  function checkWords(textarea) {
    const [min, max] = textarea.dataset.words.split("-").map(Number);
    const n = countWords(textarea.value);
    let msg = "";
    if (textarea.value && n < min) msg = `Cần tối thiểu ${min} từ (hiện có ${n})`;
    if (n > max) msg = `Tối đa ${max} từ (hiện có ${n})`;
    textarea.setCustomValidity(msg);
  }

  function checkUniqueJobs(scope) {
    const selects = [...scope.querySelectorAll("[data-job-select]")];
    selects.forEach((s) => {
      const dup = s.value && selects.some((o) => o !== s && o.value === s.value);
      s.setCustomValidity(dup ? "Mỗi nguyện vọng cần một công việc khác nhau" : "");
    });
  }

  /* Word counters ------------------------------------------------------- */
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

  /* Job selects: grey out jobs already picked in another preference ---- */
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

  /* Reorder preferences with a FLIP animation -------------------------- */
  const prefsWrap = form.querySelector("[data-prefs]");
  const renumber = () => {
    [...prefsWrap.querySelectorAll("[data-pref]")].forEach((card, i) => {
      const n = i + 1;
      card.querySelector("[data-pref-rank]").textContent = n;
      card.querySelector("[data-pref-title]").textContent = `Nguyện vọng ${n}`;
      const [up, down] = card.querySelectorAll("[data-move]");
      up.disabled = i === 0;
      down.disabled = i === 2;
      up.setAttribute("aria-label", `Đưa nguyện vọng ${n} lên`);
      down.setAttribute("aria-label", `Đưa nguyện vọng ${n} xuống`);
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
        c.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
          .finished.then(() => c.classList.remove("is-moving"));
      });
    }
    btn.focus();
    announcer.textContent = `${card.querySelector("[data-pref-title]").textContent}`;
  });
  renumber();

  /* CV dropzone -------------------------------------------------------- */
  initDropzone(form);

  /* Draft autosave (step 1 only — never files or long answers) ---------- */
  const DRAFT_FIELDS = ["school", "schoolName", "fullName", "phone", "email", "studentId", "major", "gradYear", "gpa", "preferredLanguage", "source"];
  function saveDraft() {
    try {
      const data = Object.fromEntries(DRAFT_FIELDS.map((k) => [k, form.elements[k]?.value ?? ""]));
      const checked = form.querySelector('[name="school"]:checked');
      data.school = checked ? checked.value : "";
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch { /* storage unavailable */ }
  }
  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* noop */ }
  }
  function restoreDraft() {
    let data;
    try { data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { data = null; }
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

  /* Demo helpers: on review hosts, or anywhere with ?demo=1. Never on a custom domain by itself. */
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

  const fmt = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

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
    if (!okType) return "Chỉ hỗ trợ định dạng .pdf, .doc, .docx";
    if (f.size > MAX_CV_BYTES) return `File ${fmt(f.size)} vượt quá giới hạn 10MB`;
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
    input.hidden = true; // stop the overlay from capturing clicks on actions
    file.querySelector("[data-file-name]").textContent = f.name;
    file.querySelector("[data-file-size]").textContent = fmt(f.size);
    file.querySelector("[data-file-ext]").textContent = f.name.split(".").pop().toUpperCase().slice(0, 4);
    // Simulated upload progress — replace with real XHR/fetch progress when integrating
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
        file.querySelector("[data-file-size]").textContent = `${fmt(f.size)} · Tải lên thành công`;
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
  bar.setAttribute("aria-label", "Công cụ demo");
  bar.innerHTML = `<span>Trạng thái</span>
    <button type="button" data-demo-state="open">Form mở</button>
    <button type="button" data-demo-state="closed">Form đóng</button>
    ${params.has("demo") ? `<button type="button" data-demo-fill="pce">Điền mẫu · WSU</button>
    <button type="button" data-demo-fill="other">Điền mẫu · Trường khác</button>` : ""}`;
  document.body.append(bar);
  bar.querySelectorAll("[data-demo-state]").forEach((b) => {
    b.setAttribute("aria-pressed", String(root.dataset.state === b.dataset.demoState));
    b.addEventListener("click", () => {
      const url = new URL(location.href);
      url.searchParams.set("state", b.dataset.demoState);
      location.href = url;
    });
  });
  const lorem = Array.from({ length: 120 }, (_, i) => ["Tôi", "mong", "muốn", "học", "hỏi", "thực", "tế", "doanh", "nghiệp"][i % 9]).join(" ");
  bar.querySelectorAll("[data-demo-fill]").forEach((b) => b.addEventListener("click", () => {
    const pce = b.dataset.demoFill === "pce";
    const set = (name, v) => { if (form.elements[name]) form.elements[name].value = v; };
    form.querySelector(`[name="school"][value="${pce ? "wsu" : "other"}"]`).click();
    set("schoolName", "Đại học Văn Lang");
    set("fullName", "Nguyễn Văn A");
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

/* Boot ------------------------------------------------------------------- */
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
