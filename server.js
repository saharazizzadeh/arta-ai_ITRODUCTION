"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const zlib = require("zlib");
const vm = require("vm");
const { db, enc, dec, hashPassword, verifyPassword, sha256, incUsage, getTodayUsage, cleanupOld } = require("./db");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const SITE_URL = (process.env.SITE_URL || "").replace(/\/+$/, "");
const ADMIN_TOKEN = (process.env.ADMIN_TOKEN || "").trim();
const RETENTION_DAYS = Number(process.env.RETENTION_DAYS || 90);
const FORM_LIMIT = Number(process.env.FORM_LIMIT || 100);
const NOTES_MAX_BYTES = 200_000;

// --- ۱. بارگذاری مستقیم config.js، knowledge.js و match.js روی سرور ---
function loadFrontendCore() {
  const ctx = vm.createContext({ Object, Array, Set, WeakMap, String, Math, RegExp });
  ctx.window = ctx;
  for (const rel of ["js/config.js", "js/knowledge.js", "js/match.js"]) {
    vm.runInContext(fs.readFileSync(path.join(PUBLIC_DIR, rel), "utf8"), ctx, { filename: rel });
  }
  return ctx.ARTA;
}
const ARTA = loadFrontendCore();
const CFG = ARTA.config;
const FACTS = {};
for (const lang of Object.keys(CFG.langs)) {
  FACTS[lang] = ARTA.fill(ARTA.knowledge[lang] || [], lang);
}

// --- ۲. تولید خودکار متاتگ‌های سئو، JSON-LD و محتوای پیش‌رندر برای موتورهای جستجو ---
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function buildSeoIndex(rawHtml) {
  const faFacts = FACTS.fa || [];
  const desc = faFacts[0]?.a || `${CFG.brand}؛ ساخت دستیار هوشمند، چت‌بات آموزشی و پلنر درسی در اردبیل.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: CFG.brand,
        url: SITE_URL || undefined,
        email: CFG.email,
        telephone: CFG.phone,
        founder: { "@type": "Person", name: CFG.founder.fa },
        address: { "@type": "PostalAddress", addressLocality: "Ardabil", addressCountry: "IR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: faFacts.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  const headExtra = [
    `<meta name="description" content="${escHtml(desc)}">`,
    SITE_URL ? `<link rel="canonical" href="${escHtml(SITE_URL)}/">` : "",
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="fa_IR">`,
    `<meta property="og:title" content="${escHtml(CFG.brand)} | دستیار هوشمند مجموعه‌های آموزشی">`,
    `<meta property="og:description" content="${escHtml(desc)}">`,
    SITE_URL ? `<meta property="og:url" content="${escHtml(SITE_URL)}/">` : "",
    `<meta name="twitter:card" content="summary">`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
  ].filter(Boolean).join("\n");

  // محتوای معنایی اولیه برای گوگل‌بات (بلافاصله توسط app.js جایگزین می‌شود)
  const ssrFallback = `<main class="band"><h1>${escHtml(CFG.brand)}</h1><p>${escHtml(desc)}</p><dl>${faFacts.map(f => `<dt>${escHtml(f.q)}</dt><dd>${escHtml(f.a)}</dd>`).join("")}</dl></main>`;

  return rawHtml
    .replace("</head>", `${headExtra}\n</head>`)
    .replace('<div id="app"></div>', `<div id="app">${ssrFallback}</div>`);
}

// --- ۳. کش و فشرده‌سازی Brotli/Gzip فایل‌های استاتیک در رم برای حداکثر سرعت ---
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const staticAssets = new Map();
function addAsset(urlPath, buf, contentType, cacheControl, extraHeaders = {}) {
  const compress = /^(text\/|application\/(javascript|json|xml)|image\/svg)/.test(contentType) && buf.length > 512;
  const etag = '"' + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 16) + '"';
  staticAssets.set(urlPath, {
    raw: buf,
    br: compress ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : null,
    gz: compress ? zlib.gzipSync(buf, { level: 6 }) : null,
    contentType,
    cacheControl,
    etag,
    extraHeaders,
  });
}

