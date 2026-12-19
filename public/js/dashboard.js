import { GATEWAY_ENDPOINT } from "./config.js";
import { CONTRACTORS, LOCATIONS } from "./data/master-data.js";
import { escapeHtml } from "./ui.js";

const DASH_LOCAL_CACHE_PREFIX = "zh_dash_cache_v3_";
const DASH_LOCAL_TTL_MS = 120 * 1000;

export async function fetchDashboardData(
  force = false,
  currentUser = null,
  { range = "today", startDate = "", endDate = "" } = {}
) {
  const email = String(currentUser?.email || "").trim().toLowerCase();
  const name = String(currentUser?.name || "").trim();
  const rawRange = String(range || "today").toLowerCase();
  const normRange = ["today", "week", "month", "all"].includes(rawRange) ? rawRange : "today";
  let normStart = /^\d{4}-\d{2}-\d{2}$/.test(String(startDate || "").trim()) ? String(startDate).trim() : "";
  let normEnd = /^\d{4}-\d{2}-\d{2}$/.test(String(endDate || "").trim()) ? String(endDate).trim() : "";
  if (normStart && normEnd && normStart > normEnd) {
    const tmp = normStart;
    normStart = normEnd;
    normEnd = tmp;
  }
  const hasCustomRange = Boolean(normStart || normEnd);
  const cacheSubKey = hasCustomRange ? `r_${normStart || "open"}_${normEnd || "open"}` : normRange;
  const cacheKey = `${DASH_LOCAL_CACHE_PREFIX}${email || "anon"}_${cacheSubKey}`;

  if (!force) {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached?.data && Date.now() - Number(cached.ts || 0) < DASH_LOCAL_TTL_MS) {
          return cached.data;
        }
      }
    } catch {
      // Ignore corrupt local cache
    }
  }

  const params = new URLSearchParams({ action: "getDashboard", range: normRange });
  if (normStart) params.set("startDate", normStart);
  if (normEnd) params.set("endDate", normEnd);
  if (force) params.set("force", "1");
  if (email) params.set("email", email);
  if (name) params.set("name", name);

  const res = await fetch(`${GATEWAY_ENDPOINT}?${params.toString()}`, { method: "GET" });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.status !== "success") {
    throw new Error((data && data.message) || "Failed to load inspection feed.");
  }
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota errors
  }
  return data;
}

