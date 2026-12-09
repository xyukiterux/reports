/* Apply the saved theme before first paint (avoids a light flash in dark mode). */
try {
  var s = JSON.parse(localStorage.getItem('secplus701.v1') || '{}');
  if (s.theme === 'light' || s.theme === 'dark') document.documentElement.setAttribute('data-theme', s.theme);
} catch (e) { /* ignore */ }
