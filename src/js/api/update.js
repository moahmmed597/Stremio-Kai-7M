import { getJSON } from '../lib/http.js';
import * as store from '../lib/store.js';

export const REPO = 'moahmmed597/Stremio-Kai-7M';
export const REPO_URL = 'https://github.com/' + REPO;
export const VERSION = __KAI_VERSION__;
export const BUILD = __KAI_BUILD__; // ISO time of this build

const RAW = 'https://raw.githubusercontent.com/' + REPO + '/webos/';
// { build, version, message, date } of the newest build on GitHub.
export function latest() {
  const bust = '?t=' + Date.now();
  return Promise.all([
    getJSON(RAW + 'dist/build.json' + bust, { timeout: 15000, quiet: true }),
    getJSON('https://api.github.com/repos/' + REPO + '/commits?sha=webos&per_page=1', { timeout: 15000, quiet: true }).catch(() => null),
  ]).then((r) => {
    const b = r[0] || {};
    const c = r[1] && r[1][0] && r[1][0].commit;
    return {
      build: b.build,
      version: b.version || VERSION,
      message: c ? String(c.message).split('\n')[0] : '',
      date: (c && c.committer && c.committer.date) || b.build,
    };
  });
}

// The newest build when it differs from (and is newer than) the running one, else null.
export function check() {
  return latest().then((info) => {
    store.saveSettings({ lastUpdateCheck: Date.now() });
    return info.build && info.build !== BUILD && Date.parse(info.build) > Date.parse(BUILD) ? info : null;
  });
}

// The packaged loader resolves the webOS branch again at launch.
export function apply() {
  window.location.reload();
  return Promise.resolve(true);
}

// Automatic check at most once a day.
export function shouldAutoCheck() {
  const last = store.settings().lastUpdateCheck || 0;
  return Date.now() - last > 24 * 3600 * 1000;
}