export function renderDashboardView({
  containerEl,
  data,
  currentUser = null,
  filters,
  loading = false,
  error = "",
  onFilterChange,
  onRefresh,
}) {
  if (!containerEl) return;

  const myEmail = String(currentUser?.email || "").trim().toLowerCase();
  const myName = String(currentUser?.name || "").trim().toLowerCase();
  const rawLogs = Array.isArray(data?.logs) ? data.logs : [];
  const logs =
    myEmail || myName
      ? rawLogs.filter((r) => {
          const le = String(r?.inspectorEmail || "").trim().toLowerCase();
          const ln = String(r?.inspectorName || "").trim().toLowerCase();
          return (myEmail && le === myEmail) || (myName && ln === myName);
        })
      : rawLogs;
  const dailyUsed = Number(data?.dailyUsed || 0);
  const dailyLimit = Number(data?.dailyLimit || 100);

  const search = String(filters?.search || "").trim().toLowerCase();
  const portal = String(filters?.portal || "all");
  const location = String(filters?.location || "");
  const company = String(filters?.company || "");

  const filtered = logs.filter((r) => {
    if (portal === "meram" && r.portal !== "meram") return false;
    if (portal === "hse" && r.portal !== "hse") return false;
    if (portal === "adnoc" && r.portal !== "adnoc") return false;
    if (portal === "open_no" && Number(r.noCount || 0) === 0) return false;
    if (location && r.location !== location) return false;
    if (company && r.contractor !== company) return false;
    if (search) {
      const hay = [
        r.title,
        r.formType,
        r.inspectorName,
        r.contractor,
        r.location,
        r.specificLocation,
        r.date,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const uniqueAreas = new Set(filtered.map((r) => r.location).filter(Boolean));
  const uniqueCompanies = new Set(filtered.map((r) => r.contractor).filter(Boolean));

  const byType = {};
  filtered.forEach((r) => {
    const rawTitle = String(r.title || r.formType || "Checklist").trim();
    const key = r.portal === "adnoc" ? rawTitle.replace(/\s*\([^)]+\)\s*$/, "").trim() : rawTitle;
    byType[key] = (byType[key] || 0) + 1;
  });

  const tabs = [
    { id: "all", label: `All (${logs.length})` },
    { id: "meram", label: `MERAM (${logs.filter((l) => l.portal === "meram").length})` },
    { id: "hse", label: `HSE LSR (${logs.filter((l) => l.portal === "hse").length})` },
    { id: "adnoc", label: `ADNOC (${logs.filter((l) => l.portal === "adnoc").length})` },
    { id: "open_no", label: `Open "No" (${logs.filter((l) => Number(l.noCount || 0) > 0).length})` },
  ];

  const tabsHtml = tabs
    .map((t) => {
      const active = t.id === portal;
      return `
        <button type="button" role="tab" aria-selected="${active}" data-dash-tab="${t.id}"
          class="shrink-0 min-h-[36px] px-gutter-md rounded-full font-headline text-label-md transition-colors duration-state-change ${
            active
              ? "bg-light-primary text-light-on-primary"
              : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container"
          }">
          <span>${escapeHtml(t.label)}</span>
        </button>
      `;
    })
    .join("");

  const locOptions = LOCATIONS.map(
    (l) => `<option value="${escapeHtml(l)}" ${l === location ? "selected" : ""}>${escapeHtml(l)}</option>`
  ).join("");

  const compOptions = CONTRACTORS.map(
    (c) => `<option value="${escapeHtml(c)}" ${c === company ? "selected" : ""}>${escapeHtml(c)}</option>`
  ).join("");

  const breakdownHtml =
    Object.keys(byType).length === 0
      ? `<span class="text-body-sm text-light-on-surface-variant">No checklists match current filters.</span>`
      : Object.entries(byType)
          .sort((a, b) => b[1] - a[1])
          .map(
            ([name, count]) => `
              <span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-label-sm text-light-on-surface">
                <span>${escapeHtml(name)}</span>
                <span class="font-mono text-light-primary tabular-nums">${count}</span>
              </span>
            `
          )
          .join("");

  let logsHtml = "";
  if (loading && logs.length === 0) {
    logsHtml = [1, 2, 3]
      .map(
        () => `
        <div class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm" aria-busy="true">
          <div class="flex items-start justify-between gap-gutter-sm">
            <div class="flex-1 space-y-2">
              <div class="flex items-center gap-2">
                <div class="h-4 w-20 rounded-sm zh-skeleton"></div>
                <div class="h-3 w-24 rounded-sm zh-skeleton"></div>
              </div>
              <div class="h-5 w-3/4 rounded-md zh-skeleton"></div>
              <div class="h-3.5 w-1/2 rounded-sm zh-skeleton"></div>
            </div>
            <div class="h-6 w-20 rounded-full zh-skeleton shrink-0"></div>
          </div>
          <div class="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant">
            <div class="h-3.5 w-28 rounded-sm zh-skeleton"></div>
            <div class="h-6 w-20 rounded-md zh-skeleton"></div>
          </div>
        </div>
      `
      )
      .join("");
  } else if (error && logs.length === 0) {
    logsHtml = `
      <div class="bg-light-error-container border border-light-error rounded-lg p-gutter-md text-center space-y-2">
        <p class="text-body-sm font-bold text-light-error">${escapeHtml(error)}</p>
        <button type="button" data-dash-refresh="1" class="px-4 py-2 rounded-md bg-light-error text-white text-label-md font-headline">Retry</button>
      </div>
    `;
  } else if (filtered.length === 0) {
    logsHtml = `
      <div class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg text-center space-y-1">
        <p class="font-headline text-title-md text-light-on-surface">No inspection logs match these filters</p>
        <p class="text-body-sm text-light-on-surface-variant">Submit a checklist or adjust your search &amp; filter chips.</p>
      </div>
    `;
  } else {
    logsHtml = filtered
      .map((r) => {
        const noCount = Number(r.noCount || 0);
        const statusTone =
          noCount > 0
            ? "bg-light-error-container text-light-on-error-container"
            : "bg-success-container text-on-success-container";
        const statusLabel = noCount > 0 ? `${noCount} "No" Item${noCount > 1 ? "s" : ""}` : "PDF Saved";
        const portalTag = r.portal === "hse" ? "LSR" : r.portal === "adnoc" ? "ADNOC" : "MERAM";
        const detailText = [r.specificLocation, r.inspectorName].filter(Boolean).join(" · ") || "Site Inspection";

        return `
          <article class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            <div class="flex items-start justify-between gap-gutter-sm">
              <div class="min-w-0">
                <div class="flex items-center gap-gutter-xs flex-wrap mb-gutter-xs">
                  <span class="px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container text-label-sm font-semibold">${escapeHtml(r.contractor || "ADNOC")}</span>
                  <span class="text-label-sm text-light-on-surface-variant">${escapeHtml(r.location || "-")}</span>
                </div>
                <h3 class="font-headline text-title-md text-light-on-surface">${escapeHtml(r.title || r.formType)}</h3>
                <p class="text-body-sm text-light-on-surface-variant">${escapeHtml(detailText)}</p>
              </div>
              <span class="shrink-0 px-gutter-sm py-gutter-xs rounded-full ${statusTone} text-label-sm font-semibold">
                ${escapeHtml(statusLabel)}
              </span>
            </div>
            <div class="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant">
              <span class="font-mono text-mono-md text-light-on-surface-variant">${escapeHtml(portalTag)} · ${escapeHtml(r.date || "-")}</span>
              ${
                r.pendingSync
                  ? `<span class="inline-flex items-center gap-1 text-warning font-headline text-label-sm px-2.5 py-1 rounded-full bg-warning-container">
                      <span class="material-symbols-outlined text-[15px] animate-spin" aria-hidden="true">sync</span>
                      <span>Syncing...</span>
                    </span>`
                  : r.pdfUrl
                    ? `<a href="${escapeHtml(r.pdfUrl)}" target="_blank" rel="noopener noreferrer"
                        class="inline-flex items-center gap-gutter-xs text-light-primary font-headline text-label-md min-h-[36px] px-gutter-sm rounded-md hover:bg-light-surface-variant">
                        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">picture_as_pdf</span>
                        <span>Open PDF</span>
                      </a>`
                    : `<span class="text-label-sm text-light-on-surface-variant">Logged</span>`
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  const activeRange = String(filters?.timeRange || "today");
  const startDate = String(filters?.startDate || "");
  const endDate = String(filters?.endDate || "");
  const hasCustomRange = Boolean(startDate || endDate);
  const rangeLabel =
    startDate && endDate
      ? startDate === endDate
        ? startDate
        : `${startDate} → ${endDate}`
      : startDate
        ? `From ${startDate}`
        : endDate
          ? `Until ${endDate}`
          : activeRange === "week"
            ? "This Week"
            : activeRange === "month"
              ? "This Month"
              : activeRange === "all"
                ? "All Time"
                : "Today Only";
  const timeTabsHtml = [
    { id: "today", label: "Today" },
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
    { id: "all", label: "All" },
  ]
    .map((t) => {
      const active = !hasCustomRange && activeRange === t.id;
      const cls = active
        ? "bg-light-primary text-white border-light-primary"
        : "bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-light-primary";
      return `<button type="button" data-dash-range="${t.id}" class="shrink-0 whitespace-nowrap min-h-[34px] px-3 rounded-full border font-headline text-label-sm transition-all active:scale-95 ${cls}">${t.label}</button>`;
    })
    .join("");

  const activeSearchSelection =
    document.activeElement?.id === "dashSearchInput"
      ? {
          start: document.activeElement.selectionStart,
          end: document.activeElement.selectionEnd,
        }
      : null;

  const isInitialLoad = loading && logs.length === 0;
  const isRefreshingExisting = loading && logs.length > 0;
  const loadingBarHtml = loading
    ? `
      <div class="space-y-1.5" role="status" aria-live="polite">
        <div class="zh-progress-track"><div class="zh-progress-bar"></div></div>
        <p class="text-[11px] font-semibold text-light-primary flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-light-primary animate-ping"></span>
          <span>${isInitialLoad ? `Loading ${escapeHtml(rangeLabel)} inspections...` : "Syncing latest data..."}</span>
        </p>
      </div>
    `
    : "";

  containerEl.innerHTML = `
    <div class="flex flex-col gap-gutter-md">
      <!-- Top Bar Title & Refresh -->
      <div class="flex items-center justify-between">
        <div class="inline-flex items-center gap-gutter-xs">
          <span class="material-symbols-outlined text-[22px] text-light-primary" aria-hidden="true">analytics</span>
          <div>
            <h2 class="font-headline text-headline-md text-light-on-surface leading-tight">My Dashboard</h2>
            <p class="text-[11px] font-semibold text-light-on-surface-variant">Private Feed · ${escapeHtml(rangeLabel)}</p>
          </div>
        </div>
        <button type="button" data-dash-refresh="1" ${loading ? "disabled" : ""}
          class="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary font-headline text-label-sm hover:bg-light-surface-container active:scale-95 transition-all disabled:opacity-75">
          <span class="material-symbols-outlined text-[16px] ${loading ? "animate-spin" : ""}" aria-hidden="true">refresh</span>
          <span>${loading ? "Syncing..." : "Refresh"}</span>
        </button>
      </div>

      <!-- Time Range Pills + Start/End Date Picker -->
      <section aria-label="Time and date filter" class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
        <div class="flex items-center gap-gutter-xs overflow-x-auto flex-nowrap">
          ${timeTabsHtml}
        </div>
        <div class="pt-gutter-xs border-t border-light-outline-variant flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1 text-label-sm text-light-on-surface-variant">
              <span class="material-symbols-outlined text-[15px] text-light-primary" aria-hidden="true">date_range</span>
              <span>Date Range</span>
            </span>
            ${
              hasCustomRange
                ? `<button type="button" data-dash-clear-date="1" class="px-2.5 py-1 rounded-full bg-light-surface-variant text-light-on-surface text-[11px] font-headline active:scale-95 transition-all">Clear Range</button>`
                : ""
            }
          </div>
          <div class="grid grid-cols-2 gap-gutter-xs">
            <label class="flex flex-col gap-0.5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-light-on-surface-variant">Start Date</span>
              <input id="dashStartDate" type="date" value="${escapeHtml(startDate)}" max="${escapeHtml(endDate || "")}"
                class="w-full min-h-[36px] px-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-0.5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-light-on-surface-variant">End Date</span>
              <input id="dashEndDate" type="date" value="${escapeHtml(endDate)}" min="${escapeHtml(startDate || "")}"
                class="w-full min-h-[36px] px-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
        </div>
      </section>

      <!-- Search + Area & Company Filter Controls -->
      <section class="flex flex-col gap-gutter-sm">
        <div class="relative flex items-center">
          <span aria-hidden="true" class="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-gutter-md pointer-events-none">search</span>
          <input id="dashSearchInput" type="search" value="${escapeHtml(filters?.search || "")}" placeholder="Search checklist, permit, area, or company..."
            class="w-full min-h-touch-min pl-11 pr-gutter-md rounded-full bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
        </div>

        <div class="w-full flex items-center gap-gutter-xs overflow-x-auto flex-nowrap py-gutter-xs" role="tablist" aria-label="Filter by portal or status">
          ${tabsHtml}
        </div>

        <div class="grid grid-cols-2 gap-gutter-sm">
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-light-on-surface-variant">Location / Area</span>
            <select id="dashLocFilter" class="min-h-[40px] px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20">
              <option value="">All Locations</option>
              ${locOptions}
            </select>
          </label>
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-light-on-surface-variant">Company / Contractor</span>
            <select id="dashCompFilter" class="min-h-[40px] px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20">
              <option value="">All Companies</option>
              ${compOptions}
            </select>
          </label>
        </div>
      </section>

      ${loadingBarHtml}

      <!-- Glanceable 3-Metric Summary Row -->
      <section aria-label="Inspection summary metrics" class="grid grid-cols-3 gap-gutter-sm transition-opacity duration-200 ${isRefreshingExisting ? "opacity-60" : ""}">
        <article class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
          <span class="text-label-sm text-light-on-surface-variant">Checklists</span>
          ${isInitialLoad ? `<div class="h-7 w-12 rounded-md zh-skeleton my-0.5"></div>` : `<span class="font-headline text-headline-md text-light-primary tabular-nums">${filtered.length}</span>`}
          <span class="text-label-sm text-light-on-surface-variant">Matching filter</span>
        </article>
        <article class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
          <span class="text-label-sm text-light-on-surface-variant">Locations</span>
          ${isInitialLoad ? `<div class="h-7 w-12 rounded-md zh-skeleton my-0.5"></div>` : `<span class="font-headline text-headline-md text-light-on-surface tabular-nums">${uniqueAreas.size}</span>`}
          <span class="text-label-sm text-light-on-surface-variant">Active areas</span>
        </article>
        <article class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
          <span class="text-label-sm text-light-on-surface-variant">Companies</span>
          ${isInitialLoad ? `<div class="h-7 w-12 rounded-md zh-skeleton my-0.5"></div>` : `<span class="font-headline text-headline-md text-light-on-surface tabular-nums">${uniqueCompanies.size}</span>`}
          <span class="text-label-sm text-light-on-surface-variant">Contractors</span>
        </article>
      </section>

      <!-- Summary Breakdown -->
      <section aria-label="Checklist breakdown" class="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm transition-opacity duration-200 ${isRefreshingExisting ? "opacity-60" : ""}">
        <div class="flex items-center justify-between">
          <h3 class="font-headline text-title-md text-light-on-surface">Summary Breakdown</h3>
          <span class="font-mono text-label-sm text-light-primary">${dailyUsed} / ${dailyLimit} today</span>
        </div>
        <div class="flex flex-wrap gap-gutter-xs">
          ${isInitialLoad ? `<div class="h-7 w-28 rounded-full zh-skeleton"></div><div class="h-7 w-32 rounded-full zh-skeleton"></div>` : breakdownHtml}
        </div>
      </section>

      <!-- Inspection Logs -->
      <section aria-label="Inspection logs" class="flex flex-col gap-gutter-sm transition-opacity duration-200 ${isRefreshingExisting ? "opacity-60" : ""}">
        <div class="flex items-center justify-between">
          <h3 class="font-headline text-title-md text-light-on-surface">Inspection Logs</h3>
          <span class="text-label-sm text-light-on-surface-variant">${isInitialLoad ? "Loading..." : `${filtered.length} record${filtered.length === 1 ? "" : "s"}`}</span>
        </div>
        <div class="flex flex-col gap-gutter-sm">${logsHtml}</div>
      </section>
    </div>
  `;

  const searchInputEl = containerEl.querySelector("#dashSearchInput");
  if (activeSearchSelection && searchInputEl) {
    searchInputEl.focus({ preventScroll: true });
    if (typeof activeSearchSelection.start === "number") {
      searchInputEl.setSelectionRange(activeSearchSelection.start, activeSearchSelection.end);
    }
  }
  searchInputEl?.addEventListener("input", (e) => {
    onFilterChange?.({ ...filters, search: e.target.value });
  });
  containerEl.querySelector("#dashLocFilter")?.addEventListener("change", (e) => {
    onFilterChange?.({ ...filters, location: e.target.value });
  });
  containerEl.querySelector("#dashCompFilter")?.addEventListener("change", (e) => {
    onFilterChange?.({ ...filters, company: e.target.value });
  });
  containerEl.querySelectorAll("[data-dash-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onFilterChange?.({ ...filters, portal: btn.dataset.dashTab });
    });
  });
  containerEl.querySelectorAll("[data-dash-range]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onFilterChange?.({ ...filters, timeRange: btn.dataset.dashRange, startDate: "", endDate: "" });
    });
  });
  containerEl.querySelector("#dashStartDate")?.addEventListener("change", (e) => {
    onFilterChange?.({ ...filters, startDate: e.target.value });
  });
  containerEl.querySelector("#dashEndDate")?.addEventListener("change", (e) => {
    onFilterChange?.({ ...filters, endDate: e.target.value });
  });
  containerEl.querySelector("[data-dash-clear-date]")?.addEventListener("click", () => {
    onFilterChange?.({ ...filters, startDate: "", endDate: "" });
  });
  containerEl.querySelectorAll("[data-dash-refresh]").forEach((btn) => {
    btn.addEventListener("click", () => onRefresh?.());
  });
}
