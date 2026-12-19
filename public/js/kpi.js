import { CONTRACTORS, LOCATIONS } from "./data/master-data.js";
import { escapeHtml } from "./ui.js";

export const ROLE_TARGETS = {
  "HSE Officer": 20,
  "HSE Engineer": 15,
  "HSE Team Leader": 12,
  "HSE Manager": 8,
};

export function computeUserKpi(user) {
  const designation = String(user?.designation || user?.role || "HSE Officer").trim();
  const target = ROLE_TARGETS[designation] || 20;
  const meram = Number(user?.meram || 0);
  const lsr = Number(user?.lsr || 0);
  const adnoc = Number(user?.adnoc || 0);
  const completed = user?.completed !== undefined ? Number(user.completed) : meram + lsr + adnoc;
  const qualityBonus = Number(user?.qualityBonus || 0);

  const ratio = Math.min(1.15, completed / target);
  const score =
    completed === 0
      ? 1.0
      : Math.min(5.0, Math.max(1.0, Number((ratio * 4.44 + qualityBonus).toFixed(2))));

  let grade = "Unacceptable";
  let badgeCls = "bg-rose-50 text-rose-700 border-rose-200";
  let stars = 1;

  if (score >= 4.9) {
    grade = "Excellent";
    badgeCls = "bg-[#E1F7EC] text-[#006A45] border-[#B6EBD1]";
    stars = 5;
  } else if (score >= 4.0) {
    grade = "Exceed Expectation";
    badgeCls = "bg-emerald-50 text-emerald-700 border-emerald-200";
    stars = 4;
  } else if (score >= 3.0) {
    grade = "Achieved Expectation";
    badgeCls = "bg-sky-50 text-sky-700 border-sky-200";
    stars = 3;
  } else if (score >= 2.0) {
    grade = "Needs Improvement";
    badgeCls = "bg-amber-50 text-amber-800 border-amber-200";
    stars = 2;
  }

  return {
    target,
    completed,
    meram,
    lsr,
    adnoc,
    score,
    pct: Math.min(100, Math.round((completed / target) * 100)),
    grade,
    badgeCls,
    stars,
  };
}

function getInitials(name) {
  return (
    String(name || "ZH")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "ZH"
  );
}

