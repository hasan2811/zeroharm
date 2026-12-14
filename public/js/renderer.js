import { CONTRACTORS, LOCATIONS, PERMIT_TYPES } from "./data/master-data.js";
import { getQuestionCount } from "./config.js";
import { escapeHtml } from "./ui.js";

const FORM_VISUALS = {
  protection: {
    boxCls: "bg-emerald-50 ring-1 ring-emerald-200/80",
    pillCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hoverCls: "hover:border-emerald-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M12 2.5L4.5 5.8v5.5c0 5.1 3.2 9.7 7.5 11.2 4.3-1.5 7.5-6.1 7.5-11.2V5.8L12 2.5z" fill="#D1FAE5" stroke="#059669" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12.2l2 2 4.2-4.4" stroke="#047857" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  waste: {
    boxCls: "bg-lime-50 ring-1 ring-lime-200/80",
    pillCls: "bg-lime-50 text-lime-800 border-lime-200",
    hoverCls: "hover:border-lime-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M5 7h14l-1.2 12a2 2 0 01-2 1.8H8.2a2 2 0 01-2-1.8L5 7z" fill="#ECFCCB" stroke="#65A30D" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 7h17M9.5 7V4.8A1.3 1.3 0 0110.8 3.5h2.4a1.3 1.3 0 011.3 1.3V7" stroke="#4D7C0F" stroke-width="1.8" stroke-linecap="round"/><path d="M10 11v5M14 11v5" stroke="#84CC16" stroke-width="2" stroke-linecap="round"/></svg>`,
  },
  welfare: {
    boxCls: "bg-sky-50 ring-1 ring-sky-200/80",
    pillCls: "bg-sky-50 text-sky-700 border-sky-200",
    hoverCls: "hover:border-sky-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><circle cx="9.5" cy="8" r="3.2" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.8"/><path d="M3.5 19.5a6 6 0 0112 0" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8" stroke-linecap="round"/><circle cx="16.5" cy="9.5" r="2.3" fill="#FDE68A" stroke="#D97706" stroke-width="1.6"/><path d="M16.5 14c2.4 0 4.3 1.8 4.5 4.5" stroke="#D97706" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  },
  excavation: {
    boxCls: "bg-amber-50 ring-1 ring-amber-200/80",
    pillCls: "bg-amber-50 text-amber-800 border-amber-200",
    hoverCls: "hover:border-amber-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M12 3.5L2.8 19.5h18.4L12 3.5z" fill="#FEF3C7" stroke="#D97706" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.5v4.5" stroke="#B45309" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="16.8" r="1.1" fill="#B45309"/></svg>`,
  },
  machinery: {
    boxCls: "bg-orange-50 ring-1 ring-orange-200/80",
    pillCls: "bg-orange-50 text-orange-800 border-orange-200",
    hoverCls: "hover:border-orange-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M10.8 3.5h2.4l.5 2.1a6.4 6.4 0 011.8.8l1.9-1.1 1.7 1.7-1.1 1.9c.3.6.6 1.2.8 1.8l2.1.5v2.4l-2.1.5a6.4 6.4 0 01-.8 1.8l1.1 1.9-1.7 1.7-1.9-1.1a6.4 6.4 0 01-1.8.8l-.5 2.1h-2.4l-.5-2.1a6.4 6.4 0 01-1.8-.8l-1.9 1.1-1.7-1.7 1.1-1.9a6.4 6.4 0 01-.8-1.8l-2.1-.5v-2.4l2.1-.5c.2-.6.5-1.2.8-1.8L4.9 7l1.7-1.7 1.9 1.1c.6-.3 1.2-.6 1.8-.8l.5-2.1z" fill="#FFEDD5" stroke="#EA580C" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="#FDBA74" stroke="#C2410C" stroke-width="1.8"/></svg>`,
  },
  environmental: {
    boxCls: "bg-teal-50 ring-1 ring-teal-200/80",
    pillCls: "bg-teal-50 text-teal-800 border-teal-200",
    hoverCls: "hover:border-teal-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#CCFBF1" stroke="#0D9488" stroke-width="1.8"/><path d="M15.5 7.5c-4 .3-6.8 3-7 7 3.8-.2 6.6-3 7-7z" fill="#34D399" stroke="#047857" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.5 14.5l3.5-3.5" stroke="#065F46" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  },
  worksite: {
    boxCls: "bg-indigo-50 ring-1 ring-indigo-200/80",
    pillCls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    hoverCls: "hover:border-indigo-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M4 20V6l6-2v16M10 9h10v11H10" fill="#E0E7FF" stroke="#4F46E5" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 20h18" stroke="#3730A3" stroke-width="2" stroke-linecap="round"/><path d="M13 13h2M17 13h1M13 16h2M17 16h1" stroke="#6366F1" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  },
  vehicle: {
    boxCls: "bg-blue-50 ring-1 ring-blue-200/80",
    pillCls: "bg-blue-50 text-blue-700 border-blue-200",
    hoverCls: "hover:border-blue-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M4 12l2-5.2A1.8 1.8 0 017.7 5.6h8.6a1.8 1.8 0 011.7 1.2L20 12v4.5a1 1 0 01-1 1H5a1 1 0 01-1-1V12z" fill="#DBEAFE" stroke="#2563EB" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 12h16" stroke="#1D4ED8" stroke-width="1.6"/><circle cx="7.5" cy="17.5" r="2" fill="#93C5FD" stroke="#1E40AF" stroke-width="1.7"/><circle cx="16.5" cy="17.5" r="2" fill="#93C5FD" stroke="#1E40AF" stroke-width="1.7"/><circle cx="12" cy="4.2" r="1.2" fill="#F59E0B"/></svg>`,
  },
  wah: {
    boxCls: "bg-violet-50 ring-1 ring-violet-200/80",
    pillCls: "bg-violet-50 text-violet-700 border-violet-200",
    hoverCls: "hover:border-violet-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M7 3.5v17M17 3.5v17" stroke="#7C3AED" stroke-width="2" stroke-linecap="round"/><path d="M7 7.5h10M7 12h10M7 16.5h10" stroke="#A78BFA" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="#EDE9FE" stroke="#6D28D9" stroke-width="1.6"/></svg>`,
  },
  electrical: {
    boxCls: "bg-yellow-50 ring-1 ring-yellow-300/80",
    pillCls: "bg-yellow-50 text-yellow-800 border-yellow-300",
    hoverCls: "hover:border-yellow-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M13.5 2.5L5.5 13.5h6l-1 8 8-11h-6l1-8z" fill="#FDE047" stroke="#CA8A04" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  },
  confined_space: {
    boxCls: "bg-rose-50 ring-1 ring-rose-200/80",
    pillCls: "bg-rose-50 text-rose-700 border-rose-200",
    hoverCls: "hover:border-rose-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="18.5" rx="7.5" ry="2.5" fill="#FFE4E6" stroke="#E11D48" stroke-width="1.8"/><path d="M12 4v11m0 0l-3-3m3 3l3-3" stroke="#BE123C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="4" r="1.5" fill="#FB7185"/></svg>`,
  },
  lifting: {
    boxCls: "bg-cyan-50 ring-1 ring-cyan-200/80",
    pillCls: "bg-cyan-50 text-cyan-800 border-cyan-200",
    hoverCls: "hover:border-cyan-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M12 3v5.5a2.5 2.5 0 102.5 2.5" stroke="#0891B2" stroke-width="2" stroke-linecap="round"/><path d="M6.5 14.5h11v6h-11z" fill="#CFFAFE" stroke="#0E7490" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 11l-4 3.5M12 11l4 3.5" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  },
  ptw_jsa_fra: {
    boxCls: "bg-emerald-50 ring-1 ring-emerald-200/80",
    pillCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hoverCls: "hover:border-emerald-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><rect x="5" y="4.5" width="14" height="16.5" rx="2.5" fill="#D1FAE5" stroke="#059669" stroke-width="1.8"/><path d="M9 4.5a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0115 4.5v1H9v-1z" fill="#6EE7B7" stroke="#047857" stroke-width="1.5"/><path d="M8.5 11.5h7M8.5 15h4.5" stroke="#047857" stroke-width="1.8" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3" fill="#10B981"/><path d="M15.3 16.5l.8.8 1.7-1.7" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  protection_h2s: {
    boxCls: "bg-red-50 ring-1 ring-red-200/80",
    pillCls: "bg-red-50 text-red-700 border-red-200",
    hoverCls: "hover:border-red-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M6.5 17.5h11a4 4 0 00.7-7.9A5.5 5.5 0 007.4 8.2 3.8 3.8 0 006.5 17.5z" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 13h1.5m2 0h1.5M12 10.5v5" stroke="#B91C1C" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  },
  gas_cylinders: {
    boxCls: "bg-slate-100 ring-1 ring-slate-300/80",
    pillCls: "bg-slate-100 text-slate-700 border-slate-300",
    hoverCls: "hover:border-slate-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><rect x="6" y="7" width="5" height="13" rx="2.2" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.7"/><rect x="13" y="7" width="5" height="13" rx="2.2" fill="#FECACA" stroke="#DC2626" stroke-width="1.7"/><path d="M8.5 4.5V7M15.5 4.5V7M7.2 4.5h2.6M14.2 4.5h2.6" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  },
  blasting_painting: {
    boxCls: "bg-fuchsia-50 ring-1 ring-fuchsia-200/80",
    pillCls: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
    hoverCls: "hover:border-fuchsia-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M4 13.5l7.5-7.5 3.5 3.5-7.5 7.5H4v-3.5z" fill="#FAE8FF" stroke="#C026D3" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 5.5l3 3M17 14c1.5 1.5 2 3 2 4a2 2 0 11-4 0c0-1 .5-2.5 2-4z" fill="#F0ABFC" stroke="#A21CAF" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  },
  welding: {
    boxCls: "bg-orange-50 ring-1 ring-orange-200/80",
    pillCls: "bg-orange-50 text-orange-800 border-orange-200",
    hoverCls: "hover:border-orange-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M12 3c1.2 3.2-1.5 5-1.5 8a3.8 3.8 0 007.5 0c0-2.5-1.5-4.3-3-5.8 0 1.8-1 2.8-1.8 2.8.3-1.8-.3-3.5-1.2-5z" fill="#FDBA74" stroke="#EA580C" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 19l5.5-5.5M4.5 14.5l1.5.5M8.5 19.5l-.5-1.5" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/></svg>`,
  },
  ptw: {
    boxCls: "bg-teal-50 ring-1 ring-teal-200/80",
    pillCls: "bg-teal-50 text-teal-800 border-teal-200",
    hoverCls: "hover:border-teal-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M6 3.5h8.5L19 8v12.5a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 015 20.5V5A1.5 1.5 0 016.5 3.5z" fill="#CCFBF1" stroke="#0D9488" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.5 3.5V8H19" stroke="#0F766E" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 13l2.2 2.2L15.5 10.5" stroke="#047857" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  land_transportation: {
    boxCls: "bg-sky-50 ring-1 ring-sky-200/80",
    pillCls: "bg-sky-50 text-sky-700 border-sky-200",
    hoverCls: "hover:border-sky-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><path d="M3 6.5h11v9H3z" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 9.5h4.2l2.8 3.2v2.8h-7v-6z" fill="#E0F2FE" stroke="#0369A1" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="2" fill="#38BDF8" stroke="#075985" stroke-width="1.6"/><circle cx="17.5" cy="17.5" r="2" fill="#38BDF8" stroke="#075985" stroke-width="1.6"/></svg>`,
  },
  ionizing_radiation: {
    boxCls: "bg-amber-50 ring-1 ring-amber-300/80",
    pillCls: "bg-amber-50 text-amber-800 border-amber-300",
    hoverCls: "hover:border-amber-400",
    svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#FEF08A" stroke="#CA8A04" stroke-width="1.8"/><path d="M12 12L8.5 6a6.8 6.8 0 017 0L12 12zM12 12h6.8a6.8 6.8 0 01-3.4 5.9L12 12zM12 12l-3.4 5.9A6.8 6.8 0 015.2 12H12z" fill="#1E293B"/><circle cx="12" cy="12" r="2" fill="#FEF08A" stroke="#1E293B" stroke-width="1.2"/></svg>`,
  },
};

const DEFAULT_VISUAL = {
  boxCls: "bg-fresh-50 ring-1 ring-fresh-200/80",
  pillCls: "bg-fresh-50 text-fresh-700 border-fresh-200",
  hoverCls: "hover:border-fresh-400",
  svg: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none"><rect x="5" y="4" width="14" height="16" rx="2.5" fill="#D1FAE5" stroke="#1E8E61" stroke-width="1.8"/><path d="M8.5 11.5l2 2 4.5-4.5" stroke="#104A35" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

export function cleanQuestionText(rawText) {
  return String(rawText || "")
    .replace(/^[A-Za-z0-9]+\.\s*/, "")
    .replace(/^\s*-\s*/, "");
}

export function renderMasterDropdowns() {
  const contractorEl = document.getElementById("meta_contractor");
  if (contractorEl) {
    contractorEl.innerHTML =
      `<option value="">-- Select Company --</option>` +
      CONTRACTORS.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  }

  const locationEl = document.getElementById("meta_location");
  if (locationEl) {
    locationEl.innerHTML =
      `<option value="">-- Select Location --</option>` +
      LOCATIONS.map((loc) => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)}</option>`).join("");
  }

  const permitList = document.getElementById("permitTypeOptions");
  if (permitList) {
    permitList.innerHTML = PERMIT_TYPES.map((p) => `<option value="${escapeHtml(p)}"></option>`).join("");
  }
}

const HUB_TILE_META = {
  protection: { icon: "shield", tone: "bg-light-secondary-container text-light-on-secondary-container" },
  waste: { icon: "recycling", tone: "bg-light-surface-variant text-light-primary" },
  welfare: { icon: "groups", tone: "bg-light-secondary-container text-light-on-secondary-container" },
  excavation: { icon: "construction", tone: "bg-warning-container text-on-warning-container" },
  machinery: { icon: "build", tone: "bg-light-surface-container text-light-on-surface" },
  environmental: { icon: "eco", tone: "bg-success-container text-on-success-container" },
  worksite: { icon: "engineering", tone: "bg-light-secondary-container text-light-on-secondary-container" },
  vehicle: { icon: "directions_car", tone: "bg-light-surface-variant text-light-primary" },
  wah: { icon: "stairs", tone: "bg-warning-container text-on-warning-container" },
  electrical: { icon: "bolt", tone: "bg-light-error-container text-light-on-error-container" },
  confined_space: { icon: "sensor_door", tone: "bg-light-error-container text-light-on-error-container" },
  lifting: { icon: "forklift", tone: "bg-warning-container text-on-warning-container" },
  ptw_jsa_fra: { icon: "assignment_turned_in", tone: "bg-success-container text-on-success-container" },
  protection_h2s: { icon: "air", tone: "bg-light-error-container text-light-on-error-container" },
  gas_cylinders: { icon: "propane_tank", tone: "bg-light-secondary-container text-light-on-secondary-container" },
  blasting_painting: { icon: "format_paint", tone: "bg-light-surface-container text-light-on-surface" },
  welding: { icon: "local_fire_department", tone: "bg-warning-container text-on-warning-container" },
  ptw: { icon: "fact_check", tone: "bg-success-container text-on-success-container" },
  land_transportation: { icon: "local_shipping", tone: "bg-light-surface-variant text-light-primary" },
  ionizing_radiation: { icon: "warning", tone: "bg-light-error-container text-light-on-error-container" },
  wah_lsr: { icon: "stairs", tone: "bg-warning-container text-on-warning-container" },
};

export function renderMenuCards({ containerEl, forms, searchQuery = "", onSelect }) {
  if (!containerEl) return;
  const query = searchQuery.trim().toLowerCase();
  const filtered = forms.filter((f) => {
    if (!query) return true;
    return (
      f.title.toLowerCase().includes(query) ||
      f.shortTitle.toLowerCase().includes(query) ||
      f.subtitle.toLowerCase().includes(query)
    );
  });

  if (filtered.length === 0) {
    containerEl.innerHTML = `
      <div class="col-span-full py-10 text-center bg-light-surface-container-lowest rounded-lg border border-light-outline-variant">
        <span class="material-symbols-outlined text-[32px] text-light-on-surface-variant" aria-hidden="true">search_off</span>
        <p class="text-body-md text-light-on-surface-variant mt-2">No checklists match "${escapeHtml(searchQuery)}"</p>
      </div>
    `;
    return;
  }

  containerEl.innerHTML = "";
  filtered.forEach((form) => {
    const isReady = form.configured !== false && getQuestionCount(form) > 0;
    const itemCount = isReady ? getQuestionCount(form) : form.expectedCount || 0;
    const meta =
      HUB_TILE_META[form.key] ||
      (form.icon ? { icon: form.icon, tone: form.tone || "bg-light-surface-variant text-light-primary" } : null) ||
      { icon: "fact_check", tone: "bg-light-surface-variant text-light-primary" };
    const portalLabel = form.portal === "hse" ? "LSR" : form.portal === "adnoc" ? "ADNOC" : "MERAM";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = `card_${form.key}`;
    btn.className =
      "h-full flex flex-col items-center justify-start gap-gutter-xs px-gutter-xs py-gutter-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary active:scale-[0.97] transition-colors duration-150 text-center";

    btn.innerHTML = `
      <span class="inline-flex items-center justify-center w-12 h-12 rounded-md ${isReady ? meta.tone : "bg-slate-200/70 text-slate-500"}">
        <span class="material-symbols-outlined text-[24px]" aria-hidden="true">${meta.icon}</span>
      </span>
      <span class="w-full font-label text-label-md text-light-on-surface text-balance leading-tight">${escapeHtml(form.shortTitle)}</span>
      <span class="font-label text-label-sm text-light-on-surface-variant tabular-nums">${portalLabel} · ${itemCount}</span>
    `;

    btn.addEventListener("click", () => onSelect(form));
    containerEl.appendChild(btn);
  });
}

function getOptionValues(optionsType) {
  switch (optionsType) {
    case "YesNoAction":
    case "YesNo":
      return ["Yes", "No"];
    case "YesNoNAAction":
    case "YesNoNARemarks":
    case "YesNoNA":
    default:
      return ["Yes", "No", "N/A"];
  }
}

function createRadioOption(name, label, qIndex, onRadioChange) {
  const colorClass = label === "Yes" ? "yes" : label === "No" ? "no" : "na";
  const id = `${name}_${label}`;
  const wrapper = document.createElement("div");
  wrapper.className = "w-full";

  let iconSvg = "";
  if (label === "Yes") {
    iconSvg = `<svg class="w-5 h-5 mr-1.5 opacity-0 checked-icon" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
  } else if (label === "No") {
    iconSvg = `<svg class="w-5 h-5 mr-1.5 opacity-0 checked-icon" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>`;
  } else {
    iconSvg = `<svg class="w-5 h-5 mr-1.5 opacity-0 checked-icon" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>`;
  }

  wrapper.innerHTML = `
    <input type="radio" id="${id}" name="${name}" value="${label}" class="peer sr-only">
    <label for="${id}" class="radio-label ${colorClass} flex items-center justify-center w-full">
      ${iconSvg}
      <span>${label}</span>
    </label>
  `;

  wrapper.querySelector("input").addEventListener("change", () => onRadioChange(qIndex, label));
  return wrapper;
}

export function renderFormQuestions({ containerEl, formConfig, onRadioChange }) {
  if (!containerEl || !formConfig) return;
  containerEl.innerHTML = "";

  const optionValues = getOptionValues(formConfig.optionsType);
  const usesActionText = formConfig.optionsType === "YesNoAction" || formConfig.optionsType === "YesNoNAAction";
  const placeholderText = usesActionText
    ? "Action & Date Required (e.g. Repair rails by 15-June)"
    : "Remarks / Observation / Findings";

  let qIndex = 0;

  formConfig.categories.forEach((category, catIdx) => {
    const catHeader = document.createElement("div");
    catHeader.className = "flex items-center justify-between gap-3 mt-6 mb-3 border-b-2 border-fresh-100 pb-2.5";
    catHeader.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="px-2.5 py-1 bg-fresh-100 text-fresh-900 text-xs font-extrabold rounded-lg font-title">${catIdx + 1}</span>
        <h3 class="text-[14px] font-extrabold text-fresh-900 uppercase tracking-wider">${escapeHtml(category.title)}</h3>
      </div>
    `;
    containerEl.appendChild(catHeader);

    if (category.certificateNeeded) {
      const certBox = document.createElement("div");
      certBox.className = "bg-light-surface-container-low p-3.5 rounded-2xl border border-light-outline-variant mb-3";
      certBox.innerHTML = `
        <label for="cert_${escapeHtml(category.id)}" class="block text-[11px] font-bold text-light-on-surface-variant uppercase tracking-wider mb-1">Certificate / Permit Ref (Optional)</label>
        <input type="text" id="cert_${escapeHtml(category.id)}" placeholder="Enter certificate number if applicable"
          class="w-full min-h-[44px] px-3 rounded-xl border border-light-outline-variant bg-white text-sm font-semibold text-slate-800 outline-none focus:border-light-primary">
      `;
      containerEl.appendChild(certBox);
    }

    const qList = category.questions || category.items || [];
    qList.forEach((rawItem) => {
      qIndex++;
      const isObj = rawItem && typeof rawItem === "object";
      const cleanText = cleanQuestionText(isObj ? rawItem.text : rawItem);
      const displayNum = isObj && rawItem.ref ? rawItem.ref : String(qIndex);

      const card = document.createElement("fieldset");
      card.id = `q_card_${qIndex}`;
      card.dataset.questionText = cleanText;
      if (isObj && rawItem.ref) card.dataset.ref = rawItem.ref;
      card.className =
        "bg-white p-5 rounded-3xl shadow-sm border border-fresh-100 hover:border-fresh-200 transition-all duration-200 form-card flex flex-col space-y-4";

      const legend = document.createElement("legend");
      legend.className = "float-left w-full flex items-start gap-3 mb-2";
      legend.innerHTML = `
        <div class="flex items-center justify-center min-w-[28px] px-1.5 h-7 rounded-full bg-fresh-50 text-fresh-700 border border-fresh-200 text-xs font-extrabold font-mono flex-shrink-0 mt-0.5" aria-hidden="true">${escapeHtml(displayNum)}</div>
        <p class="font-bold text-slate-800 text-[15px] leading-relaxed pt-0.5">${escapeHtml(cleanText)}</p>
      `;
      card.appendChild(legend);

      const optionsDiv = document.createElement("div");
      optionsDiv.className =
        optionValues.length === 3
          ? "grid grid-cols-3 gap-2.5 sm:gap-3 clear-both"
          : "grid grid-cols-2 gap-2.5 sm:gap-3 clear-both";

      const radioName = `q_${qIndex}`;
      optionValues.forEach((opt) => {
        optionsDiv.appendChild(createRadioOption(radioName, opt, qIndex, onRadioChange));
      });
      card.appendChild(optionsDiv);

      const remarkContainer = document.createElement("div");
      remarkContainer.className = "hidden mt-3";
      remarkContainer.id = `remark_container_${qIndex}`;
      remarkContainer.innerHTML = `
        <label for="note_${qIndex}" class="block text-xs font-bold text-rose-600 uppercase tracking-wider mb-1.5">Actionable Remarks *</label>
        <input type="text" id="note_${qIndex}" name="note_${qIndex}" placeholder="${escapeHtml(placeholderText)}"
          class="w-full p-3.5 min-h-[52px] text-base font-medium border-2 border-rose-200 rounded-xl focus:ring-4 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-rose-50/30 transition-all placeholder-rose-300 text-slate-800">
      `;
      card.appendChild(remarkContainer);

      containerEl.appendChild(card);
    });
  });

  if (formConfig.requiresWorkerRefs) {
    const extraCard = document.createElement("div");
    extraCard.id = "worker_references_card";
    extraCard.className = "bg-amber-50/70 p-5 rounded-3xl border border-amber-200 mt-5 form-card";
    extraCard.innerHTML = `
      <label for="worker_references" class="block text-[14px] font-extrabold text-slate-800 mb-3">
        Worker References (Names & Mobile of 2-5 labourers) *
      </label>
      <textarea name="worker_references" id="worker_references" rows="3"
        placeholder="Example: John Doe - 0501234567 (Company Name)"
        class="w-full p-4 border-2 border-slate-200 rounded-xl focus:ring-4 focus:ring-fresh-500/20 focus:border-fresh-500 bg-white outline-none transition-all text-[15px] font-medium text-slate-800 placeholder-slate-400"></textarea>
    `;
    containerEl.appendChild(extraCard);
  }

  if (formConfig.portal === "adnoc") {
    const adnocComments = document.createElement("div");
    adnocComments.id = "adnoc_comments_card";
    adnocComments.className = "bg-white p-5 rounded-3xl border border-fresh-100 mt-5 form-card";
    adnocComments.innerHTML = `
      <label for="adnoc_additional_comments" class="block text-[14px] font-extrabold text-slate-800 mb-3">
        Additional Audit Comments / Observations (Optional)
      </label>
      <textarea name="adnoc_additional_comments" id="adnoc_additional_comments" rows="3"
        placeholder="Add any supplementary audit findings or corrective actions..."
        class="w-full p-4 border-2 border-slate-200 rounded-xl focus:ring-4 focus:ring-fresh-500/20 focus:border-fresh-500 bg-fresh-50/30 outline-none transition-all text-[15px] font-medium text-slate-800 placeholder-slate-400"></textarea>
    `;
    containerEl.appendChild(adnocComments);
  }

  if (formConfig.requiresOtherFindings) {
    const findingsCard = document.createElement("div");
    findingsCard.id = "other_findings_card";
    findingsCard.className = "bg-white p-5 rounded-3xl border border-fresh-100 mt-5 form-card";
    findingsCard.innerHTML = `
      <label for="other_findings" class="block text-[14px] font-extrabold text-slate-800 mb-3">
        Other Findings / General Observations (Optional)
      </label>
      <textarea name="other_findings" id="other_findings" rows="3"
        placeholder="Add any supplementary spot check observations..."
        class="w-full p-4 border-2 border-slate-200 rounded-xl focus:ring-4 focus:ring-fresh-500/20 focus:border-fresh-500 bg-fresh-50/30 outline-none transition-all text-[15px] font-medium text-slate-800 placeholder-slate-400"></textarea>
    `;
    containerEl.appendChild(findingsCard);
  }
}

export function toggleConditionalSections(formConfig) {
  const isVehicle = Boolean(formConfig?.requiresVehicleDetails);
  const isDriverSig = Boolean(formConfig?.requiresDriverSig);
  const isPtw = Boolean(formConfig?.requiresPtwDetails);
  const isInspector2 = Boolean(formConfig?.optionalInspector2Sig);
  const isAdnoc = formConfig?.portal === "adnoc";

  const toggle = (id, show, requiredInputIds = []) => {
    const section = document.getElementById(id);
    if (!section) return;
    section.classList.toggle("hidden", !show);
    requiredInputIds.forEach((inputId) => {
      const el = document.getElementById(inputId);
      if (!el) return;
      el.value = "";
      if (show) el.setAttribute("required", "true");
      else el.removeAttribute("required");
    });
  };

  toggle("vehicleDetailsSection", isVehicle, ["meta_driverName", "meta_vehicleReg", "meta_kilometer"]);
  toggle("driverSignatureSection", isDriverSig);
  toggle("ptwDetailsSection", isPtw, ["meta_reportNo", "meta_permitNo", "meta_permitType", "meta_workDesc"]);
  toggle("inspector2SignatureSection", isInspector2);

  toggle("adnocDetailsSection", isAdnoc);
  if (isAdnoc) {
    const badge = document.getElementById("adnocStdBadge");
    if (badge) badge.innerText = formConfig.standardCode || "ADNOC";
    const key = formConfig.key;
    toggle("adnoc_permitNumberTypeWrap", key === "adnoc_ptw", ["adnoc_permitNumberType"]);
    toggle("adnoc_timeCheckWrap", key === "adnoc_jsa" || key === "adnoc_simop", ["adnoc_timeCheck"]);
    toggle("adnoc_jsaRefNumberWrap", key === "adnoc_jsa", ["adnoc_jsaRefNumber"]);
    toggle("adnoc_refDocNumWrap", key === "adnoc_simop", ["adnoc_refDocNum"]);
    const cl = document.getElementById("adnoc_contractorLocation");
    if (cl) cl.value = "";
  } else {
    toggle("adnoc_permitNumberTypeWrap", false, ["adnoc_permitNumberType"]);
    toggle("adnoc_timeCheckWrap", false, ["adnoc_timeCheck"]);
    toggle("adnoc_jsaRefNumberWrap", false, ["adnoc_jsaRefNumber"]);
    toggle("adnoc_refDocNumWrap", false, ["adnoc_refDocNum"]);
  }

  if (isPtw) {
    ["meta_designation", "meta_paName", "meta_aaName", "meta_piName", "meta_jpName", "meta_subcontractor", "meta_inspector2Name", "meta_inspector2Designation"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
  }
}
