// Lightweight field validation built on the Constraint Validation API.
// Messages are Vietnamese, announced through aria-describedby + aria-invalid.

const MESSAGES = {
  valueMissing: "Vui lòng điền thông tin này",
  typeMismatchEmail: "Email chưa đúng định dạng",
  patternMismatch: "Giá trị chưa đúng định dạng",
  rangeUnderflow: "Giá trị quá nhỏ",
  rangeOverflow: "Giá trị quá lớn",
  checkbox: "Vui lòng đồng ý với điều khoản để tiếp tục",
  select: "Vui lòng chọn một phương án",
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

export function messageFor(input) {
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

export function validateInput(input, { shake = false } = {}) {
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

/** Validate every field inside `scope`; focuses the first invalid one. */
export function validateScope(scope) {
  const inputs = [...scope.querySelectorAll("input, select, textarea")].filter((i) => i.name && !i.closest("[hidden]"));
  let firstInvalid = null;
  inputs.forEach((input) => {
    const ok = validateInput(input, { shake: true });
    if (!ok && !firstInvalid) firstInvalid = input;
  });
  if (firstInvalid) firstInvalid.focus({ preventScroll: false });
  return !firstInvalid;
}

/** Live validation: on blur, then on input once a field has been touched. */
export function bindLiveValidation(form) {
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

export function countWords(text) {
  return (text.trim().match(/\S+/g) || []).length;
}
