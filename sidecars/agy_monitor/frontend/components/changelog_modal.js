/**
 * Release Notes / Changelog Modal (`#changelogModal`) triggered from the top
 * navigation bar button (`#changelogBtn`).
 *
 * - Renders the full version history from newest to oldest using pure DOM nodes
 *   (zero innerHTML interpolation).
 * - Merges newer official GitHub releases from `/api/update/releases` when online.
 * - Provides per-version interactive action buttons:
 *   - Newer version  -> "Update" (downloads & installs that exact release tag)
 *   - Current version -> "Current" (disabled indicator)
 *   - Older version  -> "Rollback" (downloads & rolls back to that exact release tag)
 */

const BUILTIN_CHANGELOG_ENTRIES = Object.freeze([
  {
    version: "1.6.1",
    date: "2026-12-11",
    title: "Fix Issue #19 (Windows Job-detached deferred injection, Classic UI fallback, tooltip/popover tint leak, blur GPU pause), narrow-topbar wrap & cross-session UI sync",
    items: [
      "[Windows Native Fix] Fixed Antigravity host killing deferred `app.asar` patch workers via `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`; added windowless WMI `Win32_Process.Create` and Task Scheduler `Schedule.Service` COM Job-detached launch paths, plus a one-shot `apply_pending_asar.cmd` fallback and post-restart failure guidance.",
      "[Classic UI & Cross-Session Sync] Pre-reads `localStorage` on cold start, blocks pre-hydration saves, and triggers `onUiStyleChange` after hydration so Classic UI no longer reverts to Minimal on new/reopened consoles; added 4-channel real-time sync (`configStamp`, `visibilitychange`, `focus`/`pointerenter`, `storage`) across cached consoles.",
      "[HUD v2.6.5 Tooltip Fix] Tightened Radix Tooltip `[role=\"tooltip\"]` exclusions to filter sidebar hover cards, non-interactive popovers, and empty/transparent positioning wrappers so non-default composer styles no longer tint tooltips or render blank colored boxes.",
      "[Topbar Wrap & GPU Auto-Pause] Allowed responsive wrapping on the Minimal topbar with `<=1040px` / `<=900px` breakpoints and `ResizeObserver` slider alignment; automatically pauses CSS ambient effects 1.5s after host window blur (ignoring internal `iframe`/`webview` focus) to cut idle GPU load.",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-12-10",
    title: "Cross-device session export/import (.agysess.zip) & subagent browser cutout under wallpapers",
    items: [
      "[Cross-Device Session Transfer] Added zero-dependency `.agysess.zip` session migration engine (Windows / macOS / Linux) with multi-select, 3 bundle modes (Standard / Full / Lite), linked subagent bundling, temporary SQLite `WAL checkpoint` + integrity checks, and direct download/folder open.",
      "[Import Preflight & Project Mapping] Supports drag-and-drop / chunked upload or local path inspection, conflict preview, smart local project matching (falling back to `Outside of Project`), custom target project or new group creation, and `New ID Copy / Skip / Overwrite with Backup` strategies with one-click jump on completion.",
      "[Browser Cutout Engine v2.6.4] Adapted to Antigravity 2.0's 3-layer `WebContentsView` stack, tracking `[data-browser-hole]` geometry in real time and punching clean `clip-path: path(evenodd, ...)` cutouts through the wallpaper layer so the built-in subagent browser stays sharp and interactive.",
    ],
  },
  {
    version: "1.5.9",
    date: "2026-12-09",
    title: "Global Rules custom preset manager modal, inline rename/delete & overwrite-on-same-name import",
    items: [
      "[Custom Preset Manager] Added a **Manage** button (with count badge) next to **Import .md** in the Other tab, pinned imported custom presets to the top of the dropdown with source filename and timestamps, and added inline rename/delete with automatic fallback to Official Stock when deleting the active preset.",
      "[Markdown Preview & Bulk Cleanup] Added Markdown preview, inline rename, `Overwrite older preset with same .md name` toggle, one-click **Clear Unused**, `presets_custom.json` path display, and `/api/prompts/rename` + `/api/prompts/delete` endpoints.",
      "[Test Stability] Fixed a hardcoded historical date in the shared-quota tracker integration test that caused cross-day 5h window misdetection.",
    ],
  },
  {
    version: "1.5.8",
    date: "2026-12-08",
    title: "4-pool Shared Budget local estimator (PR #18) & single-pass SQLite scan reuse",
    items: [
      "[Shared Budget Estimator (PR #18)] Added an opt-in **Shared Budget** section in the 4-pool quota modal for family/team shared accounts: supports 2–6 way split presets or custom 5h/weekly personal caps, estimates local device share via step-ledger diffs, and persists anonymized `acct_<16hex>` hashes with cross-process file locks and zero extra RPCs.",
      "[Zero Overhead & Single-Pass Scan] Skips SQLite scans, `.json`/`.lockdb` writes, and HUD background watchers when disabled; reuses a single 7-day `step_ledger` scan in `GET /api/quota` when enabled, with exit `flush()` and anti-ratchet smoothing.",
      "[Modal & Light Mode Polish] Elevated modal to `document.body` with narrow-panel wrapping, keyboard focus loop, and auto-close on tab switch; fixed `var(--accent)` button borders and disabled submission controls while account identity is pending.",
    ],
  },
  {
    version: "1.5.7",
    date: "2026-12-07",
    title: "Full light-mode adaptation, 1024px seam-line regression fix & context chart style toggle",
    items: [
      "[Light Mode Visual Adaptation] Rebuilt host light-theme detection (supporting CSS Color 4 `oklch`/`color(srgb)` while avoiding self-pollution from composer/wallpaper styles); composer presets, native HUD v2.6.3 pills/rings, sidebar timestamps, and burn alerts adapt automatically, with a ceramic-white soft scrim for dark wallpapers.",
      "[1024px Seam-Line Fix (PR #14)] Scoped large-card `backdrop-filter` to dark local wallpaper mode only and switched light-canvas (`is-light-canvas`) and shared-wallpaper (`host-css-shared`) modes to translucent glass surfaces, eliminating Chromium ANGLE/D3D11 compositor tile seams.",
      "[Context Chart Style Toggle] Added a header icon button on the General tab's Context Usage card to switch seamlessly between the new monochrome ring + 4-row breakdown and the classic colored pie + 2-column legend.",
    ],
  },
  {
    version: "1.5.6",
    date: "2026-12-06",
    title: "Opt-in high-risk hot-swap without restart & dark tooltip shadow fix under wallpapers",
    items: [
      "[Hot-Swap Without Restart (High Risk)] Added `account_hot_swap.mjs` (off by default; requires explicit risk confirmation): switches accounts in place by backing up and overwriting system credentials, waking `language_server` via `HasAuthToken`, and syncing CDP frontend state in seconds without restarting Antigravity.",
      "[Tooltip Shadow Fix] Tightened `popupSurfaceBlock` selectors for `[data-side]`, `[role=\"tooltip\"]`, and `[data-radix-popper-content-wrapper] > *` to exclude transparent outer wrappers and empty/closed containers, eliminating lingering dark rectangles when hovering sidebar sessions.",
    ],
  },
  {
    version: "1.5.5",
    date: "2026-12-06",
    title: "macOS / Linux & agym CLI support, 8-category cache drop attribution & 51% lighter boost rules",
    items: [
      "[macOS & Linux Support] Added centralized platform capability detection (`GET /api/platform`): macOS and Linux desktops default to zero-patch CDP mode with `.command` / `.sh` + `.desktop` launchers; added native macOS/Linux system helpers and `0o600` AES-256-GCM encrypted vault + transactional hot-swap for headless SSH Linux.",
      "[agym CLI & /statusline HUD] Added zero-dependency `agym` / `agy-monitor` CLI (`status`, `usage --drops`, `watch`, `boost`, `accounts`, `cdp`, `statusline`, and standalone `web` console with `ssh -L` hints) and upgraded the official `agy` `/statusline` HUD.",
      "[8-Category Cache Drop Attribution] Refined cache drop reasons into **Compact / Model Switch / Tier Switch / Idle Timeout / Error Retry / Host Rebuild / Partial Miss / Node Bypass**, raised burn-alert defaults to `600K` with 60m snooze, and fixed missing `await` in summary CSV export.",
      "[51% Lighter Boost Rules] Cut injected boost rule size by ~51%, replaced outdated 4x subagent billing warnings with live external-audit `429` telemetry, and added `<1ms` directory `mtime` fast-path short-circuiting to upload compression.",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-12-06",
    title: "Goldfish fresh diff review, untested-edit & error circuit breaker, pre-commit secret scanner & plugin audit calibration",
    items: [
      "[Goldfish Fresh Diff Review] Added on-demand `fresh-diff-review` skill and **Goldfish Review** button in Mastery overview and agent detail headers to dispatch an isolated read-only subagent checking uncommitted diffs for logic regressions, race conditions, leaked secrets, and over-engineering.",
      "[Untested Edits & Error Breaker] Tracks source edits vs test/build checks in Mastery (flagging `Untested` / `Edited, Untested` badges) and attaches local `agy-code-discipline` hook to inject a root-cause stop-and-check prompt after `>=2` consecutive identical command failures.",
      "[Pre-Commit Secret Scanner] Upgraded `dangerGuard` with read-only `hooks/git_secret_scanner.mjs`: never blocks reading `.env` during debugging, but scans staged/outgoing lines on `git commit` / `git push` for API keys, PEM keys, or staged `.env` files and prompts for confirmation.",
      "[Plugin Audit Calibration] Fixed false-positive `destructive_shell` flags on defensive `PreToolUse` hooks, added nested `tools.<name>.eager: true` parsing in `mcp_config.json`, and calibrated first-turn token warning thresholds (`6K / 15K` per plugin, `12K / 20K` total).",
    ],
  },
  {
    version: "1.4.9",
    date: "2026-12-05",
    title: "4-pool quota & CSV export, context hotspots & cache attribution, multi-channel burn alerts, command rollback & plugin audit",
    items: [
      "[4-Pool Quota & CSV Export] Added 4-pool quota breakdown popover (Gemini Standard / Argon / Carbon and GPT&Claude) with burn-rate ETA, one-click **Export CSV**, and pixel-accurate icon-only button collapse to prevent text overlap.",
      "[Context Hotspots & Cache Tags] Added **Top 5 Hotspots** drawer to locate the largest context blocks and copy `/compact`, plus 4-category Prompt Cache miss attribution filters in the request log.",
      "[Burn Alerts & Mobile Webhooks] Monitors token burn spikes, tool spin loops, and audit escalations across global banners, pet bubbles, and desktop notifications, with Feishu / WeCom / DingTalk / Bark / custom webhook push in the Other tab.",
      "[Command Rollback (shellSnapshot)] Added non-invasive `git stash create` snapshots via `PreToolUse` hook with one-click **Diff** and **Revert** (auto-creating a safety backup first) in Mastery.",
      "[Plugin Security & Startup Audit] Added read-only audit modal scanning installed plugins for hooks, eager MCP tool counts, rule/skill first-turn token cost, and sensitive permissions.",
      "[Log Slimming & Sandbox Hook Fix] Automatically folds `>8.5KB` command outputs while preserving head/tail, errors, exit code, and full spill log path; fixed `sandbox_memory_hook` self-trigger loop on `0xC0000142`.",
    ],
  },
  {
    version: "1.4.8",
    date: "2026-12-05",
    title: "Zero-intrusion pasted/dropped media compression (ttftBoost) & zero-rAF ambient effects gallery",
    items: [
      "[Upload Compression (ttftBoost)] Added `PreInvocation` hook (`hooks/ttft_upload_compress_hook.mjs`) to compress large pasted/dropped images (`>1280px` or `>=180KB`), videos (`>=1.5MB` -> `1fps <=1280px`), and audio (`>=512KB` -> mono `16kHz`) in place before model ingestion, skipping `/compact` and >15m-old attachments to protect prompt cache.",
      "[Ambient Effects Gallery] Added 7 pure-CSS GPU-composited effects (Snow, Sakura, Rain, Fireflies, Maple Leaves, Aurora Meteors, Digital Matrix) with intensity control and independent Console / Window / Composer / Fullscreen scopes (off by default, zero `requestAnimationFrame`).",
    ],
  },
  {
    version: "1.4.7",
    date: "2026-12-05",
    title: "5 community workflow boosts: sandbox memory, nested rules, chat UX boost, idle cache guard & proxy region check",
    items: [
      "[Sandbox Memory] Dual-stage `PostToolUse` + `PreInvocation` hook (`hooks/sandbox_memory_hook.mjs`) remembers Windows `0xC0000142` / `EPERM` sandbox blocks (40 entries, 14-day TTL) and hints `boost_run_checks` or unsandboxed execution before retrying.",
      "[Nested Rules] Discovers module-level `AGENTS.md` / `GEMINI.md` below workspace root on deep reads/writes (never duplicating root rules), sanitizes prompt-injection patterns, and injects once per session within a 3KB/file, 6KB/batch budget.",
      "[Chat UX Boost (HUD v2.5.0)] Copies KaTeX math as clean `$...$` / `$$...$$` from `application/x-tex`, adds a **Continue ▶** pill when idle, and supports **double-Esc** quick interrupt (locked by default in strict/medium-high protection).",
      "[Idle Cache Risk Guard] Flags large contexts (`>=120K` tokens) idle `>=10m` with an amber footer banner (one-click `/compact`, handoff, or dismiss) and amber context-ring glow.",
      "[Proxy Region & Dual-Endpoint Check] Adds credential-free Cloudflare Trace exit-country check and dual-endpoint (`daily-cloudcode-pa` + `generativelanguage`) latency test, flagging restricted regions (`CN`/`HK`/`MO`/`RU`) and avoiding them during Clash/Mihomo node selection.",
    ],
  },
  {
    version: "1.4.6",
    date: "2026-12-05",
    title: "Headless multi-client SQLite telemetry, per-model safety-review rows, 2026.12 pricing & native auth sync",
    items: [
      "[Headless SQLite Telemetry] Upgraded `scan_worker` to decode `conversations/*.db` (with `-wal` bypass) across IDE/CLI/backup roots and added `mcp_telemetry_daemon` on `boost_mcp` (yielding to active sidecar leases) so metering and HUD updates work even with the console closed.",
      "[Per-Model Safety Rows & 2026.12 Pricing] Splits safety-review estimates by underlying model (`safety-flash-lite`, `safety-gemini-4-hydrogen-sonar`, etc.) without polluting the top-right USD total, and updates the 2026.12 pricing table.",
      "[Native Auth & Popover Fixes] Added 4-tier current-email fallback (`refreshTokenHash` -> local LS `GetUserStatus` -> `app_storage.json` -> captured `userinfo`) and fixed dark-mode white flash and `backdrop-filter` submenu clipping on composer popovers; merged PR #16 `Stop` safety net.",
    ],
  },
  {
    version: "1.4.5",
    date: "2026-12-04",
    title: "Composer style gallery & popover sync, Global Rules restore, dual-HUD anti-overlap & PR #15",
    items: [
      "[Composer Styles & Popovers] Added **12 built-in composer styles**, per-attribute sliders, and AI style creator (`composer_style_mcp` + `composer-style-creator` skill), syncing `/`, `@`, model/permission pickers, `+` menu, and queued messages.",
      "[Global Rules Restored] Restored **Global Rules Presets / Default Prompt Injection** as a dedicated card in the Other tab with built-in presets, token counts, `.md` import, and security notice.",
      "[Dual-HUD Anti-Overlap] `AgyBackdrop.cs` now watches `native_hud_status.json` to yield to the native DOM HUD, fixes `popBadge` `>=90%` red / `>=75%` amber coloring, and tightens stage-report hooks.",
      "[Sessions Hub (PR #15)] Merged **PR #15** with smooth window transitions, exact timestamp sorting, orthogonal status badges, opaque hover actions, and duplicate-item cleanup.",
    ],
  },
  {
    version: "1.4.4",
    date: "2026-12-03",
    title: "Memory modal above-the-fold redesign & PR #14 (eliminating solid-canvas compositor seam lines)",
    items: [
      "[Memory Above-the-Fold] Promoted **AGY Host Deep Slimming** (Go/GPU/V8 caps + zero-intrusion Go command) and **Auto-Optimize** to the top of the Memory modal, condensing diagnostic banners into a compact single-line alert.",
      "[Seam-Line Fix (PR #14)] Scoped `backdrop-filter` (with `isolation: isolate`) across 6 Minimal UI containers to wallpaper mode only, eliminating vertical compositor flicker lines on solid backgrounds.",
    ],
  },
  {
    version: "1.4.3",
    date: "2026-12-03",
    title: "53-week heatmap, Ctrl+K full-session search, upstream model_id grouping & eager core tools",
    items: [
      "[Heatmap & Ctrl+K Search] Added **53-week Token/Activity Heatmap** (filterable by `model_id` with daily top-3 breakdown) and **`Ctrl+K` full-session search** across commands, code blocks, and Q&A.",
      "[Upstream Model Grouping] Groups token usage, logs, and request details by upstream **`model_id`** (`upstream_model`), cleanly separating A/B slots like `gemini-4-neon` vs `gemini-4-neon-control`.",
      "[Eager Tools & Hardening] Set only the 3 core tools (`boost_batch_search` / `boost_apply_edits` / `boost_run_checks`) to Eager in `mcp_config.json`, added strict MCP `cwd` guards, `<=8.6KB` session handoff cap, Windows `cmd.exe` fast-path, and edit-drift/uniqueness protections.",
      "[Engine & Uninstall Fixes] Added 14 audit fixes including idle `boost_mcp` reload, multi-repo isolation, process-tree timeout kills, `uninstalling.lock`, and WSL2 cleanup.",
    ],
  },
  {
    version: "1.4.2",
    date: "2026-12-03",
    title: "One-click clean uninstall in Other tab & Appearance Studio gallery redesign",
    items: [
      "[One-Click Uninstall] Added **Uninstall** button and confirmation modal at the bottom of the Other tab (with optional personal data/wallpaper purge): stops companions, restores window opacity, removes injections/CLI `statusLine`, restores `app.asar`, and removes the plugin directory.",
      "[Appearance Redesign] Upgraded Appearance Studio to a scrollable 4-preset palette row, `1x6` color controls + wide live preview, and a 16:9 vertical wallpaper gallery.",
    ],
  },
  {
    version: "1.4.1",
    date: "2026-12-02",
    title: "Apple Minimal UI overhaul, fullscreen wallpaper overlap fix & memory/router fixes",
    items: [
      "[Minimal UI Overhaul] Introduced **Apple Minimal UI** with lossless **Minimal / Classic** switching, refreshed all 7 tabs with sliding nav and responsive breakpoints, and added Bar / Card / Mini-Card account view cycling.",
      "[Fullscreen Wallpaper v10 (2.3.7)] Excludes built-in browser overlays to prevent blank screens and detects sidebar/composer overlap in fullscreen mode without affecting split views.",
      "[Memory & Network] Bypasses the 10m cooldown for emergency cache trim when system RAM hits `>=97%`, and adds native **IPv4 direct fallback** in `proxyAwareFetch` to bypass OpenWrt IPv6 blackholes.",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-01",
    title: "Context Optimizer benchmarks, AGY host deep memory slimming & unified relative timestamps",
    items: [
      "[Context Optimizer] Added **Context Optimizer** (default ON): `boost_run_checks` folds passing logs to 2–3 lines, `boost_read_delta` skips unchanged ranges, `boost_batch_search` distills diffs/outlines `<=7.2KB`, and `boost_context_ledger` pins verified state—saving **~226KB (88K–90K tokens, -26% to -27%)** in a 132-turn replay.",
      "[Host Deep Slimming] Added startup caps for Go `language_server` (`GOMEMLIMIT` + `GOGC`), Chromium GPU textures, and Electron V8 old-space, plus live GC/cache-trim signals and one-click PowerShell Go env copy for strict mode.",
      "[Relative Timestamps] Unified project badges, host sidebar short times (HUD v2.1.0), and Sessions Hub relative timestamps with hover padding.",
    ],
  },
  {
    version: "1.3.9",
    date: "2026-12-01",
    title: "Gemini Network Optimizer, 3-round outlier-trimmed benchmark & isolated AI group routing",
    items: [
      "[3-Round Benchmark] Added **Gemini Network Optimizer** in the Other tab with 3-round outlier-trimmed HTTP/2 vs HTTP/1.1 cold/warm tests, TUN + system proxy conflict detection, TTFT breakdown, and baseline comparison.",
      "[Tunnel Keepalive] Built-in zero-decryption **HTTP/2 pre-warm keepalive** (8-byte PING every 25s, ~26MB/month, zero credentials) keeping warm first-packet latency around **82–92ms**, plus `--disable-quic` launch flag support.",
      "[Safe Node Routing] Defaults to **Follow Settings** (never auto-switches nodes); optional **Auto Switch** targets only isolated Clash/Mihomo AI/Gemini policy groups with a 30m lock and one-click Mihomo override snippet.",
    ],
  },
  {
    version: "1.3.8",
    date: "2026-12-01",
    title: "Overview live telemetry card, descending Boost tiers & end-to-end CPU/RAM slimming",
    items: [
      "[Overview Telemetry Card] Added a live telemetry card under Antigravity's right Overview panel (synced via CDP and native injection) showing **real model ID, context bar, tok/s, cache hit %, and 5h/weekly quota bars**.",
      "[Boost Reordering] Reordered Boost items by impact into **Recommended (Default ON · 5)** and **Optional (Default OFF · 3)** while preserving existing user toggles.",
      "[Backend Slimming] Skips full `step_ledger` scans and WAL writes when idle, adds `(step_type, created_at_ms)` index, uses lightweight single-row HUD queries, and caches `stat` calls.",
      "[Injection Slimming] Reduced native main-process hook sync to **<2 KB** incremental updates, merged host localization into a single pruned `TreeWalker`, and added dirty-checking to HUD/quota cards.",
    ],
  },
  {
    version: "1.3.7",
    date: "2026-12-01",
    title: "Audio/video TTFT compression, Gemini efficiency pack, classic HUD quota animation & PR #13",
    items: [
      "[Classic HUD Animation] Added **5h + weekly dual quota rings**, 3-tier narrow-width collapse, and 60fps curtain/shimmer animations (auto-disabled in Lite Mode) to the classic floating HUD.",
      "[Media Compression] Added `boost_compress_media` to `ttftBoost`: compresses large videos to `1fps <=1280px` MP4 (**17.4MB -> 0.52MB / -97%**) and large audio to `32kbps` MP3 (passes through if `ffmpeg` is absent).",
      "[Efficiency Pack] Added `outline` mode to `boost_batch_search`, `flash` subagent guidance, and pinned active-files/constraints/verification preservation in `boost_read_session`.",
      "[Cache Guard & Thinking Split] Added **Stage for Idle** when toggling rules/MCP in active `>=80K` sessions and split thinking-token ratios + cache-drop badges in request details.",
      "[Wallpaper Defaults] Disabled image/desktop wallpapers by default for new installs (auto-selects default image on enable; existing configs preserved).",
      "[macOS Fix (PR #13)] Merged PR #13 (@WhiteNorth): prefers `/usr/bin/swiftc` with `SDKROOT` injection on CLT-only macOS installs.",
    ],
  },
  {
    version: "1.3.6",
    date: "2026-12-01",
    title: "Default 'Block Medium/High Risk', ToS downgrade confirmation modal & locked-feature tooltips",
    items: [
      "[Default Compliance] Set default protection policy for new installs to **Block Medium/High Risk** (non-invasive overlay + classic floating HUD, no `app.asar` edits, multi-account & proxy injection locked); existing user configs are preserved.",
      "[Risk Confirmation] Switching to a lower protection tier opens a **Risk & Terms of Service Confirmation** modal detailing affected clauses (`6(a)` / `6(b)` / `6(c)` and local RPCs) with an open-source disclaimer.",
      "[Locked Tooltips] Hovering over disabled controls in Appearance / Other / Accounts displays a tooltip pointing to the Protection Policy setting, plus a direct jump button on the locked Accounts page.",
    ],
  },
  {
    version: "1.3.5",
    date: "2026-11-30",
    title: "Cross-window session handoff, one-click session ID copy & project activity ages",
    items: [
      "[Session Handoff] Added the 8th Boost toggle **Session Handoff** (off by default): provides `boost_read_session` and a `PreInvocation` auto-detect hook to pull full request history + latest checkpoint + post-compaction delta when pasting a session UUID—cutting handoff tokens by **81.1% (5.3x)** in a 56MB benchmark.",
      "[One-Click Copy] Added a **Copy Session ID** icon on session rows in General for instant cross-window handoff.",
      "[Project Activity Age] Added right-aligned relative age badges (`<14d` / `14–29d` / `>=30d` color tiers) to the left project list for quick cleanup.",
    ],
  },
  {
    version: "1.3.4",
    date: "2026-11-29",
    title: "4 practical Boost toggles & sidebar hover anti-misclick",
    items: [
      "[Quota Auto-Resume] Automatically wakes a paused session once after a 5h/weekly quota reset is confirmed (disarms if resumed manually), with zero account switching.",
      "[Rule-Only Speedups] Added **Code Discipline** and **Native Few-Turn** pure-rule toggles with zero MCP or extra review overhead.",
      "[Danger Guard] Local `PreToolUse` hook blocking `rm -rf /`, `irm | iex`, and `.env` exfiltration at 0 tokens, and prompting confirmation on `git reset --hard` / force-push.",
      "[Anti-Misclick Hover] Truncates long sidebar session titles on hover with 8px padding and hides the hover archive button (kept inside `...` menu) to prevent accidental archiving.",
    ],
  },
  {
    version: "1.3.3",
    date: "2026-11-29",
    title: "Boost tab streamlining & Windows NTFS Junction entrypoint fix",
    items: [
      "[Boost Streamlining] Removed redundant outline-first and output-trimming wrappers that added MCP review latency over native `read_file`, keeping only high-impact tools.",
      "[Junction Fix (PR #12)] Merged PR #12 (@Elosiad): resolves realpath entrypoints so Windows NTFS Junctions in `~/.gemini/config` launch sidecar, MCP, and scanner workers cleanly.",
    ],
  },
  {
    version: "1.3.2",
    date: "2026-11-29",
    title: "Default 'High Risk Only', PR #11 lease handover, multi-DPI scaling & RPC throttling",
    items: [
      "[Default Tier] Adjusted default protection to **High Risk Only** (blocking multi-account switching while keeping wallpapers, HUD, and TUN-free proxy available).",
      "[Seamless Handover (PR #11)] Merged PR #11 (@GreenNa717): CDP ownership circuit-breaker, preserves new host DOM on relinquish, and hands over leases within 30ms.",
      "[Multi-DPI Pet Positioning] Switched Desktop Pet context menus, submenus, dragging, and lock badges to Win32 physical pixel coordinates across mixed-DPI monitors.",
      "[RPC Throttling] Caches `GetUserStatus` for 30m and backs off idle quota polling from 2m to 10m with exponential error backoff, cutting idle scoped RPCs by ~95%.",
    ],
  },
  {
    version: "1.3.1",
    date: "2026-11-29",
    title: "Streamlined changelog & hanging-indent tag layout",
    items: [
      "[History Cleanup] Rewrote all v1.0.0–v1.3.1 release notes for clarity and conciseness.",
      "[Tag Layout] Added fixed tag pills with hanging-indent alignment and bold highlights.",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-11-29",
    title: "4-tier Protection Policy, TTFT image compression & audit saver",
    items: [
      "[4-Tier Protection] Added Off / High Risk Only / **Block Medium/High (Default)** / Strict tiers with per-tier preference memory.",
      "[TTFT Boost] Compresses large local images to `<=1280px` WebP before reading, cutting multi-image TTFT from **9.76s to 5.65s (-42.1%)**.",
      "[Audit Saver] Reduces false-positive audit overhead with 4x proxy self-checks, live audit telemetry, and hot MCP tool gating.",
      "[Stability Fixes] Fixed post-restart HUD flicker, expired quota lockups, and merged PR #10 performance and IME focus fixes.",
    ],
  },
  {
    version: "1.2.4",
    date: "2026-11-28",
    title: "Fix /compact triggering Mastery progress summaries",
    items: [
      "[Hook Fix (PR #9)] Merged PR #9 (@Elosiad) to skip `/compact` commands so they no longer pollute Mastery summaries.",
    ],
  },
  {
    version: "1.2.3",
    date: "2026-11-28",
    title: "Fix post-update injection deadlock on Windows",
    items: [
      "[Exit Swap] Added a detached exit-time atomic swap worker to resolve Windows file locks on `app.asar` after Antigravity updates.",
      "[Status Hint] Added clear **Persisted · Applies on Restart** guidance in Appearance.",
    ],
  },
  {
    version: "1.2.2",
    date: "2026-11-27",
    title: "Deep host localization v2, Boost tab & TUN-free proxy",
    items: [
      "[Host Localization] Dictionary-driven host UI translation with lossless one-click revert to English.",
      "[Boost Tab] Added 3 opt-in efficiency toggles with hover previews and fullscreen detail modals.",
      "[TUN-Free Proxy] Added system proxy and custom HTTP/SOCKS5 proxy support with latency testing and HTTP/1.1 force mode.",
      "[Security] Added macOS/Linux keychain support and automatic `app.asar` restore on uninstall.",
    ],
  },
  {
    version: "1.2.1",
    date: "2026-11-27",
    title: "macOS native Desktop Pet, UI declutter & weighted account quota",
    items: [
      "[macOS Pet (PR #8)] Merged PR #8 (@WhiteNorth) native Swift transparent desktop pet with sleep/idle power optimizations.",
      "[UI Declutter] Trimmed redundant descriptions and tightened spacing in the Other tab.",
      "[Weighted Quota] Recognizes Free / Pro / **Ultra 5x / Ultra 20x** tiers and computes weighted total remaining quota.",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-11-27",
    title: "End-to-end RAM/VRAM slimming & Lite Mode",
    items: [
      "[RAM Slimming] Streaming scanner eliminates **300–520 MB** peak spikes and moves background scans into worker threads.",
      "[VRAM Reduction] Disables companion upscaling, lazy-loads pet tracks, pre-blurs wallpapers offline, and throttles when idle/occluded.",
      "[Lite Mode] Added optional **Lite Mode** toggle to disable blur and decorative animations.",
    ],
  },
  {
    version: "1.1.9",
    date: "2026-11-27",
    title: "Added on-demand downloadable 'Gemini Neko' Desktop Pet",
    items: [
      "[Lightweight Core] Keeps only a **69 KB** transparent preview card in the main package.",
      "[On-Demand Pack] Downloads the **144-frame HD animation pack** from GitHub Releases with proxy support and SHA-256 verification.",
    ],
  },
  {
    version: "1.1.8",
    date: "2026-11-26",
    title: "Compliant CLI quota channel & Quota Master Toggle",
    items: [
      "[Compliant Channel] Prefers zero-request CLI `statusLine` snapshots without direct probing.",
      "[Master Toggle] Added the Other tab and **Quota Master Toggle** to pause all quota polling and adapt the UI cleanly.",
    ],
  },
  {
    version: "1.1.7",
    date: "2026-11-26",
    title: "Account tier grouping & eliminate false AT-expired alerts",
    items: [
      "[Account Groups] Added `default / pro / ultra 5x / ultra 20x` and custom groups with live weighted totals and filtering.",
      "[Stability] Fixed false **AT expired** warnings on idle accounts and blocked polling of banned/expired accounts.",
    ],
  },
  {
    version: "1.1.6",
    date: "2026-11-26",
    title: "Abnormal account handling, missing sidebar fix & sticky-header wallpaper mask",
    items: [
      "[Abnormal Accounts (PR #5)] Merged PR #5 (@GreenNa717) to classify banned/verify/expired states with one-click low-risk AT refresh.",
      "[Sidebar Fix (PR #6)] Merged PR #6 (@Elosiad) fixing missing sidebar Projects list when wallpaper is off.",
      "[Sticky Mask] Added 1:1 wallpaper masking to sticky headers so scrolling text never bleeds through.",
    ],
  },
  {
    version: "1.1.5",
    date: "2026-11-25",
    title: "Fix ENOENT error during persistent injection",
    items: [
      "[Hotfix] Uses `original-fs` on Windows Electron runtimes when reading/writing `app.asar`.",
    ],
  },
  {
    version: "1.1.4",
    date: "2026-11-25",
    title: "Persistent pure-CSS window wallpaper, full frost & dual quota rings",
    items: [
      "[Mode 3 Wallpaper] Added **persistent pure-CSS injection** for 100% sharp text and seamless shared wallpaper across main window and console.",
      "[Native HUD] Upgraded Shadow DOM composer bar with **5h/weekly dual quota rings** and curtain animation.",
      "[Conservative Switch] Aligned with Cockpit low-risk defaults by disabling idle background account polling.",
    ],
  },
  {
    version: "1.1.3",
    date: "2026-11-24",
    title: "AGY Memory Manager & multi-line pet progress bubbles",
    items: [
      "[Memory Manager] Added topbar **RAM pill** and diagnostics modal with one-click trim and auto-optimize threshold.",
      "[HUD Fix] Isolated console DOM from host rings and added optional **Zero-UIA Memory Saver**.",
      "[Pet Bubbles] Split `{quota5h}/{quota7d}` variables and added multi-line **Session Progress** list formatting.",
    ],
  },
  {
    version: "1.1.2",
    date: "2026-11-24",
    title: "Pluggable AI Desktop Pet Studio (PR #3)",
    items: [
      "[Pet Studio (PR #3)] Merged PR #3 (@GreenNa717) adding the **6-track frame studio**, transparent companion, and **AI sprite-sheet MCP tools**.",
      "[Live Quota] Added remaining quota variables to pet bubbles, high-DPI support, and anti-orphan guards.",
    ],
  },
  {
    version: "1.1.1",
    date: "2026-11-24",
    title: "Per-version changelog update/rollback & OAuth auto-renewal",
    items: [
      "[Version Travel] Added the Changelog modal with **one-click update or rollback** to any release while preserving configs.",
      "[OAuth Fix] Fixed false 401s, wired end-to-end auto-renewal, removed merged Argon pool, and fixed model-switch rollback.",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-11-24",
    title: "Encrypted multi-account manager & auto-switch",
    items: [
      "[Accounts Hub] Added **DPAPI hardware-encrypted vault** with current-account capture, browser OAuth, and batch import/export.",
      "[Auto-Switch] Added one-click safe account switch (with auto-backup rollback) and **5h/weekly exhaustion auto-switch**.",
      "[Mastery Input] Added inline message composer (with images and skill commands) and upstream model verification.",
    ],
  },
  {
    version: "1.0.13",
    date: "2026-11-22",
    title: "Accurate TTFT & true token output speed",
    items: [
      "[Exact Telemetry] Parses nanosecond session timestamps for per-turn **TTFT**, duration, and true `tok/s`.",
      "[Startup] Switched wallpaper companion cold-start probe to short polling.",
    ],
  },
  {
    version: "1.0.12",
    date: "2026-11-22",
    title: "Companion anti-flicker hardening & sleep/lock auto-recovery",
    items: [
      "[Stability] Fixed black-flash flicker, lingering translucency, and modal re-entrancy crashes with **sleep/lock auto-recovery**.",
      "[Sync] Real-time HUD sync across conversation switches and split-view fixes.",
    ],
  },
  {
    version: "1.0.11",
    date: "2026-11-22",
    title: "Official 5-hour / weekly quota rings",
    items: [
      "[Live Quotas] Zero-config local service connection displaying **5h and weekly remaining rings** with exact reset countdowns.",
      "[Layout Lock] Equal-height top cards with internal scrolling for model breakdowns.",
    ],
  },
  {
    version: "1.0.10",
    date: "2026-11-21",
    title: "Sidebar layer tint fix & WSL2 tunnel hardening",
    items: [
      "[Visual Fix] Improved CDP layer traversal so stacked sidebar layers no longer tint grey over wallpapers.",
      "[WSL2 Hardening] Fixed large-response truncation, cross-OS path mapping, and auto-rebuild on self-update.",
    ],
  },
  {
    version: "1.0.9",
    date: "2026-11-21",
    title: "Win + WSL2 wallpaper support & request details modal",
    items: [
      "[WSL2 Support] Full **Win + WSL2 (including NAT)** wallpaper and admin-free loopback tunnel support.",
      "[Request Log] Added **10-entry request details modal**, pinned favorite sessions, and side-by-side image gallery.",
    ],
  },
  {
    version: "1.0.8",
    date: "2026-11-21",
    title: "Responsive wide/narrow layouts & performance tuning",
    items: [
      "[Responsive Layout] Adapts wide/short windows and gracefully collapses narrow composer HUD metrics by priority.",
      "[Fullscreen] Auto-hides bottom HUD in fullscreen console and optimizes companion decoding and backend scans.",
    ],
  },
  {
    version: "1.0.7",
    date: "2026-11-21",
    title: "Customizable bottom HUD toggles & dual-monitor guard",
    items: [
      "[Custom HUD] Click the bottom ring to toggle **Speed / Cache / Model / Context** indicators.",
      "[Guides] Added hover guide to open console and dual-monitor overlap / quota-popup avoidance.",
    ],
  },
  {
    version: "1.0.6",
    date: "2026-11-21",
    title: "GPU-accelerated backdrop & 10 context-ring precision fixes",
    items: [
      "[Smooth Tracking] Upgraded backdrop companion to **GPU acceleration + VSync window tracking** with crash-safe opacity restore.",
      "[Precision] Fixed 10 telemetry bugs including inflated compaction summaries and cross-session speed bleed.",
    ],
  },
  {
    version: "1.0.5",
    date: "2026-11-21",
    title: "Authoritative subagent status & safe path validation",
    items: [
      "[Status Accuracy] Uses authoritative subagent states, strips leaked thinking tags, and adds exact diff line counts.",
      "[Security] Blocks unsafe UNC paths and direct executable launches, isolates per-session hook states, and fixes multi-DPI lightbox offsets.",
    ],
  },
  {
    version: "1.0.4",
    date: "2026-11-20",
    title: "Scheduled summaries off by default & race condition fix",
    items: [
      "[Opt-In] Changed Mastery scheduled summaries to off by default and fixed mid-session enable and polling races.",
    ],
  },
  {
    version: "1.0.3",
    date: "2026-11-20",
    title: "Native opaque fullscreen image lightbox",
    items: [
      "[HD Viewer] Clicking images in Mastery opens a **100% opaque native lightbox** with wheel zoom, pan, and reveal-in-folder.",
    ],
  },
  {
    version: "1.0.2",
    date: "2026-11-20",
    title: "Inline image gallery in Mastery",
    items: [
      "[Image Gallery] Automatically extracts local images from conversation timelines into a zoomable thumbnail grid.",
    ],
  },
  {
    version: "1.0.1",
    date: "2026-11-20",
    title: "One-click self-update, session jump & anti-orphan window",
    items: [
      "[Quick Actions] Added **auto update check / one-click upgrade** and GitHub button to topbar, plus session jump in Mastery.",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-11-20",
    title: "Initial open-source release",
    items: [
      "[Core Trio] Delivered **General (Telemetry & Quotas)**, **Mastery (Multi-Agent Topology & Timeline)**, **Appearance (Themes / Wallpapers / Bottom HUD)**, and cross-platform one-click installers.",
    ],
  },
]);

function normalizeVersionText(v) {
  return String(v || "")
    .trim()
    .replace(/^v/i, "");
}

function compareSemverLocal(a, b) {
  const parse = (v) =>
    normalizeVersionText(v)
      .split("-")[0]
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function parseReleaseBodyToItems(bodyText, fallbackTitle) {
  const lines = String(bodyText || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const items = [];
  for (const line of lines) {
    if (/^#{1,6}\s/.test(line) || /^---+$/.test(line) || /^!\[/.test(line) || /^\|/.test(line)) {
      continue;
    }
    const cleaned = line
      .replace(/^[-*•]\s+/, "")
      .replace(/^\d+\.\s+/, "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim();
    if (cleaned.length >= 4) {
      items.push(cleaned);
    }
    if (items.length >= 5) break;
  }
  if (items.length === 0 && fallbackTitle) {
    items.push(fallbackTitle);
  }
  return items;
}

function appendEmphasisRuns(parent, text) {
  const raw = String(text || "");
  const parts = raw.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      const strong = document.createElement("strong");
      strong.className = "changelog-item-em";
      strong.textContent = part.slice(2, -2);
      parent.appendChild(strong);
    } else if (typeof document.createTextNode === "function") {
      parent.appendChild(document.createTextNode(part));
    } else {
      const span = document.createElement("span");
      span.textContent = part;
      parent.appendChild(span);
    }
  }
}

function appendFormattedChangelogItem(li, rawText) {
  const text = String(rawText || "").trim();
  const tagMatch = text.match(/^(?:【([^】]{1,16})】|\[([^\]]{1,28})\])\s*(.*)$/);
  if (tagMatch) {
    const tagEl = document.createElement("span");
    tagEl.className = "changelog-item-tag";
    tagEl.textContent = tagMatch[1] || tagMatch[2];
    li.appendChild(tagEl);
    const bodyEl = document.createElement("span");
    bodyEl.className = "changelog-item-body";
    appendEmphasisRuns(bodyEl, tagMatch[3]);
    li.appendChild(bodyEl);
    return;
  }
  const dotEl = document.createElement("span");
  dotEl.className = "changelog-item-dot";
  dotEl.setAttribute("aria-hidden", "true");
  li.appendChild(dotEl);
  const bodyEl = document.createElement("span");
  bodyEl.className = "changelog-item-body";
  appendEmphasisRuns(bodyEl, text);
  li.appendChild(bodyEl);
}

async function requestChangelogJson(apiFetch, url, options = {}) {
  const fetcher =
    typeof apiFetch === "function"
      ? apiFetch
      : typeof window !== "undefined" && typeof window.sidecar?.fetch === "function"
        ? window.sidecar.fetch
        : null;
  if (!fetcher) {
    throw new Error("Request channel unavailable");
  }
  const res = await fetcher(url, options);
  if (res && typeof res.json === "function") {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return data;
  }
  return res ?? {};
}

export function createChangelogModal({
  apiFetch,
  t,
  initialVersion = "1.3.2",
  onVersionApplied,
  onToast,
} = {}) {
  const modal = document.getElementById("changelogModal");
  const listEl = document.getElementById("changelogList");
  const inlineListEl = document.getElementById("otherInlineChangelogList");
  const currentVerBadge = document.getElementById("changelogCurrentVer");
  const footerMetaEl = document.getElementById("changelogFooterMeta");
  const triggerBtn = document.getElementById("changelogBtn");

  let translator = typeof t === "function" ? t : (k) => k;
  let currentVersion = normalizeVersionText(initialVersion) || BUILTIN_CHANGELOG_ENTRIES[0].version;
  let mergedEntries = BUILTIN_CHANGELOG_ENTRIES.slice();
  let isOpen = false;
  let applyingVersion = "";
  let applyingAction = "";
  let remoteFetched = false;
  let destroyed = false;
  const cleanups = [];

  const tr = (key, fallback, vars) => {
    let raw = typeof translator === "function" ? translator(key, vars) : "";
    if (!raw || raw === key) raw = fallback;
    if (!vars) return raw;
    return String(raw).replace(/\{\{?(\w+)\}?\}/g, (_, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : ""
    );
  };

  function mergeRemoteReleases(remoteList) {
    if (!Array.isArray(remoteList) || remoteList.length === 0) return;
    const byVer = new Map();
    for (const entry of BUILTIN_CHANGELOG_ENTRIES) {
      byVer.set(normalizeVersionText(entry.version), entry);
    }
    let changed = false;
    for (const rel of remoteList) {
      const ver = normalizeVersionText(rel?.version || rel?.tag);
      if (!ver || byVer.has(ver)) continue;
      const title = String(rel?.title || `v${ver}`)
        .replace(/^v?\d+\.\d+\.\d+\s*[-—–:]?\s*/i, "")
        .trim() || `Version v${ver}`;
      byVer.set(ver, {
        version: ver,
        date: String(rel?.date || "").slice(0, 10) || "",
        title,
        items: parseReleaseBodyToItems(rel?.body, title),
      });
      changed = true;
    }
    if (changed) {
      mergedEntries = Array.from(byVer.values()).sort((a, b) => compareSemverLocal(b.version, a.version));
    }
  }

  async function syncRemoteReleases({ force = false } = {}) {
    if (destroyed) return;
    if (remoteFetched && !force) return;
    try {
      const data = await requestChangelogJson(
        apiFetch,
        `/api/update/releases${force ? "?force=1" : ""}`,
        { method: "GET" }
      );
      if (destroyed) return;
      remoteFetched = true;
      if (data?.currentVersion) {
        const cleanCur = normalizeVersionText(data.currentVersion);
        if (cleanCur) currentVersion = cleanCur;
      }
      if (Array.isArray(data?.releases)) {
        mergeRemoteReleases(data.releases);
      }
      render();
    } catch {
      // Offline or rate-limited: builtin changelog remains fully usable
    }
  }

  async function handleVersionAction(targetVer, isRollback) {
    if (destroyed || applyingVersion) return;
    const cleanTarget = normalizeVersionText(targetVer);
    if (!cleanTarget) return;

    applyingVersion = cleanTarget;
    applyingAction = isRollback ? "rollback" : "update";
    render();

    const verb = isRollback ? "rollback" : "update";
    const verbPast = isRollback ? "Rolled back" : "Updated";
    onToast?.(`Downloading from GitHub (${verb}) to v${cleanTarget}…`, "info");

    try {
      const res = await requestChangelogJson(apiFetch, "/api/update/apply", {
        method: "POST",
        body: JSON.stringify({ targetVersion: cleanTarget }),
      });
      if (destroyed) return;
      if (res && res.ok) {
        const installedVer = normalizeVersionText(res.version || cleanTarget) || cleanTarget;
        currentVersion = installedVer;
        applyingVersion = "";
        applyingAction = "";
        render();
        onVersionApplied?.(res);
        onToast?.(
          `${verbPast} to v${installedVer}! Configs preserved; reload plugin or restart Antigravity to apply`,
          "success"
        );
      } else {
        applyingVersion = "";
        applyingAction = "";
        render();
        onToast?.(res?.error || `Failed to ${verb} to v${cleanTarget}; please retry`, "error");
      }
    } catch (err) {
      if (destroyed) return;
      applyingVersion = "";
      applyingAction = "";
      render();
      onToast?.(err?.message || `Failed to ${verb} to v${cleanTarget}; check network`, "error");
    }
  }

  function renderEntriesInto(targetListEl, { compact = false } = {}) {
    if (!targetListEl) return;
    targetListEl.innerHTML = "";

    mergedEntries.forEach((entry, idx) => {
      const isLatest = idx === 0;
      const cmp = compareSemverLocal(entry.version, currentVersion);
      const isCurrent = cmp === 0;
      const isUpgrade = cmp > 0;
      const isRollback = cmp < 0;
      const isApplyingThis = applyingVersion === normalizeVersionText(entry.version);

      const card = document.createElement("article");
      card.className = `changelog-entry${compact ? " is-inline-compact" : ""}${isLatest ? " is-latest" : ""}${isCurrent ? " is-current" : ""}`;
      card.setAttribute("data-version", entry.version);

      const head = document.createElement("div");
      head.className = "changelog-entry-head";

      const headLeft = document.createElement("div");
      headLeft.className = "changelog-entry-tags";

      const verPill = document.createElement("span");
      verPill.className = "changelog-ver-pill";
      verPill.textContent = `v${entry.version}`;
      headLeft.appendChild(verPill);

      if (isLatest) {
        const latestBadge = document.createElement("span");
        latestBadge.className = "changelog-badge is-latest";
        latestBadge.textContent = tr("changelog.latestBadge", "最新");
        headLeft.appendChild(latestBadge);
      }

      if (entry.date) {
        const dateEl = document.createElement("span");
        dateEl.className = "changelog-entry-date";
        dateEl.textContent = entry.date;
        headLeft.appendChild(dateEl);
      }

      const headRight = document.createElement("div");
      headRight.className = "changelog-entry-right";

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.setAttribute("data-changelog-action-version", entry.version);

      if (isCurrent) {
        actionBtn.className = "changelog-ver-action-btn is-current";
        actionBtn.disabled = true;
        actionBtn.setAttribute("data-changelog-action", "current");
        actionBtn.textContent = tr("changelog.currentBadge", "当前版本");
        actionBtn.title = `Currently installed: v${entry.version}`;
      } else if (isUpgrade) {
        actionBtn.className = `changelog-ver-action-btn is-upgrade${isApplyingThis ? " is-busy" : ""}`;
        actionBtn.disabled = Boolean(applyingVersion);
        actionBtn.setAttribute("data-changelog-action", "upgrade");
        actionBtn.textContent = isApplyingThis
          ? tr("changelog.actionUpgrading", "更新中…")
          : tr("changelog.actionUpgrade", "更新");
        actionBtn.title = `Click to download and update to v${entry.version} (preserves settings & rules)`;
        actionBtn.addEventListener("click", () => void handleVersionAction(entry.version, false));
      } else if (isRollback) {
        actionBtn.className = `changelog-ver-action-btn is-rollback${isApplyingThis ? " is-busy" : ""}`;
        actionBtn.disabled = Boolean(applyingVersion);
        actionBtn.setAttribute("data-changelog-action", "rollback");
        actionBtn.textContent = isApplyingThis
          ? tr("changelog.actionRollingBack", "回退中…")
          : tr("changelog.actionRollback", "回退");
        actionBtn.title = `Click to download and roll back to v${entry.version} (preserves settings & rules)`;
        actionBtn.addEventListener("click", () => void handleVersionAction(entry.version, true));
      }

      headRight.appendChild(actionBtn);
      head.appendChild(headLeft);
      head.appendChild(headRight);
      card.appendChild(head);

      const titleEl = document.createElement("h4");
      titleEl.className = "changelog-entry-title";
      titleEl.textContent = entry.title;
      card.appendChild(titleEl);

      const ul = document.createElement("ul");
      ul.className = "changelog-entry-list";
      const itemsToRender = compact ? (entry.items || []).slice(0, 3) : (entry.items || []);
      itemsToRender.forEach((text) => {
        const li = document.createElement("li");
        appendFormattedChangelogItem(li, text);
        ul.appendChild(li);
      });
      card.appendChild(ul);

      targetListEl.appendChild(card);
    });
  }

  function render() {
    if (currentVerBadge) {
      currentVerBadge.textContent = `v${currentVersion}`;
    }
    if (footerMetaEl) {
      footerMetaEl.textContent = tr("changelog.versionCount", "共 {count} 个版本", {
        count: mergedEntries.length,
      });
    }
    renderEntriesInto(listEl, { compact: false });
    renderEntriesInto(inlineListEl, { compact: true });
  }

  function open() {
    if (!modal) return;
    render();
    modal.hidden = false;
    isOpen = true;
    if (listEl) listEl.scrollTop = 0;
    if (triggerBtn) triggerBtn.setAttribute("aria-expanded", "true");
    void syncRemoteReleases({ force: false });
  }

  function close() {
    if (!modal) return;
    modal.hidden = true;
    isOpen = false;
    if (triggerBtn) triggerBtn.setAttribute("aria-expanded", "false");
  }

  if (triggerBtn) {
    triggerBtn.setAttribute("aria-haspopup", "dialog");
    triggerBtn.setAttribute("aria-expanded", "false");
    const onOpen = () => open();
    triggerBtn.addEventListener("click", onOpen);
    cleanups.push(() => triggerBtn.removeEventListener("click", onOpen));
  }

  if (modal) {
    const closeTargets = modal.querySelectorAll("[data-changelog-close]");
    closeTargets.forEach((el) => {
      const onClose = () => close();
      el.addEventListener("click", onClose);
      cleanups.push(() => el.removeEventListener("click", onClose));
    });
  }

  if (typeof document !== "undefined") {
    const onKeyDown = (e) => {
      if (isOpen && e.key === "Escape") {
        close();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    cleanups.push(() => document.removeEventListener("keydown", onKeyDown));
  }

  render();

  return {
    open,
    close,
    setCurrentVersion(ver) {
      const clean = normalizeVersionText(ver);
      if (clean && clean !== currentVersion) {
        currentVersion = clean;
        render();
      }
    },
    setTranslator(nextT) {
      if (typeof nextT === "function") {
        translator = nextT;
        render();
      }
    },
    syncRemoteReleases,
    getEntries() {
      return mergedEntries;
    },
    destroy() {
      destroyed = true;
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
    },
  };
}
