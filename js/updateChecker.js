(() => {
	const UPDATE_INFO_KEY = 'rr_update_info';
	const footer = document.getElementById('update-status');
	const link = document.getElementById('update-link');
	const version = chrome.runtime.getManifest().version;

	let lastInfo = null;

	function localizeFooter() {
		document.getElementById('footer-version').textContent = RRI18n.t('footerVersion', `Version ${version}`, [version]);
	}

	function parseVersion(value) {
		const match = String(value).trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
		return match ? match.slice(1).map(part => Number(part || 0)) : null;
	}

	function isNewer(latest, current) {
		const a = parseVersion(latest);
		const b = parseVersion(current);
		if (!a || !b) return false;
		for (let i = 0; i < 3; i += 1) {
			if (a[i] !== b[i]) return a[i] > b[i];
		}
		return false;
	}

	function render(info) {
		lastInfo = info;
		const available = !!info && isNewer(info.version, version);
		footer.dataset.state = available ? 'available' : 'current';
		link.hidden = !available;
		if (available) {
			link.href = info.url;
			link.textContent = RRI18n.t('updateAvailable', 'Update available', [String(info.version).replace(/^v/i, '')]);
		}
	}

	RRI18n.init().then(() => {
		localizeFooter();
		chrome.storage.local.get(UPDATE_INFO_KEY, stored => render(stored[UPDATE_INFO_KEY]));
	});

	chrome.storage.onChanged.addListener((changes, area) => {
		if (area !== 'local') return;

		if (changes[UPDATE_INFO_KEY]) render(changes[UPDATE_INFO_KEY].newValue);
		if (changes[RRI18n.LANGUAGE_KEY]) {
			RRI18n.init().then(() => {
				localizeFooter();
				render(lastInfo);
			});
		}
	});
})();
