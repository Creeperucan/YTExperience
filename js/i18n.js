// Runtime translations so the language can be changed from the settings menu.
globalThis.RRI18n = (() => {
  const LANGUAGE_KEY = 'rr_language';
  const SUPPORTED = ['en', 'tr', 'es', 'fr', 'de', 'pt_BR', 'ru', 'ar', 'hi', 'ja', 'ko', 'zh_CN', 'it', 'id'];
  let messages = {};
  let current = 'en';

  function detect() {
    const ui = (chrome.i18n.getUILanguage() || 'en').replace('-', '_').toLowerCase();
    const exact = SUPPORTED.find(code => code.toLowerCase() === ui);
    if (exact) return exact;
    if (ui.startsWith('zh')) return 'zh_CN';
    return SUPPORTED.find(code => code.toLowerCase() === ui.split('_')[0]) || 'en';
  }

  async function load(language) {
    current = SUPPORTED.includes(language) ? language : detect();

    try {
      const response = await fetch(chrome.runtime.getURL(`_locales/${current}/messages.json`));
      messages = await response.json();
    } catch {
      messages = {};
    }

    return current;
  }

  async function init() {
    try {
      const stored = await chrome.storage.local.get(LANGUAGE_KEY);
      return await load(stored[LANGUAGE_KEY]);
    } catch {
      return current;
    }
  }

  function t(key, fallback, substitutions = []) {
    const entry = messages[key];
    if (!entry) {
      try { return chrome.i18n.getMessage(key, substitutions) || fallback || key; } catch { return fallback || key; }
    }

    return substitutions.reduce((text, value, index) => text.split('$' + (index + 1)).join(value), entry.message);
  }

  return { LANGUAGE_KEY, init, t, get language() { return current; } };
})();
