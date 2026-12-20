// app do breno: tag ids
// Runs in the page's own JavaScript world (manifest "world": "MAIN"), the only
// place the app's React internals are visible. Each row of the tags picker is
// a list item keyed by the tag's id (a UUID); this copies that id onto the row
// as data-adb-id, which bundles.js reads. It only adds that attribute: it
// changes nothing else and sends nothing anywhere.

(() => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  // a ticked row reads "Remover tag X" instead of "Selecionar tag X"
  const PICKER = '[role="dialog"][aria-label="Selecionar tags"] ';
  const ROWS =
    PICKER + 'button[aria-label^="Selecionar tag"]:not([data-adb-id]), ' +
    PICKER + 'button[aria-label^="Remover tag"]:not([data-adb-id])';

  function idOf(node) {
    const k = Object.keys(node).find((x) => x.startsWith('__reactFiber$'));
    let f = k && node[k];
    for (let i = 0; f && i < 6; i++, f = f.return) {
      if (typeof f.key === 'string' && UUID.test(f.key)) return f.key;
    }
    return null;
  }

  function stamp() {
    for (const r of document.querySelectorAll(ROWS)) {
      const id = idOf(r);
      if (id) r.dataset.adbId = id;
    }
  }

  new MutationObserver(stamp).observe(document.documentElement, { childList: true, subtree: true });
  stamp();
})();
