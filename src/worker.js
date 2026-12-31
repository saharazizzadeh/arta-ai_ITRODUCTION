import { getFacts } from "./knowledge.js";

const SESSION_COOKIE = "arta_sid";
const ALLOWED_LANGS = new Set(["fa", "az", "en", "ar"]);
const MAX_NOTES_BYTES = 180_000;
const RATE_BUCKETS = new Map();
const chatStats = { instant: 0, memory: 0, database: 0, ai: 0, notes: 0, none: 0 };
const providerState = new Map();
let lastCleanupAt = 0;

const STOP = new Set(
  "از به با در که را رو و یا این آن است هست چیست چیه یعنی چه چی برای تا هم من ما شما تو یک کن کنید کنم کنیم کند بده بگو بگید لطفا سلام چطور چطوره چگونه چجوری کی کیه کیست کجا کجاست می ها های تون تان مون مان شون شان اش ام آیا دارید دارین دارد داره هستید هستین شود میشه میکنید میکنین میکنه میدید میدین میخوام خواهم باید خودمون خودمان چنده چقدر چقدره چیزی چیزایی ارائه the a an is are of to in and or what how for me please do does you your we our i it nə necə bu və siz sizin üçün hansı ما هو هي في من على هل كيف عن هم"
    .split(" ")
    .map(normalText)
);

function normalText(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ۀة]/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/هٔ/g, "ه")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

function flatText(s) {
  return normalText(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function stemWord(w) {
  for (let i = 0; i < 3 && w.length > 4; i++) {
    const x = w.replace(/(هایی|های|ها|تون|تان|مون|مان|ات|ان|ش|ی|ه)$/, "");
    if (x === w || x.length < 3) break;
    w = x;
  }
  return w;
}

function extractWords(s) {
  return flatText(s)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stemWord);
}

function matchFacts(facts, text) {
  const whole = flatText(text);
  const q = new Set(extractWords(text));
  let best = { fact: null, score: 0 };
  for (const fact of facts) {
    const list = [fact.q, ...(fact.also ? fact.also.split("|") : [])];
    for (const p of list) {
      const pFlat = flatText(p);
      const pSet = new Set(extractWords(p));
      let same = 0;
      for (const w of q) if (pSet.has(w)) same++;
      const score = whole && whole === pFlat ? 1 : Math.min(0.99, (same * 2) / (q.size + pSet.size || 1));
      if (score > best.score) best = { fact, score };
    }
  }
  return best;
}

function matchNotes(notes, text) {
  const q = new Set(extractWords(text));
  let best = { note: null, hits: 0, ratio: 0 };
  if (!q.size) return best;
  for (const note of notes) {
    const nSet = new Set(extractWords(`${note.title} ${note.body}`));
    let hits = 0;
    for (const w of q) if (nSet.has(w)) hits++;
    const ratio = hits / q.size;
    if (hits > best.hits || (hits === best.hits && ratio > best.ratio)) {
      best = { note, hits, ratio };
    }
  }
  return best;
}

function hasPersonalPattern(s) {
  const t = normalText(s);
  return /(\+?\d[\d\s-]{7,}\d)|([^\s@]+@[^\s@]+\.[^\s@]+)/.test(t);
}

function redactPii(s) {
  return String(s ?? "")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]")
    .replace(/(\+?\d[\d\s-]{7,}\d)/g, "[phone]");
}

