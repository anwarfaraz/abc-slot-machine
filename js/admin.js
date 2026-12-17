/*
 * "Edit ABC lists" dialog: edit, add and remove items per wheel, and browse all combinations.
 * Works on a draft copy; nothing changes until "Save".
 */
window.ABC = window.ABC || {};

ABC.admin = (function () {
  const KEYS = ['A', 'B', 'C'];
  let modal;
  let body;
  let errorEl;
  let draft;
  let activeTab = 'A';
  let options;
  let lastFocus = null;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'className') node.className = attrs[k];
      else if (k in node && typeof attrs[k] !== 'string') node[k] = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function nextId(key) {
    const max = draft[key].reduce(function (m, item) {
      const n = parseInt(String(item.id).replace(/^\D+/, ''), 10);
      return isNaN(n) ? m : Math.max(m, n);
    }, 0);
    return key + (max + 1);
  }

  function field(label, name, value, multiline) {
    const input = multiline
      ? el('textarea', { rows: '2', 'data-field': name })
      : el('input', { type: 'text', 'data-field': name });
    input.value = value || '';
    return el('label', { className: multiline ? 'field field--wide' : 'field' }, [el('span', { text: label }), input]);
  }

  function renderList(key) {
    const meta = ABC.wheelMeta[key];
    const wrap = el('div', { className: 'editor-list' });
    wrap.appendChild(el('p', { className: 'editor-hint', text: 'Wheel ' + key + ' \u2013 ' + meta.plural + '. The label is shown on the reel; the other fields are used in the scenario panel.' }));

    draft[key].forEach(function (item, idx) {
      const flag = el('input', { type: 'checkbox', 'data-field': 'flag' });
      flag.checked = !!item.flag;
      const fields = el('div', { className: 'item-fields' }, [
        field('Label (reel text)', 'label', item.label, false),
        field('Description', 'description', item.description, true),
        meta.hasSituation ? field('Workplace situation', 'situation', item.situation, true) : null,
        el('label', { className: 'check' }, [flag, el('span', { text: meta.flagLabel })])
      ]);
      const remove = el('button', {
        type: 'button', className: 'icon-btn danger', 'data-action': 'remove',
        'aria-label': 'Remove ' + item.id, title: draft[key].length === 1 ? 'A wheel needs at least one item' : 'Remove item', text: '\u2715'
      });
      remove.disabled = draft[key].length === 1;
      wrap.appendChild(el('div', { className: 'item-row', 'data-key': key, 'data-idx': String(idx) }, [
        el('span', { className: 'item-id', text: item.id }), fields, remove
      ]));
    });

    wrap.appendChild(el('button', { type: 'button', className: 'btn-add', 'data-action': 'add', 'data-key': key, text: '+ Add ' + meta.title.toLowerCase() }));
    return wrap;
  }

  function renderCombos() {
    const total = ABC.scenario.totalCombinations(draft);
    const wrap = el('div', { className: 'combo-wrap' });
    wrap.appendChild(el('p', { className: 'editor-hint', text: total + ' combinations (' + draft.A.length + ' \u00d7 ' + draft.B.length + ' \u00d7 ' + draft.C.length + '). Tick \u201cJackpot\u201d to make a line-up pay out the jackpot. Use \u201cSpin to\u201d to land the machine on a specific scenario for your workshop (this also saves your changes).' }));
    const tbody = el('tbody');
    draft.B.forEach(function (b, bi) {
      draft.A.forEach(function (a, ai) {
        draft.C.forEach(function (c, ci) {
          const s = ABC.scenario.build(draft, { A: ai, B: bi, C: ci });
          const jackpot = el('input', { type: 'checkbox', 'data-jackpot-ids': a.id + ',' + b.id + ',' + c.id, 'aria-label': 'Jackpot for combination ' + s.number });
          jackpot.checked = s.outcome.kind === 'jackpot';
          tbody.appendChild(el('tr', {}, [
            el('td', { className: 'num', text: String(s.number) }),
            el('td', { text: a.id + ' \u2013 ' + a.label }),
            el('td', { text: b.id + ' \u2013 ' + b.label }),
            el('td', { text: c.id + ' \u2013 ' + c.label }),
            el('td', {}, [el('span', { className: 'mini-badge kind-' + s.outcome.kind, text: s.outcome.badge })]),
            el('td', { className: 'jackpot-cell' }, [jackpot]),
            el('td', {}, [el('button', { type: 'button', className: 'btn-spin-to', 'data-action': 'spin-to', 'data-combo': ai + ',' + bi + ',' + ci, text: 'Spin to' })])
          ]));
        });
      });
    });
    const head = el('thead', {}, [el('tr', {}, ['#', 'Antecedent (A)', 'Behaviour (B)', 'Consequence (C)', 'Outcome', 'Jackpot', ''].map(function (h) {
      return el('th', { text: h });
    }))]);
    wrap.appendChild(el('div', { className: 'table-scroll' }, [el('table', { className: 'combo-table' }, [head, tbody])]));
    return wrap;
  }

  function itemSelect(key, value, rowIdx, slot) {
    const select = el('select', { 'data-jp-row': String(rowIdx), 'data-jp-slot': String(slot), 'aria-label': ABC.wheelMeta[key].title });
    draft[key].forEach(function (item) {
      select.appendChild(el('option', { value: item.id, text: item.id + ' \u2013 ' + (item.label || '(no label)') }));
    });
    if (!draft[key].some(function (item) { return item.id === value; })) {
      select.appendChild(el('option', { value: value, text: value + ' \u2013 (removed item)' }));
    }
    select.value = value;
    return el('label', { className: 'field' }, [el('span', { text: key + ' \u00b7 ' + ABC.wheelMeta[key].title }), select]);
  }

  function renderJackpots() {
    const wrap = el('div', { className: 'jackpot-list' });
    wrap.appendChild(el('p', { className: 'editor-hint', text: 'When the reels line up on one of these combinations, the machine pays out the Safety Culture Jackpot (confetti, flashing lights and fanfare).' }));
    if (!draft.jackpots.length) {
      wrap.appendChild(el('p', { className: 'empty-hint', text: 'No jackpot line-ups yet \u2013 add one below.' }));
    }
    draft.jackpots.forEach(function (j, idx) {
      wrap.appendChild(el('div', { className: 'jackpot-row', 'data-jp-idx': String(idx) }, [
        el('span', { className: 'item-id jackpot-id', text: '\u2605 ' + (idx + 1) }),
        itemSelect('A', j[0], idx, 0),
        itemSelect('B', j[1], idx, 1),
        itemSelect('C', j[2], idx, 2),
        el('button', { type: 'button', className: 'icon-btn danger', 'data-action': 'remove-jackpot', 'aria-label': 'Remove jackpot ' + (idx + 1), text: '\u2715' })
      ]));
    });
    wrap.appendChild(el('button', { type: 'button', className: 'btn-add', 'data-action': 'add-jackpot', text: '+ Add jackpot line-up' }));
    return wrap;
  }

  function render() {
    modal.querySelectorAll('[data-tab]').forEach(function (tab) {
      const active = tab.getAttribute('data-tab') === activeTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    let view;
    if (activeTab === 'combos') view = renderCombos();
    else if (activeTab === 'jackpots') view = renderJackpots();
    else view = renderList(activeTab);
    body.replaceChildren(view);
  }

  function validate() {
    for (const key of KEYS) {
      for (let i = 0; i < draft[key].length; i++) {
        const item = draft[key][i];
        item.label = (item.label || '').trim();
        if (!item.label) return { key: key, idx: i, message: item.id + ' needs a label.' };
      }
    }
    return null;
  }

  // Drop jackpots that point at removed items, and duplicates.
  function cleanJackpots() {
    const seen = {};
    draft.jackpots = draft.jackpots.filter(function (j) {
      const valid = KEYS.every(function (key, i) {
        return draft[key].some(function (item) { return item.id === j[i]; });
      });
      const sig = j.join('|');
      if (!valid || seen[sig]) return false;
      seen[sig] = true;
      return true;
    });
  }

  function save() {
    const problem = validate();
    if (problem) {
      activeTab = problem.key;
      render();
      errorEl.textContent = problem.message;
      const input = body.querySelector('.item-row[data-idx="' + problem.idx + '"] [data-field="label"]');
      if (input) input.focus();
      return false;
    }
    cleanJackpots();
    options.onSave(ABC.storage.clone(draft));
    return true;
  }

  function open(tab) {
    lastFocus = document.activeElement;
    draft = ABC.storage.clone(options.getContent());
    if (!Array.isArray(draft.jackpots)) draft.jackpots = [];
    activeTab = tab || 'A';
    errorEl.textContent = '';
    render();
    modal.hidden = false;
    document.body.classList.add('modal-open');
    modal.querySelector('[data-tab="' + activeTab + '"]').focus();
  }

  function close() {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus) lastFocus.focus();
  }

  function toggleJackpot(input) {
    const ids = input.getAttribute('data-jackpot-ids').split(',');
    const sig = ids.join('|');
    const exists = draft.jackpots.some(function (j) { return j.join('|') === sig; });
    if (input.checked && !exists) draft.jackpots.push(ids);
    if (!input.checked && exists) draft.jackpots = draft.jackpots.filter(function (j) { return j.join('|') !== sig; });

    const row = input.closest('tr');
    const badge = row.querySelector('.mini-badge');
    const idx = KEYS.map(function (key, i) {
      return draft[key].findIndex(function (item) { return item.id === ids[i]; });
    });
    const s = ABC.scenario.build(draft, { A: idx[0], B: idx[1], C: idx[2] });
    badge.className = 'mini-badge kind-' + s.outcome.kind;
    badge.textContent = s.outcome.badge;
  }

  function onInput(e) {
    if (e.target.hasAttribute('data-jackpot-ids')) {
      toggleJackpot(e.target);
      return;
    }
    if (e.target.hasAttribute('data-jp-row')) {
      draft.jackpots[Number(e.target.getAttribute('data-jp-row'))][Number(e.target.getAttribute('data-jp-slot'))] = e.target.value;
      return;
    }
    const name = e.target.getAttribute('data-field');
    const row = e.target.closest('.item-row');
    if (!name || !row) return;
    const item = draft[row.getAttribute('data-key')][Number(row.getAttribute('data-idx'))];
    item[name] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    errorEl.textContent = '';
  }

  function onClick(e) {
    const target = e.target.closest('[data-action], [data-tab]');
    if (!target) {
      if (e.target === modal) close();
      return;
    }
    if (ABC.sound) ABC.sound.click();
    const tab = target.getAttribute('data-tab');
    if (tab) { activeTab = tab; render(); return; }

    const action = target.getAttribute('data-action');
    if (action === 'add') {
      const key = target.getAttribute('data-key');
      draft[key].push({ id: nextId(key), label: '', description: '', situation: '', flag: false });
      render();
      const inputs = body.querySelectorAll('[data-field="label"]');
      inputs[inputs.length - 1].focus();
    } else if (action === 'remove') {
      const row = target.closest('.item-row');
      const key = row.getAttribute('data-key');
      if (draft[key].length > 1) {
        draft[key].splice(Number(row.getAttribute('data-idx')), 1);
        render();
      }
    } else if (action === 'add-jackpot') {
      draft.jackpots.push([draft.A[0].id, draft.B[0].id, draft.C[0].id]);
      render();
    } else if (action === 'remove-jackpot') {
      draft.jackpots.splice(Number(target.closest('.jackpot-row').getAttribute('data-jp-idx')), 1);
      render();
    } else if (action === 'spin-to') {
      const combo = target.getAttribute('data-combo').split(',').map(Number);
      if (save()) {
        close();
        options.onSpinTo(combo);
      }
    } else if (action === 'save') {
      if (save()) close();
    } else if (action === 'cancel') {
      close();
    } else if (action === 'reset') {
      if (window.confirm('Reset the ABC lists and jackpot combinations to the default workshop content? Unsaved changes will be lost.')) {
        draft = ABC.storage.clone(ABC.defaults);
        render();
      }
    }
  }

  return {
    init: function (modalEl, opts) {
      modal = modalEl;
      options = opts;
      body = modal.querySelector('.modal-body');
      errorEl = modal.querySelector('.modal-error');
      modal.addEventListener('input', onInput);
      modal.addEventListener('change', onInput);
      modal.addEventListener('click', onClick);
      modal.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
      });
    },
    open: open,
    close: close
  };
})();
