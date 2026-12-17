/* Wires the modules together: reels, lever, sound, results panel and the editor. */
(function () {
  const KEYS = ['A', 'B', 'C'];
  const DURATIONS = [1800, 2450, 3100];
  const OUTCOME_ICONS = { jackpot: '\uD83C\uDF89', good: '\u2B50', learn: '\uD83D\uDCA1', warn: '\u26A0\uFE0F' };

  const $ = function (sel) { return document.querySelector(sel); };

  let content = ABC.storage.loadContent();
  let spinning = false;
  let pendingTargets = null;
  let winTimer = null;
  let spinCount = 0;
  let jackpotCount = 0;

  const machine = $('#machine');
  const menuBtn = $('#menuBtn');
  const menuList = $('#menuList');
  const muteBtn = $('#muteBtn');
  const banner = $('#winBanner');
  const resultCard = $('#resultCard');
  const canvas = $('#confettiCanvas');

  const reels = KEYS.map(function (key) {
    return new ABC.Reel(document.querySelector('.reel-window[data-wheel="' + key + '"]'));
  });

  const lever = new ABC.Lever($('#lever'), function () {
    const targets = pendingTargets;
    pendingTargets = null;
    spin(targets);
  });

  function applyContent() {
    reels.forEach(function (reel, i) { reel.setItems(content[KEYS[i]]); });
  }

  function showIdleBanner() {
    banner.className = 'win-banner kind-idle';
    banner.querySelector('.win-banner-text').textContent = 'Pull the lever to spin';
  }

  function setCounter(el, value) {
    el.textContent = String(Math.min(value, 999)).padStart(3, '0');
  }

  function setControlsEnabled(enabled) {
    menuBtn.disabled = !enabled;
    lever.enabled = enabled;
    if (!enabled) closeMenu();
  }

  function openMenu() {
    menuList.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuList.querySelector('[role="menuitem"]').focus();
  }

  function closeMenu() {
    menuList.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  function requestSpin(targets) {
    if (spinning || lever.animating) return;
    pendingTargets = targets || null;
    lever.pull();
  }

  function spin(forced) {
    if (spinning) return;
    spinning = true;
    clearTimeout(winTimer);
    document.body.classList.remove('is-win');
    document.body.classList.add('is-spinning');
    machine.removeAttribute('data-outcome');
    banner.className = 'win-banner kind-spinning';
    banner.querySelector('.win-banner-text').textContent = 'Good luck\u2026';
    setCounter($('#spinCount'), ++spinCount);
    resultCard.classList.add('is-stale');
    setControlsEnabled(false);

    const targets = forced || KEYS.map(function (key) {
      return Math.floor(Math.random() * content[key].length);
    });

    Promise.all(reels.map(function (reel, i) {
      return reel.spin(targets[i], {
        duration: DURATIONS[i],
        minItems: 16 + i * 6,
        onTick: ABC.sound.tick
      }).then(function () {
        ABC.sound.reelStop(i);
        reel.el.parentElement.classList.add('is-stopped');
        setTimeout(function () { reel.el.parentElement.classList.remove('is-stopped'); }, 300);
      });
    })).then(function () {
      finish({ A: targets[0], B: targets[1], C: targets[2] });
    });
  }

  function finish(idx) {
    const s = ABC.scenario.build(content, idx);
    const kind = s.outcome.kind;

    spinning = false;
    document.body.classList.remove('is-spinning');
    setControlsEnabled(true);

    machine.setAttribute('data-outcome', kind);
    banner.className = 'win-banner kind-' + kind;
    banner.querySelector('.win-banner-text').textContent = OUTCOME_ICONS[kind] + ' ' + s.outcome.badge;

    renderResult(s);

    if (kind === 'jackpot') {
      setCounter($('#jackpotCount'), ++jackpotCount);
      ABC.sound.jackpot();
      ABC.confetti.burst(canvas);
    } else if (kind === 'good') {
      ABC.sound.win();
    } else if (kind === 'warn') {
      ABC.sound.warn();
    } else {
      ABC.sound.learn();
    }

    if (kind === 'jackpot' || kind === 'good') {
      document.body.classList.add('is-win');
      winTimer = setTimeout(function () { document.body.classList.remove('is-win'); }, 3200);
    }

    $('#announcer').textContent = s.outcome.badge + '. ' + s.a.label + ', ' + s.b.label + ', ' + s.c.label + '.';
  }

  function fillList(listEl, items) {
    listEl.replaceChildren.apply(listEl, items.map(function (text) {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
  }

  function renderResult(s) {
    resultCard.className = 'result-card kind-' + s.outcome.kind;
    resultCard.hidden = false;

    $('#resultBadge').textContent = OUTCOME_ICONS[s.outcome.kind] + ' ' + s.outcome.badge;
    $('#resultNumber').textContent = 'Combination ' + s.number + ' of ' + s.total;
    $('#resultHeadline').textContent = s.outcome.headline;

    [['A', s.a], ['B', s.b], ['C', s.c]].forEach(function (pair) {
      const card = document.querySelector('.chain-card[data-wheel="' + pair[0] + '"]');
      card.querySelector('.chain-tag').textContent = pair[1].id + ' \u00b7 ' + ABC.wheelMeta[pair[0]].title;
      card.querySelector('.chain-label').textContent = pair[1].label;
      card.querySelector('.chain-desc').textContent = pair[1].description || '';
    });

    $('#storyA').textContent = s.situationA;
    $('#storyB').textContent = s.situationB;
    $('#storyC').textContent = s.consequence.happens;

    const insight = $('#insight');
    insight.className = 'insight dir-' + s.consequence.direction;
    $('#insightIcon').textContent = s.consequence.direction === 'up' ? '\u2191' : '\u2193';
    $('#insightText').textContent = s.consequence.effect;

    const notes = s.notes.slice();
    if (s.surprise) notes.unshift(s.surprise);
    fillList($('#resultNotes'), notes);
    $('#resultNotes').hidden = notes.length === 0;

    fillList($('#discussionList'), ABC.discussionQuestions);
    fillList($('#walkList'), s.walk);
    fillList($('#reflectionList'), ABC.leaderReflection);

    $('#walkPanel').hidden = true;
    $('#walkBtn').setAttribute('aria-expanded', 'false');
    resultCard.classList.remove('is-stale');
  }

  function updateMuteButton() {
    const muted = ABC.sound.isMuted();
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.querySelector('.icon-on').hidden = muted;
    muteBtn.querySelector('.icon-off').hidden = !muted;
    muteBtn.querySelector('.mute-label').textContent = muted ? 'Sound off' : 'Sound on';
    muteBtn.title = muted ? 'Turn sound on (M)' : 'Mute sound (M)';
  }

  function toggleMute() {
    ABC.sound.setMuted(!ABC.sound.isMuted());
    ABC.storage.saveMuted(ABC.sound.isMuted());
    updateMuteButton();
    ABC.sound.click();
  }

  let toastTimer;

  function showToast(message, isError) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.toggle('is-error', !!isError);
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 4000);
  }

  function replaceContent(next) {
    content = next;
    ABC.storage.saveContent(content);
    applyContent();
    resultCard.hidden = true;
    showIdleBanner();
    machine.removeAttribute('data-outcome');
  }

  function exportSettings() {
    const blob = new Blob([ABC.storage.toExportJson(content)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'abc-slot-settings-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
    showToast('Settings exported. Share the file so others can import it.');
  }

  function importSettings(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const next = ABC.storage.parseImport(String(reader.result));
        if (!window.confirm('Replace your current ABC lists and jackpot combinations with the imported settings?')) return;
        replaceContent(next);
        showToast('Settings imported: ' + next.A.length + ' \u00d7 ' + next.B.length + ' \u00d7 ' + next.C.length + ' combinations, ' + next.jackpots.length + ' jackpot line-up(s).');
      } catch (err) {
        showToast('Import failed: ' + err.message, true);
      }
    };
    reader.onerror = function () { showToast('Import failed: the file could not be read.', true); };
    reader.readAsText(file);
  }

  function layoutLights() {
    const marquee = $('.marquee');
    ABC.lights.place($('#bulbs'), parseFloat(getComputedStyle(marquee).borderTopLeftRadius) || 100);
    document.querySelectorAll('.side-lights').forEach(ABC.lights.column);
  }

  function init() {
    ABC.sound.setMuted(ABC.storage.loadMuted());
    updateMuteButton();
    applyContent();
    layoutLights();
    ABC.confetti.decorate($('#bgConfetti'), 46);

    ABC.admin.init($('#adminModal'), {
      getContent: function () { return content; },
      onSave: replaceContent,
      onSpinTo: function (combo) { requestSpin(combo); }
    });

    menuBtn.addEventListener('click', function () {
      ABC.sound.click();
      if (menuList.hidden) openMenu(); else closeMenu();
    });
    menuList.addEventListener('click', function (e) {
      const item = e.target.closest('[data-open], [data-menu-action]');
      if (!item) return;
      ABC.sound.click();
      closeMenu();
      const action = item.getAttribute('data-menu-action');
      if (action === 'export') exportSettings();
      else if (action === 'import') $('#importFile').click();
      else ABC.admin.open(item.getAttribute('data-open'));
    });
    $('#importFile').addEventListener('change', function () {
      const file = this.files && this.files[0];
      this.value = '';
      if (file) importSettings(file);
    });
    document.addEventListener('click', function (e) {
      if (!menuList.hidden && !e.target.closest('.menu')) closeMenu();
    });
    menuList.addEventListener('keydown', function (e) {
      const items = Array.prototype.slice.call(menuList.querySelectorAll('[role="menuitem"]'));
      const i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { closeMenu(); menuBtn.focus(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });

    muteBtn.addEventListener('click', toggleMute);
    banner.addEventListener('click', function () {
      if (!resultCard.hidden && /kind-(jackpot|good|learn|warn)/.test(banner.className)) {
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    $('#walkBtn').addEventListener('click', function () {
      const panel = $('#walkPanel');
      panel.hidden = !panel.hidden;
      this.setAttribute('aria-expanded', String(!panel.hidden));
      ABC.sound.click();
    });

    document.addEventListener('keydown', function (e) {
      if (!$('#adminModal').hidden) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (['input', 'textarea', 'button', 'select'].indexOf(tag) !== -1 || e.target.isContentEditable) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        requestSpin();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    });

    let resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!spinning) reels.forEach(function (r) { r.apply(); });
        if (!lever.animating) lever.render();
        layoutLights();
        ABC.confetti.resize(canvas);
      }, 120);
    });
  }

  init();
})();
