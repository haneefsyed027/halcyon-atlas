'use strict';
/**
 * Halcyon Atlas: marketing site + enquiry API.
 *
 * Start with `npm start`, then open http://localhost:3000
 * Stored enquiries: http://localhost:3000/admin (credentials are printed on first run).
 */
const fs = require('node:fs');
const path = require('node:path');

// Optional overrides (PORT, HOST, ADMIN_USER, ADMIN_PASSWORD) from a local .env file.
// Nothing is required: the site runs with sensible defaults when it is absent or empty.
const ENV_FILE = path.join(__dirname, '.env');
if (fs.existsSync(ENV_FILE) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(ENV_FILE);
}

const express = require('express');
const { insertEnquiry, isRecentDuplicate, listEnquiries, allEnquiries, DB_PATH } = require('./src/db');
const security = require('./src/security');
const { validateEnquiry, todayIso } = require('./src/validate');
const { destinationChoices, packages } = require('./src/content');
const pages = require('./src/views/pages');
const { adminPage, toCsv } = require('./src/views/admin');
const chatbot = require('./src/chatbot');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || 'localhost';
const PAGE_SIZE = 25;

const app = express();
app.disable('x-powered-by');
app.use(security.securityHeaders);

/* ---------------------------- Static assets ---------------------------- */

const nm = (...p) => path.join(__dirname, 'node_modules', ...p);
const staticOpts = { maxAge: '7d', immutable: false, index: false };

app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', index: false }));
app.use('/vendor/gsap', express.static(nm('gsap', 'dist'), staticOpts));
app.use('/vendor/fonts/cormorant', express.static(nm('@fontsource', 'cormorant-garamond'), staticOpts));
app.use('/vendor/fonts/manrope', express.static(nm('@fontsource-variable', 'manrope'), staticOpts));

/* ----------------------------- Body parsing ---------------------------- */

app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));

/* -------------------------------- Pages -------------------------------- */

const send = (res, markup, status = 200) => res.status(status).type('html').send(markup);

app.get('/', (req, res) => send(res, pages.homePage()));
app.get('/destinations', (req, res) => send(res, pages.destinationsPage()));
app.get('/packages', (req, res) => send(res, pages.packagesPage()));
app.get('/about', (req, res) => send(res, pages.aboutPage()));

const DEST_SLUGS = new Set(destinationChoices.map((d) => d.slug));
const PKG_SLUGS = new Set(packages.map((p) => p.slug));

app.get('/contact', (req, res) => {
  // Pre-select a destination or package when arriving from a "Plan this journey" link.
  const values = {};
  if (typeof req.query.destination === 'string' && DEST_SLUGS.has(req.query.destination)) {
    values.destination = req.query.destination;
  }
  if (typeof req.query.package === 'string' && PKG_SLUGS.has(req.query.package)) {
    values.package = req.query.package;
  }
  res.set('Cache-Control', 'no-store');
  send(
    res,
    pages.contactPage({
      values,
      sent: req.query.sent === '1',
      token: security.issueFormToken(),
      today: todayIso(),
    })
  );
});

/* ----------------------------- Enquiry API ----------------------------- */

app.post('/api/enquiries', (req, res) => {
  const wantsJson = Boolean(req.is('application/json'));
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const ip = security.clientIp(req);

  /** Responds with errors as JSON, or by re-rendering the form (no-JS fallback). */
  const fail = (status, errors, values = body) => {
    // A fresh token lets the visitor correct mistakes and resubmit without reloading.
    if (wantsJson) return res.status(status).json({ ok: false, errors, token: security.issueFormToken() });
    res.set('Cache-Control', 'no-store');
    return send(
      res,
      pages.contactPage({ values, errors, token: security.issueFormToken(), today: todayIso() }),
      status
    );
  };
  const succeed = () =>
    wantsJson ? res.status(201).json({ ok: true }) : res.redirect(303, '/contact?sent=1');

  // 1. Rate limit per client.
  const rate = security.enquiryLimiter.hit(ip);
  if (rate.limited) {
    res.set('Retry-After', String(rate.retryAfter));
    return fail(429, { _form: 'You have sent several enquiries in a short time. Please try again a little later.' });
  }

  // 2. Honeypot: bots fill every field. Pretend success so they learn nothing.
  if (typeof body.website === 'string' && body.website.trim() !== '') return succeed();

  // 3. Signed timing token: rejects forged, replayed-too-early or stale submissions.
  const tokenStatus = security.verifyFormToken(body.token);
  if (tokenStatus === 'too-fast') return succeed(); // almost certainly automated
  if (tokenStatus !== 'ok') {
    return fail(400, {
      _form: 'Your session expired. Please check your details and send the form again.',
    });
  }

  // 4. Field validation.
  const { values, errors } = validateEnquiry(body);
  if (Object.keys(errors).length) {
    return fail(422, { _form: 'Please check the highlighted fields.', ...errors }, values);
  }

  // 5. Ignore exact duplicates (double submits) quietly.
  if (isRecentDuplicate(values.email, values.message)) return succeed();

  // 6. Store.
  try {
    insertEnquiry({ ...values, ipHash: security.hashIp(ip) });
  } catch (err) {
    console.error('Failed to store enquiry:', err);
    return fail(500, { _form: 'Something went wrong on our side. Please try again in a moment.' }, values);
  }
  return succeed();
});

