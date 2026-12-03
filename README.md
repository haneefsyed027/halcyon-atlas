# Halcyon Atlas

*Unhurried journeys to extraordinary places.*

A premium marketing website for a tailor-made travel agency, with scroll-driven 3D animation
and a built-in SQLite database that stores every enquiry sent through the contact form.

- **Pages:** Home, Destinations, Packages, About, Contact (+ 404)
- **Backend:** Node.js + Express 5, server-rendered HTML, JSON enquiry API
- **Database:** SQLite via Node's built-in `node:sqlite` (no native build, no external service)
- **Motion:** GSAP + ScrollTrigger and CSS 3D transforms, all of it gated on `prefers-reduced-motion`
- **Fonts and scripts:** served locally from `node_modules` (no CDNs). Only the photographs load from Unsplash, and each has a styled fallback.

## Requirements

- **Node.js 22.13 or newer** (for the built-in `node:sqlite` module). Tested on Node 24.

## Install and run

```bash
npm install
npm start
```

Open <http://localhost:3000>.

On the **first start** the server creates `data/halcyon.db` (schema and indexes included) and
prints a generated admin password in the terminal. Save it, because it's stored only as a hash.

For development with auto-restart: `npm run dev`.

## Viewing stored enquiries

1. Go to <http://localhost:3000/admin>.
2. Sign in with username `admin` and the password printed on first start.
3. Browse newest first (25 per page), search by name, email, destination or message,
   or click **Export CSV** to download everything.

Lost the password? Run `npm run reset-admin` to print a new one.

You can also inspect the database directly with any SQLite tool:
`sqlite3 data/halcyon.db "SELECT * FROM enquiries ORDER BY created_at DESC;"`

## Website chatbot

A chat button sits in the bottom-right corner of every page. It answers visitor questions
**only** from your knowledge document, using the Google Gemini API. The API key stays
on the server: the browser talks only to `/api/chat` on this site.

### Setup (3 steps)

1. **Add your API key.** Create a key at <https://aistudio.google.com/apikey>, then paste it between the quotes on this line
   to the `.env` file in the project root (see `.env.example`):

   ```
   GEMINI_API_KEY="AIza...your key..."
   ```

   Choose the model with `GEMINI_MODEL=...` (default `gemini-3.1-flash-lite`).

2. **Paste your document.** Open `knowledge/knowledge-base.md` and replace the line
   `[PASTE FAQ / KNOWLEDGE DOCUMENT HERE]` with your FAQ / knowledge text (plain text or Markdown).
   This folder is not served to the web, so visitors can't download the file.

3. **Restart the server** (`npm start`, or `start-website.bat`). The terminal shows
   `Chatbot: on` once the key is found, and warns you if the document is still the placeholder.

Contact details and the site name used in the bot's fixed replies come from `brand` in
`src/content.js` (`email`, `phone`, `name`). Change them there.

### How it behaves

| Visitor asks…                                   | The bot replies                                                                                              |
|-------------------------------------------------|--------------------------------------------------------------------------------------------------------------|
| Something your document answers                 | A short answer using only the document                                                                       |
| About the business, but not in the document     | "I'm sorry, I don't have that information. Please contact us at *email* or *phone* and our team will be happy to help." |
| Something unrelated to the business             | "I can only help with questions about Halcyon Atlas. For anything else, please try a general search engine or assistant." |

The rules and the document are placed in the system prompt (`src/chatbot.js`), so you can adjust
wording or tone there. Each visitor is limited to 30 messages per 10 minutes to cap API cost.

### Embedding the widget on a page

Every page built with `src/views/layout.js` already includes it. To add it to any other HTML page
served by this server, put these two lines in the page's `<head>`:

```html
<link rel="stylesheet" href="/css/chat-widget.css">
<script src="/js/chat-widget.js" defer></script>
```

Optional attributes on the script tag customise it:
`data-title="Ask us anything"`, `data-greeting="Hi! How can I help?"`, `data-endpoint="/api/chat"`.

## Optional settings

