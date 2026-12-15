const QUOTA_ERROR_PATTERNS = [
  "Service invoked too many times",
  "too many scripts running simultaneously",
  "Exceeded maximum execution time",
  "Service using too much computer time",
];

function isGoogleQuotaError(text) {
  if (!text) return false;
  return QUOTA_ERROR_PATTERNS.some((pattern) => text.includes(pattern));
}

function parseNodeList(raw) {
  return String(raw || "")
    .split(",")
    .map((u) => u.trim())
    .filter((u) => u.startsWith("https://"));
}

function getPortalNodePool(env, portal) {
  if (portal === "hse") {
    const merged = [
      ...parseNodeList(env.GAS_HSE_URL),
      ...parseNodeList(env.GAS_HSE_NODES),
      ...parseNodeList(env.GAS_UNIFIED_URL),
    ];
    return [...new Set(merged)];
  }

  const merged = [
    ...parseNodeList(env.GAS_MERAM_URL),
    ...parseNodeList(env.GAS_MERAM_NODES),
    ...parseNodeList(env.GAS_UNIFIED_URL),
    ...parseNodeList(env.GAS_PRIMARY_URL),
    ...parseNodeList(env.GAS_NODES),
  ];
  return [...new Set(merged)];
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      ...extraHeaders,
    },
  });
}

async function forwardPostToGas(targetUrl, bodyText) {
  const response = await fetch(targetUrl, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: bodyText,
  });
  const text = await response.text();
  return { ok: response.ok, status: response.status, text };
}

function resolvePortal(url, payload) {
  const queryPortal = (url.searchParams.get("portal") || "").toLowerCase();
  if (queryPortal === "meram" || queryPortal === "hse" || queryPortal === "adnoc") return queryPortal;

  const hseFormTypes = new Set([
    "confined_space",
    "lifting",
    "ptw_jsa_fra",
    "protection_h2s",
    "gas_cylinders",
    "blasting_painting",
    "welding",
    "ptw",
    "land_transportation",
    "ionizing_radiation",
    "wah_lsr",
  ]);
  if (payload && hseFormTypes.has(payload.formType)) return "hse";
  return "meram";
}

const DEFAULT_DAILY_LIMIT = 100;

function getDubaiDateKey() {
  return new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10);
}

function getDailyLimit(env) {
  if (env.DAILY_CHECKLIST_LIMIT === undefined || env.DAILY_CHECKLIST_LIMIT === "") {
    return DEFAULT_DAILY_LIMIT;
  }
  const parsed = Number(env.DAILY_CHECKLIST_LIMIT);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_DAILY_LIMIT;
}

async function getEdgeDailyCount() {
  try {
    const key = new Request(`https://zero-harm-guard.local/daily/${getDubaiDateKey()}`);
    const cached = await caches.default.match(key);
    if (!cached) return 0;
    const data = await cached.json();
    return Number(data?.count || 0);
  } catch {
    return 0;
  }
}

async function incrementEdgeDailyCount(currentCount) {
  try {
    const key = new Request(`https://zero-harm-guard.local/daily/${getDubaiDateKey()}`);
    const res = new Response(JSON.stringify({ count: currentCount + 1 }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=86400",
      },
    });
    await caches.default.put(key, res);
  } catch {
    // Cache write failure should not block valid submissions
  }
}

async function handleApiHealth(env) {
  const meramPool = getPortalNodePool(env, "meram");
  const hsePool = getPortalNodePool(env, "hse");
  const dailyLimit = getDailyLimit(env);
  const edgeUsedToday = await getEdgeDailyCount();
  return jsonResponse({
    status: "ok",
    service: "Zero Harm Digital Inspection Gateway",
    dailyLimit,
    edgeUsedToday,
    portals: {
      meram: { configured: meramPool.length > 0, nodes: meramPool.length },
      hse: { configured: hsePool.length > 0, nodes: hsePool.length },
    },
  });
}

async function forwardGetToGas(targetUrl, queryString) {
  const sep = targetUrl.includes("?") ? "&" : "?";
  const response = await fetch(`${targetUrl}${sep}${queryString}`, {
    method: "GET",
    redirect: "follow",
  });
  const text = await response.text();
  return { ok: response.ok, status: response.status, text };
}

async function purgeDashboardEdgeCache() {
  try {
    await caches.default.delete(new Request("https://zero-harm-guard.local/dashboard/latest"));
  } catch {
    // Ignore cache delete failure
  }
}

