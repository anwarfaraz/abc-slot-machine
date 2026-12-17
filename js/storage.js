/* Persists the editable ABC lists and user settings in localStorage. */
window.ABC = window.ABC || {};

ABC.storage = (function () {
  const CONTENT_KEY = 'abc-slot-content-v2';
  const MUTE_KEY = 'abc-slot-muted';

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isValidItem(item) {
    return item && typeof item.id === 'string' && typeof item.label === 'string' && item.label.trim() !== '';
  }

  function isValidContent(content) {
    return content && ['A', 'B', 'C'].every(function (key) {
      return Array.isArray(content[key]) && content[key].length > 0 && content[key].every(isValidItem);
    });
  }

  function safeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* storage unavailable: keep in memory only */ }
  }

  function safeRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  return {
    clone: clone,
    isValidContent: isValidContent,

    // Settings file shared between facilitators via Export / Import.
    toExportJson: function (content) {
      return JSON.stringify({ app: 'abc-safety-slot-machine', version: 1, exportedAt: new Date().toISOString(), content: content }, null, 2);
    },

    parseImport: function (text) {
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error('This file is not valid JSON.');
      }
      const content = data && data.content ? data.content : data;
      if (!isValidContent(content)) {
        throw new Error('This file does not contain valid A, B and C lists.');
      }
      if (!Array.isArray(content.jackpots)) content.jackpots = [];
      return { A: content.A, B: content.B, C: content.C, jackpots: content.jackpots };
    },

    // Used by the single-file build to replace the defaults with a facilitator's exported settings.
    useBakedSettings: function (data) {
      const content = data && data.content ? data.content : data;
      if (!isValidContent(content)) return;
      if (!Array.isArray(content.jackpots)) content.jackpots = clone(ABC.defaults.jackpots);
      ABC.defaults = content;
    },

    loadContent: function () {
      const raw = safeGet(CONTENT_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (isValidContent(parsed)) {
            if (!Array.isArray(parsed.jackpots)) parsed.jackpots = clone(ABC.defaults.jackpots);
            return parsed;
          }
        } catch (e) { /* fall through to defaults */ }
      }
      return clone(ABC.defaults);
    },

    saveContent: function (content) {
      safeSet(CONTENT_KEY, JSON.stringify(content));
    },

    resetContent: function () {
      safeRemove(CONTENT_KEY);
      return clone(ABC.defaults);
    },

    loadMuted: function () {
      return safeGet(MUTE_KEY) === 'true';
    },

    saveMuted: function (muted) {
      safeSet(MUTE_KEY, String(muted));
    }
  };
})();
