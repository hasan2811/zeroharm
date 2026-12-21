import { PORTAL_TABS, getFormConfig, getFormsByPortal, getQuestionCount } from "./config.js";
import { clearUserSession, completeProfileRequest, getSavedUser, loginRequest, populateProfileDropdowns, saveUserSession, updateProfileRequest } from "./auth.js";
import { renderFormQuestions, renderMasterDropdowns, renderMenuCards, toggleConditionalSections } from "./renderer.js";
import { createSignaturePad } from "./signature.js";
import { computeProgress, runValidationCheck } from "./validator.js";
import { buildSubmissionPayload, submitToGateway } from "./api.js";
import { fetchDashboardData, renderDashboardView } from "./dashboard.js";
import { renderProfileKpiView } from "./kpi.js";
import { showConfirmModal, showStatusModal, showSupportModal, showToast, showValidationModal, highlightElement } from "./ui.js";

const state = {
  currentUser: null,
  pendingCreds: null,
  activePortal: "all",
  activeNav: "hub",
  activeFormType: "",
  searchQuery: "",
  kpiPeriod: "week",
  dashboardData: null,
  dashboardLoading: false,
  dashboardError: "",
  dashboardFilters: { search: "", portal: "all", location: "", company: "", timeRange: "today", startDate: "", endDate: "" },
  selectedKpiEmail: "",
  sigState: {
    hasSignature: false,
    hasDriverSignature: false,
    hasInspector2Signature: false,
  },
};

function showAuthView(mode) {
  const appHeader = document.getElementById("appHeader");
  const loginView = document.getElementById("loginView");
  const profileSetupView = document.getElementById("profileSetupView");
  const menuView = document.getElementById("menuView");
  const dashboardView = document.getElementById("dashboardView");
  const profileView = document.getElementById("profileView");
  const formView = document.getElementById("formView");
  const mobileMenuBar = document.getElementById("mobileMenuBar");
  const bottomBar = document.getElementById("bottomActionBar");
  const userMenuWrapper = document.getElementById("userMenuWrapper");
  const userMenuDropdown = document.getElementById("userMenuDropdown");
  const topFixBtn = document.getElementById("topFixBtn");

  appHeader?.classList.toggle("hidden", mode !== "app");
  loginView?.classList.toggle("hidden", mode !== "login");
  profileSetupView?.classList.toggle("hidden", mode !== "profile");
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
    const siteEl = document.getElementById("headerSiteLabel");
    if (initEl) initEl.innerText = initials;
    if (nameEl) nameEl.innerText = state.currentUser.name;
    if (roleEl) roleEl.innerText = state.currentUser.role;
    if (siteEl) siteEl.innerText = state.currentUser.location || "HABSHAN 5 GF";
    setActiveNav(state.activeNav || "hub");
  } else {
    menuView?.classList.add("hidden");
    dashboardView?.classList.add("hidden");
    profileView?.classList.add("hidden");
  }

  if (mode !== "app") {
    formView?.classList.add("hidden");
    bottomBar?.classList.add("hidden");
    topFixBtn?.classList.add("hidden");
    document.getElementById("stickyProgressContainer")?.classList.add("hidden");
  }
}

async function ensureDashboardLoaded(force = false) {
  if (state.dashboardLoading) return;
  if (!force && state.dashboardData) return;
  state.dashboardLoading = true;
  state.dashboardError = "";
  if (state.activeNav === "dashboard") renderDashboardScreen();
  try {
    state.dashboardData = await fetchDashboardData(force, state.currentUser, {
      range: state.dashboardFilters.timeRange,
      startDate: state.dashboardFilters.startDate,
      endDate: state.dashboardFilters.endDate,
    });
  } catch (err) {
    state.dashboardError = err?.message || "Failed to load inspection feed.";
  } finally {
    state.dashboardLoading = false;
    if (state.activeNav === "dashboard") renderDashboardScreen();
    if (state.activeNav === "profile") renderProfileScreen();
  }
}

