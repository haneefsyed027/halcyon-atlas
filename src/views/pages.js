'use strict';
/**
 * Public page templates: Home, Destinations, Packages, About, Contact and 404.
 */
const { brand, images, destinations, regions, packages, destinationChoices } = require('../content');
const { esc, html, image, layout } = require('./layout');

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
const regionLabel = Object.fromEntries(regions.map((r) => [r.key, r.label]));

/* ------------------------------------------------------------------ */
/* Shared partials                                                      */
/* ------------------------------------------------------------------ */

/** Inner-page banner with a parallax background image. */
function pageHero({ eyebrow, title, lede, img, alt }) {
  return html`
  <section class="page-hero" data-page-hero>
    <div class="page-hero-media media" data-page-hero-media>
      ${image(img, alt, { eager: true })}
    </div>
    <div class="page-hero-shade" aria-hidden="true"></div>
    <div class="container page-hero-content" data-page-hero-content>
      <p class="eyebrow eyebrow--light">${esc(eyebrow)}</p>
      <h1 class="display-1">${title}</h1>
      <p class="lede lede--light">${esc(lede)}</p>
    </div>
  </section>`;
}

function packageCard(p) {
  return html`
  <article class="pkg-card" data-tilt data-reveal>
    <a class="pkg-card-link" href="/packages#${esc(p.slug)}">
      <div class="pkg-card-media media">
        ${image(p.image, p.alt, { sizes: '(min-width: 900px) 33vw, (min-width: 600px) 50vw, 100vw', widths: [480, 800, 1200] })}
        <span class="pkg-card-tag">${esc(p.style)}</span>
      </div>
      <div class="pkg-card-body">
        <p class="pkg-card-route">${esc(p.route)}</p>
        <h3 class="pkg-card-title">${esc(p.name)}</h3>
        <p class="pkg-card-meta">
          <span>${p.nights} nights</span>
          <span>From <strong>${gbp.format(p.priceFrom)}</strong> pp</span>
        </p>
      </div>
    </a>
  </article>`;
}

