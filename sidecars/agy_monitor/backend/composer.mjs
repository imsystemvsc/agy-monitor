/**
 * Mastery Agent Detail composer helpers:
 * - Official slash-command & local skill discovery (for `/` autocomplete menu)
 * - Validated raster image attachment persistence inside plugin_data/composer_media
 * - Outbound prompt formatting for official `agentapi send-message` delivery
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

export const MAX_COMPOSER_IMAGES = 6;
export const MAX_COMPOSER_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_COMPOSER_PROMPT_CHARS = 32_000;
const MAX_STORED_MEDIA_FILES = 120;
const COMMAND_CACHE_TTL_MS = 30_000;

export const ALLOWED_COMPOSER_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const MIME_TO_EXT = Object.freeze({
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
});

/**
 * Curated official Antigravity slash commands shown in the `/` autocomplete popup.
 */
const BUILTIN_SLASH_COMMANDS = Object.freeze([
  Object.freeze({
    name: 'swarm',
    category: 'builtin',
    badge: 'Swarm',
    builtinSkillDir: 'native_swarm',
    description:
      '(Preview & Quota Heavy) Launch a multi-agent swarm cluster to work in parallel and sync progress via the shared board',
    hint: 'Load the built-in native_swarm skill, split subtasks per the Swarm Coordinator protocol, and schedule parallel agents via the swarm tool.',
  }),
  Object.freeze({
    name: 'plan',
    category: 'builtin',
    badge: 'Official',
    description: 'Inspect code and context first, produce a clear step-by-step plan, and wait for confirmation before editing',
    hint: 'Perform read-only research first and present a structured step-by-step plan before modifying code.',
  }),
  Object.freeze({
    name: 'goal',
    category: 'builtin',
    badge: 'Official',
    description: 'Push continuously toward the goal with thorough verification until completely finished',
    hint: 'Keep working toward the following goal and run full verification until everything is complete.',
  }),
  Object.freeze({
    name: 'boost',
    category: 'builtin',
    badge: 'Official',
    description: 'Enable deep thinking, strategic breakdown, multi-angle review, and strict verification for complex tasks',
    hint: 'Complete the following complex task with deep thinking, multi-perspective review, and strict regression checks.',
  }),
  Object.freeze({
    name: 'grill-me',
    category: 'builtin',
    badge: 'Official',
    description: 'Align on architecture and key design decisions through concise interactive questions',
    hint: 'Ask concise, targeted questions to align on requirements and design decisions before implementing.',
  }),
  Object.freeze({
    name: 'teamwork',
    category: 'builtin',
    badge: 'Official',
    description: 'Split large tasks across a collaborative multi-agent team working in parallel',
    hint: 'Split this task into clear modules and coordinate multiple agents to complete them in parallel.',
  }),
  Object.freeze({
    name: 'compact',
    category: 'builtin',
    badge: 'Official',
    description: 'Summarize key context from the current session to free up memory and continue cleanly',
    hint: 'Concisely summarize core context, completed items, and pending work in the current session.',
  }),
  Object.freeze({
    name: 'schedule',
    category: 'builtin',
    badge: 'Official',
    description: 'Set a one-shot timer or recurring scheduled reminder in the current session',
    hint: 'Use the built-in schedule tool to set up the requested timer or recurring schedule.',
  }),
  Object.freeze({
    name: 'browser',
    category: 'builtin',
    badge: 'Official',
    description: 'Delegate web browsing, UI interaction, or live page inspection to the built-in browser subagent',
    hint: 'Delegate the following web navigation and interaction task to the built-in browser subagent.',
  }),
  Object.freeze({
    name: 'learn',
    category: 'builtin',
    badge: 'Official',
    description: 'Distill lessons from this debugging/fix session into reusable rules or habits',
    hint: 'Extract key lessons from this task and suggest reusable rules or configuration updates.',
  }),
]);

