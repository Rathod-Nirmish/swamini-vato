/* ════════════════════════════════════════════════════
   app.js  —  સ્વામીની વાતો
   ════════════════════════════════════════════════════ */
(function () {
  'use strict';

  // ── Constants ──────────────────────────────────────
  const HIDE_DELAY      = 3000; // ms before chrome auto-hides on mobile
  const SWIPE_THRESHOLD = 50;   // px horizontal delta to trigger swipe nav
  const FONT_MIN        = 14;
  const FONT_MAX        = 44;
  const FONT_STEP       = 2;
  const FADE_MS         = 200;  // content crossfade duration

  const TIMER_OPTIONS = [
    { value: 120, shortLabel: '2 મિ.',  selectValue: '120' },
    { value: 300, shortLabel: '5 મિ.',  selectValue: '300' },
    { value: 600, shortLabel: '10 મિ.', selectValue: '600' },
  ];

  // ── State ──────────────────────────────────────────
  const items       = window.vatoList || [];
  let currentIndex  = 0;
  let fontSize      = 22;          // px
  let timerOptIdx   = 0;
  let timerDuration = TIMER_OPTIONS[0].value;
  let timeRemaining = timerDuration;
  let timerInterval = null;
  let hideTimeout   = null;
  let touchStartX   = 0;
  let touchStartY   = 0;

  // ── DOM refs ────────────────────────────────────────
  const headerEl       = document.getElementById('header');
  const mainEl         = document.getElementById('main');
  const footerEl       = document.getElementById('footer');
  const contentEl      = document.getElementById('content');
  const counterEl      = document.getElementById('itemCounter');
  const progressEl     = document.getElementById('progressFill');
  const timerDisplayEl = document.getElementById('timerDisplay');
  const timerSelectEl  = document.getElementById('timerSelect');
  const timerBtnEl     = document.getElementById('timerBtn');
  const prevBtnEl      = document.getElementById('prevBtn');
  const nextBtnEl      = document.getElementById('nextBtn');
  const fontDecEl      = document.getElementById('fontDecrease');
  const fontIncEl      = document.getElementById('fontIncrease');
  const jumpSelectEl   = document.getElementById('jumpSelect');

  // ── Helpers ─────────────────────────────────────────
  function isMobile() { return window.innerWidth <= 600; }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // ── Chrome auto-hide (mobile only) ──────────────────
  function showChrome() {
    headerEl.classList.remove('chrome-hidden');
    footerEl.classList.remove('chrome-hidden');
    mainEl.classList.add('chrome-visible');
    scheduleHide();
  }

  function hideChrome() {
    headerEl.classList.add('chrome-hidden');
    footerEl.classList.add('chrome-hidden');
    mainEl.classList.remove('chrome-visible');
  }

  function scheduleHide() {
    clearTimeout(hideTimeout);
    if (isMobile()) {
      hideTimeout = setTimeout(hideChrome, HIDE_DELAY);
    }
  }

  /** Call on any user interaction on mobile to keep chrome visible */
  function touchWake() {
    if (isMobile()) showChrome();
  }

  // ── CSS variable heights (so padding matches real element sizes) ──
  function syncCSSHeights() {
    if (!isMobile()) return;
    const hh = headerEl.getBoundingClientRect().height;
    const fh = footerEl.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--header-height', hh + 'px');
    document.documentElement.style.setProperty('--footer-height', fh + 'px');
  }

  // ── Jump-to dropdown ─────────────────────────────────
  function buildJumpSelect() {
    jumpSelectEl.innerHTML = '';
    items.forEach((text, i) => {
      const preview = text.length > 32 ? text.substring(0, 32) + '…' : text;
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `${i + 1}.  ${preview}`;
      jumpSelectEl.appendChild(opt);
    });
  }

  // ── Render ──────────────────────────────────────────
  function render() {
    if (items.length === 0) {
      contentEl.textContent = 'કોઈ વાત મળી નથી.';
      counterEl.textContent = '0 / 0';
      return;
    }
    contentEl.textContent = items[currentIndex];
    counterEl.textContent = `${currentIndex + 1} / ${items.length}`;
    jumpSelectEl.value = currentIndex;
  }

  function renderWithFade(changeFn) {
    contentEl.classList.add('fading');
    setTimeout(() => {
      changeFn();
      render();
      contentEl.classList.remove('fading');
    }, FADE_MS);
  }

  // ── Font size ────────────────────────────────────────
  function applyFontSize() {
    contentEl.style.fontSize = fontSize + 'px';
  }

  // ── Progress bar ─────────────────────────────────────
  function updateProgress() {
    const pct = ((timerDuration - timeRemaining) / timerDuration) * 100;
    progressEl.style.width = pct + '%';
    timerDisplayEl.textContent = formatTime(timeRemaining);
  }

  // ── Timer ─────────────────────────────────────────────
  function startTimer() {
    clearInterval(timerInterval);
    timeRemaining = timerDuration;

    // Reset bar instantly (no animation), then re-enable
    progressEl.style.transition = 'none';
    progressEl.style.width = '0%';
    timerDisplayEl.textContent = formatTime(timeRemaining);
    requestAnimationFrame(() => {
      progressEl.style.transition = 'width 1s linear';
    });

    timerInterval = setInterval(() => {
      timeRemaining--;
      updateProgress();
      if (timeRemaining <= 0) goNext(true);
    }, 1000);
  }

  // ── Navigation ────────────────────────────────────────
  function goNext(auto = false) {
    if (items.length === 0) return;
    if (!auto) touchWake();
    renderWithFade(() => {
      currentIndex = (currentIndex + 1) % items.length;
    });
    startTimer();
  }

  function goPrev() {
    if (items.length === 0) return;
    touchWake();
    renderWithFade(() => {
      currentIndex = (currentIndex - 1 + items.length) % items.length;
    });
    startTimer();
  }

  // ── Timer option helpers ──────────────────────────────
  function applyTimerOption(idx) {
    timerOptIdx   = idx;
    timerDuration = TIMER_OPTIONS[idx].value;
    timerBtnEl.textContent   = TIMER_OPTIONS[idx].shortLabel;
    timerSelectEl.value      = TIMER_OPTIONS[idx].selectValue;
    startTimer();
    touchWake();
  }

  // ── Swipe gesture detection ───────────────────────────
  mainEl.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchWake();
  }, { passive: true });

  mainEl.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    // Only handle dominant horizontal swipes
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_THRESHOLD) {
      if (dx > 0) goPrev();  // swipe right → previous
      else        goNext();  // swipe left  → next
    }
  }, { passive: true });

  // Tap on content (not a swipe) also wakes chrome
  mainEl.addEventListener('click', touchWake);

  // ── Button event listeners ────────────────────────────
  nextBtnEl.addEventListener('click', () => goNext());
  prevBtnEl.addEventListener('click', goPrev);

  fontIncEl.addEventListener('click', () => {
    if (fontSize < FONT_MAX) { fontSize += FONT_STEP; applyFontSize(); }
    touchWake();
  });
  fontDecEl.addEventListener('click', () => {
    if (fontSize > FONT_MIN) { fontSize -= FONT_STEP; applyFontSize(); }
    touchWake();
  });

  // Desktop dropdown
  timerSelectEl.addEventListener('change', () => {
    const val = parseInt(timerSelectEl.value, 10);
    const idx = TIMER_OPTIONS.findIndex(o => o.value === val);
    if (idx !== -1) applyTimerOption(idx);
  });

  // Mobile cycle button
  timerBtnEl.addEventListener('click', () => {
    applyTimerOption((timerOptIdx + 1) % TIMER_OPTIONS.length);
  });

  // Jump-to select
  jumpSelectEl.addEventListener('change', () => {
    const idx = parseInt(jumpSelectEl.value, 10);
    if (!isNaN(idx) && idx !== currentIndex) {
      touchWake();
      renderWithFade(() => { currentIndex = idx; });
      startTimer();
    }
  });

  // ── Resize: recalculate heights & chrome state ────────
  window.addEventListener('resize', () => {
    if (isMobile()) {
      syncCSSHeights();
      showChrome();
    } else {
      clearTimeout(hideTimeout);
      headerEl.classList.remove('chrome-hidden');
      footerEl.classList.remove('chrome-hidden');
      mainEl.classList.remove('chrome-visible');
    }
  });

  // ── Init ─────────────────────────────────────────────
  buildJumpSelect();
  syncCSSHeights();   // must run before showChrome so padding is correct
  render();
  applyFontSize();
  startTimer();

  if (isMobile()) {
    showChrome();     // visible on load, then auto-hides after HIDE_DELAY
  }

})();
