const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get('theme') === 'dark' ? 'dark' : 'light';
const kind = query.get('kind') === 'daily' ? 'daily' : 'due';
if (kind === 'daily') {
  document.getElementById('title').textContent = 'lembrete do diário';
  document.getElementById('text').textContent = 'para lembrar você de adicionar o diário, a extensão precisa da permissão do navegador para exibir notificações.';
}

// the window is as tall as what it says: no empty space below the button
async function fit() {
  const win = await chrome.windows.getCurrent();
  const content = Math.ceil(document.body.getBoundingClientRect().height);
  await chrome.windows.update(win.id, { height: content + (window.outerHeight - window.innerHeight) });
}
addEventListener('load', fit);

// The one place that can ask for the notifications permission: an extension page, on a click.
document.getElementById('allow').addEventListener('click', async () => {
  const ok = await chrome.permissions.request({ permissions: ['notifications'] });
  if (ok) {
    await chrome.runtime.sendMessage({ type: 'adb-notify-granted', kind });
    window.close();
  } else {
    document.getElementById('text').textContent = 'o aviso ficou desligado: o navegador não recebeu a permissão.';
    fit();
  }
});
