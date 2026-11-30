(() => {
  const BUTTON_TEXT_KEY = 'rr_show_button_text';
  const SHORTS_HIDDEN_KEY = 'rr_hide_shorts';
  const COMMENTS_HIDDEN_KEY = 'rr_hide_comments';
  const THEME_KEY = 'rr_theme';
  const LANGUAGE_KEY = RRI18n.LANGUAGE_KEY;
  const buttonTextInput = document.getElementById('button-text-enabled');
  const shortsHiddenInput = document.getElementById('shorts-hidden');
  const commentsHiddenInput = document.getElementById('comments-hidden');
  const themeOptions = [...document.querySelectorAll('[data-theme-option]')];
  const languageButton = document.getElementById('language-button');
  const languageCurrent = document.getElementById('language-current');
  const languageMenu = document.getElementById('language-menu');
  const languageItems = [...languageMenu.querySelectorAll('[data-language-option]')];
  const shell = document.querySelector('.popup-shell');

  function message(key, fallback) {
    return RRI18n.t(key, fallback);
  }

  function localize() {
    document.querySelectorAll('[data-i18n]').forEach(element => {
      element.textContent = message(element.dataset.i18n, element.textContent);
    });

    buttonTextInput.closest('.switch').setAttribute('aria-label', message('settingsButtonText', 'Recommendation button text'));
    shortsHiddenInput.closest('.switch').setAttribute('aria-label', message('settingsShorts', 'YouTube Shorts'));
    commentsHiddenInput.closest('.switch').setAttribute('aria-label', message('settingsComments', 'YouTube comments'));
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

  RRI18n.init().then(language => {
    localize();
    applyLanguage(language);
  });

  chrome.storage.local.get({
    [BUTTON_TEXT_KEY]: true,
    [SHORTS_HIDDEN_KEY]: false,
    [COMMENTS_HIDDEN_KEY]: false,
    [THEME_KEY]: 'light'
  }, preferences => {
    buttonTextInput.checked = preferences[BUTTON_TEXT_KEY] !== false;
    shortsHiddenInput.checked = preferences[SHORTS_HIDDEN_KEY] === true;
    commentsHiddenInput.checked = preferences[COMMENTS_HIDDEN_KEY] === true;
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