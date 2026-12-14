export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  // Keep max 3 toasts stacked so mobile screen stays clean
  while (container.children.length >= 3) {
    container.firstElementChild.remove();
  }

  const toast = document.createElement("div");
  toast.setAttribute("role", "alert");
  toast.className =
    "relative overflow-hidden flex items-center gap-3 p-3.5 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.14)] border bg-white/95 backdrop-blur-md text-[13px] font-semibold transition-all duration-300 transform translate-y-4 opacity-0 pointer-events-auto w-full select-none";

  const themes = {
    success: {
      border: "border-emerald-200",
      title: "Success",
      titleCls: "text-emerald-700",
      dotCls: "bg-emerald-500",
      barCls: "bg-emerald-500",
    },
    error: {
      border: "border-rose-200",
      title: "Action Required",
      titleCls: "text-rose-700",
      dotCls: "bg-rose-500",
      barCls: "bg-rose-500",
    },
    warning: {
      border: "border-amber-200",
      title: "Attention",
      titleCls: "text-amber-700",
      dotCls: "bg-amber-500",
      barCls: "bg-amber-500",
    },
    info: {
      border: "border-fresh-200",
      title: "Zero Harm",
      titleCls: "text-fresh-700",
      dotCls: "bg-fresh-500",
      barCls: "bg-fresh-500",
    },
  };

  const t = themes[type] || themes.info;
  toast.classList.add(t.border);
  toast.innerHTML = `
    <div class="relative w-9 h-9 rounded-full bg-fresh-50 border border-fresh-200 p-0.5 flex-shrink-0 flex items-center justify-center">
      <img src="/icon.png" alt="" class="w-full h-full object-contain rounded-full">
      <span class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ${t.dotCls} border-2 border-white"></span>
    </div>
    <div class="flex-1 min-w-0">
      <p class="text-[11px] font-extrabold uppercase tracking-wider ${t.titleCls} leading-none mb-0.5">${t.title}</p>
      <p class="text-slate-700 text-[13px] font-semibold leading-snug break-words">${escapeHtml(message)}</p>
    </div>
    <button type="button" class="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors flex-shrink-0 focus:outline-none" aria-label="Dismiss notification">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
    <div class="toast-progress absolute bottom-0 left-0 h-0.5 ${t.barCls} w-full transition-all duration-[3200ms] ease-linear"></div>
  `;

  toast.querySelector("button").addEventListener("click", () => toast.remove());
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove("translate-y-4", "opacity-0");
    const bar = toast.querySelector(".toast-progress");
    if (bar) {
      requestAnimationFrame(() => {
        bar.style.width = "0%";
      });
    }
  });

  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-2", "scale-95");
    setTimeout(() => toast.remove(), 280);
  }, 3200);
}

