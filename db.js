"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Database = require("better-sqlite3");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data", "arta.db");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL COLLATE NOCASE,
  pass_hash TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  business TEXT NOT NULL,
  note TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'fa',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user_chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  q TEXT NOT NULL,
  a TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_cache (
  key TEXT PRIMARY KEY,
  reply TEXT NOT NULL,
  ask INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS daily_usage (
  day TEXT NOT NULL,
  bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, bucket)
);
`);

const rawKey = (process.env.ENCRYPTION_KEY || "").trim();
const ENC_KEY = rawKey.length >= 16 ? crypto.createHash("sha256").update(rawKey).digest() : null;

function enc(text) {
  const str = String(text ?? "");
  if (!str || !ENC_KEY) return str;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENC_KEY, iv);
  const out = Buffer.concat([cipher.update(str, "utf8"), cipher.final()]);
  return "enc:" + iv.toString("base64") + ":" + cipher.getAuthTag().toString("base64") + ":" + out.toString("base64");
}

function dec(text) {
  const str = String(text ?? "");
  if (!str.startsWith("enc:")) return str;
  if (!ENC_KEY) throw new Error("missing_encryption_key");
  const [, ivB64, tagB64, dataB64] = str.split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hash, "hex");
  return derived.length === target.length && crypto.timingSafeEqual(derived, target);
}

const sha256 = v => crypto.createHash("sha256").update(String(v)).digest("hex");

function tehranDay() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date());
}

const stmtIncUsage = db.prepare(`
  INSERT INTO daily_usage (day, bucket, count) VALUES (?, ?, 1)
  ON CONFLICT(day, bucket) DO UPDATE SET count = count + 1
`);
const stmtGetUsage = db.prepare("SELECT bucket, count FROM daily_usage WHERE day = ?");

function incUsage(bucket) {
  stmtIncUsage.run(tehranDay(), bucket);
}

function getTodayUsage() {
  const rows = stmtGetUsage.all(tehranDay());
  const out = { form: 0 };
  for (const r of rows) out[r.bucket] = r.count;
  return out;
}

function cleanupOld(retentionDays) {
  const days = Math.max(1, Number(retentionDays) || 90);
  const cutoff = new Date(Date.now() - days * 86400_000).toISOString();
  db.prepare("DELETE FROM leads WHERE created_at < ?").run(cutoff);
  db.prepare("DELETE FROM user_chats WHERE created_at < ?").run(cutoff);
  db.prepare("DELETE FROM sessions WHERE created_at < ?").run(cutoff);
  db.prepare("DELETE FROM chat_cache WHERE created_at < ?").run(cutoff);
  db.prepare("DELETE FROM daily_usage WHERE day < ?").run(cutoff.slice(0, 10));
}

module.exports = { db, enc, dec, hashPassword, verifyPassword, sha256, incUsage, getTodayUsage, cleanupOld };