function renderDashboardScreen() {
  renderDashboardView({
    containerEl: document.getElementById("dashboardContainer"),
    data: state.dashboardData,
    currentUser: state.currentUser,
    filters: state.dashboardFilters,
    loading: state.dashboardLoading,
    error: state.dashboardError,
    onFilterChange: (nextFilters) => {
      const timeChanged =
        nextFilters.timeRange !== state.dashboardFilters.timeRange ||
        nextFilters.startDate !== state.dashboardFilters.startDate ||
        nextFilters.endDate !== state.dashboardFilters.endDate;
      state.dashboardFilters = nextFilters;
      if (timeChanged) {
        state.dashboardData = null;
        ensureDashboardLoaded(false);
      } else {
        renderDashboardScreen();
      }
    },
    onRefresh: () => ensureDashboardLoaded(true),
  });
}

function renderProfileScreen() {
  renderProfileKpiView({
    containerEl: document.getElementById("profileKpiContainer"),
    currentUser: state.currentUser,
    teamKpi: state.dashboardData?.teamKpi || [],
    logs: state.dashboardData?.logs || [],
    adnocMirrorStats: state.dashboardData?.adnocMirrorStats || null,
    weekRange: state.dashboardData?.weekRange,
    dailyUsed: state.dashboardData?.dailyUsed || 0,
    dailyLimit: state.dashboardData?.dailyLimit || 100,
    period: state.kpiPeriod || "week",
    loading: state.dashboardLoading,
    canInstallPwa: Boolean(deferredInstallPrompt),
    onPeriodChange: (nextPeriod) => {
      state.kpiPeriod = nextPeriod;
      renderProfileScreen();
    },
    onRefresh: () => ensureDashboardLoaded(true),
    onSaveProfile: async (profile) => {
      try {
        const res = await updateProfileRequest(state.currentUser.email, profile);
        state.currentUser = saveUserSession(res.user);
        const initEl = document.getElementById("userAvatarInitials");
        const nameEl = document.getElementById("menuUserName");
        const roleEl = document.getElementById("menuUserRole");
        if (nameEl) nameEl.innerText = state.currentUser.name;
        if (roleEl) roleEl.innerText = state.currentUser.role;
        if (initEl) {
          initEl.innerText = state.currentUser.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "ZH";
        }
        showToast("Profile updated for auto-fill & KPI!", "success");
        await ensureDashboardLoaded(true);
      } catch (err) {
        showToast(err?.message || "Failed to update profile.", "error");
      }
    },
    onSupport: () => showSupportModal(state.currentUser),
    onInstallPwa: async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      renderProfileScreen();
    },
    onLogout: () => document.getElementById("logoutBtn")?.click(),
  });
}