export function renderProfileKpiView({
  containerEl,
  currentUser,
  teamKpi = [],
  logs = [],
  adnocMirrorStats = null,
  weekRange,
  dailyUsed = 0,
  dailyLimit = 100,
  period = "week",
  loading = false,
  canInstallPwa = false,
  onPeriodChange,
  onRefresh,
  onSaveProfile,
  onSupport,
  onInstallPwa,
  onLogout,
}) {
  if (!containerEl) return;

  const currentEmail = String(currentUser?.email || "").toLowerCase();
  const currentNameLower = String(currentUser?.name || "").trim().toLowerCase();
  const activeUser =
    teamKpi.find((u) => u.email.toLowerCase() === currentEmail) ||
    {
      email: currentEmail,
      name: currentUser?.name || "Inspector",
      designation: currentUser?.role || "HSE Officer",
      company: currentUser?.company || "",
      location: currentUser?.location || "",
      contact: currentUser?.contact || "",
      meram: 0,
      lsr: 0,
      adnoc: 0,
      qualityBonus: 0,
    };

  const weeklyKpi = computeUserKpi(activeUser);
  const starStr = "★".repeat(weeklyKpi.stars) + "☆".repeat(5 - weeklyKpi.stars);
  const weekLabel = weekRange?.startStr ? `${weekRange.startStr} – ${weekRange.endStr}` : "This Week";
  const currentMonth =
    adnocMirrorStats?.currentMonth ||
    (weekRange?.startStr ? weekRange.startStr.slice(0, 7) : new Date().toISOString().slice(0, 7));

  const myBreakdownMap = {};
  const startStr = weekRange?.startStr || "";
  const endStr = weekRange?.endStr || "";
  let periodMeram = 0;
  let periodLsr = 0;
  let periodAdnocFromLogs = 0;

  (logs || []).forEach((log) => {
    const emailMatch = log.inspectorEmail && log.inspectorEmail.toLowerCase() === currentEmail;
    const nameMatch = log.inspectorName && currentNameLower && log.inspectorName.trim().toLowerCase() === currentNameLower;
    if (!emailMatch && !nameMatch) return;

    const d = String(log.date || "");
    if (period === "week") {
      if (startStr && endStr && d && (d < startStr || d > endStr)) return;
    } else if (period === "month") {
      if (!d || !d.startsWith(currentMonth)) return;
    }

    const portal = String(log.portal || "meram").toLowerCase();
    if (portal === "hse") periodLsr += 1;
    else if (portal === "adnoc") periodAdnocFromLogs += 1;
    else periodMeram += 1;

    const cleanTitle = String(log.title || log.formType || "Checklist").replace(/\s*\([^)]+\)\s*$/, "").trim();
    const mapKey = `${portal}::${cleanTitle}`;
    if (!myBreakdownMap[mapKey]) {
      myBreakdownMap[mapKey] = { title: cleanTitle, portal, count: 0 };
    }
    myBreakdownMap[mapKey].count += 1;
  });

  const mirrorBucket =
    period === "all"
      ? adnocMirrorStats?.allTimeByInspector?.[currentNameLower]
      : period === "month"
        ? adnocMirrorStats?.thisMonthByInspector?.[currentNameLower]
        : null;

  let displayAdnoc = period === "week" ? weeklyKpi.adnoc : periodAdnocFromLogs;
  if (mirrorBucket && mirrorBucket.byTab) {
    displayAdnoc = Number(mirrorBucket.total || 0);
    Object.keys(myBreakdownMap).forEach((k) => {
      if (k.startsWith("adnoc::")) delete myBreakdownMap[k];
    });
    Object.entries(mirrorBucket.byTab).forEach(([tabName, cnt]) => {
      const cleanTitle = `ADNOC ${tabName}`;
      myBreakdownMap[`adnoc::${cleanTitle}`] = { title: cleanTitle, portal: "adnoc", count: Number(cnt || 0) };
    });
  }

  const displayMeram = period === "week" ? weeklyKpi.meram : periodMeram;
  const displayLsr = period === "week" ? weeklyKpi.lsr : periodLsr;
  const displayCompleted = period === "week" ? weeklyKpi.completed : displayMeram + displayLsr + displayAdnoc;
  const kpi = weeklyKpi;

  const periodTabs = [
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
    { id: "all", label: "All Time" },
  ];
  const periodTabsHtml = periodTabs
    .map((t) => {
      const active = t.id === period;
      return `
        <button type="button" data-kpi-period="${t.id}"
          class="flex-1 min-h-[38px] px-3 rounded-full text-xs font-bold transition-all active:scale-95 ${
            active
              ? "bg-[#006A45] text-white shadow-sm"
              : "bg-white text-slate-600 border border-[#D5E4D8] hover:border-[#006A45]"
          }">
          ${t.label}
        </button>
      `;
    })
    .join("");

  const periodTitle =
    period === "week"
      ? "This Week's Checklist KPI"
      : period === "month"
        ? `This Month (${currentMonth})`
        : "All-Time Inspection Summary";
  const breakdownHeading =
    period === "week"
      ? "My Weekly Checklists"
      : period === "month"
        ? "My Monthly Checklists"
        : "My All-Time Checklists";

  const myBreakdownList = Object.values(myBreakdownMap).sort((a, b) => b.count - a.count);
  const myBreakdownHtml =
    myBreakdownList.length === 0
      ? `<div class="p-4 rounded-2xl bg-[#F6FBF4] border border-[#E4EFE6] text-center text-xs font-semibold text-slate-500">No checklists submitted in this period yet.</div>`
      : myBreakdownList
          .map((item) => {
            const pLabel = item.portal === "hse" ? "HSE LSR" : item.portal === "adnoc" ? "ADNOC" : "MERAM";
            const pCls =
              item.portal === "adnoc"
                ? "bg-light-secondary-container text-light-on-secondary-container"
                : item.portal === "hse"
                  ? "bg-emerald-50 text-[#006A45] border border-emerald-200"
                  : "bg-sky-50 text-sky-700 border border-sky-200";
            return `
              <div class="p-3.5 rounded-2xl bg-[#F6FBF4] border border-[#E4EFE6] flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <span class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${pCls} mb-1">${pLabel}</span>
                  <p class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(item.title)}</p>
                </div>
                <div class="shrink-0 w-10 h-10 rounded-xl bg-white border border-[#D5E4D8] flex items-center justify-center font-mono text-sm font-extrabold text-[#006A45]">
                  ${item.count}
                </div>
              </div>
            `;
          })
          .join("");

  const companyOptions = CONTRACTORS.map(
    (c) => `<option value="${escapeHtml(c)}" ${c === currentUser?.company ? "selected" : ""}>${escapeHtml(c)}</option>`
  ).join("");

  const locationOptions = LOCATIONS.map(
    (l) => `<option value="${escapeHtml(l)}" ${l === currentUser?.location ? "selected" : ""}>${escapeHtml(l)}</option>`
  ).join("");

  const roleChoices = ["HSE Officer", "HSE Engineer", "HSE Team Leader", "HSE Manager"];
  const currentRole = String(currentUser?.role || "HSE Officer");
  const roleOptions = [
    ...roleChoices,
    ...(roleChoices.includes(currentRole) ? [] : [currentRole]),
  ]
    .map((r) => `<option value="${escapeHtml(r)}" ${r === currentRole ? "selected" : ""}>${escapeHtml(r)}</option>`)
    .join("");

  containerEl.innerHTML = `
    <div class="space-y-4">
      <!-- Identity & Weekly KPI Card (Centered Mobile-First Header) -->
      <div class="bg-white rounded-3xl p-5 border border-[#D5E4D8] shadow-sm space-y-4">
        <div class="flex flex-col items-center text-center gap-2.5 pt-1">
          <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#006A45] to-[#2EAD79] text-white font-extrabold text-xl flex items-center justify-center shadow-md">
            ${escapeHtml(getInitials(activeUser.name))}
          </div>
          <div class="min-w-0 w-full">
            <h2 class="text-xl font-extrabold text-slate-900 font-title leading-tight">${escapeHtml(activeUser.name)}</h2>
            <p class="text-xs font-bold text-[#006A45] mt-0.5">${escapeHtml(activeUser.designation || "HSE Officer")}</p>
            <p class="text-[12px] font-medium text-slate-500 mt-0.5">${escapeHtml(activeUser.company || "ADNOC / MERAM")} • ${escapeHtml(activeUser.location || "Field Site")}</p>
          </div>
          <div class="inline-flex items-center justify-center gap-2 pt-0.5">
            <span class="text-[11px] font-mono font-bold text-[#006A45] bg-[#E1F7EC] border border-[#B6EBD1] px-3 py-1 rounded-full">${escapeHtml(weekLabel)}</span>
            <button type="button" data-kpi-refresh="1" aria-label="Refresh KPI" ${loading ? "disabled" : ""}
              class="w-8 h-8 rounded-full bg-[#F6FBF4] border border-[#D5E4D8] text-[#006A45] flex items-center justify-center hover:bg-[#E1F7EC] active:scale-95 transition-all disabled:opacity-75">
              <span class="material-symbols-outlined text-[16px] ${loading ? "animate-spin" : ""}" aria-hidden="true">refresh</span>
            </button>
          </div>
        </div>
        ${loading ? `<div class="zh-progress-track"><div class="zh-progress-bar"></div></div>` : ""}

        <div class="flex gap-2">
          ${periodTabsHtml}
        </div>

        <div class="p-4 rounded-2xl bg-[#F6FBF4] border border-[#D5E4D8] space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-slate-600">${escapeHtml(periodTitle)}</span>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${kpi.badgeCls}">${escapeHtml(kpi.grade)} (${starStr})</span>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="bg-white p-3.5 rounded-2xl border border-[#E4EFE6]">
              <p class="text-[11px] font-bold text-slate-500 uppercase">Completed</p>
              <p class="text-2xl font-extrabold text-slate-900 font-title mt-0.5">${displayCompleted} ${period === "week" ? `<span class="text-sm font-bold text-slate-400">/ ${kpi.target}</span>` : ""}</p>
            </div>
            <div class="bg-white p-3.5 rounded-2xl border border-[#E4EFE6]">
              <p class="text-[11px] font-bold text-slate-500 uppercase">HSEO KPI Score</p>
              <p class="text-2xl font-extrabold text-[#006A45] font-title mt-0.5">${kpi.score.toFixed(2)} <span class="text-sm font-bold text-slate-400">/ 5.00</span></p>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
              <span>Weekly Target Progress</span>
              <span>${kpi.pct}%</span>
            </div>
            <div class="w-full h-2.5 bg-[#DCECE1] rounded-full overflow-hidden">
              <div class="h-full bg-[#006A45] rounded-full transition-all duration-300" style="width:${kpi.pct}%"></div>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-2 pt-1 text-center">
            <div class="bg-white rounded-xl py-2 px-1.5 border border-[#E4EFE6]">
              <p class="text-[10px] font-bold text-slate-400 uppercase">MERAM</p>
              <p class="text-sm font-extrabold text-slate-800">${displayMeram}</p>
            </div>
            <div class="bg-white rounded-xl py-2 px-1.5 border border-[#E4EFE6]">
              <p class="text-[10px] font-bold text-slate-400 uppercase">HSE LSR</p>
              <p class="text-sm font-extrabold text-slate-800">${displayLsr}</p>
            </div>
            <div class="bg-white rounded-xl py-2 px-1.5 border border-[#E4EFE6]">
              <p class="text-[10px] font-bold text-slate-400 uppercase">ADNOC</p>
              <p class="text-sm font-extrabold text-slate-800">${displayAdnoc}</p>
            </div>
            <div class="bg-white rounded-xl py-2 px-1.5 border border-[#E4EFE6]">
              <p class="text-[10px] font-bold text-slate-400 uppercase">Today</p>
              <p class="text-sm font-extrabold text-[#006A45]">${dailyUsed}/${dailyLimit}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- My Checklist Breakdown (Personal Only) -->
      <div class="bg-white rounded-3xl p-5 border border-[#D5E4D8] shadow-sm space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-extrabold text-slate-900 font-title">${escapeHtml(breakdownHeading)}</h3>
          <span class="text-[11px] font-bold text-[#006A45] font-mono">${displayCompleted} total</span>
        </div>
        <div class="space-y-2">
          ${myBreakdownHtml}
        </div>
      </div>

      <!-- Editable Auto-Fill Details -->
      <div class="bg-white rounded-3xl p-5 border border-[#D5E4D8] shadow-sm space-y-3.5">
        <h3 class="text-sm font-extrabold text-slate-900 font-title">Inspection Auto-Fill Details</h3>
        <form id="profileEditForm" class="space-y-3">
          <div>
            <label for="edit_profile_name" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Full Name *</label>
            <input type="text" id="edit_profile_name" required value="${escapeHtml(currentUser?.name || "")}"
              class="w-full min-h-[48px] px-3.5 py-2.5 border-2 border-[#D5E4D8] rounded-xl bg-[#F6FBF4]/50 focus:bg-white focus:border-[#006A45] outline-none text-sm font-semibold text-slate-800">
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="edit_profile_role" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Role / KPI Tier *</label>
              <select id="edit_profile_role" required
                class="w-full min-h-[48px] px-3.5 py-2.5 border-2 border-[#D5E4D8] rounded-xl bg-[#F6FBF4]/50 focus:bg-white focus:border-[#006A45] outline-none text-sm font-semibold text-slate-800">
                ${roleOptions}
              </select>
            </div>
            <div>
              <label for="edit_profile_contact" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contact *</label>
              <input type="tel" id="edit_profile_contact" required value="${escapeHtml(currentUser?.contact || "")}"
                class="w-full min-h-[48px] px-3.5 py-2.5 border-2 border-[#D5E4D8] rounded-xl bg-[#F6FBF4]/50 focus:bg-white focus:border-[#006A45] outline-none text-sm font-semibold text-slate-800">
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="edit_profile_company" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Company *</label>
              <select id="edit_profile_company" required
                class="w-full min-h-[48px] px-3.5 py-2.5 border-2 border-[#D5E4D8] rounded-xl bg-[#F6FBF4]/50 focus:bg-white focus:border-[#006A45] outline-none text-sm font-semibold text-slate-800">
                ${companyOptions}
              </select>
            </div>
            <div>
              <label for="edit_profile_location" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Assigned Location *</label>
              <select id="edit_profile_location" required
                class="w-full min-h-[48px] px-3.5 py-2.5 border-2 border-[#D5E4D8] rounded-xl bg-[#F6FBF4]/50 focus:bg-white focus:border-[#006A45] outline-none text-sm font-semibold text-slate-800">
                ${locationOptions}
              </select>
            </div>
          </div>
          <button type="submit" id="saveProfileEditBtn"
            class="w-full min-h-[50px] bg-[#006A45] hover:bg-[#005537] text-white font-extrabold rounded-2xl text-sm shadow-md transition-all active:scale-[0.98]">
            Save Auto-Fill Profile
          </button>
        </form>
      </div>

      <!-- Quick Support / Install / Logout -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button type="button" id="profileSupportActionBtn"
          class="min-h-[50px] px-4 bg-white border-2 border-[#D5E4D8] hover:border-[#006A45] rounded-2xl text-sm font-extrabold text-slate-700 flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
          <span>WhatsApp Support (+971 50 286 1769)</span>
        </button>
        ${
          canInstallPwa
            ? `<button type="button" id="profileInstallPwaBtn"
                class="min-h-[50px] px-4 bg-[#E1F7EC] border-2 border-[#2EAD79] rounded-2xl text-sm font-extrabold text-[#006A45] flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
                <span>Install Zero Harm App</span>
              </button>`
            : ""
        }
        <button type="button" id="profileLogoutActionBtn"
          class="min-h-[50px] px-4 bg-rose-50 border-2 border-rose-200 hover:bg-rose-100 rounded-2xl text-sm font-extrabold text-rose-700 flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${canInstallPwa ? "sm:col-span-2" : ""}">
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  `;

  containerEl.querySelectorAll("[data-kpi-email]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onSelectUser?.(btn.dataset.kpiEmail);
    });
  });

  containerEl.querySelector("#profileEditForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = containerEl.querySelector("#saveProfileEditBtn");
    const profile = {
      name: containerEl.querySelector("#edit_profile_name")?.value.trim() || "",
      role: containerEl.querySelector("#edit_profile_role")?.value.trim() || "",
      company: containerEl.querySelector("#edit_profile_company")?.value.trim() || "",
      location: containerEl.querySelector("#edit_profile_location")?.value.trim() || "",
      contact: containerEl.querySelector("#edit_profile_contact")?.value.trim() || "",
    };
    if (btn) {
      btn.disabled = true;
      btn.innerText = "Saving...";
    }
    try {
      await onSaveProfile?.(profile);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerText = "Save Auto-Fill Profile";
      }
    }
  });

  containerEl.querySelectorAll("[data-kpi-period]").forEach((btn) => {
    btn.addEventListener("click", () => onPeriodChange?.(btn.dataset.kpiPeriod));
  });
  containerEl.querySelectorAll("[data-kpi-refresh]").forEach((btn) => {
    btn.addEventListener("click", () => onRefresh?.());
  });
  containerEl.querySelector("#profileSupportActionBtn")?.addEventListener("click", () => onSupport?.());
  containerEl.querySelector("#profileInstallPwaBtn")?.addEventListener("click", () => onInstallPwa?.());
  containerEl.querySelector("#profileLogoutActionBtn")?.addEventListener("click", () => onLogout?.());
}
