(function () {
  'use strict';

  var track = document.getElementById('track');
  var deck = document.getElementById('deck');
  var slides = Array.prototype.slice.call(track.querySelectorAll('.slide'));
  var counter = document.getElementById('counter');
  var sectionLabel = document.getElementById('sectionLabel');
  var dotsWrap = document.getElementById('dots');
  var prevBtn = document.getElementById('prev');
  var nextBtn = document.getElementById('next');
  var total = slides.length;
  var index = 0;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  // build dots
  slides.forEach(function (slide, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', 'Slide ' + (i + 1) + ': ' + (slide.dataset.section || ''));
    b.addEventListener('click', function () { go(i); });
    dotsWrap.appendChild(b);
  });
  var dots = Array.prototype.slice.call(dotsWrap.children);

  function width() { return deck.clientWidth; }

  function paint(i, offsetPx) {
    track.style.transform = 'translate3d(' + (-i * width() + (offsetPx || 0)) + 'px,0,0)';
  }

  function go(i, opts) {
    index = Math.max(0, Math.min(total - 1, i));
    track.classList.remove('is-dragging');
    paint(index, 0);
    update();
    if (!opts || !opts.silent) {
      try { history.replaceState(null, '', '#' + (index + 1)); } catch (e) {}
    }
  }

  function update() {
    var slide = slides[index];
    counter.textContent = pad(index + 1) + ' / ' + pad(total);
    sectionLabel.textContent = slide.dataset.section || '';
    document.body.classList.toggle('on-dark', slide.classList.contains('slide--dark'));
    dots.forEach(function (d, i) { d.setAttribute('aria-selected', i === index ? 'true' : 'false'); });
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === total - 1;
  }

  function next() { go(index + 1); }
  function prev() { go(index - 1); }

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  // keyboard
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ':
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp':
        e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(total - 1); break;
    }
  });

  // wheel (desktop / trackpads)
  var wheelLock = 0;
  deck.addEventListener('wheel', function (e) {
    var dx = e.deltaX, dy = e.deltaY;
    if (Math.abs(dx) < Math.abs(dy)) dx = dy;
    if (Math.abs(dx) < 8) return;
    e.preventDefault();
    var now = Date.now();
    if (now < wheelLock) return;
    wheelLock = now + 620;
    if (dx > 0) next(); else prev();
  }, { passive: false });

  // drag / swipe
  var dragging = false, startX = 0, startY = 0, dx = 0, startTime = 0, locked = null, moved = false;

  deck.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('.arrow, .dot')) return;
    dragging = true; locked = null; moved = false;
    startX = e.clientX; startY = e.clientY; dx = 0; startTime = Date.now();
    track.classList.add('is-dragging');
  });

  deck.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var mx = e.clientX - startX, my = e.clientY - startY;
    if (locked === null) {
      if (Math.abs(mx) < 6 && Math.abs(my) < 6) return;
      locked = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (locked === 'y') { dragging = false; track.classList.remove('is-dragging'); return; }
    }
    if (locked !== 'x') return;
    dx = mx;
    if (Math.abs(dx) > 8) moved = true;
    if ((index === 0 && dx > 0) || (index === total - 1 && dx < 0)) dx *= 0.32;
    paint(index, dx);
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
    var dt = Math.max(1, Date.now() - startTime);
    var velocity = Math.abs(dx) / dt;
    var threshold = Math.max(42, width() * 0.12);
    if (dx < -threshold || (dx < -18 && velocity > 0.45)) next();
    else if (dx > threshold || (dx > 18 && velocity > 0.45)) prev();
    else go(index, { silent: true });
    dx = 0;
  }

  deck.addEventListener('pointerup', endDrag);
  deck.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', function () { if (dragging) { dragging = false; go(index, { silent: true }); } });

  // a swipe that ends on a link should not open it
  deck.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);

  window.addEventListener('resize', function () { paint(index, 0); });

  // land on the right slide without animating from the first one
  track.style.transition = 'none';
  var start = parseInt((location.hash || '').replace('#', ''), 10);
  go(isFinite(start) && start >= 1 && start <= total ? start - 1 : 0, { silent: true });
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { track.style.transition = ''; });
  });
})();