function setActiveNav(navId) {
  state.activeNav = navId;
  const views = {
    hub: document.getElementById("menuView"),
    dashboard: document.getElementById("dashboardView"),
    profile: document.getElementById("profileView"),
  };
  Object.entries(views).forEach(([id, el]) => {
    if (!el) return;
    const isTarget = id === navId;
    el.classList.toggle("hidden", !isTarget);
    el.classList.remove("zh-tab-enter");
    if (isTarget) {
      void el.offsetWidth;
      el.classList.add("zh-tab-enter");
    }
  });

  document.querySelectorAll("[data-nav-view]").forEach((btn) => {
    const active = btn.dataset.navView === navId;
    btn.classList.toggle("bg-light-surface-variant", active);
    btn.classList.toggle("text-light-primary", active);
    btn.classList.toggle("text-light-on-surface-variant", !active);
  });

  if (navId === "dashboard") {
    renderDashboardScreen();
    ensureDashboardLoaded(false);
  } else if (navId === "profile") {
    renderProfileScreen();
    ensureDashboardLoaded(false);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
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
  if (progressText) progressText.innerText = `${percent}% · ${completedItems}/${totalItems}`;

  if (topFixBtn) {
    if (errors.length === 0) {
      topFixBtn.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span><span>Ready</span>`;
      topFixBtn.className =
        "inline-flex min-h-[34px] px-3 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-extrabold items-center justify-center gap-1.5 transition-all whitespace-nowrap flex-shrink-0";
    } else {
      topFixBtn.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span><span>${errors.length}</span>`;
      topFixBtn.className =
        "inline-flex min-h-[34px] px-3 py-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-mono font-extrabold items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap flex-shrink-0";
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
  const typed = ["meta_contractor", "meta_location", "meta_driverName", "meta_vehicleReg", "meta_kilometer", "meta_reportNo", "meta_permitNo", "meta_workDesc"].some(
    (id) => {
      const el = document.getElementById(id);
      return el && el.value.trim() !== "";
    }
  );
  return radios > 0 || typed || state.sigState.hasSignature || state.sigState.hasDriverSignature || state.sigState.hasInspector2Signature;
}

async function switchToMenuView(skipConfirm = false) {
  if (!skipConfirm && hasUnsavedProgress()) {
    const ok = await showConfirmModal({
      title: "Leave Checklist?",
      message: "You have unsaved answers or signatures on this checklist. Returning to the Hub will clear your current inputs.",
      confirmLabel: "Leave",
      cancelLabel: "Stay",
      icon: "assignment_return",
      tone: "warning",
    });
    if (!ok) return;
  }

  state.activeFormType = "";
  document.getElementById("mainForm")?.reset();
  document.getElementById("specificLocationWrapper")?.classList.add("hidden");
  document.getElementById("formView")?.classList.add("hidden");
  document.getElementById("stickyProgressContainer")?.classList.add("hidden");
  document.getElementById("bottomActionBar")?.classList.add("hidden");
  document.getElementById("topFixBtn")?.classList.add("hidden");
  document.getElementById("mobileMenuBar")?.classList.remove("hidden");
  setActiveNav(state.activeNav || "hub");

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

  if (conductedEl && state.currentUser?.name) {
    conductedEl.value = state.currentUser.name;
    conductedEl.readOnly = true;
  }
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
  const el = document.getElementById("portalTabs");
  if (!el) return;
  el.innerHTML = PORTAL_TABS.map((tab) => {
    const active = tab.id === state.activePortal;
    return `
      <button type="button" data-portal-tab="${tab.id}" role="tab" aria-selected="${active}"
        class="shrink-0 min-h-[38px] px-4 rounded-full font-headline text-label-md transition-colors flex items-center gap-1.5 active:scale-[0.97] ${
          active
            ? "bg-light-primary text-light-on-primary shadow-sm"
            : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container"
        }">
        <span>${tab.label}</span>
        <span class="text-[11px] font-mono opacity-85">(${tab.badge})</span>
      </button>
    `;
  }).join("");

  el.querySelectorAll("[data-portal-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activePortal = btn.dataset.portalTab;
      renderPortalTabs();
      refreshMenuGrid();
      window.scrollTo({ top: 0, behavior: "smooth" });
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

  const payload = buildSubmissionPayload(
    formConfig,
    {
      inspector: pads.inspector,
      driver: pads.driver,
      inspector2: pads.inspector2,
      sigState: state.sigState,
    },
    state.currentUser?.email || ""
  );

  submitToGateway({
    portal: formConfig.portal,
    payload,
    onSuccessReset: () => {
      state.dashboardData = null;
      switchToMenuView(true);
    },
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

  document.getElementById("headerSitePillBtn")?.addEventListener("click", () => {
    if (state.activeFormType) {
      switchToMenuView(false);
    } else {
      setActiveNav("hub");
    }
  });

  document.getElementById("openProfileBtn")?.addEventListener("click", () => {
    menuDropdown?.classList.add("hidden");
    if (state.currentUser) setActiveNav("profile");
  });

  document.querySelectorAll("[data-nav-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveNav(btn.dataset.navView);
    });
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

  document.getElementById("logoutBtn")?.addEventListener("click", async () => {
    if (state.activeFormType && hasUnsavedProgress()) {
      const ok = await showConfirmModal({
        title: "Sign Out Now?",
        message: "You have an active checklist with unsaved inputs. Signing out will clear your current draft.",
        confirmLabel: "Sign Out",
        cancelLabel: "Cancel",
        icon: "logout",
        tone: "danger",
      });
      if (!ok) return;
    }
    clearUserSession();
    state.currentUser = null;
    state.pendingCreds = null;
    state.dashboardData = null;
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
    "adnoc_permitNumberType",
    "adnoc_timeCheck",
    "adnoc_jsaRefNumber",
    "adnoc_refDocNum",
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