async function handleGetDashboard(url, env) {
  const force = url.searchParams.get("force") === "1";
  const cacheKey = new Request("https://zero-harm-guard.local/dashboard/latest");

  if (!force) {
    try {
      const cached = await caches.default.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Cache miss fallback
    }
  }

  const nodePool = getPortalNodePool(env, "meram");
  if (nodePool.length === 0) {
    return jsonResponse(
      { status: "error", message: "GAS_MERAM_URL has not been configured on Cloudflare Workers." },
      503
    );
  }

  const qs = force ? "action=getDashboard&force=1" : "action=getDashboard";
  let lastQuotaExceeded = false;
  let lastError = "Failed to load dashboard from Google Apps Script.";

  for (const nodeUrl of nodePool) {
    try {
      const result = await forwardGetToGas(nodeUrl, qs);
      if (isGoogleQuotaError(result.text)) {
        lastQuotaExceeded = true;
        lastError = "Google Apps Script temporary quota limit reached. Please retry shortly.";
        continue;
      }
      const parsed = JSON.parse(result.text);

      // Merge Mirroring KPI (ADNOC Audit logs) if GAS_ADNOC_MIRROR_URL is configured (supports comma-separated failover pool)
      const mirrorPool = parseNodeList(env.GAS_ADNOC_MIRROR_URL);
      if (result.ok && parsed && parsed.status === "success" && mirrorPool.length > 0) {
        for (const mirrorUrl of mirrorPool) {
          try {
            const mirrorRes = await forwardGetToGas(mirrorUrl, force ? "action=getAdnocMirror&force=1" : "action=getAdnocMirror");
            if (isGoogleQuotaError(mirrorRes.text)) continue;
            const mirrorJson = JSON.parse(mirrorRes.text);
            if (mirrorRes.ok && mirrorJson && mirrorJson.status === "success" && Array.isArray(mirrorJson.logs)) {
              const combinedLogs = [...(parsed.logs || []), ...mirrorJson.logs].sort((a, b) =>
                String(b.date || b.timestamp || "").localeCompare(String(a.date || a.timestamp || ""))
              );
              parsed.logs = combinedLogs;
              parsed.adnocMirrorCounts = mirrorJson.countsByTab || {};
              parsed.adnocMirrorStats = {
                currentMonth: mirrorJson.currentMonth || "",
                allTimeByInspector: mirrorJson.allTimeByInspector || {},
                thisMonthByInspector: mirrorJson.thisMonthByInspector || {},
              };

              if (Array.isArray(parsed.teamKpi) && parsed.weekRange) {
                const startStr = parsed.weekRange.startStr || "";
                const endStr = parsed.weekRange.endStr || "";
                mirrorJson.logs.forEach((log) => {
                  if (log.date && log.date >= startStr && log.date <= endStr && log.inspectorName) {
                    const targetName = log.inspectorName.toLowerCase();
                    const user = parsed.teamKpi.find((u) => u.name && u.name.toLowerCase() === targetName);
                    if (user) {
                      user.adnoc = Number(user.adnoc || 0) + 1;
                      user.completed = Number(user.meram || 0) + Number(user.lsr || 0) + user.adnoc;
                    }
                  }
                });
              }
              break;
            }
          } catch {
            // Try next mirror node or keep primary MERAM/HSE dashboard working
          }
        }
      }

      const response = new Response(JSON.stringify(parsed), {
        status: result.ok ? 200 : 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=120",
        },
      });
      if (result.ok && parsed && parsed.status === "success") {
        try {
          await caches.default.put(cacheKey, response.clone());
        } catch {
          // Ignore edge cache put failure
        }
      }
      return response;
    } catch (err) {
      lastError = err && err.message ? err.message : "Network error contacting GAS backend.";
    }
  }

  return jsonResponse(
    { status: "error", quotaExceeded: lastQuotaExceeded, message: lastError },
    lastQuotaExceeded ? 429 : 502
  );
}