function loadStaticTree(dir, prefix = "") {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const urlPath = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) { loadStaticTree(full, urlPath); continue; }
    const ext = path.extname(entry.name).toLowerCase();
    const mime = MIME[ext] || "application/octet-stream";
    let buf = fs.readFileSync(full);

    if (urlPath === "/index.html") {
      buf = Buffer.from(buildSeoIndex(buf.toString("utf8")), "utf8");
      addAsset("/", buf, mime, "public, max-age=300, must-revalidate");
      addAsset("/index.html", buf, mime, "public, max-age=300, must-revalidate");
      continue;
    }
    if (urlPath === "/admin.html") {
      const noindex = { "X-Robots-Tag": "noindex, nofollow" };
      addAsset("/admin", buf, mime, "no-store", noindex);
      addAsset("/admin.html", buf, mime, "no-store", noindex);
      continue;
    }
    if (urlPath === "/robots.txt") {
      const extra = SITE_URL ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : "";
      addAsset("/robots.txt", Buffer.from(buf.toString("utf8").trimEnd() + "\n" + extra, "utf8"), mime, "public, max-age=3600");
      continue;
    }
    const immutable = urlPath.startsWith("/fonts/") || urlPath.startsWith("/vendor/") || urlPath.startsWith("/assets/");
    const cc = immutable ? "public, max-age=31536000, immutable" : "public, max-age=3600, must-revalidate";
    addAsset(urlPath, buf, mime, cc);
  }
}
loadStaticTree(PUBLIC_DIR);

// تولید sitemap.xml پویا
if (SITE_URL) {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escHtml(SITE_URL)}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>`;
  addAsset("/sitemap.xml", Buffer.from(xml, "utf8"), MIME[".xml"], "public, max-age=3600");
}

// --- ۴. تنظیم ارائه‌دهندگان هوش مصنوعی (اختیاری - سازگار با Liara AI / Groq / OpenRouter) ---
const providers = [];
function registerProvider(prefix, fallbackName) {
  const url = (process.env[`${prefix}_API_URL`] || "").trim();
  const key = (process.env[`${prefix}_API_KEY`] || "").trim();
  const model = (process.env[`${prefix}_MODEL`] || "").trim();
  if (!url || !key || !model) return;
  providers.push({
    name: (process.env[`${prefix}_NAME`] || fallbackName).trim(),
    url,
    key,
    model,
    daily: Number(process.env[`${prefix}_DAILY_LIMIT`] || 500),
    last: "",
    restUntil: 0,
  });
}
registerProvider("AI", "primary");
registerProvider("AI2", "backup");

const chatStats = { instant: 0, memory: 0, database: 0, ai: 0, notes: 0, none: 0 };
const memCache = new Map();
function clearChatCaches() {
  memCache.clear();
  db.prepare("DELETE FROM chat_cache").run();
}

// --- ۵. محدودکننده نرخ درخواست (Rate Limiter) ---
const rateBuckets = new Map();
function allowRate(key, limit, windowMs) {
  const now = Date.now();
  let arr = rateBuckets.get(key) || [];
  arr = arr.filter(t => now - t < windowMs);
  if (arr.length >= limit) { rateBuckets.set(key, arr); return false; }
  arr.push(now);
  rateBuckets.set(key, arr);
  return true;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, arr] of rateBuckets) {
    const keep = arr.filter(t => now - t < 3600_000);
    if (keep.length) rateBuckets.set(k, keep); else rateBuckets.delete(k);
  }
}, 300_000).unref();

// --- ۶. توابع کمکی HTTP، کوکی و سشن ---
function getIp(req) {
  return String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "0.0.0.0").split(",")[0].trim();
}

function baseHeaders(req) {
  const h = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
  if (req.headers["x-forwarded-proto"] === "https") {
    h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }
  return h;
}

function sendJson(req, res, status, data, extra = {}) {
  const body = Buffer.from(JSON.stringify(data), "utf8");
  res.writeHead(status, {
    ...baseHeaders(req),
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": body.length,
    ...extra,
  });
  res.end(body);
}

function readJson(req, maxBytes = 65_536) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", c => {
      total += c.length;
      if (total > maxBytes) { req.destroy(); reject(new Error("too_large")); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(new Error("bad_json")); }
    });
    req.on("error", reject);
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function makeCookie(req, token, maxAge) {
  const secure = req.headers["x-forwarded-proto"] === "https" || process.env.NODE_ENV === "production";
  return `arta_sid=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

