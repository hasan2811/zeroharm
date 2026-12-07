import { PORTAL_TABS, getFormConfig, getFormsByPortal, getQuestionCount } from "./config.js";
import { clearUserSession, completeProfileRequest, getSavedUser, loginRequest, populateProfileDropdowns, saveUserSession } from "./auth.js";
import { renderFormQuestions, renderMasterDropdowns, renderMenuCards, toggleConditionalSections } from "./renderer.js";
import { createSignaturePad } from "./signature.js";
import { computeProgress, runValidationCheck } from "./validator.js";
import { buildSubmissionPayload, submitToGateway } from "./api.js";
import { showProfileModal, showStatusModal, showSupportModal, showToast, showValidationModal, highlightElement } from "./ui.js";

const state = {
  currentUser: null,
  pendingCreds: null,
  activePortal: "meram",
  activeFormType: "",
  searchQuery: "",
  sigState: {
    hasSignature: false,
    hasDriverSignature: false,
    hasInspector2Signature: false,
  },
};

function showAuthView(mode) {
  const appHeader = document.getElementById("appHeader");
  const loginView = document.getElementById("loginView");
  const profileView = document.getElementById("profileSetupView");
  const menuView = document.getElementById("menuView");
  const formView = document.getElementById("formView");
  const mobileMenuBar = document.getElementById("mobileMenuBar");
  const bottomBar = document.getElementById("bottomActionBar");
  const userMenuWrapper = document.getElementById("userMenuWrapper");
  const userMenuDropdown = document.getElementById("userMenuDropdown");
  const topFixBtn = document.getElementById("topFixBtn");

  appHeader?.classList.toggle("hidden", mode !== "app");
  loginView?.classList.toggle("hidden", mode !== "login");
  profileView?.classList.toggle("hidden", mode !== "profile");
  menuView?.classList.toggle("hidden", mode !== "app");
  mobileMenuBar?.classList.toggle("hidden", mode !== "app");
  userMenuWrapper?.classList.toggle("hidden", mode !== "app");
  userMenuDropdown?.classList.add("hidden");

  if (mode === "app" && state.currentUser) {
    const initials = state.currentUser.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "ZH";
    const initEl = document.getElementById("userAvatarInitials");
    const nameEl = document.getElementById("menuUserName");
    const roleEl = document.getElementById("menuUserRole");
    if (initEl) initEl.innerText = initials;
    if (nameEl) nameEl.innerText = state.currentUser.name;
    if (roleEl) roleEl.innerText = state.currentUser.role;
  }

  if (mode !== "app") {
    formView?.classList.add("hidden");
    bottomBar?.classList.add("hidden");
    topFixBtn?.classList.add("hidden");
    document.getElementById("stickyProgressContainer")?.classList.add("hidden");
  }
}

let pads = null;

function updateProgressUI() {
  const formConfig = getFormConfig(state.activeFormType);
  if (!formConfig) return;

  const { totalItems, completedItems, percent, errors } = computeProgress(formConfig, state.sigState);
  const progressBar = document.getElementById("progressBar");
  const progressRole = document.querySelector('#stickyProgressContainer [role="progressbar"]');
  const progressText = document.getElementById("progressText");
  const topFixBtn = document.getElementById("topFixBtn");

  if (progressBar) {
    progressBar.style.width = `${percent}%`;
    progressBar.className =
      percent === 100
        ? "bg-emerald-500 h-full transition-all duration-300 ease-out"
        : "bg-fresh-500 h-full transition-all duration-300 ease-out";
  }
  if (progressRole) progressRole.setAttribute("aria-valuenow", String(percent));
  if (progressText) progressText.innerText = `${percent}% Complete (${completedItems}/${totalItems})`;

  if (topFixBtn) {
    if (errors.length === 0) {
      topFixBtn.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> All Ready`;
      topFixBtn.className =
        "inline-flex min-h-[34px] px-3 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-extrabold items-center justify-center gap-1.5 transition-all whitespace-nowrap flex-shrink-0";
    } else {
      topFixBtn.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span> Next Empty (${errors.length})`;
      topFixBtn.className =
        "inline-flex min-h-[34px] px-3 py-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-extrabold items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap flex-shrink-0";
    }
  }
}

