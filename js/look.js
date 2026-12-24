// Runs before the page is painted, so the app opens in the colours this phone chose.
try { document.documentElement.dataset.look = localStorage.getItem('bigbro.look') || 'sunny'; } catch (e) {}
