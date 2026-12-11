/**
 * "增强" (Boost) Tab Hub:
 * - Seven independent opt-in AI acceleration & safety toggles (ALL OFF by default):
 *   1. batchOps        ("打包合并做")
 *   2. ttftBoost       ("首字优化")
 *   3. auditSaver      ("防审省额度")
 *   4. quotaAutoResume ("额度重置续跑")
 *   5. codeDiscipline  ("工程纪律")
 *   6. nativeFastIo    ("原生少回合")
 *   7. dangerGuard     ("防误删护栏")
 * - Top bar with one-click Enable All / Disable All buttons.
 * - Each row stays ultra-clean (<= 30 chars) with a dedicated small info button:
 *   hover -> side mini preview card; click -> fullscreen detail modal (<= 100 chars).
 */

export const BOOST_ITEMS = Object.freeze([
  // ── 建议开启（默认开启 · 按实际作用降序）──
  Object.freeze({
    key: "contextOpt",
    tier: "recommended",
    defaultEnabled: true,
    title: "Context Optimizer",
    shortDesc: "Slim test logs, diff-only reads, evidence ledger",
    intro:
      "Cuts input tokens and prevents compaction hallucinations: condenses passing test runs to 3 lines, keeps only stack traces + log pointers on failure, returns diffs on file re-reads, and enforces an evidence ledger.",
    imageAssetId: "context-benchmark",
    imageAlt: "Context Optimizer benchmark: saved ~226KB (88K–90K tokens) over 132 real turns (26%–27% net reduction)",
    imageCaption: "Benchmark (132 real dev turns): saved ~226KB (88K–90K tokens), -26%–27% dynamic context (click to zoom)",
    runtimeMode: "outputSlim",
  }),
  Object.freeze({
    key: "sessionHandoff",
    tier: "recommended",
    defaultEnabled: true,
    title: "Session Handoff",
    shortDesc: "Auto-pull clean summary via session ID across windows",
    intro:
      "Provides the boost_read_session tool and local hook: mentioning a prior session ID in a new chat automatically pulls a clean, denoised summary and anchors so you can switch windows seamlessly.",
    imageAssetId: "handoff-benchmark",
    imageAlt: "Session Handoff benchmark: 81.1% less quota (5.3x), 5.5x lighter context, 2x faster with ~90% history coverage",
    imageCaption: "Benchmark (56.4MB / 391-turn session): 2x faster, 81.1% quota saved (5.3x), 5.5x lighter context (click to zoom)",
    runtimeMode: "sessionHandoff",
  }),
  Object.freeze({
    key: "ttftBoost",
    tier: "recommended",
    defaultEnabled: true,
    title: "TTFT Optimizer",
    shortDesc: "Auto-compress pasted images/media to reduce TTFT",
    intro:
      "Automatically downsizes images, video, and audio—including pasted/dropped screenshots and recordings before upload—dramatically reducing upload latency and TTFT.",
    imageAssetId: "ttft-benchmark",
    imageAlt: "TTFT Optimizer benchmark: avg TTFT with 4× 2560×1600 screenshots dropped from 9.76s to 5.65s (-42.1%)",
    imageCaption: "Benchmark (4× 2560×1600 screenshots): avg TTFT 9.76s → 5.65s (-42.1%, click to zoom)",
  }),
  Object.freeze({
    key: "batchOps",
    tier: "recommended",
    defaultEnabled: true,
    title: "Batch Execution",
    shortDesc: "Batch searches, outlines, edits, and inline checks",
    intro:
      "Gives the AI batch search, file outline lookup, multi-file atomic edits, and parallel check tools to inspect, edit, and verify in fewer turns.",
  }),
  Object.freeze({
    key: "nativeFastIo",
    tier: "recommended",
    defaultEnabled: true,
    title: "Fewer Turns",
    shortDesc: "Locate before reading, auto-downgrade subagent models",
    intro:
      "Zero-MCP, zero-hook rule optimization: locates line ranges before reading large files, routes broad research subagents to flash, and batches nearby edits.",
  }),
  Object.freeze({
    key: "codeDiscipline",
    tier: "recommended",
    defaultEnabled: true,
    title: "Code Discipline",
    shortDesc: "Read before edit, error circuit-breaker, untested badge",
    intro:
      "Combines rules with lightweight local hooks: enforces read-before-edit, trips a circuit breaker after ≥2 consecutive identical test/build failures, and flags untested edits in Mastery.",
    runtimeMode: "codeDiscipline",
  }),
  // ── 按需开启（默认关闭 · 按实际作用降序）──
  Object.freeze({
    key: "dangerGuard",
    tier: "optional",
    defaultEnabled: false,
    title: "Danger Guard",
    shortDesc: "Block destructive commands & pre-commit secret leaks",
    intro:
      "Pure local PreToolUse hook (zero token cost): blocks destructive deletes/force-pushes and scans for plaintext secrets before git commit/push.",
    runtimeMode: "dangerGuard",
  }),
  Object.freeze({
    key: "auditSaver",
    tier: "optional",
    defaultEnabled: false,
    title: "Review-Safe Quota Saver",
    shortDesc: "Align with allowlist to cut review overhead",
    intro:
      "Guides the AI to stay on allowlisted native tools, avoid noisy shell pipelines, and monitor background 3-tier safety review overhead and 429 throttles.",
    hasLiveAudit: true,
  }),
  Object.freeze({
    key: "quotaAutoResume",
    tier: "optional",
    defaultEnabled: false,
    title: "Quota Auto-Resume",
    shortDesc: "Auto-resume paused sessions when quota resets",
    intro:
      "Watches the 5h/weekly quota reset timer when a long task pauses on quota exhaustion, and automatically wakes the session once quota recovers. Zero account switching or ban risk.",
    runtimeMode: "quotaResume",
  }),
  Object.freeze({
    key: "sandboxMemory",
    tier: "optional",
    defaultEnabled: false,
    title: "Sandbox Memory",
    shortDesc: "Remember sandbox/permission errors to avoid retries",
    intro:
      "Pure local hook: remembers commands that failed with 0xC0000142 or EPERM sandbox errors and reminds the AI to use safer alternatives instead of retrying.",
    runtimeMode: "sandboxMemory",
  }),
  Object.freeze({
    key: "nestedRules",
    tier: "optional",
    defaultEnabled: false,
    title: "Nested Rules",
    shortDesc: "Load subdirectory AGENTS.md on demand",
    intro:
      "Pure local hook for monorepos: injects subdirectory AGENTS.md/GEMINI.md on demand once per session when reading/writing nested paths.",
    runtimeMode: "nestedRules",
  }),
  Object.freeze({
    key: "shellSnapshot",
    tier: "optional",
    defaultEnabled: false,
    title: "Shell Snapshots",
    shortDesc: "Snapshot files before shell edits for easy rollback",
    intro:
      "Pure local hook: silently snapshots tracked files before mutating shell commands in Git repos (without polluting stash), enabling 1-click diff & rollback in Mastery.",
    runtimeMode: "shellSnapshot",
  }),
  Object.freeze({
    key: "chatUxBoost",
    tier: "optional",
    defaultEnabled: false,
    requiresHostInject: true,
    title: "Quick Chat Actions",
    shortDesc: "Clean formula copy, one-click continue, double-Esc stop",
    intro:
      "Host DOM enhancement (medium-risk injection): copies clean $/$$ source from KaTeX formulas, adds a one-click Continue button, and stops generation on double-Esc.",
  }),
]);

