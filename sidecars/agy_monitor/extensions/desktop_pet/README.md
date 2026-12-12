# Pluggable Desktop Pet Extension (`desktop_pet`)

`sidecars/agy_monitor/extensions/desktop_pet/` is a self-contained, loosely coupled pluggable desktop pet extension built for **AGY Console (`agy-monitor`)**.

- **Plug-and-Play, Clean Removal**: All backend routes, isolated storage, frontend UI, i18n dictionaries, frame animation studio, sprite-sheet slicing/matting engine, MCP tools, and standalone Windows / macOS desktop pet companions live in this directory. Deleting this folder or setting `AGY_DISABLE_EXTENSIONS=1` leaves all core features and tests 100% functional.
- **Off by Default, Zero Overhead**: The desktop pet is disabled by default; when disabled, no companion process is started.

---

## Core Features

### 1. Dedicated "Pet" Tab & Topbar Quick Toggle
- Dynamically injects a dedicated **Pet** tab next to **Appearance** and adds a one-click toggle pill in the top bar (auto-collapses on narrow widths to prevent layout overflow).
- Includes a **live preview stage** with click-to-pat testing and track preview buttons (`Auto / Idle / Thinking / Done / Interact / Walk / Drag`).
- Supports **Auto / Desktop / In-Panel** display modes, falling back to an in-panel floating pet in non-desktop environments.

### 2. Built-in Pets & 6-Track Frame Animation Studio
- **3 Built-in Vector Pets**: Night Kitty (`neko`), Cyber Ghost (`ghost`), and Mecha Bot (`mecha`), dynamically tinted with your active theme accent color.
- **Single Image / Animated GIF Import**: Supports PNG / JPEG / WEBP / GIF (validated via real file-header magic bytes; SVG / XML injection is strictly blocked).
- **Custom Frame Animation Studio**:
  - Upload multi-frame sequences or slice a horizontal sprite sheet by column count;
  - Customize playback FPS (`1–30 FPS`) and **6 independent state tracks**:
    - `idle` (default idle, required)
    - `running` (Agent thinking / running)
    - `unread` (Task complete / unread)
    - `interact` (Click-to-pat interaction)
    - `walk` (Autonomous desktop roaming)
    - `drag` (Dragging with mouse)
  - Optional empty tracks automatically fall back to `idle`; editing and deleting automatically clean up orphan frame files.

### 3. Native Transparent Desktop Companions (`AgyDesktopPet.cs` / `AgyDesktopPetMac.swift`)
- **Windows Native Companion (`AgyDesktopPet.cs`)**: Lightweight WPF transparent process (`agy_desktop_pet.exe`) compiled zero-SDK using the built-in `.NET Framework`:
  - **Drag Physics**: Plays the `drag` track with velocity-driven pendulum swing (`-24°` to `+24°`), stretch, and elastic landing bounce.
  - **Autonomous Roaming**: Walks across the desktop work area when idle with directional mirroring and a one-click **Auto Roam** toggle.
  - **Custom Popup Bubble & 60fps Hardware-Accelerated Effects**: Includes 6 quick presets (`In/Out Tokens`, `Live TPS`, `Tokens + TPS`, `Model + Context`, `Full Telemetry`, `Cute Quotes`) and custom templates supporting `{in}`, `{out}`, `{tps}`, `{pct}`, `{model}`, `{cache}`, `{unread}`, `{quota5h}`, `{quota7d}`; uses `BitmapCache` + `BackEase / CubicEase` WPF animations.
  - **Interaction**: Single-click pat triggers `interact` frames, bounce, and floating `✨ / ♥ / ★` particles; double-click shows turn tokens and context usage.
  - **Wide Scale Range (`60%–500%`)**: Adjustable via console slider, context menu, or MCP tools.
- **macOS Native Companion (`AgyDesktopPetMac.swift`)**: Built on AppKit `NSPanel` (`.nonactivatingPanel`, `.canJoinAllSpaces`), compiled on demand with system `swiftc` to `bin/agy_desktop_pet_mac`; supports all 3 built-in vector pets, single image/GIF, 6-track frame animations, drag pendulum physics, 2D autonomous roaming, bubble template DSL, `NSMenu` context menu, and click-through lock (`ignoresMouseEvents`) with a hover `🔒 Unlock` badge.

