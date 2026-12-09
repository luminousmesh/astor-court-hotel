// Menu, header state, reveal-on-scroll and the booking form. Everything works without it.
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');

  var header = document.querySelector('[data-header]');
  var onScroll = function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var toggle = document.querySelector('[data-menu]');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (open && header) doc.style.setProperty('--header-bottom', header.getBoundingClientRect().bottom + 'px');
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    items.forEach(function (el) {
      io.observe(el);
    });
  } else {
    items.forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  // Booking: default to tonight + 1 night, keep departure after arrival, and pass dates to the booking engine
  var iso = function (d) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  var dmy = function (v) {
    var p = v.split('-');
    return p[2] + '-' + p[1] + '-' + p[0];
  };
  document.querySelectorAll('[data-booking]').forEach(function (form) {
    var inEl = form.querySelector('[name=check_in_date]');
    var outEl = form.querySelector('[name=check_out_date]');
    var today = new Date();
    var tomorrow = new Date(today.getTime() + 864e5);
    inEl.min = iso(today);
    inEl.value = iso(today);
    outEl.min = iso(tomorrow);
    outEl.value = iso(tomorrow);
    inEl.addEventListener('change', function () {
      var next = new Date(new Date(inEl.value).getTime() + 864e5);
      outEl.min = iso(next);
      if (!outEl.value || outEl.value <= inEl.value) outEl.value = iso(next);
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
