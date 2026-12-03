/**
 * Website chat widget.
 *
 * Embed on any page served by this server with:
 *   <link rel="stylesheet" href="/css/chat-widget.css">
 *   <script src="/js/chat-widget.js" defer></script>
 *
 * Optional attributes on the <script> tag:
 *   data-endpoint="/api/chat"     where messages are sent
 *   data-title="Ask us anything"  heading of the chat window
 *   data-greeting="Hi! ..."       first message shown to the visitor
 *
 * No API key lives here: the browser talks only to our own server.
 */
(function () {
  'use strict';

  var script = document.currentScript || {};
  var data = script.dataset || {};
  var ENDPOINT = data.endpoint || '/api/chat';
  var TITLE = data.title || 'Ask us anything';
  var GREETING =
    data.greeting || 'Hello! I can answer questions about our journeys, services and policies. How can I help?';
  var STORAGE_KEY = 'chat-widget-history';
  var MAX_CHARS = 1000;
  var MAX_SENT = 10; // recent messages sent to the server for context

  /* ---------------- Conversation state (kept for this browser tab) ---------------- */

  var history = [];
  try {
    history = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    history = [];
  }
  function save() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-30)));
    } catch (e) {
      /* storage full or disabled: chat still works */
    }
  }

  /* ---------------- Build the widget ---------------- */

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    for (var k in attrs || {}) node.setAttribute(k, attrs[k]);
    return node;
  }

  var root = el('div', 'cw');

  var launcher = el('button', 'cw-launcher', {
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': 'cw-panel',
    'aria-label': 'Open chat',
  });
  launcher.innerHTML =
    '<svg class="cw-icon-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z"/></svg>' +
    '<svg class="cw-icon-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var panel = el('section', 'cw-panel', { id: 'cw-panel', 'aria-label': TITLE, hidden: '' });

  var header = el('header', 'cw-header');
  var heading = el('h2', 'cw-title');
  heading.textContent = TITLE;
  var closeBtn = el('button', 'cw-close', { type: 'button', 'aria-label': 'Close chat' });
  closeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  header.appendChild(heading);
  header.appendChild(closeBtn);

  var log = el('div', 'cw-log', { role: 'log', 'aria-live': 'polite', tabindex: '0' });

  var form = el('form', 'cw-form', { novalidate: '' });
  var input = el('textarea', 'cw-input', {
    rows: '1',
    maxlength: String(MAX_CHARS),
    placeholder: 'Type your question…',
    'aria-label': 'Your message',
  });
  var sendBtn = el('button', 'cw-send', { type: 'submit', 'aria-label': 'Send message' });
  sendBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>';
  form.appendChild(input);
  form.appendChild(sendBtn);

  panel.appendChild(header);
  panel.appendChild(log);
  panel.appendChild(form);
  root.appendChild(panel);
  root.appendChild(launcher);
  document.body.appendChild(root);

  /* ---------------- Rendering ---------------- */

  function addBubble(role, text, extraClass) {
    var bubble = el('div', 'cw-msg cw-msg--' + role + (extraClass ? ' ' + extraClass : ''));
    bubble.textContent = text; // textContent: replies can never inject HTML
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
    return bubble;
  }

  addBubble('assistant', GREETING);
  history.forEach(function (m) {
    addBubble(m.role, m.content);
  });

  /* ---------------- Open / close ---------------- */

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle('cw--open', open);
    launcher.setAttribute('aria-expanded', String(open));
    launcher.setAttribute('aria-label', open ? 'Close chat' : 'Open chat');
    if (open) {
      log.scrollTop = log.scrollHeight;
      input.focus();
    }
  }
  launcher.addEventListener('click', function () {
    setOpen(panel.hidden);
  });
  closeBtn.addEventListener('click', function () {
    setOpen(false);
    launcher.focus();
  });
  panel.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setOpen(false);
      launcher.focus();
    }
  });

  /* ---------------- Sending ---------------- */

  var busy = false;

  function autoGrow() {
    input.classList.remove('cw-input--tall');
    if (input.scrollHeight > 44) input.classList.add('cw-input--tall');
  }
  input.addEventListener('input', autoGrow);

  // Enter sends; Shift+Enter adds a new line.
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim().slice(0, MAX_CHARS);
    if (!text || busy) return;

    busy = true;
    sendBtn.disabled = true;
    input.value = '';
    autoGrow();

    addBubble('user', text);
    history.push({ role: 'user', content: text });
    save();

    var typing = addBubble('assistant', '', 'cw-typing');
    typing.setAttribute('aria-label', 'Assistant is typing');
    typing.innerHTML = '<span></span><span></span><span></span>';
    // A slow reply is usually being retried on the server: reassure the visitor.
    var slowTimer = setTimeout(function () {
      var note = el('em', 'cw-typing-note');
      note.textContent = 'Still working on it…';
      typing.appendChild(note);
      log.scrollTop = log.scrollHeight;
    }, 8000);

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-MAX_SENT) }),
    })
      .then(function (res) {
        return res.json().catch(function () {
          return { ok: false };
        });
      })
      .then(function (body) {
        typing.remove();
        if (body && body.ok && body.reply) {
          addBubble('assistant', body.reply);
          history.push({ role: 'assistant', content: body.reply });
          save();
        } else {
          // Errors are shown but not stored, so they don't pollute the conversation.
          addBubble('assistant', (body && body.error) || 'Sorry, something went wrong. Please try again.', 'cw-msg--error');
        }
      })
      .catch(function () {
        typing.remove();
        addBubble('assistant', 'Sorry, I could not connect. Please check your connection and try again.', 'cw-msg--error');
      })
      .then(function () {
        clearTimeout(slowTimer);
        busy = false;
        sendBtn.disabled = false;
        input.focus();
      });
  });
})();