function ctaBand({ title, text, img, alt, button = 'Plan your journey', href = '/contact' }) {
  return html`
  <section class="cta-band" data-cta-band>
    <div class="cta-band-media media" data-parallax-img>${image(img, alt)}</div>
    <div class="cta-band-shade" aria-hidden="true"></div>
    <div class="container cta-band-content" data-reveal>
      <h2 class="display-2">${title}</h2>
      <p class="lede lede--light">${esc(text)}</p>
      <a class="btn btn-gold" href="${esc(href)}">${esc(button)}</a>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Home                                                                 */
/* ------------------------------------------------------------------ */

function homePage() {
  const featured = destinations.slice(0, 7);
  const body = html`
  <section class="hero" data-hero>
    <div class="hero-scene" data-hero-scene aria-hidden="true">
      <div class="hero-layer hero-bg media" data-hero-bg>
        ${image(images.hero.id, images.hero.alt, { eager: true, widths: [800, 1200, 1600, 2200, 2800] })}
      </div>
      <div class="hero-layer hero-glow" data-hero-glow></div>
      <div class="hero-layer hero-mist hero-mist--back" data-hero-mist="0.35"></div>
      <div class="hero-layer hero-mist hero-mist--front" data-hero-mist="0.7"></div>
      <div class="hero-layer hero-shade"></div>
    </div>

    <div class="container hero-content" data-hero-content>
      <p class="eyebrow eyebrow--light" data-hero-item>Private, tailor-made travel</p>
      <h1 class="hero-title" aria-label="Unhurried journeys to extraordinary places.">
        <span class="hero-line" aria-hidden="true"><span data-hero-line>Unhurried journeys</span></span>
        <span class="hero-line" aria-hidden="true"><span data-hero-line>to <em>extraordinary</em></span></span>
        <span class="hero-line" aria-hidden="true"><span data-hero-line>places.</span></span>
      </h1>
      <p class="hero-lede" data-hero-item>
        Journeys designed around you by a single dedicated planner, from the first conversation to the moment you’re home.
      </p>
      <div class="hero-actions" data-hero-item>
        <a class="btn btn-gold" href="/contact">Plan your journey</a>
        <a class="btn btn-ghost" href="/destinations">Explore destinations</a>
      </div>
    </div>

    <a class="hero-scroll" href="#intro" data-hero-item>
      <span>Scroll to explore</span><i aria-hidden="true"></i>
    </a>
  </section>

  <section class="intro section" id="intro">
    <div class="container narrow">
      <p class="eyebrow" data-reveal>The Halcyon way</p>
      <p class="statement" data-words>
        We design private journeys for people who would rather feel a place than tick it off.
        Fewer stops, deeper stays, and every detail handled by one planner who knows your name.
      </p>
    </div>
  </section>

  <section class="showcase" data-showcase aria-labelledby="showcase-title">
    <div class="container showcase-head">
      <div data-reveal>
        <p class="eyebrow">Destinations</p>
        <h2 class="display-2" id="showcase-title">Places we know <em>by heart</em></h2>
      </div>
      <a class="link-arrow" href="/destinations" data-reveal>View all destinations</a>
    </div>
    <div class="showcase-viewport" data-showcase-viewport>
      <ul class="showcase-track" data-showcase-track>
        ${featured.map(
          (d, i) => html`
          <li class="showcase-item">
            <a class="showcase-card" href="/destinations#${esc(d.slug)}" data-showcase-card>
              <div class="showcase-card-media media">
                ${image(d.image, d.alt, { sizes: '(min-width: 900px) 34vw, 80vw', widths: [480, 800, 1200] })}
              </div>
              <div class="showcase-card-shade" aria-hidden="true"></div>
              <div class="showcase-card-body">
                <span class="showcase-card-index">${String(i + 1).padStart(2, '0')}</span>
                <p class="showcase-card-country">${esc(d.country)}</p>
                <h3 class="showcase-card-title">${esc(d.name)}</h3>
                <p class="showcase-card-tagline">${esc(d.tagline)}</p>
              </div>
            </a>
          </li>`
        )}
      </ul>
    </div>
    <div class="container">
      <div class="showcase-progress" aria-hidden="true"><span data-showcase-bar></span></div>
    </div>
  </section>

  <section class="approach section" aria-labelledby="approach-title">
    <div class="container approach-grid">
      <div class="approach-collage" data-collage aria-hidden="true">
        <div class="collage-img collage-img--a media" data-depth="0.6">${image(images.planning.id, images.planning.alt, { sizes: '(min-width: 900px) 30vw, 60vw', widths: [480, 800, 1200] })}</div>
        <div class="collage-img collage-img--b media" data-depth="1.2">${image(images.lakeBoat.id, images.lakeBoat.alt, { sizes: '(min-width: 900px) 26vw, 50vw', widths: [480, 800, 1200] })}</div>
        <div class="collage-img collage-img--c media" data-depth="1.8">${image(images.resort.id, images.resort.alt, { sizes: '(min-width: 900px) 20vw, 40vw', widths: [480, 800] })}</div>
      </div>
      <div class="approach-copy">
        <p class="eyebrow" data-reveal>How we plan</p>
        <h2 class="display-2" id="approach-title" data-reveal>Crafted in <em>four</em> quiet movements</h2>
        <ol class="steps">
          <li class="step" data-reveal>
            <span class="step-num">01</span>
            <div><h3>Conversation</h3><p>A relaxed call with your planner about how you like to travel, what you want to feel, and what you would rather avoid.</p></div>
          </li>
          <li class="step" data-reveal>
            <span class="step-num">02</span>
            <div><h3>Design</h3><p>Within 48 hours you receive a first itinerary: hand-picked stays, private guides and the moments that make a trip yours.</p></div>
          </li>
          <li class="step" data-reveal>
            <span class="step-num">03</span>
            <div><h3>Refine</h3><p>We adjust every detail together until it feels exactly right, with transparent pricing and no booking fees.</p></div>
          </li>
          <li class="step" data-reveal>
            <span class="step-num">04</span>
            <div><h3>Travel</h3><p>You go. We stay a message away, day or night, quietly handling anything that changes along the way.</p></div>
          </li>
        </ol>
      </div>
    </div>
  </section>

  <section class="section packages-teaser" aria-labelledby="pkg-title">
    <div class="container">
      <div class="section-head">
        <div data-reveal>
          <p class="eyebrow">Signature journeys</p>
          <h2 class="display-2" id="pkg-title">Itineraries to <em>begin</em> with</h2>
        </div>
        <p class="section-head-text" data-reveal>Each is a starting point, never a fixed tour. We reshape every one around your dates, pace and party.</p>
      </div>
      <div class="pkg-grid">${packages.slice(0, 3).map(packageCard)}</div>
      <div class="center-row" data-reveal><a class="btn btn-outline" href="/packages">See all signature journeys</a></div>
    </div>
  </section>

  <section class="promise section" aria-label="Our promise">
    <div class="container promise-grid" data-promise>
      <div class="promise-item" data-flip><span class="promise-figure">1</span><p>Dedicated planner, from first call to homecoming</p></div>
      <div class="promise-item" data-flip><span class="promise-figure">24/7</span><p>On-trip support from people, not a call centre</p></div>
      <div class="promise-item" data-flip><span class="promise-figure">48h</span><p>To receive your first tailor-made itinerary</p></div>
      <div class="promise-item" data-flip><span class="promise-figure">£0</span><p>Booking fees. You pay for the journey, nothing more</p></div>
    </div>
  </section>

  ${ctaBand({
    title: 'Let’s draw your <em>next horizon</em>',
    text: 'Tell us where you are dreaming of, or simply how you want to feel. We will take it from there.',
    img: images.balloons.id,
    alt: images.balloons.alt,
  })}`;

  return layout({
    title: '',
    description: `${brand.name} designs private, tailor-made journeys to the world’s most extraordinary places, planned by one dedicated expert.`,
    page: 'home',
    body,
  });
}

/* ------------------------------------------------------------------ */
/* Destinations                                                         */
/* ------------------------------------------------------------------ */

function destinationsPage() {
  const body = html`
  ${pageHero({
    eyebrow: 'Destinations',
    title: 'Where the world <em>slows down</em>',
    lede: 'Nine places we return to again and again, each one known through years of friendships with local guides, hosts and makers.',
    img: images.lakeBoat.id,
    alt: images.lakeBoat.alt,
  })}

  <section class="section">
    <div class="container">
      <div class="filter-bar" role="group" aria-label="Filter destinations by region" data-filter>
        ${regions.map(
          (r, i) => html`<button class="chip" type="button" data-filter-value="${r.key}" aria-pressed="${i === 0}">${esc(r.label)}</button>`
        )}
      </div>
      <p class="sr-only" aria-live="polite" data-filter-status></p>

      <div class="dest-grid" data-dest-grid>
        ${destinations.map(
          (d) => html`
          <article class="dest-card" id="${esc(d.slug)}" data-region="${esc(d.region)}" data-reveal data-tilt>
            <div class="dest-card-media media">
              ${image(d.image, d.alt, { sizes: '(min-width: 1200px) 33vw, (min-width: 700px) 50vw, 100vw', widths: [480, 800, 1200] })}
              <span class="dest-card-region">${esc(regionLabel[d.region])}</span>
            </div>
            <div class="dest-card-body">
              <p class="dest-card-country">${esc(d.country)}</p>
              <h2 class="dest-card-title">${esc(d.name)}</h2>
              <p class="dest-card-tagline">${esc(d.tagline)}</p>
              <p class="dest-card-desc">${esc(d.description)}</p>
              <dl class="dest-card-meta">
                <div><dt>Best time</dt><dd>${esc(d.bestTime)}</dd></div>
                <div><dt>Ideal for</dt><dd>${esc(d.idealFor)}</dd></div>
              </dl>
              <a class="link-arrow" href="/contact?destination=${encodeURIComponent(d.slug)}">Plan this journey<span class="sr-only"> to ${esc(d.name)}</span></a>
            </div>
          </article>`
        )}
      </div>
    </div>
  </section>

  ${ctaBand({
    title: 'Somewhere <em>not</em> on this list?',
    text: 'Our planners travel widely. If you can dream it, we can very likely arrange it beautifully.',
    img: images.tanahLot.id,
    alt: images.tanahLot.alt,
    button: 'Tell us your idea',
    href: '/contact?destination=elsewhere',
  })}`;

  return layout({
    title: 'Destinations',
    description: 'Explore the destinations Halcyon Atlas knows best, from Santorini and Kyoto to the Serengeti and the Dolomites.',
    page: 'destinations',
    body,
  });
}

/* ------------------------------------------------------------------ */
/* Packages                                                             */
/* ------------------------------------------------------------------ */

function packagesPage() {
  const body = html`
  ${pageHero({
    eyebrow: 'Signature journeys',
    title: 'Itineraries with <em>room to breathe</em>',
    lede: 'Six journeys our planners love to design. Use one as it is, or as the first sketch of something entirely your own.',
    img: images.resort.id,
    alt: images.resort.alt,
  })}

  <section class="section pkg-list">
    <div class="container">
      ${packages.map(
        (p, i) => html`
        <article class="pkg-row${i % 2 ? ' pkg-row--flip' : ''}" id="${esc(p.slug)}">
          <div class="pkg-row-media media" data-reveal-media>
            <div class="pkg-row-img" data-parallax-img>${image(p.image, p.alt, { sizes: '(min-width: 900px) 55vw, 100vw' })}</div>
          </div>
          <div class="pkg-row-body" data-reveal>
            <p class="pkg-row-kicker"><span>${esc(p.style)}</span><span>${p.nights} nights</span></p>
            <h2 class="display-3">${esc(p.name)}</h2>
            <p class="pkg-row-route">${esc(p.route)}</p>
            <p class="pkg-row-summary">${esc(p.summary)}</p>
            <ul class="pkg-row-highlights">${p.highlights.map((h) => `<li>${esc(h)}</li>`)}</ul>
            <div class="pkg-row-foot">
              <p class="pkg-row-price">From <strong>${gbp.format(p.priceFrom)}</strong><span> per person</span></p>
              <a class="btn btn-ink" href="/contact?package=${encodeURIComponent(p.slug)}&amp;destination=${encodeURIComponent(p.destination)}">Enquire<span class="sr-only"> about ${esc(p.name)}</span></a>
            </div>
          </div>
        </article>`
      )}
      <p class="fine-print" data-reveal>Prices are per person based on two sharing, including accommodation, private transfers, guiding and the experiences listed. International flights are quoted separately.</p>
    </div>
  </section>

  ${ctaBand({
    title: 'Prefer a <em>blank page</em>?',
    text: 'Most of our journeys are designed from scratch. Share a few ideas and your planner will sketch something just for you.',
    img: images.road.id,
    alt: images.road.alt,
    button: 'Design a bespoke journey',
  })}`;

  return layout({
    title: 'Packages',
    description: 'Signature tailor-made journeys by Halcyon Atlas: Cycladic island hopping, Japan by bullet train, Maldives retreats, safaris and more.',
    page: 'packages',
    body,
  });
}

/* ------------------------------------------------------------------ */
/* About                                                                */
/* ------------------------------------------------------------------ */

function aboutPage() {
  const values = [
    ['Slow by design', 'We build in breathing room: longer stays, later starts, and afternoons left wonderfully unplanned.'],
    ['Known, not booked', 'Every hotel, guide and driver we recommend is someone we have met, stayed with or travelled beside.'],
    ['A lighter footprint', 'We favour locally owned stays, rail over short flights, and partners who invest in their communities.'],
    ['Always reachable', 'While you travel, a real person who knows your trip is a message away, whatever the hour.'],
  ];

  const body = html`
  ${pageHero({
    eyebrow: 'About us',
    title: 'Travel, <em>thoughtfully</em> made',
    lede: `${brand.name} is a small team of planners who believe the best journeys are personal, unhurried and quietly flawless.`,
    img: images.traveller.id,
    alt: images.traveller.alt,
  })}

  <section class="section story">
    <div class="container story-grid">
      <div class="story-copy">
        <p class="eyebrow" data-reveal>Our story</p>
        <h2 class="display-2" data-reveal>Born from a love of <em>lingering</em></h2>
        <p data-reveal>Halcyon Atlas began with a simple frustration: travel had become a checklist. Too many flights, too many hotels, too little time to actually be somewhere.</p>
        <p data-reveal>So we set out to plan journeys the way we like to travel ourselves: fewer places, explored more deeply, with local people who open doors that guidebooks never mention.</p>
        <p data-reveal>Today our planners design every trip by hand from our studio in ${esc(brand.address)}. There are no call centres and no off-the-shelf tours, just one person who knows your journey inside out.</p>
      </div>
      <div class="story-media" data-collage aria-hidden="true">
        <div class="story-img story-img--a media" data-depth="0.5">${image(images.planning.id, images.planning.alt, { sizes: '(min-width: 900px) 40vw, 90vw', widths: [480, 800, 1200] })}</div>
        <div class="story-img story-img--b media" data-depth="1.4">${image(images.road.id, images.road.alt, { sizes: '(min-width: 900px) 22vw, 45vw', widths: [480, 800] })}</div>
      </div>
    </div>
  </section>

  <section class="section values" aria-labelledby="values-title">
    <div class="container">
      <div class="section-head">
        <div data-reveal>
          <p class="eyebrow">What we believe</p>
          <h2 class="display-2" id="values-title">Four promises we <em>keep</em></h2>
        </div>
      </div>
      <div class="values-grid">
        ${values.map(
          ([title, text], i) => html`
          <div class="value-card" data-flip>
            <span class="value-num">${String(i + 1).padStart(2, '0')}</span>
            <h3>${esc(title)}</h3>
            <p>${esc(text)}</p>
          </div>`
        )}
      </div>
    </div>
  </section>

  <section class="manifesto" data-manifesto>
    <div class="manifesto-media media" data-parallax-img>${image(images.tanahLot.id, images.tanahLot.alt)}</div>
    <div class="manifesto-shade" aria-hidden="true"></div>
    <div class="container narrow">
      <p class="manifesto-text" data-words>
        “The point of travel is not to see everything. It is to come home a little different from the person who left.”
      </p>
      <p class="manifesto-sign">The Halcyon Atlas team</p>
    </div>
  </section>

  ${ctaBand({
    title: 'Meet your <em>planner</em>',
    text: 'Every journey begins with a conversation. Tell us a little about yourself and we will be in touch within one working day.',
    img: images.lakeBoat.id,
    alt: images.lakeBoat.alt,
    button: 'Start the conversation',
  })}`;

  return layout({
    title: 'About',
    description: 'Meet Halcyon Atlas: a small team of travel planners designing personal, unhurried, tailor-made journeys.',
    page: 'about',
    body,
  });
}

/* ------------------------------------------------------------------ */
/* Contact                                                              */
/* ------------------------------------------------------------------ */

function field({ id, label, errors, hint, optional, children }) {
  const err = errors[id];
  return html`
  <div class="field${err ? ' has-error' : ''}" data-field="${id}">
    <label class="field-label" for="${id}">${esc(label)}${optional ? ' <span class="field-optional">(optional)</span>' : ''}</label>
    ${children}
    ${hint ? `<p class="field-hint" id="hint-${id}">${esc(hint)}</p>` : ''}
    <p class="field-error" id="err-${id}" ${err ? '' : 'hidden'}>${esc(err || '')}</p>
  </div>`;
}

/** Common accessibility attributes for an input. */
function a11y(id, errors, hint) {
  const describedBy = [hint ? `hint-${id}` : '', `err-${id}`].filter(Boolean).join(' ');
  return `aria-describedby="${describedBy}"${errors[id] ? ' aria-invalid="true"' : ''}`;
}

/**
 * Contact page with the enquiry form. Server-rendered so it works without
 * JavaScript; contact.js upgrades it to an inline (fetch) submission.
 */
function contactPage({ values = {}, errors = {}, sent = false, token, today }) {
  const v = (k) => esc(values[k] ?? '');
  const formError = errors._form;

  const form = sent
    ? html`
    <div class="form-success" role="status" tabindex="-1" data-success>
      <svg class="success-mark" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
      <h2 class="display-3">Thank you. Your journey has begun.</h2>
      <p>Your enquiry is safely with us. A planner will reply within one working day, usually much sooner.</p>
      <a class="btn btn-outline" href="/destinations">Keep exploring</a>
    </div>`
    : html`
    <form class="enquiry-form" method="post" action="/api/enquiries" novalidate data-enquiry-form>
      <div class="form-alert" role="alert" ${formError ? '' : 'hidden'} data-form-alert>${esc(formError || '')}</div>

      <div class="form-grid">
        ${field({ id: 'name', label: 'Full name', errors, children: `<input class="input" id="name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="80" value="${v('name')}" ${a11y('name', errors)}>` })}
        ${field({ id: 'email', label: 'Email', errors, children: `<input class="input" id="email" name="email" type="email" autocomplete="email" required maxlength="254" value="${v('email')}" ${a11y('email', errors)}>` })}
        ${field({ id: 'phone', label: 'Phone', optional: true, errors, children: `<input class="input" id="phone" name="phone" type="tel" autocomplete="tel" maxlength="24" value="${v('phone')}" ${a11y('phone', errors)}>` })}
        ${field({ id: 'travellers', label: 'Travellers', errors, children: `<input class="input" id="travellers" name="travellers" type="number" inputmode="numeric" min="1" max="20" required value="${esc(values.travellers ?? 2)}" ${a11y('travellers', errors)}>` })}

        ${field({
          id: 'destination',
          label: 'Destination of interest',
          errors,
          children: html`<div class="select-wrap"><select class="input" id="destination" name="destination" required ${a11y('destination', errors)}>
            <option value="" ${values.destination ? '' : 'selected'} disabled>Choose a destination</option>
            ${destinationChoices.map(
              (d) => `<option value="${esc(d.slug)}"${values.destination === d.slug ? ' selected' : ''}>${esc(d.name)}</option>`
            )}
          </select></div>`,
        })}
        ${field({
          id: 'package',
          label: 'Signature journey',
          optional: true,
          errors,
          children: html`<div class="select-wrap"><select class="input" id="package" name="package" ${a11y('package', errors)}>
            <option value="">None — fully bespoke</option>
            ${packages.map(
              (p) => `<option value="${esc(p.slug)}"${values.package === p.slug ? ' selected' : ''}>${esc(p.name)} (${p.nights} nights)</option>`
            )}
          </select></div>`,
        })}

        ${field({ id: 'travelFrom', label: 'Departure date', errors, children: `<input class="input" id="travelFrom" name="travelFrom" type="date" required min="${esc(today)}" value="${v('travelFrom')}" ${a11y('travelFrom', errors)}>` })}
        ${field({ id: 'travelTo', label: 'Return date', errors, children: `<input class="input" id="travelTo" name="travelTo" type="date" required min="${esc(today)}" value="${v('travelTo')}" ${a11y('travelTo', errors)}>` })}

        <div class="field field--full field--check">
          <label class="check">
            <input type="checkbox" name="flexibleDates" value="1"${values.flexibleDates ? ' checked' : ''}>
            <span class="check-box" aria-hidden="true"></span>
            <span>My dates are flexible</span>
          </label>
        </div>

        <div class="field--full">
        ${field({
          id: 'message',
          label: 'Tell us about your journey',
          hint: 'Who is travelling, what you love, and anything you would rather avoid.',
          errors,
          children: `<textarea class="input" id="message" name="message" rows="6" required minlength="10" maxlength="2000" ${a11y('message', errors, true)}>${v('message')}</textarea>`,
        })}
        </div>

        <!-- Honeypot: invisible to people, tempting to bots. -->
        <div class="hp" aria-hidden="true">
          <label for="website">Leave this field empty</label>
          <input id="website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>
        <input type="hidden" name="token" value="${esc(token)}">
      </div>

      <div class="form-foot">
        <p class="form-privacy">We use your details only to plan your journey. No mailing lists, ever.</p>
        <button class="btn btn-gold btn-submit" type="submit" data-submit>
          <span class="btn-label">Send enquiry</span>
          <span class="btn-spinner" aria-hidden="true"></span>
        </button>
      </div>
    </form>`;

  const body = html`
  ${pageHero({
    eyebrow: 'Contact',
    title: 'Begin your <em>journey</em>',
    lede: 'Share a few details and a planner will reply within one working day with ideas made just for you.',
    img: images.road.id,
    alt: images.road.alt,
  })}

  <section class="section contact">
    <div class="container contact-grid">
      <div class="contact-form-card" data-reveal>
        ${form}
        <template data-success-template>
          <div class="form-success" role="status" tabindex="-1" data-success>
            <svg class="success-mark" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
            <h2 class="display-3">Thank you. Your journey has begun.</h2>
            <p>Your enquiry is safely with us. A planner will reply within one working day, usually much sooner.</p>
            <a class="btn btn-outline" href="/destinations">Keep exploring</a>
          </div>
        </template>
      </div>

      <aside class="contact-aside">
        <div class="contact-aside-block" data-reveal>
          <h2 class="display-3">Prefer to talk?</h2>
          <ul class="contact-list">
            <li><span>Call</span><a href="tel:${esc(brand.phoneHref)}">${esc(brand.phone)}</a></li>
            <li><span>Email</span><a href="mailto:${esc(brand.email)}">${esc(brand.email)}</a></li>
            <li><span>Studio</span>${esc(brand.address)}</li>
            <li><span>Hours</span>${esc(brand.hours)}</li>
          </ul>
        </div>
        <div class="contact-aside-block" data-reveal>
          <h3 class="aside-heading">What happens next</h3>
          <ol class="next-steps">
            <li>Your planner reads your note and replies within one working day.</li>
            <li>We arrange a relaxed call at a time that suits you.</li>
            <li>Within 48 hours of that call, your first itinerary arrives.</li>
          </ol>
        </div>
      </aside>
    </div>
  </section>`;

  return layout({
    title: 'Contact',
    description: 'Start planning a tailor-made journey with Halcyon Atlas. Tell us where you would like to go and a planner will be in touch.',
    page: 'contact',
    body,
    scripts: ['/js/contact.js'],
  });
}

/* ------------------------------------------------------------------ */
/* 404                                                                  */
/* ------------------------------------------------------------------ */

function notFoundPage() {
  const body = html`
  ${pageHero({
    eyebrow: 'Page not found',
    title: 'Off the <em>map</em>',
    lede: 'The page you were looking for has wandered somewhere we cannot follow. Let us guide you back.',
    img: images.road.id,
    alt: images.road.alt,
  })}
  <section class="section">
    <div class="container center-row">
      <a class="btn btn-ink" href="/">Return home</a>
      <a class="btn btn-outline" href="/destinations">Browse destinations</a>
    </div>
  </section>`;
  return layout({ title: 'Page not found', description: 'This page could not be found.', page: 'notfound', body });
}

module.exports = { homePage, destinationsPage, packagesPage, aboutPage, contactPage, notFoundPage };