async function handleApiGateway(request, env) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (method === "GET") {
    if (url.searchParams.get("action") === "getDashboard") {
      return handleGetDashboard(url, env);
    }
    return handleApiHealth(env);
  }

  if (method !== "POST") {
    return jsonResponse({ status: "error", message: "Method not allowed." }, 405);
  }

  let bodyText = "";
  let parsedPayload = null;
  try {
    bodyText = await request.text();
    parsedPayload = JSON.parse(bodyText);
  } catch {
    return jsonResponse({ status: "error", message: "Invalid JSON payload." }, 400);
  }

  const action = String(parsedPayload?.action || "").trim();
  const isNonSubmissionAction =
    action === "login" ||
    action === "completeProfile" ||
    action === "updateProfile" ||
    action === "getDashboard";
  const isAdnocDirect =
    !isNonSubmissionAction &&
    typeof parsedPayload?.adnocGasUrl === "string" &&
    parsedPayload?.adnocPayload;

  if (!parsedPayload || (!isNonSubmissionAction && !isAdnocDirect && (!parsedPayload.formType || !parsedPayload.metadata || !parsedPayload.answers))) {
    return jsonResponse(
      { status: "error", message: "Payload must include formType, metadata, and answers." },
      400
    );
  }

  const dailyLimit = getDailyLimit(env);
  const currentDailyCount = await getEdgeDailyCount();
  if (!isNonSubmissionAction && dailyLimit > 0 && currentDailyCount >= dailyLimit) {
    return jsonResponse(
      {
        status: "error",
        limitReached: true,
        message: `Daily limit reached: maximum ${dailyLimit} checklists per day. Please try again tomorrow.`,
      },
      429
    );
  }

  if (isAdnocDirect) {
    const targetUrl = parsedPayload.adnocGasUrl.trim();
    if (!targetUrl.startsWith("https://script.google.com/macros/s/")) {
      return jsonResponse(
        { status: "error", message: "GAS Web App URL for this ADNOC Audit form is not configured yet." },
        503
      );
    }
    try {
      const result = await forwardPostToGas(targetUrl, JSON.stringify(parsedPayload.adnocPayload));
      const gasJson = JSON.parse(result.text);
      const ok = result.ok && (gasJson?.status === "success" || gasJson?.success === true);
      if (ok) {
        await incrementEdgeDailyCount(currentDailyCount);
      }
      return jsonResponse(
        {
          status: ok ? "success" : "error",
          message: gasJson?.message || (ok ? "ADNOC Audit saved!" : "ADNOC backend error."),
          pdfUrl: gasJson?.pdfUrl || "",
          auditNumber: gasJson?.auditNumber || "",
        },
        result.ok ? 200 : 502
      );
    } catch (err) {
      return jsonResponse(
        { status: "error", message: err?.message || "Failed to reach ADNOC GAS backend." },
        502
      );
    }
  }

  const portal = isNonSubmissionAction ? "meram" : resolvePortal(url, parsedPayload);
  const nodePool = getPortalNodePool(env, portal);

  if (nodePool.length === 0) {
    const varName = portal === "hse" ? "GAS_HSE_URL" : "GAS_MERAM_URL";
    return jsonResponse(
      { status: "error", message: `${varName} has not been configured on Cloudflare Workers.` },
      503
    );
  }

  let lastQuotaExceeded = false;
  let lastError = "Failed to reach Google Apps Script backend.";

  for (const nodeUrl of nodePool) {
    try {
      const result = await forwardPostToGas(nodeUrl, bodyText);
      if (isGoogleQuotaError(result.text)) {
        lastQuotaExceeded = true;
        lastError = "Google Apps Script temporary quota limit reached. Please retry shortly.";
        continue;
      }

      try {
        const gasJson = JSON.parse(result.text);
        if (!isNonSubmissionAction && result.ok && gasJson && gasJson.status === "success") {
          await incrementEdgeDailyCount(currentDailyCount);
          await purgeDashboardEdgeCache();
        } else if ((action === "completeProfile" || action === "updateProfile") && result.ok && gasJson?.status === "success") {
          await purgeDashboardEdgeCache();
        }
        if (gasJson && gasJson.limitReached) {
          return jsonResponse(gasJson, 429);
        }
        return jsonResponse(gasJson, result.ok ? 200 : 502);
      } catch {
        lastError = `Upstream returned non-JSON response (HTTP ${result.status}).`;
      }
    } catch (err) {
      lastError = err && err.message ? err.message : "Network error contacting GAS backend.";
    }
  }

  return jsonResponse(
    {
      status: "error",
      quotaExceeded: lastQuotaExceeded,
      message: lastError,
    },
    lastQuotaExceeded ? 429 : 502
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return handleApiHealth(env);
    }

    if (url.pathname === "/api/gateway") {
      return handleApiGateway(request, env);
    }

    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (assetResponse.status !== 404) return assetResponse;
      if (request.mode === "navigate") {
        return env.ASSETS.fetch(new Request(new URL("/index.html", url.origin), request));
      }
      return assetResponse;
    }

    return new Response("Zero Harm Digital Inspection Worker Active", { status: 200 });
  },
};
