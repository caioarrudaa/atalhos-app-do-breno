// app do breno: an X on the app's toasts ("movimentação salva!" and the others)
// They sit over the bottom of the screen for a few seconds and can cover what
// you want to read. The X hides the one on screen. It only hides: the node
// stays the app's, which removes it when its own time is up.

(() => {
  const TOAST = '[role="status"], [role="alert"]';
  const X =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  // a toast is a status line in a fixed box of its own; anything else is left alone
  const boxOf = (t) => {
    const box = t.parentElement;
    return box && box !== document.body && getComputedStyle(box).position === 'fixed' && box.children.length === 1 ? box : null;
  };

  function run() {
    for (const t of document.querySelectorAll(TOAST)) {
      const box = boxOf(t);
      if (!box) continue;
      const text = t.textContent.trim();
      // the app reused the box for another message: show it again
      if (box.dataset.adbClosed !== undefined && box.dataset.adbClosed !== text) {
        delete box.dataset.adbClosed;
        box.style.display = '';
      }
      if (!text || t.querySelector('[data-adb-toast-x]')) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.adbToastX = '';
      b.innerHTML = X;
      b.title = 'fechar';
      b.setAttribute('aria-label', 'Fechar aviso');
      Object.assign(b.style, {
        position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
        width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '0', border: '0', borderRadius: '50%', background: 'transparent', color: 'inherit', cursor: 'pointer',
      });
      b.style.color = getComputedStyle(t.firstElementChild || t).color;
      b.addEventListener('mouseenter', () => (b.style.background = 'rgba(128,128,128,0.25)'));
      b.addEventListener('mouseleave', () => (b.style.background = 'transparent'));
      // the click is ours alone: the app must not read it as a click outside a window
      for (const type of ['pointerdown', 'mousedown']) b.addEventListener(type, (e) => e.stopPropagation());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        box.dataset.adbClosed = t.textContent.trim();
        box.style.display = 'none';
      });
      if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
      t.style.paddingRight = '56px';
      t.appendChild(b);
    }
  }

  new MutationObserver(run).observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
})();