function handleRadioChange(qIndex, selectedValue) {
  const remarkContainer = document.getElementById(`remark_container_${qIndex}`);
  if (remarkContainer) {
    const textInput = remarkContainer.querySelector("input");
    if (selectedValue === "No") {
      remarkContainer.classList.remove("hidden");
      remarkContainer.classList.add("animate-fade-in");
      textInput.setAttribute("required", "true");
      textInput.setAttribute("aria-invalid", "true");
      textInput.focus();
      showToast(`Remarks required for Question ${qIndex}`, "warning");
    } else {
      remarkContainer.classList.add("hidden");
      textInput.value = "";
      textInput.removeAttribute("required");
      textInput.removeAttribute("aria-invalid");
      const card = remarkContainer.closest(".form-card");
      if (card) card.classList.remove("border-rose-300", "bg-rose-50/30", "ring-1", "ring-rose-500");
    }
  }
  updateProgressUI();
}

function hasUnsavedProgress() {
  if (!state.activeFormType) return false;
  const radios = document.querySelectorAll('#questionsContainer input[type="radio"]:checked').length;
  const typed = ["meta_contractor", "meta_location", "meta_conductedBy", "meta_driverName", "meta_vehicleReg", "meta_kilometer", "meta_reportNo", "meta_permitNo", "meta_workDesc"].some(
    (id) => {
      const el = document.getElementById(id);
      return el && el.value.trim() !== "";
    }
  );
  return radios > 0 || typed || state.sigState.hasSignature || state.sigState.hasDriverSignature || state.sigState.hasInspector2Signature;
}