Nothing needs configuring. To override the defaults, set environment variables or add them to a `.env` file
in the project root:

| Variable         | Default     | Purpose                                                   |
|------------------|-------------|-----------------------------------------------------------|
| `PORT`           | `3000`      | HTTP port                                                 |
| `HOST`           | `localhost` | Use `0.0.0.0` to test from phones/tablets on your network |
| `ADMIN_USER`     | `admin`     | Admin username                                            |
| `ADMIN_PASSWORD` | (generated) | Fixed admin password instead of the generated one         |
| `DATA_DIR`       | `./data`    | Where the SQLite file lives                               |
| `GEMINI_API_KEY` | (none)      | Turns the chatbot on (required for chat)                  |
| `GEMINI_MODEL`   | `gemini-3.1-flash-lite` | Gemini model used by the chatbot              |

## Project structure

```
├── server.js                    Express app: routes, enquiry API, admin, startup
├── package.json
├── scripts/
│   └── reset-admin-password.js  npm run reset-admin
├── knowledge/
│   └── knowledge-base.md        Chatbot's only source of truth (paste your FAQ here)
├── src/
│   ├── chatbot.js               System prompt + Gemini API call
│   ├── content.js               Brand details, destinations, packages, image IDs
│   ├── db.js                    SQLite setup, schema, prepared statements
│   ├── security.js              Admin auth, rate limiting, form tokens, headers
│   ├── validate.js              Server-side enquiry validation
│   └── views/
│       ├── layout.js            Document shell, header, footer, logo, helpers
│       ├── pages.js             Home, Destinations, Packages, About, Contact, 404
│       └── admin.js             Enquiry listing and CSV export
├── public/
│   ├── css/styles.css           Design system and all component styles
│   ├── js/boot.js               Sets JS/motion flags before first paint
│   ├── js/main.js               Navigation, filters and all GSAP animation
│   ├── js/contact.js            Inline validation and fetch submission
│   ├── js/chat-widget.js        Chat widget (no API key in the browser)
│   ├── css/chat-widget.css      Chat widget styles
│   └── favicon.svg
└── data/                        Created on first run (SQLite database)
```

## Enquiry data

Table `enquiries`: `id`, `name`, `email`, `phone` (optional), `destination`, `package` (optional),
`travel_from`, `travel_to`, `flexible_dates`, `travellers`, `message`, `ip_hash`, `created_at` (UTC).

## Security and spam protection

- **SQL injection:** every query uses prepared statements with bound parameters, and search terms escape `LIKE` wildcards.
- **XSS:** all output is HTML-escaped, and a strict Content-Security-Policy allows no inline scripts.
- **Validation:** the server checks every field (length, format, allowed destinations, real calendar dates
  in a sensible range, link count). The browser mirrors these checks for instant feedback.
- **Spam:** a hidden honeypot field, an HMAC-signed timing token (rejects forged tokens and submissions
  made in under 3 seconds), a limit of 10 submissions per 15 minutes per client, and silent duplicate suppression.
- **Admin:** HTTP Basic auth with a scrypt-hashed password, constant-time comparison, lockout
  after 10 failed attempts in 15 minutes, `noindex` and `no-store`.
- **CSV export:** cells that start with `= + - @` are neutralised against spreadsheet formula injection.
- **Privacy:** raw IP addresses are never stored, only a salted hash used for spam control.

Basic auth sends credentials with every request. If you deploy beyond your own machine,
serve the site over HTTPS (e.g. behind a reverse proxy).

## Accessibility and responsiveness

Mobile-first layout with breakpoints at 600/640, 768, 1024, 1200 and 1600px, fluid `clamp()` typography,
a full-screen mobile menu (focus trap, Escape to close), touch targets of at least 44px, a skip link, labelled
form fields with `aria-invalid`/`aria-describedby`, and a form that also works without JavaScript.
With reduced motion turned on, every animation is skipped and all content is shown immediately.

## Credits

Photography from [Unsplash](https://unsplash.com) under the Unsplash License.
