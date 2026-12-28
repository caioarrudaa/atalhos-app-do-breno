// app do breno: análise, the loading screen. The app's API does not say how many movements there are, so there is no percentage:
// the number is what was really read so far. The bars are a drawing, not a chart: they grow with it, but entradas is always the tallest.
function createLoader(icon) {
  const $ = id => document.getElementById(id), T = [['E', '#529952'], ['S', '#E62D2D'], ['D', '#EC4899'], ['X', '#84CC16'], ['C', '#7C3AED']];
  const PRIV = 'direto do app do breno para esta tela. nada sai do seu navegador.', nf = new Intl.NumberFormat('pt-BR');
  $('ldBars').innerHTML = T.map(([t, c], i) => `<div class="ldb" style="--c:${c};--i:${i}"><i data-t="${t}"></i>${icon(t)}</div>`).join('');
  // the line below the message: what we are waiting for, else that it is taking long, else the privacy note
  const LATE = 'você tem bastante história aqui. pode levar mais alguns segundos.';
  const WHY = { busy: 'o app do breno pediu uma pausa. a leitura continua sozinha em instantes.', late: 'o app do breno está demorando a responder. tentando de novo.', down: 'o app do breno falhou ao responder. tentando de novo.' };
  let n = {}, total = 0, shown = 0, raf = 0, slow = 0, late = false, why = '';
  const say = (m, sub = WHY[why] || (late ? LATE : PRIV)) => { if ($('ldMsg').textContent !== m) $('ldMsg').textContent = m; $('ldSub').textContent = sub; };
  const count = () => { shown += Math.max(1, (total - shown) * .12); if (shown >= total) shown = total; $('ldN').textContent = nf.format(Math.floor(shown)); raf = shown < total ? requestAnimationFrame(count) : 0; };
  // saturates, so it keeps growing for 300 movements or 30.000 without knowing the end. People have few entradas and
  // economias, so by count alone they would hardly show: entradas follows the total, the others stay between 30% and 75% of it
  const part = v => v / (v + 150);
  const bars = () => document.querySelectorAll('.ldb i').forEach(b => { const t = b.dataset.t; b.style.transform = `scaleY(${.05 + .95 * part(total) * (t === 'E' ? 1 : .3 + .45 * part(n[t] || 0))})`; });
  const stop = () => { clearTimeout(slow); cancelAnimationFrame(raf); raf = 0; };
  return {
    // back: goes to the analysis that was on screen, offered when the reading takes long
    start(back) { stop(); late = false; why = ''; $('ldBack').hidden = true; $('ldBack').onclick = back || null; n = {}; total = shown = 0; $('ldN').textContent = '0'; $('ld').className = 'ld wait'; $('ld').hidden = false; $('ldRetry').hidden = true; bars(); say('buscando suas tags');
      slow = setTimeout(() => { late = true; say($('ldMsg').textContent); $('ldBack').hidden = !back; }, 8000); },
    wait(w) { if ($('ld').classList.contains('err')) return; why = w; say($('ldMsg').textContent); },
    add(types) { if ($('ld').classList.contains('err')) return; // a page that was still on its way when the load failed
      why = ''; $('ld').classList.remove('wait'); types.forEach(t => { n[t] = (n[t] || 0) + 1; }); total += types.length; bars(); say('lendo suas movimentações'); if (!raf) raf = requestAnimationFrame(count); },
    // the last pages often land together with the analysis: let the number reach the total before the screen goes.
    // nothing read (data already in memory) means nothing to wait for
    finish() {
      stop(); if (!total) return Promise.resolve();
      const from = shown, ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900; let t0 = 0;
      const step = t => { t0 ||= t; const k = ms ? Math.min(1, (t - t0) / ms) : 1; shown = from + (total - from) * (1 - (1 - k) ** 3); $('ldN').textContent = nf.format(Math.round(shown)); raf = k < 1 ? requestAnimationFrame(step) : 0; };
      raf = requestAnimationFrame(step);
      return new Promise(ok => setTimeout(ok, ms + 300)); // a timer, not a frame: frames stop in a hidden tab
    },
    done() { stop(); $('ld').hidden = true; },
    error(m, retry) { stop(); $('ldBack').hidden = true; $('ld').className = 'ld err'; $('ld').hidden = false; say('não deu para carregar', m); $('ldRetry').hidden = !retry; $('ldRetry').onclick = retry || null; if (retry) $('ldRetry').focus(); },
  };
}
