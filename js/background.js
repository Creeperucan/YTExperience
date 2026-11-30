importScripts('i18n.js');

const RELEASE_URL = 'https://api.github.com/repos/Creeperucan/YTExperience/releases/latest';
const RELEASE_PAGE_URL = 'https://github.com/Creeperucan/YTExperience/releases/latest';
const ALARM_NAME = 'rr_update_check';
const CHECK_INTERVAL_MINUTES = 5;
const UPDATE_INFO_KEY = 'rr_update_info';
const NOTIFIED_KEY = 'rr_update_notified';
const NOTIFICATION_ID = 'rr_update_available';

function parseVersion(value) {
  const match = String(value).trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  return match ? match.slice(1).map(part => Number(part || 0)) : null;
}

function isNewerVersion(latest, current) {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;

  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

// Returns the latest release, or null when the repository has no release yet.
async function fetchLatestRelease() {
  try {
    const response = await fetch(RELEASE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store'
    });
    if (response.ok) {
      const release = await response.json();
      if (typeof release.tag_name === 'string') {
        return { tag: release.tag_name, url: release.html_url || RELEASE_PAGE_URL };
      }
    }
  } catch {
    // Fall back to the releases page redirect.
  }

  const response = await fetch(RELEASE_PAGE_URL, { cache: 'no-store' });
  const tag = new URL(response.url).pathname.match(/\/releases\/tag\/([^/]+)/)?.[1];
  if (!tag) return null; // No release published yet: nothing to update to.
  return { tag: decodeURIComponent(tag), url: response.url };
}

async function checkForUpdates() {
  try {
    const release = await fetchLatestRelease();
    const current = chrome.runtime.getManifest().version;

    if (!release || !isNewerVersion(release.tag, current)) {
      await chrome.storage.local.remove(UPDATE_INFO_KEY);
      return;
    }

    await chrome.storage.local.set({ [UPDATE_INFO_KEY]: { version: release.tag, url: release.url } });

    // Notify once per new version, not on every check.
    const stored = await chrome.storage.local.get(NOTIFIED_KEY);
    if (stored[NOTIFIED_KEY] === release.tag) return;

    await RRI18n.init();

    chrome.notifications.create(NOTIFICATION_ID, {
      type: 'basic',
      iconUrl: 'icon512.png',
      title: RRI18n.t('updateNotificationTitle', 'Update available'),
      message: RRI18n.t('updateNotificationMessage', `Version ${release.tag} is available.`, [release.tag.replace(/^v/i, '')]),
      requireInteraction: false
    }, () => {
      if (!chrome.runtime.lastError) chrome.storage.local.set({ [NOTIFIED_KEY]: release.tag });
    });
  } catch (error) {
    console.debug('Update check skipped:', error?.message);
  }
}

function scheduleChecks() {
  chrome.alarms.get(ALARM_NAME, alarm => {
    if (!alarm) chrome.alarms.create(ALARM_NAME, { periodInMinutes: CHECK_INTERVAL_MINUTES });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  scheduleChecks();
  checkForUpdates();
});

chrome.runtime.onStartup.addListener(() => {
  scheduleChecks();
  checkForUpdates();
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === ALARM_NAME) checkForUpdates();
});

chrome.notifications.onClicked.addListener(async id => {
  if (id !== NOTIFICATION_ID) return;

  const stored = await chrome.storage.local.get(UPDATE_INFO_KEY);
  chrome.tabs.create({ url: stored[UPDATE_INFO_KEY]?.url || RELEASE_PAGE_URL });
  chrome.notifications.clear(id);
});