function switchToMenuView(skipConfirm = false) {
  if (!skipConfirm && hasUnsavedProgress()) {
    if (!confirm("Return to the checklist menu? Current unsaved inputs will be cleared.")) {
      return;
    }
  }

  state.activeFormType = "";
  document.getElementById("mainForm")?.reset();
  document.getElementById("specificLocationWrapper")?.classList.add("hidden");
  document.getElementById("formView")?.classList.add("hidden");
  document.getElementById("stickyProgressContainer")?.classList.add("hidden");
  document.getElementById("bottomActionBar")?.classList.add("hidden");
  document.getElementById("topFixBtn")?.classList.add("hidden");
  document.getElementById("mobileMenuBar")?.classList.remove("hidden");
  document.getElementById("menuView")?.classList.remove("hidden");

  pads.inspector.clear(true);
  pads.driver.clear(true);
  pads.inspector2.clear(true);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openForm(formConfig) {
  if (formConfig.configured === false || getQuestionCount(formConfig) === 0) {
    showStatusModal({
      title: "Checklist Questions Needed",
      message: `"${formConfig.title}" is configured in the unified HSE LSR router, but its ${formConfig.expectedCount} checklist questions are awaiting import from the original Portal 2 HTML file (cheklist2.html currently holds a copy of Portal 1).`,
    });
    return;
  }

  state.activeFormType = formConfig.key;
  document.getElementById("menuView")?.classList.add("hidden");
  document.getElementById("mobileMenuBar")?.classList.add("hidden");
  document.getElementById("topFixBtn")?.classList.remove("hidden");
  document.getElementById("formView")?.classList.remove("hidden");
  document.getElementById("stickyProgressContainer")?.classList.remove("hidden");
  document.getElementById("bottomActionBar")?.classList.remove("hidden");

  const titleEl = document.getElementById("formTitleIndicator");
  if (titleEl) titleEl.innerText = formConfig.title;

  const dateEl = document.getElementById("meta_date");
  if (dateEl) dateEl.valueAsDate = new Date();

  const conductedEl = document.getElementById("meta_conductedBy");
  const contractorEl = document.getElementById("meta_contractor");
  const locationEl = document.getElementById("meta_location");
  const specificWrap = document.getElementById("specificLocationWrapper");

  if (conductedEl && state.currentUser?.name) conductedEl.value = state.currentUser.name;
  if (contractorEl && state.currentUser?.company) contractorEl.value = state.currentUser.company;
  if (locationEl && state.currentUser?.location) {
    locationEl.value = state.currentUser.location;
    specificWrap?.classList.toggle("hidden", !locationEl.value);
  } else {
    specificWrap?.classList.add("hidden");
  }

  toggleConditionalSections(formConfig);
  renderFormQuestions({
    containerEl: document.getElementById("questionsContainer"),
    formConfig,
    onRadioChange: handleRadioChange,
  });

  pads.inspector.reset();
  pads.driver.reset();
  pads.inspector2.reset();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      pads.inspector.init(true);
      if (formConfig.requiresDriverSig) pads.driver.init(true);
      if (formConfig.optionalInspector2Sig) pads.inspector2.init(true);
    });
  });

  setTimeout(() => {
    pads.inspector.init(false);
    if (formConfig.requiresDriverSig) pads.driver.init(false);
    if (formConfig.optionalInspector2Sig) pads.inspector2.init(false);
  }, 150);

  updateProgressUI();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPortalTabs() {
  const buildTabHtml = (extraHeightClass) =>
    PORTAL_TABS.map((tab) => {
      const active = tab.id === state.activePortal;
      return `
        <button type="button" data-portal-tab="${tab.id}" role="tab" aria-selected="${active}"
          class="flex-1 ${extraHeightClass} px-3 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.97] ${
            active
              ? "bg-fresh-600 text-white shadow-md shadow-fresh-600/20"
              : "bg-transparent text-slate-600 hover:text-fresh-900 hover:bg-fresh-50"
          }">
          <span>${tab.label}</span>
          <span class="text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
            active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-600"
          }">${tab.badge}</span>
        </button>
      `;
    }).join("");

  [
    { el: document.getElementById("portalTabs"), cls: "min-h-[48px]" },
    { el: document.getElementById("mobilePortalTabs"), cls: "min-h-[52px]" },
  ].forEach(({ el, cls }) => {
    if (!el) return;
    el.innerHTML = buildTabHtml(cls);
    el.querySelectorAll("[data-portal-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activePortal = btn.dataset.portalTab;
        renderPortalTabs();
        refreshMenuGrid();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  });
}

function refreshMenuGrid() {
  const forms = getFormsByPortal(state.activePortal);
  const noticeEl = document.getElementById("hseImportNotice");
  const unconfiguredCount = forms.filter((f) => f.configured === false).length;
  if (noticeEl) {
    noticeEl.classList.toggle("hidden", !(state.activePortal === "hse" && unconfiguredCount > 0));
  }

  renderMenuCards({
    containerEl: document.getElementById("checklistGrid"),
    forms,
    searchQuery: state.searchQuery,
    onSelect: openForm,
  });
}

function handleFormSubmit(event) {
  event.preventDefault();
  const formConfig = getFormConfig(state.activeFormType);
  if (!formConfig) return;

  const errors = runValidationCheck(formConfig, state.sigState);
  if (errors.length > 0) {
    showValidationModal(errors);
    return;
  }

  const payload = buildSubmissionPayload(formConfig, {
    inspector: pads.inspector,
    driver: pads.driver,
    inspector2: pads.inspector2,
    sigState: state.sigState,
  });

  submitToGateway({
    portal: formConfig.portal,
    payload,
    onSuccessReset: () => switchToMenuView(true),
  });
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("ServiceWorker registration skipped:", err);
    });
  }
}

let deferredInstallPrompt = null;

function setupInstallPrompt() {
  const installBtns = [
    document.getElementById("installPwaBtn"),
    document.getElementById("loginInstallPwaBtn"),
  ].filter(Boolean);
  if (installBtns.length === 0) return;

  const setVisible = (visible) => {
    installBtns.forEach((btn) => {
      btn.classList.toggle("hidden", !visible);
      btn.classList.toggle("inline-flex", visible);
    });
  };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    setVisible(true);
  });

  installBtns.forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (outcome === "accepted") setVisible(false);
    });
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    setVisible(false);
    showToast("Zero Harm installed on your device!", "success");
  });
}

