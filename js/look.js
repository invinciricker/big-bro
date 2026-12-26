// Runs before the page is painted, so the app opens in the colours this phone chose and in the layout that fits its window.
try { document.documentElement.dataset.look = localStorage.getItem('bigbro.look') || localStorage.getItem('bigbro.look0') || 'sunny'; } catch (e) {}
/* mini: a very small window, such as the outside screen of a folding phone. app.css then puts a slim menu at the top and makes everything smaller.
   kb:   the keyboard is open. On some phones it makes the window shorter, and that must not count as a small window.
   desk: a phone that shows the browser's computer version, where everything is too small to read. --tiny is how many times too small. */
(function () {
  var h = document.documentElement, w = 0, tall = 0, wait = 0, vv = window.visualViewport;
  function typing() { var a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }
  function size() {
    var W = innerWidth, H = innerHeight, k = W / screen.width; if (W === w && typing()) return; w = W; tall = H;
    h.classList.toggle('mini', W > 0 && H > 0 && W < 980 && (H <= 480 || W <= 310));
    h.classList.toggle('desk', screen.width < 700 && k > 1.5 && matchMedia('(pointer:coarse)').matches); h.style.setProperty('--tiny', k.toFixed(2));
  }
  function keys() {
    var on = typing() && Math.min(innerHeight, vv ? vv.height * vv.scale : 9999) < tall * .8, was = h.classList.contains('kb'); h.classList.toggle('kb', on);
    // little is left above a keyboard on a small screen, so what you type goes to the top of it
    if (on && !was && h.classList.contains('mini')) setTimeout(function () { if (typing()) document.activeElement.scrollIntoView({block: 'start'}); }, 80);
  }
  size(); document.addEventListener('DOMContentLoaded', size); if (vv) vv.addEventListener('resize', keys);
  addEventListener('resize', function () { clearTimeout(wait); if (innerWidth !== w) size(); else wait = setTimeout(size, 350); keys(); });
})();
