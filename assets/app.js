/* ==========================================================================
   Adithya K — V1.1 "People systems with a pulse"
   Dependency-free interactions. No network calls, no storage, no tracking.
   1. Header state + scroll progress      5. Copy email + live Chennai clock
   2. Active nav link                     6. Kural — local rule-based guide
   3. Mobile menu                         7. The People Loop tour
   4. Reveal on scroll + hero pointer tilt  (case accordion helper in between)
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var prefersReduced = !!reduceQ.matches;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function safe(name, fn) {
    try { fn(); }
    catch (err) {
      if (window.console && window.console.error) window.console.error('[V1.1] ' + name + ' failed:', err);
    }
  }

  /* ------------------------------------------------------- Header + progress */
  safe('header', function () {
    var header = $('#siteHeader');
    var bar = $('#scrollProgress');
    if (!header) return;
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      header.classList.toggle('is-scrolled', y > 12);
      if (bar) {
        var max = root.scrollHeight - window.innerHeight;
        var p = max > 0 ? clamp(y / max, 0, 1) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
    }
    function request() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  });

  /* ------------------------------------------------------- Active nav link */
  safe('nav', function () {
    var links = $$('.nav-desktop a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var watched = ['story', 'loop', 'work', 'experience', 'voices', 'ai', 'talk'];
    var visible = {};
    function refresh() {
      var current = null;
      for (var i = 0; i < watched.length; i++) {
        if (visible[watched[i]]) { current = watched[i]; break; }
      }
      links.forEach(function (a) {
        if (current && a === map[current]) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      refresh();
    }, { rootMargin: '-38% 0px -55% 0px', threshold: 0 });
    watched.forEach(function (id) { var el = doc.getElementById(id); if (el) io.observe(el); });
  });

  /* ------------------------------------------------------------ Mobile menu */
  safe('menu', function () {
    var btn = $('#menuBtn');
    var menu = $('#mobileMenu');
    var scrim = $('#menuScrim');
    if (!btn || !menu || !scrim) return;
    var label = $('.menu-label', btn);
    var menuLinks = $$('a', menu);
    function isOpen() { return btn.getAttribute('aria-expanded') === 'true'; }
    function setOpen(open, returnFocus) {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (label) label.textContent = open ? 'Close' : 'Menu';
      menu.hidden = !open;
      scrim.hidden = !open;
      root.classList.toggle('menu-open', open);
      if (open && menuLinks.length) menuLinks[0].focus();
      else if (!open && returnFocus) btn.focus();
    }
    btn.addEventListener('click', function () { setOpen(!isOpen(), false); });
    scrim.addEventListener('click', function () { setOpen(false, true); });
    menuLinks.forEach(function (a) { a.addEventListener('click', function () { setOpen(false, false); }); });
    doc.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { setOpen(false, true); return; }
      if (e.key !== 'Tab') return;
      // keep keyboard focus inside the open menu (button + links)
      var order = [btn].concat(menuLinks);
      var first = order[0], last = order[order.length - 1];
      var active = doc.activeElement;
      if (e.shiftKey && (active === first || !menu.contains(active) && active !== btn)) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault(); first.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 920 && isOpen()) setOpen(false, false);
    });
  });

  /* ---------------------------------------------------------------- Reveal */
  safe('reveal', function () {
    var items = $$('[data-reveal]');
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || prefersReduced) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
    // Anything already above the viewport (e.g. after a hash jump) should not stay hidden
    window.addEventListener('load', function () {
      items.forEach(function (el) {
        if (el.getBoundingClientRect().bottom < 0) el.classList.add('is-in');
      });
    });
  });

  /* ------------------------------------------------------------- Hero tilt */
  safe('tilt', function () {
    var art = $('#heroArt');
    var tilt = $('#heroTilt');
    if (!art || !tilt) return;
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !fine) return;
    // The entrance animation uses fill-mode: both, which would override inline transforms.
    function release() { tilt.style.animation = 'none'; }
    tilt.addEventListener('animationend', function (e) { if (e.animationName === 'heroPop') release(); });
    window.setTimeout(release, 1500);

    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function tick() {
      cx += (tx - cx) * 0.11;
      cy += (ty - cy) * 0.11;
      tilt.style.transform = 'rotateX(' + (-cy * 5.5).toFixed(2) + 'deg) rotateY(' + (cx * 6.5).toFixed(2) + 'deg)';
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) raf = window.requestAnimationFrame(tick);
      else { raf = null; tilt.style.transform = 'rotateX(' + (-ty * 5.5).toFixed(2) + 'deg) rotateY(' + (tx * 6.5).toFixed(2) + 'deg)'; }
    }
    function kick() { if (!raf) raf = window.requestAnimationFrame(tick); }
    art.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || reduceQ.matches) return;
      var r = art.getBoundingClientRect();
      tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      ty = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
      tilt.style.transition = 'none';
      kick();
    });
    art.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'touch') return;
      tx = 0; ty = 0;
      tilt.style.transition = 'transform .55s cubic-bezier(.22,1,.36,1)';
      kick();
    });
  });

  /* ------------------------------------------------- Case accordion helper */
  safe('cases', function () {
    var cases = $$('.case');
    if (!cases.length) return;
    // Browsers that know name="cases" already enforce one-open-at-a-time; this covers older ones.
    cases.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        cases.forEach(function (other) { if (other !== d && other.open) other.open = false; });
      });
    });
  });

  /* -------------------------------------------------------- Copy email */
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('Copy failed'));
    });
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      try {
        return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
      } catch (err) { return legacyCopy(text); }
    }
    return legacyCopy(text);
  }
  safe('copy', function () {
    var btn = $('#copyEmail');
    if (!btn) return;
    var label = $('#copyEmailLabel');
    var iconUse = $('#copyIconUse');
    var status = $('#copyStatus');
    var email = btn.getAttribute('data-email') || 'adithyak29@gmail.com';
    var timer = null;
    function show(ok) {
      if (status) status.textContent = ok ? 'Copied to clipboard: ' + email : 'Couldn\u2019t copy automatically. The address is ' + email;
      if (label) label.textContent = ok ? 'Copied' : 'Copy email';
      if (iconUse) iconUse.setAttribute('href', ok ? '#i-check' : '#i-copy');
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        if (label) label.textContent = 'Copy email';
        if (iconUse) iconUse.setAttribute('href', '#i-copy');
      }, 2600);
    }
    btn.addEventListener('click', function () {
      copyText(email).then(function () { show(true); }, function () { show(false); });
    });
  });

  /* -------------------------------------------- Live Chennai clock + year */
  safe('clock', function () {
    var el = $('#chennaiTime');
    var yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    if (!el) return;
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
    } catch (err) { return; }
    function paint() {
      try {
        var parts = fmt.formatToParts(new Date());
        var h = '', m = '', dp = '';
        parts.forEach(function (p) {
          if (p.type === 'hour') h = p.value;
          else if (p.type === 'minute') m = p.value;
          else if (p.type === 'dayPeriod') dp = p.value.toLowerCase();
        });
        h = String(parseInt(h, 10) || h);
        if (h && m) el.textContent = h + ':' + m + ' ' + dp;
      } catch (err) { /* keep placeholder */ }
    }
    paint();
    window.setInterval(paint, 15000);
  });

  /* ==========================================================================
     Kural — a small, honest, rule-based guide to Adithya's work.
     No API, no model, no network requests, no storage. Questions are matched
     locally against the intents below. Every node is rendered with textContent.
     ========================================================================== */
  safe('kural', function () {
    var KB = [];

    KB.push({
      id: "role",
      patterns: [
        [/\bwhat\s+(does|do)\s+(adithya|he|you)\s+(actually\s+)?do\b/i, 6],
        [/\bwhat\s+(is|'s)\s+(his|your|adithya'?s?)\s+(role|job|work)\b/i, 6],
        [/\b(tell\s+me\s+about\s+(his|adithya'?s?|your)\s+(work|role|job)|(what|which)\s+(does|do)\s+(adithya|he|you)\s+lead)\b/i, 6],
        [/\b(his|your|adithya'?s?)\s+(work|role|job)\b/i, 3],
        [/\b(role|remit|responsibilit(y|ies)|day[- ]to[- ]day|day\s+job)\b/i, 2.2],
        [/\b(lead|leads|leading|head\s+of)\s+(people|the\s+people|talent|ta)\b/i, 4],
        [/\b(people\s+ops|people\s+operations|talent\s+acquisition|employer\s+brand(ing)?|employee\s+experience)\b/i, 1.8]
      ],
      answer: {
        text: "Adithya is Lead, People at Procedure, an AI engineering company in Chennai. He leads talent acquisition, People Operations, employer branding and employee experience: hiring, onboarding, the systems and data behind them, and how AI fits into the hiring stack. He joined Procedure in June 2025 to hire, and has led the People function since June 2026, working closely with the founders.",
        links: [
          { label: "Walk the People Loop", href: "#loop" },
          { label: "Work that stuck", href: "#work" }
        ]
      }
    });

    KB.push({
      id: "career",
      patterns: [
        [/\b(who\s+is\s+(he|adithya|adithya\s+k)|tell\s+me\s+about\s+(him|adithya)|introduce\s+(him|adithya|himself)|about\s+adithya)\b/i, 5],
        [/\b(career|background|journey|story|path|work\s+history|employment\s+history|job\s+history|career\s+history|life\s+story)\b/i, 4],
        [/\b(how\s+did\s+(he|adithya)\s+(get|start|begin|become)|his\s+story|how\s+did\s+he\s+get\s+here)\b/i, 5],
        [/\b(where\s+has\s+(he|adithya)\s+worked|companies\s+(has\s+he|did\s+he)\s+work|which\s+companies|previous\s+(companies|employers?|jobs?)|past\s+(companies|roles?))\b/i, 5],
        [/\b(hcl|terralogic|multicoreware|procedure)\b/i, 2],
        [/\b(experience|worked\s+at|worked\s+for|working\s+since|years\s+of\s+experience|employment)\b/i, 2.5]
      ],
      answer: {
        text: "Adithya never planned to be a recruiter. He started in 2021 hiring for HCL's Salesforce practice while finishing a Political Science degree, then moved through Terralogic and MulticoreWare into deep-tech hiring. He joined Procedure in June 2025 to hire, and since June 2026 he has led People there. The through-line: he keeps asking what each step is for, then fixes what isn't working.",
        links: [
          { label: "His story", href: "#story" },
          { label: "The road here", href: "#experience" }
        ]
      }
    });

    KB.push({
      id: "loop",
      patterns: [
        [/\bpeople\s+loop\b/i, 6],
        [/\bhow\s+does\s+(the\s+)?loop\s+work\b/i, 6],
        [/\bthe\s+loop\b/i, 4],
        [/\bloop\b/i, 3],
        [/\b(funnel|employee\s+life\s*cycle|candidate\s+journey)\b/i, 3.5],
        [/\b(find\s*,?\s*hire\s*,?\s*onboard|onboard\s*,?\s*grow\s*,?\s*stay|grow\s*,?\s*stay\s*,?\s*exit)\b/i, 6],
        [/\b(stages?|stops?)\b/i, 1.5]
      ],
      answer: {
        text: "The People Loop is how Adithya thinks about the employee lifecycle: Find, Hire, Onboard, Grow, Stay, and Exit & Learn. Most teams treat the offer as the finish line; he treats exit as input for the next search. You can walk all six stages on this page. Each one comes with what he builds and a real proof point.",
        links: [
          { label: "Walk the People Loop", href: "#loop" }
        ]
      }
    });

    KB.push({
      id: "proof",
      patterns: [
        [/\b(shipped|ship|launched|delivered|achieved|accomplished|implemented)\b/i, 4],
        [/\b(proof|receipts?|results?|outcomes?|wins?|achievements?|track\s+record|impact|metrics|numbers)\b/i, 3],
        [/\bwhat\s+(has|did)\s+(he|adithya|you)\s+(done|built|build|shipped|achieve|achieved|deliver|delivered|close|closed|implement)\b/i, 6],
        [/\b(biggest|best|top|key|notable|major)\s+(win|wins|achievement|achievements|impact|result|results|accomplishment)\b/i, 5],
        [/\b(15|20|90|150|500)\s*%?\b/i, 1]
      ],
      answer: {
        text: "A few receipts. At Procedure: hired the first external leader in nine years (Head of Sales & Growth), built the first structured designation framework for non-engineering teams, and implemented Keka Hire ATS from scratch. He also contributed to the Best Place to Work certification, after which applications rose 15–20%. Earlier: 150+ hires at HCL with 100% closure ahead of schedule, 30+ priority roles closed in six months at Terralogic with time-to-hire down 20%, and 500+ graduates hired and onboarded in 12 months at HCL.",
        links: [
          { label: "Open the case files", href: "#work" }
        ]
      }
    });

    KB.push({
      id: "ai",
      patterns: [
        [/\bai\s+(in|for|at|and)\s+(hiring|recruit\w*|work|screening|interview\w*|people|the\s+workplace)\b/i, 6],
        [/\bai\s+(hiring|recruiting|screening|interviews?|tools?|platforms?|usage|use)\b/i, 5],
        [/\b(how\s+does\s+he\s+use|does\s+he\s+use|do\s+you\s+use|how\s+do\s+you\s+use)\s+(ai|chatgpt|claude|gemini|perplexity|grok)\b/i, 6],
        [/\b(use|uses|using|used|leverage|leveraging|apply|applies)\s+(of\s+)?(ai|chatgpt|claude|gemini|llm)\b/i, 5],
        [/\b(chatgpt|claude|gemini|perplexity|grok|llm|gen(erative)?\s*ai|artificial\s+intelligence|interview\s+platforms?|ai\s+interviewing|ai\s+screening)\b/i, 3],
        [/\b(ai|automation|automate|automates)\b/i, 1.5]
      ],
      answer: {
        text: "Daily, with rules. He uses ChatGPT, Claude, Gemini, Perplexity and Grok for thinking, planning, workflows and content, and he evaluated seven AI interviewing and screening platforms for Procedure's hiring stack. His line: AI can draft, sort, summarise and challenge. Hiring, rejecting, promoting and paying people stay human decisions, with a name attached.",
        links: [
          { label: "AI at work, with manners", href: "#ai" }
        ]
      }
    });

    KB.push({
      id: "privacy",
      patterns: [
        [/\b(dpdp|data\s+protection|data\s+privacy|privacy|candidate\s+data|personal\s+data|data\s+goes|where\s+(does\s+)?(the\s+)?data\s+go)\b/i, 5],
        [/\b(consent|ethics?|ethical|bias|biased|regulation|compliance|confidential\w*)\b/i, 2.5],
        [/\b(invasive|surveillance|track(ing)?\s+candidates|deepfake|watermark)\b/i, 3]
      ],
      answer: {
        text: "Before a tool touches a candidate's details, he asks where the data goes, who can see it and what India's DPDP Act expects. Convenience is not consent. That is why his AI evaluation work comes with data-privacy questions attached, not a blank cheque.",
        links: [
          { label: "How he uses AI in hiring", href: "#ai" }
        ]
      }
    });

    KB.push({
      id: "workshop",
      patterns: [
        [/\b(workshop|in\s+progress|working\s+on|wip|roadmap|upcoming|on\s+the\s+horizon)\b/i, 5],
        [/\b(stay\s+intelligence|exit\s+intelligence|playbook|first[- ]90[- ]days?|90[- ]days?|role[- ]intake|sourcing\s+templates?|templates?)\b/i, 5],
        [/\b(what('s| is)\s+(next|coming|he\s+building|he\s+working\s+on)|current\s+projects?|next\s+projects?|what\s+is\s+he\s+building)\b/i, 5],
        [/\bphase\s*(1|one)\b/i, 3]
      ],
      answer: {
        text: "In the workshop at Procedure: Stay Intelligence (listening and risk signals designed to surface earlier), an employee guide for the first 90 days, phase one of the Procedure Playbook, and AI role-intake and sourcing templates. Already live: the Exit Intelligence survey pipeline, which looks at early-tenure exits, manager risk and regretted loss.",
        links: [
          { label: "The short version", href: "#story" }
        ]
      }
    });

    KB.push({
      id: "status",
      patterns: [
        [/\b(looking|searching|open)\s+(for|to)\s+(a\s+|new\s+|other\s+|any\s+)?(new\s+|other\s+)?(role|job|work|opportunit\w*|offers?|positions?)\b/i, 6],
        [/\b(job\s*search\w*|job\s*hunt\w*|open\s+to\s+work|#opentowork|available\s+for\s+(a\s+)?(new\s+)?(role|job|work|opportunit\w*))\b/i, 6],
        [/\b(is|are)\s+(he|adithya|you)\s+(looking|searching)\b/i, 4],
        [/\b(hire|hiring|recruit)\s+(adithya|him|you)\b/i, 4],
        [/\b(resume|résumé|cv|curriculum\s+vitae|salary|ctc|compensation|notice\s+period)\b/i, 3.5],
        [/\b(want|wants|wanting|seeking|seeks|need|needs)\s+(a\s+)?(new\s+|different\s+|another\s+)?(job|role|position)\b/i, 6],
        [/\bnew\s+(job|role|position)\b/i, 3],
        [/\b(happy|staying|stay)\s+(at|with)\s+procedure\b/i, 5],
        [/\b(why\s+(this|a)\s+(page|site|website)|what('s| is)\s+this\s+(page|site|website)\s+about)\b/i, 5]
      ],
      answer: {
        text: "No. He's happy leading People at Procedure and isn't looking for a new role. This page exists for good conversation: if you're working on hiring systems, AI at work or how a People function scales, he'd like to hear how you're approaching it.",
        links: [
          { label: "Compare notes", href: "#talk" }
        ]
      }
    });

    KB.push({
      id: "leadership",
      patterns: [
        [/\b(leadership\s+hire|external\s+leader\w*|head\s+of\s+sales|sales\s*(&|and)\s*growth)\b/i, 6],
        [/\b(first\s+external|nine\s+years|9\s+years|external\s+leadership|leadership\s+(search|hiring|role))\b/i, 5],
        [/\b(how\s+did\s+(he|procedure)\s+(hire|find)\s+(the|its|their)?\s*(head|leader|sales))\b/i, 4]
      ],
      answer: {
        text: "In 2026, Procedure made its first external leadership hire in nine years: a Head of Sales & Growth. Adithya partnered with the founders on the role, the market map and the interview loop, then ran the search. It gave the founders a senior search process they can reuse.",
        links: [
          { label: "Case file 01", href: "#work" }
        ]
      }
    });

    KB.push({
      id: "contact",
      patterns: [
        [/\b(contact|reach\s+(him|out|adithya|you)|get\s+in\s+touch|connect|email|e-?mail|mail|dm|message|call|speak|conversation|talk|compare\s+notes|coffee|chat)\b/i, 3],
        [/\bhow\s+(do|can|could|should)\s+(i|we|you)\s+(reach|contact|connect|get\s+in\s+touch|start|begin|talk|speak|email|message|ask)\b/i, 6],
        [/\b(linkedin|twitter|x\.com|github)\b/i, 1.5],
        [/\b(whatsapp|phone|number|calendar|calendly|meeting|meet|book\s+a\s+call)\b/i, 2]
      ],
      answer: {
        text: "Email is best: adithyak29@gmail.com. He's also on LinkedIn at linkedin.com/in/adithya-k-people, where he writes about hiring, treating people well and AI at work. He's based in the Greater Chennai Area, replies within a day or two, and likes specific questions more than a vague 'let's connect'.",
        links: [
          { label: "Email Adithya", href: "mailto:adithyak29@gmail.com" },
          { label: "LinkedIn", href: "https://www.linkedin.com/in/adithya-k-people", external: true },
          { label: "Compare notes", href: "#talk" }
        ]
      }
    });

    KB.push({
      id: "writing",
      patterns: [
        [/\b(write|writes|writing|written|blog|blogs|articles?|posts?|publish\w*|newsletter|essays?)\b/i, 4],
        [/\b(what|where)\s+(does|do|can|did)\s+(he|adithya|i|you)\s+(write|read|publish)\b/i, 6],
        [/\b(linkedin\s+posts?|blog\s+posts?|procedure('s)?\s+blog|his\s+writing|his\s+posts?|what\s+does\s+he\s+write)\b/i, 5]
      ],
      answer: {
        text: "He writes about hiring and treating people well, and he invites disagreement. On Procedure's blog he has written about earning the Best Place to Work certification after eight years of building culture, and about how a high-autonomy engineering culture helps retain Gen Z talent. Shorter, sharper takes live on his LinkedIn.",
        links: [
          { label: "Best Place to Work, after 8 years of culture", href: "https://procedure.tech/blogs/procedure-earned-best-place-to-work-certification-after-8-years-of-building-culture/", external: true },
          { label: "High autonomy & Gen Z retention", href: "https://procedure.tech/blogs/high-autonomy-engineering-culture-gen-z-retention/", external: true },
          { label: "His LinkedIn", href: "https://www.linkedin.com/in/adithya-k-people", external: true }
        ]
      }
    });

    KB.push({
      id: "colleague",
      patterns: [
        [/\b(work\s+(with|for)\s+(him|adithya)|what('s| is)\s+(he|adithya)\s+like|how\s+is\s+(he|adithya)\s+to\s+work|like\s+to\s+work\s+with|work\s+alongside|worked\s+with\s+him)\b/i, 6],
        [/\b(to\s+work\s+with|work\s+with\s+like)\b/i, 4],
        [/\b(colleague\w*|teammates?|recommendations?|references?|people\s+say|feedback\s+about|reputation)\b/i, 4],
        [/\b(leadership\s+style|management\s+style|working\s+style|personality|strengths?|weakness\w*|flaws?)\b/i, 3],
        [/\b(collaborat\w*|what\s+do\s+(people|others|colleagues)\s+say)\b/i, 2.5]
      ],
      answer: {
        text: "Colleagues describe him as calm, diligent and data-backed: someone who speaks with clarity to validate outcomes, and who is trusted to identify and engage the right talent. He would rather be careful than quick, because the work touches people's livelihoods, and he is direct about what he doesn't know yet.",
        links: [
          { label: "In their words", href: "#voices" }
        ]
      }
    });

    KB.push({
      id: "domains",
      patterns: [
        [/\b(domains?|tech\s+stack|technologies|verticals?|industries|breadth|roles\s+does\s+he\s+hire|what\s+roles|what\s+kinds?\s+of\s+roles|hiring\s+across|what\s+does\s+he\s+hire|where\s+has\s+he\s+hired|what\s+does\s+he\s+recruit)\b/i, 6],
        [/\b(compilers?|hpc|gpu|deep[- ]?tech|c\/c\+\+|c\+\+|java|python|golang|react|angular|full[- ]stack|devops|kubernetes|openstack|cloud|cybersecurity|salesforce|nlp|dsp|video\s+codecs?|drivers|mobile|qa|automation|frontend|backend|ai\s+engineering|ai\s+security|data\s+science)\b/i, 2],
        [/\b(is|are)\s+(he|adithya|you|they)\s+hiring\b/i, 5],
        [/\b(technical\s+recruit\w*|niche\s+hiring|non[- ]?tech|early[- ]career|campus|freshers?|leadership\s+hiring)\b/i, 3]
      ],
      answer: {
        text: "His hiring breadth runs from early-career to leadership: AI engineering, AI security, full stack, frontend, backend, mobile, QA and automation, cloud and DevOps, cybersecurity, compilers, HPC and GPU, video codecs and drivers, plus product, sales, growth and leadership. Earlier he hired at volume for Salesforce and D&A practices, and ran campus drives across B.E., B.Tech, M.E., M.Tech and MCA.",
        links: [
          { label: "The road here", href: "#experience" }
        ]
      }
    });

    KB.push({
      id: "about-kural",
      patterns: [
        [/\b(who\s+are\s+you|what\s+is\s+kural|what('s| is)\s+kural|about\s+kural|tell\s+me\s+about\s+yourself|are\s+you\s+(a\s+|an\s+)?(ai|bot|robot|human|real|person|chatbot|llm|gpt|chatgpt|claude|model))\b/i, 7],
        [/\b(kural|rule[- ]based|chatbot|how\s+do\s+you\s+work|how\s+are\s+you\s+built|which\s+model|do\s+you\s+use\s+(an?\s+)?api|are\s+you\s+connected|do\s+you\s+track|do\s+you\s+store|do\s+you\s+send)\b/i, 5]
      ],
      answer: {
        text: "I'm Kural, a small rule-based guide built for this page: no API, no model, no tracking. I read the words in your question and match them to a handful of answers Adithya has written about his work. I'm deliberately narrow, and I can still get things wrong. For anything beyond that, email is the honest route.",
        links: [
          { label: "Email Adithya", href: "mailto:adithyak29@gmail.com" }
        ]
      }
    });

    KB.push({
      id: "education",
      patterns: [
        [/\b(education|stud\w+|university|college|degree|ignou|political\s+science|masters?|academic|qualifications?)\b/i, 5],
        [/\b(languages?|tamil|english|speak\s+tamil|mother\s+tongue)\b/i, 2.5]
      ],
      answer: {
        text: "He holds a Master's in Political Science and Government from IGNOU, studied while working full-time in hiring. He speaks Tamil and English, and he's based in the Greater Chennai Area.",
        links: [
          { label: "The road here", href: "#experience" }
        ]
      }
    });

    KB.push({
      id: "tools",
      patterns: [
        [/\b(keka|ats|applicant\s+tracking|brassring|smartverify|hackerrank|naukri|hirist|hirect|instahyre|cutshort|iimjobs|updazz|apna|sourcing\s+tools?|recruit\w*\s+tools?|hr\s+tech|tools?|software|platforms?)\b/i, 5],
        [/\b(boolean|x[- ]ray)\b/i, 4],
        [/\bwhat\s+(tools|software|ats|platforms?)\s+(does|do|did|has)\s+(he|adithya|you)\s+(use|used|have|worked)\b/i, 7],
        [/\b(linkedin\s+hiring\s+assistant|talent\s+insights|github|n8n|zapier|excel|sheets?)\b/i, 2.5]
      ],
      answer: {
        text: "Keka Hire is the ATS he implemented from scratch at Procedure. Over the years he has worked with Naukri, LinkedIn Hiring Assistant, GitHub, Hirist, Hirect, Instahyre, Cutshort, iimjobs, Updazz and Apna, among others, and with iTap, Talview, BrassRing and SmartVerify at HCL. His favourite sourcing tools are non-Boolean search and a good conversation.",
        links: [
          { label: "Work that stuck", href: "#work" }
        ]
      }
    });

    KB.push({
      id: "location",
      patterns: [
        [/\b(where\s+(is|does)\s+(he|adithya|you)\s+(based|live|located|stay)|based\s+in|location|which\s+city|chennai|time\s*zone|relocat\w*|remote\w*)\b/i, 5],
        [/\b(india|tamil\s+nadu|greater\s+chennai)\b/i, 2.5]
      ],
      answer: {
        text: "He's based in the Greater Chennai Area and works with remote-first teams. He speaks Tamil and English, and Tamil is the language his calling card is written in.",
        links: [
          { label: "Compare notes", href: "#talk" }
        ]
      }
    });

    KB.push({
      id: "greeting",
      patterns: [
        [/\b(hi+|hello+|hey+|vanakkam|namaste|namaskaram|greetings?)\b/i, 4],
        [/\bgood\s+(morning|afternoon|evening|day)\b/i, 4]
      ],
      answer: {
        text: "Vanakkam, and welcome. I'm Kural, a small local guide to Adithya's work. Ask me about his role at Procedure, the People Loop, what he's shipped, how he uses AI, or how to reach him.",
        links: []
      }
    });

    KB.push({
      id: "thanks",
      patterns: [
        [/\b(thanks?|thank\s+you|thanx|cheers|appreciate\s+it|much\s+appreciated)\b/i, 5],
        [/\b(bye|goodbye|see\s+ya|see\s+you|take\s+care)\b/i, 4]
      ],
      answer: {
        text: "Anytime. If you want to take it further, email is the fastest route: adithyak29@gmail.com. Or head back to the People Loop and pick another stage.",
        links: [
          { label: "Email Adithya", href: "mailto:adithyak29@gmail.com" },
          { label: "Back to the loop", href: "#loop" }
        ]
      }
    });

    var FALLBACK = {
      text: "I don't have a written answer for that one. I'm a small local guide, so I stick to what's on this page. Try asking about Adithya's role, the People Loop, what he's shipped, AI in hiring or how to reach him. For anything else, adithyak29@gmail.com reaches the person himself.",
      links: [
        { label: "Email Adithya", href: "mailto:adithyak29@gmail.com" }
      ]
    };

    var form = $('#kuralForm');
    var input = $('#kuralInput');
    var send = $('#kuralSend');
    var log = $('#kuralLog');
    var chips = $$('.kural-chip');
    if (!form || !input || !log) return;

    var busy = false;
    var composing = false;

    function findAnswer(raw) {
      var q = String(raw || '').toLowerCase().replace(/[\u2019']/g, "'").replace(/\s+/g, ' ').trim();
      if (!q) return { intent: null, answer: FALLBACK };
      var best = null, bestScore = 0;
      for (var i = 0; i < KB.length; i++) {
        var intent = KB[i], score = 0;
        for (var j = 0; j < intent.patterns.length; j++) {
          if (intent.patterns[j][0].test(q)) score += intent.patterns[j][1];
        }
        if (score > bestScore) { bestScore = score; best = intent; }
      }
      if (!best || bestScore < 1.5) return { intent: null, answer: FALLBACK };
      return { intent: best.id, answer: best.answer };
    }

    var SVG_NS = 'http://www.w3.org/2000/svg';
    function makeIcon(ref) {
      var svg = doc.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'icon');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      var use = doc.createElementNS(SVG_NS, 'use');
      use.setAttribute('href', ref);
      svg.appendChild(use);
      return svg;
    }

    function buildBubble(role, payload) {
      var wrap = doc.createElement('div');
      wrap.className = 'msg ' + (role === 'user' ? 'msg-user' : 'msg-bot');
      var bubble = doc.createElement('div');
      bubble.className = 'bubble';
      var p = doc.createElement('p');
      p.textContent = payload.text;
      bubble.appendChild(p);
      (payload.links || []).forEach(function (link) {
        var a = doc.createElement('a');
        a.className = 'msg-link';
        a.href = link.href;
        if (link.external) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.appendChild(makeIcon(link.external ? '#i-arrow-ur' : '#i-arrow-r'));
        a.appendChild(doc.createTextNode(link.label));
        if (link.external) {
          var sr = doc.createElement('span');
          sr.className = 'sr-only';
          sr.textContent = ' (opens in a new tab)';
          a.appendChild(sr);
        }
        bubble.appendChild(a);
      });
      wrap.appendChild(bubble);
      return wrap;
    }

    function scrollLog() {
      try {
        log.scrollTo({ top: log.scrollHeight, behavior: reduceQ.matches ? 'auto' : 'smooth' });
      } catch (err) {
        log.scrollTop = log.scrollHeight;
      }
    }

    function refreshSend() {
      if (send) send.disabled = busy || !input.value.trim();
    }
    function setBusy(state) {
      busy = state;
      chips.forEach(function (c) {
        if (state) c.setAttribute('aria-disabled', 'true');
        else c.removeAttribute('aria-disabled');
      });
      refreshSend();
    }

    function pushMessage(role, payload) {
      log.appendChild(buildBubble(role, payload));
      scrollLog();
    }

    function ask(raw) {
      var q = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!q || busy) return;
      var hadInputFocus = doc.activeElement === input;
      pushMessage('user', { text: q });
      input.value = '';
      setBusy(true);

      var typing = doc.createElement('div');
      typing.className = 'msg msg-bot typing';
      typing.setAttribute('aria-hidden', 'true');
      var tBubble = doc.createElement('div');
      tBubble.className = 'bubble';
      for (var i = 0; i < 3; i++) {
        var d = doc.createElement('span');
        d.className = 'typing-dot';
        tBubble.appendChild(d);
      }
      typing.appendChild(tBubble);
      log.appendChild(typing);
      scrollLog();

      var result = findAnswer(q);
      var wait = reduceQ.matches ? 200 : Math.min(1100, 480 + q.length * 9);
      window.setTimeout(function () {
        if (typing.parentNode) typing.parentNode.removeChild(typing);
        pushMessage('bot', result.answer);
        setBusy(false);
        if (hadInputFocus && doc.activeElement !== input) {
          try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
        }
      }, wait);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy || composing) return;
      ask(input.value);
    });
    input.addEventListener('compositionstart', function () { composing = true; });
    input.addEventListener('compositionend', function () { composing = false; });
    input.addEventListener('input', refreshSend);
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (busy || chip.getAttribute('aria-disabled') === 'true') return;
        ask(chip.textContent || '');
      });
    });
    refreshSend();
  });

  /* --------------------------------------------------------- The People Loop */
  safe('loop', function () {
    var section = doc.getElementById('loop');
    var layout = doc.querySelector('.loop-layout');
    var nodesEl = doc.getElementById('loopNodes');
    var tabsEl = doc.getElementById('loopMobileTabs');
    var panel = doc.getElementById('loopPanel');
    var path = doc.querySelector('.loop-track');
    var trail = doc.getElementById('loopTrail');
    var dot = doc.getElementById('loopDot');
    var ring = doc.getElementById('loopDotRing');
    var wordEl = doc.getElementById('loopWord');
    var countEl = doc.getElementById('loopCount');
    var toggle = doc.getElementById('loopToggle');
    var toggleUse = doc.getElementById('loopToggleUse');
    var toggleLabel = doc.getElementById('loopToggleLabel');
    var progressBar = doc.getElementById('loopProgress');
    var stepEl = doc.getElementById('loopStep');
    var pillEl = document.getElementById('loopPill');
    var titleEl = doc.getElementById('loopTitle');
    var bodyEl = document.getElementById('loopBody');
    var buildEl = document.getElementById('loopBuild');
    var statEl = document.getElementById('loopStat');
    var statTextEl = document.getElementById('loopStatText');
    var tagsEl = document.getElementById('loopTags');
    if (!layout || !panel || !path || !dot || !ring || !nodesEl || !tabsEl || !trail) return;

    var VIEW_W = 620, VIEW_H = 440;
    var LABELS = ['top', 'top', 'left', 'bottom', 'bottom', 'right'];
    var ANCHORS = [[165, 78], [455, 78], [590, 220], [455, 362], [165, 362], [30, 220]];
    var STAGES = [
      {
        num: '01', name: 'Find', word: 'Find', tone: 'butter', pill: 'Attract',
        title: 'Make the work worth choosing.',
        body: 'Before anyone applies, they have to see themselves in the work. I shape the story, then go where the right people already are: specialist communities, open-source trails, and sourcing that goes past keyword matching.',
        build: [
          'Careers content and an employer brand that sounds like the company, not a template.',
          'Non-Boolean and X-ray search, plus niche and leadership vendor partnerships.'
        ],
        stat: '+15\u201320%',
        statText: "growth in applications after Procedure's Best Place to Work certification, work I contributed to.",
        tags: ['Employer brand', 'Sourcing', 'Talent mapping']
      },
      {
        num: '02', name: 'Hire', word: 'Hire', tone: 'coral', pill: 'Select',
        title: 'Make the decision easier to defend.',
        body: 'Hiring moves fast when everyone knows what good looks like. I build the rails: clear intake, structured scorecards, a tidy ATS, and interviews that test the actual work.',
        build: [
          'ATS setup and hiring workflows, plus recruitment dashboards leaders can act on.',
          'Role-intake and scorecard templates, and honest rejection feedback.'
        ],
        stat: '7',
        statText: "AI interviewing and screening platforms evaluated for Procedure's hiring stack, each with data-privacy questions attached.",
        tags: ['ATS workflows', 'Scorecards', 'AI screening']
      },
      {
        num: '03', name: 'Onboard', word: 'Onboard', tone: 'mint', pill: 'Set up',
        title: 'The offer is the starting line.',
        body: "The first weeks decide whether a new hire becomes a contributor or a question mark. I'd rather design that experience than leave it to whoever is free on day one.",
        build: [
          'Onboarding steps, documentation and induction that make the first week feel intentional.',
          'A first-90-days guide in the workshop, so expectations and support are written down.'
        ],
        stat: '2 months',
        statText: 'to onboard two NLP resources at MulticoreWare for a time-critical project.',
        tags: ['Onboarding', 'Documentation', 'First 90 days']
      },
      {
        num: '04', name: 'Grow', word: 'Grow', tone: 'butter', pill: 'Develop',
        title: 'Give people a map, not a mystery.',
        body: "People stay where they can see what's next. That means showing what growth looks like in the actual work, not only in a promotion policy.",
        build: [
          'First structured designation framework for non-engineering teams at Procedure.',
          'Skill matrices and career paths that make capability visible to managers and employees.'
        ],
        stat: '1st',
        statText: 'structured designation framework for non-engineering teams, built at Procedure.',
        tags: ['Career architecture', 'Capability matrices', 'Progression']
      },
      {
        num: '05', name: 'Stay', word: 'Stay', tone: 'coral', pill: 'Keep',
        title: 'Listen before the exit interview.',
        body: "Most teams hear from people on the way out. I want to hear the quiet signals first: how someone's work is changing, what their manager is carrying, and what the company is not seeing in time.",
        build: [
          'Stay Intelligence in the workshop: listening and risk signals designed to surface earlier.',
          'Community and knowledge-sharing habits, so staying is about more than an annual review.'
        ],
        stat: '90%',
        statText: 'candidate retention at Terralogic, with engagement held through the hiring process.',
        tags: ['Stay signals', 'Retention', 'Employee experience']
      },
      {
        num: '06', name: 'Exit & Learn', word: 'Exit & Learn', long: true, tone: 'mint', pill: 'Learn',
        title: 'A goodbye should leave something behind.',
        body: 'Exit is not the end of the loop. A well-run exit tells you where the system let go first: early-tenure exits, manager risk, regretted loss. That is data the next hire benefits from.',
        build: [
          'Live Exit Intelligence survey pipeline: early-tenure exit signals, manager-risk detection and regretted-loss analysis.',
          'Offboarding and feedback loops that turn an exit into something the next hire benefits from.'
        ],
        stat: 'Live',
        statText: 'Exit Intelligence pipeline: early-tenure exits, manager risk and regretted loss, read from exit surveys.',
        tags: ['Exit intelligence', 'Regretted loss', 'Offboarding']
      }
    ];

    /* Locate six anchor points along the rounded-rectangle track */
    var totalLen = path.getTotalLength();
    function locate(tx, ty) {
      var steps = 480, stepLen = totalLen / steps, bestL = 0, bestD = Infinity, i, l, p, dx, dy, d;
      for (i = 0; i <= steps; i++) {
        l = stepLen * i; p = path.getPointAtLength(l);
        dx = p.x - tx; dy = p.y - ty; d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; bestL = l; }
      }
      var lo = Math.max(0, bestL - stepLen), hi = Math.min(totalLen, bestL + stepLen);
      for (i = 0; i <= 36; i++) {
        l = lo + (hi - lo) * i / 36; p = path.getPointAtLength(l);
        dx = p.x - tx; dy = p.y - ty; d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; bestL = l; }
      }
      return bestL / totalLen;
    }
    var FRACTIONS = ANCHORS.map(function (a) { return locate(a[0], a[1]); });

    /* Build stage stops (desktop ring) and stage pills (mobile keyboard/touch) */
    var nodeEls = [], tabEls = [];
    STAGES.forEach(function (s, i) {
      var pt = path.getPointAtLength(totalLen * FRACTIONS[i]);
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'loop-node';
      b.setAttribute('data-stage', String(i));
      b.setAttribute('data-label', LABELS[i]);
      b.setAttribute('aria-label', 'Stage ' + s.num + ' of 06: ' + s.name);
      b.setAttribute('aria-pressed', 'false');
      b.style.left = (pt.x / VIEW_W * 100).toFixed(2) + '%';
      b.style.top = (pt.y / VIEW_H * 100).toFixed(2) + '%';
      var bn = doc.createElement('span');
      bn.className = 'node-num';
      bn.setAttribute('aria-hidden', 'true');
      bn.textContent = s.num;
      var bl = doc.createElement('span');
      bl.className = 'node-label';
      bl.setAttribute('aria-hidden', 'true');
      bl.textContent = s.name;
      b.appendChild(bn); b.appendChild(bl);
      nodesEl.appendChild(b); nodeEls.push(b);

      var t = doc.createElement('button');
      t.type = 'button';
      t.className = 'loop-tab';
      t.setAttribute('data-stage', String(i));
      t.setAttribute('aria-pressed', 'false');
      var tn = doc.createElement('span');
      tn.className = 'tab-num';
      tn.setAttribute('aria-hidden', 'true');
      tn.textContent = s.num;
      var tl = doc.createElement('span');
      tl.className = 'tab-name';
      tl.textContent = s.name;
      t.appendChild(tn); t.appendChild(tl);
      tabsEl.appendChild(t); tabEls.push(t);
    });

    function renderPanel(i) {
      var s = STAGES[i];
      panel.setAttribute('data-tone', s.tone);
      panel.setAttribute('data-index', s.num);
      if (stepEl) stepEl.textContent = 'Stage ' + s.num + ' / 06';
      if (pillEl) pillEl.textContent = s.pill;
      if (titleEl) titleEl.textContent = s.title;
      if (bodyEl) bodyEl.textContent = s.body;
      if (buildEl) {
        buildEl.textContent = '';
        s.build.forEach(function (line) {
          var li = doc.createElement('li');
          li.textContent = line;
          buildEl.appendChild(li);
        });
      }
      if (statEl) statEl.textContent = s.stat;
      if (statTextEl) statTextEl.textContent = s.statText;
      if (tagsEl) {
        tagsEl.textContent = '';
        s.tags.forEach(function (tag) {
          var sp = doc.createElement('span');
          sp.textContent = tag;
          tagsEl.appendChild(sp);
        });
      }
      if (countEl) countEl.textContent = s.num + ' / 06';
      if (wordEl) {
        wordEl.textContent = s.word;
        wordEl.classList.toggle('is-long', !!s.long);
        wordEl.classList.remove('pop');
        void wordEl.offsetWidth;
        wordEl.classList.add('pop');
      }
      panel.classList.remove('swap');
      void panel.offsetWidth;
      panel.classList.add('swap');
    }

    /* Tour state */
    var TRAVEL_MAX = 900;
    var DWELL = 5600;
    var TRAVEL = reduceQ.matches ? 0 : TRAVEL_MAX;
    var CYCLE = TRAVEL + DWELL;
    var active = 0;
    var currentPos = FRACTIONS[0];
    var cycle = { from: FRACTIONS[0], to: FRACTIONS[0], elapsed: TRAVEL };
    var autoOn = !reduceQ.matches;
    var holdHover = false, holdFocus = false, inView = false;
    var lastTs = 0;

    function syncControls() {
      function sync(list) {
        list.forEach(function (el, i) {
          el.classList.toggle('is-active', i === active);
          el.setAttribute('aria-pressed', i === active ? 'true' : 'false');
        });
      }
      sync(nodeEls); sync(tabEls);
    }

    function targetForward(from, frac) {
      var base = ((from % 1) + 1) % 1;
      var delta = frac - base;
      if (delta <= 0.0005) delta += 1;
      return from + delta;
    }

    function paintDot(p) {
      var frac = ((p % 1) + 1) % 1;
      var pt = path.getPointAtLength(totalLen * frac);
      var x = pt.x.toFixed(2), y = pt.y.toFixed(2);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      ring.setAttribute('cx', x); ring.setAttribute('cy', y);
      trail.style.strokeDashoffset = (100 - frac * 100).toFixed(2);
      trail.style.opacity = frac > 0.0015 ? '1' : '0';
    }

    function goTo(i) {
      i = ((i % STAGES.length) + STAGES.length) % STAGES.length;
      var from = currentPos;
      if (i === active) {
        // Re-selecting the current stage restarts its timer, no travel needed
        cycle = { from: from, to: from, elapsed: TRAVEL };
        return;
      }
      active = i;
      cycle = { from: from, to: targetForward(from, FRACTIONS[i]), elapsed: 0 };
      renderPanel(i);
      syncControls();
    }

    function frame(ts) {
      window.requestAnimationFrame(frame);
      if (!lastTs) lastTs = ts;
      var dt = ts - lastTs;
      lastTs = ts;
      if (dt > 80) dt = 80;
      if (dt < 0) dt = 0;

      var running = autoOn && !holdHover && !holdFocus && inView && !doc.hidden;
      // The dot's travel always completes promptly; hover/focus pauses only the dwell.
      if (cycle.elapsed < TRAVEL) {
        cycle.elapsed = Math.min(TRAVEL, cycle.elapsed + dt);
      } else if (running) {
        cycle.elapsed = Math.min(CYCLE, cycle.elapsed + dt);
      }

      var t = TRAVEL > 0 ? clamp(cycle.elapsed / TRAVEL, 0, 1) : 1;
      currentPos = cycle.from + (cycle.to - cycle.from) * easeInOutCubic(t);
      paintDot(currentPos);

      if (progressBar) {
        var prog = autoOn ? clamp(cycle.elapsed / CYCLE, 0, 1) : 0;
        progressBar.style.transform = 'scaleX(' + prog.toFixed(4) + ')';
      }

      if (running && cycle.elapsed >= CYCLE) goTo((active + 1) % STAGES.length);
    }

    function syncToggle() {
      if (!toggle) return;
      toggle.setAttribute('aria-pressed', String(autoOn));
      toggle.setAttribute('aria-label', autoOn ? 'Pause automatic tour of the People Loop' : 'Play automatic tour of the People Loop');
      if (toggleLabel) toggleLabel.textContent = autoOn ? 'Pause auto-tour' : 'Play auto-tour';
      if (toggleUse) toggleUse.setAttribute('href', autoOn ? '#i-pause' : '#i-play');
    }
    if (toggle) {
      toggle.addEventListener('click', function () {
        autoOn = !autoOn;
        syncToggle();
      });
    }

    function onControl(e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-stage]') : null;
      if (!b) return;
      var i = parseInt(b.getAttribute('data-stage'), 10);
      if (!isNaN(i)) goTo(i);
    }
    nodesEl.addEventListener('click', onControl);
    tabsEl.addEventListener('click', onControl);

    /* Pause the tour while someone is reading or tabbing inside the loop */
    layout.addEventListener('pointerenter', function (e) {
      if (e.pointerType && e.pointerType !== 'touch') holdHover = true;
    });
    layout.addEventListener('pointerleave', function (e) {
      if (e.pointerType && e.pointerType !== 'touch') holdHover = false;
    });
    layout.addEventListener('focusin', function (e) {
      var t = e.target, visible = false;
      try { visible = !!(t && t.matches && t.matches(':focus-visible')); }
      catch (err) { visible = true; }
      holdFocus = visible;
    });
    layout.addEventListener('focusout', function (e) {
      if (!e.relatedTarget || !layout.contains(e.relatedTarget)) holdFocus = false;
    });

    if ('IntersectionObserver' in window && section) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
      }, { threshold: 0.15 }).observe(section);
    } else {
      inView = true;
    }

    if (reduceQ.addEventListener) {
      reduceQ.addEventListener('change', function (e) {
        var reduced = e.matches;
        var wasAtTarget = cycle.elapsed >= TRAVEL;
        TRAVEL = reduced ? 0 : TRAVEL_MAX;
        CYCLE = TRAVEL + DWELL;
        if (wasAtTarget) cycle = { from: currentPos, to: currentPos, elapsed: TRAVEL };
        else cycle.elapsed = Math.min(cycle.elapsed, TRAVEL);
        if (reduced) autoOn = false;
        syncToggle();
      });
    }

    syncControls();
    syncToggle();
    renderPanel(0);
    paintDot(currentPos);
    window.requestAnimationFrame(frame);
  });
})();
