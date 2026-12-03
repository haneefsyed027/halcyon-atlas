/*
 * Runs synchronously in <head> before first paint.
 * Flags that JS is available and whether motion is allowed, so reveal
 * elements can start hidden without a flash. If the animation code fails to
 * start, the safety timer removes the flag and all content is shown as normal.
 */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    root.classList.add('motion-ok');
    setTimeout(function () {
      if (!window.__halcyonMotion) root.classList.remove('motion-ok');
    }, 4000);
  }
})();