function getSessionUser(req) {
  const sid = parseCookies(req).arta_sid;
  if (!sid) return null;
  const row = db.prepare(`
    SELECT u.id, u.username, u.phone, u.email
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(sha256(sid));
  return row || null;
}

function verifyAdmin(req, res) {
  if (ADMIN_TOKEN.length < 12) { sendJson(req, res, 503, { error: "admin_off" }); return false; }
  const auth = String(req.headers.authorization || "");
  const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const a = Buffer.from(given, "utf8");
  const b = Buffer.from(ADMIN_TOKEN, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    if (!allowRate("adminfail:" + getIp(req), 10, 60_000)) {
      sendJson(req, res, 429, { error: "slow_down" });
    } else {
      sendJson(req, res, 401, { error: "token" });
    }
    return false;
  }
  return true;
}

// --- ۷. منطق پاسخ‌دهی چت‌بات (دانش پایه + دانستنی‌های پنل ادمین + کش + هوش مصنوعی) ---
function searchNotes(message) {
  const notes = db.prepare("SELECT id, title, body FROM notes ORDER BY id DESC").all();
  if (!notes.length) return { note: null, score: 0, all: [] };
  const qWords = new Set(ARTA.words(message));
  let best = { note: null, score: 0 };
  if (qWords.size) {
    for (const n of notes) {
      const nWords = new Set(ARTA.words(`${n.title} ${n.body}`));
      let hits = 0;
      for (const w of qWords) if (nWords.has(w)) hits++;
      const score = hits / qWords.size;
      if (score > best.score) best = { note: n, score };
    }
  }
  return { ...best, all: notes };
}

async function askAiProviders(lang, message, history, notes) {
  const usage = getTodayUsage();
  const now = Date.now();
  const baseText = (FACTS[lang] || FACTS.fa).map(f => `Q: ${f.q}\nA: ${f.a}`).join("\n");
  const notesText = notes.map(n => `[${n.title}]: ${n.body}`).join("\n");
  const sysPrompt = [
    `You are the official assistant of ${CFG.brand}. Reply concisely and politely in language "${lang}".`,
    `Never invent phone numbers, emails, or prices. If unsure or user asks for pricing/contact, keep reply short and helpful.`,
    `Base facts:\n${baseText}`,
    notesText ? `Priority team updates (if these conflict with base facts, ALWAYS follow these):\n${notesText}` : "",
  ].filter(Boolean).join("\n\n");

  const safeHistory = Array.isArray(history)
    ? history.slice(-6).filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map(m => ({ role: m.role, content: m.content.slice(0, 400) }))
    : [];

  for (const p of providers) {
    if (p.restUntil > now) continue;
    if ((usage["ai:" + p.name] || 0) >= p.daily) { p.last = "daily"; continue; }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12_000);
    try {
      const r = await fetch(p.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: p.model,
          temperature: 0.3,
          max_tokens: 300,
          messages: [{ role: "system", content: sysPrompt }, ...safeHistory, { role: "user", content: message }],
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!r.ok) {
        p.last = String(r.status);
        if (r.status === 429 || r.status >= 500) p.restUntil = Date.now() + 5 * 60_000;
        continue;
      }
      const j = await r.json();
      const text = j?.choices?.[0]?.message?.content?.trim();
      if (text) {
        p.last = "ok";
        incUsage("ai:" + p.name);
        return text;
      }
    } catch (e) {
      clearTimeout(timer);
      p.last = e.name === "AbortError" ? "timeout" : "network";
      p.restUntil = Date.now() + 2 * 60_000;
    }
  }
  return null;
}

async function handleChat(req, res) {
  if (!allowRate("chat:" + getIp(req), 25, 60_000)) return sendJson(req, res, 429, { error: "slow_down" });
  const body = await readJson(req);
  const lang = CFG.langs[body.lang] ? body.lang : CFG.defaultLang;
  const message = String(body.message || "").trim().slice(0, 350);
  if (!message) return sendJson(req, res, 400, { error: "fields" });

  const { note: matchedNote, score: noteScore, all: allNotes } = searchNotes(message);
  const baseMatch = ARTA.match(FACTS[lang] || FACTS.fa, message);
  const cacheKey = `${lang}:${ARTA.flat(message)}`;
  let result = null;

  // اگر یادداشت ادمین با سؤال تداخل نداشت و پاسخ پایه دقیق بود -> پاسخ فوری رایگان
  if (baseMatch.score >= 0.72 && noteScore < 0.45) {
    chatStats.instant++;
    result = { reply: baseMatch.fact.a, ask: Boolean(baseMatch.fact.ask) };
  } else if (memCache.has(cacheKey)) {
    chatStats.memory++;
    result = memCache.get(cacheKey);
  } else {
    const dbHit = db.prepare("SELECT reply, ask FROM chat_cache WHERE key = ?").get(cacheKey);
    if (dbHit) {
      chatStats.database++;
      result = { reply: dbHit.reply, ask: Boolean(dbHit.ask) };
      memCache.set(cacheKey, result);
    }
  }

  if (!result && providers.length) {
    const aiText = await askAiProviders(lang, message, body.history, allNotes);
    if (aiText) {
      chatStats.ai++;
      result = { reply: aiText };
      if (!Array.isArray(body.history) || body.history.length === 0) {
        if (memCache.size > 500) memCache.delete(memCache.keys().next().value);
        memCache.set(cacheKey, result);
        db.prepare("INSERT OR REPLACE INTO chat_cache (key, reply, ask, created_at) VALUES (?, ?, 0, ?)").run(cacheKey, aiText, new Date().toISOString());
      }
    }
  }

  if (!result && matchedNote && noteScore >= 0.35) {
    chatStats.notes++;
    result = { reply: `${matchedNote.title}\n${matchedNote.body}` };
  }
  if (!result && baseMatch.score >= 0.65) {
    chatStats.instant++;
    result = { reply: baseMatch.fact.a, ask: Boolean(baseMatch.fact.ask) };
  }
  if (!result) {
    chatStats.none++;
    result = { ask: true };
  }

  // ذخیره تاریخچه چت برای کاربر واردشده
  const user = getSessionUser(req);
  if (user && result.reply) {
    db.prepare("INSERT INTO user_chats (user_id, q, a, created_at) VALUES (?, ?, ?, ?)")
      .run(user.id, enc(message), enc(result.reply), new Date().toISOString());
  }
  return sendJson(req, res, 200, result);
}

// --- ۸. مسیریاب اصلی HTTP ---
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = u.pathname;
    const method = req.method;

    // سلامت سرور برای لیارا
    if (pathname === "/health" && method === "GET") return sendJson(req, res, 200, { ok: true });

    // فایل‌های استاتیک + صفحه اصلی با سئو و فشرده‌سازی
    if ((method === "GET" || method === "HEAD") && staticAssets.has(pathname)) {
      const asset = staticAssets.get(pathname);
      if (req.headers["if-none-match"] === asset.etag) {
        res.writeHead(304, { ...baseHeaders(req), ETag: asset.etag, "Cache-Control": asset.cacheControl });
        return res.end();
      }
      const ae = String(req.headers["accept-encoding"] || "");
      let payload = asset.raw;
      let encoding = null;
      if (asset.br && ae.includes("br")) { payload = asset.br; encoding = "br"; }
      else if (asset.gz && ae.includes("gzip")) { payload = asset.gz; encoding = "gzip"; }

      const headers = {
        ...baseHeaders(req),
        "Content-Type": asset.contentType,
        "Cache-Control": asset.cacheControl,
        ETag: asset.etag,
        Vary: "Accept-Encoding",
        "Content-Length": payload.length,
        ...asset.extraHeaders,
      };
      if (encoding) headers["Content-Encoding"] = encoding;
      res.writeHead(200, headers);
      return res.end(method === "HEAD" ? undefined : payload);
    }

    // --- API چت‌بات ---
    if (pathname === "/api/chat" && method === "POST") return await handleChat(req, res);

    // --- API درخواست جلسه و حذف با کد پیگیری ---
    if (pathname === "/api/lead" && method === "POST") {
      if (!allowRate("lead:" + getIp(req), 8, 600_000)) return sendJson(req, res, 429, { error: "slow_down" });
      const b = await readJson(req);
      if (b.website) return sendJson(req, res, 200, { ok: true, code: "ARTA-000000" }); // تله ربات (Honeypot)
      const name = String(b.name || "").trim().slice(0, 100);
      const phone = String(b.phone || "").trim().slice(0, 32);
      const email = String(b.email || "").trim().slice(0, 120);
      const business = String(b.business || "").trim().slice(0, 100);
      const note = String(b.note || "").trim().slice(0, 1500);
      const lang = CFG.langs[b.lang] ? b.lang : CFG.defaultLang;
      if (!name || !phone || !b.consent) return sendJson(req, res, 400, { error: "fields" });
      if ((getTodayUsage().form || 0) >= FORM_LIMIT) return sendJson(req, res, 429, { error: "slow_down" });

      const user = getSessionUser(req);
      const code = "ARTA-" + crypto.randomBytes(4).toString("hex").toUpperCase();
      db.prepare(`
        INSERT INTO leads (user_id, code, name, phone, email, business, note, lang, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
      `).run(user ? user.id : null, code, name, enc(phone), enc(email), business, enc(note), lang, new Date().toISOString());
      incUsage("form");
      return sendJson(req, res, 200, { ok: true, code });
    }

    if (pathname === "/api/lead" && method === "DELETE") {
      const b = await readJson(req);
      const code = String(b.code || "").trim().toUpperCase();
      const info = db.prepare("DELETE FROM leads WHERE code = ?").run(code);
      if (!info.changes) return sendJson(req, res, 404, { error: "not_found" });
      return sendJson(req, res, 200, { ok: true });
    }

    // --- API حساب کاربری ---
    if (pathname === "/api/register" && method === "POST") {
      if (!allowRate("auth:" + getIp(req), 10, 600_000)) return sendJson(req, res, 429, { error: "slow_down" });
      const b = await readJson(req);
      const username = String(b.username || "").trim();
      const password = String(b.password || "");
      const phone = String(b.phone || "").trim().slice(0, 32);
      const email = String(b.email || "").trim().slice(0, 120);
      if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) return sendJson(req, res, 400, { error: "username" });
      if (password.length < 8 || password.length > 128) return sendJson(req, res, 400, { error: "password" });
      if (!phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(req, res, 400, { error: "fields" });

      const exists = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
      if (exists) return sendJson(req, res, 409, { error: "taken" });

      const now = new Date().toISOString();
      const info = db.prepare("INSERT INTO users (username, pass_hash, phone, email, created_at) VALUES (?, ?, ?, ?, ?)")
        .run(username, hashPassword(password), enc(phone), enc(email), now);
      const sid = crypto.randomBytes(32).toString("hex");
      db.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)").run(sha256(sid), info.lastInsertRowid, now);
      return sendJson(req, res, 200, { ok: true }, { "Set-Cookie": makeCookie(req, sid, 2592000) });
    }

    if (pathname === "/api/login" && method === "POST") {
      if (!allowRate("auth:" + getIp(req), 12, 600_000)) return sendJson(req, res, 429, { error: "slow_down" });
      const b = await readJson(req);
      const username = String(b.username || "").trim();
      const password = String(b.password || "");
      const user = db.prepare("SELECT id, pass_hash FROM users WHERE username = ?").get(username);
      if (!user || !verifyPassword(password, user.pass_hash)) {
        return sendJson(req, res, 401, { error: "credentials" });
      }
      const sid = crypto.randomBytes(32).toString("hex");
      db.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)").run(sha256(sid), user.id, new Date().toISOString());
      return sendJson(req, res, 200, { ok: true }, { "Set-Cookie": makeCookie(req, sid, 2592000) });
    }

    if (pathname === "/api/logout" && method === "POST") {
      const sid = parseCookies(req).arta_sid;
      if (sid) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(sid));
      return sendJson(req, res, 200, { ok: true }, { "Set-Cookie": makeCookie(req, "", 0) });
    }

    if (pathname === "/api/me" && method === "GET") {
      const user = getSessionUser(req);
      if (!user) return sendJson(req, res, 401, { error: "login" });
      const leads = db.prepare("SELECT business, note, created_at FROM leads WHERE user_id = ? ORDER BY id DESC LIMIT 50").all(user.id)
        .map(x => ({ business: x.business, note: dec(x.note), at: x.created_at }));
      const chats = db.prepare("SELECT q, a, created_at FROM user_chats WHERE user_id = ? ORDER BY id DESC LIMIT 50").all(user.id)
        .map(x => ({ q: dec(x.q), a: dec(x.a), at: x.created_at }));
      return sendJson(req, res, 200, { username: user.username, phone: dec(user.phone), email: dec(user.email), leads, chats });
    }

    if (pathname === "/api/me" && method === "DELETE") {
      const user = getSessionUser(req);
      if (!user) return sendJson(req, res, 401, { error: "login" });
      db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
      return sendJson(req, res, 200, { ok: true }, { "Set-Cookie": makeCookie(req, "", 0) });
    }

    // --- API پنل ادمین ---
    if (pathname.startsWith("/api/admin/")) {
      if (!verifyAdmin(req, res)) return;

      if (pathname === "/api/admin/leads" && method === "GET") {
        const leads = db.prepare("SELECT id, name, phone, email, business, note, lang, status, created_at FROM leads ORDER BY id DESC LIMIT 200").all()
          .map(x => ({ ...x, phone: dec(x.phone), email: dec(x.email), note: dec(x.note) }));
        const now = Date.now();
        return sendJson(req, res, 200, {
          leads,
          providers: providers.map(p => ({ name: p.name, daily: p.daily, last: p.last, resting: p.restUntil > now, model: p.model })),
          usage: getTodayUsage(),
          chat: chatStats,
          memory: Math.round(process.memoryUsage().rss / 1048576),
          database: "SQLite",
          formLimit: FORM_LIMIT,
        });
      }

      const leadMatch = pathname.match(/^\/api\/admin\/leads\/(\d+)$/);
      if (leadMatch && method === "PATCH") {
        const b = await readJson(req);
        const status = b.status === "done" ? "done" : "new";
        db.prepare("UPDATE leads SET status = ? WHERE id = ?").run(status, Number(leadMatch[1]));
        return sendJson(req, res, 200, { ok: true });
      }
      if (leadMatch && method === "DELETE") {
        db.prepare("DELETE FROM leads WHERE id = ?").run(Number(leadMatch[1]));
        return sendJson(req, res, 200, { ok: true });
      }

      if (pathname === "/api/admin/notes" && method === "GET") {
        const notes = db.prepare("SELECT id, title, body FROM notes ORDER BY id DESC").all();
        return sendJson(req, res, 200, { notes });
      }

      const noteMatch = pathname.match(/^\/api\/admin\/notes(?:\/(\d+))?$/);
      if (noteMatch && method === "POST") {
        const b = await readJson(req, 100_000);
        const title = String(b.title || "").trim().slice(0, 120);
        const bodyText = String(b.body || "").trim().slice(0, 30_000);
        if (!title || !bodyText) return sendJson(req, res, 400, { error: "fields" });

        const totalSize = db.prepare("SELECT COALESCE(SUM(LENGTH(title) + LENGTH(body)), 0) AS s FROM notes").get().s;
        if (!noteMatch[1] && totalSize + title.length + bodyText.length > NOTES_MAX_BYTES) {
          return sendJson(req, res, 400, { error: "notes_full" });
        }
        const now = new Date().toISOString();
        if (noteMatch[1]) {
          db.prepare("UPDATE notes SET title = ?, body = ?, updated_at = ? WHERE id = ?").run(title, bodyText, now, Number(noteMatch[1]));
        } else {
          db.prepare("INSERT INTO notes (title, body, updated_at) VALUES (?, ?, ?)").run(title, bodyText, now);
        }
        clearChatCaches();
        return sendJson(req, res, 200, { ok: true });
      }

      if (noteMatch && noteMatch[1] && method === "DELETE") {
        db.prepare("DELETE FROM notes WHERE id = ?").run(Number(noteMatch[1]));
        clearChatCaches();
        return sendJson(req, res, 200, { ok: true });
      }
    }

    return sendJson(req, res, 404, { error: "not_found" });
  } catch (err) {
    console.error("[ERROR]", err.message);
    return sendJson(req, res, 500, { error: "server" });
  }
});

// پاک‌سازی خودکار داده‌های قدیمی هنگام شروع و هر ۲۴ ساعت
cleanupOld(RETENTION_DAYS);
setInterval(() => cleanupOld(RETENTION_DAYS), 86400_000).unref();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`ARTAAI server listening on :${PORT} (${staticAssets.size} cached assets)`);
});