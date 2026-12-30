// app do breno: saídas do dia
// Every day at 07:00 shows one notification with the saídas expected for today.
// If nobody is at the computer by then, it waits for them to come back.
// It reads only the copy notifications.js keeps in chrome.storage.local while
// the app is open: no session, no request, nothing leaves the browser.

const ALARM = 'adb-due';
const HOUR = 7;
const AWAY = 60; // seconds without mouse or keyboard
const RETRY = 5 * 60000;
const APP = 'https://web.appdobreno.com.br/';
const SYMBOL = { BRL: 'R$', USD: '$', EUR: '€', GBP: '£' };

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const local = () => chrome.storage.local.get(['adbNotify', 'adbDue']);
const state = async () => (await local()).adbNotify || { on: false };
const allowed = () => chrome.permissions.contains({ permissions: ['notifications'] });

async function symbol() {
  const code = chrome.storage.sync && (await chrome.storage.sync.get('adbCurrency')).adbCurrency;
  return SYMBOL[code] || 'R$';
}

// What to say today, or null to stay quiet.
function message(due, now, cur) {
  const today = iso(now);
  const money = (v) => `${cur} ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (!due) return null;
  if (due.until < today) return { stale: true, title: 'saídas do dia sem dados', body: 'abra o app do breno para voltar a receber o aviso' };
  const items = due.items.filter((i) => i.d === today).sort((a, b) => b.v - a.v);
  if (!items.length) return null;
  const name = (i) => i.t || 'sem descrição';
  const total = money(items.reduce((s, i) => s + Math.round(i.v * 100), 0) / 100);
  let body;
  if (items.length === 1) body = `${total}: ${name(items[0])}`;
  else {
    const top = items.slice(0, 2).map((i) => `${name(i)} ${money(i.v)}`);
    const rest = items.length - 2;
    body = `${total} em ${items.length} saídas\n` + (rest ? `${top.join(', ')} e mais ${rest}` : top.join(' e '));
  }
  const at = new Date(due.at);
  if (now - at > 3 * 864e5) body += `\núltima leitura em ${pad(at.getDate())}/${pad(at.getMonth() + 1)}. abra o app para atualizar`;
  return { title: 'saídas previstas para hoje', body };
}

async function show(m) {
  // replacing a notification with the same id updates it silently: clear it first, so it pops again
  await chrome.notifications.clear(ALARM);
  return chrome.notifications.create(ALARM, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: m.title,
    message: m.body,
  });
}

// A laptop with the lid closed still wakes for a few seconds now and then, and the
// alarm fires there: a notification shown then is one nobody sees.
const present = async () => (await chrome.idle.queryState(AWAY)) === 'active';

// Once a day, from 07:00 on: by the alarm, when the browser opens later, or when
// the person is back. True while there is something to show and nobody to see it.
let running = Promise.resolve();
function check() {
  return (running = running.then(async () => {
    const now = new Date();
    const s = await state();
    if (!s.on || now.getHours() < HOUR || s.day === iso(now) || !(await allowed())) return false;
    const m = message((await local()).adbDue, now, await symbol());
    if (m && !(m.stale && s.stale)) {
      if (!(await present())) return true;
      await show(m);
    }
    await chrome.storage.local.set({ adbNotify: { ...s, day: iso(now), stale: !!(m && m.stale) } });
    return false;
  }).catch((e) => console.warn('saídas do dia:', e)));
}

// One alarm at a time, set for the next 07:00 local, so daylight saving is right.
// While a notification waits, it tries again soon, in case the "back" event is missed.
async function schedule(waiting) {
  if (!(await state()).on) return chrome.alarms.clear(ALARM);
  const next = new Date();
  next.setHours(HOUR, 0, 0, 0);
  if (waiting) next.setTime(Date.now() + RETRY);
  else if (next <= new Date()) next.setDate(next.getDate() + 1);
  const a = await chrome.alarms.get(ALARM);
  if (!a || a.scheduledTime !== next.getTime()) await chrome.alarms.create(ALARM, { when: next.getTime() });
}

const wake = async () => {
  await schedule(await check());
};
chrome.alarms.onAlarm.addListener((a) => a.name === ALARM && wake());
chrome.idle.setDetectionInterval(AWAY);
chrome.idle.onStateChanged.addListener((now) => now === 'active' && wake());
chrome.runtime.onStartup.addListener(wake);
chrome.runtime.onInstalled.addListener(wake);

function openApp(id) {
  if (id !== ALARM) return;
  chrome.notifications.clear(id);
  chrome.tabs.create({ url: APP });
}
// chrome.notifications only exists once the permission is granted
let listening = false;
function listen() {
  if (listening || !chrome.notifications) return;
  listening = true;
  chrome.notifications.onClicked.addListener(openApp);
}
listen();
chrome.permissions.onAdded.addListener(listen);

async function turnOn() {
  const now = new Date();
  // turned on after 07:00: the first notification is tomorrow's
  await chrome.storage.local.set({ adbNotify: { on: true, day: now.getHours() >= HOUR ? iso(now) : '' } });
  await schedule();
}

async function handle(type, theme) {
  if (type === 'adb-notify-state') return { on: (await state()).on && (await allowed()) };
  if (type === 'adb-notify-on') {
    if (await allowed()) await turnOn();
    // only a page of the extension can ask for the permission
    else await chrome.windows.create({ url: chrome.runtime.getURL(`notify-permission.html?theme=${theme === 'light' ? 'light' : 'dark'}`), type: 'popup', width: 440, height: 320 });
  }
  if (type === 'adb-notify-granted') {
    listen();
    await turnOn();
  }
  if (type === 'adb-notify-off') {
    await chrome.storage.local.set({ adbNotify: { on: false } });
    await chrome.storage.local.remove('adbDue');
    await schedule();
  }
  if (type === 'adb-notify-test' && (await allowed())) {
    listen();
    const m = message((await local()).adbDue, new Date(), await symbol());
    await show(m || { title: 'aviso de teste', body: 'nenhuma saída prevista para hoje. em dias assim você não recebe o aviso.' });
  }
  return { ok: true };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !String(msg && msg.type).startsWith('adb-notify-')) return;
  handle(msg.type, msg.theme).then(reply, () => reply({ ok: false }));
  return true;
});