export function detectComposerImageMagic(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'image/gif';
  }
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function parseSkillFrontmatter(rawText) {
  if (typeof rawText !== 'string') return { name: '', description: '' };
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(rawText);
  if (!match) return { name: '', description: '' };
  const block = match[1];
  const nameMatch = /^\s*name\s*:\s*["']?([^"'\r\n]+)["']?\s*$/m.exec(block);
  const descInline = /^\s*description\s*:\s*(?!>[-+]?\s*$|[-|]\s*$)["']?(.+?)["']?\s*$/m.exec(block);
  let desc = descInline ? descInline[1].trim() : '';
  if (!desc) {
    const folded = /^\s*description\s*:\s*[>|][-+]?\s*\r?\n((?:[ \t]+[^\r\n]*\r?\n?)+)/m.exec(block);
    if (folded) {
      desc = folded[1]
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .join(' ');
    }
  }
  return {
    name: nameMatch ? nameMatch[1].trim() : '',
    description: desc.slice(0, 180),
  };
}

const commandCacheByKey = new Map();

/**
 * Discover official built-in slash commands plus locally installed user skills
 * under `~/.gemini/config/skills` (strictly read-only, short TTL cached).
 */
export async function listSlashCommands(paths = {}, { force = false } = {}) {
  const appDataDir = paths?.appDataDir || '';
  const geminiConfigDir = paths?.geminiConfigDir || '';
  const cacheKey = `${appDataDir}|${geminiConfigDir}`;
  const cached = commandCacheByKey.get(cacheKey);
  const now = Date.now();
  if (!force && cached && now - cached.ts < COMMAND_CACHE_TTL_MS) {
    return cached.items;
  }

  const results = [];
  const seen = new Set();

  // 1. Official built-in slash commands (pinned first, with /swarm at index 0)
  for (const item of BUILTIN_SLASH_COMMANDS) {
    let skillPath = '';
    if (item.builtinSkillDir && appDataDir) {
      const candidate = path.join(appDataDir, 'builtin', 'skills', item.builtinSkillDir, 'SKILL.md');
      if (fs.existsSync(candidate)) {
        skillPath = candidate;
      }
    }
    seen.add(item.name.toLowerCase());
    results.push({
      name: item.name,
      category: item.category,
      badge: item.badge,
      description: item.description,
      hint: item.hint,
      ...(skillPath ? { skillPath } : {}),
    });
  }

  // 2. Local custom skills under ~/.gemini/config/skills/<dir>/SKILL.md
  if (geminiConfigDir) {
    const skillsRoot = path.join(geminiConfigDir, 'skills');
    try {
      const entries = await fsp.readdir(skillsRoot, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const skillFile = path.join(skillsRoot, entry.name, 'SKILL.md');
        try {
          const text = await fsp.readFile(skillFile, 'utf8');
          const meta = parseSkillFrontmatter(text);
          const rawName = (meta.name || entry.name)
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '');
          if (!rawName || seen.has(rawName)) continue;
          seen.add(rawName);
          results.push({
            name: rawName,
            category: 'skill',
            badge: '技能',
            description: meta.description || `调用本地技能 ${rawName}`,
            skillPath: skillFile,
          });
        } catch {
          // Skip unreadable skill folder
        }
      }
    } catch {
      // No local skills folder
    }
  }

  commandCacheByKey.set(cacheKey, { ts: now, items: results });
  return results;
}

/**
 * Match a leading `/command` token from user prompt text against known commands.
 */
export function matchLeadingSlashCommand(promptText, commands = []) {
  const trimmed = String(promptText || '').trimStart();
  const m = /^\/([a-zA-Z0-9_-]{1,48})(?=\s|$)/.exec(trimmed);
  if (!m) return null;
  const cmdName = m[1].toLowerCase();
  const known = (Array.isArray(commands) ? commands : []).find(
    (c) => String(c?.name || '').toLowerCase() === cmdName
  );
  return known || { name: cmdName, category: 'custom', badge: '命令', description: '' };
}

async function pruneOldComposerMedia(dirPath) {
  try {
    const entries = await fsp.readdir(dirPath, { withFileTypes: true });
    const files = [];
    for (const ent of entries) {
      if (!ent.isFile()) continue;
      const full = path.join(dirPath, ent.name);
      try {
        const st = await fsp.stat(full);
        files.push({ full, mtimeMs: st.mtimeMs });
      } catch {
        // Ignore stat race
      }
    }
    if (files.length <= MAX_STORED_MEDIA_FILES) return;
    files.sort((a, b) => b.mtimeMs - a.mtimeMs);
    for (const stale of files.slice(MAX_STORED_MEDIA_FILES)) {
      await fsp.rm(stale.full, { force: true }).catch(() => {});
    }
  } catch {
    // Non-fatal cleanup
  }
}

/**
 * Validate and persist pasted/attached raster images to plugin_data/composer_media.
 */