/* ------------------------------ Chatbot API ---------------------------- */

app.post('/api/chat', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const ip = security.clientIp(req);

  const rate = security.chatLimiter.hit(ip);
  if (rate.limited) {
    res.set('Retry-After', String(rate.retryAfter));
    return res.status(429).json({ ok: false, error: 'You have sent a lot of messages. Please wait a few minutes and try again.' });
  }

  if (!chatbot.isConfigured()) {
    return res.status(503).json({ ok: false, error: `Chat is unavailable right now. Please contact us at ${chatbot.CONTACT}.` });
  }

  const messages = chatbot.sanitizeMessages(req.body && req.body.messages);
  if (!messages) return res.status(400).json({ ok: false, error: 'Please type a message.' });

  try {
    const reply = await chatbot.getReply(messages);
    return res.json({ ok: true, reply });
  } catch (err) {
    console.error('Chatbot error:', err.message);
    return res.status(502).json({
      ok: false,
      error: `Sorry, I couldn't answer just now. Please try again, or contact us at ${chatbot.CONTACT}.`,
    });
  }
});

/* -------------------------------- Admin -------------------------------- */

app.use('/admin', security.requireAdmin, (req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  next();
});

app.get('/admin', (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const requested = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const first = listEnquiries({ search, limit: PAGE_SIZE, offset: (requested - 1) * PAGE_SIZE });
  const pagesCount = Math.max(1, Math.ceil(first.total / PAGE_SIZE));
  const page = Math.min(requested, pagesCount);
  const data =
    page === requested ? first : listEnquiries({ search, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  send(res, adminPage({ rows: data.rows, total: data.total, page, pages: pagesCount, search }));
});

app.get('/admin/enquiries.csv', (req, res) => {
  const stamp = new Date().toISOString().slice(0, 10);
  res.type('text/csv; charset=utf-8');
  res.attachment(`halcyon-enquiries-${stamp}.csv`);
  res.send(toCsv(allEnquiries()));
});

/* ------------------------------ Utilities ------------------------------ */

app.get('/robots.txt', (req, res) => res.type('text').send('User-agent: *\nDisallow: /admin\nDisallow: /api/\n'));

app.use((req, res) => send(res, pages.notFoundPage(), 404));

// Central error handler: malformed JSON, oversized bodies and unexpected errors.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  const message =
    status === 413 ? 'That message is too large.' : status < 500 ? 'The request could not be read.' : 'Unexpected server error.';
  if (req.path.startsWith('/api/')) return res.status(status).json({ ok: false, errors: { _form: message } });
  return res.status(status).type('text').send(message);
});

/* -------------------------------- Start -------------------------------- */

const generated = security.ensureAdminPassword();

app.listen(PORT, HOST, (err) => {
  if (err) {
    console.error(
      err.code === 'EADDRINUSE'
        ? `\n  Port ${PORT} is already in use. Stop the other process or start with a different PORT, e.g. PORT=3001 npm start\n`
        : err
    );
    process.exit(1);
  }
  const base = `http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`;
  console.log(`\n  Halcyon Atlas is running at ${base}`);
  console.log(`  Enquiries admin:   ${base}/admin`);
  console.log(`  Database file:     ${DB_PATH}`);
  if (!chatbot.isConfigured()) {
    console.log('  Chatbot:           OFF, add GEMINI_API_KEY to the .env file and restart');
  } else {
    console.log(`  Chatbot:           on (model ${chatbot.MODEL})`);
  }
  if (!chatbot.knowledgeReady) {
    console.log(`  Chatbot warning:   paste your FAQ into ${chatbot.KNOWLEDGE_FILE}`);
  }
  if (generated) {
    console.log('\n  ┌───────────────────────────────────────────────────────────┐');
    console.log('  │  An admin password was generated for this installation.   │');
    console.log(`  │  Username: ${security.ADMIN_USER.padEnd(47)}│`);
    console.log(`  │  Password: ${generated.padEnd(47)}│`);
    console.log('  │  Save it now; it is stored only as a hash and won’t be    │');
    console.log('  │  shown again. Reset any time: npm run reset-admin         │');
    console.log('  └───────────────────────────────────────────────────────────┘');
  } else if (process.env.ADMIN_PASSWORD) {
    console.log(`  Admin login:       ${security.ADMIN_USER} / (ADMIN_PASSWORD from environment)`);
  } else {
    console.log(`  Admin login:       ${security.ADMIN_USER} / your saved password (npm run reset-admin to change)`);
  }
  console.log('');
});
