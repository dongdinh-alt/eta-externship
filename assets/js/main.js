// Entry point shared by every page. Page-specific logic (register flow) lives
// in its own module and is loaded only on that page.

import {
  splitWords, initReveal, initCountUp, initScrollRotate, initSpotlight, initScenes,
} from "./modules/motion.js";
import {
  initHeader, initNavPill, initDisclosures, initMobileMenu, initButtons,
  initToTop, initAnchors, initModals,
} from "./modules/ui.js";
import { initSelects } from "./modules/select.js";
import { initCarousels, initChat, initLeadForms, initBlogFilter, initArticle, initSwitchers } from "./modules/widgets.js";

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
