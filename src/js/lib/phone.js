// Phone remote, TV side. The webOS service (service/remote-service.js) serves the remote page
// to phones at http://<TV IP>:8095; here the app long-polls it and replays what the phone sends
// as remote-control keys, so every screen works without knowing about the phone.
import qrcode from 'qrcode-generator';
import { luna } from './luna.js';
import { toast } from '../ui.js';
import { t } from './i18n.js';

export const PORT = 8095;
// The webOS service on this TV fetches the skip-time APIs for us (they block the app's origin).
export function fetchUrl(url) {
  return 'http://127.0.0.1:' + PORT + '/api/fetch?url=' + encodeURIComponent(url);
}
const BASE = 'http://127.0.0.1:' + PORT;
const ENTER = 13;

let last = 0;
let started = false;

function request(url, timeout) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('GET', url);
    x.timeout = timeout;
    x.onload = () => {
      try {
        resolve(x.status === 200 ? JSON.parse(x.responseText) : null);
      } catch (e) {
        reject(e);
      }
    };
    x.onerror = x.ontimeout = () => reject(new Error('remote service unreachable'));
    x.send();
  });
}

// A plain Event with keyCode set: the app's key handlers only read keyCode.
function fireKey(code) {
  const target = document.activeElement || document.body;
  const e = document.createEvent('Event');
  e.initEvent('keydown', true, true);
  e.keyCode = code;
  e.which = code;
  target.dispatchEvent(e);
  const u = document.createEvent('Event');
  u.initEvent('keyup', true, true);
  u.keyCode = code;
  u.which = code;
  target.dispatchEvent(u);
}

function typeText(text, submit) {
  const el = document.activeElement;
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) {
    toast(t('Selecione um campo de texto na TV primeiro.'), 4000);
    return;
  }
  el.value = text;
  const ev = document.createEvent('Event');
  ev.initEvent('input', true, true);
  el.dispatchEvent(ev);
  if (submit) fireKey(ENTER); // same as confirming on the TV keyboard
}

// "Now playing" for the phone: the player reports what's on screen; the phone shows it and can seek.
export function nowPlaying(state) {
  const x = new XMLHttpRequest();
  x.open('POST', BASE + '/api/state');
  x.onerror = () => {};
  x.send(JSON.stringify(state || null));
}

// Lists for the phone's Browse tab (Continue watching, New episodes, Library).
export function browse(data) {
  const x = new XMLHttpRequest();
  x.open('POST', BASE + '/api/browse');
  x.onerror = () => {};
  x.send(JSON.stringify(data));
}

let openHandler = null;
export function onOpen(fn) {
  openHandler = fn;
}

let seekHandler = null;
export function onSeek(fn) {
  seekHandler = fn;
}

// Search from the phone (typed or spoken): opens the Search tab and runs it, from any screen.
let searchHandler = null;
// Keys sent from the phone's setup page (Settings → Integrations → set up from the phone).
let keysHandler = null;
export function onKeys(fn) {
  keysHandler = fn;
}
// A backup file sent from the phone's backup page.
let restoreHandler = null;
export function onRestore(fn) {
  restoreHandler = fn;
}
export function backupUrl(i) {
  return i ? 'http://' + i.ip + ':' + i.port + '/backup#pin=' + i.pin : null;
}

// The phone page where the user pastes their own API keys; null when the service isn't running.
export function setupUrl(i) {
  return i ? 'http://' + i.ip + ':' + i.port + '/setup#pin=' + i.pin : null;
}

export function onSearch(fn) {
  searchHandler = fn;
}

function handle(ev) {
  if (ev.type === 'volume') {
    const method = ev.action === 'up' ? 'volumeUp' : ev.action === 'down' ? 'volumeDown' : 'setMuted';
    const params = method === 'setMuted' ? { muted: ev.action === 'mute' } : {};
    luna('luna://com.webos.audio', method, params).catch(() => toast(t('Volume indisponível nesta TV')));
  } else if (ev.type === 'key') fireKey(ev.code);
  else if (ev.type === 'text') typeText(ev.text, ev.submit);
  else if (ev.type === 'search' && searchHandler && ev.text) searchHandler(ev.text);
  else if (ev.type === 'seek' && seekHandler) seekHandler(ev.to);
  else if (ev.type === 'open' && openHandler && ev.item) openHandler(ev);
  else if (ev.type === 'keys' && keysHandler && ev.keys) keysHandler(ev.keys);
  else if (ev.type === 'restore' && restoreHandler) restoreHandler();
}

// Polls forever; when the service isn't running (e.g. outside TizenBrew) it checks again slowly.
function poll(wait) {
  setTimeout(() => {
    request(BASE + '/api/events?since=' + last, 35000)
      .then((r) => {
        if (r) {
          if (!svcVersion) request(BASE + '/api/info', 3000).then(applyInfo).catch(() => {});
          (r.events || []).forEach(handle);
          last = r.last || last;
        }
        poll(0);
      })
      .catch(() => {
        if (serviceBridge && serviceBridge.cancel) serviceBridge.cancel();
        serviceBridge = null;
        svcVersion = 0;
        startService();
        poll(Math.min((wait || 2000) * 2, 60000));
      });
  }, wait);
}

// Keep the bridge reachable for the lifetime of the subscription.
let serviceBridge = null;
function startService() {
  if (serviceBridge) return true;
  if (typeof window.PalmServiceBridge !== 'function') return false;
  try {
    const bridge = new window.PalmServiceBridge();
    serviceBridge = bridge;
    bridge.onservicecallback = (raw) => {
      try {
        const response = JSON.parse(raw);
        if (!response.returnValue) serviceBridge = null;
      } catch (e) {
        serviceBridge = null;
      }
    };
    bridge.call('luna://com.stremio.sevenm.service/connect', JSON.stringify({ subscribe: true }));
    return true;
  } catch (e) {
    serviceBridge = null;
    return false;
  }
}

// Version of the TV service that is running (1 = before plugins / Live TV requests existed).
let svcVersion = 0;
export const serviceVersion = () => svcVersion;

function applyInfo(r) {
  if (!r) return r;
  if (r.last) last = Math.max(last, r.last);
  if (r.version) svcVersion = r.version;
  else if (!svcVersion) svcVersion = 1;
  return r;
}

export function start() {
  if (started) return;
  started = true;
  startService();
  window.addEventListener('pagehide', () => {
    if (serviceBridge && serviceBridge.cancel) serviceBridge.cancel();
    serviceBridge = null;
  });
  window.addEventListener('pageshow', startService);
  setTimeout(() => {
    request(BASE + '/api/info', 4000).then(applyInfo).catch(() => {}).then(() => poll(0));
  }, 500);
}

// { ip, port, pin, url } for Settings, or null when the service isn't running (after one restart try).
export function info() {
  const get = () =>
    request(BASE + '/api/info', 4000)
      .then((r) => {
        applyInfo(r);
        return r && r.ip ? { ip: r.ip, port: r.port, pin: r.pin, url: 'http://' + r.ip + ':' + r.port + '/#pin=' + r.pin } : null;
      })
      .catch(() => null);
  return get().then((i) => (i || !startService() ? i : new Promise((r) => setTimeout(r, 5000)).then(get)));
}

// QR code as an image (GIF data URL), readable from across the room.
export function qrImage(text, size) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const cell = Math.max(2, Math.floor(size / (qr.getModuleCount() + 8)));
  return qr.createDataURL(cell, cell * 4);
}
