import { GATEWAY_ENDPOINT } from "./config.js";
import { showStatusModal, showToast } from "./ui.js";

const SYNC_QUEUE_KEY = "zh_sync_queue_v1";
const DASH_LOCAL_CACHE_KEY = "zh_dash_cache_v1";
let syncInProgress = false;

function readVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

export function buildSubmissionPayload(formConfig, pads, inspectorEmail = "") {
  const metadata = {
    date: readVal("meta_date"),
    contractor: readVal("meta_contractor"),
    location: readVal("meta_location"),
    specificLocation: readVal("meta_specificLocation"),
    conductedBy: readVal("meta_conductedBy"),
    inspectorEmail: String(inspectorEmail || "").trim().toLowerCase(),
  };

  if (formConfig.requiresVehicleDetails) {
    metadata.driverName = readVal("meta_driverName");
    metadata.vehicleReg = readVal("meta_vehicleReg").toUpperCase();
    metadata.kilometer = readVal("meta_kilometer");
  }

  if (formConfig.requiresPtwDetails) {
    metadata.reportNo = readVal("meta_reportNo");
    metadata.permitNo = readVal("meta_permitNo");
    metadata.permitType = readVal("meta_permitType");
    metadata.designation = readVal("meta_designation");
    metadata.workDesc = readVal("meta_workDesc");
    metadata.paName = readVal("meta_paName");
    metadata.aaName = readVal("meta_aaName");
    metadata.piName = readVal("meta_piName");
    metadata.jpName = readVal("meta_jpName");
    metadata.subcontractor = readVal("meta_subcontractor");
    metadata.inspector2Name = readVal("meta_inspector2Name");
    metadata.inspector2Designation = readVal("meta_inspector2Designation");
  }

  if (formConfig.portal === "adnoc") {
    const checklist = [];
    const allRefs = [];
    const certificateNumbers = {};
    let qIndex = 0;

    formConfig.categories.forEach((cat) => {
      if (cat.certificateNeeded) {
        const certVal = readVal(`cert_${cat.id}`);
        if (certVal) certificateNumbers[cat.id] = certVal;
      }
      (cat.items || []).forEach((item) => {
        qIndex++;
        const checked = document.querySelector(`input[name="q_${qIndex}"]:checked`);
        const noteInput = document.querySelector(`input[name="note_${qIndex}"]`);
        allRefs.push(item.ref);
        checklist.push({
          ref: item.ref,
          answer: checked ? checked.value : "N/A",
          comments: noteInput ? noteInput.value.trim() : "",
        });
      });
    });

    const addComments = readVal("adnoc_additional_comments");
    const sigUrl = pads.inspector.toDataURL();
    const contractorLoc = readVal("adnoc_contractorLocation") || metadata.specificLocation || metadata.location;
    const adnocPayload = {
      completedByName: metadata.conductedBy,
      dateCheck: metadata.date,
      groupCompany: metadata.contractor,
      contractorLocation: contractorLoc,
      locationOfCheck: metadata.location,
      checklist,
      additionalComments: addComments,
      signatureData: sigUrl,
    };

    if (formConfig.key === "adnoc_ptw") {
      adnocPayload.permitNumberType = readVal("adnoc_permitNumberType");
      adnocPayload.certificateNumbers = certificateNumbers;
      adnocPayload.signature = sigUrl;
    } else if (formConfig.key === "adnoc_jsa") {
      adnocPayload.timeCheck = readVal("adnoc_timeCheck");
      adnocPayload.jsaRefNumber = readVal("adnoc_jsaRefNumber");
    } else if (formConfig.key === "adnoc_simop") {
      adnocPayload.timeCheck = readVal("adnoc_timeCheck");
      adnocPayload.refDocNum = readVal("adnoc_refDocNum");
    }

    if (formConfig.payloadMode === "checklist_with_refs") {
      adnocPayload.allRefs = allRefs;
    }

    return {
      formType: formConfig.key,
      adnocGasUrl: formConfig.gasUrl,
      adnocPayload,
      metadata: { ...metadata, formTitle: formConfig.title },
    };
  }

  const answers = {};
  const checkedRadios = document.querySelectorAll('#questionsContainer input[type="radio"]:checked');
  checkedRadios.forEach((input) => {
    const qId = input.name.split("_")[1];
    const noteInput = document.querySelector(`input[name="note_${qId}"]`);
    const entry = {
      status: input.value,
      notes: noteInput ? noteInput.value : "",
    };
    if (formConfig.includeQuestionTextInAnswer) {
      const card = document.getElementById(`q_card_${qId}`);
      entry.question = card?.dataset?.questionText || "";
    }
    answers[qId] = entry;
  });

  document.querySelectorAll("#questionsContainer textarea").forEach((ta) => {
    answers[ta.name] = ta.value.trim();
  });

  const payload = {
    formType: formConfig.key,
    metadata: { ...metadata, formTitle: formConfig.title },
    answers,
    signatureData: pads.inspector.toDataURL(),
  };

  if (formConfig.portal === "hse") {
    payload.inspector2SignatureData =
      formConfig.optionalInspector2Sig && pads.sigState.hasInspector2Signature
        ? pads.inspector2.toDataURL()
        : null;
  } else {
    payload.driverSignatureData = formConfig.requiresDriverSig ? pads.driver.toDataURL() : null;
  }

  return payload;
}