function jsonRes(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function clampInt(val, fallback, min, max) {
  const n = Number.parseInt(String(val ?? ""), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function cleanText(val, maxLen = 500) {
  return String(val ?? "").replace(/\u0000/g, "").trim().slice(0, maxLen);
}

function isValidPhone(s) {
  const d = normalText(s).replace(/[^\d+]/g, "");
  return /^\+?\d{7,15}$/.test(d);
}

function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || "").trim());
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function buildCookieHeader(req, value, maxAgeSec) {
  const isHttps = new URL(req.url).protocol === "https:";
  const secure = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax${secure}; Max-Age=${maxAgeSec}`;
}

function rateAllow(bucket, ip, limit, windowMs) {
  const now = Date.now();
  const key = `${bucket}:${ip}`;
  const entry = RATE_BUCKETS.get(key);
  if (!entry || entry.resetAt <= now) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function hexToBytes(hex) {
  const clean = String(hex || "").trim();
  if (!/^[0-9a-fA-F]{64}$/.test(clean)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function hexPairToBytes(hex) {
  const pairs = String(hex || "").match(/.{1,2}/g);
  if (!pairs) return new Uint8Array(0);
  return new Uint8Array(pairs.map((h) => parseInt(h, 16)));
}

function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualStr(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(String(text));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(digest);
}

async function importAesKey(env) {
  const raw = hexToBytes(env.ENCRYPTION_KEY);
  if (!raw) return null;
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptText(env, plain) {
  const key = await importAesKey(env);
  const text = String(plain ?? "");
  if (!text) return "";
  if (!key) throw new Error("missing_encryption_key");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
  return `v1:${bytesToHex(iv)}:${bytesToHex(cipher)}`;
}

async function decryptText(env, payload) {
  const str = String(payload ?? "");
  if (!str) return "";
  if (!str.startsWith("v1:")) return str;
  const key = await importAesKey(env);
  if (!key) throw new Error("missing_encryption_key");
  const parts = str.split(":");
  if (parts.length !== 3) throw new Error("bad_ciphertext");
  const ivBytes = hexPairToBytes(parts[1]);
  const ctBytes = hexPairToBytes(parts[2]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ivBytes }, key, ctBytes);
  return new TextDecoder().decode(plain);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    key,
    256
  );
  return `pbkdf2:${bytesToHex(salt)}:${bytesToHex(bits)}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || "").split(":");
  if (parts.length !== 3 || parts[0] !== "pbkdf2") return false;
  const salt = hexPairToBytes(parts[1]);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    key,
    256
  );
  return timingSafeEqualStr(bytesToHex(bits), parts[2]);
}

function makeLeadCode() {
  const raw = bytesToHex(crypto.getRandomValues(new Uint8Array(6))).toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

async function hashLeadCode(code) {
  return sha256Hex(`lead:${cleanText(code, 64).toUpperCase()}`);
}

function checkAdminAuth(req, env, ip) {
  const expected = String(env.ADMIN_TOKEN || "").trim();
  if (expected.length < 16) return jsonRes({ error: "admin_off" }, 503);
  if (!rateAllow("admin", ip, 40, 60_000)) return jsonRes({ error: "slow_down" }, 429);
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const headerToken = (req.headers.get("x-admin-token") || "").trim();
  const actual = bearer || headerToken;
  if (!actual || !timingSafeEqualStr(actual, expected)) {
    return jsonRes({ error: "token" }, 401);
  }
  return null;
}

async function getSessionUser(req, env) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE];
  if (!sid) return null;
  const tokenHash = await sha256Hex(sid);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    `SELECT u.id, u.username, u.phone_enc, u.email_enc, u.created_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(tokenHash, now)
    .first();
  if (!row) return null;
  return { ...row, tokenHash };
}

async function createSessionCookie(req, env, userId) {
  const sid = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
  const sidHash = await sha256Hex(sid);
  const maxAge = 60 * 60 * 24 * 14;
  const exp = Math.floor(Date.now() / 1000) + maxAge;
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(sidHash, userId, exp, new Date().toISOString())
    .run();
  return buildCookieHeader(req, sid, maxAge);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function getDailyUsage(env, bucket) {
  const row = await env.DB.prepare("SELECT count FROM usage_daily WHERE day = ? AND bucket = ?")
    .bind(todayKey(), bucket)
    .first();
  return row ? Number(row.count) : 0;
}

async function incDailyUsage(env, bucket) {
  await env.DB.prepare(
    `INSERT INTO usage_daily (day, bucket, count) VALUES (?, ?, 1)
     ON CONFLICT(day, bucket) DO UPDATE SET count = count + 1`
  )
    .bind(todayKey(), bucket)
    .run();
}

async function getAllTodayUsage(env) {
  const rows = await env.DB.prepare("SELECT bucket, count FROM usage_daily WHERE day = ?").bind(todayKey()).all();
  const out = { form: 0 };
  for (const r of rows.results || []) out[r.bucket] = Number(r.count) || 0;
  return out;
}

async function getNotesVersion(env) {
  const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'notes_ver'").first();
  return row ? Number(row.value) || 1 : 1;
}

async function bumpNotesVersion(env) {
  const next = (await getNotesVersion(env)) + 1;
  await env.DB.prepare(
    `INSERT INTO meta (key, value) VALUES ('notes_ver', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )
    .bind(String(next))
    .run();
  return next;
}

