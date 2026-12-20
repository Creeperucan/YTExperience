(() => {
  const BUTTON_TEXT_KEY = 'rr_show_button_text';
  const SHORTS_HIDDEN_KEY = 'rr_hide_shorts';
  const COMMENTS_HIDDEN_KEY = 'rr_hide_comments';
  const MIXES_HIDDEN_KEY = 'rr_hide_mixes';
  const PROMOS_HIDDEN_KEY = 'rr_hide_promos';
  const BUTTON_ENABLED_KEY = 'rr_show_button';
  const OLD_FONT_KEY = 'rr_old_font';
  const THEME_KEY = 'rr_theme';
  const LANGUAGE_KEY = RRI18n.LANGUAGE_KEY;
  const buttonTextInput = document.getElementById('button-text-enabled');
  const shortsHiddenInput = document.getElementById('shorts-hidden');
  const commentsHiddenInput = document.getElementById('comments-hidden');
  const mixesHiddenInput = document.getElementById('mixes-hidden');
  const promosHiddenInput = document.getElementById('promos-hidden');
  const buttonEnabledInput = document.getElementById('button-enabled');
  const oldFontInput = document.getElementById('old-font');
  const themeOptions = [...document.querySelectorAll('[data-theme-option]')];
  const languageButton = document.getElementById('language-button');
  const languageCurrent = document.getElementById('language-current');
  const languageMenu = document.getElementById('language-menu');
  const languageItems = [...languageMenu.querySelectorAll('[data-language-option]')];
  const shell = document.querySelector('.popup-shell');
  const GROUPS_KEY = 'rr_open_groups';
  const groups = [...document.querySelectorAll('.feature-group')];

  function message(key, fallback) {
    return RRI18n.t(key, fallback);
  }

  function localize() {
    document.querySelectorAll('[data-i18n]').forEach(element => {
      element.textContent = message(element.dataset.i18n, element.textContent);
    });

    buttonTextInput.closest('.switch').setAttribute('aria-label', message('settingsButtonText', 'Recommendation button text'));
    buttonEnabledInput.closest('.switch').setAttribute('aria-label', message('settingsButton', 'Recommendation button'));
    mixesHiddenInput.closest('.switch').setAttribute('aria-label', message('settingsMixes', 'Mix playlists'));
    promosHiddenInput.closest('.switch').setAttribute('aria-label', message('settingsPromos', 'YouTube promotions'));
    shortsHiddenInput.closest('.switch').setAttribute('aria-label', message('settingsShorts', 'YouTube Shorts'));
    commentsHiddenInput.closest('.switch').setAttribute('aria-label', message('settingsComments', 'Comments'));
    oldFontInput.closest('.switch').setAttribute('aria-label', message('settingsOldFont', 'Old Font'));
    document.querySelector('.theme-options').setAttribute('aria-label', message('settingsTheme', 'Color theme'));
    languageButton.setAttribute('aria-label', message('settingsLanguage', 'Language'));
    languageMenu.setAttribute('aria-label', message('settingsLanguage', 'Language'));
    document.documentElement.lang = RRI18n.language.replace('_', '-');
    document.documentElement.dir = RRI18n.language === 'ar' ? 'rtl' : 'ltr';
    document.title = message('settingsTitle', 'Settings');
  }

  function applyTheme(theme) {
    const selectedTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = selectedTheme;

    themeOptions.forEach(option => {
      option.setAttribute('aria-pressed', String(option.dataset.themeOption === selectedTheme));
    });
  }

  function applyLanguage(language) {
    languageItems.forEach(item => {
      const selected = item.dataset.languageOption === language;
      item.setAttribute('aria-selected', String(selected));
      if (selected) languageCurrent.textContent = item.querySelector('span').textContent;
    });
  }

  // The button text option only matters while the button itself is shown.
  function syncButtonTextState() {
    buttonTextInput.disabled = !buttonEnabledInput.checked;
    buttonTextInput.closest('.setting-row').classList.toggle('is-disabled', !buttonEnabledInput.checked);
  }

  RRI18n.init().then(language => {
    localize();
    applyLanguage(language);
  });

  chrome.storage.local.get({
    [BUTTON_TEXT_KEY]: true,
    [SHORTS_HIDDEN_KEY]: false,
    [COMMENTS_HIDDEN_KEY]: false,
    [MIXES_HIDDEN_KEY]: false,
    [PROMOS_HIDDEN_KEY]: false,
    [BUTTON_ENABLED_KEY]: true,
    [OLD_FONT_KEY]: false,
    [THEME_KEY]: 'light',
    [GROUPS_KEY]: null
  }, preferences => {
    if (Array.isArray(preferences[GROUPS_KEY])) {
      groups.forEach(group => { group.open = preferences[GROUPS_KEY].includes(group.dataset.group); });
    }
    buttonTextInput.checked = preferences[BUTTON_TEXT_KEY] !== false;
    shortsHiddenInput.checked = preferences[SHORTS_HIDDEN_KEY] === true;
    commentsHiddenInput.checked = preferences[COMMENTS_HIDDEN_KEY] === true;
    mixesHiddenInput.checked = preferences[MIXES_HIDDEN_KEY] === true;
    promosHiddenInput.checked = preferences[PROMOS_HIDDEN_KEY] === true;
    buttonEnabledInput.checked = preferences[BUTTON_ENABLED_KEY] !== false;
    oldFontInput.checked = preferences[OLD_FONT_KEY] === true;
    syncButtonTextState();
    applyTheme(preferences[THEME_KEY]);
  });

  buttonTextInput.addEventListener('change', () => {
    chrome.storage.local.set({ [BUTTON_TEXT_KEY]: buttonTextInput.checked });
  });

  shortsHiddenInput.addEventListener('change', () => {
    chrome.storage.local.set({ [SHORTS_HIDDEN_KEY]: shortsHiddenInput.checked });
  });

  commentsHiddenInput.addEventListener('change', () => {
    chrome.storage.local.set({ [COMMENTS_HIDDEN_KEY]: commentsHiddenInput.checked });
  });

  mixesHiddenInput.addEventListener('change', () => {
    chrome.storage.local.set({ [MIXES_HIDDEN_KEY]: mixesHiddenInput.checked });
  });

  promosHiddenInput.addEventListener('change', () => {
    chrome.storage.local.set({ [PROMOS_HIDDEN_KEY]: promosHiddenInput.checked });
  });

  buttonEnabledInput.addEventListener('change', () => {
    syncButtonTextState();
    chrome.storage.local.set({ [BUTTON_ENABLED_KEY]: buttonEnabledInput.checked });
  });

  oldFontInput.addEventListener('change', () => {
    chrome.storage.local.set({ [OLD_FONT_KEY]: oldFontInput.checked });
  });

  groups.forEach(group => {
    group.addEventListener('toggle', () => {
      const open = groups.filter(g => g.open).map(g => g.dataset.group);
      chrome.storage.local.set({ [GROUPS_KEY]: open });
    });
  });

  function positionMenu() {
    const shellRect = shell.getBoundingClientRect();
    const buttonRect = languageButton.getBoundingClientRect();
    const spaceAbove = buttonRect.top - shellRect.top - 12;
    const spaceBelow = shellRect.bottom - buttonRect.bottom - 12;
    const natural = Math.min(languageMenu.scrollHeight, 220);
    const openUp = spaceAbove >= natural || spaceAbove >= spaceBelow;

    languageMenu.style.maxHeight = `${Math.max(80, Math.min(220, openUp ? spaceAbove : spaceBelow))}px`;
    languageMenu.style.minWidth = `${buttonRect.width}px`;
    languageMenu.style.right = `${shellRect.right - buttonRect.right}px`;
    languageMenu.dataset.side = openUp ? 'top' : 'bottom';

    if (openUp) {
      languageMenu.style.top = 'auto';
      languageMenu.style.bottom = `${shellRect.bottom - buttonRect.top + 6}px`;
    } else {
      languageMenu.style.bottom = 'auto';
      languageMenu.style.top = `${buttonRect.bottom - shellRect.top + 6}px`;
    }
  }

  function openLanguageMenu() {
    languageMenu.hidden = false;
    positionMenu();
    languageButton.setAttribute('aria-expanded', 'true');
    (languageItems.find(item => item.getAttribute('aria-selected') === 'true') || languageItems[0]).focus();
  }

  function closeLanguageMenu(returnFocus = false) {
    if (languageMenu.hidden) return;
    languageMenu.hidden = true;
    languageButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) languageButton.focus();
  }

  languageButton.addEventListener('click', () => {
    if (languageMenu.hidden) openLanguageMenu();
    else closeLanguageMenu();
  });

  languageItems.forEach(item => {
    item.addEventListener('click', () => {
      chrome.storage.local.set({ [LANGUAGE_KEY]: item.dataset.languageOption });
      closeLanguageMenu(true);
    });
  });

  languageMenu.addEventListener('keydown', event => {
    const index = languageItems.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      languageItems[(index + 1) % languageItems.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      languageItems[(index - 1 + languageItems.length) % languageItems.length].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeLanguageMenu(true);
    } else if (event.key === 'Tab') {
      closeLanguageMenu();
    }
  });

  document.addEventListener('pointerdown', event => {
    if (!languageMenu.contains(event.target) && !languageButton.contains(event.target)) closeLanguageMenu();
  });

  themeOptions.forEach(option => {
    option.addEventListener('click', () => {
      const theme = option.dataset.themeOption;
      applyTheme(theme);
      chrome.storage.local.set({ [THEME_KEY]: theme });
    });
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;

    if (changes[BUTTON_TEXT_KEY]) {
      buttonTextInput.checked = changes[BUTTON_TEXT_KEY].newValue !== false;
    }

    if (changes[SHORTS_HIDDEN_KEY]) {
      shortsHiddenInput.checked = changes[SHORTS_HIDDEN_KEY].newValue === true;
    }

    if (changes[COMMENTS_HIDDEN_KEY]) {
      commentsHiddenInput.checked = changes[COMMENTS_HIDDEN_KEY].newValue === true;
    }
    
    if (changes[MIXES_HIDDEN_KEY]) {
      mixesHiddenInput.checked = changes[MIXES_HIDDEN_KEY].newValue === true;
    }

    if (changes[PROMOS_HIDDEN_KEY]) {
      promosHiddenInput.checked = changes[PROMOS_HIDDEN_KEY].newValue === true;
    }

    if (changes[OLD_FONT_KEY]) {
      oldFontInput.checked = changes[OLD_FONT_KEY].newValue === true;
    }

    if (changes[BUTTON_ENABLED_KEY]) {
      buttonEnabledInput.checked = changes[BUTTON_ENABLED_KEY].newValue !== false;
      syncButtonTextState();
    }

    if (changes[LANGUAGE_KEY]) {
      RRI18n.init().then(language => {
        localize();
        applyLanguage(language);
      });
    }

    if (changes[THEME_KEY]) {
      applyTheme(changes[THEME_KEY].newValue);
    }
  });
})();