export async function saveComposerImages(paths, rawImages = []) {
  if (!Array.isArray(rawImages) || rawImages.length === 0) {
    return { ok: true, saved: [] };
  }
  if (rawImages.length > MAX_COMPOSER_IMAGES) {
    return {
      ok: false,
      status: 400,
      error: `单次最多附加 ${MAX_COMPOSER_IMAGES} 张图片`,
    };
  }

  const mediaDir =
    paths?.composerMediaDir ||
    (paths?.pluginDataDir ? path.join(paths.pluginDataDir, 'composer_media') : '');
  if (!mediaDir) {
    return { ok: false, status: 500, error: '未配置图片缓存目录' };
  }

  const decodedItems = [];
  for (let i = 0; i < rawImages.length; i += 1) {
    const item = rawImages[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, status: 400, error: '图片附件格式无效' };
    }
    const rawMime = String(item.mime || '').trim().toLowerCase();
    if (rawMime && !ALLOWED_COMPOSER_IMAGE_MIMES.has(rawMime)) {
      return {
        ok: false,
        status: 403,
        error: '仅支持 PNG / JPEG / WEBP / GIF 位图图片（已拦截 SVG 等格式）',
      };
    }
    const rawB64 = typeof item.base64 === 'string' ? item.base64.trim() : '';
    const cleanB64 = rawB64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').replace(/\s+/g, '');
    if (!cleanB64) {
      return { ok: false, status: 400, error: '图片内容为空' };
    }
    const estimatedBytes = Math.floor((cleanB64.length * 3) / 4);
    if (estimatedBytes > MAX_COMPOSER_IMAGE_BYTES + 1024) {
      return { ok: false, status: 413, error: '单张粘贴图片不能超过 8 MB' };
    }
    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length === 0 || buf.length > MAX_COMPOSER_IMAGE_BYTES) {
      return { ok: false, status: 413, error: '图片体积超出 8 MB 上限或内容为空' };
    }
    const headText = buf.subarray(0, Math.min(buf.length, 256)).toString('utf8').toLowerCase();
    if (headText.includes('<svg') || headText.includes('<script')) {
      return { ok: false, status: 403, error: '安全限制：禁止发送 SVG 或脚本内容' };
    }
    const detectedMime = detectComposerImageMagic(buf);
    if (!detectedMime) {
      return { ok: false, status: 415, error: '无法识别为有效的 PNG / JPEG / WEBP / GIF 图片' };
    }
    const cleanName = String(item.name || `paste-${i + 1}`)
      .replace(/[^a-zA-Z0-9._\u4e00-\u9fff-]+/g, '_')
      .slice(0, 48);
    decodedItems.push({ buf, mime: detectedMime, name: cleanName });
  }

  await fsp.mkdir(mediaDir, { recursive: true });
  const saved = [];
  const now = Date.now();
  for (let i = 0; i < decodedItems.length; i += 1) {
    const { buf, mime, name } = decodedItems[i];
    const ext = MIME_TO_EXT[mime] || '.png';
    const fileName = `img-${now}-${i + 1}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const filePath = path.join(mediaDir, fileName);
    await fsp.writeFile(filePath, buf);
    saved.push({
      filePath,
      mime,
      size: buf.length,
      name,
    });
  }

  void pruneOldComposerMedia(mediaDir);
  return { ok: true, saved };
}

/**
 * Format the outbound prompt delivered via official `agentapi send-message`.
 * Preserves the exact user prompt, adds structured local image paths for `read_file`,
 * and attaches official skill/workflow execution guidance when a slash command is invoked.
 */
export function composeOutboundMessage({ prompt = '', savedImages = [], slashCommand = null } = {}) {
  const userText = String(prompt || '').replace(/\r\n?/g, '\n').trim();
  const blocks = [];

  if (userText) {
    blocks.push(userText);
  } else if (savedImages.length > 0) {
    blocks.push('请查看以下用户附加的图片并结合当前上下文处理。');
  }

  if (slashCommand && slashCommand.name) {
    const guideParts = [];
    if (slashCommand.skillPath) {
      guideParts.push(`请先用 read_file 读取并严格遵循技能文件：${slashCommand.skillPath}`);
    }
    if (slashCommand.hint) {
      guideParts.push(slashCommand.hint);
    }
    if (guideParts.length > 0) {
      blocks.push(`[AGY_CONSOLE_CMD:/${slashCommand.name}] ${guideParts.join(' ')}`);
    }
  }

  if (Array.isArray(savedImages) && savedImages.length > 0) {
    const imgLines = savedImages.map((img) => `- ${String(img.filePath || '').replace(/\\/g, '/')}`);
    blocks.push(`[AGY_CONSOLE_IMAGES]\n请使用 read_file 查看用户粘贴的图片附件：\n${imgLines.join('\n')}\n[/AGY_CONSOLE_IMAGES]`);
  }

  return blocks.join('\n\n');
}
