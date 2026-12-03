'use strict';
/**
 * Admin listing of stored enquiries (protected by HTTP Basic auth in server.js).
 */
const { destinationChoices, packages, brand } = require('../content');
const { esc, html, logo } = require('./layout');

const destName = Object.fromEntries(destinationChoices.map((d) => [d.slug, d.name]));
const pkgName = Object.fromEntries(packages.map((p) => [p.slug, p.name]));

const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});
const dateOnly = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

function fmtDate(iso) {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return Number.isNaN(d.getTime()) ? iso : (iso.length === 10 ? dateOnly : dateTime).format(d);
}

function adminPage({ rows, total, page, pages, search }) {
  const qs = (p) => `?page=${p}${search ? `&q=${encodeURIComponent(search)}` : ''}`;

  return html`<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Enquiries — ${esc(brand.name)} admin</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/vendor/fonts/cormorant/latin-500.css">
  <link rel="stylesheet" href="/vendor/fonts/manrope/wght.css">
  <link rel="stylesheet" href="/css/styles.css">
</head>
<body class="admin">
  <header class="admin-header">
    <div class="container admin-header-inner">
      <a class="brand" href="/">${logo()}</a>
      <span class="admin-badge">Admin · Enquiries</span>
    </div>
  </header>
  <main class="container admin-main">
    <div class="admin-toolbar">
      <div>
        <h1 class="display-3">Enquiries</h1>
        <p class="admin-count">${total} ${total === 1 ? 'enquiry' : 'enquiries'}${search ? ` matching “${esc(search)}”` : ' in total'}</p>
      </div>
      <div class="admin-actions">
        <form class="admin-search" method="get" action="/admin" role="search">
          <label class="sr-only" for="q">Search enquiries</label>
          <input class="input" id="q" name="q" type="search" placeholder="Search name, email, destination…" value="${esc(search)}" maxlength="100">
          <button class="btn btn-ink" type="submit">Search</button>
          ${search ? '<a class="btn btn-outline" href="/admin">Clear</a>' : ''}
        </form>
        <a class="btn btn-gold" href="/admin/enquiries.csv">Export CSV</a>
      </div>
    </div>

    ${rows.length === 0
      ? `<p class="admin-empty">${search ? 'No enquiries match your search.' : 'No enquiries yet. Submissions from the contact form will appear here.'}</p>`
      : html`
    <div class="table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th scope="col">Received (UTC)</th>
            <th scope="col">Name</th>
            <th scope="col">Contact</th>
            <th scope="col">Destination</th>
            <th scope="col">Travel dates</th>
            <th scope="col">Party</th>
            <th scope="col">Message</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            (r) => html`
          <tr>
            <td data-label="Received"><span class="nowrap">${esc(fmtDate(r.created_at))}</span><br><span class="muted">#${r.id}</span></td>
            <td data-label="Name"><strong>${esc(r.name)}</strong></td>
            <td data-label="Contact">
              <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>
              ${r.phone ? `<br><a href="tel:${esc(r.phone.replace(/[^\d+]/g, ''))}">${esc(r.phone)}</a>` : ''}
            </td>
            <td data-label="Destination">${esc(destName[r.destination] || r.destination)}
              ${r.package ? `<br><span class="muted">${esc(pkgName[r.package] || r.package)}</span>` : ''}</td>
            <td data-label="Travel dates"><span class="nowrap">${esc(fmtDate(r.travel_from))} →</span> <span class="nowrap">${esc(fmtDate(r.travel_to))}</span>
              ${r.flexible_dates ? '<br><span class="pill">Flexible</span>' : ''}</td>
            <td data-label="Party">${r.travellers}</td>
            <td data-label="Message" class="msg-cell">${esc(r.message)}</td>
          </tr>`
          )}
        </tbody>
      </table>
    </div>`}

    ${pages > 1
      ? html`<nav class="pager" aria-label="Pagination">
        ${page > 1 ? `<a class="btn btn-outline" href="${qs(page - 1)}">← Newer</a>` : '<span></span>'}
        <span>Page ${page} of ${pages}</span>
        ${page < pages ? `<a class="btn btn-outline" href="${qs(page + 1)}">Older →</a>` : '<span></span>'}
      </nav>`
      : ''}
  </main>
</body>
</html>`;
}

/** Converts enquiries to CSV, neutralising spreadsheet formula injection. */
function toCsv(rows) {
  const cols = [
    'id', 'created_at', 'name', 'email', 'phone', 'destination', 'package',
    'travel_from', 'travel_to', 'flexible_dates', 'travellers', 'message',
  ];
  const cell = (value) => {
    let s = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [cols.join(',')];
  for (const r of rows) lines.push(cols.map((c) => cell(r[c])).join(','));
  return '﻿' + lines.join('\r\n');
}

module.exports = { adminPage, toCsv };
