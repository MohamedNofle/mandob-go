(function () {
  'use strict';

  var cfg = window.MANDOB_CONFIG || {};
  var repo = (cfg.repo || '').trim();
  var isPlaceholder = !repo || repo.indexOf('your-org') !== -1;
  var latestBase = isPlaceholder ? '' : 'https://github.com/' + repo + '/releases/latest/download/';

  function setText(selector, value) {
    var el = document.querySelector(selector);
    if (el && value) el.textContent = value;
  }

  // Mobile menu
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Reveal on scroll
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('in');
    });
  }

  // Animated counters
  var counters = document.querySelectorAll('[data-count]');
  var animate = function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var start = null;
    var duration = 1200;
    var step = function (ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      el.textContent = Math.round(target * p).toString();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animate(entry.target);
            co.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 },
    );
    counters.forEach(function (el) {
      co.observe(el);
    });
  } else {
    counters.forEach(animate);
  }

  // Billing toggle
  var cycleButtons = document.querySelectorAll('[data-cycle]');
  cycleButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      cycleButtons.forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      var cycle = btn.getAttribute('data-cycle');
      document.querySelectorAll('.price b[data-monthly]').forEach(function (el) {
        el.textContent = el.getAttribute('data-' + cycle);
      });
    });
  });

  // Download links
  var apk = document.querySelector('[data-download="apk"]');
  var desktop = document.querySelector('[data-download="desktop"]');
  var fileNote = document.querySelector('[data-file="apk"]');

  if (apk) {
    if (cfg.apkUrl) {
      apk.href = cfg.apkUrl;
    } else if (latestBase) {
      apk.href = latestBase + 'app-release.apk';
    } else {
      apk.addEventListener('click', function (e) {
        e.preventDefault();
        setText(
          '#releaseNote',
          'لم يتم ضبط رابط الإصدار بعد. أضف repo أو apkUrl في config.js ثم أعد النشر.',
        );
        var note = document.getElementById('releaseNote');
        if (note) note.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    if (fileNote && !isPlaceholder) fileNote.textContent = 'أحدث إصدار — ' + repo;
  }

  if (desktop) {
    if (cfg.desktopUrl) {
      desktop.href = cfg.desktopUrl;
    } else if (latestBase) {
      desktop.href = 'https://github.com/' + repo + '/releases/latest';
    } else {
      desktop.addEventListener('click', function (e) {
        e.preventDefault();
        setText('#releaseNote', 'أضف desktopUrl أو repo في config.js لتفعيل تحميل سطح المكتب.');
      });
    }
  }

  // Sales links
  var email = cfg.supportEmail || 'sales@mandob.example';
  document.querySelectorAll('[data-sales]').forEach(function (el) {
    if (cfg.showSales === false) {
      el.setAttribute('href', '#download');
      return;
    }
    if (el.tagName === 'A' && el.getAttribute('href') === '#contact') {
      el.setAttribute('href', 'mailto:' + email);
    } else if (el.tagName === 'A' && el.getAttribute('href') === '#pricing') {
      el.setAttribute('href', 'mailto:' + email);
    } else if (el.tagName === 'A' && el.getAttribute('href').indexOf('mailto:') === 0) {
      el.setAttribute('href', 'mailto:' + email);
    }
  });

  // Footer year
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  // Repo-backed doc links (only when a repo is configured)
  if (!isPlaceholder) {
    document.querySelectorAll('[data-repo-link]').forEach(function (el) {
      var path = el.getAttribute('data-repo-link');
      el.setAttribute('href', 'https://github.com/' + repo + '/blob/main/' + path);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });
  } else {
    document.querySelectorAll('[data-repo-link]').forEach(function (el) {
      el.setAttribute('href', '#download');
    });
  }
})();
