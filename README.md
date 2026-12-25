# Adithya K - Portfolio V1.1 ("People systems with a pulse")

**Live:** [adithya-k29.github.io/my-portfolio](https://adithya-k29.github.io/my-portfolio/)
============================================================

What this is
------------
A from-scratch rebuild of the root homepage: bright, warm and conversation-first,
written for C-suite and leadership readers rather than recruiters. It replaces the
earlier dark homepage (kept untouched as index-v1.html) and the dark bento draft.
No frameworks, no build step, no external runtime dependencies.

Preview
-------
Open index.html in a browser. Styles, scripts, fonts, portrait and share image all
work straight from this folder, whether opened from disk (file://) or served by any
static host.

Files
-----
index.html                    The whole page: header + mobile menu, seven sections, footer,
                              inline SVG icon sprite, meta / Open Graph / Twitter tags.
assets/styles.css             Design system, layout, motion, responsive + reduced-motion rules.
                              Both fonts are embedded as data URIs so type survives file://.
assets/app.js                 All behaviour (see below). Vanilla JS in one IIFE.
assets/portrait-cutout.webp   Hero portrait cutout (31 KB) — the only portrait the page loads.
assets/og.jpg                 Social share card, 1200x630 JPEG.
assets/portrait-cutout.png    Lossless cutout (source / fallback, not loaded by the page).
assets/portrait-original.png  Original supplied portrait (source, not loaded by the page).
assets/fonts/bricolage.woff2  Bricolage Grotesque variable (display). Embedded in styles.css.
assets/fonts/manrope.woff2    Manrope variable (body). Embedded in styles.css.
index-v1.html, work.html, systems.html, talent-acquisition.html, writing.html, archive.html
                              Earlier pages, left untouched for reference.
README.txt                    This file.

Design system
-------------
Tokens live in :root at the top of assets/styles.css.
  Canvas cream #F7F0E5 · ink #13251F · coral #FF6A45 / coral-ink #B93A16
  Butter #F7C95C · mint #BDE6D1 · deep teal #0D3B36
  Display: Bricolage Grotesque · Body: Manrope
  Rounded tactile cards and pills, subtle grain, cutout portrait with stickers.
Signature devices:
  - The People Loop (#loop): six interactive stages — Find, Hire, Onboard, Grow, Stay,
    Exit & Learn — set on a rounded track. A coral dot and trail auto-tour the loop and
    then dwell on each stage. The tour pauses while the loop is hovered, keyboard focus
    is inside it, it is off-screen or the tab is hidden; a Pause / Play button controls it.
    Under 700px the ring is replaced by six stage pills while the tour keeps running.
  - Kural (#kural): a small, honest, rule-based guide to the work. About twenty intents
    matched by weighted regular expressions in the browser. No API, no model, no network
    call, no cookie, no storage. Answers and links are rendered with textContent only.
  - Smaller touches: scroll-progress bar, active nav link, native exclusive accordion
    (<details name="cases">), copy-email button with a legacy fallback, live Chennai clock,
    back-to-top, skip link, and a mobile menu that keeps the Close button above the panel.

Behaviour (assets/app.js)
-------------------------
Header scroll state + progress bar · active section nav via IntersectionObserver · mobile
menu (focus trap, Escape, resize close, scroll lock) · scroll reveals · hero pointer tilt ·
case accordion fallback for browsers without <details name> · copy email · Chennai clock and
footer year · Kural · People Loop engine.

Accessibility / progressive enhancement
----------------------------------------
- Without JavaScript every section stays visible and readable, the nav wraps in the header,
  controls that need JS are hidden, Kural shows a note plus an email link, the first Loop
  stage is pre-rendered in index.html, and the <details> accordion still works natively.
- prefers-reduced-motion: reveal, tilt, marquee, rotor, hero entrance, smooth scrolling,
  Loop travel and the auto-tour are disabled (the Loop becomes instant manual stage picks).
- No cookies, no analytics, no trackers, no third-party requests at runtime. Outbound links
  (LinkedIn, GitHub, Procedure blog) only load when clicked.

Editing notes
-------------
- Canonical / Open Graph URLs in <head> point at https://adithya-k29.github.io/my-portfolio/.
  If the site moves to another domain, update canonical, og:url, og:image and twitter:image
  (share image lives at assets/og.jpg). "og:image" must be an absolute URL for most crawlers.
- People Loop copy lives in two places and must match: the pre-rendered stage 01 panel in
  index.html (#loopPanel) and the STAGES array in assets/app.js. Each item: num, name, word,
  pill, title, body, build (two lines), stat, statText, tags (three), tone, optional long.
- Kural answers are the KB array near the top of the Kural module in assets/app.js. Each
  intent: { id, patterns: [[regex, weight], ...], answer: { text, links: [{ label, href,
  external? }] } }. Highest total score wins; below 1.5 the FALLBACK answer is used.
- Breakpoints: 1040px (Loop stacks ring above panel) · 1000px (section heads + story stack)
  · 920px (mobile menu pattern) · 820px · 700px (Loop switches to stage pills) · 420px.
- Fonts: @font-face lines at the top of styles.css hold base64 data URIs. The original woff2
  files remain in assets/fonts/ if you prefer to switch back to
  url("fonts/bricolage.woff2") / url("fonts/manrope.woff2").

QA (headless Chrome, via Playwright)
------------------------------------
Checked at 320-1920px with no console errors, no failed requests and zero horizontal overflow:
  - all six Loop stages, dot anchors + trail, auto-advance, hover / focus / pause / resume,
    wraparound, mobile pills, keyboard operation, reduced-motion start state
  - Kural chips, free-text intents, fallback, busy guard, link markup, and HTML-as-text
  - accordion exclusivity, mobile menu open / Close button hit-test / focus trap / Escape /
    link tap, copy email (Clipboard API + fallback), live clock, reveal-on-scroll,
    hash-jump offset, skip link, active nav, scroll progress, back-to-top
  - served over HTTP: only 4 requests (HTML, CSS, JS, portrait); fonts come from the CSS
  - no-JS and prefers-reduced-motion passes; single h1, unique ids, labelled controls