function getProviders(env) {
  const list = [];
  const liaraBase = String(env.LIARA_AI_BASE_URL || "").trim().replace(/\/+$/, "");
  const liaraKey = String(env.LIARA_AI_API_KEY || "").trim();
  if (liaraBase && liaraKey && !liaraBase.includes("YOUR_PROJECT_ID")) {
    list.push({
      name: "liara",
      url: `${liaraBase}/chat/completions`,
      key: liaraKey,
      model: cleanText(env.LIARA_AI_MODEL || "openai/gpt-4o-mini", 120),
      daily: clampInt(env.LIARA_AI_DAILY, 300, 1, 100_000),
    });
  }
  const groqKey = String(env.GROQ_API_KEY || "").trim();
  if (groqKey) {
    list.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: groqKey,
      model: cleanText(env.GROQ_MODEL || "openai/gpt-oss-120b", 120),
      daily: clampInt(env.GROQ_DAILY, 300, 1, 100_000),
    });
  }
  return list;
}

function getProviderMeta(name) {
  if (!providerState.has(name)) providerState.set(name, { last: "", restUntil: 0 });
  return providerState.get(name);
}

async function askProviders(env, lang, facts, notes, message, history) {
  const providers = getProviders(env);
  if (!providers.length) return null;

  const factsText = facts.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n");
  const notesText = notes.map((n) => `## ${n.title}\n${n.body}`).join("\n\n");
  const systemPrompt = [
    `You are the official ARTAAI assistant. Reply concisely and clearly in language "${lang}".`,
    "Do not invent prices, phone numbers, emails, or facts not listed below.",
    "If you do not know the answer or it needs a human, reply with JSON: {\"ask\":true}.",
    "If the request is off-topic (unrelated to ARTAAI or educational institutes), reply with JSON: {\"off\":true}.",
    "Otherwise reply with plain text.",
    notesText ? `Updated team notes (highest priority):\n${notesText}` : "",
    `Base knowledge:\n${factsText}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const msgs = [{ role: "system", content: systemPrompt }];
  for (const h of history) {
    if ((h?.role === "user" || h?.role === "assistant") && typeof h.content === "string") {
      msgs.push({ role: h.role, content: redactPii(cleanText(h.content, 400)) });
    }
  }
  msgs.push({ role: "user", content: redactPii(message) });

  const now = Date.now();
  for (const p of providers) {
    const meta = getProviderMeta(p.name);
    if (meta.restUntil > now) continue;
    const used = await getDailyUsage(env, `ai:${p.name}`);
    if (used >= p.daily) {
      meta.last = "daily";
      continue;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 14_000);
    try {
      const res = await fetch(p.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${p.key}`,
        },
        body: JSON.stringify({ model: p.model, messages: msgs, temperature: 0.3, max_tokens: 450 }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        meta.last = String(res.status);
        if (res.status === 429 || res.status >= 500) meta.restUntil = Date.now() + 60_000;
        continue;
      }
      const data = await res.json();
      const raw = String(data?.choices?.[0]?.message?.content || "").trim();
      if (!raw) continue;
      meta.last = "ok";
      await incDailyUsage(env, `ai:${p.name}`);
      if (raw.startsWith("{") && raw.endsWith("}")) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.off) return { off: true };
          if (parsed.ask) return { ask: true };
          if (parsed.reply) return { reply: String(parsed.reply).trim() };
        } catch {}
      }
      return { reply: raw };
    } catch (err) {
      clearTimeout(timer);
      meta.last = err?.name === "AbortError" ? "timeout" : "network";
      meta.restUntil = Date.now() + 30_000;
    }
  }
  return null;
}

async function cleanupExpired(env) {
  const now = Date.now();
  if (now - lastCleanupAt < 3_600_000) return;
  lastCleanupAt = now;
  const days = clampInt(env.RETENTION_DAYS, 90, 1, 3650);
  const cutoffIso = new Date(now - days * 86_400_000).toISOString();
  const cutoffSec = Math.floor(now / 1000);
  const cacheCutoff = now - 7 * 86_400_000;
  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(cutoffSec),
      env.DB.prepare("DELETE FROM leads WHERE created_at < ?").bind(cutoffIso),
      env.DB.prepare("DELETE FROM chats WHERE created_at < ?").bind(cutoffIso),
      env.DB.prepare("DELETE FROM ai_cache WHERE created_at < ?").bind(cacheCutoff),
    ]);
  } catch {}
}

