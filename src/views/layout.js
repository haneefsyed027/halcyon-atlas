'use strict';
/**
 * Shared layout and small HTML helpers for the server-rendered pages.
 * Every dynamic value is passed through `esc()` before it reaches the HTML.
 */
const { brand, unsplash } = require('../content');

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes a value for safe use in HTML text and attributes. */
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

/** Tagged template that joins arrays (for loops) and ignores null/false. */
function html(strings, ...values) {
  return strings.reduce((out, str, i) => {
    const v = i < values.length ? values[i] : '';
    const rendered = Array.isArray(v) ? v.join('') : v === false || v == null ? '' : v;
    return out + str + rendered;
  }, '');
}

/**
 * Responsive Unsplash image. The wrapping `.media` element carries a brand
 * gradient, so if the image fails to load the layout still looks intentional.
 */
function image(id, alt, opts = {}) {
  const {
    sizes = '100vw',
    widths = [480, 800, 1200, 1600, 2200],
    eager = false,
    className = '',
    width = 1600,
    height = 1067,
  } = opts;
  const srcset = widths.map((w) => `${unsplash(id, w)} ${w}w`).join(', ');
  return `<img class="${esc(className)}" src="${unsplash(id, 1200)}" srcset="${srcset}" sizes="${esc(sizes)}"
    alt="${esc(alt)}" width="${width}" height="${height}" decoding="async"
    ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>`;
}

/** The logo mark: a sun rising over a horizon, inside a compass ring. */
function logoMark(className = 'logo-mark') {
  return `<svg class="${className}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <circle cx="20" cy="20" r="18.6" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <path d="M20 1.4v4.2" stroke="currentColor" stroke-width="1.1"/>
    <path d="M10.2 22a9.8 9.8 0 0 1 19.6 0" fill="none" class="logo-sun" stroke-width="1.6"/>
    <path d="M5 22h30M10.5 26.6h19M15 31.2h10" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>
  </svg>`;
}

function logo() {
  return `${logoMark()}<span class="brand-word"><span class="brand-name">Halcyon</span><span class="brand-sub">Atlas</span></span>`;
}

const NAV = [
  { href: '/', label: 'Home', key: 'home' },
  { href: '/destinations', label: 'Destinations', key: 'destinations' },
  { href: '/packages', label: 'Packages', key: 'packages' },
  { href: '/about', label: 'About', key: 'about' },
  { href: '/contact', label: 'Contact', key: 'contact' },
];

function header(active) {
  return html`
  <header class="site-header" data-header>
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="${esc(brand.name)} — home">${logo()}</a>
      <nav class="site-nav" id="site-nav" aria-label="Main" data-nav>
        <ul class="nav-list">
          ${NAV.map(
            (item) => html`<li class="nav-item">
              <a class="nav-link" href="${item.href}"${item.key === active ? ' aria-current="page"' : ''}>${item.label}</a>
            </li>`
          )}
        </ul>
        <a class="btn btn-gold nav-cta" href="/contact">Plan a journey</a>
        <p class="nav-tagline">${esc(brand.tagline)}</p>
      </nav>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-nav-toggle>
        <span class="sr-only">Open menu</span>
        <span class="nav-toggle-lines" aria-hidden="true"></span>
      </button>
    </div>
  </header>`;
}

function footer() {
  const year = new Date().getFullYear();
  return html`
  <footer class="site-footer">
    <div class="container">
      <div class="footer-cta" data-reveal>
        <p class="footer-cta-text">Where will you <em>wake up</em> next?</p>
        <a class="btn btn-gold" href="/contact">Start planning</a>
      </div>
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand brand--footer" href="/" aria-label="${esc(brand.name)} — home">${logo()}</a>
          <p class="footer-tagline">${esc(brand.tagline)}</p>
        </div>
        <nav class="footer-col" aria-label="Footer">
          <h2 class="footer-heading">Explore</h2>
          <ul>${NAV.map((n) => `<li><a href="${n.href}">${n.label}</a></li>`)}</ul>
        </nav>
        <div class="footer-col">
          <h2 class="footer-heading">Talk to a planner</h2>
          <ul>
            <li><a href="mailto:${esc(brand.email)}">${esc(brand.email)}</a></li>
            <li><a href="tel:${esc(brand.phoneHref)}">${esc(brand.phone)}</a></li>
            <li>${esc(brand.address)}</li>
            <li>${esc(brand.hours)}</li>
          </ul>
        </div>
      </div>
      <div class="footer-base">
        <p>© ${year} ${esc(brand.name)}. All journeys tailor-made.</p>
        <p>Photography courtesy of <a href="https://unsplash.com" rel="noopener" target="_blank">Unsplash</a>.</p>
      </div>
    </div>
  </footer>`;
}

/**
 * Full page document.
 * @param {object} o
 * @param {string} o.title       Page title (brand name is appended).
 * @param {string} o.description Meta description.
 * @param {string} o.page        Active nav key / body class.
 * @param {string} o.body        Main content HTML.
 * @param {string[]} [o.scripts] Extra page scripts.
 */
function layout({ title, description, page, body, scripts = [] }) {
  const fullTitle = title ? `${title} — ${brand.name}` : `${brand.name} — ${brand.tagline}`;
  return html`<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#0e1b24">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://images.unsplash.com" crossorigin>
  <link rel="stylesheet" href="/vendor/fonts/cormorant/latin-400.css">
  <link rel="stylesheet" href="/vendor/fonts/cormorant/latin-400-italic.css">
  <link rel="stylesheet" href="/vendor/fonts/cormorant/latin-500.css">
  <link rel="stylesheet" href="/vendor/fonts/cormorant/latin-600.css">
  <link rel="stylesheet" href="/vendor/fonts/manrope/wght.css">
  <link rel="stylesheet" href="/css/styles.css">
  <link rel="stylesheet" href="/css/chat-widget.css">
  <script src="/js/boot.js"></script>
  <script src="/js/chat-widget.js" defer></script>
  <script src="/vendor/gsap/gsap.min.js" defer></script>
  <script src="/vendor/gsap/ScrollTrigger.min.js" defer></script>
  <script src="/js/main.js" defer></script>
  ${scripts.map((s) => `<script src="${esc(s)}" defer></script>`)}
</head>
<body class="page-${esc(page)}">
  <a class="skip-link" href="#main">Skip to content</a>
  ${header(page)}
  <main id="main" tabindex="-1">
    ${body}
  </main>
  ${footer()}
</body>
</html>`;
}

module.exports = { esc, html, image, logo, logoMark, layout };
