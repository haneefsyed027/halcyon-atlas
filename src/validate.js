'use strict';
/**
 * Server-side validation for enquiry submissions.
 * The client validates too, but this is the authoritative check.
 */
const { destinationChoices, packages } = require('./content');

const DESTINATION_SLUGS = new Set(destinationChoices.map((d) => d.slug));
const PACKAGE_SLUGS = new Set(packages.map((p) => p.slug));

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}'’. -]*$/u;
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]{6,24}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const URL_RE = /(https?:\/\/|www\.)/gi;
// Strip control characters except tab and newline.
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function clean(value, max = 5000) {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_RE, '').replace(/\r\n?/g, '\n').trim().slice(0, max);
}

function parseIsoDate(value) {
  if (!DATE_RE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  // Reject impossible dates such as 2025-02-31, which Date would roll over.
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

/** Today's date in UTC as YYYY-MM-DD (used for date input `min`). */
function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Validates and normalises raw form input.
 * Returns { values, errors } where errors is an object keyed by field name.
 */
function validateEnquiry(input = {}) {
  const errors = {};
  const values = {
    name: clean(input.name, 120).replace(/\s+/g, ' '),
    email: clean(input.email, 300).toLowerCase(),
    phone: clean(input.phone, 40),
    destination: clean(input.destination, 60),
    package: clean(input.package, 60),
    travelFrom: clean(input.travelFrom, 10),
    travelTo: clean(input.travelTo, 10),
    flexibleDates: input.flexibleDates === true || input.flexibleDates === 'on' || input.flexibleDates === '1',
    travellers: clean(String(input.travellers ?? ''), 3),
    message: clean(input.message, 4000),
  };

  // Name
  if (values.name.length < 2) errors.name = 'Please tell us your name.';
  else if (values.name.length > 80) errors.name = 'Please keep your name under 80 characters.';
  else if (!NAME_RE.test(values.name)) errors.name = 'Please use letters only in your name.';

  // Email
  if (!values.email) errors.email = 'We need an email address to reply to you.';
  else if (values.email.length > 254 || !EMAIL_RE.test(values.email))
    errors.email = 'Please enter a valid email address.';

  // Phone (optional)
  if (values.phone) {
    const digits = values.phone.replace(/\D/g, '').length;
    if (!PHONE_RE.test(values.phone) || digits < 6 || digits > 15)
      errors.phone = 'Please enter a valid phone number, or leave this blank.';
  }

  // Destination and package must come from our known lists.
  if (!DESTINATION_SLUGS.has(values.destination)) errors.destination = 'Please choose a destination.';
  if (values.package && !PACKAGE_SLUGS.has(values.package)) values.package = '';

  // Travel dates
  const from = parseIsoDate(values.travelFrom);
  const to = parseIsoDate(values.travelTo);
  const today = parseIsoDate(todayIso());
  const maxAhead = new Date(today.getTime() + 3 * 365 * 86_400_000);
  if (!from) errors.travelFrom = 'Please choose a departure date.';
  else if (from < new Date(today.getTime() - 86_400_000)) errors.travelFrom = 'Departure must be in the future.';
  else if (from > maxAhead) errors.travelFrom = 'We plan up to three years ahead.';
  if (!to) errors.travelTo = 'Please choose a return date.';
  else if (from && to < from) errors.travelTo = 'Return must be after departure.';
  else if (from && to - from > 365 * 86_400_000) errors.travelTo = 'Trips can last up to a year.';

  // Travellers
  const travellers = Number.parseInt(values.travellers, 10);
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20)
    errors.travellers = 'Choose between 1 and 20 travellers.';
  else values.travellers = travellers;

  // Message
  if (values.message.length < 10) errors.message = 'Tell us a little more (at least 10 characters).';
  else if (values.message.length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
  else if ((values.message.match(URL_RE) || []).length > 2)
    errors.message = 'Please include no more than two links.';

  return { values, errors };
}

module.exports = { validateEnquiry, todayIso };
