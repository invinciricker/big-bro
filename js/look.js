// Runs before the page is painted, so the app opens in the colours this phone chose.
try { document.documentElement.dataset.look = localStorage.getItem('bigbro.look') || localStorage.getItem('bigbro.look0') || 'sunny'; } catch (e) {}