function hasCrypto(env) {
  return Boolean(hexToBytes(env.ENCRYPTION_KEY));
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return jsonRes({ error: "bad_url" }, 400);
    }
    const method = req.method.toUpperCase();
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "0.0.0.0";

    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(cleanupExpired(env));
    }

    if (pathname === "/api/health" && (method === "GET" || method === "HEAD")) {
      let dbOk = false;
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        dbOk = true;
      } catch {
        dbOk = false;
      }
      return jsonRes({
        ok: dbOk,
        runtime: "cloudflare-workers",
        db: dbOk ? "ok" : "error",
        admin: String(env.ADMIN_TOKEN || "").trim().length >= 16,
        encryption: hasCrypto(env),
      });
    }

    if (pathname === "/sitemap.xml" && method === "GET") {
      const base = String(env.SITE_URL || url.origin).trim().replace(/\/+$/, "");
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${base}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>`;
      return new Response(xml, {
        headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
      });
    }

    if (pathname === "/api/chat" && method === "POST") {
      if (!rateAllow("chat", ip, 25, 60_000)) return jsonRes({ error: "slow_down" }, 429);
      const body = await req.json().catch(() => ({}));
      const lang = ALLOWED_LANGS.has(body.lang) ? body.lang : "fa";
      const message = cleanText(body.message, 300);
      if (!message) return jsonRes({ error: "fields" }, 400);

      const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const facts = getFacts(lang);
      const notesRes = await env.DB.prepare("SELECT id, title, body, updated_at FROM notes ORDER BY id DESC LIMIT 100").all();
      const notes = notesRes.results || [];
      const qFlat = flatText(message);
      const noteMatch = matchNotes(notes, message);
      const noteRelevant = noteMatch.hits >= 2 || (noteMatch.hits >= 1 && noteMatch.ratio >= 0.5);

      let result = null;
      const localFact = matchFacts(facts, message);
      if (!noteRelevant && localFact.score >= 0.85 && localFact.fact) {
        chatStats.instant++;
        result = { reply: localFact.fact.a, ask: Boolean(localFact.fact.ask) };
      }

      const canCache = history.length === 0 && !hasPersonalPattern(message) && qFlat.length >= 3;
      const notesVer = await getNotesVersion(env);
      const cacheKey = await sha256Hex(`${notesVer}:${lang}:${qFlat}`);

      if (!result && canCache) {
        const hitDb = await env.DB.prepare("SELECT reply FROM ai_cache WHERE cache_key = ? AND notes_ver = ?")
          .bind(cacheKey, notesVer)
          .first();
        if (hitDb?.reply) {
          try {
            result = JSON.parse(hitDb.reply);
            chatStats.database++;
          } catch {}
        }
      }

      if (!result) {
        const aiOut = await askProviders(env, lang, facts, notes, message, history);
        if (aiOut) {
          chatStats.ai++;
          result = aiOut;
          if (canCache) {
            await env.DB.prepare(
              "INSERT OR REPLACE INTO ai_cache (cache_key, lang, reply, notes_ver, created_at) VALUES (?, ?, ?, ?, ?)"
            )
              .bind(cacheKey, lang, JSON.stringify(aiOut), notesVer, Date.now())
              .run();
          }
        }
      }

      if (!result) {
        if (noteMatch.note && noteRelevant) {
          chatStats.notes++;
          result = { reply: noteMatch.note.body.slice(0, 1200) };
        } else if (localFact.score >= 0.65 && localFact.fact) {
          chatStats.notes++;
          result = { reply: localFact.fact.a, ask: Boolean(localFact.fact.ask) };
        } else {
          chatStats.none++;
          result = { ask: true };
        }
      }

      if (hasCrypto(env) && result.reply) {
        const user = await getSessionUser(req, env);
        if (user) {
          try {
            await env.DB.prepare("INSERT INTO chats (user_id, lang, q_enc, a_enc, created_at) VALUES (?, ?, ?, ?, ?)")
              .bind(
                user.id,
                lang,
                await encryptText(env, message),
                await encryptText(env, result.reply),
                new Date().toISOString()
              )
              .run();
          } catch {}
        }
      }

      return jsonRes(result, 200);
    }

    if (pathname === "/api/lead" && method === "POST") {
      if (!rateAllow("lead", ip, 5, 10 * 60_000)) return jsonRes({ error: "slow_down" }, 429);
      if (!hasCrypto(env)) return jsonRes({ error: "server" }, 503);
      const body = await req.json().catch(() => ({}));

      if (cleanText(body.website, 200)) {
        return jsonRes({ ok: true, code: makeLeadCode() }, 200);
      }
      const formLimit = clampInt(env.FORM_DAILY_LIMIT, 50, 1, 10_000);
      if ((await getDailyUsage(env, "form")) >= formLimit) {
        return jsonRes({ error: "slow_down" }, 429);
      }

      const name = cleanText(body.name, 120);
      const phone = cleanText(body.phone, 25);
      const email = cleanText(body.email, 120);
      const business = cleanText(body.business, 120);
      const note = cleanText(body.note, 2000);
      const lang = ALLOWED_LANGS.has(body.lang) ? body.lang : "fa";

      if (body.consent !== true || name.length < 2 || !isValidPhone(phone) || !business || (email && !isValidEmail(email))) {
        return jsonRes({ error: "fields" }, 400);
      }

      const user = await getSessionUser(req, env);
      const code = makeLeadCode();
      await env.DB.prepare(
        `INSERT INTO leads (user_id, code_hash, name_enc, phone_enc, email_enc, business, note_enc, lang, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`
      )
        .bind(
          user ? user.id : null,
          await hashLeadCode(code),
          await encryptText(env, name),
          await encryptText(env, phone),
          await encryptText(env, email),
          business,
          await encryptText(env, note),
          lang,
          new Date().toISOString()
        )
        .run();
      await incDailyUsage(env, "form");
      return jsonRes({ ok: true, code }, 201);
    }

    if (pathname === "/api/lead" && method === "DELETE") {
      if (!rateAllow("lead_del", ip, 10, 10 * 60_000)) return jsonRes({ error: "slow_down" }, 429);
      const body = await req.json().catch(() => ({}));
      const code = cleanText(body.code, 64);
      if (!code) return jsonRes({ error: "fields" }, 400);
      const info = await env.DB.prepare("DELETE FROM leads WHERE code_hash = ?").bind(await hashLeadCode(code)).run();
      if (!info.meta?.changes) return jsonRes({ error: "not_found" }, 404);
      return jsonRes({ ok: true }, 200);
    }

    if (pathname === "/api/register" && method === "POST") {
      if (!rateAllow("register", ip, 10, 10 * 60_000)) return jsonRes({ error: "slow_down" }, 429);
      if (!hasCrypto(env)) return jsonRes({ error: "server" }, 503);
      const body = await req.json().catch(() => ({}));
      const username = cleanText(body.username, 64).toLowerCase();
      const password = String(body.password ?? "");
      const phone = cleanText(body.phone, 25);
      const email = cleanText(body.email, 120).toLowerCase();

      if (!/^[a-z0-9]{3,32}$/.test(username)) return jsonRes({ error: "username" }, 400);
      if (password.length < 8 || password.length > 200) return jsonRes({ error: "password" }, 400);
      if (!isValidPhone(phone) || !isValidEmail(email)) return jsonRes({ error: "fields" }, 400);

      const exists = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(username).first();
      if (exists) return jsonRes({ error: "taken" }, 409);

      const passHash = await hashPassword(password);
      try {
        const resInsert = await env.DB.prepare(
          "INSERT INTO users (username, pass_hash, phone_enc, email_enc, created_at) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(username, passHash, await encryptText(env, phone), await encryptText(env, email), new Date().toISOString())
          .run();
        const cookie = await createSessionCookie(req, env, Number(resInsert.meta.last_row_id));
        return jsonRes({ ok: true, username }, 201, { "Set-Cookie": cookie });
      } catch (err) {
        if (String(err?.message || "").includes("UNIQUE")) return jsonRes({ error: "taken" }, 409);
        return jsonRes({ error: "server" }, 500);
      }
    }

    if (pathname === "/api/login" && method === "POST") {
      if (!rateAllow("login", ip, 15, 60_000)) return jsonRes({ error: "slow_down" }, 429);
      const body = await req.json().catch(() => ({}));
      const username = cleanText(body.username, 64).toLowerCase();
      const password = String(body.password ?? "");
      const user = await env.DB.prepare("SELECT id, username, pass_hash FROM users WHERE username = ?").bind(username).first();
      if (!user || !(await verifyPassword(password, user.pass_hash))) {
        return jsonRes({ error: "credentials" }, 401);
      }
      const cookie = await createSessionCookie(req, env, user.id);
      return jsonRes({ ok: true, username: user.username }, 200, { "Set-Cookie": cookie });
    }

    if (pathname === "/api/logout" && method === "POST") {
      const user = await getSessionUser(req, env);
      if (user) {
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(user.tokenHash).run();
      }
      return jsonRes({ ok: true }, 200, { "Set-Cookie": buildCookieHeader(req, "", 0) });
    }

    if (pathname === "/api/me" && method === "GET") {
      if (!hasCrypto(env)) return jsonRes({ error: "server" }, 503);
      const user = await getSessionUser(req, env);
      if (!user) return jsonRes({ error: "login" }, 401);

      const leadsRows = await env.DB.prepare(
        "SELECT business, note_enc, created_at FROM leads WHERE user_id = ? ORDER BY id DESC LIMIT 100"
      )
        .bind(user.id)
        .all();
      const chatsRows = await env.DB.prepare(
        "SELECT q_enc, a_enc, created_at FROM chats WHERE user_id = ? ORDER BY id DESC LIMIT 100"
      )
        .bind(user.id)
        .all();

      const leads = [];
      for (const x of leadsRows.results || []) {
        leads.push({ business: x.business, note: await decryptText(env, x.note_enc), at: x.created_at });
      }
      const chats = [];
      for (const x of chatsRows.results || []) {
        chats.push({ q: await decryptText(env, x.q_enc), a: await decryptText(env, x.a_enc), at: x.created_at });
      }

      return jsonRes({
        username: user.username,
        phone: await decryptText(env, user.phone_enc),
        email: await decryptText(env, user.email_enc),
        leads,
        chats,
      });
    }

    if (pathname === "/api/me" && method === "DELETE") {
      const user = await getSessionUser(req, env);
      if (!user) return jsonRes({ error: "login" }, 401);
      await env.DB.batch([
        env.DB.prepare("DELETE FROM leads WHERE user_id = ?").bind(user.id),
        env.DB.prepare("DELETE FROM chats WHERE user_id = ?").bind(user.id),
        env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
        env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id),
      ]);
      return jsonRes({ ok: true }, 200, { "Set-Cookie": buildCookieHeader(req, "", 0) });
    }

    if (pathname.startsWith("/api/admin/")) {
      const authErr = checkAdminAuth(req, env, ip);
      if (authErr) return authErr;

      if (pathname === "/api/admin/leads" && method === "GET") {
        try {
          if (!hasCrypto(env)) return jsonRes({ error: "server" }, 500);
          const rows = await env.DB.prepare("SELECT * FROM leads ORDER BY id DESC LIMIT 500").all();
          const leads = [];
          for (const r of rows.results || []) {
            leads.push({
              id: r.id,
              name: await decryptText(env, r.name_enc),
              phone: await decryptText(env, r.phone_enc),
              email: await decryptText(env, r.email_enc),
              business: r.business,
              note: await decryptText(env, r.note_enc),
              lang: r.lang,
              status: r.status,
              created_at: r.created_at,
            });
          }
          const now = Date.now();
          const providers = getProviders(env).map((p) => {
            const meta = getProviderMeta(p.name);
            return {
              name: p.name,
              daily: p.daily,
              last: meta.last,
              resting: meta.restUntil > now,
              model: p.model,
            };
          });
          return jsonRes({
            leads,
            providers,
            usage: await getAllTodayUsage(env),
            chat: chatStats,
            memory: 0,
            database: "D1 متصل",
            formLimit: clampInt(env.FORM_DAILY_LIMIT, 50, 1, 10_000),
          });
        } catch {
          return jsonRes({ error: "server" }, 500);
        }
      }

      const leadIdMatch = pathname.match(/^\/api\/admin\/leads\/(\d+)$/);
      if (leadIdMatch) {
        const id = Number(leadIdMatch[1]);
        if (method === "PATCH") {
          const body = await req.json().catch(() => ({}));
          if (body.status !== "new" && body.status !== "done") return jsonRes({ error: "fields" }, 400);
          const info = await env.DB.prepare("UPDATE leads SET status = ? WHERE id = ?").bind(body.status, id).run();
          if (!info.meta?.changes) return jsonRes({ error: "not_found" }, 404);
          return jsonRes({ ok: true });
        }
        if (method === "DELETE") {
          await env.DB.prepare("DELETE FROM leads WHERE id = ?").bind(id).run();
          return jsonRes({ ok: true });
        }
      }

      if (pathname === "/api/admin/notes" && method === "GET") {
        const rows = await env.DB.prepare("SELECT id, title, body, updated_at FROM notes ORDER BY id DESC").all();
        return jsonRes({ notes: rows.results || [] });
      }

      if (pathname === "/api/admin/notes" && method === "POST") {
        const body = await req.json().catch(() => ({}));
        const title = cleanText(body.title, 120);
        const text = cleanText(body.body, 30_000);
        if (!title || !text) return jsonRes({ error: "fields" }, 400);

        const sizeRow = await env.DB.prepare(
          "SELECT COALESCE(SUM(LENGTH(CAST(title AS BLOB)) + LENGTH(CAST(body AS BLOB))), 0) AS total FROM notes"
        ).first();
        const added = new TextEncoder().encode(title).length + new TextEncoder().encode(text).length;
        if (Number(sizeRow?.total || 0) + added > MAX_NOTES_BYTES) {
          return jsonRes({ error: "notes_full" }, 413);
        }

        const info = await env.DB.prepare("INSERT INTO notes (title, body, updated_at) VALUES (?, ?, ?)")
          .bind(title, text, new Date().toISOString())
          .run();
        await bumpNotesVersion(env);
        return jsonRes({ ok: true, id: Number(info.meta.last_row_id) }, 201);
      }

      const noteIdMatch = pathname.match(/^\/api\/admin\/notes\/(\d+)$/);
      if (noteIdMatch) {
        const id = Number(noteIdMatch[1]);
        if (method === "POST") {
          const body = await req.json().catch(() => ({}));
          const title = cleanText(body.title, 120);
          const text = cleanText(body.body, 30_000);
          if (!title || !text) return jsonRes({ error: "fields" }, 400);

          const old = await env.DB.prepare("SELECT id FROM notes WHERE id = ?").bind(id).first();
          if (!old) return jsonRes({ error: "not_found" }, 404);

          const sizeRow = await env.DB.prepare(
            "SELECT COALESCE(SUM(LENGTH(CAST(title AS BLOB)) + LENGTH(CAST(body AS BLOB))), 0) AS total FROM notes WHERE id != ?"
          )
            .bind(id)
            .first();
          const added = new TextEncoder().encode(title).length + new TextEncoder().encode(text).length;
          if (Number(sizeRow?.total || 0) + added > MAX_NOTES_BYTES) {
            return jsonRes({ error: "notes_full" }, 413);
          }

          await env.DB.prepare("UPDATE notes SET title = ?, body = ?, updated_at = ? WHERE id = ?")
            .bind(title, text, new Date().toISOString(), id)
            .run();
          await bumpNotesVersion(env);
          return jsonRes({ ok: true });
        }
        if (method === "DELETE") {
          await env.DB.prepare("DELETE FROM notes WHERE id = ?").bind(id).run();
          await bumpNotesVersion(env);
          return jsonRes({ ok: true });
        }
      }

      return jsonRes({ error: "not_found" }, 404);
    }

    if (pathname.startsWith("/api/")) {
      return jsonRes({ error: "not_found" }, 404);
    }

    if (pathname === "/admin/") {
      return Response.redirect(new URL("/admin", req.url).toString(), 302);
    }

    if (pathname === "/admin") {
      const assetRes = await env.ASSETS.fetch(req);
      const headers = new Headers(assetRes.headers);
      headers.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(assetRes.body, { status: assetRes.status, headers });
    }
};