export function showProfileModal(user) {
  const existing = document.getElementById("profileInfoModal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "profileInfoModal";
  modal.className =
    "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const row = (label, val) => `
    <div class="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0 gap-3">
      <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">${escapeHtml(label)}</span>
      <span class="text-sm font-bold text-slate-800 text-right truncate">${escapeHtml(val || "-")}</span>
    </div>
  `;

  modal.innerHTML = `
    <div class="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-sm animate-fade-scale-in border border-fresh-100">
      <div class="flex items-center gap-3 pb-4 mb-3 border-b border-fresh-100">
        <div class="w-12 h-12 rounded-full bg-fresh-50 border-2 border-fresh-200 p-0.5 flex-shrink-0 overflow-hidden">
          <img src="/icon.png" alt="Zero Harm" class="w-full h-full object-contain rounded-full">
        </div>
        <div class="min-w-0">
          <h3 class="text-base font-extrabold text-fresh-900 font-title truncate">${escapeHtml(user?.name || "Inspector")}</h3>
          <p class="text-xs font-bold text-fresh-600 truncate">${escapeHtml(user?.role || "HSE Team")}</p>
        </div>
      </div>
      <div class="mb-5">
        ${row("Email", user?.email)}
        ${row("Company", user?.company)}
        ${row("Location", user?.location)}
        ${row("Contact", user?.contact)}
      </div>
      <button type="button" id="closeProfileModalBtn"
        class="w-full min-h-[50px] bg-fresh-600 hover:bg-fresh-700 text-white font-bold rounded-2xl transition-all active:scale-95">
        Close
      </button>
    </div>
  `;

  modal.querySelector("#closeProfileModalBtn").addEventListener("click", () => modal.remove());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });
  document.body.appendChild(modal);
}

export function showSupportModal(user = null) {
  const existing = document.getElementById("supportInfoModal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "supportInfoModal";
  modal.className =
    "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const userDetails = user
    ? `\nName: ${user.name || "-"}\nEmail: ${user.email || "-"}\nCompany: ${user.company || "-"}`
    : "";
  const waText = encodeURIComponent(
    `Hello MERAM Zero Harm Support,\nI need assistance with the Zero Harm Digital Inspection App (v1.0).${userDetails}`
  );
  const waUrl = `https://wa.me/971502861769?text=${waText}`;

  modal.innerHTML = `
    <div class="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-sm animate-fade-scale-in border border-fresh-100">
      <div class="flex items-center gap-3 pb-4 mb-4 border-b border-fresh-100">
        <div class="w-11 h-11 rounded-full bg-fresh-50 border border-fresh-200 p-0.5 flex-shrink-0 overflow-hidden">
          <img src="/icon.png" alt="Zero Harm" class="w-full h-full object-contain rounded-full">
        </div>
        <div>
          <h3 class="text-base font-extrabold text-fresh-900 font-title">MERAM Zero Harm Support</h3>
          <p class="text-xs font-semibold text-slate-500">Digital HSE &amp; Site Inspection &bull; v1.0</p>
        </div>
      </div>
      <div class="space-y-2 text-xs font-medium text-slate-600 leading-relaxed mb-5">
        <p><strong class="text-slate-800">1. Auto-Fill:</strong> Company, Location, and Inspector Name are pre-filled from your account profile.</p>
        <p><strong class="text-slate-800">2. Fast Navigation:</strong> Tap <em>Next Empty</em> in the progress bar to jump to any missing field.</p>
        <p><strong class="text-slate-800">3. Access &amp; Technical Help:</strong> Contact our support team directly via WhatsApp below.</p>
      </div>
      <div class="space-y-2.5">
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer"
          class="w-full min-h-[52px] bg-[#25D366] hover:bg-[#1EBE5D] text-white font-extrabold rounded-2xl shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-95">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.438-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.328-1.766-.656-3.094-1.344-5.109-4.469-5.266-4.672-.156-.203-1.266-1.688-1.266-3.219 0-1.531.797-2.281 1.078-2.594.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.516-.156.172-.328.391-.469.531-.156.156-.328.328-.141.656.188.328.828 1.359 1.781 2.203 1.219 1.094 2.25 1.438 2.578 1.594.328.156.516.125.703-.094.188-.219.813-.938 1.031-1.266.219-.328.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z"/>
          </svg>
          <span>Chat Support (+971 50 286 1769)</span>
        </a>
        <button type="button" id="closeSupportModalBtn"
          class="w-full min-h-[48px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95">
          Close
        </button>
      </div>
    </div>
  `;

  modal.querySelector("#closeSupportModalBtn").addEventListener("click", () => modal.remove());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });
  document.body.appendChild(modal);
}

