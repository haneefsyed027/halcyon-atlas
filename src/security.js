'use strict';
/**
 * Security helpers: generated secrets, admin authentication, rate limiting,
 * signed anti-spam form tokens and HTTP security headers.
 */
const crypto = require('node:crypto');
const { getSetting, setSetting } = require('./db');

/* ------------------------------------------------------------------ */
/* Secrets                                                             */
/* ------------------------------------------------------------------ */

/** Returns a persisted random secret, generating it on first use. */
function persistentSecret(key) {
  let value = getSetting(key);
  if (!value) {
    value = crypto.randomBytes(32).toString('hex');
    setSetting(key, value);
  }
  return value;
}

const FORM_SECRET = persistentSecret('form_secret');
const IP_SALT = persistentSecret('ip_salt');

/** Salted one-way hash of an IP address: lets us spot abuse without storing raw IPs. */
function hashIp(ip) {
  return crypto.createHmac('sha256', IP_SALT).update(String(ip || '')).digest('hex').slice(0, 32);
}

/* ------------------------------------------------------------------ */
/* Admin credentials                                                   */
/* ------------------------------------------------------------------ */

const ADMIN_USER = process.env.ADMIN_USER || 'admin';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return expected.length === candidate.length && crypto.timingSafeEqual(candidate, expected);
}

/**
 * Ensures an admin password exists.
 * - If ADMIN_PASSWORD is set in the environment, it is used as-is.
 * - Otherwise a strong password is generated once, stored as a scrypt hash,
 *   and returned so the server can print it on that first start.
 * Returns the newly generated plain-text password, or null if none was generated.
 */
function ensureAdminPassword({ forceReset = false } = {}) {
  if (process.env.ADMIN_PASSWORD && !forceReset) return null;
  if (getSetting('admin_password_hash') && !forceReset) return null;
  const password = crypto.randomBytes(12).toString('base64url');
  setSetting('admin_password_hash', hashPassword(password));
  return password;
}

/** Constant-time string comparison (hashing first equalises lengths). */
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function checkAdminCredentials(user, password) {
  const userOk = safeEqual(user, ADMIN_USER);
  if (process.env.ADMIN_PASSWORD) {
    return userOk && safeEqual(password, process.env.ADMIN_PASSWORD);
  }
  const stored = getSetting('admin_password_hash');
  // Always run the hash check so timing does not reveal whether the username was right.
  const passOk = stored ? verifyPassword(password, stored) : false;
  return userOk && passOk;
}

/* ------------------------------------------------------------------ */
/* Rate limiting (in-memory, fixed window per client)                  */
/* ------------------------------------------------------------------ */

function createRateLimiter({ windowMs, max }) {
  const hits = new Map();
  // Periodically drop expired entries so memory stays bounded.
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key);
  }, windowMs).unref();

  return {
    /** Records a hit and returns { limited, retryAfter } for the key. */
    hit(key) {
      const now = Date.now();
      let entry = hits.get(key);
      if (!entry || entry.reset <= now) {
        entry = { count: 0, reset: now + windowMs };
        hits.set(key, entry);
      }
      entry.count += 1;
      return { limited: entry.count > max, retryAfter: Math.ceil((entry.reset - now) / 1000) };
    },
    /** Checks without recording. */
    isLimited(key) {
      const entry = hits.get(key);
      return Boolean(entry && entry.reset > Date.now() && entry.count >= max);
    },
  };
}

// 10 submission attempts per 15 minutes per client: generous for people, tight for bots.
const enquiryLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10 });
const loginFailureLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10 });
// Chatbot: 30 messages per 10 minutes per client caps Gemini API spend from any one visitor.
const chatLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 30 });

function clientIp(req) {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

/* ------------------------------------------------------------------ */
/* Admin middleware (HTTP Basic auth over the local server)            */
/* ------------------------------------------------------------------ */

function requireAdmin(req, res, next) {
  const ip = clientIp(req);
  if (loginFailureLimiter.isLimited(ip)) {
    res.set('Retry-After', '900');
    return res.status(429).type('text').send('Too many failed sign-in attempts. Try again in 15 minutes.');
  }

  const header = req.get('authorization') || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const sep = decoded.indexOf(':');
    if (sep > -1 && checkAdminCredentials(decoded.slice(0, sep), decoded.slice(sep + 1))) {
      return next();
    }
    loginFailureLimiter.hit(ip);
  }

  res.set('WWW-Authenticate', 'Basic realm="Halcyon Atlas admin", charset="UTF-8"');
  return res.status(401).type('text').send('Authentication required.');
}

/* ------------------------------------------------------------------ */
/* Signed form tokens (anti-bot timing check)                          */
/* ------------------------------------------------------------------ */

const MIN_FILL_MS = 3_000; // humans take longer than 3 seconds to fill the form
const MAX_TOKEN_AGE_MS = 24 * 60 * 60_000;

function sign(payload) {
  return crypto.createHmac('sha256', FORM_SECRET).update(payload).digest('base64url');
}

/** Issues a token recording when the form was rendered. */
function issueFormToken() {
  const payload = `${Date.now()}.${crypto.randomBytes(8).toString('hex')}`;
  return `${payload}.${sign(payload)}`;
}

/**
 * Verifies a form token. Returns 'ok', 'too-fast', 'expired' or 'invalid'.
 */
function verifyFormToken(token) {
  if (typeof token !== 'string' || token.length > 200) return 'invalid';
  const parts = token.split('.');
  if (parts.length !== 3) return 'invalid';
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return 'invalid';
  const age = Date.now() - Number(parts[0]);
  if (!Number.isFinite(age) || age < 0) return 'invalid';
  if (age < MIN_FILL_MS) return 'too-fast';
  if (age > MAX_TOKEN_AGE_MS) return 'expired';
  return 'ok';
}

/* ------------------------------------------------------------------ */
/* Security headers                                                    */
/* ------------------------------------------------------------------ */

const CSP = [
  "default-src 'self'",
  "img-src 'self' data: https://images.unsplash.com",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

function securityHeaders(req, res, next) {
  res.set({
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  next();
}

module.exports = {
  ADMIN_USER,
  ensureAdminPassword,
  requireAdmin,
  enquiryLimiter,
  chatLimiter,
  clientIp,
  hashIp,
  issueFormToken,
  verifyFormToken,
  securityHeaders,
};
