// Runs before the page is drawn, so the saved colour mode shows from the first moment.
try {
  const saved = localStorage.getItem('mode');
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.mode = saved;
} catch {
  // Storage can be blocked. The page then starts in dark mode.
}
