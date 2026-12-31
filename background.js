// app do breno: the two daily notifications, each with its own switch and time in configurações
// - due (07:00 at first): the saídas expected for today, on the days that have any.
// - daily (19:00 at first): a reminder to add today's movements of the diário. It reads nothing.
// If nobody is at the computer by then, they wait for them to come back.
// The saídas come only from the copy notifications.js keeps in chrome.storage.local while
// the app is open: no session, no request, nothing leaves the browser.

const KINDS = {
  due: { alarm: 'adb-due', key: 'adbNotify', time: '07:00' },
  daily: { alarm: 'adb-daily', key: 'adbNotifyDaily', time: '19:00' },
};
const ALL = Object.keys(KINDS);
const AWAY = 60; // seconds without mouse or keyboard
const RETRY = 5 * 60000;
let settle = 10000; // from the screen unlocking to someone looking at it
const APP = 'https://web.appdobreno.com.br/';
const SYMBOL = { BRL: 'R$', USD: '$', EUR: '€', GBP: '£' };

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const copy = async () => (await chrome.storage.local.get('adbDue')).adbDue;
const state = async (kind = 'due') => {
  const { key, time } = KINDS[kind];
  return { on: false, time, ...(await chrome.storage.local.get(key))[key] };
};
const save = (kind, s) => chrome.storage.local.set({ [KINDS[kind].key]: s });
// "07:30" today, as a date
const today = (time) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(new Date().setHours(h, m, 0, 0));
};
const allowed = () => chrome.permissions.contains({ permissions: ['notifications'] });

async function symbol() {
  const code = chrome.storage.sync && (await chrome.storage.sync.get('adbCurrency')).adbCurrency;
  return SYMBOL[code] || 'R$';
}

const REMINDER = { title: 'hora de adicionar o diário', body: 'adicione no app as movimentações do diário de hoje' };

// What to say about the saídas today, or null to stay quiet.
function message(due, now, cur) {
  const day = iso(now);
  const money = (v) => `${cur} ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (!due) return null;
  if (due.until < day) return { stale: true, title: 'saídas do dia sem dados', body: 'abra o app do breno para voltar a receber o aviso' };
  const items = due.items.filter((i) => i.d === day).sort((a, b) => b.v - a.v);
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

async function show(m, kind = 'due') {
  const id = KINDS[kind].alarm;
  // replacing a notification with the same id updates it silently: clear it first, so it pops again
  await chrome.notifications.clear(id);
  return chrome.notifications.create(id, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: m.title,
    message: m.body,
  });
}

// A laptop with the lid closed still wakes for a few seconds now and then, and the
// alarm fires there: a notification shown then is one nobody sees.
const present = async () => (await chrome.idle.queryState(AWAY)) === 'active';

// Once a day, from the chosen time on: by the alarm, when the browser opens later, or
// when the person is back. True while it still has to try again today: nobody to see
// it, no copy of the saídas yet (signed out), or it failed.
const running = {};
function check(kind = 'due') {
  return (running[kind] = Promise.resolve(running[kind]).then(async () => {
    const now = new Date();
    const s = await state(kind);
    if (!s.on || now < today(s.time) || s.day === iso(now) || !(await allowed())) return false;
    let m = REMINDER;
    if (kind === 'due') {
      const due = await copy();
      if (!due) return true;
      m = message(due, now, await symbol());
    }
    if (m && !(m.stale && s.stale)) {
      if (!(await present())) return true;
      // the "back" event comes as the screen unlocks: shown right then, nobody sees it
      await new Promise((r) => setTimeout(r, settle));
      if (!(await present())) return true;
      // turned off, or the time changed, while we waited
      const s2 = await state(kind);
      if (!s2.on || s2.time !== s.time) return false;
      await show(m, kind);
    }
    await save(kind, { ...s, day: iso(now), stale: !!(m && m.stale) });
    return false;
  }).catch((e) => {
    console.warn(`notificação (${kind}):`, e);
    return true;
  }));
}

// One alarm at a time for each, set for the next chosen time, local, so daylight saving is right.
// While a notification waits, it tries again soon, in case the "back" event is missed.
async function schedule(waiting, kind = 'due') {
  const s = await state(kind);
  const { alarm } = KINDS[kind];
  if (!s.on) return chrome.alarms.clear(alarm);
  const next = today(s.time);
  if (waiting) next.setTime(Date.now() + RETRY);
  else if (next <= new Date()) next.setDate(next.getDate() + 1);
  const a = await chrome.alarms.get(alarm);
  if (!a || a.scheduledTime !== next.getTime()) await chrome.alarms.create(alarm, { when: next.getTime() });
}

const wake = (kinds = ALL) => Promise.all(kinds.map(async (kind) => schedule(await check(kind), kind)));
chrome.alarms.onAlarm.addListener((a) => {
  const kind = ALL.find((k) => KINDS[k].alarm === a.name);
  if (kind) wake([kind]);
});
chrome.idle.setDetectionInterval(AWAY);
chrome.idle.onStateChanged.addListener((now) => now === 'active' && wake());
chrome.runtime.onStartup.addListener(() => wake());
chrome.runtime.onInstalled.addListener(() => wake());

function openApp(id) {
  if (!ALL.some((k) => KINDS[k].alarm === id)) return;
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

// Turned on, or moved to another time. If that time has passed, the next one is
// tomorrow's; if it is still to come, it is today's.
async function start(kind, change) {
  const s = { ...(await state(kind)), ...change };
  const now = new Date();
  await save(kind, { ...s, day: now >= today(s.time) ? iso(now) : '' });
  await schedule(false, kind);
}
const turnOn = (kind) => start(kind, { on: true, stale: false });

async function handle({ type, theme, time, kind = 'due' }) {
  if (!ALL.includes(kind)) return { ok: false };
  if (type === 'adb-notify-state') {
    const ok = await allowed();
    const both = await Promise.all(ALL.map(async (k) => { const s = await state(k); return [k, { on: s.on && ok, time: s.time }]; }));
    return Object.fromEntries(both);
  }
  if (type === 'adb-notify-time' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) && (await state(kind)).on) await start(kind, { time });
  if (type === 'adb-notify-on') {
    if (await allowed()) await turnOn(kind);
    // only a page of the extension can ask for the permission
    else await chrome.windows.create({ url: chrome.runtime.getURL(`notify-permission.html?theme=${theme === 'light' ? 'light' : 'dark'}&kind=${kind}`), type: 'popup', width: 440, height: 320 });
  }
  if (type === 'adb-notify-granted') {
    listen();
    await turnOn(kind);
  }
  if (type === 'adb-notify-off') {
    await save(kind, { on: false, time: (await state(kind)).time });
    if (kind === 'due') await chrome.storage.local.remove('adbDue');
    await schedule(false, kind);
  }
  if (type === 'adb-notify-test' && (await allowed())) {
    listen();
    // one of each that is on
    if ((await state('daily')).on) await show(REMINDER, 'daily');
    if ((await state()).on) await show(message(await copy(), new Date(), await symbol()) || { title: 'aviso de teste', body: 'nenhuma saída prevista para hoje. em dias assim você não recebe o aviso.' });
  }
  return { ok: true };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !String(msg && msg.type).startsWith('adb-notify-')) return;
  handle(msg).then(reply, () => reply({ ok: false }));
  return true;
});