const BOOST_ITEM_BY_KEY = new Map(BOOST_ITEMS.map((item) => [item.key, item]));
const PREFIX_SENSITIVE_BOOST_KEYS = new Set([
  "contextOpt",
  "batchOps",
  "ttftBoost",
  "auditSaver",
  "codeDiscipline",
  "nativeFastIo",
  "sessionHandoff",
]);

function createDefaultBoostState(fill) {
  const out = {};
  for (const item of BOOST_ITEMS) {
    out[item.key] = typeof fill === "boolean" ? fill : Boolean(item.defaultEnabled);
  }
  return out;
}

function normalizeClientBoost(raw) {
  if (!raw || typeof raw !== "object") {
    return createDefaultBoostState();
  }
  const out = {};
  for (const item of BOOST_ITEMS) {
    out[item.key] = raw[item.key] === true;
  }
  return out;
}

function getBoostAssetUrl(assetId) {
  const params = new URLSearchParams({
    kind: "boost",
    id: String(assetId),
  });
  const basePath =
    typeof window !== "undefined" && typeof window.location?.pathname === "string"
      ? window.location.pathname.replace(/[^/]*$/, "")
      : "/";
  const prefix = basePath && basePath !== "/" ? basePath.replace(/\/+$/, "") : "";
  return `${prefix}/api/asset?${params.toString()}`;
}

