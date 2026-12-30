/* EmptyHands - small progressive enhancements. Every page works without this file. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Header: solid once scrolled */
  var header = $('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 40); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Journal cards: once a cover has loaded, reuse it as the soft blurred backdrop around it */
  $$('.thumb-bg').forEach(function (bg) {
    var im = bg.nextElementSibling;
    if (!im || im.tagName !== 'IMG') return;
    var set = function () { bg.style.backgroundImage = 'url("' + (im.currentSrc || im.src) + '")'; };
    if (im.complete && im.naturalWidth) set(); else im.addEventListener('load', set, { once: true });
  });

  /* Mobile menu */
  var toggle = $('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  /* Dropdowns */
  $$('.nav-group').forEach(function (group) {
    var btn = $('button', group);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !group.classList.contains('open');
      $$('.nav-group.open').forEach(function (g) { g.classList.remove('open'); $('button', g).setAttribute('aria-expanded', 'false'); });
      group.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function () {
    $$('.nav-group.open').forEach(function (g) { g.classList.remove('open'); $('button', g).setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.nav-group.open').forEach(function (g) { g.classList.remove('open'); $('button', g).focus(); });
    if (document.body.classList.contains('menu-open')) toggle.click();
  });

  /* Reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* Background videos: respect reduced motion, pause offscreen, hero toggle */
  $$('video[data-bg]').forEach(function (v) {
    if (reduceMotion) { v.removeAttribute('autoplay'); v.pause(); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { if (!v.dataset.userPaused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
          else v.pause();
        });
      }).observe(v);
    }
  });
  var vt = $('.video-toggle');
  if (vt) {
    var hv = $('.hero video');
    /* Built once and only updated after, so a tap on the icon or label still counts as a tap
       on this button (the page-wide "tap for sound" listener checks where the tap landed). */
    vt.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path/></svg><span></span>';
    var vtIcon = $('path', vt), vtText = $('span', vt);
    var setIcon = function () {
      vtIcon.setAttribute('d', hv.paused ? 'M6 4l14 8-14 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
      vtText.textContent = hv.paused ? 'Play' : 'Pause';
      vt.setAttribute('aria-label', hv.paused ? 'Play background video' : 'Pause background video');
    };
    vt.addEventListener('click', function () {
      if (hv.paused) { delete hv.dataset.userPaused; hv.play(); } else { hv.dataset.userPaused = '1'; hv.pause(); }
      setIcon();
    });
    hv.addEventListener('play', setIcon); hv.addEventListener('pause', setIcon);
    setIcon();
  }

  /* Home hero dojo film: starts playing as soon as the page opens. It tries with sound
     first; browsers that block that get it muted, and the first tap or key press anywhere
     (or the sound button) turns the music on. */
  var hf = $('.hero video[data-film]'), hs = $('.hero-sound');
  if (hf && hs) {
    var soundChosen = false;
    var label = function () {
      hs.classList.toggle('is-on', !hf.muted);
      $('span', hs).textContent = hf.muted ? 'Tap for sound' : 'Mute';
      hs.setAttribute('aria-label', hf.muted ? 'Turn sound on' : 'Mute');
    };
    var playFilm = function () { var p = hf.play(); if (p && p.catch) p.catch(function () {}); };
    var heroEl = hf.closest('.hero');
    var logoDone = function () { heroEl.classList.add('logo-done'); };
    if (!window.matchMedia('(max-width: 760px)').matches) {
      /* Beside the headline, the logo is the opening picture until the film's first frame plays. */
      hf.addEventListener('playing', logoDone);
      if (!hf.paused && hf.readyState > 2) logoDone();
    } else {
      /* On a phone the logo sits over the headline. Once it has loaded it stays still for a
         moment and then fades gently, whatever the film is doing, so it never flashes on and
         off. If it hasn't loaded within 2.5 seconds it isn't shown at all. */
      var hl = $('.hero-logo', heroEl);
      var giveUp = setTimeout(logoDone, 2500);
      var hold = function () { clearTimeout(giveUp); setTimeout(logoDone, 1800); };
      if (!hl || (hl.complete && !hl.naturalWidth)) logoDone();
      else if (hl.complete) hold();
      else { hl.addEventListener('load', hold); hl.addEventListener('error', logoDone); }
      /* The film opens with a flickering black-and-white ink effect which, cropped to a phone
         screen, looks like the picture glitching. Phones start the film just after it, on the
         still logo, and skip it again each time the film loops back to the start. */
      /* Only when the browser can jump there, and never more than a few tries in a row, so a
         film that can't be skipped just plays from the start. */
      var SKIP = 1.8, tries = 0;
      var skipIntro = function () {
        var s = hf.seekable;
        if (hf.currentTime >= SKIP - 0.05 || hf.seeking || tries > 2 || !s || !s.length || s.end(s.length - 1) < SKIP) return;
        tries++;
        try { hf.currentTime = SKIP; } catch (e) {}
      };
      hf.addEventListener('seeked', function () { if (hf.currentTime >= SKIP - 0.05) tries = 0; });
      hf.addEventListener('loadedmetadata', skipIntro);
      if (hf.readyState >= 1) skipIntro();
      hf.addEventListener('timeupdate', function () { if (hf.currentTime < 0.5) skipIntro(); });
    }
    if (!reduceMotion) {
      hf.muted = false;
      var first = hf.play();
      if (first && first.catch) {
        first.catch(function (err) {
          if (err && err.name === 'NotAllowedError') { hf.muted = true; playFilm(); }
          label();
        });
      }
    }
    hf.addEventListener('volumechange', label);
    hf.addEventListener('play', label);

    /* Must run inside a real tap, click or key press: Safari refuses sound otherwise. If it
       still refuses, fall back to muted playback so the next tap can try again. */
    var soundOn = function () {
      hf.muted = false;
      hf.volume = 1;
      delete hf.dataset.userPaused;
      var p = hf.play();
      if (p && p.catch) p.catch(function () { hf.muted = true; playFilm(); label(); });
      label();
    };
    hs.addEventListener('click', function () {
      if (hf.muted || hf.paused) { soundChosen = false; soundOn(); }
      else { soundChosen = true; hf.muted = true; label(); }
    });

    /* Any tap on the page turns the music on until it works, unless the visitor muted it.
       A finger that scrolls is not a tap (Safari won't allow sound from it), so taps are
       detected by how little the finger moved. */
    var unlockHero = function (e) {
      if (soundChosen || (e && e.target && e.target.closest && e.target.closest('.hero-sound, .video-toggle'))) return;
      if (hf.muted || (hf.paused && !hf.dataset.userPaused)) soundOn();
    };
    var touchX = 0, touchY = 0, touchT = 0;
    document.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; touchX = t.clientX; touchY = t.clientY; touchT = Date.now();
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0];
      if (Math.abs(t.clientX - touchX) < 12 && Math.abs(t.clientY - touchY) < 12 && Date.now() - touchT < 600) unlockHero(e);
    }, { passive: true });
    document.addEventListener('click', unlockHero);
    document.addEventListener('keydown', unlockHero);
    label();
  }

  /* Dojo film: plays with its music when scrolled into view. Browsers only allow sound
     after the visitor has tapped or clicked the page, so until then it plays muted
     with a "tap for sound" button. */
  var userGestured = false;
  $$('.film').forEach(function (film) {
    var btn = $('.film-play', film), v = $('video', film), meta = $('.film-meta', film);
    if (!v) return;
    var started = false, userPaused = false, autoPausing = false;
    var sound = document.createElement('button');
    sound.className = 'film-sound';
    sound.type = 'button';
    sound.hidden = true;
    sound.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>Tap for sound';
    film.appendChild(sound);

    var unmute = function () { v.muted = false; sound.hidden = true; };
    var start = function (withSound) {
      if (!started) {
        started = true;
        v.setAttribute('controls', '');
        if (btn) btn.remove();
        if (meta) meta.remove();
      }
      v.muted = !(withSound || userGestured);
      var p = v.play();
      if (p && p.catch) {
        p.then(function () { sound.hidden = !v.muted; }).catch(function (err) {
          // Only fall back to muted for the browser's autoplay block, not a pause mid-start
          if (!err || err.name !== 'NotAllowedError') return;
          v.muted = true;
          sound.hidden = false;
          v.play().catch(function () {});
        });
      } else {
        sound.hidden = !v.muted;
      }
    };

    if (btn) btn.addEventListener('click', function () { userGestured = true; userPaused = false; start(true); });
    sound.addEventListener('click', function () { userGestured = true; unmute(); });
    v.addEventListener('volumechange', function () { if (!v.muted) sound.hidden = true; });
    v.addEventListener('pause', function () {
      if (autoPausing) autoPausing = false;
      else if (!v.ended) userPaused = true;
    });
    v.addEventListener('play', function () { userPaused = false; });

    if ('IntersectionObserver' in window && !reduceMotion) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && en.intersectionRatio >= 0.5) {
            if (!userPaused && v.paused && !v.ended) start(false);
          } else if (!v.paused) {
            autoPausing = true; v.pause();
          }
        });
      }, { threshold: [0, 0.5] }).observe(film);
    }

    /* The first tap or key press anywhere on the page unlocks sound for a muted film */
    var unlock = function () {
      userGestured = true;
      if (started && v.muted && !v.paused) unmute();
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  });

  /* Testimonial carousel arrows */
  $$('.quotes').forEach(function (wrap) {
    var track = $('.quote-track', wrap);
    var step = function (dir) {
      var card = $('.quote', track);
      var w = card ? card.getBoundingClientRect().width + 20 : 400;
      track.scrollBy({ left: dir * w, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    $$('[data-dir]', wrap).forEach(function (b) { b.addEventListener('click', function () { step(+b.dataset.dir); }); });
  });

  /* Person modal (yudansha / mentors) */
  var modal = $('#person-modal');
  if (modal && typeof modal.showModal === 'function') {
    $$('[data-person]').forEach(function (card) {
      card.addEventListener('click', function () {
        var d = JSON.parse(card.getAttribute('data-person'));
        $('img', modal).src = d.img; $('img', modal).alt = d.name;
        $('.rank', modal).textContent = d.rank;
        $('h2', modal).textContent = d.name;
        $('.date', modal).textContent = d.date ? 'Awarded ' + d.date : '';
        $('.about', modal).textContent = d.about;
        modal.showModal();
      });
    });
    $('.modal-close', modal).addEventListener('click', function () { modal.close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
  }

  /* Lightbox gallery */
  var lb = $('.lightbox');
  if (lb) {
    var items = $$('.gallery button'), idx = 0, lbImg = $('img', lb), count = $('.lb-count', lb), last;
    var show = function (i) {
      idx = (i + items.length) % items.length;
      var im = $('img', items[idx]);
      lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt;
      count.textContent = (idx + 1) + ' / ' + items.length;
    };
    var close = function () { lb.classList.remove('open'); document.body.style.overflow = ''; if (last) last.focus(); };
    items.forEach(function (b, i) { b.addEventListener('click', function () { last = b; show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); }); });
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', function () { show(idx - 1); });
    $('.lb-next', lb).addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* Blog filter + search */
  var filters = $('.filters');
  if (filters) {
    var cards = $$('.posts .post-card'), cat = 'All', q = '', empty = $('.no-results');
    var apply = function () {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (cat === 'All' || c.dataset.cat === cat) && (!q || c.textContent.toLowerCase().indexOf(q) > -1);
        c.classList.toggle('is-hidden', !ok); if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    $$('button', filters).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button', filters).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true'); cat = b.dataset.cat; apply();
      });
    });
    var input = $('input', filters);
    if (input) input.addEventListener('input', function () { q = input.value.trim().toLowerCase(); apply(); });
  }

  /* Fee tabs */
  var tabs = $$('.fee-tabs [role="tab"]');
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-selected', 'false'); x.tabIndex = -1; $('#' + x.getAttribute('aria-controls')).hidden = true; });
      t.setAttribute('aria-selected', 'true'); t.tabIndex = 0; $('#' + t.getAttribute('aria-controls')).hidden = false;
    });
    t.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (n) { var nx = tabs[(i + n + tabs.length) % tabs.length]; nx.focus(); nx.click(); }
    });
  });
  if (location.hash && $(location.hash + '-tab')) $(location.hash + '-tab').click();

  /* Copy link */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { b.title = 'Link copied'; b.setAttribute('aria-label', 'Link copied'); });
    });
  });

  /* Join form: tick the classes the wellbeing assessment suggested (join.html?interest=Yoga|Shiatsu&from=wellbeing) */
  var params = new URLSearchParams(location.search), wanted = (params.get('interest') || '').split('|');
  var joinForm = $('form[data-mailto]');
  if (joinForm) {
    var boxes = $$('input[name="Interested in"]', joinForm);
    if (boxes.some(function (b) { return wanted.indexOf(b.value) >= 0; })) {
      boxes.forEach(function (b) { b.checked = wanted.indexOf(b.value) >= 0; });
    }
    if (params.get('from') === 'wellbeing') {
      var src = document.createElement('input');
      src.type = 'hidden'; src.name = 'Came from'; src.value = 'Wellbeing assessment';
      joinForm.appendChild(src);
    }
  }

  /* Forms: no server - compose an email (or WhatsApp) from the fields */
  $$('form[data-mailto]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = new FormData(form), lines = [], seen = {};
      data.forEach(function (val, key) {
        if (key.charAt(0) === '_') return;
        if (seen[key]) { seen[key].push(val); return; }
        seen[key] = [val];
      });
      Object.keys(seen).forEach(function (k) { if (seen[k].join('').trim()) lines.push(k + ': ' + seen[k].join(', ')); });
      var body = lines.join('\n');
      var subject = form.getAttribute('data-subject') || 'Website enquiry';
      var via = e.submitter && e.submitter.value === 'whatsapp' ? 'whatsapp' : 'email';
      if (via === 'whatsapp') {
        window.open('https://wa.me/447931300470?text=' + encodeURIComponent(subject + '\n\n' + body), '_blank', 'noopener');
      } else {
        location.href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      }
      var st = $('.form-status', form);
      if (st) st.classList.add('show');
    });
  });

  /* Google Maps only loads when the visitor asks for it */
  $$('.map-load').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = b.dataset.src;
      f.title = b.dataset.title;
      f.loading = 'lazy';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      b.parentNode.replaceWith(f);
    });
  });

  /* Phones: the WhatsApp button slides away while reading (scrolling down) and comes
     back when scrolling up, so it doesn't sit on top of text and buttons */
  var wa = $('.wa-float');
  if (wa) {
    var phone = window.matchMedia('(max-width: 600px)'), lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var yNow = window.scrollY;
      if (!phone.matches) { wa.classList.remove('is-tucked'); lastY = yNow; return; }
      if (Math.abs(yNow - lastY) < 8) return;
      wa.classList.toggle('is-tucked', yNow > lastY && yNow > 200);
      lastY = yNow;
    }, { passive: true });
  }

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
