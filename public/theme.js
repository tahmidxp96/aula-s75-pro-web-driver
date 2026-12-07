// Runs before the first paint (a plain script, so the page never flashes the
// wrong appearance). src/ui/theme.ts takes over once the app loads.
(function () {
  var p = null;
  try { p = localStorage.getItem('kbwd.theme'); } catch (e) {}
  var dark = p === 'dark' || (p !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  var m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = dark ? '#101010' : '#ffffff';
})();
