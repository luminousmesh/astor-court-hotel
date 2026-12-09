// Smooth scrolling (Lenis), scroll animations, menu and the booking form.
// Everything on the page works and is visible without this script, and motion stays off for people who ask
// their device for reduced motion. Parallax runs only on wider screens, where it is cheap and looks right.
(function () {
  var doc = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = matchMedia('(min-width: 901px)');

  // ---------- Smooth scrolling ----------
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, gestureOrientation: 'vertical' });
  }
  function scrollToEl(target) {
    if (lenis) lenis.scrollTo(target, { offset: -96, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(target);
    if (id === 'main') target.focus({ preventScroll: true });
  });

  // ---------- Split headings into words, and the hero name into letters ----------
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
            var w = document.createElement('span');
            w.className = 'w';
            var s = document.createElement('span');
            s.textContent = part;
            s.style.setProperty('--d', Math.min(i++ * 0.06, 0.6) + 's');
            w.appendChild(s);
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
  }
  if (!reduce) {
    document.querySelectorAll('[data-split]').forEach(splitWords);
    document.querySelectorAll('[data-letters]').forEach(function (el) {
      var text = el.textContent;
      el.textContent = '';
      var label = document.createElement('span');
      label.className = 'sr-only';
      label.textContent = text;
      el.appendChild(label);
      Array.prototype.forEach.call(text, function (ch, i) {
        if (ch === ' ') return el.appendChild(document.createTextNode(' '));
        var s = document.createElement('span');
        s.className = 'ch';
        s.setAttribute('aria-hidden', 'true');
        s.textContent = ch;
        s.style.setProperty('--i', i);
        el.appendChild(s);
      });
    });
  }

  // ---------- Stagger children of a group ----------
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    group.querySelectorAll('.rv').forEach(function (el, i) {
      el.style.setProperty('--d', Math.min(i * 0.08, 0.48) + 's');
    });
  });

  // ---------- Reveal on scroll ----------
  var items = document.querySelectorAll('.rv, [data-split], [data-clip]');
  function counter(el) {
    var m = /^(\D*)(\d+)(.*)$/.exec(el.textContent.trim());
    if (!m || reduce) return;
    var end = parseInt(m[2], 10);
    if (end >= 1000 || end < 2) return; // years and single digits read better as they are
    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1600, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = m[1] + Math.round(end * eased) + m[3];
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add('is-in');
          en.target.querySelectorAll('[data-count]').forEach(counter);
          io.unobserve(en.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }
    );
    items.forEach(function (el) {
      io.observe(el);
    });
  } else {
    items.forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  // ---------- Hero entrance ----------
  var heroImg = document.querySelector('.hero-media img, .page-hero-media img');
  var loaded = false;
  function go() {
    if (loaded) return;
    loaded = true;
    requestAnimationFrame(function () {
      doc.classList.add('is-loaded');
    });
  }
  if (heroImg && !heroImg.complete) {
    heroImg.addEventListener('load', go);
    heroImg.addEventListener('error', go);
    setTimeout(go, 900);
  } else go();

  // ---------- Parallax and header ----------
  var layers = Array.prototype.slice.call(document.querySelectorAll('[data-speed]'));
  var nav = document.querySelector('[data-nav]');
  var lastY = -1;
  var menuOpen = false;
  function frame() {
    var y = window.scrollY;
    if (y === lastY) return;
    var dir = y > lastY ? 1 : -1;
    lastY = y;
    if (nav && !menuOpen) nav.classList.toggle('is-hidden', dir > 0 && y > 320);
    if (reduce || !wide.matches) return;
    var vh = window.innerHeight;
    for (var i = 0; i < layers.length; i++) {
      var el = layers[i];
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
    }
  }
  wide.addEventListener('change', function () {
    if (!wide.matches) layers.forEach(function (el) { el.style.transform = ''; });
    lastY = -1;
  });
  function loop(t) {
    if (lenis) lenis.raf(t);
    frame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ---------- Menu ----------
  var toggle = document.querySelector('[data-menu]');
  var sheet = document.querySelector('[data-menu-sheet]');
  function setMenu(open) {
    if (!toggle || !sheet) return;
    menuOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open && nav) {
      // the demo bar can push the nav down: start the links below wherever the bar ends
      const bar = nav.querySelector('.nav-bar') || nav;
      sheet.style.paddingTop = Math.round(bar.getBoundingClientRect().bottom + 28) + 'px';
    }
    sheet.classList.toggle('is-open', open);
    if (nav) nav.classList.remove('is-hidden');
    if (lenis) open ? lenis.stop() : lenis.start();
    doc.style.overflow = open ? 'hidden' : '';
  }
  function closeMenu() {
    if (menuOpen) setMenu(false);
  }
  if (toggle && sheet) {
    toggle.addEventListener('click', function () {
      setMenu(!menuOpen);
    });
    sheet.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    wide.addEventListener('change', closeMenu);
  }

  // ---------- Gallery: drag to scroll with a mouse ----------
  document.querySelectorAll('.strip').forEach(function (strip) {
    var down = false, startX = 0, startLeft = 0;
    strip.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true;
      startX = e.clientX;
      startLeft = strip.scrollLeft;
      strip.style.scrollSnapType = 'none';
      strip.style.cursor = 'grabbing';
    });
    window.addEventListener('pointermove', function (e) {
      if (down) strip.scrollLeft = startLeft - (e.clientX - startX);
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      strip.style.scrollSnapType = '';
      strip.style.cursor = '';
    });
    strip.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });
  });

  // ---------- Booking: tonight for one night, departure after arrival, dates passed to the booking engine ----------
  function iso(d) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function dmy(v) {
    var p = v.split('-');
    return p[2] + '-' + p[1] + '-' + p[0];
  }
  document.querySelectorAll('[data-booking]').forEach(function (form) {
    var inEl = form.querySelector('[name=check_in_date]');
    var outEl = form.querySelector('[name=check_out_date]');
    var today = new Date();
    inEl.min = inEl.value = iso(today);
    outEl.min = outEl.value = iso(new Date(today.getTime() + 864e5));
    inEl.addEventListener('change', function () {
      var next = iso(new Date(new Date(inEl.value).getTime() + 864e5));
      outEl.min = next;
      if (!outEl.value || outEl.value <= inEl.value) outEl.value = next;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var url = new URL(form.action);
      url.searchParams.set('check_in_date', dmy(inEl.value));
      url.searchParams.set('check_out_date', dmy(outEl.value));
      url.searchParams.set('number_adults', form.querySelector('[name=number_adults]').value);
      window.open(url.toString(), '_blank', 'noopener');
    });
  });
})();