export function highlightElement(selector, isName = false) {
  let element = isName
    ? document.querySelector(`[name="${selector}"]`)
    : document.getElementById(selector);

  if (!element) {
    element = document.getElementById(`q_card_${selector}`);
  }
  if (!element) return;

  if (["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)) {
    element.focus({ preventScroll: true });
  }

  const cardToScroll = element.closest(".form-card") || element;
  cardToScroll.scrollIntoView({ behavior: "smooth", block: "center" });
  cardToScroll.classList.add(
    "animate-pulse-highlight",
    "ring-1",
    "ring-rose-500",
    "border-rose-300",
    "bg-rose-50/30"
  );

  setTimeout(() => {
    cardToScroll.classList.remove("animate-pulse-highlight");
  }, 2500);
}

export function showValidationModal(errors) {
  const existing = document.getElementById("validationErrorsModal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "validationErrorsModal";
  modal.className =
    "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm px-4 animate-fade-in";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "validationModalTitle");

  const errorItems = errors
    .map(
      (err, idx) => `
      <button type="button" data-err-idx="${idx}"
        class="validation-jump-btn w-full text-left flex items-start p-3.5 rounded-xl bg-rose-50/60 hover:bg-rose-100/70 border-2 border-transparent hover:border-rose-200 transition-all text-[14px] group focus:outline-none focus:ring-4 focus:ring-rose-500/30 mb-2">
        <span class="text-rose-500 mr-3 mt-0.5 flex-shrink-0" aria-hidden="true">!</span>
        <div class="flex-1">
          <p class="font-bold text-slate-900 group-hover:text-rose-950">${escapeHtml(err.field)}</p>
          <p class="text-slate-600 text-[13px] font-medium leading-tight mt-0.5">${escapeHtml(err.msg)}</p>
        </div>
        <span class="text-rose-500 group-hover:text-rose-700 text-xs font-extrabold self-center ml-2">Fix &rarr;</span>
      </button>
    `
    )
    .join("");

  modal.innerHTML = `
    <div class="bg-white rounded-3xl shadow-2xl p-6 md:p-7 w-full max-w-sm animate-fade-scale-in border border-slate-100 flex flex-col max-h-[85vh]">
      <div class="text-center mb-4 border-b border-slate-100 pb-4">
        <div class="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-rose-100 mb-3" aria-hidden="true">
          <svg class="h-7 w-7 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 id="validationModalTitle" class="text-xl font-bold text-slate-900 font-title">Missing Form Inputs</h3>
        <p class="text-slate-500 text-sm font-medium mt-1">
          Complete the remaining <span class="font-bold text-rose-600">${errors.length}</span> required item(s).
        </p>
      </div>
      <div class="flex-1 overflow-y-auto my-1 pr-1 scrollbar-thin">${errorItems}</div>
      <button type="button" id="closeValidationBtn"
        class="w-full min-h-[52px] bg-fresh-900 hover:bg-fresh-700 text-white font-bold py-3 rounded-xl focus:ring-4 focus:ring-fresh-500/40 outline-none transition-all shadow-sm mt-4">
        Go Back
      </button>
    </div>
  `;

  modal.querySelector("#closeValidationBtn").addEventListener("click", () => modal.remove());
  modal.querySelectorAll(".validation-jump-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const err = errors[Number(btn.dataset.errIdx)];
      modal.remove();
      if (err) highlightElement(err.id, err.isName);
    });
  });

  document.body.appendChild(modal);
}

