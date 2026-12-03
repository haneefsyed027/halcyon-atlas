/*
 * Enquiry form enhancement: inline validation and fetch submission.
 * Without JavaScript the form still posts normally and the server re-renders it.
 */
(() => {
  'use strict';

  const form = document.querySelector('[data-enquiry-form]');
  if (!form) {
    // Arrived on the server-rendered success state: move focus to it.
    const success = document.querySelector('[data-success]');
    if (success) success.focus();
    return;
  }

  const alertBox = form.querySelector('[data-form-alert]');
  const submit = form.querySelector('[data-submit]');
  const template = document.querySelector('[data-success-template]');
  const from = form.elements.travelFrom;
  const to = form.elements.travelTo;

  const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;

  /** Shows or clears the error message for one field. */
  function setError(name, message) {
    const wrap = form.querySelector(`[data-field="${name}"]`);
    if (!wrap) return;
    const input = form.elements[name];
    const err = wrap.querySelector('.field-error');
    wrap.classList.toggle('has-error', Boolean(message));
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
    if (err) {
      err.textContent = message || '';
      err.hidden = !message;
    }
  }

  function setAlert(message) {
    alertBox.textContent = message || '';
    alertBox.hidden = !message;
  }

  /** Client-side checks that mirror the server's rules. */
  function validate() {
    const v = (n) => (form.elements[n].value || '').trim();
    const errors = {};

    if (v('name').length < 2) errors.name = 'Please tell us your name.';
    if (!v('email')) errors.email = 'We need an email address to reply to you.';
    else if (!EMAIL_RE.test(v('email'))) errors.email = 'Please enter a valid email address.';
    if (v('phone') && v('phone').replace(/\D/g, '').length < 6)
      errors.phone = 'Please enter a valid phone number, or leave this blank.';
    const travellers = Number(v('travellers'));
    if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20)
      errors.travellers = 'Choose between 1 and 20 travellers.';
    if (!v('destination')) errors.destination = 'Please choose a destination.';
    if (!v('travelFrom')) errors.travelFrom = 'Please choose a departure date.';
    else if (from.min && v('travelFrom') < from.min) errors.travelFrom = 'Departure must be in the future.';
    if (!v('travelTo')) errors.travelTo = 'Please choose a return date.';
    else if (v('travelFrom') && v('travelTo') < v('travelFrom')) errors.travelTo = 'Return must be after departure.';
    if (v('message').length < 10) errors.message = 'Tell us a little more (at least 10 characters).';
    else if (v('message').length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
    return errors;
  }

  function showErrors(errors) {
    ['name', 'email', 'phone', 'travellers', 'destination', 'package', 'travelFrom', 'travelTo', 'message']
      .forEach((name) => setError(name, errors[name]));
    const first = Object.keys(errors).find((k) => k !== '_form' && form.elements[k]);
    if (first) form.elements[first].focus({ preventScroll: false });
  }

  function setLoading(loading) {
    submit.classList.toggle('is-loading', loading);
    submit.disabled = loading;
    submit.setAttribute('aria-busy', String(loading));
  }

  function showSuccess() {
    const card = form.parentElement;
    const node = template.content.firstElementChild.cloneNode(true);
    form.replaceWith(node);
    node.focus();
    const top = card.getBoundingClientRect().top + window.scrollY - 120;
    window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // Keep the return date after the departure date.
  from.addEventListener('change', () => {
    if (from.value) {
      to.min = from.value;
      if (to.value && to.value < from.value) to.value = '';
    }
  });

  // Clear a field's error as soon as the visitor edits it.
  form.addEventListener('input', (e) => {
    if (e.target.name) setError(e.target.name, '');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert('');

    const errors = validate();
    if (Object.keys(errors).length) {
      setAlert('Please check the highlighted fields.');
      showErrors(errors);
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    setLoading(true);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        credentials: 'same-origin',
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        showSuccess();
        return;
      }
      if (body.token && form.elements.token) form.elements.token.value = body.token;
      const errs = body.errors || {};
      setAlert(errs._form || 'We could not send your enquiry. Please try again.');
      showErrors(errs);
    } catch {
      setAlert('We could not reach our server. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  });

  // Move focus to the summary if the server re-rendered the form with errors.
  if (!alertBox.hidden) alertBox.scrollIntoView({ block: 'center' });
})();
