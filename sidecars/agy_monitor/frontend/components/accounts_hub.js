/**
 * Multi-Account Management Hub (`accounts` top-level tab):
 * - Top toolbar: OAuth 授权 / Token/Json 导入 / 设置 + DPAPI badge & rollback
 * - Account list items: email, 2 quota groups (Gemini / GPT&Claude),
 *   enable/disable toggle, switch account (with auto-resume), delete,
 *   export JSON, edit remark, and refresh quota.
 */

const DEFAULT_GROUPS = [
  { key: "gemini", label: "Gemini" },
  { key: "gpt_claude", label: "GPT&Claude" },
];

const DEFAULT_ACCOUNT_GROUP = "default";
const BUILTIN_ACCOUNT_GROUPS = ["default", "pro", "ultra 5x", "ultra 20x"];
const BUILTIN_ACCOUNT_GROUP_SET = new Set(BUILTIN_ACCOUNT_GROUPS);
const ALL_GROUPS_KEY = "__all__";
const IDLE_POLL_INTERVAL_MS = 30_000;
const FAST_POLL_INTERVAL_MS = 2_500;

function normalizeAccGroup(raw) {
  const cleaned = String(raw || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
  if (!cleaned) return DEFAULT_ACCOUNT_GROUP;
  const builtin = BUILTIN_ACCOUNT_GROUPS.find((g) => g.toLowerCase() === cleaned.toLowerCase());
  return builtin || cleaned;
}

function getGroupToneClass(groupName) {
  const lower = normalizeAccGroup(groupName).toLowerCase();
  if (lower === "pro") return "is-group-pro";
  if (lower === "ultra 5x") return "is-group-ultra5";
  if (lower === "ultra 20x") return "is-group-ultra20";
  if (lower === "default") return "is-group-default";
  return "is-group-custom";
}

const ACCOUNT_TIER_OPTIONS = [
  { value: "", label: "Tier" },
  { value: "free", label: "Free" },
  { value: "plus", label: "Plus" },
  { value: "free_pro", label: "Free Pro" },
  { value: "paid_pro", label: "Paid Pro" },
  { value: "pro", label: "Pro" },
  { value: "ultra_5x", label: "Ultra 5x" },
  { value: "ultra_20x", label: "Ultra 20x" },
];

const ACCOUNT_TIER_LABELS = {
  "": "Auto",
  free: "Free",
  plus: "Plus",
  free_pro: "Free Pro",
  paid_pro: "Paid Pro",
  pro: "Pro",
  ultra: "Ultra",
  ultra_5x: "Ultra 5x",
  ultra_20x: "Ultra 20x",
};

function normalizeAccTier(raw) {
  const clean = String(raw ?? "").trim().toLowerCase();
  if (!clean) return "";
  if (Object.prototype.hasOwnProperty.call(ACCOUNT_TIER_LABELS, clean)) return clean;
  const compact = clean.replace(/[\s_-]+/g, " ").trim();
  if (compact.includes("20x") || /ultra\s*20\b/.test(compact)) return "ultra_20x";
  if (compact.includes("5x") || /ultra\s*5\b/.test(compact)) return "ultra_5x";
  if (compact.includes("ultra")) return "ultra";
  if ((compact.includes("free") || compact.includes("student") || compact.includes("trial")) && compact.includes("pro")) {
    return "free_pro";
  }
  if (compact.includes("paid") && compact.includes("pro")) return "paid_pro";
  if (compact.includes("plus")) return "plus";
  if (/\bpro\b/.test(compact) || compact.includes("g1 pro") || compact.includes("teams tier pro")) return "pro";
  if (compact.includes("free") || compact.includes("standard") || compact.includes("individual")) return "free";
  return "";
}

function getTierToneClass(tier) {
  const t = normalizeAccTier(tier);
  if (t === "ultra_20x") return "is-tier-ultra20";
  if (t === "ultra_5x" || t === "ultra") return "is-tier-ultra5";
  if (t === "paid_pro" || t === "pro") return "is-tier-pro";
  if (t === "free_pro" || t === "plus") return "is-tier-plus";
  if (t === "free") return "is-tier-free";
  return "is-tier-unset";
}

function resolveAccQuotaWeight(acc) {
  const t = normalizeAccTier(acc?.tier);
  const groupLower = normalizeAccGroup(acc?.group).toLowerCase().replace(/[\s_-]+/g, " ");
  if (t === "ultra_20x") return 20;
  if (t === "ultra_5x") return 5;
  if (t === "ultra") return groupLower === "ultra 20x" ? 20 : 5;
  if (!t) {
    if (groupLower === "ultra 20x") return 20;
    if (groupLower === "ultra 5x") return 5;
    return 1;
  }
  return 1;
}

const SORT_FIELDS = [
  { key: "email", shortLabel: "A-Z", label: "A-Z (Email)" },
  { key: "gemini", shortLabel: "Gemini", label: "Gemini Quota" },
  { key: "gpt_claude", shortLabel: "GPTClaude", label: "GPT/Claude Quota" },
  { key: "lastUsed", shortLabel: "Last Used", label: "Last Used" },
];

const DEFAULT_RESUME_PROMPT =
  "Account switched and Antigravity restarted. Please check the prior context and local file changes, then continue the remaining task.";

function getGroupSortScore(acc, groupKey, nowMs) {
  const groups = Array.isArray(acc?.quota?.groups) ? acc.quota.groups : [];
  const g = groups.find((item) => item && item.key === groupKey) || null;
  if (!g) return { primary: -1, secondary: -1 };
  const readPct = (b) => {
    if (!b || b.disabled) return -1;
    if (b.resetPassed || (!b.isFull && b.resetTimeMs && b.resetTimeMs <= nowMs)) return 100;
    if (b.remainingPct !== null && b.remainingPct !== undefined && Number.isFinite(Number(b.remainingPct))) {
      return Math.max(0, Math.min(100, Number(b.remainingPct)));
    }
    return -1;
  };
  const p5h = readPct(g.fiveHour);
  const pw = readPct(g.weekly);
  return {
    primary: p5h >= 0 ? p5h : pw,
    secondary: pw,
  };
}

function sortAccountsList(accounts, sortBy = "lastUsed", sortOrder = "desc", nowMs = Date.now()) {
  const list = Array.isArray(accounts) ? accounts.slice() : [];
  const dir = sortOrder === "asc" ? 1 : -1;

  list.sort((a, b) => {
    if (sortBy === "email") {
      const cmp = String(a?.email || "").localeCompare(String(b?.email || ""), "en", {
        sensitivity: "base",
      });
      return cmp * dir;
    }

    if (sortBy === "gemini" || sortBy === "gpt_claude") {
      const sa = getGroupSortScore(a, sortBy, nowMs);
      const sb = getGroupSortScore(b, sortBy, nowMs);
      // Always keep accounts without quota snapshot at the end so unknown rows don't obscure real quotas
      const aHas = sa.primary >= 0;
      const bHas = sb.primary >= 0;
      if (aHas !== bHas) return aHas ? -1 : 1;
      if (sa.primary !== sb.primary) return (sa.primary - sb.primary) * dir;
      if (sa.secondary !== sb.secondary) return (sa.secondary - sb.secondary) * dir;
      return String(a?.email || "").localeCompare(String(b?.email || ""), "en", { sensitivity: "base" });
    }

    // Default: lastUsed
    const ta = Number(a?.lastUsedAtMs || 0);
    const tb = Number(b?.lastUsedAtMs || 0);
    if (ta !== tb) return (ta - tb) * dir;
    const ua = Number(a?.updatedAtMs || 0);
    const ub = Number(b?.updatedAtMs || 0);
    if (ua !== ub) return (ua - ub) * dir;
    return String(a?.email || "").localeCompare(String(b?.email || ""), "en", { sensitivity: "base" });
  });

  return list;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatClock(tsMs) {
  const ts = Number(tsMs);
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const d = new Date(ts);
  return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatCountdownShort(resetTimeMs, nowMs) {
  const ts = Number(resetTimeMs);
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const diffMs = ts - nowMs;
  if (diffMs <= 0) return "Reset passed";
  const mins = Math.ceil(diffMs / 60_000);
  const days = Math.floor(mins / (24 * 60));
  const hours = Math.floor((mins % (24 * 60)) / 60);
  const remMins = mins % 60;
  if (days >= 1) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours >= 1) return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
  return `${mins}m`;
}

function resolveBucketTone(bucket) {
  if (!bucket || bucket.disabled || bucket.remainingPct === null || bucket.remainingPct === undefined) {
    return "is-na";
  }
  if (bucket.resetPassed) return "is-healthy";
  const pct = Number(bucket.remainingPct);
  if (!Number.isFinite(pct)) return "is-na";
  if (pct < 20) return "is-danger";
  if (pct < 50) return "is-warn";
  return "is-healthy";
}

function createSvgIcon(pathD, extra = "") {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  if (extra) svg.setAttribute("class", extra);
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", pathD);
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.4");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

function resolveAccountStatus(acc, nowMs = Date.now()) {
  if (acc?.accountStatus && typeof acc.accountStatus === "object" && acc.accountStatus.code) {
    return acc.accountStatus;
  }
  const rawCode = String(acc?.authErrorCode || "").trim().toUpperCase();
  const msg = String(acc?.authError || "").trim();
  const validationUrl = typeof acc?.authValidationUrl === "string" ? acc.authValidationUrl.trim() : "";
  if (rawCode || msg) {
    let code = rawCode === "INVALID_GRANT" ? "RT_EXPIRED" : rawCode;
    if (!code) {
      if (/validation_required|verify\s+(?:your\s+)?account|要求验证/i.test(msg)) {
        code = "VALIDATION_REQUIRED";
      } else if (/account_disabled|account_suspended|account_banned|tos_violation|封禁|停用/i.test(msg)) {
        code = "ACCOUNT_BANNED";
      } else if (validationUrl) {
        code = "VALIDATION_REQUIRED";
      } else if (/invalid_grant|refresh\s*token|rt\s*已过期/i.test(msg)) {
        code = "RT_EXPIRED";
      } else if (/missing_refresh_token|缺少\s*(?:refresh_token|rt)/i.test(msg)) {
        code = "MISSING_REFRESH_TOKEN";
      } else if (/access\s*token|at\s*已过期|unauthenticated/i.test(msg)) {
        code = "AT_EXPIRED";
      } else if (/subscription_required|订阅权限/i.test(msg)) {
        code = "SUBSCRIPTION_REQUIRED";
      } else if (/代理|网络|超时|timeout|econnrefused/i.test(msg)) {
        code = "NETWORK_ERROR";
      } else {
        code = "API_ERROR";
      }
    }
    const isErr =
      code === "ACCOUNT_BANNED" ||
      code === "RT_EXPIRED" ||
      code === "MISSING_REFRESH_TOKEN" ||
      code === "CLIENT_MISMATCH";
    const badgeMap = {
      VALIDATION_REQUIRED: "Verify",
      ACCOUNT_BANNED: "Banned",
      RT_EXPIRED: "RT Expired",
      MISSING_REFRESH_TOKEN: "No RT",
      AT_EXPIRED: "AT Expired",
      SUBSCRIPTION_REQUIRED: "No Sub",
      CLIENT_MISMATCH: "Client Error",
      NETWORK_ERROR: "Network Error",
      API_ERROR: "API Error",
    };
    return {
      state: isErr ? "error" : "warning",
      code,
      badge: badgeMap[code] || "Abnormal",
      blocking:
        code === "ACCOUNT_BANNED" ||
        code === "VALIDATION_REQUIRED" ||
        code === "RT_EXPIRED" ||
        code === "MISSING_REFRESH_TOKEN" ||
        code === "SUBSCRIPTION_REQUIRED",
      message: msg || "Account status abnormal; click Refresh for details",
      validationUrl,
      detectedAtMs: Number(acc?.authErrorAtMs) || 0,
    };
  }
  const expMs = Number(acc?.tokenExpiryMs) || 0;
  if (!acc?.isCurrent && expMs > 0 && expMs <= nowMs) {
    const missingRt = acc?.hasRefreshToken === false;
    if (missingRt) {
      return {
        state: "error",
        code: "AT_EXPIRED",
        badge: "AT Expired · No RT",
        blocking: true,
        message: "Access Token (AT) expired and Refresh Token (RT) is missing; re-authorize or import",
        detectedAtMs: expMs,
      };
    }
    return {
      state: "healthy",
      code: "OK",
      badge: "Healthy",
      blocking: false,
      message: "",
      detectedAtMs: 0,
      atAutoRenewPending: true,
    };
  }
  if (!acc?.isCurrent && acc?.hasRefreshToken === false) {
    return {
      state: "error",
      code: "MISSING_REFRESH_TOKEN",
      badge: "No RT",
      blocking: true,
      message: "Missing Refresh Token (RT); AT cannot auto-renew after expiry",
      detectedAtMs: Number(acc?.updatedAtMs) || 0,
    };
  }
  return { state: "healthy", code: "OK", badge: "Healthy", blocking: false, message: "", detectedAtMs: 0 };
}

async function copyTextToClipboard(text) {
  const value = String(text || "");
  if (!value) return false;
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall back to execCommand when async gesture activation expires inside iframe/Electron
    }
  }
  if (typeof document === "undefined" || !document.body) return false;
  const ta = document.createElement("textarea");
  ta.value = value;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.top = "-9999px";
  ta.style.left = "-9999px";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  try {
    ta.focus();
    ta.select();
    return Boolean(document.execCommand?.("copy"));
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

export function createAccountsHub({
  apiFetch,
  onToast,
  initialAntiBanMode = false,
} = {}) {
  const panelEl = document.getElementById("panelAccounts");
  const antiBanBannerEl = document.getElementById("accAntiBanBanner");
  const listEl = document.getElementById("accList");
  const countBadgeEl = document.getElementById("accCountBadge");
  const vaultBadgeEl = document.getElementById("accVaultBadge");
  const vaultTextEl = document.getElementById("accVaultText");
  const rollbackBtn = document.getElementById("accRollbackBtn");
  const summaryCardEl = document.getElementById("accSummaryCard");
  const summaryMetaEl = document.getElementById("accSummaryMeta");
  const summaryHintEl = document.getElementById("accSummaryHint");
  const summaryGridEl = document.getElementById("accSummaryGrid");
  const statusBannerEl = document.getElementById("accStatusBanner");
  const statusTextEl = document.getElementById("accStatusText");
  const statusCancelBtn = document.getElementById("accStatusCancelBtn");
  const groupBarEl = document.getElementById("accGroupBar");
  const groupPillsEl = document.getElementById("accGroupPills");
  const addGroupToggleBtn = document.getElementById("accAddGroupToggleBtn");
  const addGroupForm = document.getElementById("accAddGroupForm");
  const addGroupInput = document.getElementById("accAddGroupInput");
  const addGroupSubmitBtn = document.getElementById("accAddGroupSubmitBtn");
  const addGroupCancelBtn = document.getElementById("accAddGroupCancelBtn");
  const filterBarEl = document.getElementById("accFilterBar");
  const viewCycleBtnEl = document.getElementById("accViewCycleBtn");
  const filterGroupEl = document.getElementById("accFilterGroup");
  const filterCountAllEl = document.getElementById("accFilterCountAll");
  const filterCountHealthyEl = document.getElementById("accFilterCountHealthy");
  const filterCountAbnormalEl = document.getElementById("accFilterCountAbnormal");
  const renewAtBtn = document.getElementById("accRenewAtBtn");
  const renewAtLabelEl = document.getElementById("accRenewAtLabel");
  const batchRefreshBtn = document.getElementById("accBatchRefreshBtn");
  const batchRefreshLabelEl = document.getElementById("accBatchRefreshLabel");
  const disableAbnormalBtn = document.getElementById("accDisableAbnormalBtn");
  const disableAbnormalLabelEl = document.getElementById("accDisableAbnormalLabel");

  // Top action buttons
  const oauthBtn = document.getElementById("accOauthBtn");
  const importBtn = document.getElementById("accImportBtn");
  const settingsBtn = document.getElementById("accSettingsBtn");
  const sortWrap = document.getElementById("accSortWrap");
  const sortBtn = document.getElementById("accSortBtn");
  const sortBtnLabel = document.getElementById("accSortBtnLabel");
  const sortMenu = document.getElementById("accSortMenu");
  const hotSwitchQuickBtn = document.getElementById("accHotSwitchQuickBtn");
  const hotSwitchQuickTextEl = document.getElementById("accHotSwitchQuickText");

  // Modals
  const modals = {
    oauth: document.getElementById("accOauthModal"),
    import: document.getElementById("accImportModal"),
    settings: document.getElementById("accSettingsModal"),
    remark: document.getElementById("accRemarkModal"),
    export: document.getElementById("accExportModal"),
    delete: document.getElementById("accDeleteModal"),
    hotSwitchRisk: document.getElementById("accHotSwitchRiskModal"),
  };

  // Settings modal controls
  const settingsQuotaPausedNote = document.getElementById("accSettingsQuotaPausedNote");
  const settingRefreshMinInput = document.getElementById("accSettingRefreshMinInput");
  const settingBgInactiveToggleBtn = document.getElementById("accSettingBgInactiveToggleBtn");
  const settingBgInactiveToggleText = document.getElementById("accSettingBgInactiveToggleText");
  const settingAutoTargetSelect = document.getElementById("accSettingAutoTargetSelect");
  const settingAutoToggleBtn = document.getElementById("accSettingAutoToggleBtn");
  const settingAutoToggleText = document.getElementById("accSettingAutoToggleText");
  const settingHotSwitchToggleBtn = document.getElementById("accSettingHotSwitchToggleBtn");
  const settingHotSwitchToggleText = document.getElementById("accSettingHotSwitchToggleText");
  const settingsSaveBtn = document.getElementById("accSettingsSaveBtn");

  // Hot-switch risk confirmation modal controls
  const hotSwitchRiskCheck = document.getElementById("accHotSwitchRiskCheck");
  const hotSwitchRiskConfirmBtn = document.getElementById("accHotSwitchRiskConfirmBtn");

  // OAuth modal controls
  const oauthCurrentHintEl = document.getElementById("accOauthCurrentHint");
  const captureGroupSelect = document.getElementById("accCaptureGroupSelect");
  const captureRemarkInput = document.getElementById("accCaptureRemarkInput");
  const captureCurrentBtn = document.getElementById("accCaptureCurrentBtn");
  const startOfficialOauthBtn = document.getElementById("accStartOfficialOauthBtn");
  const startDirectOauthBtn = document.getElementById("accStartDirectOauthBtn");
  const directOauthInitialRow = document.getElementById("accDirectOauthInitialRow");
  const directOauthProgress = document.getElementById("accDirectOauthProgress");
  const directOauthStatusText = document.getElementById("accDirectOauthStatusText");
  const directOauthRetryLink = document.getElementById("accDirectOauthRetryLink");
  const directOauthCancelBtn = document.getElementById("accDirectOauthCancelBtn");

  // Import modal controls
  const importTextarea = document.getElementById("accImportTextarea");
  const importEmailInput = document.getElementById("accImportEmailInput");
  const importRemarkInput = document.getElementById("accImportRemarkInput");
  const importGroupSelect = document.getElementById("accImportGroupSelect");
  const importFileBtn = document.getElementById("accImportFileBtn");
  const importFileInput = document.getElementById("accImportFileInput");
  const importErrorEl = document.getElementById("accImportError");
  const importSubmitBtn = document.getElementById("accImportSubmitBtn");

  // Remark modal controls
  const remarkEmailLabelEl = document.getElementById("accRemarkEmailLabel");
  const remarkInput = document.getElementById("accRemarkInput");
  const remarkSaveBtn = document.getElementById("accRemarkSaveBtn");

  // Export modal controls
  const exportTextarea = document.getElementById("accExportTextarea");
  const exportCopyBtn = document.getElementById("accExportCopyBtn");
  const exportDownloadBtn = document.getElementById("accExportDownloadBtn");

  // Delete modal controls
  const deleteEmailTextEl = document.getElementById("accDeleteEmailText");
  const deleteConfirmBtn = document.getElementById("accDeleteConfirmBtn");

  let destroyed = false;
  let tabActive = false;
  let antiBanMode = Boolean(initialAntiBanMode);
  let quotaQueryEnabled = true;
  let officialActiveOnly = true;
  let pollTimer = null;
  let pollIntervalMs = 0;
  let directOauthPollTimer = null;
  let loading = false;
  let switchingAccountId = "";
  let lastNotifiedResumeMs = 0;
  let lastNotifiedOauthMs = 0;
  let lastNotifiedAutoSwitchMs = 0;
  let draftAutoSwitchEnabled = false;
  let draftInstantHotSwitch = false;
  let draftBgRefreshInactive = false;
  let hotSwitchRiskSource = "quick";
  let activeRemarkAccount = null;
  let activeDeleteAccount = null;
  let activeExportPayload = { filename: "agy-account.json", jsonText: "" };
  let activeGroup = ALL_GROUPS_KEY;
  let activeFilter = "all";
  let lastListRenderSig = "";
  let lastSummaryRenderSig = "";
  let batchRefreshing = false;
  let batchProgressText = "";
  let batchRenewingAt = false;
  let renewAtProgressText = "";
  const refreshingIds = new Set();
  const renewingAtIds = new Set();
  const togglingIds = new Set();
  const updatingGroupIds = new Set();
  const updatingTierIds = new Set();
  const openingValidationIds = new Set();
  const openedValidationIds = new Set();
  const copiedValidationIds = new Set();
  const pulsingCardIds = new Set();
  const cleanups = [];

  const state = {
    supported: true,
    dpapiProtected: true,
    currentEmail: "",
    hasLiveCredential: false,
    accounts: [],
    groups: [...BUILTIN_ACCOUNT_GROUPS],
    builtinGroups: [...BUILTIN_ACCOUNT_GROUPS],
    settings: {
      quotaRefreshIntervalMin: 5,
      autoSwitchTarget: "gemini",
      autoSwitchEnabled: false,
      instantHotSwitch: false,
      backgroundRefreshInactive: false,
      sortBy: "lastUsed",
      sortOrder: "desc",
    },
    backupCount: 0,
    lastTransaction: null,
    pendingResume: null,
    pendingOauth: null,
  };

  async function requestJson(url, options = {}) {
    const res = await apiFetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function resetDirectOauthUI() {
    if (directOauthInitialRow) directOauthInitialRow.hidden = false;
    if (directOauthProgress) directOauthProgress.hidden = true;
    if (startDirectOauthBtn) startDirectOauthBtn.disabled = false;
    if (directOauthRetryLink) directOauthRetryLink.href = "#";
    if (directOauthStatusText) {
      directOauthStatusText.textContent = "Authorization page opened in browser; waiting for sign-in…";
    }
    if (directOauthPollTimer) {
      clearInterval(directOauthPollTimer);
      directOauthPollTimer = null;
    }
  }

  function openModal(key) {
    const el = modals[key];
    if (!el) return;
    el.hidden = false;
  }

  function closeModal(key) {
    const el = modals[key];
    if (!el) return;
    el.hidden = true;
    if (key === "oauth") {
      resetDirectOauthUI();
    }
  }

  function closeAllModals() {
    Object.keys(modals).forEach((k) => closeModal(k));
  }

  function buildQuotaGroupCell(groupDef, storedGroup, nowMs) {
    const cell = document.createElement("div");
    cell.className = "acc-quota-cell";
    cell.setAttribute("data-quota-group", groupDef.key);

    const head = document.createElement("div");
    head.className = "acc-quota-head";
    const dot = document.createElement("span");
    dot.className = `quota-group-dot is-${groupDef.key}`;
    dot.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.className = "acc-quota-name";
    name.textContent = storedGroup?.label || groupDef.label;
    head.appendChild(dot);
    head.appendChild(name);
    cell.appendChild(head);

    const b5 = storedGroup?.fiveHour || null;
    const bw = storedGroup?.weekly || null;

    const buildLine = (labelText, bucket) => {
      const tone = resolveBucketTone(bucket);
      const row = document.createElement("div");
      row.className = `acc-quota-line ${tone}`;

      const lbl = document.createElement("span");
      lbl.className = "acc-quota-win";
      lbl.textContent = labelText;

      const track = document.createElement("span");
      track.className = "acc-quota-bar";
      const fill = document.createElement("span");
      fill.className = "acc-quota-bar-fill";
      const hasVal = Boolean(
        bucket && !bucket.disabled && bucket.remainingPct !== null && bucket.remainingPct !== undefined,
      );
      const displayPct = hasVal ? (bucket.resetPassed ? 100 : Math.max(0, Math.min(100, Number(bucket.remainingPct)))) : 0;
      fill.style.width = hasVal ? `${displayPct}%` : "0%";
      track.appendChild(fill);

      const pctEl = document.createElement("span");
      pctEl.className = "acc-quota-pct";
      if (!bucket || bucket.disabled) {
        pctEl.textContent = "—";
      } else if (bucket.resetPassed) {
        pctEl.textContent = "Pending";
      } else if (hasVal) {
        pctEl.textContent = `${Math.round(Number(bucket.remainingPct))}%`;
      } else {
        pctEl.textContent = "—";
      }

      row.appendChild(lbl);
      row.appendChild(track);
      row.appendChild(pctEl);
      return row;
    };

    cell.appendChild(buildLine("5h", b5));
    cell.appendChild(buildLine("Wk", bw));

    const tips = [storedGroup?.displayName || storedGroup?.label || groupDef.label];
    const pushTip = (tag, b) => {
      if (!b || b.disabled) {
        tips.push(`${tag}: No data`);
        return;
      }
      if (b.resetPassed) {
        tips.push(`${tag}: Reset passed (${formatClock(b.resetTimeMs)}); auto-syncs on switch`);
        return;
      }
      const pctStr = b.remainingPctExact !== null && b.remainingPctExact !== undefined
        ? `${b.remainingPctExact}%`
        : b.remainingPct !== null && b.remainingPct !== undefined
          ? `${b.remainingPct}%`
          : "—";
      if (b.isFull) {
        tips.push(`${tag}: ${pctStr} (Full)`);
      } else if (b.resetTimeMs) {
        tips.push(`${tag}: ${pctStr} · resets in ${formatCountdownShort(b.resetTimeMs, nowMs)} (${formatClock(b.resetTimeMs)})`);
      } else {
        tips.push(`${tag}：${pctStr}`);
      }
    };
    pushTip("5h", b5);
    pushTip("Weekly", bw);
    cell.title = tips.join("\n");

    return cell;
  }

  function renderStatusBanner() {
    if (!statusBannerEl || !statusTextEl) return;
    if (state.pendingResume) {
      statusBannerEl.hidden = false;
      statusBannerEl.className = "acc-status-banner is-info";
      const convs = Array.isArray(state.pendingResume.conversations) ? state.pendingResume.conversations : [];
      const firstTitle = convs[0]?.title || convs[0]?.id?.slice(0, 8) || "Active session";
      const label = convs.length > 1 ? `${convs.length} running sessions` : `"${firstTitle}"`;
      statusTextEl.textContent = `Waiting for ${state.pendingResume.targetEmail || "new account"} to be ready, then resuming ${label}…`;
      if (statusCancelBtn) {
        statusCancelBtn.textContent = "Cancel Resume";
        statusCancelBtn.setAttribute("data-banner-action", "cancel-resume");
        statusCancelBtn.hidden = false;
      }
      return;
    }
    if (state.pendingOauth) {
      statusBannerEl.hidden = false;
      statusBannerEl.className = "acc-status-banner is-info";
      const capturedCount = Array.isArray(state.pendingOauth.capturedEmails)
        ? state.pendingOauth.capturedEmails.length
        : 0;
      const suffix = capturedCount > 0 ? ` (captured ${capturedCount} new account(s))` : "";
      statusTextEl.textContent = `Watching for new OAuth sign-ins (without closing AGY): sign out & sign in at bottom-left to auto-capture within 2s${suffix}`;
      if (statusCancelBtn) {
        statusCancelBtn.textContent = "Stop Watching";
        statusCancelBtn.setAttribute("data-banner-action", "stop-oauth-watch");
        statusCancelBtn.hidden = false;
      }
      return;
    }
    if (
      state.lastTransaction &&
      (state.lastTransaction.stage === "failed" || state.lastTransaction.stage === "relaunch_failed") &&
      state.lastTransaction.error
    ) {
      statusBannerEl.hidden = false;
      statusBannerEl.className = "acc-status-banner is-warn";
      statusTextEl.textContent = `Last switch failed: ${state.lastTransaction.error}`;
      if (statusCancelBtn) statusCancelBtn.hidden = true;
      return;
    }
    statusBannerEl.hidden = true;
  }

  function renderHeaderMeta() {
    if (countBadgeEl) {
      countBadgeEl.textContent = `${state.accounts.length} account(s)`;
    }
    if (vaultBadgeEl && vaultTextEl) {
      vaultBadgeEl.classList.toggle("is-unsupported", !state.supported);
      vaultTextEl.textContent = state.supported ? "Local Vault" : "Vault Not Ready";
    }
    if (rollbackBtn) {
      rollbackBtn.hidden = !(state.supported && state.backupCount > 0);
    }
    if (hotSwitchQuickBtn && hotSwitchQuickTextEl) {
      const enabled = Boolean(state.settings.instantHotSwitch);
      hotSwitchQuickBtn.classList.toggle("is-on", enabled);
      hotSwitchQuickBtn.classList.toggle("is-off", !enabled);
      hotSwitchQuickBtn.setAttribute("aria-pressed", String(enabled));
      hotSwitchQuickBtn.disabled = antiBanMode || !state.supported;
      hotSwitchQuickTextEl.textContent = enabled ? "⚡ Hot Swap On" : "Hot Swap (High Risk)";
      hotSwitchQuickBtn.title = enabled
        ? "Hot Swap (High Risk) is ON: all switches/rollbacks skip restart; click to disable"
        : "Switch accounts live without restarting Antigravity (High Risk)";
    }
  }

  function getEffectiveGroups() {
    const out = [DEFAULT_ACCOUNT_GROUP];
    const seen = new Set([DEFAULT_ACCOUNT_GROUP]);
    const push = (raw) => {
      const clean = normalizeAccGroup(raw);
      const lower = clean.toLowerCase();
      if (seen.has(lower)) return;
      seen.add(lower);
      out.push(clean);
    };
    const sourceGroups = Array.isArray(state.groups) && state.groups.length > 0
      ? state.groups
      : BUILTIN_ACCOUNT_GROUPS;
    sourceGroups.forEach((g) => push(g));
    if (Array.isArray(state.accounts)) {
      state.accounts.forEach((acc) => {
        if (acc && acc.group) push(acc.group);
      });
    }
    return out;
  }

  function getGroupFilteredAccounts() {
    const allAccounts = Array.isArray(state.accounts) ? state.accounts : [];
    if (activeGroup === ALL_GROUPS_KEY) return allAccounts;
    const targetLower = activeGroup.toLowerCase();
    return allAccounts.filter((acc) => normalizeAccGroup(acc?.group).toLowerCase() === targetLower);
  }

  function populateGroupSelect(selectEl, selectedValue) {
    if (!selectEl) return;
    const groups = getEffectiveGroups();
    const targetVal = normalizeAccGroup(selectedValue || DEFAULT_ACCOUNT_GROUP);
    selectEl.innerHTML = "";
    groups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = g;
      if (g.toLowerCase() === targetVal.toLowerCase()) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });
    selectEl.value = groups.find((g) => g.toLowerCase() === targetVal.toLowerCase()) || DEFAULT_ACCOUNT_GROUP;
  }

  function syncModalGroupSelects() {
    const preferred = activeGroup !== ALL_GROUPS_KEY ? activeGroup : DEFAULT_ACCOUNT_GROUP;
    populateGroupSelect(captureGroupSelect, captureGroupSelect?.value || preferred);
    populateGroupSelect(importGroupSelect, importGroupSelect?.value || preferred);
  }

  function renderGroupBar() {
    if (!groupBarEl || !groupPillsEl) return;
    const groups = getEffectiveGroups();
    if (
      activeGroup !== ALL_GROUPS_KEY &&
      !groups.some((g) => g.toLowerCase() === activeGroup.toLowerCase())
    ) {
      activeGroup = ALL_GROUPS_KEY;
    }

    const allAccounts = Array.isArray(state.accounts) ? state.accounts : [];
    const countByGroup = new Map();
    for (const acc of allAccounts) {
      const key = normalizeAccGroup(acc?.group).toLowerCase();
      countByGroup.set(key, (countByGroup.get(key) || 0) + 1);
    }

    groupPillsEl.innerHTML = "";

    const makePill = ({ key, label, count, isProtected, toneClass }) => {
      const isActive =
        key === ALL_GROUPS_KEY
          ? activeGroup === ALL_GROUPS_KEY
          : activeGroup !== ALL_GROUPS_KEY && activeGroup.toLowerCase() === key.toLowerCase();

      const wrap = document.createElement("div");
      wrap.className = `acc-group-pill-wrap${isActive ? " is-active" : ""}`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `acc-group-pill ${toneClass}${isActive ? " is-active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(isActive));
      btn.setAttribute("data-acc-group", key);

      const textEl = document.createElement("span");
      textEl.className = "acc-group-pill-name";
      textEl.textContent = label;
      btn.appendChild(textEl);

      const cntEl = document.createElement("span");
      cntEl.className = "acc-filter-count";
      cntEl.textContent = String(count);
      btn.appendChild(cntEl);

      btn.addEventListener("click", () => {
        if (activeGroup === key) return;
        activeGroup = key;
        renderGroupBar();
        renderQuotaSummaryCard({ force: true });
        renderFilterBar();
        renderAccountList({ force: true });
      });

      wrap.appendChild(btn);

      if (!isProtected && key !== ALL_GROUPS_KEY) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "acc-group-del-btn";
        delBtn.textContent = "×";
        delBtn.title = `Delete group "${label}" (accounts move to default)`;
        delBtn.setAttribute("aria-label", `Delete group ${label}`);
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          void handleDeleteGroup(label);
        });
        wrap.appendChild(delBtn);
      }

      return wrap;
    };

    groupPillsEl.appendChild(
      makePill({
        key: ALL_GROUPS_KEY,
        label: "All",
        count: allAccounts.length,
        isProtected: true,
        toneClass: "is-group-all",
      }),
    );

    groups.forEach((g) => {
      const isProtected = g.toLowerCase() === DEFAULT_ACCOUNT_GROUP;
      groupPillsEl.appendChild(
        makePill({
          key: g,
          label: g,
          count: countByGroup.get(g.toLowerCase()) || 0,
          isProtected,
          toneClass: getGroupToneClass(g),
        }),
      );
    });
  }

  function buildListRenderSignature(nowMs) {
    const groups = getEffectiveGroups();
    const list = Array.isArray(state.accounts) ? state.accounts : [];
    const compactAccounts = list.map((acc) => {
      const st = resolveAccountStatus(acc, nowMs);
      const qGroups = Array.isArray(acc?.quota?.groups)
        ? acc.quota.groups.map((g) => [
            g?.key || "",
            g?.fiveHour?.remainingPct ?? null,
            Boolean(g?.fiveHour?.resetPassed),
            Boolean(g?.fiveHour?.disabled),
            g?.weekly?.remainingPct ?? null,
            Boolean(g?.weekly?.resetPassed),
            Boolean(g?.weekly?.disabled),
          ])
        : null;
      return [
        acc?.id || "",
        acc?.email || "",
        acc?.remark || "",
        normalizeAccGroup(acc?.group),
        normalizeAccTier(acc?.tier),
        acc?.tierSource || "",
        resolveAccQuotaWeight(acc),
        acc?.enabled !== false,
        Boolean(acc?.isCurrent),
        Number(acc?.lastUsedAtMs || 0),
        Number(acc?.updatedAtMs || 0),
        st.code || "",
        st.state || "",
        st.badge || "",
        st.message || "",
        st.validationUrl || "",
        Number(acc?.quota?.fetchedAtMs || 0),
        qGroups,
      ];
    });
    return JSON.stringify({
      supported: state.supported,
      quotaQueryEnabled,
      officialActiveOnly,
      currentEmail: state.currentEmail,
      activeGroup,
      activeFilter,
      sortBy: getEffectiveSortBy(),
      sortOrder: state.settings.sortOrder,
      instantHotSwitch: Boolean(state.settings.instantHotSwitch),
      groups,
      switchingAccountId,
      refreshing: [...refreshingIds].sort(),
      renewingAt: [...renewingAtIds].sort(),
      toggling: [...togglingIds].sort(),
      updatingGroup: [...updatingGroupIds].sort(),
      updatingTier: [...updatingTierIds].sort(),
      openingValidation: [...openingValidationIds].sort(),
      openedValidation: [...openedValidationIds].sort(),
      copiedValidation: [...copiedValidationIds].sort(),
      pulsing: [...pulsingCardIds].sort(),
      accounts: compactAccounts,
    });
  }

  function isUserInteractingInsideList() {
    if (typeof document === "undefined" || !listEl) return false;
    const active = document.activeElement;
    if (!active || !listEl.contains(active)) return false;
    const tag = String(active.tagName || "").toUpperCase();
    return tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA";
  }

  function renderAccountList({ force = false } = {}) {
    if (!listEl) return;
    if (!force && isUserInteractingInsideList()) return;
    const nowMs = Date.now();
    const renderSig = buildListRenderSignature(nowMs);
    if (!force && renderSig === lastListRenderSig) return;
    lastListRenderSig = renderSig;
    listEl.innerHTML = "";

    if (!Array.isArray(state.accounts) || state.accounts.length === 0) {
      const empty = document.createElement("div");
      empty.className = "acc-empty-card";

      const title = document.createElement("div");
      title.className = "acc-empty-title";
      title.textContent = "No saved accounts yet";

      const desc = document.createElement("div");
      desc.className = "acc-empty-desc";
      desc.textContent = state.currentEmail
        ? `Detected signed-in account ${state.currentEmail}. Click "OAuth Sign-In" above to save it, or use "Import Token/JSON".`
        : "Click 'OAuth Sign-In' above to capture/add an account, or 'Import Token/JSON' to paste credentials.";

      const quickBtn = document.createElement("button");
      quickBtn.type = "button";
      quickBtn.className = "acc-primary-btn";
      quickBtn.textContent = state.currentEmail ? "Save Current Account" : "Add via OAuth";
      quickBtn.addEventListener("click", () => {
        if (state.currentEmail) {
          void handleCaptureCurrent();
        } else {
          openOauthModal();
        }
      });

      empty.appendChild(title);
      empty.appendChild(desc);
      empty.appendChild(quickBtn);
      listEl.appendChild(empty);
      return;
    }

    const groupScoped = getGroupFilteredAccounts();
    const sortedAccounts = sortAccountsList(
      groupScoped,
      getEffectiveSortBy(),
      state.settings.sortOrder,
      nowMs,
    );

    const visibleAccounts = sortedAccounts.filter((acc) => {
      if (activeFilter === "all") return true;
      const st = resolveAccountStatus(acc, nowMs);
      const isAbnormal = st.state !== "healthy";
      return activeFilter === "abnormal" ? isAbnormal : !isAbnormal;
    });

    if (visibleAccounts.length === 0) {
      const empty = document.createElement("div");
      empty.className = "acc-empty-card";
      const title = document.createElement("div");
      title.className = "acc-empty-title";
      const inSpecificGroup = activeGroup !== ALL_GROUPS_KEY;
      title.textContent =
        activeFilter === "abnormal"
          ? inSpecificGroup
            ? `No abnormal accounts in group "${activeGroup}"`
            : "No abnormal accounts"
          : inSpecificGroup && groupScoped.length === 0
            ? `No accounts in group "${activeGroup}"`
            : "No accounts match current filter";
      const desc = document.createElement("div");
      desc.className = "acc-empty-desc";
      desc.textContent =
        activeFilter === "abnormal"
          ? "Checked accounts are healthy; click 'Check All' above to re-verify."
          : inSpecificGroup
            ? "Use the group selector on any account card to move it here, or view all groups below."
            : "Click 'All' to view all saved accounts.";
      empty.appendChild(title);
      empty.appendChild(desc);
      if (inSpecificGroup) {
        const showAllBtn = document.createElement("button");
        showAllBtn.type = "button";
        showAllBtn.className = "acc-secondary-btn";
        showAllBtn.textContent = "Show All Groups";
        showAllBtn.addEventListener("click", () => {
          activeGroup = ALL_GROUPS_KEY;
          activeFilter = "all";
          renderAll({ force: true });
        });
        empty.appendChild(showAllBtn);
      }
      listEl.appendChild(empty);
      return;
    }

    const allGroupOptions = getEffectiveGroups();

    visibleAccounts.forEach((acc) => {
      const accStatus = resolveAccountStatus(acc, nowMs);
      const isAbnormal = accStatus.state !== "healthy";
      const accGroup = normalizeAccGroup(acc.group);

      const card = document.createElement("article");
      card.className = "acc-item-card";
      card.setAttribute("role", "listitem");
      card.setAttribute("data-account-id", acc.id);
      card.setAttribute("data-account-group", accGroup);
      if (accStatus.code && accStatus.code !== "OK") {
        card.setAttribute("data-account-status", accStatus.code);
      }
      if (acc.isCurrent) card.classList.add("is-current");
      if (!acc.enabled) card.classList.add("is-disabled");
      if (accStatus.state === "error") card.classList.add("is-abnormal-error");
      else if (accStatus.state === "warning") card.classList.add("is-abnormal-warn");
      if (pulsingCardIds.has(acc.id)) card.classList.add("is-trigger-pulse");

      // Row 1: Identity (Email + Status badges + Group selector + Remark)
      const topRow = document.createElement("div");
      topRow.className = "acc-item-head";

      const idLeft = document.createElement("div");
      idLeft.className = "acc-item-identity";

      const statusDot = document.createElement("span");
      const dotClass =
        accStatus.state === "error"
          ? "is-error"
          : accStatus.state === "warning"
            ? "is-warn"
            : acc.isCurrent
              ? "is-current"
              : acc.enabled
                ? "is-enabled"
                : "is-disabled";
      statusDot.className = `acc-item-dot ${dotClass}`;
      statusDot.setAttribute("aria-hidden", "true");

      const emailEl = document.createElement("span");
      emailEl.className = "acc-item-email";
      emailEl.textContent = acc.email;
      emailEl.title = acc.email;

      idLeft.appendChild(statusDot);
      idLeft.appendChild(emailEl);

      if (acc.isCurrent) {
        const curBadge = document.createElement("span");
        curBadge.className = "acc-badge is-current";
        curBadge.textContent = "Active";
        idLeft.appendChild(curBadge);
      }
      if (isAbnormal) {
        const errBadge = document.createElement("span");
        errBadge.className = `acc-badge ${accStatus.state === "error" ? "is-error" : "is-warn"}`;
        errBadge.textContent = accStatus.badge || "Abnormal";
        errBadge.title = accStatus.message || accStatus.badge;
        idLeft.appendChild(errBadge);
      }
      if (!acc.enabled) {
        const disBadge = document.createElement("span");
        disBadge.className = "acc-badge is-disabled";
        disBadge.textContent = "Disabled";
        idLeft.appendChild(disBadge);
      }

      // Inline account tier badge / selector pill (auto-detected + manual refinement)
      const accTier = normalizeAccTier(acc.tier);
      const tierWeight = resolveAccQuotaWeight(acc);
      const tierSelect = document.createElement("select");
      tierSelect.className = `acc-tier-select ${getTierToneClass(accTier)}`;
      tierSelect.setAttribute("aria-label", `Set tier for ${acc.email}`);
      const tierSourceText =
        accTier && acc.tierSource === "manual"
          ? "Manual"
          : accTier
            ? "Auto-detected"
            : "Click to set";
      const tierRawHint = acc.tierRaw ? ` (${acc.tierRaw})` : "";
      tierSelect.title = `Tier: ${ACCOUNT_TIER_LABELS[accTier] || "Unset"}${tierRawHint} · ${tierSourceText} · Pool weight ${tierWeight * 100}%`;
      tierSelect.disabled = updatingTierIds.has(acc.id);
      const tierOptions =
        accTier === "ultra"
          ? [
              ...ACCOUNT_TIER_OPTIONS.slice(0, 6),
              { value: "ultra", label: "Ultra" },
              ...ACCOUNT_TIER_OPTIONS.slice(6),
            ]
          : ACCOUNT_TIER_OPTIONS;
      tierOptions.forEach((item) => {
        const opt = document.createElement("option");
        opt.value = item.value;
        opt.textContent = item.label;
        if (item.value === accTier) {
          opt.selected = true;
        }
        tierSelect.appendChild(opt);
      });
      tierSelect.value = accTier;
      tierSelect.addEventListener("change", () => {
        const nextTier = tierSelect.value;
        if (nextTier === accTier) return;
        void handleChangeAccountTier(acc, nextTier);
      });
      idLeft.appendChild(tierSelect);

      // Inline account group selector pill
      const groupSelect = document.createElement("select");
      groupSelect.className = `acc-group-select ${getGroupToneClass(accGroup)}`;
      groupSelect.setAttribute("aria-label", `Change group for ${acc.email}`);
      groupSelect.title = `Group: ${accGroup} (click to change)`;
      groupSelect.disabled = updatingGroupIds.has(acc.id);
      allGroupOptions.forEach((g) => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        if (g.toLowerCase() === accGroup.toLowerCase()) {
          opt.selected = true;
        }
        groupSelect.appendChild(opt);
      });
      groupSelect.value =
        allGroupOptions.find((g) => g.toLowerCase() === accGroup.toLowerCase()) || DEFAULT_ACCOUNT_GROUP;
      groupSelect.addEventListener("change", () => {
        const nextGroup = groupSelect.value;
        if (normalizeAccGroup(nextGroup).toLowerCase() === accGroup.toLowerCase()) return;
        void handleChangeAccountGroup(acc, nextGroup);
      });
      idLeft.appendChild(groupSelect);

      if (acc.remark) {
        const remarkChip = document.createElement("span");
        remarkChip.className = "acc-remark-chip";
        remarkChip.textContent = acc.remark;
        remarkChip.title = `Remark: ${acc.remark}`;
        idLeft.appendChild(remarkChip);
      }

      const idRight = document.createElement("div");
      idRight.className = "acc-item-meta";
      if (quotaQueryEnabled && acc.quota?.fetchedAtMs) {
        const syncTime = document.createElement("span");
        syncTime.className = "acc-quota-sync-time";
        syncTime.textContent = `Quota ${formatClock(acc.quota.fetchedAtMs)}`;
        idRight.appendChild(syncTime);
      }

      topRow.appendChild(idLeft);
      topRow.appendChild(idRight);
      card.appendChild(topRow);

      // Row 2: Two quota categories (Gemini / GPT&Claude) — omitted cleanly when global quota viewing is OFF
      if (quotaQueryEnabled) {
        const quotaRow = document.createElement("div");
        quotaRow.className = "acc-quota-grid";
        const groupsByKey = new Map();
        if (Array.isArray(acc.quota?.groups)) {
          acc.quota.groups.forEach((g) => {
            if (g && g.key) groupsByKey.set(g.key, g);
          });
        }
        DEFAULT_GROUPS.forEach((def) => {
          quotaRow.appendChild(buildQuotaGroupCell(def, groupsByKey.get(def.key) || null, nowMs));
        });
        card.appendChild(quotaRow);
      }

      // Row 2.5: Abnormal error detail banner with contextual recovery action
      if (isAbnormal && accStatus.message) {
        const alertBar = document.createElement("div");
        alertBar.className = `acc-item-alert ${accStatus.state === "error" ? "is-error" : "is-warn"}`;
        alertBar.setAttribute("role", "alert");
        if (accStatus.detectedAtMs) {
          alertBar.title = `Checked at ${formatClock(accStatus.detectedAtMs)}`;
        }

        const alertMain = document.createElement("div");
        alertMain.className = "acc-item-alert-main";
        const iconPath =
          accStatus.state === "error"
            ? "M8 2.2a5.8 5.8 0 1 0 0 11.6A5.8 5.8 0 0 0 8 2.2ZM8 5v3.5M8 10.9h.01"
            : "M8 2.4 13.8 12.8H2.2L8 2.4ZM8 6.3v3M8 11.1h.01";
        alertMain.appendChild(createSvgIcon(iconPath, "acc-item-alert-icon"));

        const alertText = document.createElement("span");
        alertText.className = "acc-item-alert-text";
        alertText.textContent = accStatus.message;
        alertMain.appendChild(alertText);
        alertBar.appendChild(alertMain);

        if (accStatus.code === "VALIDATION_REQUIRED" && accStatus.validationUrl) {
          const actionGroup = document.createElement("div");
          actionGroup.className = "acc-item-alert-actions";

          const isOpening = openingValidationIds.has(acc.id);
          const isOpened = openedValidationIds.has(acc.id);
          const verifyBtn = document.createElement("button");
          verifyBtn.type = "button";
          verifyBtn.className = `acc-item-alert-btn${isOpening ? " is-launching" : isOpened ? " is-done" : ""}`;
          verifyBtn.disabled = isOpening;
          if (isOpening) {
            verifyBtn.appendChild(createSvgIcon("M13.3 8a5.3 5.3 0 1 1-1.45-3.65", "acc-alert-spin-icon"));
            const lbl = document.createElement("span");
            lbl.textContent = "Opening…";
            verifyBtn.appendChild(lbl);
          } else if (isOpened) {
            verifyBtn.appendChild(createSvgIcon("M3.2 8.4 6.6 11.6 12.8 4.6", "acc-alert-check-icon"));
            const lbl = document.createElement("span");
            lbl.textContent = "Opened";
            verifyBtn.appendChild(lbl);
          } else {
            const lbl = document.createElement("span");
            lbl.textContent = "Verify";
            verifyBtn.appendChild(lbl);
            verifyBtn.appendChild(createSvgIcon("M5 11 11 5M6.2 5H11v4.8", "acc-alert-arrow-icon"));
          }
          verifyBtn.title = "Open Google verification page for this account";
          verifyBtn.addEventListener("click", () => void handleOpenValidationUrl(acc, accStatus.validationUrl));
          actionGroup.appendChild(verifyBtn);

          const isCopied = copiedValidationIds.has(acc.id);
          const copyBtn = document.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = `acc-item-alert-btn is-icon-only${isCopied ? " is-done" : ""}`;
          copyBtn.disabled = isOpening;
          copyBtn.appendChild(
            createSvgIcon(
              isCopied
                ? "M3.2 8.4 6.6 11.6 12.8 4.6"
                : "M5.5 5.5h6.8a1 1 0 0 1 1 1v6.8a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1ZM3.7 10.5H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v.7",
              isCopied ? "acc-alert-check-icon" : "",
            ),
          );
          copyBtn.title = "Copy verification URL (e.g. for an incognito window)";
          copyBtn.setAttribute("aria-label", "Copy verification URL");
          copyBtn.addEventListener("click", () => void handleCopyValidationUrl(acc, accStatus.validationUrl));
          actionGroup.appendChild(copyBtn);

          alertBar.appendChild(actionGroup);
        } else if (
          accStatus.code === "RT_EXPIRED" ||
          accStatus.code === "MISSING_REFRESH_TOKEN" ||
          (accStatus.code === "AT_EXPIRED" && accStatus.blocking)
        ) {
          const reauthBtn = document.createElement("button");
          reauthBtn.type = "button";
          reauthBtn.className = "acc-item-alert-btn";
          reauthBtn.textContent = "Re-auth";
          reauthBtn.title = "Open OAuth sign-in to obtain fresh credentials";
          reauthBtn.addEventListener("click", () => {
            triggerCardPulse(acc.id);
            openOauthModal();
          });
          alertBar.appendChild(reauthBtn);
        } else if (accStatus.code === "AT_EXPIRED" && !accStatus.blocking) {
          const isRenewing = renewingAtIds.has(acc.id) || refreshingIds.has(acc.id);
          const renewBtn = document.createElement("button");
          renewBtn.type = "button";
          renewBtn.className = `acc-item-alert-btn${isRenewing ? " is-launching" : ""}`;
          renewBtn.disabled = isRenewing;
          if (isRenewing) {
            renewBtn.appendChild(createSvgIcon("M13.3 8a5.3 5.3 0 1 1-1.45-3.65", "acc-alert-spin-icon"));
          }
          const lbl = document.createElement("span");
          lbl.textContent = isRenewing ? "Renewing…" : "Renew AT";
          renewBtn.appendChild(lbl);
          renewBtn.title = "Renew AT using saved RT only (no quota probe, low risk)";
          renewBtn.addEventListener("click", () => {
            triggerCardPulse(acc.id);
            void handleRenewSingleAt(acc);
          });
          alertBar.appendChild(renewBtn);
        }

        card.appendChild(alertBar);
      }

      // Row 3: Action buttons (Switch, Refresh Quota, Enable/Disable, Remark, Export JSON, Delete)
      const actionsRow = document.createElement("div");
      actionsRow.className = "acc-item-actions";

      // 1. Switch button (immediate direct switch without confirmation modal)
      const isSwitchingThis = switchingAccountId === acc.id;
      const isSwitchBlocked =
        accStatus.code === "ACCOUNT_BANNED" ||
        accStatus.code === "RT_EXPIRED" ||
        accStatus.code === "MISSING_REFRESH_TOKEN" ||
        (accStatus.code === "AT_EXPIRED" && accStatus.blocking);
      const switchBtn = document.createElement("button");
      switchBtn.type = "button";
      switchBtn.className = `acc-act-btn is-switch${acc.isCurrent ? " is-active-now" : ""}${isSwitchingThis ? " is-spinning" : ""}`;
      switchBtn.disabled =
        acc.isCurrent || !acc.enabled || isSwitchBlocked || !state.supported || Boolean(switchingAccountId);
      switchBtn.appendChild(createSvgIcon("M3 6h9.5M9.5 3.2L12.5 6l-3 2.8M13 10H3.5M6.5 7.2L3.5 10l3 2.8"));
      const isHotMode = Boolean(state.settings.instantHotSwitch);
      const switchLabel = document.createElement("span");
      switchLabel.textContent = acc.isCurrent
        ? "In Use"
        : isSwitchingThis
          ? (isHotMode ? "Swapping…" : "Switching…")
          : (isHotMode ? "⚡ Hot Swap" : "Switch");
      switchBtn.appendChild(switchLabel);
      switchBtn.title = acc.isCurrent
        ? "Currently active account"
        : !acc.enabled
          ? "Disabled account cannot be switched; enable first"
          : isSwitchBlocked
            ? accStatus.code === "ACCOUNT_BANNED"
              ? "Account is banned/disabled by Google"
              : "Credentials expired or missing RT; re-authorize first"
            : isHotMode
              ? "Hot Swap (High Risk): overwrite credentials live without restarting Antigravity"
              : "Switch to this account and restart Antigravity (resumes running sessions)";
      switchBtn.addEventListener("click", () => void handleSwitchAccountDirect(acc));
      actionsRow.appendChild(switchBtn);

      // 2. Refresh quota button (hidden when global quota viewing is disabled so remaining buttons fill full width)
      if (quotaQueryEnabled) {
        const isRefreshing = refreshingIds.has(acc.id);
        const refreshBtn = document.createElement("button");
        refreshBtn.type = "button";
        refreshBtn.className = `acc-act-btn${isRefreshing ? " is-spinning" : ""}`;
        refreshBtn.disabled = isRefreshing;
        refreshBtn.appendChild(createSvgIcon("M13.3 8a5.3 5.3 0 1 1-1.45-3.65M13.3 2.8v2.7h-2.7"));
        const refreshLabel = document.createElement("span");
        refreshLabel.textContent = isRefreshing ? "Refreshing" : "Refresh";
        refreshBtn.appendChild(refreshLabel);
        refreshBtn.title = acc.isCurrent
          ? "Refresh current account quota"
          : officialActiveOnly
            ? "Auto-syncs quota when switched in"
            : "Refresh this account's quota";
        refreshBtn.addEventListener("click", () => void handleRefreshQuota(acc));
        actionsRow.appendChild(refreshBtn);
      }

      // 3. Enable / Disable toggle button
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = `acc-act-btn is-toggle ${acc.enabled ? "is-on" : "is-off"}`;
      toggleBtn.disabled = togglingIds.has(acc.id);
      toggleBtn.setAttribute("aria-pressed", String(Boolean(acc.enabled)));
      const toggleDot = document.createElement("span");
      toggleDot.className = "acc-toggle-dot";
      toggleDot.setAttribute("aria-hidden", "true");
      const toggleLabel = document.createElement("span");
      toggleLabel.textContent = acc.enabled ? "Enabled" : "Disabled";
      toggleBtn.appendChild(toggleDot);
      toggleBtn.appendChild(toggleLabel);
      toggleBtn.title = acc.enabled ? "Click to disable account" : "Click to enable account";
      toggleBtn.addEventListener("click", () => void handleToggleEnabled(acc));
      actionsRow.appendChild(toggleBtn);

      // 4. Write remark button
      const remarkBtn = document.createElement("button");
      remarkBtn.type = "button";
      remarkBtn.className = "acc-act-btn";
      remarkBtn.appendChild(createSvgIcon("M11.6 2.8l1.6 1.6-7.4 7.4-2.2.6.6-2.2 7.4-7.4Z"));
      const remarkLabel = document.createElement("span");
      remarkLabel.textContent = "Remark";
      remarkBtn.appendChild(remarkLabel);
      remarkBtn.title = acc.remark ? `Edit remark (current: ${acc.remark})` : "Add account remark";
      remarkBtn.addEventListener("click", () => openRemarkModal(acc));
      actionsRow.appendChild(remarkBtn);

      // 5. Export JSON button
      const exportBtn = document.createElement("button");
      exportBtn.type = "button";
      exportBtn.className = "acc-act-btn";
      exportBtn.appendChild(createSvgIcon("M8 10.6V3.2M5.2 5.8 8 3l2.8 2.8M2.8 11.4v1.4a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.4"));
      const exportLabel = document.createElement("span");
      exportLabel.textContent = "Export JSON";
      exportBtn.appendChild(exportLabel);
      exportBtn.title = "Export full credentials JSON (for backup/migration)";
      exportBtn.addEventListener("click", () => void handleExportJson(acc));
      actionsRow.appendChild(exportBtn);

      // 6. Delete button
      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "acc-act-btn is-danger";
      deleteBtn.appendChild(createSvgIcon("M3.2 4.5h9.6M6.2 4.5V3.1a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v1.4M4.8 4.5l.5 8.2a1 1 0 0 0 1 .9h3.4a1 1 0 0 0 1-.9l.5-8.2"));
      const deleteLabel = document.createElement("span");
      deleteLabel.textContent = "Delete";
      deleteBtn.appendChild(deleteLabel);
      deleteBtn.title = "Delete account from local vault";
      deleteBtn.addEventListener("click", () => openDeleteModal(acc));
      actionsRow.appendChild(deleteBtn);

      card.appendChild(actionsRow);
      listEl.appendChild(card);
    });
  }

  function getVisibleSortFields() {
    return SORT_FIELDS.filter(
      (f) => quotaQueryEnabled || (f.key !== "gemini" && f.key !== "gpt_claude"),
    );
  }

  function getEffectiveSortBy() {
    const raw = state.settings.sortBy || "lastUsed";
    if (!quotaQueryEnabled && (raw === "gemini" || raw === "gpt_claude")) {
      return "lastUsed";
    }
    return raw;
  }

  function renderSortControls() {
    const effectiveSortBy = getEffectiveSortBy();
    const curField =
      SORT_FIELDS.find((f) => f.key === effectiveSortBy) || SORT_FIELDS[SORT_FIELDS.length - 1];
    const isAsc = state.settings.sortOrder === "asc";
    if (sortBtnLabel) {
      sortBtnLabel.textContent = `Sort: ${curField.shortLabel} ${isAsc ? "↑" : "↓"}`;
    }
    if (sortMenu) {
      sortMenu.querySelectorAll("[data-sort-order]").forEach((btn) => {
        const active = btn.getAttribute("data-sort-order") === state.settings.sortOrder;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      sortMenu.querySelectorAll("[data-sort-by]").forEach((btn) => {
        const key = btn.getAttribute("data-sort-by");
        const isQuotaSort = key === "gemini" || key === "gpt_claude";
        btn.hidden = !quotaQueryEnabled && isQuotaSort;
        const active = key === effectiveSortBy;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
  }

  function renderQuotaSummaryCard({ force = false } = {}) {
    if (!summaryCardEl || !summaryGridEl) return;
    if (!quotaQueryEnabled) {
      summaryCardEl.hidden = true;
      summaryGridEl.innerHTML = "";
      lastSummaryRenderSig = "";
      return;
    }
    const allAccounts = getGroupFilteredAccounts();
    if (allAccounts.length === 0) {
      summaryCardEl.hidden = true;
      summaryGridEl.innerHTML = "";
      lastSummaryRenderSig = "";
      return;
    }

    const nowMs = Date.now();
    const enabledAccounts = allAccounts.filter((acc) => acc && acc.enabled !== false);
    const abnormalCount = allAccounts.filter((acc) => resolveAccountStatus(acc, nowMs).state !== "healthy").length;
    const pool = enabledAccounts.filter((acc) => !resolveAccountStatus(acc, nowMs).blocking);
    summaryCardEl.hidden = false;

    const groupPrefix = activeGroup !== ALL_GROUPS_KEY ? `Group "${activeGroup}" · ` : "";
    if (summaryMetaEl) {
      const baseText =
        enabledAccounts.length === allAccounts.length
          ? `${groupPrefix}${allAccounts.length} account(s)`
          : `${groupPrefix}Enabled ${enabledAccounts.length} / ${allAccounts.length}`;
      summaryMetaEl.textContent = abnormalCount > 0 ? `${baseText} · ${abnormalCount} abnormal` : baseText;
    }
    const totalPoolCapPct = pool.reduce((sum, item) => sum + resolveAccQuotaWeight(item) * 100, 0);
    if (summaryHintEl) {
      summaryHintEl.textContent = `Total Capacity ${totalPoolCapPct}%`;
    }

    const aggregateBucket = (groupKey, field) => {
      let sumPct = 0;
      let totalCapPct = 0;
      let counted = 0;
      let resetPassedCount = 0;

      for (const acc of pool) {
        const groups = Array.isArray(acc?.quota?.groups) ? acc.quota.groups : [];
        const g = groups.find((item) => item && item.key === groupKey) || null;
        const b = g ? g[field] : null;
        if (!b || b.disabled) continue;

        const isResetPassed = Boolean(
          b.resetPassed || (!b.isFull && b.resetTimeMs && b.resetTimeMs <= nowMs),
        );
        let pct = null;
        if (isResetPassed) {
          pct = 100;
          resetPassedCount += 1;
        } else if (
          b.remainingPct !== null &&
          b.remainingPct !== undefined &&
          Number.isFinite(Number(b.remainingPct))
        ) {
          pct = Math.max(0, Math.min(100, Number(b.remainingPct)));
        }

        if (pct !== null) {
          const weight = resolveAccQuotaWeight(acc);
          sumPct += pct * weight;
          totalCapPct += 100 * weight;
          counted += 1;
        }
      }

      if (counted === 0 || totalCapPct <= 0) {
        return {
          hasData: false,
          sumPct: 0,
          totalCapPct: 0,
          ratioPct: 0,
          counted: 0,
          resetPassedCount: 0,
        };
      }

      const ratioPct = Math.max(0, Math.min(100, (sumPct / totalCapPct) * 100));
      return {
        hasData: true,
        sumPct: Math.round(sumPct),
        totalCapPct,
        ratioPct,
        counted,
        resetPassedCount,
      };
    };

    const resolveTotalTone = (agg) => {
      if (!agg || !agg.hasData) return "is-na";
      if (agg.ratioPct < 20) return "is-danger";
      if (agg.ratioPct < 50) return "is-warn";
      return "is-healthy";
    };

    const aggByKey = DEFAULT_GROUPS.map((def) => ({
      def,
      agg5h: aggregateBucket(def.key, "fiveHour"),
      aggWeekly: aggregateBucket(def.key, "weekly"),
    }));
    const summarySig = JSON.stringify({
      activeGroup,
      total: allAccounts.length,
      enabled: enabledAccounts.length,
      abnormal: abnormalCount,
      pool: pool.length,
      totalPoolCapPct,
      aggs: aggByKey.map((x) => [x.agg5h, x.aggWeekly]),
    });
    if (!force && summarySig === lastSummaryRenderSig) return;
    lastSummaryRenderSig = summarySig;

    summaryGridEl.innerHTML = "";
    aggByKey.forEach(({ def, agg5h, aggWeekly }) => {

      const cell = document.createElement("div");
      cell.className = "acc-quota-cell acc-summary-cell";
      cell.setAttribute("data-quota-group", def.key);

      const head = document.createElement("div");
      head.className = "acc-quota-head";
      const dot = document.createElement("span");
      dot.className = `quota-group-dot is-${def.key}`;
      dot.setAttribute("aria-hidden", "true");
      const name = document.createElement("span");
      name.className = "acc-quota-name";
      name.textContent = def.label;
      head.appendChild(dot);
      head.appendChild(name);
      cell.appendChild(head);

      const buildTotalLine = (winLabel, agg) => {
        const tone = resolveTotalTone(agg);
        const row = document.createElement("div");
        row.className = `acc-quota-line acc-summary-line ${tone}`;

        const lbl = document.createElement("span");
        lbl.className = "acc-quota-win";
        lbl.textContent = winLabel;

        const track = document.createElement("span");
        track.className = "acc-quota-bar";
        const fill = document.createElement("span");
        fill.className = "acc-quota-bar-fill";
        fill.style.width = agg.hasData ? `${agg.ratioPct.toFixed(1)}%` : "0%";
        track.appendChild(fill);

        const pctEl = document.createElement("span");
        pctEl.className = "acc-quota-pct acc-summary-pct";
        pctEl.textContent = agg.hasData ? `${agg.sumPct}/${agg.totalCapPct}%` : "—";

        row.appendChild(lbl);
        row.appendChild(track);
        row.appendChild(pctEl);
        return row;
      };

      cell.appendChild(buildTotalLine("5h", agg5h));
      cell.appendChild(buildTotalLine("Wk", aggWeekly));

      const tipLines = [`${def.label} · Enabled accounts total`];
      const pushAggTip = (label, agg) => {
        if (!agg.hasData) {
          tipLines.push(`${label}: No data`);
          return;
        }
        const avg = Math.round(agg.ratioPct);
        const resetNote = agg.resetPassedCount > 0 ? ` (incl. ${agg.resetPassedCount} past reset counted as 100%)` : "";
        tipLines.push(`${label}: ${agg.sumPct}% / ${agg.totalCapPct}% (avg ${avg}% · ${agg.counted} account(s))${resetNote}`);
      };
      pushAggTip("5h", agg5h);
      pushAggTip("Weekly", aggWeekly);
      cell.title = tipLines.join("\n");

      summaryGridEl.appendChild(cell);
    });
  }

  function renderFilterBar() {
    if (!filterBarEl) return;
    const totalAccounts = Array.isArray(state.accounts) ? state.accounts : [];
    if (totalAccounts.length === 0) {
      filterBarEl.hidden = true;
      return;
    }
    filterBarEl.hidden = false;
    const allAccounts = getGroupFilteredAccounts();
    const nowMs = Date.now();
    let healthyCount = 0;
    let abnormalCount = 0;
    let enabledBlockingCount = 0;
    let renewableAtCount = 0;
    for (const acc of allAccounts) {
      const st = resolveAccountStatus(acc, nowMs);
      if (st.state === "healthy") {
        healthyCount += 1;
      } else {
        abnormalCount += 1;
        if (acc.enabled !== false && !acc.isCurrent && st.blocking) {
          enabledBlockingCount += 1;
        }
        if (acc.enabled !== false && st.code === "AT_EXPIRED" && !st.blocking) {
          renewableAtCount += 1;
        }
      }
    }
    if (filterCountAllEl) filterCountAllEl.textContent = String(allAccounts.length);
    if (filterCountHealthyEl) filterCountHealthyEl.textContent = String(healthyCount);
    if (filterCountAbnormalEl) filterCountAbnormalEl.textContent = String(abnormalCount);

    if (filterGroupEl) {
      filterGroupEl.querySelectorAll("[data-acc-filter]").forEach((btn) => {
        const key = btn.getAttribute("data-acc-filter") || "all";
        const active = key === activeFilter;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
        if (key === "abnormal") {
          btn.classList.toggle("has-abnormal", abnormalCount > 0);
        }
      });
    }
    if (renewAtBtn) {
      renewAtBtn.hidden = renewableAtCount === 0 && !batchRenewingAt;
      renewAtBtn.disabled = batchRenewingAt || batchRefreshing;
      renewAtBtn.classList.toggle("is-spinning", batchRenewingAt);
    }
    if (renewAtLabelEl) {
      renewAtLabelEl.textContent = batchRenewingAt
        ? renewAtProgressText || "Renewing AT…"
        : `Refresh AT (${renewableAtCount})`;
    }
    if (batchRefreshBtn) {
      batchRefreshBtn.hidden = !quotaQueryEnabled;
      batchRefreshBtn.disabled = batchRefreshing || batchRenewingAt;
      batchRefreshBtn.classList.toggle("is-spinning", batchRefreshing);
      if (officialActiveOnly) {
        batchRefreshBtn.title = "Refresh current account quota";
      }
    }
    if (batchRefreshLabelEl) {
      batchRefreshLabelEl.textContent = batchRefreshing
        ? batchProgressText || "Checking…"
        : officialActiveOnly
          ? "Refresh Current"
          : "Check All";
    }
    if (disableAbnormalBtn) {
      disableAbnormalBtn.hidden = enabledBlockingCount === 0;
      disableAbnormalBtn.disabled = batchRefreshing || batchRenewingAt;
    }
    if (disableAbnormalLabelEl) {
      disableAbnormalLabelEl.textContent = `Disable Abnormal (${enabledBlockingCount})`;
    }
  }

  function applyAntiBanUi() {
    const accountsLockTip = "Multi-account is disabled by current anti-ban mode. Disable anti-ban in the Other tab to use it.";
    if (antiBanBannerEl) {
      antiBanBannerEl.hidden = !antiBanMode;
    }
    if (panelEl) {
      panelEl.classList.toggle("is-antiban-locked", antiBanMode);
      panelEl
        .querySelectorAll(".acc-toolbar-card, .acc-summary-card, .acc-group-bar, .acc-filter-bar, .acc-list")
        .forEach((el) => {
          el.classList.toggle("is-antiban-locked", antiBanMode);
          if (antiBanMode) {
            el.setAttribute("data-antiban-lock-tip", accountsLockTip);
          } else {
            el.removeAttribute("data-antiban-lock-tip");
          }
        });
    }
    if (antiBanMode) {
      closeAllModals();
    }
    [
      oauthBtn,
      importBtn,
      settingsBtn,
      sortBtn,
      hotSwitchQuickBtn,
      rollbackBtn,
      addGroupToggleBtn,
      renewAtBtn,
      batchRefreshBtn,
      disableAbnormalBtn,
    ].forEach((btn) => {
      if (btn) {
        btn.disabled = antiBanMode || btn.disabled;
        if (!antiBanMode && btn !== renewAtBtn && btn !== batchRefreshBtn && btn !== disableAbnormalBtn) {
          btn.disabled = false;
        }
        btn.classList.toggle("is-antiban-disabled", antiBanMode);
        if (antiBanMode) {
          btn.setAttribute("data-antiban-lock-tip", accountsLockTip);
        } else {
          btn.removeAttribute("data-antiban-lock-tip");
        }
      }
    });
  }

  const ACC_VIEW_STORAGE_KEY = "agy_acc_view_mode";
  const ACC_VIEW_ORDER = ["list", "card", "compact"];
  const ACC_VIEW_LABELS = { list: "List", card: "Card", compact: "Compact" };
  let accViewMode = "list";
  try {
    const savedView = typeof window !== "undefined" ? window.localStorage?.getItem?.(ACC_VIEW_STORAGE_KEY) : "";
    if (savedView === "list" || savedView === "card" || savedView === "compact") {
      accViewMode = savedView;
    }
  } catch {
    accViewMode = "list";
  }

  function applyAccViewMode(nextMode, { persist = false } = {}) {
    const mode = nextMode === "card" || nextMode === "compact" ? nextMode : "list";
    accViewMode = mode;
    if (listEl) {
      listEl.setAttribute("data-acc-view", mode);
      listEl.classList.toggle("is-view-list", mode === "list");
      listEl.classList.toggle("is-view-card", mode === "card");
      listEl.classList.toggle("is-view-compact", mode === "compact");
    }
    if (viewCycleBtnEl) {
      const nextIdx = (ACC_VIEW_ORDER.indexOf(mode) + 1) % ACC_VIEW_ORDER.length;
      const nextKey = ACC_VIEW_ORDER[nextIdx];
      viewCycleBtnEl.setAttribute("data-acc-view", mode);
      viewCycleBtnEl.title = `Current: ${ACC_VIEW_LABELS[mode]} view (click for ${ACC_VIEW_LABELS[nextKey]} view)`;
      viewCycleBtnEl.setAttribute("aria-label", viewCycleBtnEl.title);
      viewCycleBtnEl.querySelectorAll(".acc-view-icon").forEach((svg) => {
        svg.hidden = !svg.classList.contains(`is-${mode}`);
      });
    }
    if (persist) {
      try {
        window?.localStorage?.setItem?.(ACC_VIEW_STORAGE_KEY, mode);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  if (viewCycleBtnEl) {
    const onViewCycleClick = () => {
      const nextIdx = (ACC_VIEW_ORDER.indexOf(accViewMode) + 1) % ACC_VIEW_ORDER.length;
      applyAccViewMode(ACC_VIEW_ORDER[nextIdx], { persist: true });
    };
    viewCycleBtnEl.addEventListener("click", onViewCycleClick);
    cleanups.push(() => viewCycleBtnEl.removeEventListener("click", onViewCycleClick));
  }
  applyAccViewMode(accViewMode, { persist: false });

  function renderAll({ force = true } = {}) {
    if (panelEl) {
      panelEl.classList.toggle("is-quota-disabled", !quotaQueryEnabled);
    }
    renderHeaderMeta();
    renderSortControls();
    renderGroupBar();
    renderQuotaSummaryCard({ force });
    renderStatusBanner();
    renderFilterBar();
    renderAccountList({ force });
    applyAntiBanUi();
  }

  async function persistSettingsPatch(patch, { silent = true } = {}) {
    try {
      const res = await requestJson("/api/accounts/settings", {
        method: "POST",
        body: JSON.stringify(patch),
      });
      if (res?.settings) {
        state.settings = { ...state.settings, ...res.settings };
      }
      return res;
    } catch (err) {
      if (!silent) {
        onToast?.(err?.message || "Failed to save settings", "error");
      }
      return null;
    }
  }

  async function refresh({ silent = false } = {}) {
    if (destroyed || loading || antiBanMode) return null;
    loading = true;
    try {
      const data = await requestJson("/api/accounts", { method: "GET" });
      if (destroyed) return null;
      state.supported = data.supported !== false;
      state.dpapiProtected = Boolean(data.dpapiProtected);
      if (typeof data.quotaQueryEnabled === "boolean") {
        quotaQueryEnabled = data.quotaQueryEnabled;
      }
      if (typeof data.officialActiveOnly === "boolean") {
        officialActiveOnly = data.officialActiveOnly;
      }
      state.currentEmail = String(data.currentEmail || "");
      state.hasLiveCredential = Boolean(data.hasLiveCredential);
      state.accounts = Array.isArray(data.accounts) ? data.accounts : [];
      if (Array.isArray(data.groups) && data.groups.length > 0) {
        state.groups = data.groups;
      }
      if (Array.isArray(data.builtinGroups) && data.builtinGroups.length > 0) {
        state.builtinGroups = data.builtinGroups;
      }
      if (data.settings && typeof data.settings === "object") {
        state.settings = {
          quotaRefreshIntervalMin:
            data.settings.quotaRefreshIntervalMin !== undefined
              ? Number(data.settings.quotaRefreshIntervalMin)
              : 5,
          autoSwitchTarget: String(data.settings.autoSwitchTarget || "gemini"),
          autoSwitchEnabled: Boolean(data.settings.autoSwitchEnabled),
          instantHotSwitch: Boolean(data.settings.instantHotSwitch),
          backgroundRefreshInactive: Boolean(data.settings.backgroundRefreshInactive),
          sortBy: String(data.settings.sortBy || "lastUsed"),
          sortOrder: data.settings.sortOrder === "asc" ? "asc" : "desc",
        };
      }
      state.backupCount = Number(data.backupCount || 0);
      state.lastTransaction = data.lastTransaction || null;
      state.pendingResume = data.pendingResume || null;
      state.pendingOauth = data.pendingOauth || null;

      // Notify once if post-restart auto-resume, OAuth capture, or auto-switch just happened
      const rr = data.lastResumeResult;
      if (rr && Number(rr.resumedAtMs) > lastNotifiedResumeMs) {
        lastNotifiedResumeMs = Number(rr.resumedAtMs);
        if (rr.ok) {
          onToast?.(`Switched to ${rr.targetEmail || "new account"} and resumed active session`, "success");
        } else if (rr.error) {
          onToast?.(`Auto-resume notice: ${rr.error}`, "error");
        }
      }
      const oc = data.lastOauthCaptureResult;
      if (oc && Number(oc.capturedAtMs) > lastNotifiedOauthMs) {
        lastNotifiedOauthMs = Number(oc.capturedAtMs);
        if (oc.ok) {
          onToast?.(`Auto-captured new account via OAuth: ${oc.email}`, "success");
        }
      }
      const asr = data.lastAutoSwitchResult;
      if (asr && Number(asr.atMs) > lastNotifiedAutoSwitchMs) {
        lastNotifiedAutoSwitchMs = Number(asr.atMs);
        if (asr.ok) {
          const reasonPrefix =
            asr.triggerReason === "quota_error"
              ? "Empty quota error detected"
              : asr.triggerReason === "weekly"
                ? "Weekly quota exhausted"
                : "5h quota exhausted";
          onToast?.(`${reasonPrefix}; auto-switched to highest-quota account: ${asr.toEmail}`, "info");
        } else if (asr.message) {
          onToast?.(asr.message, "error");
        }
      }

      renderAll({ force: !silent });
      syncPolling();
      return data;
    } catch (err) {
      if (!silent) {
        onToast?.(err?.message || "Failed to load accounts", "error");
      }
      return null;
    } finally {
      loading = false;
    }
  }

  function syncPolling() {
    const needFastPoll = Boolean(state.pendingResume || state.pendingOauth);
    const shouldPoll = !antiBanMode && (tabActive || needFastPoll) && !destroyed;
    const targetMs = needFastPoll ? FAST_POLL_INTERVAL_MS : IDLE_POLL_INTERVAL_MS;
    if (!shouldPoll) {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
        pollIntervalMs = 0;
      }
      return;
    }
    if (pollTimer && pollIntervalMs === targetMs) return;
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    pollIntervalMs = targetMs;
    pollTimer = setInterval(() => {
      if (destroyed) return;
      if (tabActive || state.pendingResume || state.pendingOauth) {
        void refresh({ silent: true });
      }
    }, targetMs);
  }

  function openOauthModal() {
    if (antiBanMode) return;
    resetDirectOauthUI();
    if (oauthCurrentHintEl) {
      oauthCurrentHintEl.textContent = state.currentEmail
        ? `Signed in as ${state.currentEmail}. Click below to encrypt, save, and sync live quota.`
        : state.hasLiveCredential
          ? "Detected local Antigravity login; click 'Save Current' below to identify and sync quota."
          : "No active login detected. Sign in to Antigravity first, or use 'Sign In via Browser' below.";
    }
    if (captureRemarkInput) captureRemarkInput.value = "";
    populateGroupSelect(
      captureGroupSelect,
      activeGroup !== ALL_GROUPS_KEY ? activeGroup : DEFAULT_ACCOUNT_GROUP,
    );
    openModal("oauth");
  }

  async function handleCaptureCurrent() {
    if (captureCurrentBtn) captureCurrentBtn.disabled = true;
    try {
      const remark = captureRemarkInput ? captureRemarkInput.value.trim() : "";
      const group = captureGroupSelect ? captureGroupSelect.value : DEFAULT_ACCOUNT_GROUP;
      const res = await requestJson("/api/accounts/capture", {
        method: "POST",
        body: JSON.stringify({ remark, group }),
      });
      closeModal("oauth");
      onToast?.(
        res.isNew
          ? `Encrypted & saved account: ${res.account?.email || ""}`
          : `Updated credentials & quota: ${res.account?.email || ""}`,
        "success",
      );
      await refresh({ silent: false });
    } catch (err) {
      onToast?.(err?.message || "Failed to capture current account", "error");
    } finally {
      if (captureCurrentBtn) captureCurrentBtn.disabled = false;
    }
  }

  async function handleStartDirectOauth() {
    if (startDirectOauthBtn) startDirectOauthBtn.disabled = true;
    try {
      const remark = captureRemarkInput ? captureRemarkInput.value.trim() : "";
      const group = captureGroupSelect ? captureGroupSelect.value : DEFAULT_ACCOUNT_GROUP;
      const res = await requestJson("/api/accounts/oauth-direct/start", {
        method: "POST",
        body: JSON.stringify({ remark, group }),
      });
      if (directOauthInitialRow) directOauthInitialRow.hidden = true;
      if (directOauthProgress) directOauthProgress.hidden = false;
      if (directOauthRetryLink && res.authUrl) {
        directOauthRetryLink.href = res.authUrl;
      }
      if (directOauthStatusText) {
        directOauthStatusText.textContent = "Authorization page opened in browser; waiting for sign-in…";
      }

      if (directOauthPollTimer) clearInterval(directOauthPollTimer);
      directOauthPollTimer = setInterval(async () => {
        try {
          const pollRes = await requestJson("/api/accounts/oauth-direct/status");
          if (pollRes.status === "exchanging_token") {
            if (directOauthStatusText) {
              directOauthStatusText.textContent = "Received Google callback; exchanging tokens and sealing vault…";
            }
          } else if (pollRes.status === "success") {
            clearInterval(directOauthPollTimer);
            directOauthPollTimer = null;
            closeModal("oauth");
            resetDirectOauthUI();
            const email = pollRes.result?.account?.email || "";
            onToast?.(
              pollRes.result?.isNew
                ? `🎉 Account ${email} authorized and saved to vault!`
                : `🎉 Account ${email} credentials updated & synced!`,
              "success",
            );
            await refresh({ silent: true });
          } else if (pollRes.status === "error" || pollRes.status === "timeout") {
            clearInterval(directOauthPollTimer);
            directOauthPollTimer = null;
            resetDirectOauthUI();
            onToast?.(pollRes.error || "Authorization incomplete", "error");
          }
        } catch {}
      }, 1500);
    } catch (err) {
      resetDirectOauthUI();
      onToast?.(err?.message || "Failed to start browser OAuth", "error");
    }
  }

  async function handleCancelDirectOauth() {
    try {
      await requestJson("/api/accounts/oauth-direct/cancel", { method: "POST" });
    } catch {}
    resetDirectOauthUI();
    onToast?.("OAuth authorization cancelled", "info");
  }

  async function handleStartOfficialOauth() {
    await handleStartDirectOauth();
  }

  function openImportModal() {
    if (antiBanMode) return;
    if (importTextarea) importTextarea.value = "";
    if (importEmailInput) importEmailInput.value = "";
    if (importRemarkInput) importRemarkInput.value = "";
    populateGroupSelect(
      importGroupSelect,
      activeGroup !== ALL_GROUPS_KEY ? activeGroup : DEFAULT_ACCOUNT_GROUP,
    );
    if (importErrorEl) {
      importErrorEl.textContent = "";
      importErrorEl.hidden = true;
    }
    openModal("import");
    importTextarea?.focus?.();
  }

  async function handleImportSubmit() {
    const rawInput = importTextarea ? importTextarea.value.trim() : "";
    if (!rawInput) {
      if (importErrorEl) {
        importErrorEl.textContent = "Please paste account JSON or refresh_token first";
        importErrorEl.hidden = false;
      }
      return;
    }
    if (importErrorEl) importErrorEl.hidden = true;
    if (importSubmitBtn) importSubmitBtn.disabled = true;
    try {
      const selectedGroup = importGroupSelect ? importGroupSelect.value : DEFAULT_ACCOUNT_GROUP;
      const res = await requestJson("/api/accounts/import", {
        method: "POST",
        body: JSON.stringify({
          rawInput,
          email: importEmailInput ? importEmailInput.value.trim() : "",
          remark: importRemarkInput ? importRemarkInput.value.trim() : "",
          group: selectedGroup !== DEFAULT_ACCOUNT_GROUP ? selectedGroup : "",
        }),
      });
      closeModal("import");
      onToast?.(
        `Import complete: ${res.addedCount || 0} added, ${res.updatedCount || 0} updated`,
        "success",
      );
      await refresh({ silent: false });
    } catch (err) {
      if (importErrorEl) {
        importErrorEl.textContent = err?.message || "Import failed";
        importErrorEl.hidden = false;
      }
    } finally {
      if (importSubmitBtn) importSubmitBtn.disabled = false;
    }
  }

  async function handleSwitchAccountDirect(acc) {
    if (antiBanMode || !acc || !acc.id || switchingAccountId) return;
    switchingAccountId = acc.id;
    renderAccountList();
    try {
      const res = await requestJson("/api/accounts/switch", {
        method: "POST",
        body: JSON.stringify({
          accountId: acc.id,
          autoResume: true,
          resumePrompt: DEFAULT_RESUME_PROMPT,
        }),
      });
      if (res?.hotSwapped) {
        switchingAccountId = "";
        const modelHint = Number(res.modelCount || 0) > 0 ? `, ${res.modelCount} model(s)` : "";
        const uiHint = res.noLiveHub
          ? " (no running language server detected; credentials written)"
          : res.uiSynced
            ? ` (UI & models synced${modelHint})`
            : ` (backend active${modelHint}; avatar refreshes on next poll without CDP)`;
        onToast?.(`⚡ Hot-swapped to ${res.targetEmail || acc.email}${uiHint}`, "success");
        await refresh({ silent: true });
        return;
      }
      const count = Number(res.autoResumeCount || 0);
      onToast?.(
        count > 0
          ? `Switching to ${acc.email} and restarting (will resume ${count} running session(s))…`
          : `Switching to ${acc.email} and restarting Antigravity…`,
        "info",
      );
    } catch (err) {
      switchingAccountId = "";
      renderAccountList();
      onToast?.(err?.message || "Failed to switch account", "error");
    }
  }

  async function handleToggleEnabled(acc) {
    if (togglingIds.has(acc.id)) return;
    togglingIds.add(acc.id);
    renderAccountList();
    try {
      const nextEnabled = !acc.enabled;
      const res = await requestJson("/api/accounts/toggle", {
        method: "POST",
        body: JSON.stringify({ accountId: acc.id, enabled: nextEnabled }),
      });
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && res.account) {
        state.accounts[idx] = res.account;
      }
      onToast?.(nextEnabled ? `Enabled ${acc.email}` : `Disabled ${acc.email}`, "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to update account status", "error");
    } finally {
      togglingIds.delete(acc.id);
      renderQuotaSummaryCard();
      renderFilterBar();
      renderAccountList();
    }
  }

  function openRemarkModal(acc) {
    activeRemarkAccount = acc;
    if (remarkEmailLabelEl) remarkEmailLabelEl.textContent = `Account: ${acc.email}`;
    if (remarkInput) remarkInput.value = acc.remark || "";
    openModal("remark");
    remarkInput?.focus?.();
    remarkInput?.select?.();
  }

  async function handleSaveRemark() {
    if (!activeRemarkAccount) return;
    if (remarkSaveBtn) remarkSaveBtn.disabled = true;
    try {
      const remark = remarkInput ? remarkInput.value.trim() : "";
      const res = await requestJson("/api/accounts/remark", {
        method: "POST",
        body: JSON.stringify({ accountId: activeRemarkAccount.id, remark }),
      });
      const idx = state.accounts.findIndex((a) => a.id === activeRemarkAccount.id);
      if (idx >= 0 && res.account) {
        state.accounts[idx] = res.account;
      }
      closeModal("remark");
      renderAccountList({ force: true });
      onToast?.("Account remark saved", "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to save remark", "error");
    } finally {
      if (remarkSaveBtn) remarkSaveBtn.disabled = false;
    }
  }

  async function handleChangeAccountGroup(acc, nextGroup) {
    if (!acc || !acc.id || updatingGroupIds.has(acc.id)) return;
    updatingGroupIds.add(acc.id);
    try {
      const res = await requestJson("/api/accounts/group", {
        method: "POST",
        body: JSON.stringify({ accountId: acc.id, group: nextGroup }),
      });
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && res.account) {
        state.accounts[idx] = res.account;
      }
      if (Array.isArray(res.groups) && res.groups.length > 0) {
        state.groups = res.groups;
      }
      onToast?.(`Moved ${acc.email} to group "${res.account?.group || nextGroup}"`, "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to change group", "error");
    } finally {
      updatingGroupIds.delete(acc.id);
      renderAll({ force: true });
    }
  }

  async function handleChangeAccountTier(acc, nextTier) {
    if (!acc || !acc.id || updatingTierIds.has(acc.id)) return;
    updatingTierIds.add(acc.id);
    try {
      const res = await requestJson("/api/accounts/tier", {
        method: "POST",
        body: JSON.stringify({ accountId: acc.id, tier: nextTier }),
      });
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && res.account) {
        state.accounts[idx] = res.account;
      }
      const savedTier = normalizeAccTier(res.account?.tier ?? nextTier);
      const label = savedTier ? ACCOUNT_TIER_LABELS[savedTier] || savedTier : "Auto";
      onToast?.(`Updated ${acc.email} tier: ${label}`, "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to update tier", "error");
    } finally {
      updatingTierIds.delete(acc.id);
      renderAll({ force: true });
    }
  }

  function closeAddGroupForm() {
    if (addGroupForm) addGroupForm.hidden = true;
    if (addGroupToggleBtn) addGroupToggleBtn.hidden = false;
    if (addGroupInput) addGroupInput.value = "";
  }

  function openAddGroupForm() {
    if (addGroupToggleBtn) addGroupToggleBtn.hidden = true;
    if (addGroupForm) addGroupForm.hidden = false;
    if (addGroupInput) {
      addGroupInput.value = "";
      addGroupInput.focus?.();
    }
  }

  async function handleAddGroupSubmit() {
    const rawName = addGroupInput ? addGroupInput.value.trim() : "";
    if (!rawName) {
      onToast?.("Please enter a group name", "error");
      addGroupInput?.focus?.();
      return;
    }
    if (addGroupSubmitBtn) addGroupSubmitBtn.disabled = true;
    try {
      const res = await requestJson("/api/accounts/groups", {
        method: "POST",
        body: JSON.stringify({ action: "add", name: rawName }),
      });
      if (Array.isArray(res.groups) && res.groups.length > 0) {
        state.groups = res.groups;
      }
      closeAddGroupForm();
      syncModalGroupSelects();
      renderGroupBar();
      renderAccountList({ force: true });
      onToast?.(`Created group "${res.group || rawName}"`, "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to create group", "error");
    } finally {
      if (addGroupSubmitBtn) addGroupSubmitBtn.disabled = false;
    }
  }

  async function handleDeleteGroup(groupName) {
    if (!groupName || groupName.toLowerCase() === DEFAULT_ACCOUNT_GROUP) return;
    try {
      const res = await requestJson("/api/accounts/groups", {
        method: "POST",
        body: JSON.stringify({ action: "delete", name: groupName }),
      });
      if (Array.isArray(res.groups) && res.groups.length > 0) {
        state.groups = res.groups;
      }
      if (Array.isArray(res.accounts)) {
        state.accounts = res.accounts;
      }
      if (activeGroup !== ALL_GROUPS_KEY && activeGroup.toLowerCase() === groupName.toLowerCase()) {
        activeGroup = ALL_GROUPS_KEY;
      }
      syncModalGroupSelects();
      renderAll({ force: true });
      const moved = Number(res.movedCount || 0);
      onToast?.(
        moved > 0
          ? `Deleted group "${groupName}"; moved ${moved} account(s) to default`
          : `Deleted group "${groupName}"`,
        "success",
      );
    } catch (err) {
      onToast?.(err?.message || "Failed to delete group", "error");
    }
  }

  async function handleExportJson(acc) {
    try {
      const res = await requestJson("/api/accounts/export", {
        method: "POST",
        body: JSON.stringify({ accountId: acc.id }),
      });
      activeExportPayload = {
        filename: res.filename || "agy-account.json",
        jsonText: res.jsonText || JSON.stringify(res.data || {}, null, 2),
      };
      if (exportTextarea) exportTextarea.value = activeExportPayload.jsonText;
      openModal("export");
    } catch (err) {
      onToast?.(err?.message || "Failed to export JSON", "error");
    }
  }

  async function handleRefreshQuota(acc, { silentToast = false } = {}) {
    if (!quotaQueryEnabled) {
      return { ok: false, skipped: true };
    }
    if (refreshingIds.has(acc.id)) return { ok: false, skipped: true };
    refreshingIds.add(acc.id);
    renderAccountList();
    try {
      const res = await requestJson("/api/accounts/refresh-quota", {
        method: "POST",
        body: JSON.stringify({ accountId: acc.id }),
      });
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && res.account) {
        state.accounts[idx] = res.account;
      }
      if (!silentToast) {
        onToast?.(res.message || "Refreshed account quota", res.mode === "live" ? "success" : "info");
      }
      return { ok: true, account: res.account || null };
    } catch (err) {
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && err?.data?.account) {
        state.accounts[idx] = err.data.account;
      }
      if (!silentToast) {
        onToast?.(err?.message || "Failed to refresh quota", "error");
      }
      return { ok: false, error: err?.message || "Failed to refresh quota", code: err?.data?.code || "" };
    } finally {
      refreshingIds.delete(acc.id);
      renderQuotaSummaryCard();
      renderFilterBar();
      renderAccountList();
    }
  }

  function triggerCardPulse(accountId) {
    if (!accountId) return;
    pulsingCardIds.add(accountId);
    renderAccountList();
    setTimeout(() => {
      if (destroyed) return;
      pulsingCardIds.delete(accountId);
      const cardEl = listEl?.querySelector?.(`[data-account-id="${accountId}"]`);
      if (cardEl) cardEl.classList.remove("is-trigger-pulse");
    }, 560);
  }

  async function handleOpenValidationUrl(acc, fallbackUrl = "") {
    if (!acc || !acc.id || openingValidationIds.has(acc.id)) return;
    openingValidationIds.add(acc.id);
    openedValidationIds.delete(acc.id);
    pulsingCardIds.add(acc.id);
    renderAccountList();
    setTimeout(() => {
      if (destroyed) return;
      pulsingCardIds.delete(acc.id);
      const cardEl = listEl?.querySelector?.(`[data-account-id="${acc.id}"]`);
      if (cardEl) cardEl.classList.remove("is-trigger-pulse");
    }, 560);

    try {
      const res = await requestJson("/api/accounts/open-validation-url", {
        method: "POST",
        body: JSON.stringify({
          accountId: acc.id,
          fallbackUrl: fallbackUrl || acc.accountStatus?.validationUrl || "",
        }),
      });
      if (res?.alreadyVerified && res.account) {
        const idx = state.accounts.findIndex((a) => a.id === acc.id);
        if (idx >= 0) state.accounts[idx] = res.account;
        onToast?.(res.message || `${acc.email} verified; quota restored`, "success");
        return;
      }
      const targetUrl = res?.validationUrl || fallbackUrl || "";
      if (res?.opened === false && /^https:\/\//i.test(targetUrl)) {
        try {
          window.open(targetUrl, "_blank", "noopener,noreferrer");
        } catch {}
        const copied = await copyTextToClipboard(targetUrl);
        onToast?.(
          copied
            ? `Copied verification URL for ${acc.email} and opening browser`
            : `Opening Google verification page for ${acc.email}`,
          "info",
        );
      } else {
        onToast?.(
          `Opened verification page for ${acc.email} (sign in to that Google account if prompted)`,
          "success",
        );
      }
      openedValidationIds.add(acc.id);
      setTimeout(() => {
        if (destroyed) return;
        openedValidationIds.delete(acc.id);
        renderAccountList();
      }, 1800);
    } catch (err) {
      const urlToTry = err?.data?.validationUrl || fallbackUrl || acc.accountStatus?.validationUrl || "";
      if (/^https:\/\//i.test(urlToTry)) {
        try {
          window.open(urlToTry, "_blank", "noopener,noreferrer");
          const copied = await copyTextToClipboard(urlToTry);
          openedValidationIds.add(acc.id);
          setTimeout(() => {
            if (destroyed) return;
            openedValidationIds.delete(acc.id);
            renderAccountList();
          }, 1800);
          onToast?.(
            copied
              ? `Opened and copied verification URL for ${acc.email}`
              : `Opened verification URL for ${acc.email}`,
            "info",
          );
          return;
        } catch {}
      }
      onToast?.(err?.message || "Failed to open verification page", "error");
    } finally {
      openingValidationIds.delete(acc.id);
      pulsingCardIds.delete(acc.id);
      renderQuotaSummaryCard();
      renderFilterBar();
      renderAccountList();
    }
  }

  async function handleCopyValidationUrl(acc, fallbackUrl = "") {
    if (!acc || !acc.id) return;
    triggerCardPulse(acc.id);
    try {
      const res = await requestJson("/api/accounts/open-validation-url", {
        method: "POST",
        body: JSON.stringify({
          accountId: acc.id,
          fallbackUrl: fallbackUrl || acc.accountStatus?.validationUrl || "",
          copyOnly: true,
        }),
      });
      if (res?.alreadyVerified && res.account) {
        const idx = state.accounts.findIndex((a) => a.id === acc.id);
        if (idx >= 0) state.accounts[idx] = res.account;
        renderAll();
        onToast?.(res.message || `${acc.email} verified; quota restored`, "success");
        return;
      }
      const targetUrl = res?.validationUrl || fallbackUrl || "";
      if (!targetUrl) {
        onToast?.("No verification URL available", "error");
        return;
      }
      const copied = await copyTextToClipboard(targetUrl);
      if (!copied) {
        onToast?.("Copy failed; click Verify to open directly", "error");
        return;
      }
      pulsingCardIds.delete(acc.id);
      copiedValidationIds.add(acc.id);
      renderAccountList();
      setTimeout(() => {
        if (destroyed) return;
        copiedValidationIds.delete(acc.id);
        renderAccountList();
      }, 1800);
      onToast?.(`Copied verification URL for ${acc.email}; paste into incognito to verify`, "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to copy verification URL", "error");
    }
  }

  async function handleRenewSingleAt(acc, { silentToast = false } = {}) {
    if (!acc || !acc.id || renewingAtIds.has(acc.id)) return { ok: false, skipped: true };
    renewingAtIds.add(acc.id);
    renderAccountList();
    try {
      const res = await requestJson("/api/accounts/renew-at", {
        method: "POST",
        body: JSON.stringify({ accountId: acc.id, forceRefresh: true }),
      });
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && res.account) {
        state.accounts[idx] = res.account;
      }
      if (!silentToast) {
        onToast?.(res.message || `Renewed AT for ${acc.email}`, "success");
      }
      return { ok: true, account: res.account || null };
    } catch (err) {
      const idx = state.accounts.findIndex((a) => a.id === acc.id);
      if (idx >= 0 && err?.data?.account) {
        state.accounts[idx] = err.data.account;
      }
      if (!silentToast) {
        onToast?.(err?.message || "Failed to renew AT", "error");
      }
      return { ok: false, error: err?.message || "Failed to renew AT", code: err?.data?.code || "" };
    } finally {
      renewingAtIds.delete(acc.id);
      renderQuotaSummaryCard();
      renderFilterBar();
      renderAccountList();
    }
  }

  async function handleBatchRenewAt() {
    if (antiBanMode || batchRenewingAt || batchRefreshing) return;
    const nowMs = Date.now();
    const targets = getGroupFilteredAccounts().filter((a) => {
      if (!a || a.enabled === false) return false;
      const st = resolveAccountStatus(a, nowMs);
      return st.code === "AT_EXPIRED" && !st.blocking;
    });
    if (targets.length === 0) {
      onToast?.("No enabled accounts need AT renewal", "info");
      return;
    }
    batchRenewingAt = true;
    let done = 0;
    let okCount = 0;
    let failCount = 0;
    renewAtProgressText = `Renewing AT 0/${targets.length}`;
    renderFilterBar();

    try {
      // Strictly sequential OAuth-only AT refresh with 1s pacing (no CloudCode quota probe)
      for (let i = 0; i < targets.length && !destroyed; i += 1) {
        const acc = targets[i];
        const r = await handleRenewSingleAt(acc, { silentToast: true });
        done += 1;
        if (r?.ok) okCount += 1;
        else if (!r?.skipped) failCount += 1;
        renewAtProgressText = `Renewing AT ${done}/${targets.length}`;
        renderFilterBar();
        if (i < targets.length - 1 && !destroyed) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
      onToast?.(
        failCount > 0
          ? `AT renewal done: ${okCount} renewed, ${failCount} failed`
          : `AT renewal done: all ${okCount} account(s) refreshed`,
        failCount > 0 ? "info" : "success",
      );
    } finally {
      batchRenewingAt = false;
      renewAtProgressText = "";
      renderAll();
    }
  }

  async function handleBatchRefreshAll() {
    if (antiBanMode || !quotaQueryEnabled || batchRefreshing || batchRenewingAt) return;
    const nowMs = Date.now();
    // Skip blocking abnormal accounts; under official active-only compliance, only refresh the live active account
    const targets = getGroupFilteredAccounts().filter(
      (a) =>
        a &&
        a.enabled !== false &&
        (!officialActiveOnly || a.isCurrent) &&
        !resolveAccountStatus(a, nowMs).blocking,
    );
    if (targets.length === 0) {
      onToast?.(
        officialActiveOnly
          ? "Compliance mode: only syncs active account; inactive accounts update on switch"
          : "No enabled accounts to check (handle abnormal accounts individually)",
        "info",
      );
      return;
    }
    batchRefreshing = true;
    let done = 0;
    let okCount = 0;
    let failCount = 0;
    batchProgressText = `Checking 0/${targets.length}`;
    renderFilterBar();

    try {
      // Strictly sequential with 1.2s pacing between accounts to prevent burst risk-control triggers
      for (let i = 0; i < targets.length && !destroyed; i += 1) {
        const acc = targets[i];
        const r = await handleRefreshQuota(acc, { silentToast: true });
        done += 1;
        if (r?.ok) okCount += 1;
        else if (!r?.skipped) failCount += 1;
        batchProgressText = `Checking ${done}/${targets.length}`;
        renderFilterBar();
        if (i < targets.length - 1 && !destroyed) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }
      }
      onToast?.(
        failCount > 0
          ? `Check complete: ${okCount} healthy, ${failCount} abnormal`
          : `Check complete: all ${okCount} account(s) healthy`,
        failCount > 0 ? "info" : "success",
      );
    } finally {
      batchRefreshing = false;
      batchProgressText = "";
      renderAll();
    }
  }

  async function handleDisableAbnormal() {
    try {
      const res = await requestJson("/api/accounts/disable-abnormal", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (Array.isArray(res.accounts)) {
        state.accounts = res.accounts;
      }
      renderAll();
      onToast?.(
        res.disabledCount > 0 ? `Disabled ${res.disabledCount} abnormal account(s)` : "No abnormal accounts to disable",
        res.disabledCount > 0 ? "success" : "info",
      );
    } catch (err) {
      onToast?.(err?.message || "Failed to disable abnormal accounts", "error");
    }
  }

  function openDeleteModal(acc) {
    activeDeleteAccount = acc;
    if (deleteEmailTextEl) deleteEmailTextEl.textContent = acc.email;
    openModal("delete");
  }

  async function handleConfirmDelete() {
    if (!activeDeleteAccount) return;
    if (deleteConfirmBtn) deleteConfirmBtn.disabled = true;
    try {
      await requestJson("/api/accounts/delete", {
        method: "POST",
        body: JSON.stringify({ accountId: activeDeleteAccount.id }),
      });
      state.accounts = state.accounts.filter((a) => a.id !== activeDeleteAccount.id);
      closeModal("delete");
      renderAll();
      onToast?.(`Deleted account: ${activeDeleteAccount.email}`, "success");
    } catch (err) {
      onToast?.(err?.message || "Failed to delete account", "error");
    } finally {
      if (deleteConfirmBtn) deleteConfirmBtn.disabled = false;
    }
  }

  async function handleRollbackBackup() {
    if (antiBanMode) return;
    if (rollbackBtn) rollbackBtn.disabled = true;
    try {
      const res = await requestJson("/api/accounts/rollback", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res?.hotSwapped) {
        const emailLabel = res.email ? ` (switched back to ${res.email})` : "";
        onToast?.(`⚡ Hot-rolled back to pre-switch backup${emailLabel}`, "success");
        await refresh({ silent: true });
      } else {
        onToast?.("Rolling back to pre-switch backup and restarting Antigravity…", "info");
      }
    } catch (err) {
      onToast?.(err?.message || "Rollback failed", "error");
    } finally {
      if (rollbackBtn) rollbackBtn.disabled = false;
    }
  }

  async function handleStatusBannerAction() {
    const action = statusCancelBtn?.getAttribute("data-banner-action") || "cancel-resume";
    if (action === "stop-oauth-watch") {
      try {
        await requestJson("/api/accounts/oauth-watch/stop", {
          method: "POST",
          body: JSON.stringify({}),
        });
        state.pendingOauth = null;
        renderStatusBanner();
        syncPolling();
        onToast?.("Stopped watching for new accounts", "info");
      } catch (err) {
        onToast?.(err?.message || "Failed to stop watching", "error");
      }
      return;
    }
    try {
      await requestJson("/api/accounts/cancel-resume", {
        method: "POST",
        body: JSON.stringify({}),
      });
      state.pendingResume = null;
      renderStatusBanner();
      syncPolling();
      onToast?.("Cancelled pending auto-resume task", "info");
    } catch (err) {
      onToast?.(err?.message || "Failed to cancel", "error");
    }
  }

  function renderSettingsAutoToggle() {
    if (settingAutoToggleBtn && settingAutoToggleText) {
      settingAutoToggleBtn.classList.toggle("is-on", draftAutoSwitchEnabled);
      settingAutoToggleBtn.classList.toggle("is-off", !draftAutoSwitchEnabled);
      settingAutoToggleBtn.setAttribute("aria-pressed", String(draftAutoSwitchEnabled));
      settingAutoToggleText.textContent = draftAutoSwitchEnabled ? "Enabled" : "Deprecated";
    }
    if (settingBgInactiveToggleBtn && settingBgInactiveToggleText) {
      settingBgInactiveToggleBtn.classList.toggle("is-on", draftBgRefreshInactive);
      settingBgInactiveToggleBtn.classList.toggle("is-off", !draftBgRefreshInactive);
      settingBgInactiveToggleBtn.setAttribute("aria-pressed", String(draftBgRefreshInactive));
      settingBgInactiveToggleText.textContent = draftBgRefreshInactive ? "Enabled" : "Off";
    }
    if (settingHotSwitchToggleBtn && settingHotSwitchToggleText) {
      settingHotSwitchToggleBtn.classList.toggle("is-on", draftInstantHotSwitch);
      settingHotSwitchToggleBtn.classList.toggle("is-off", !draftInstantHotSwitch);
      settingHotSwitchToggleBtn.setAttribute("aria-pressed", String(draftInstantHotSwitch));
      settingHotSwitchToggleText.textContent = draftInstantHotSwitch ? "Enabled (High Risk)" : "Off";
    }
  }

  function openHotSwitchRiskModal(source = "quick") {
    if (antiBanMode || !state.supported) return;
    hotSwitchRiskSource = source;
    if (hotSwitchRiskCheck) hotSwitchRiskCheck.checked = false;
    if (hotSwitchRiskConfirmBtn) hotSwitchRiskConfirmBtn.disabled = true;
    openModal("hotSwitchRisk");
  }

  async function handleConfirmHotSwitchRisk() {
    if (!hotSwitchRiskCheck?.checked) return;
    if (hotSwitchRiskConfirmBtn) hotSwitchRiskConfirmBtn.disabled = true;
    try {
      const res = await persistSettingsPatch({ instantHotSwitch: true }, { silent: false });
      if (res?.ok) {
        draftInstantHotSwitch = true;
        closeModal("hotSwitchRisk");
        renderHeaderMeta();
        renderSettingsAutoToggle();
        renderAccountList({ force: true });
        onToast?.("⚡ Hot Swap (High Risk) enabled: all future switches/rollbacks skip restart", "info");
      }
    } finally {
      if (hotSwitchRiskConfirmBtn) {
        hotSwitchRiskConfirmBtn.disabled = !Boolean(hotSwitchRiskCheck?.checked);
      }
    }
  }

  async function handleQuickHotSwitchClick() {
    if (antiBanMode || !state.supported) return;
    if (state.settings.instantHotSwitch) {
      const res = await persistSettingsPatch({ instantHotSwitch: false }, { silent: false });
      if (res?.ok) {
        draftInstantHotSwitch = false;
        renderHeaderMeta();
        renderSettingsAutoToggle();
        renderAccountList({ force: true });
        onToast?.("Hot Swap disabled; restored safe restart switching", "success");
      }
      return;
    }
    openHotSwitchRiskModal("quick");
  }

  function syncSettingsQuotaPausedUi() {
    if (settingsQuotaPausedNote) {
      settingsQuotaPausedNote.hidden = quotaQueryEnabled;
    }
    if (modals.settings) {
      modals.settings.querySelectorAll(".acc-setting-card:not(.is-danger-opt)").forEach((card) => {
        card.classList.toggle("is-quota-paused", !quotaQueryEnabled);
      });
    }
  }

  function openSettingsModal() {
    if (antiBanMode) return;
    if (settingRefreshMinInput) {
      settingRefreshMinInput.value = String(
        Number.isFinite(Number(state.settings.quotaRefreshIntervalMin))
          ? Number(state.settings.quotaRefreshIntervalMin)
          : 5,
      );
    }
    if (settingAutoTargetSelect) {
      settingAutoTargetSelect.value = state.settings.autoSwitchTarget || "gemini";
    }
    draftAutoSwitchEnabled = Boolean(state.settings.autoSwitchEnabled);
    draftInstantHotSwitch = Boolean(state.settings.instantHotSwitch);
    draftBgRefreshInactive = Boolean(state.settings.backgroundRefreshInactive);
    renderSettingsAutoToggle();
    syncSettingsQuotaPausedUi();
    openModal("settings");
  }

  async function handleSaveSettings() {
    if (settingsSaveBtn) settingsSaveBtn.disabled = true;
    try {
      const rawMin = settingRefreshMinInput ? Number(settingRefreshMinInput.value) : 5;
      const quotaRefreshIntervalMin = Number.isFinite(rawMin)
        ? Math.max(0, Math.min(1440, Math.round(rawMin)))
        : 5;
      const autoSwitchTarget = settingAutoTargetSelect ? settingAutoTargetSelect.value : "gemini";
      const res = await persistSettingsPatch(
        {
          quotaRefreshIntervalMin,
          autoSwitchTarget,
          autoSwitchEnabled: draftAutoSwitchEnabled,
          instantHotSwitch: draftInstantHotSwitch,
          backgroundRefreshInactive: draftBgRefreshInactive,
        },
        { silent: false },
      );
      if (res?.ok) {
        closeModal("settings");
        renderHeaderMeta();
        renderAccountList({ force: true });
        const targetLabel = autoSwitchTarget === "gpt_claude" ? "Claude" : "Gemini";
        const refreshDesc =
          quotaRefreshIntervalMin > 0 ? `Refresh every ${quotaRefreshIntervalMin}m` : "Scheduled refresh off";
        const autoDesc = draftAutoSwitchEnabled
          ? `Auto-switch enabled for ${targetLabel} exhaustion`
          : "Auto-switch off";
        const hotDesc = draftInstantHotSwitch ? ", Hot Swap ON" : "";
        onToast?.(`Settings saved: ${refreshDesc}, ${autoDesc}${hotDesc}`, "success");
      }
    } finally {
      if (settingsSaveBtn) settingsSaveBtn.disabled = false;
    }
  }

  function applySortChange(nextSortBy, nextSortOrder) {
    state.settings.sortBy = nextSortBy;
    state.settings.sortOrder = nextSortOrder;
    renderSortControls();
    renderAccountList();
    void persistSettingsPatch({ sortBy: nextSortBy, sortOrder: nextSortOrder }, { silent: true });
  }

  function cycleSortField() {
    const visibleFields = getVisibleSortFields();
    if (visibleFields.length === 0) return;
    const curIdx = visibleFields.findIndex((f) => f.key === getEffectiveSortBy());
    const nextField = visibleFields[(curIdx + 1) % visibleFields.length];
    applySortChange(nextField.key, state.settings.sortOrder);
  }

  function bindClick(el, fn) {
    if (!el) return;
    el.addEventListener("click", fn);
    cleanups.push(() => el.removeEventListener("click", fn));
  }

  bindClick(oauthBtn, openOauthModal);
  bindClick(importBtn, openImportModal);
  bindClick(settingsBtn, openSettingsModal);
  bindClick(sortBtn, cycleSortField);
  bindClick(hotSwitchQuickBtn, () => void handleQuickHotSwitchClick());
  bindClick(settingAutoToggleBtn, () => {
    draftAutoSwitchEnabled = !draftAutoSwitchEnabled;
    renderSettingsAutoToggle();
  });
  bindClick(settingHotSwitchToggleBtn, () => {
    if (draftInstantHotSwitch) {
      draftInstantHotSwitch = false;
      renderSettingsAutoToggle();
      return;
    }
    openHotSwitchRiskModal("settings");
  });
  bindClick(hotSwitchRiskConfirmBtn, () => void handleConfirmHotSwitchRisk());
  if (hotSwitchRiskCheck) {
    const onRiskCheckChange = () => {
      if (hotSwitchRiskConfirmBtn) {
        hotSwitchRiskConfirmBtn.disabled = !hotSwitchRiskCheck.checked;
      }
    };
    hotSwitchRiskCheck.addEventListener("change", onRiskCheckChange);
    cleanups.push(() => hotSwitchRiskCheck.removeEventListener("change", onRiskCheckChange));
  }
  bindClick(settingBgInactiveToggleBtn, () => {
    draftBgRefreshInactive = !draftBgRefreshInactive;
    renderSettingsAutoToggle();
  });
  bindClick(settingsSaveBtn, () => void handleSaveSettings());
  bindClick(rollbackBtn, () => void handleRollbackBackup());
  bindClick(statusCancelBtn, () => void handleStatusBannerAction());
  bindClick(renewAtBtn, () => void handleBatchRenewAt());
  bindClick(batchRefreshBtn, () => void handleBatchRefreshAll());
  bindClick(disableAbnormalBtn, () => void handleDisableAbnormal());
  bindClick(addGroupToggleBtn, openAddGroupForm);
  bindClick(addGroupSubmitBtn, () => void handleAddGroupSubmit());
  bindClick(addGroupCancelBtn, closeAddGroupForm);

  if (addGroupInput) {
    const onGroupInputKey = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void handleAddGroupSubmit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeAddGroupForm();
      }
    };
    addGroupInput.addEventListener("keydown", onGroupInputKey);
    cleanups.push(() => addGroupInput.removeEventListener("keydown", onGroupInputKey));
  }

  if (filterGroupEl) {
    const onFilterClick = (e) => {
      const pill = e.target?.closest?.("[data-acc-filter]");
      if (!pill) return;
      const nextFilter = pill.getAttribute("data-acc-filter") || "all";
      if (nextFilter === activeFilter) return;
      activeFilter = nextFilter;
      renderFilterBar();
      renderAccountList({ force: true });
    };
    filterGroupEl.addEventListener("click", onFilterClick);
    cleanups.push(() => filterGroupEl.removeEventListener("click", onFilterClick));
  }

  if (sortMenu) {
    const onSortMenuClick = (e) => {
      const orderBtn = e.target?.closest?.("[data-sort-order]");
      if (orderBtn) {
        const nextOrder = orderBtn.getAttribute("data-sort-order") === "asc" ? "asc" : "desc";
        applySortChange(state.settings.sortBy, nextOrder);
        return;
      }
      const fieldBtn = e.target?.closest?.("[data-sort-by]");
      if (fieldBtn) {
        const nextBy = fieldBtn.getAttribute("data-sort-by") || "lastUsed";
        applySortChange(nextBy, state.settings.sortOrder);
      }
    };
    sortMenu.addEventListener("click", onSortMenuClick);
    cleanups.push(() => sortMenu.removeEventListener("click", onSortMenuClick));
  }

  if (sortWrap && sortBtn) {
    const onEnter = () => sortBtn.setAttribute("aria-expanded", "true");
    const onLeave = () => sortBtn.setAttribute("aria-expanded", "false");
    sortWrap.addEventListener("mouseenter", onEnter);
    sortWrap.addEventListener("mouseleave", onLeave);
    cleanups.push(() => sortWrap.removeEventListener("mouseenter", onEnter));
    cleanups.push(() => sortWrap.removeEventListener("mouseleave", onLeave));
  }

  bindClick(captureCurrentBtn, () => void handleCaptureCurrent());
  bindClick(startOfficialOauthBtn, () => void handleStartOfficialOauth());
  bindClick(startDirectOauthBtn, () => void handleStartDirectOauth());
  bindClick(directOauthCancelBtn, () => void handleCancelDirectOauth());
  bindClick(importSubmitBtn, () => void handleImportSubmit());
  bindClick(importFileBtn, () => importFileInput?.click());
  bindClick(remarkSaveBtn, () => void handleSaveRemark());
  bindClick(deleteConfirmBtn, () => void handleConfirmDelete());

  if (importFileInput) {
    const onFileChange = () => {
      const file = importFileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (importTextarea && typeof reader.result === "string") {
          importTextarea.value = reader.result;
          if (importErrorEl) importErrorEl.hidden = true;
        }
      };
      reader.readAsText(file, "utf-8");
      importFileInput.value = "";
    };
    importFileInput.addEventListener("change", onFileChange);
    cleanups.push(() => importFileInput.removeEventListener("change", onFileChange));
  }

  if (remarkInput) {
    const onRemarkKey = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void handleSaveRemark();
      }
    };
    remarkInput.addEventListener("keydown", onRemarkKey);
    cleanups.push(() => remarkInput.removeEventListener("keydown", onRemarkKey));
  }

  bindClick(exportCopyBtn, async () => {
    const copied = await copyTextToClipboard(activeExportPayload.jsonText);
    if (copied) {
      onToast?.("Copied account JSON to clipboard", "success");
    } else {
      onToast?.("Copy failed; please select and copy manually", "error");
    }
  });

  bindClick(exportDownloadBtn, () => {
    try {
      const blob = new Blob([activeExportPayload.jsonText], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = activeExportPayload.filename || "agy-account.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast?.(`Exported ${a.download}`, "success");
    } catch {
      onToast?.("Download failed; use Copy JSON instead", "error");
    }
  });

  // Wire all modal close buttons & backdrops
  if (typeof document !== "undefined") {
    const closeEls = document.querySelectorAll("[data-acc-modal-close]");
    closeEls.forEach((el) => {
      const key = el.getAttribute("data-acc-modal-close");
      const onClose = () => closeModal(key);
      el.addEventListener("click", onClose);
      cleanups.push(() => el.removeEventListener("click", onClose));
    });

    const onEsc = (e) => {
      if (e.key === "Escape") {
        const anyOpen = Object.values(modals).some((m) => m && !m.hidden);
        if (anyOpen) closeAllModals();
      }
    };
    document.addEventListener("keydown", onEsc);
    cleanups.push(() => document.removeEventListener("keydown", onEsc));
  }

  // Render empty skeleton immediately; initial fetch runs on tab activation or post-ready idle check
  if (panelEl) {
    renderAll({ force: true });
  }

  return {
    refresh,
    setAntiBanMode(nextEnabled) {
      antiBanMode = Boolean(nextEnabled);
      applyAntiBanUi();
      syncPolling();
      if (!antiBanMode && tabActive) {
        void refresh({ silent: true });
      }
    },
    setQuotaEnabled(nextEnabled) {
      const normalized = nextEnabled !== false;
      quotaQueryEnabled = normalized;
      syncSettingsQuotaPausedUi();
      renderAll({ force: true });
    },
    setTabActive(isActive) {
      tabActive = Boolean(isActive);
      if (tabActive && !antiBanMode) {
        void refresh({ silent: true });
      }
      syncPolling();
    },
    destroy() {
      destroyed = true;
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
        pollIntervalMs = 0;
      }
      if (directOauthPollTimer) {
        clearInterval(directOauthPollTimer);
        directOauthPollTimer = null;
      }
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
    },
  };
}
