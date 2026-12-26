window.addEventListener('message', function (event) {
  if (event.origin !== 'https://newsletter.brod3000.com' || !event.source ||
      !event.data || event.data.type !== 'veloce:height') return;
  const height = event.data.height;
  if (!Number.isFinite(height) || height <= 0) return;
  for (const frame of document.querySelectorAll('iframe[data-veloce-form]')) {
    if (frame.contentWindow === event.source) {
      frame.style.height = Math.min(6000, Math.ceil(height)) + 'px';
      break;
    }
  }
});
