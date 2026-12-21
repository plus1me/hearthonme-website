/* HeartOnMe - progressive enhancements. No dependencies.
   Nothing here is required to read the site: the motion layer is gated on
   html.hom-anim, which the inline script in each page's <head> only sets when JS runs and the
   visitor has not asked for reduced motion. */
(function () {
  'use strict';

  var root = document.documentElement;
  var animate = root.classList.contains('hom-anim') &&
                'IntersectionObserver' in window;

  /* ====================================================================
     1. Mobile navigation
     ==================================================================== */
  var burger = document.querySelector('.hom-burger');
  var nav = document.getElementById('hom-nav');

  if (burger && nav) {
    var setOpen = function (open) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
    };

    burger.addEventListener('click', function () {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) { setOpen(false); }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        burger.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024) { setOpen(false); }
    });
  }

  /* ====================================================================
     2. One FAQ answer open at a time, per group
     ==================================================================== */
  document.querySelectorAll('.hom-faq').forEach(function (group) {
    var items = group.querySelectorAll('.hom-faq__item');
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) { return; }
        items.forEach(function (other) {
          if (other !== item) { other.open = false; }
        });
      });
    });
  });

  /* ====================================================================
     3. Jump-nav highlighting (How it works)
     ==================================================================== */
  var jumpLinks = document.querySelectorAll('.hom-jump a');
  if (jumpLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    jumpLinks.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });

    var jumpObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = byId[entry.target.id];
        if (link) { link.classList.toggle('is-current', entry.isIntersecting); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) { jumpObserver.observe(section); }
    });
  }

  /* ====================================================================
     VIP counter: places left, live from Firestore public/launch
     (earlyVip.places - earlyVip.given). The meter stays hidden until the
     number arrives, and the whole strip hides once every place is taken.
     ==================================================================== */
  var vipBox = document.getElementById('vipbox');
  if (vipBox && window.fetch) {
    var VIP_URL = 'https://firestore.googleapis.com/v1/projects/heartonme-ce5bf/databases/(default)/documents/public/launch';
    var vipNum = function (f) { return f ? Number(f.integerValue || f.doubleValue || 0) : 0; };
    fetch(VIP_URL).then(function (r) {
      if (!r.ok) { throw new Error(r.status); }
      return r.json();
    }).then(function (d) {
      var f = d.fields || {};
      var ev = (f.earlyVip && f.earlyVip.mapValue && f.earlyVip.mapValue.fields) || {};
      var places = vipNum(ev.places) || 300;
      var left = Math.max(places - vipNum(ev.given), 0);
      if (!left) { vipBox.hidden = true; return; }

      var strip = vipBox.querySelector('.hom-vip');
      var num = document.getElementById('vipLeft');
      strip.style.setProperty('--fill', Math.min(100, left / places * 100) + '%');
      num.textContent = left;
      document.getElementById('vipLeftRow').hidden = false;
      // strip already on screen: count up now (otherwise reveal() does it)
      if (animate && strip.classList.contains('is-in')) { num.textContent = '0'; countUp(num, left, 1400); }
    }).catch(function () { /* offline or blocked: the meter just stays hidden */ });
  }

  if (!animate) { return; }

  /* ====================================================================
     4. Hero headline: split into words and stagger them in
     Only top-level text nodes are split. Elements such as the .hom-mark
     span stay whole, because its gold brush ::after spans the full phrase
     and would break if the phrase were cut into separate words.
     ==================================================================== */
  var heroHeading = document.querySelector('.hom-hero__copy h1');
  var wordDelayEnd = 0;

  if (heroHeading) {
    var units = [];

    Array.prototype.slice.call(heroHeading.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var words = node.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        words.forEach(function (w) {
          if (!w.trim()) { frag.appendChild(document.createTextNode(w)); return; }
          var span = document.createElement('span');
          span.className = 'hom-word';
          span.textContent = w;
          frag.appendChild(span);
          units.push(span);
        });
        heroHeading.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') {
        node.classList.add('hom-word');
        units.push(node);
      }
    });

    units.forEach(function (el, i) {
      var d = 90 + i * 85;
      el.style.setProperty('--d', d + 'ms');
      wordDelayEnd = Math.max(wordDelayEnd, d + 750);
    });

    // the brush stroke paints in just as the last word settles
    var mark = heroHeading.querySelector('.hom-mark');
    if (mark) { mark.style.setProperty('--brush', (wordDelayEnd - 180) + 'ms'); }
  }

  /* hero supporting elements follow the words */
  var heroFollow = [
    ['.hom-hero__lead', 120],
    ['.hom-hero__actions', 220],
    ['.hom-getapp', 300],
    ['.hom-hero__media', 60]
  ];
  heroFollow.forEach(function (pair) {
    var el = document.querySelector(pair[0]);
    if (el) { el.style.setProperty('--d', (wordDelayEnd * 0.55 + pair[1]) + 'ms'); }
  });

  var pillsWrap = document.querySelector('.hom-pills');
  if (pillsWrap) {
    pillsWrap.style.setProperty('--d', (wordDelayEnd * 0.55 + 300) + 'ms');
    pillsWrap.querySelectorAll('li').forEach(function (li, i) {
      li.style.setProperty('--d', (wordDelayEnd * 0.55 + 380 + i * 110) + 'ms');
    });
  }

  /* ====================================================================
     5. Tag everything that should reveal on scroll
     Done here rather than in the templates so the markup stays clean and
     a no-JS visitor is never served hidden elements.
     ==================================================================== */
  var revealMap = [
    ['.hom-bighead', 'up'],
    ['.hom-sectionhead', 'up'],
    ['.hom-story__copy', 'up'],
    ['.hom-split__copy', 'left'],
    ['.hom-split .hom-photo', 'right'],
    ['.hom-section .hom-photo', 'zoom'],
    ['.hom-tile', 'up'],
    ['.hom-flow li', 'up'],
    ['.hom-ledger li', 'up'],
    ['.hom-styles li', 'zoom'],
    ['.hom-note', 'up'],
    ['.hom-faq__item', 'up'],
    ['.hom-prose > h2', 'up'],
    ['.hom-numlist li', 'left'],
    ['.hom-deflist > div', 'up'],
    ['.hom-ctaband__inner > *', 'up'],
    ['.hom-datepanel-wrap', 'right'],
    ['.hom-pagehero__lead', 'up']
  ];

  revealMap.forEach(function (pair) {
    document.querySelectorAll(pair[0]).forEach(function (el) {
      if (!el.hasAttribute('data-reveal') && !el.closest('.hom-hero')) {
        el.setAttribute('data-reveal', pair[1]);
      }
    });
  });

  /* stagger siblings inside each group so grids cascade rather than pop */
  function stagger(selector, step) {
    document.querySelectorAll(selector).forEach(function (el) {
      // index within its own parent, so each grid cascades from its first cell
      var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', (idx * step) + 'ms');
    });
  }
  stagger('.hom-tile', 90);
  stagger('.hom-flow li', 80);
  stagger('.hom-ledger li', 80);
  stagger('.hom-styles li', 55);
  stagger('.hom-faq__item', 60);
  stagger('.hom-numlist li', 70);
  stagger('.hom-deflist > div', 80);

  document.querySelectorAll('.hom-steps__list > li').forEach(function (el, i) {
    el.style.setProperty('--d', (i * 110) + 'ms');
  });
  document.querySelectorAll('.hom-hearts > div').forEach(function (el, i) {
    el.style.setProperty('--d', (300 + i * 260) + 'ms');
  });

  /* ====================================================================
     6. Heart line: measure each path so it can draw itself
     ==================================================================== */
  document.querySelectorAll('.hom-heartline__draw').forEach(function (path) {
    try {
      path.style.setProperty('--len', Math.ceil(path.getTotalLength()));
    } catch (e) { /* getTotalLength unsupported - line just appears */ }
  });

  /* ====================================================================
     7. VIP meter: count the number up (the bar width is --fill, set by
        the VIP counter above)
     ==================================================================== */

  function countUp(el, target, duration) {
    var start = null;
    function tick(now) {
      if (start === null) { start = now; }
      var p = Math.min((now - start) / duration, 1);
      // ease-out so it decelerates into the final number
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString();
      if (p < 1) { requestAnimationFrame(tick); }
    }
    requestAnimationFrame(tick);
  }

  /* ====================================================================
     8. The observer that drives all of it
     ==================================================================== */
  var pending = [];

  function reveal(el) {
    var i = pending.indexOf(el);
    if (i === -1) { return; }          // already done
    pending.splice(i, 1);
    io.unobserve(el);

    el.classList.add('is-in');

    // a mark inside a revealed heading paints its brush stroke
    el.querySelectorAll('.hom-mark').forEach(function (m) {
      m.classList.remove('hom-brush-wait');
      m.classList.add('hom-brush-go');
    });

    // the VIP number counts up as the bar fills
    if (el.classList.contains('hom-vip')) {
      var num = el.querySelector('.hom-vip__meter strong');
      if (num) {
        var target = parseInt(num.textContent.replace(/\D/g, ''), 10);
        if (!isNaN(target)) { num.textContent = '0'; countUp(num, target, 1400); }
      }
    }
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { reveal(entry.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

  /* Safety sweep. A fast flick, an anchor jump (the How it works jump nav
     lands mid-page) or a restored scroll position can all leave observer
     callbacks uncalled, which would strand content at opacity 0. This
     reveals anything already at or above the fold that the observer missed.
     It only ever walks the shrinking pending list, and unhooks itself once
     that list is empty. */
  var sweepQueued = false;
  function sweep() {
    sweepQueued = false;
    for (var i = pending.length - 1; i >= 0; i--) {
      var el = pending[i];
      if (el.getBoundingClientRect().top < window.innerHeight * 0.88) { reveal(el); }
    }
    if (!pending.length) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  }
  function onScroll() {
    if (sweepQueued) { return; }
    sweepQueued = true;
    requestAnimationFrame(sweep);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // headline marks outside the hero start hidden, then paint in on reveal
  document.querySelectorAll('.hom-bighead .hom-mark, .hom-sectionhead .hom-mark, .hom-story__copy .hom-mark, .hom-split__copy .hom-mark, .hom-steps__intro .hom-mark')
    .forEach(function (m) { m.classList.add('hom-brush-wait'); });

  [
    '[data-reveal]',
    '.hom-photo',
    '.hom-story',
    '.hom-steps',
    '.hom-vip',
    '.hom-heartline',
    '.hom-card--static'
  ].forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      if (pending.indexOf(el) !== -1) { return; }   // matched two selectors
      pending.push(el);
      io.observe(el);
    });
  });

  // run once up front: covers an anchor-jump landing and a restored scroll
  onScroll();
})();