export function showStatusModal({ title, message, pdfUrl = null, pdfDownloadUrl = null, onDone = null }) {
  const existing = document.getElementById("customStatusModal");
  if (existing) existing.remove();

  const isSuccess = title === "Success";
  const modal = document.createElement("div");
  modal.id = "customStatusModal";
  modal.className =
    "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm px-4 animate-fade-in";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const icon = isSuccess
    ? `<div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-fresh-100 mb-5">
         <svg class="h-10 w-10 text-fresh-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
           <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
         </svg>
       </div>`
    : `<div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-rose-100 mb-5">
         <svg class="h-10 w-10 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
           <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
         </svg>
       </div>`;

  let actionButtons = "";
  if (pdfUrl || pdfDownloadUrl) {
    let directDownload = pdfDownloadUrl;
    if (!directDownload && pdfUrl) {
      const match = pdfUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
      directDownload = match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : pdfUrl;
    }

    actionButtons = `
      <div class="space-y-2.5 mb-3">
        <a href="${escapeHtml(directDownload)}" target="_blank" rel="noopener noreferrer"
          class="flex items-center justify-center w-full min-h-[54px] bg-fresh-600 hover:bg-fresh-700 text-white font-bold py-3.5 px-4 rounded-xl focus:ring-4 focus:ring-fresh-500/40 outline-none transition-all shadow-lg shadow-fresh-600/20 text-center">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
          </svg>
          Download PDF Report
        </a>
        ${
          pdfUrl
            ? `<a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer"
                 class="flex items-center justify-center w-full min-h-[48px] bg-fresh-50 hover:bg-fresh-100 text-fresh-900 border border-fresh-200 font-bold py-3 px-4 rounded-xl outline-none transition-all text-sm text-center">
                 <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
                   <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"/>
                 </svg>
                 View PDF in Google Drive
               </a>`
            : ""
        }
      </div>
    `;
  }

  modal.innerHTML = `
    <div class="bg-white rounded-3xl shadow-2xl p-6 md:p-8 w-full max-w-md animate-fade-scale-in border border-slate-100">
      ${icon}
      <h3 class="text-xl font-bold text-center ${isSuccess ? "text-fresh-900" : "text-rose-900"} font-title mb-2">${escapeHtml(title)}</h3>
      <p class="text-slate-600 text-center text-[15px] mb-6 font-medium">${escapeHtml(message)}</p>
      ${actionButtons}
      <button type="button" id="closeStatusModalBtn"
        class="w-full min-h-[54px] ${isSuccess ? "bg-slate-900 hover:bg-slate-800" : "bg-rose-600 hover:bg-rose-700"} text-white font-bold py-3.5 rounded-xl outline-none transition-all shadow-sm">
        ${isSuccess ? "Return to Checklist Menu" : "Close"}
      </button>
    </div>
  `;

  modal.querySelector("#closeStatusModalBtn").addEventListener("click", () => {
    modal.remove();
    if (typeof onDone === "function") onDone();
  });

  document.body.appendChild(modal);
}