function readSyncQueue() {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeSyncQueue(queue) {
  try {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota warning
  }
}

function addOptimisticLocalEntry(portal, payload, localId) {
  try {
    const meta = payload.metadata || {};
    const answers = payload.answers || payload.adnocPayload?.checklist || {};
    let noCount = 0;
    if (Array.isArray(answers)) {
      noCount = answers.filter((a) => String(a?.answer || "").toLowerCase() === "no").length;
    } else {
      Object.values(answers).forEach((v) => {
        if (v && typeof v === "object" && String(v.status || "").toLowerCase() === "no") noCount++;
      });
    }

    const optimisticLog = {
      localId,
      pendingSync: true,
      timestamp: new Date().toISOString(),
      portal: portal || "meram",
      formType: payload.formType,
      title: meta.formTitle || payload.formType,
      date: meta.date || new Date().toISOString().slice(0, 10),
      contractor: meta.contractor || "",
      location: meta.location || "",
      specificLocation: meta.specificLocation || "",
      inspectorEmail: meta.inspectorEmail || "",
      inspectorName: meta.conductedBy || "",
      pdfUrl: "",
      noCount,
    };

    const raw = localStorage.getItem(DASH_LOCAL_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : { ts: Date.now(), data: { status: "success", logs: [], teamKpi: [], dailyUsed: 0, dailyLimit: 30 } };
    const data = parsed.data || { status: "success", logs: [], teamKpi: [], dailyUsed: 0, dailyLimit: 30 };

    data.logs = [optimisticLog, ...(Array.isArray(data.logs) ? data.logs : [])];
    data.dailyUsed = Number(data.dailyUsed || 0) + 1;

    if (Array.isArray(data.teamKpi)) {
      const emailLower = String(meta.inspectorEmail || "").toLowerCase();
      const nameLower = String(meta.conductedBy || "").trim().toLowerCase();
      const user = data.teamKpi.find(
        (u) => (emailLower && u.email?.toLowerCase() === emailLower) || (nameLower && u.name?.toLowerCase() === nameLower)
      );
      if (user) {
        if (portal === "hse") user.lsr = Number(user.lsr || 0) + 1;
        else if (portal === "adnoc") user.adnoc = Number(user.adnoc || 0) + 1;
        else user.meram = Number(user.meram || 0) + 1;
        user.completed = Number(user.meram || 0) + Number(user.lsr || 0) + Number(user.adnoc || 0);
      }
    }

    localStorage.setItem(DASH_LOCAL_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Non-fatal
  }
}

function resolveOptimisticLocalEntry(localId, pdfUrl) {
  try {
    const raw = localStorage.getItem(DASH_LOCAL_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const logs = parsed?.data?.logs;
    if (!Array.isArray(logs)) return;
    const target = logs.find((l) => l.localId === localId);
    if (target) {
      target.pendingSync = false;
      if (pdfUrl) target.pdfUrl = pdfUrl;
      localStorage.setItem(DASH_LOCAL_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: parsed.data }));
    }
  } catch {
    // Non-fatal
  }
}

export async function processSyncQueue({ onSyncComplete } = {}) {
  if (syncInProgress || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  const queue = readSyncQueue();
  if (queue.length === 0) return;

  syncInProgress = true;
  try {
    while (true) {
      const currentQueue = readSyncQueue();
      if (currentQueue.length === 0) break;

      const job = currentQueue[0];
      try {
        const endpoint = `${GATEWAY_ENDPOINT}?portal=${encodeURIComponent(job.portal)}`;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(job.payload),
        });
        const result = await response.json().catch(() => null);

        if (response.status === 429 && result && result.limitReached) {
          currentQueue.shift();
          writeSyncQueue(currentQueue);
          showStatusModal({
            title: "Daily Limit Reached",
            message: result.message || "Maximum daily limit of 30 checklists has been reached.",
          });
          continue;
        }

        if (response.ok && result && result.status === "success") {
          currentQueue.shift();
          writeSyncQueue(currentQueue);
          resolveOptimisticLocalEntry(job.localId, result.pdfUrl || "");
          showToast("Synced & PDF ready!", "success");
          onSyncComplete?.(result);
        } else {
          // Keep in queue for next retry unless server rejected payload
          if (response.status >= 400 && response.status < 500 && response.status !== 429) {
            currentQueue.shift();
            writeSyncQueue(currentQueue);
            showToast(result?.message || "Sync rejected by server.", "error");
          } else {
            break;
          }
        }
      } catch {
        // Offline or network error: keep safely in queue for next online event
        break;
      }
    }
  } finally {
    syncInProgress = false;
  }
}

export function submitToGateway({ portal, payload, onSuccessReset, onSyncComplete }) {
  const localId = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  // 1. Instant local optimistic update + persistent outbox
  addOptimisticLocalEntry(portal, payload, localId);
  const queue = readSyncQueue();
  queue.push({ localId, portal, payload, createdAt: Date.now() });
  writeSyncQueue(queue);

  // 2. Immediate UI feedback & reset (0ms wait)
  showToast("Saved locally! Syncing in background...", "info");
  onSuccessReset?.();

  // 3. Non-blocking background sync
  setTimeout(() => {
    processSyncQueue({ onSyncComplete });
  }, 50);
}