export function createBoostHub({ apiFetch, onBoostChange, onToast } = {}) {
  const panelEl = document.getElementById("panelBoost");
  const countBadgeEl = document.getElementById("boostCountBadge");
  const enableAllBtn = document.getElementById("boostEnableAllBtn");
  const disableAllBtn = document.getElementById("boostDisableAllBtn");
  const hoverCardEl = document.getElementById("boostHoverCard");
  const hoverTitleEl = document.getElementById("boostHoverTitle");
  const hoverTextEl = document.getElementById("boostHoverText");
  const hoverMediaEl = document.getElementById("boostHoverMedia");
  const hoverImgEl = document.getElementById("boostHoverImg");
  const modalEl = document.getElementById("boostDetailModal");
  const modalTitleEl = document.getElementById("boostDetailTitle");
  const modalStatusEl = document.getElementById("boostDetailStatus");
  const modalTextEl = document.getElementById("boostDetailText");
  const modalMediaEl = document.getElementById("boostDetailMedia");
  const modalImgEl = document.getElementById("boostDetailImg");
  const modalCaptionEl = document.getElementById("boostDetailCaption");
  const auditPanelEl = document.getElementById("boostDetailAudit");
  const auditBadgeEl = document.getElementById("boostDetailAuditBadge");
  const auditRefreshBtn = document.getElementById("boostDetailAuditRefreshBtn");
  const auditS1ValEl = document.getElementById("boostAuditS1Val");
  const auditS2ValEl = document.getElementById("boostAuditS2Val");
  const auditS3ValEl = document.getElementById("boostAuditS3Val");
  const audit429ValEl = document.getElementById("boostAudit429Val");
  const auditSummaryEl = document.getElementById("boostAuditSummary");
  const runtimePanelEl = document.getElementById("boostDetailRuntime");
  const runtimeTitleEl = document.getElementById("boostRuntimeTitle");
  const runtimeBadgeEl = document.getElementById("boostRuntimeBadge");
  const runtimeRefreshBtn = document.getElementById("boostRuntimeRefreshBtn");
  const runtimeLabel1El = document.getElementById("boostRuntimeLabel1");
  const runtimeVal1El = document.getElementById("boostRuntimeVal1");
  const runtimeLabel2El = document.getElementById("boostRuntimeLabel2");
  const runtimeVal2El = document.getElementById("boostRuntimeVal2");
  const runtimeSummaryEl = document.getElementById("boostRuntimeSummary");
  const modalToggleBtn = document.getElementById("boostDetailToggleBtn");
  const modalCloseBtn = document.getElementById("boostDetailCloseBtn");

  const state = {
    boost: createDefaultBoostState(),
    blockHostInject: true,
    busy: false,
    hoveredKey: "",
    modalKey: "",
    pendingBoost: null,
    pendingConfirm: null,
  };

  function isItemLocked(item) {
    return Boolean(item?.requiresHostInject && state.blockHostInject);
  }

  function resolveBlockHostInject(prefs) {
    if (!prefs || typeof prefs !== "object") return state.blockHostInject;
    if (typeof prefs.antiBanPolicy?.blockHostInject === "boolean") {
      return prefs.antiBanPolicy.blockHostInject;
    }
    const raw = typeof prefs.antiBanLevel === "string" ? prefs.antiBanLevel.trim().toLowerCase() : "";
    if (raw) {
      return raw === "medium" || raw === "strict";
    }
    if (typeof prefs.antiBanMode === "boolean") {
      return prefs.antiBanMode;
    }
    return state.blockHostInject;
  }

  let hoverHideTimer = null;
  let auditReqSeq = 0;
  let runtimeReqSeq = 0;
  let destroyed = false;
  let cacheGuardBannerEl = null;
  const cleanups = [];

  async function postBoost(payload) {
    const res = await apiFetch("/api/preferences/boost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return data;
  }

  function isPrefixSensitivePatch(payload) {
    if (!payload || typeof payload !== "object") return false;
    if (typeof payload.all === "boolean") return true;
    for (const key of Object.keys(payload)) {
      if (PREFIX_SENSITIVE_BOOST_KEYS.has(key)) return true;
    }
    return false;
  }

  async function fetchCacheGuardStatus() {
    if (typeof apiFetch !== "function") return { activeHeavySession: { active: false }, pendingBoost: null };
    try {
      const res = await apiFetch("/api/boost/cache-guard", { method: "GET" });
      if (!res?.ok) return { activeHeavySession: { active: false }, pendingBoost: null };
      const data = await res.json().catch(() => null);
      if (!data || typeof data !== "object") return { activeHeavySession: { active: false }, pendingBoost: null };
      return {
        activeHeavySession: data.activeHeavySession || { active: false },
        pendingBoost: data.pendingBoost || null,
      };
    } catch {
      return { activeHeavySession: { active: false }, pendingBoost: null };
    }
  }

  function ensureCacheGuardBanner() {
    if (cacheGuardBannerEl) return cacheGuardBannerEl;
    if (!panelEl || typeof document === "undefined" || typeof document.createElement !== "function") return null;
    if (typeof panelEl.prepend !== "function" && typeof panelEl.insertBefore !== "function") return null;
    const el = document.createElement("div");
    el.id = "boostCacheGuardBanner";
    el.className = "boost-cache-guard-banner";
    el.style.cssText =
      "display:none;margin:0 0 10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(229,168,75,0.45);background:rgba(229,168,75,0.10);font-size:12px;line-height:1.45;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;";
    if (typeof panelEl.prepend === "function") panelEl.prepend(el);
    else panelEl.insertBefore(el, panelEl.firstChild || null);
    cacheGuardBannerEl = el;
    return el;
  }

  function renderCacheGuardBanner() {
    const el = state.pendingConfirm || state.pendingBoost ? ensureCacheGuardBanner() : cacheGuardBannerEl;
    if (!el) return;
    if (!state.pendingConfirm && !state.pendingBoost) {
      el.style.display = "none";
      el.textContent = "";
      return;
    }
    el.style.display = "flex";
    el.textContent = "";
    const msgSpan = document.createElement("span");
    const btnWrap = document.createElement("span");
    btnWrap.style.cssText = "display:inline-flex;gap:6px;flex-wrap:wrap;";

    const mkBtn = (text, primary, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.style.cssText = primary
        ? "padding:4px 10px;border-radius:6px;border:1px solid rgba(229,168,75,0.7);background:rgba(229,168,75,0.22);color:inherit;cursor:pointer;font-size:12px;"
        : "padding:4px 9px;border-radius:6px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:inherit;cursor:pointer;font-size:12px;";
      b.addEventListener("click", onClick);
      return b;
    };

    if (state.pendingConfirm) {
      const ctxK = Math.round((Number(state.pendingConfirm.session?.contextTokens) || 0) / 1000);
      msgSpan.textContent = `🛡 Active long session (~${ctxK}K tokens): applying rules/MCP now will bust the prefix cache.`;
      const pending = state.pendingConfirm;
      btnWrap.appendChild(
        mkBtn("Stage for Idle", true, () => {
          state.pendingConfirm = null;
          void commitBoostPatch({ ...pending.payload, defer: true }, "Staged boost changes; will apply when session is idle");
        })
      );
      btnWrap.appendChild(
        mkBtn("Apply Now", false, () => {
          state.pendingConfirm = null;
          void commitBoostPatch(pending.payload, pending.toastMessage);
        })
      );
      btnWrap.appendChild(
        mkBtn("Cancel", false, () => {
          state.pendingConfirm = null;
          render();
        })
      );
    } else if (state.pendingBoost) {
      msgSpan.textContent = "⏳ Boost changes staged; will apply once session is idle (>3m) or switched.";
      btnWrap.appendChild(
        mkBtn("Apply Now", true, () => {
          void commitBoostPatch({ flushDeferred: true }, "Applied staged boost changes");
        })
      );
      btnWrap.appendChild(
        mkBtn("Discard Staged", false, () => {
          void commitBoostPatch({ cancelDeferred: true }, "Discarded staged boost changes");
        })
      );
    }
    el.appendChild(msgSpan);
    el.appendChild(btnWrap);
  }

  function countEnabled() {
    let n = 0;
    for (const item of BOOST_ITEMS) {
      if (!isItemLocked(item) && state.boost[item.key]) n += 1;
    }
    return n;
  }

  function countUnlocked() {
    let n = 0;
    for (const item of BOOST_ITEMS) {
      if (!isItemLocked(item)) n += 1;
    }
    return n;
  }

  function render() {
    const enabledCount = countEnabled();
    const unlockedCount = countUnlocked();
    const total = BOOST_ITEMS.length;

    if (countBadgeEl) {
      countBadgeEl.textContent = `${enabledCount}/${total}`;
      countBadgeEl.className = `other-status-pill ${enabledCount > 0 ? "is-on" : "is-muted"}`;
    }

    if (enableAllBtn) {
      enableAllBtn.disabled = state.busy || enabledCount >= unlockedCount;
    }
    if (disableAllBtn) {
      disableAllBtn.disabled = state.busy || enabledCount === 0;
    }

    if (panelEl) {
      panelEl.querySelectorAll("[data-boost-toggle]").forEach((input) => {
        const key = input.getAttribute("data-boost-toggle");
        const item = BOOST_ITEM_BY_KEY.get(key);
        const locked = isItemLocked(item);
        const on = !locked && Boolean(state.boost[key]);
        input.checked = on;
        input.disabled = state.busy || locked;
        input.setAttribute("aria-checked", String(on));
        const row = input.closest?.(".boost-row");
        if (row) {
          row.classList.toggle("is-enabled", on);
          row.classList.toggle("is-antiban-locked", locked);
          if (locked) {
            row.setAttribute(
              "data-antiban-lock-tip",
              "Host DOM injection is blocked by current anti-ban tier. Lower anti-ban level in the Other tab to enable Quick Chat Actions."
            );
          } else {
            row.removeAttribute("data-antiban-lock-tip");
          }
        }
      });
    }

    if (state.modalKey && modalEl && !modalEl.hidden) {
      renderModalContent(state.modalKey);
    }
    renderCacheGuardBanner();
  }

  function formatAuditChars(chars) {
    const n = Number(chars) || 0;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M chars`;
    if (n >= 1000) return `${Math.round(n / 1000)}K chars`;
    return `${n} chars`;
  }

  function renderAuditData(data) {
    if (!auditPanelEl || !data || typeof data !== "object") return;
    const lvl = data.level === "danger" ? "danger" : data.level === "warn" ? "warn" : "ok";
    if (auditBadgeEl) {
      auditBadgeEl.textContent = lvl === "danger" ? "High Risk" : lvl === "warn" ? "Hidden Overhead" : "Healthy";
      auditBadgeEl.className = `other-status-pill ${lvl === "danger" ? "is-off" : lvl === "warn" ? "is-warn" : "is-on"}`;
    }
    if (auditS1ValEl) {
      const s1 = data.stage1 || {};
      auditS1ValEl.textContent = s1.total > 0 ? `${s1.allowed}/${s1.total} (${s1.allowPct}%)` : "No records";
    }
    if (auditS2ValEl) {
      const s2 = data.stage2 || {};
      auditS2ValEl.textContent = `${s2.calls || 0} calls · ${s2.triggered || 0} flagged`;
    }
    if (auditS3ValEl) {
      const s3 = data.stage3 || {};
      auditS3ValEl.textContent =
        (s3.calls || 0) > 0
          ? `${s3.calls} calls (${formatAuditChars(s3.totalChars)})`
          : "0 calls (0 cost)";
    }
    if (audit429ValEl) {
      const rl = Number(data.stage2?.rateLimited429 || 0);
      audit429ValEl.textContent = rl > 0 ? `${rl} throttled` : "0 (OK)";
    }
    if (auditSummaryEl) {
      auditSummaryEl.textContent = data.summary || "Read-only audit complete";
    }
  }

  async function loadAuditStatus() {
    if (!auditPanelEl || typeof apiFetch !== "function" || destroyed) return;
    const seq = ++auditReqSeq;
    if (auditRefreshBtn) auditRefreshBtn.disabled = true;
    if (auditBadgeEl) {
      auditBadgeEl.textContent = "Checking";
      auditBadgeEl.className = "other-status-pill is-muted";
    }
    try {
      const res = await apiFetch("/api/boost/audit-status", { method: "GET" });
      const data = await res?.json?.().catch(() => null);
      if (destroyed || seq !== auditReqSeq || state.modalKey !== "auditSaver") return;
      if (res?.ok && data?.ok) {
        renderAuditData(data);
      } else if (auditSummaryEl) {
        auditSummaryEl.textContent = data?.error || "Unable to read local audit logs";
      }
    } catch {
      if (destroyed || seq !== auditReqSeq || state.modalKey !== "auditSaver") return;
      if (auditSummaryEl) auditSummaryEl.textContent = "Unable to read local audit logs";
    } finally {
      if (auditRefreshBtn && seq === auditReqSeq) auditRefreshBtn.disabled = false;
    }
  }

  function formatCountdownMs(ms) {
    const totalSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    if (totalSec <= 0) return "Checking soon";
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `in ${h}h ${m}m`;
    if (m > 0) return `in ${m}m ${s}s`;
    return `in ${s}s`;
  }

  function renderRuntimeData(mode, data) {
    if (!runtimePanelEl || !data || typeof data !== "object") return;
    if (mode === "quotaResume") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Auto-Resume Queue Status";
      const pendingCount = Number(data.pendingCount || 0);
      const resumedTotal = Number(data.resumedTotal || 0);
      const supersededTotal = Number(data.supersededTotal || 0);
      const on = Boolean(data.enabled);
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : pendingCount > 0 ? "Waiting Reset" : "Watching";
        runtimeBadgeEl.className = `other-status-pill ${!on ? "is-muted" : pendingCount > 0 ? "is-warn" : "is-on"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Queued Sessions";
      if (runtimeVal1El) {
        runtimeVal1El.textContent =
          pendingCount > 0
            ? `${pendingCount} · ${formatCountdownMs(data.nextWakeInMs)}`
            : "0";
      }
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Total Resumed";
      if (runtimeVal2El) {
        runtimeVal2El.textContent =
          supersededTotal > 0
            ? `${resumedTotal}x (manual ${supersededTotal})`
            : `${resumedTotal}x`;
      }
      if (runtimeSummaryEl) {
        if (pendingCount > 0 && Array.isArray(data.pending) && data.pending[0]) {
          const top = data.pending[0];
          const label = top.title || top.convId.slice(0, 8);
          runtimeSummaryEl.textContent = `Locked "${label}"; will auto-resume after quota resets.`;
        } else if (data.lastResumed) {
          const label = data.lastResumed.title || String(data.lastResumed.convId || "").slice(0, 8);
          runtimeSummaryEl.textContent = data.lastResumed.ok
            ? `Recently auto-resumed "${label}".`
            : `Failed to resume "${label}": ${data.lastResumed.error || "Unknown error"}`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "No paused sessions; will auto-queue when 5h/weekly quota is exhausted."
            : "Disabled; enable to watch for quota exhaustion and auto-resume on reset.";
        }
      }
      return;
    }

    if (mode === "dangerGuard") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Local Danger Guard Status";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const blockedCount = Number(data.blockedCount || 0);
      const askedCount = Number(data.askedCount || 0);
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Blocked (deny)";
      if (runtimeVal1El) runtimeVal1El.textContent = `${blockedCount}x`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Prompted (force_ask)";
      if (runtimeVal2El) runtimeVal2El.textContent = `${askedCount}x`;
      if (runtimeSummaryEl) {
        const latest = Array.isArray(data.recent) && data.recent[0] ? data.recent[0] : null;
        if (latest) {
          runtimeSummaryEl.textContent = `Latest hit: ${latest.summary || latest.ruleId} (${latest.commandPreview || ""})`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "Guard ready; safe commands pass, risky ones prompt, destructive ones are blocked."
            : "Disabled; enable for local pre-command safety checks with zero token cost.";
        }
      }
      return;
    }

    if (mode === "sessionHandoff") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Session Handoff Hook Status";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const hintCount = Number(data.hintCount || 0);
      const latest = Array.isArray(data.recent) && data.recent[0] ? data.recent[0] : null;
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Auto Hints";
      if (runtimeVal1El) runtimeVal1El.textContent = `${hintCount}x`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Latest Handoff";
      if (runtimeVal2El) {
        const lastId = latest?.mentionedIds?.[0] ? String(latest.mentionedIds[0]).slice(0, 8) : "--";
        runtimeVal2El.textContent = lastId;
      }
      if (runtimeSummaryEl) {
        if (latest?.mentionedIds?.length) {
          runtimeSummaryEl.textContent = `Detected prior session(s) ${latest.mentionedIds.map((x) => String(x).slice(0, 8)).join(", ")}; prompted AI to pull clean summary.`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "Ready; paste any local session ID in a new chat to auto-pull its clean summary."
            : "Disabled; enable to expose boost_read_session and detect session IDs in prompts.";
        }
      }
      return;
    }

    if (mode === "sandboxMemory") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Sandbox Memory Status";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const entryCount = Number(data.entryCount || 0);
      const captureCount = Number(data.captureCount || 0);
      const hintCount = Number(data.hintCount || 0);
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Recorded Failures";
      if (runtimeVal1El) runtimeVal1El.textContent = `${entryCount} (${captureCount} captured)`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Hints Shown";
      if (runtimeVal2El) runtimeVal2El.textContent = `${hintCount}x`;
      if (runtimeSummaryEl) {
        const top = Array.isArray(data.entries) && data.entries[0] ? data.entries[0] : null;
        if (top && top.signature) {
          const others = data.entries.slice(1, 3).map((e) => e.signature).filter(Boolean);
          const listStr = [top.signature, ...others].join("、");
          runtimeSummaryEl.textContent = `Remembered: ${listStr} (latest: ${top.reasonLabel || top.reasonCode}); future turns will avoid retrying.`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "Ready; records 0xC0000142 and EPERM sandbox errors automatically."
            : "Disabled; enable to remember sandbox-blocked commands and suggest safer alternatives.";
        }
      }
      return;
    }

    if (mode === "nestedRules") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Nested Rules Loader Status";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const injectCount = Number(data.injectCount || 0);
      const activeConvs = Number(data.activeConversations || 0);
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Injected";
      if (runtimeVal1El) runtimeVal1El.textContent = `${injectCount}x`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Deduplicated Sessions";
      if (runtimeVal2El) runtimeVal2El.textContent = `${activeConvs}`;
      if (runtimeSummaryEl) {
        const latest = Array.isArray(data.recent) && data.recent[0] ? data.recent[0] : null;
        if (latest && latest.relPath) {
          runtimeSummaryEl.textContent = latest.blocked
            ? `Blocked suspicious nested rule file: ${latest.relPath}`
            : `Latest loaded: ${latest.relPath} (~${latest.bytes || 0} bytes), deduplicated per session.`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "Ready; loads nested AGENTS.md/GEMINI.md once per session when touching subdirectories."
            : "Disabled; ideal for monorepos to load subdirectory rules on demand.";
        }
      }
      return;
    }

    if (mode === "shellSnapshot") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Shell Snapshots Status";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const count = Number(data.count || 0);
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Snapshots";
      if (runtimeVal1El) runtimeVal1El.textContent = `${count} / ${data.maxEntries || 60}`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Retention";
      if (runtimeVal2El) runtimeVal2El.textContent = `${data.ttlDays || 14}d`;
      if (runtimeSummaryEl) {
        const top = Array.isArray(data.recent) && data.recent[0] ? data.recent[0] : null;
        if (top && top.command) {
          runtimeSummaryEl.textContent = `Latest [${top.snapshotSha}]: ${top.command} (diff or rollback in Mastery).`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "Ready; silently snapshots tracked files before mutating shell commands in Git repos."
            : "Disabled; enable to add Diff & Rollback buttons next to shell commands in Mastery.";
        }
      }
      return;
    }

    if (mode === "outputSlim") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Large Output Slimmer (Built-in)";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const slimmed = Number(data.totalSlimmed || 0);
      const savedKb = (Number(data.totalSavedBytes || 0) / 1024).toFixed(1);
      const savedTok = Number(data.estSavedTokens || 0).toLocaleString("en-US");
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Slimmed Runs";
      if (runtimeVal1El) runtimeVal1El.textContent = `${slimmed}x (${Number(data.totalIntercepted || 0)} intercepted)`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Output Saved";
      if (runtimeVal2El) runtimeVal2El.textContent = `${savedKb} KB（≈${savedTok} tok）`;
      if (runtimeSummaryEl) {
        const latest = Array.isArray(data.recent) && data.recent[0] ? data.recent[0] : null;
        runtimeSummaryEl.textContent = latest
          ? `Latest: ${latest.command} (${(latest.origBytes / 1024).toFixed(1)}KB → ${(latest.slimBytes / 1024).toFixed(1)}KB; full log saved).`
          : "Outputs >8.5KB are folded to keep head, tail, and error lines, avoiding 10KB spill re-reads.";
      }
      return;
    }

    if (mode === "codeDiscipline") {
      if (runtimeTitleEl) runtimeTitleEl.textContent = "Code Discipline & Circuit Breaker";
      const on = Boolean(data.enabled);
      const hookReady = Boolean(data.hookEnabledInFile);
      const breakerCount = Number(data.breakerCount || 0);
      const activeStreaks = Number(data.activeStreaks || 0);
      if (runtimeBadgeEl) {
        runtimeBadgeEl.textContent = !on ? "Off" : hookReady ? "Active" : "Enabled";
        runtimeBadgeEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
      if (runtimeLabel1El) runtimeLabel1El.textContent = "Breaker Trips";
      if (runtimeVal1El) runtimeVal1El.textContent = `${breakerCount}x`;
      if (runtimeLabel2El) runtimeLabel2El.textContent = "Active Streaks";
      if (runtimeVal2El) runtimeVal2El.textContent = `${activeStreaks}`;
      if (runtimeSummaryEl) {
        const latest = Array.isArray(data.recent) && data.recent[0] ? data.recent[0] : null;
        if (latest && latest.signature) {
          runtimeSummaryEl.textContent = `Latest trip: "${latest.signature}" failed ${latest.streak || 2}x in a row; prompted root-cause check.`;
        } else {
          runtimeSummaryEl.textContent = on
            ? "Ready; trips after ≥2 consecutive identical failures and tracks untested edits in Mastery."
            : "Disabled; enable for read-before-edit rules, error circuit breaker, and untested-edit badges.";
        }
      }
    }
  }

  async function loadRuntimeStatus(mode, expectedKey) {
    if (!runtimePanelEl || typeof apiFetch !== "function" || destroyed) return;
    const endpoint =
      mode === "quotaResume"
        ? "/api/boost/quota-resume-status"
        : mode === "dangerGuard"
          ? "/api/boost/danger-guard-status"
          : mode === "sessionHandoff"
            ? "/api/boost/session-handoff-status"
            : mode === "sandboxMemory"
              ? "/api/boost/sandbox-memory-status"
              : mode === "nestedRules"
                ? "/api/boost/nested-rules-status"
                : mode === "shellSnapshot"
                  ? "/api/boost/shell-snapshot-status"
                  : mode === "outputSlim"
                    ? "/api/boost/output-slim-status"
                    : mode === "codeDiscipline"
                      ? "/api/boost/code-discipline-status"
                      : "";
    if (!endpoint) return;
    const seq = ++runtimeReqSeq;
    if (runtimeRefreshBtn) runtimeRefreshBtn.disabled = true;
    if (runtimeBadgeEl) {
      runtimeBadgeEl.textContent = "Checking";
      runtimeBadgeEl.className = "other-status-pill is-muted";
    }
    try {
      const res = await apiFetch(endpoint, { method: "GET" });
      const data = await res?.json?.().catch(() => null);
      if (destroyed || seq !== runtimeReqSeq || state.modalKey !== expectedKey) return;
      if (res?.ok && data?.ok) {
        renderRuntimeData(mode, data);
      } else if (runtimeSummaryEl) {
        runtimeSummaryEl.textContent = data?.error || "Unable to read local status";
      }
    } catch {
      if (destroyed || seq !== runtimeReqSeq || state.modalKey !== expectedKey) return;
      if (runtimeSummaryEl) runtimeSummaryEl.textContent = "Unable to read local status";
    } finally {
      if (runtimeRefreshBtn && seq === runtimeReqSeq) runtimeRefreshBtn.disabled = false;
    }
  }

  function renderModalContent(key) {
    const item = BOOST_ITEM_BY_KEY.get(key);
    if (!item) return;
    const locked = isItemLocked(item);
    const on = !locked && Boolean(state.boost[key]);
    if (modalTitleEl) modalTitleEl.textContent = item.title;
    if (modalTextEl) modalTextEl.textContent = item.intro;
    if (modalMediaEl && modalImgEl) {
      if (item.imageAssetId) {
        modalImgEl.src = getBoostAssetUrl(item.imageAssetId);
        modalImgEl.alt = item.imageAlt || item.title;
        modalImgEl.classList?.toggle("is-zoomed", false);
        if (modalCaptionEl) {
          modalCaptionEl.textContent = item.imageCaption || "";
          modalCaptionEl.hidden = !item.imageCaption;
        }
        modalMediaEl.hidden = false;
      } else {
        modalMediaEl.hidden = true;
        modalImgEl.removeAttribute?.("src");
        modalImgEl.src = "";
        modalImgEl.alt = "";
        modalImgEl.classList?.toggle("is-zoomed", false);
        if (modalCaptionEl) {
          modalCaptionEl.textContent = "";
          modalCaptionEl.hidden = true;
        }
      }
    }
    if (auditPanelEl) {
      auditPanelEl.hidden = !item.hasLiveAudit;
    }
    if (runtimePanelEl) {
      runtimePanelEl.hidden = !item.runtimeMode;
    }
    if (modalStatusEl) {
      if (locked) {
        modalStatusEl.textContent = "Blocked (Anti-Ban)";
        modalStatusEl.className = "other-status-pill is-off";
      } else {
        modalStatusEl.textContent = on ? "Enabled" : "Off";
        modalStatusEl.className = `other-status-pill ${on ? "is-on" : "is-muted"}`;
      }
    }
    if (modalToggleBtn) {
      modalToggleBtn.disabled = state.busy || locked;
      modalToggleBtn.textContent = locked ? "Unavailable in Anti-Ban Tier" : on ? "Disable" : "Enable Now";
      modalToggleBtn.classList.toggle("is-primary", !locked && !on);
    }
  }

  function hideHoverCardImmediate() {
    if (hoverHideTimer) {
      clearTimeout(hoverHideTimer);
      hoverHideTimer = null;
    }
    state.hoveredKey = "";
    if (hoverCardEl) hoverCardEl.hidden = true;
  }

  function scheduleHideHoverCard() {
    if (hoverHideTimer) clearTimeout(hoverHideTimer);
    hoverHideTimer = setTimeout(() => {
      hoverHideTimer = null;
      state.hoveredKey = "";
      if (hoverCardEl) hoverCardEl.hidden = true;
    }, 120);
  }

  function positionHoverCard(anchorEl) {
    if (!hoverCardEl || !anchorEl || typeof anchorEl.getBoundingClientRect !== "function") return;
    const rect = anchorEl.getBoundingClientRect();
    const vw = typeof window !== "undefined" ? window.innerWidth || 380 : 380;
    const vh = typeof window !== "undefined" ? window.innerHeight || 640 : 640;
    const cardW = Math.min(236, Math.max(176, vw - 24));
    hoverCardEl.style.width = `${cardW}px`;

    // Prefer placing cleanly to the left of the info button (or below if narrow)
    let left = rect.left - cardW - 8;
    let top = rect.top - 6;
    if (left < 10) {
      left = Math.max(10, Math.min(vw - cardW - 10, rect.right - cardW));
      top = rect.bottom + 6;
    }
    const estH = hoverCardEl.offsetHeight || 110;
    if (top + estH > vh - 10) {
      top = Math.max(10, vh - estH - 10);
    }
    hoverCardEl.style.left = `${Math.round(left)}px`;
    hoverCardEl.style.top = `${Math.round(top)}px`;
  }

  function showHoverCard(key, anchorEl) {
    if (destroyed || !hoverCardEl) return;
    if (modalEl && !modalEl.hidden) return;
    const item = BOOST_ITEM_BY_KEY.get(key);
    if (!item) return;
    if (hoverHideTimer) {
      clearTimeout(hoverHideTimer);
      hoverHideTimer = null;
    }
    state.hoveredKey = key;
    if (hoverTitleEl) hoverTitleEl.textContent = item.title;
    if (hoverTextEl) hoverTextEl.textContent = item.intro;
    if (hoverMediaEl && hoverImgEl) {
      if (item.imageAssetId) {
        hoverImgEl.src = getBoostAssetUrl(item.imageAssetId);
        hoverImgEl.alt = item.imageAlt || item.title;
        hoverMediaEl.hidden = false;
      } else {
        hoverMediaEl.hidden = true;
        hoverImgEl.removeAttribute?.("src");
        hoverImgEl.src = "";
        hoverImgEl.alt = "";
      }
    }
    hoverCardEl.hidden = false;
    positionHoverCard(anchorEl);
  }

  function openFullscreenModal(key) {
    const item = BOOST_ITEM_BY_KEY.get(key);
    if (!item || !modalEl) return;
    hideHoverCardImmediate();
    state.modalKey = key;
    renderModalContent(key);
    modalEl.hidden = false;
    if (item.hasLiveAudit) {
      void loadAuditStatus();
    }
    if (item.runtimeMode) {
      void loadRuntimeStatus(item.runtimeMode, key);
    }
  }

  function closeFullscreenModal() {
    state.modalKey = "";
    if (modalEl) modalEl.hidden = true;
  }

  async function commitBoostPatch(payload, toastMessage) {
    if (state.busy || destroyed) return;
    const prev = { ...state.boost };
    const isDeferOrControl = Boolean(payload?.defer || payload?.cancelDeferred || payload?.flushDeferred);
    if (!isDeferOrControl) {
      if (typeof payload.all === "boolean") {
        state.boost = createDefaultBoostState(payload.all);
      } else {
        state.boost = { ...state.boost, ...payload };
      }
    }
    state.busy = true;
    render();

    try {
      const res = await postBoost(payload);
      if (destroyed) return;
      if (res?.boost && typeof res.boost === "object") {
        state.boost = normalizeClientBoost(res.boost);
      }
      state.pendingBoost = res?.pendingBoost || null;
      onBoostChange?.(state.boost, res);
      if (toastMessage) onToast?.(toastMessage, "success");
      const activeItem = state.modalKey ? BOOST_ITEM_BY_KEY.get(state.modalKey) : null;
      if (activeItem?.runtimeMode && modalEl && !modalEl.hidden) {
        void loadRuntimeStatus(activeItem.runtimeMode, state.modalKey);
      }
    } catch (err) {
      if (destroyed) return;
      state.boost = prev;
      onToast?.(err?.message || "Failed to save boost settings", "error");
    } finally {
      state.busy = false;
      render();
    }
  }

  async function applyBoostPatch(payload, toastMessage) {
    if (state.busy || destroyed) return;
    if (isPrefixSensitivePatch(payload)) {
      const guard = await fetchCacheGuardStatus();
      if (destroyed) return;
      state.pendingBoost = guard.pendingBoost || null;
      if (guard.activeHeavySession?.active && ensureCacheGuardBanner()) {
        state.pendingConfirm = {
          payload,
          toastMessage,
          session: guard.activeHeavySession,
        };
        render();
        return;
      }
    }
    state.pendingConfirm = null;
    await commitBoostPatch(payload, toastMessage);
  }

  if (enableAllBtn) {
    const onEnableAll = () => {
      const unlocked = countUnlocked();
      const msg =
        unlocked < BOOST_ITEMS.length
          ? `Enabled all ${unlocked} non-invasive boosts (DOM injection locked by anti-ban tier)`
          : `Enabled all ${BOOST_ITEMS.length} boost features`;
      void applyBoostPatch({ all: true }, msg);
    };
    enableAllBtn.addEventListener("click", onEnableAll);
    cleanups.push(() => enableAllBtn.removeEventListener("click", onEnableAll));
  }

  if (disableAllBtn) {
    const onDisableAll = () => void applyBoostPatch({ all: false }, "Disabled all boost features");
    disableAllBtn.addEventListener("click", onDisableAll);
    cleanups.push(() => disableAllBtn.removeEventListener("click", onDisableAll));
  }

  if (panelEl) {
    panelEl.querySelectorAll("[data-boost-toggle]").forEach((input) => {
      const key = input.getAttribute("data-boost-toggle");
      const item = BOOST_ITEM_BY_KEY.get(key);
      const onChange = () => {
        if (isItemLocked(item)) {
          input.checked = false;
          onToast?.("Host DOM injection blocked by current anti-ban tier; lower it in the Other tab", "error");
          return;
        }
        const nextVal = Boolean(input.checked);
        void applyBoostPatch(
          { [key]: nextVal },
          nextVal ? `Enabled "${item?.title || key}"` : `Disabled "${item?.title || key}"`
        );
      };
      input.addEventListener("change", onChange);
      cleanups.push(() => input.removeEventListener("change", onChange));
    });

    panelEl.querySelectorAll("[data-boost-info]").forEach((btn) => {
      const key = btn.getAttribute("data-boost-info");
      const onEnter = () => showHoverCard(key, btn);
      const onLeave = () => scheduleHideHoverCard();
      const onClick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openFullscreenModal(key);
      };
      btn.addEventListener("mouseenter", onEnter);
      btn.addEventListener("focus", onEnter);
      btn.addEventListener("mouseleave", onLeave);
      btn.addEventListener("blur", onLeave);
      btn.addEventListener("click", onClick);
      cleanups.push(() => {
        btn.removeEventListener("mouseenter", onEnter);
        btn.removeEventListener("focus", onEnter);
        btn.removeEventListener("mouseleave", onLeave);
        btn.removeEventListener("blur", onLeave);
        btn.removeEventListener("click", onClick);
      });
    });
  }

  if (hoverCardEl) {
    const onCardEnter = () => {
      if (hoverHideTimer) {
        clearTimeout(hoverHideTimer);
        hoverHideTimer = null;
      }
    };
    const onCardLeave = () => scheduleHideHoverCard();
    const onCardClick = () => {
      if (state.hoveredKey) openFullscreenModal(state.hoveredKey);
    };
    hoverCardEl.addEventListener("mouseenter", onCardEnter);
    hoverCardEl.addEventListener("mouseleave", onCardLeave);
    hoverCardEl.addEventListener("click", onCardClick);
    cleanups.push(() => {
      hoverCardEl.removeEventListener("mouseenter", onCardEnter);
      hoverCardEl.removeEventListener("mouseleave", onCardLeave);
      hoverCardEl.removeEventListener("click", onCardClick);
    });
  }

  if (modalImgEl) {
    const onImgToggleZoom = () => {
      const nextZoomed = !modalImgEl.classList?.contains("is-zoomed");
      modalImgEl.classList?.toggle("is-zoomed", nextZoomed);
    };
    modalImgEl.addEventListener("click", onImgToggleZoom);
    cleanups.push(() => modalImgEl.removeEventListener("click", onImgToggleZoom));
  }

  if (auditRefreshBtn) {
    const onAuditRefresh = () => {
      void loadAuditStatus();
    };
    auditRefreshBtn.addEventListener("click", onAuditRefresh);
    cleanups.push(() => auditRefreshBtn.removeEventListener("click", onAuditRefresh));
  }

  if (runtimeRefreshBtn) {
    const onRuntimeRefresh = () => {
      const item = state.modalKey ? BOOST_ITEM_BY_KEY.get(state.modalKey) : null;
      if (item?.runtimeMode) {
        void loadRuntimeStatus(item.runtimeMode, state.modalKey);
      }
    };
    runtimeRefreshBtn.addEventListener("click", onRuntimeRefresh);
    cleanups.push(() => runtimeRefreshBtn.removeEventListener("click", onRuntimeRefresh));
  }

  if (modalCloseBtn) {
    const onClose = () => closeFullscreenModal();
    modalCloseBtn.addEventListener("click", onClose);
    cleanups.push(() => modalCloseBtn.removeEventListener("click", onClose));
  }

  if (modalToggleBtn) {
    const onModalToggle = () => {
      if (!state.modalKey) return;
      const key = state.modalKey;
      const item = BOOST_ITEM_BY_KEY.get(key);
      if (isItemLocked(item)) {
        onToast?.("Host DOM injection blocked by current anti-ban tier; lower it in the Other tab", "error");
        return;
      }
      const nextVal = !state.boost[key];
      void applyBoostPatch(
        { [key]: nextVal },
        nextVal ? `Enabled "${item?.title || key}"` : `Disabled "${item?.title || key}"`
      );
    };
    modalToggleBtn.addEventListener("click", onModalToggle);
    cleanups.push(() => modalToggleBtn.removeEventListener("click", onModalToggle));
  }

  if (modalEl) {
    const onBackdropClick = (ev) => {
      if (ev.target === modalEl) closeFullscreenModal();
    };
    modalEl.addEventListener("click", onBackdropClick);
    cleanups.push(() => modalEl.removeEventListener("click", onBackdropClick));
  }

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    const onKeyDown = (ev) => {
      if (ev.key === "Escape" && modalEl && !modalEl.hidden) {
        closeFullscreenModal();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    cleanups.push(() => document.removeEventListener("keydown", onKeyDown));
  }

  render();

  return {
    updateFromPreferences(prefs) {
      if (!prefs || typeof prefs !== "object") return;
      state.blockHostInject = resolveBlockHostInject(prefs);
      if (prefs.boost && typeof prefs.boost === "object") {
        state.boost = normalizeClientBoost(prefs.boost);
      }
      render();
    },
    setAntiBanMode(blockHostInject) {
      state.blockHostInject = Boolean(blockHostInject);
      render();
    },
    setTabActive(active) {
      if (!active) {
        hideHoverCardImmediate();
        closeFullscreenModal();
      }
    },
    destroy() {
      destroyed = true;
      hideHoverCardImmediate();
      closeFullscreenModal();
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
    },
  };
}