export function showConnectionErrorModal(message, onRetry) {
  const existing = document.getElementById("connectionErrorModal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "connectionErrorModal";
  modal.className =
    "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm px-4 animate-fade-in";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  modal.innerHTML = `
    <div class="bg-white rounded-3xl shadow-2xl p-6 md:p-8 w-full max-w-md animate-fade-scale-in border border-slate-100">
      <div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-amber-100 mb-5">
        <svg class="h-9 w-9 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M4.93 19h14.14c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.2 16c-.77 1.33.19 3 1.73 3z"/>
        </svg>
      </div>
      <h3 class="text-xl font-bold text-center text-slate-900 font-title mb-2">Upload Interrupted</h3>
      <p class="text-slate-600 text-center text-[14px] mb-6 font-medium">${escapeHtml(message)} Your filled answers and signatures are still safely preserved.</p>
      <div class="space-y-2.5">
        <button type="button" id="retryUploadBtn"
          class="w-full min-h-[54px] bg-fresh-600 hover:bg-fresh-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-fresh-600/20">
          Retry Submission
        </button>
        <button type="button" id="cancelUploadModalBtn"
          class="w-full min-h-[48px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-all">
          Back to Form
        </button>
      </div>
    </div>
  `;

  modal.querySelector("#retryUploadBtn").addEventListener("click", () => {
    modal.remove();
    if (typeof onRetry === "function") onRetry();
  });
  modal.querySelector("#cancelUploadModalBtn").addEventListener("click", () => modal.remove());

  document.body.appendChild(modal);
}

export function createSubmittingController() {
  const modal = document.getElementById("submittingModal");
  const statusText = document.getElementById("submittingStatusText");
  const progressBar = document.getElementById("submittingProgressBar");
  let timer = null;

  return {
    start() {
      if (!modal) return;
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      let progress = 0;
      let stepIdx = 0;
      const steps = [
        { limit: 22, text: "Packaging checklist parameters..." },
        { limit: 48, text: "Encoding digital signature..." },
        { limit: 76, text: "Routing to Google Apps Script via Gateway..." },
        { limit: 92, text: "Generating PDF & logging to Google Sheets..." },
      ];
      if (progressBar) progressBar.style.width = "6%";
      if (statusText) statusText.innerText = steps[0].text;

      timer = setInterval(() => {
        if (stepIdx >= steps.length) return;
        const step = steps[stepIdx];
        if (progress < step.limit) {
          progress = Math.min(step.limit, progress + Math.floor(Math.random() * 4) + 1);
          if (progressBar) progressBar.style.width = `${progress}%`;
          if (statusText) statusText.innerText = step.text;
        } else {
          stepIdx++;
        }
      }, 110);
    },
    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
    complete() {
      this.stop();
      if (progressBar) progressBar.style.width = "100%";
      if (statusText) statusText.innerText = "Report saved successfully!";
    },
    close() {
      this.stop();
      if (!modal) return;
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    },
  };
}

export function showConfirmModal({
  title = "Confirm Action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Continue",
  cancelLabel = "Cancel",
  icon = "warning",
  tone = "warning",
} = {}) {
  const existing = document.getElementById("zhConfirmModal");
  if (existing) existing.remove();

  const isDanger = tone === "danger";
  const badgeCls = isDanger
    ? "bg-light-error-container text-light-error border-light-error/20"
    : "bg-warning-container text-warning border-warning/20";
  const confirmBtnCls = isDanger
    ? "bg-light-error hover:bg-rose-700 text-white shadow-md shadow-rose-600/20"
    : "bg-light-primary hover:bg-light-primary-container text-light-on-primary shadow-md shadow-emerald-900/15";

  return new Promise((resolve) => {
    const modal = document.createElement("div");
    modal.id = "zhConfirmModal";
    modal.className =
      "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in";
    modal.setAttribute("role", "alertdialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "zhConfirmTitle");

    modal.innerHTML = `
      <div class="bg-light-surface-container-lowest rounded-3xl shadow-2xl p-6 w-full max-w-sm border border-light-outline-variant animate-fade-scale-in">
        <div class="flex items-start gap-3.5 mb-4">
          <div class="w-12 h-12 rounded-2xl border ${badgeCls} flex items-center justify-center flex-shrink-0" aria-hidden="true">
            <span class="material-symbols-outlined text-[24px]">${escapeHtml(icon)}</span>
          </div>
          <div class="min-w-0">
            <span class="inline-block text-[10px] font-mono font-bold uppercase tracking-wider text-light-on-surface-variant mb-0.5">Zero Harm</span>
            <h3 id="zhConfirmTitle" class="text-headline-md font-headline text-light-on-surface leading-snug">${escapeHtml(title)}</h3>
          </div>
        </div>
        <p class="text-body-md text-light-on-surface-variant leading-relaxed mb-6">${escapeHtml(message)}</p>
        <div class="grid grid-cols-2 gap-2.5">
          <button type="button" id="zhConfirmCancelBtn"
            class="min-h-touch-min px-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant hover:bg-light-surface-container text-light-on-surface font-headline text-label-lg transition-all active:scale-[0.98]">
            ${escapeHtml(cancelLabel)}
          </button>
          <button type="button" id="zhConfirmOkBtn"
            class="min-h-touch-min px-4 rounded-xl ${confirmBtnCls} font-headline text-label-lg transition-all active:scale-[0.98]">
            ${escapeHtml(confirmLabel)}
          </button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      document.removeEventListener("keydown", onKey);
      modal.remove();
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === "Escape") cleanup(false);
    };

    document.addEventListener("keydown", onKey);
    modal.querySelector("#zhConfirmCancelBtn").addEventListener("click", () => cleanup(false));
    modal.querySelector("#zhConfirmOkBtn").addEventListener("click", () => cleanup(true));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) cleanup(false);
    });

    document.body.appendChild(modal);
    modal.querySelector("#zhConfirmCancelBtn")?.focus();
  });
}