window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("tab") === "hse") state.activePortal = "hse";

  renderMasterDropdowns();
  populateProfileDropdowns();
  renderPortalTabs();
  refreshMenuGrid();

  const savedUser = getSavedUser();
  if (savedUser) {
    state.currentUser = savedUser;
    showAuthView("app");
  } else {
    showAuthView("login");
  }

  document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("loginErrorMsg");
    const btn = document.getElementById("loginSubmitBtn");
    const email = document.getElementById("login_email")?.value.trim() || "";
    const password = document.getElementById("login_password")?.value.trim() || "";
    errEl?.classList.add("hidden");
    if (btn) {
      btn.disabled = true;
      btn.innerText = "Verifying...";
    }
    try {
      const res = await loginRequest(email, password);
      if (res.needsProfile) {
        state.pendingCreds = { email, password };
        const badge = document.getElementById("profileEmailBadge");
        if (badge) badge.innerText = res.user.email;
        if (document.getElementById("profile_name")) document.getElementById("profile_name").value = res.user.name || "";
        if (document.getElementById("profile_role")) document.getElementById("profile_role").value = res.user.role || "";
        if (document.getElementById("profile_company")) document.getElementById("profile_company").value = res.user.company || "";
        if (document.getElementById("profile_location")) document.getElementById("profile_location").value = res.user.location || "";
        if (document.getElementById("profile_contact")) document.getElementById("profile_contact").value = res.user.contact || "";
        showAuthView("profile");
      } else {
        state.currentUser = saveUserSession(res.user);
        showAuthView("app");
        showToast(`Welcome, ${state.currentUser.name}`, "success");
      }
    } catch (err) {
      if (errEl) {
        errEl.innerText = err.message || "Login failed.";
        errEl.classList.remove("hidden");
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerText = "Sign In";
      }
    }
  });

  document.getElementById("profileSetupForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("profileErrorMsg");
    const btn = document.getElementById("profileSubmitBtn");
    errEl?.classList.add("hidden");
    if (!state.pendingCreds) {
      showAuthView("login");
      return;
    }
    const profile = {
      name: document.getElementById("profile_name")?.value.trim() || "",
      role: document.getElementById("profile_role")?.value.trim() || "",
      company: document.getElementById("profile_company")?.value.trim() || "",
      location: document.getElementById("profile_location")?.value.trim() || "",
      contact: document.getElementById("profile_contact")?.value.trim() || "",
    };
    if (btn) {
      btn.disabled = true;
      btn.innerText = "Saving Profile...";
    }
    try {
      const res = await completeProfileRequest(state.pendingCreds.email, state.pendingCreds.password, profile);
      state.pendingCreds = null;
      state.currentUser = saveUserSession(res.user);
      showAuthView("app");
      showToast("Profile saved! Ready for inspection.", "success");
    } catch (err) {
      if (errEl) {
        errEl.innerText = err.message || "Failed to save profile.";
        errEl.classList.remove("hidden");
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerText = "Save Profile & Continue";
      }
    }
  });

  const avatarBtn = document.getElementById("userAvatarBtn");
  const menuDropdown = document.getElementById("userMenuDropdown");
  avatarBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = !menuDropdown?.classList.contains("hidden");
    menuDropdown?.classList.toggle("hidden", isOpen);
    avatarBtn.setAttribute("aria-expanded", String(!isOpen));
  });

  document.addEventListener("click", (e) => {
    if (menuDropdown && !menuDropdown.classList.contains("hidden")) {
      if (!document.getElementById("userMenuWrapper")?.contains(e.target)) {
        menuDropdown.classList.add("hidden");
        avatarBtn?.setAttribute("aria-expanded", "false");
      }
    }
  });

  document.getElementById("openProfileBtn")?.addEventListener("click", () => {
    menuDropdown?.classList.add("hidden");
    if (state.currentUser) showProfileModal(state.currentUser);
  });

  document.getElementById("openSupportBtn")?.addEventListener("click", () => {
    menuDropdown?.classList.add("hidden");
    showSupportModal(state.currentUser);
  });

  document.getElementById("loginSupportBtn")?.addEventListener("click", () => {
    showSupportModal(null);
  });

  const currentYear = String(new Date().getFullYear());
  document.querySelectorAll(".copyright-year").forEach((el) => {
    el.innerText = currentYear;
  });

  document.getElementById("toggleLoginPassBtn")?.addEventListener("click", () => {
    const passInput = document.getElementById("login_password");
    if (!passInput) return;
    passInput.type = passInput.type === "password" ? "text" : "password";
  });

  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    if (state.activeFormType && hasUnsavedProgress()) {
      if (!confirm("Log out now? Unsaved checklist inputs will be cleared.")) return;
    }
    clearUserSession();
    state.currentUser = null;
    state.pendingCreds = null;
    state.activeFormType = "";
    document.getElementById("mainForm")?.reset();
    document.getElementById("loginForm")?.reset();
    showAuthView("login");
    showToast("Logged out", "info");
  });

  pads = {
    inspector: createSignaturePad({
      canvasId: "signatureCanvas",
      placeholderId: "signaturePlaceholder",
      statusId: "signatureStatus",
      clearBtnId: "clearSignatureBtn",
      undoBtnId: "undoSignatureBtn",
      getSigned: () => state.sigState.hasSignature,
      setSigned: (val) => { state.sigState.hasSignature = val; },
      onChange: updateProgressUI,
    }),
    driver: createSignaturePad({
      canvasId: "driverSignatureCanvas",
      placeholderId: "driverSignaturePlaceholder",
      statusId: "driverSignatureStatus",
      clearBtnId: "clearDriverSignatureBtn",
      undoBtnId: "undoDriverSignatureBtn",
      getSigned: () => state.sigState.hasDriverSignature,
      setSigned: (val) => { state.sigState.hasDriverSignature = val; },
      onChange: updateProgressUI,
    }),
    inspector2: createSignaturePad({
      canvasId: "inspector2SignatureCanvas",
      placeholderId: "inspector2SignaturePlaceholder",
      statusId: "inspector2SignatureStatus",
      clearBtnId: "clearInspector2SignatureBtn",
      undoBtnId: "undoInspector2SignatureBtn",
      optional: true,
      getSigned: () => state.sigState.hasInspector2Signature,
      setSigned: (val) => { state.sigState.hasInspector2Signature = val; },
      onChange: updateProgressUI,
    }),
  };

  document.getElementById("checklistSearch")?.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    refreshMenuGrid();
  });

  document.getElementById("backToMenuBtn")?.addEventListener("click", () => switchToMenuView(false));

  document.getElementById("topFixBtn")?.addEventListener("click", () => {
    const formConfig = getFormConfig(state.activeFormType);
    if (!formConfig) return;
    const errors = runValidationCheck(formConfig, state.sigState);
    if (errors.length > 0) {
      highlightElement(errors[0].id, errors[0].isName);
      showToast(`Focused on: ${errors[0].field}`, "info");
    } else {
      showToast("All required checks are complete!", "success");
    }
  });

  document.getElementById("bottomSubmitBtn")?.addEventListener("click", () => {
    document.getElementById("mainForm")?.requestSubmit();
  });

  document.getElementById("mainForm")?.addEventListener("submit", handleFormSubmit);

  document.getElementById("meta_location")?.addEventListener("change", (e) => {
    const wrapper = document.getElementById("specificLocationWrapper");
    const specificInput = document.getElementById("meta_specificLocation");
    const hasLocation = Boolean(e.target.value && e.target.value.trim());
    if (wrapper) wrapper.classList.toggle("hidden", !hasLocation);
    if (!hasLocation && specificInput) specificInput.value = "";
  });

  const trackedIds = [
    "meta_date",
    "meta_contractor",
    "meta_location",
    "meta_conductedBy",
    "meta_driverName",
    "meta_vehicleReg",
    "meta_kilometer",
    "meta_reportNo",
    "meta_permitNo",
    "meta_permitType",
    "meta_workDesc",
  ];
  trackedIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", updateProgressUI);
      el.addEventListener("change", updateProgressUI);
    }
  });

  const qContainer = document.getElementById("questionsContainer");
  if (qContainer) {
    qContainer.addEventListener("input", updateProgressUI);
    qContainer.addEventListener("change", updateProgressUI);
  }

  registerServiceWorker();
  setupInstallPrompt();
});
