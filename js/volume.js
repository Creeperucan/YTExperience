// Runs inside the YouTube page (world: MAIN) so it can use the player's own volume API.
// Mouse wheel over the volume icon changes the volume by 1% (fixed, not a user setting).
(() => {
  function onVolumeWheel(event) {
    const target = event.target;
    if (!(target instanceof Element) || !target.closest('.ytp-mute-button')) return;
    if (event.deltaY === 0) return;

    const player = target.closest('.html5-video-player');
    if (!player) return;

    event.preventDefault();
    event.stopPropagation();

    const step = event.deltaY < 0 ? 1 : -1;

    if (typeof player.getVolume === 'function' && typeof player.setVolume === 'function') {
      const current = player.isMuted() ? 0 : Math.round(player.getVolume());
      const next = Math.min(100, Math.max(0, current + step));

      if (next > 0 && player.isMuted()) player.unMute();
      player.setVolume(next);
      if (next === 0) player.mute();
      return;
    }

    const video = player.querySelector('video');
    if (!video) return;
    const current = video.muted ? 0 : Math.round(video.volume * 100);
    const next = Math.min(100, Math.max(0, current + step));
    video.volume = next / 100;
    video.muted = next === 0;
  }

  document.addEventListener('wheel', onVolumeWheel, { passive: false, capture: true });
})();