### 4. Theme-Synced Context Menu
- Replaces the default system menu and reads `chrome / bubble / accent / tertiary / radius` from `themes.json` in real time:
  - `160ms` scale-fade entrance and smooth hover transitions;
  - **Submenu "🐾 Switch Pet ›"**: Compact top row with a secondary floating picker for built-in and custom pets;
  - **Pet Size (`60%–500%`)**: `− / +` step controls (`10%` below `200%`, `25%` above `200%`) and click percentage to reset to `100%`;
  - **Click-Through Lock (Gaming Mode)**: Toggle between **Selectable** and **Click-Through** (`WS_EX_TRANSPARENT` on Windows); hovering over a locked pet reveals a non-focus **🔒 Lock** icon to unlock with one click;
  - **Auto-Dismiss on Move**: Automatically closes on drag (>4px), plus **Recall to Default** and **Disable Pet** actions.

---

## Antigravity MCP API & Gemini Sprite-Sheet Generation

[`mcp_config.json`](../../../../mcp_config.json) exposes the **`agy-monitor_desktop_pet_mcp`** toolset via [`mcp_bridge.mjs`](../mcp_bridge.mjs) along with the [`desktop-pet-animator`](../../../../skills/desktop-pet-animator/SKILL.md) skill.

### MCP Tools

| Tool Name | Description |
| :--- | :--- |
| `pet_get_state` | Read current pet toggle, active pet, custom frame animations (track counts & FPS), `autoWander`, and companion status |
| `pet_slice_sprite_sheet` | Zero-dependency sprite-sheet slicer (`cols × rows`) with edge flood-fill / chroma-key matting (`auto` / `chroma` / `none`), foot-center alignment, and checkerboard `contact_sheet.png` output |
| `pet_create_frame_animation` | Create or update a frame animation from local frame paths, Base64, or multi-track `sprite_sheets` (`idle/running/unread/interact/walk/drag`), trigger live preview, and export an offline HTML player |
| `pet_preview_animation` | Switch an open AGY Console to the Pet tab, preview the target track, and regenerate the offline HTML preview & contact sheet |
| `pet_update_settings` | Update `enabled`, `active_pet_id`, `display_mode` (`auto/desktop/panel`), `size` (`60–500`), `opacity` (`40–100`), `always_on_top`, `show_bubble`, `auto_wander`, and reset position |
| `pet_delete` | Delete a custom pet and clean up all associated frame files |

### Local HTTP Routes (Sidecar Extension)
- `GET /api/pet` — Read pet config and companion status
- `POST /api/pet/save` — Save pet config and sync desktop companion
- `POST /api/pet/upload` — Upload custom single image / GIF
- `POST /api/pet/frames/save` — Save multi-track custom frame animation
- `POST /api/pet/frames/import-local` — Slice and import from local paths or sprite sheets
- `POST /api/pet/preview` — Trigger live console preview and export preview files
- `GET /api/pet/preview-html?id=<petId>&track=<track>` — Get offline interactive HTML preview
- `POST /api/pet/delete` — Delete custom pet
- `GET /api/ext/pet/asset?id=<petId>&file=<filename>` — Safely read bitmap assets

---

## Storage & Security Boundaries

- **Isolated Data Paths** (under `~/.gemini/antigravity/plugin_data/agy-monitor/`):
  - `pet_config.json` / `pet_status.json` — Extension config and companion heartbeat (kept separate from `user_prefs.json` and `themes.json`)
  - `pets/` — Saved custom pet images and animation frames
  - `pet_previews/` — Sliced frames, contact sheet PNGs, and offline HTML previews
  - `bin/agy_desktop_pet.exe` / `bin/agy_desktop_pet_mac` — Precompiled native companion binaries (Windows / macOS)
- **Security Policy**: All bitmaps undergo real file-header magic-byte validation (PNG/JPEG/WEBP/GIF only); SVG/XML injection, path traversal, and UNC network paths (`\\server\share`) are strictly blocked.

---

## Disabling or Removing the Extension

- **Temporarily disable all extensions**: Set `AGY_DISABLE_EXTENSIONS=1` before starting.
- **Completely remove desktop pet**: Delete `sidecars/agy_monitor/extensions/desktop_pet/`; core features remain 100% functional.
