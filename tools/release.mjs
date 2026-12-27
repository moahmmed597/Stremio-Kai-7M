import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appinfo = JSON.parse(fs.readFileSync(path.join(root, 'appinfo.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const repo = 'moahmmed597/Stremio-Kai-7M';
const tag = 'webos-v' + appinfo.version;
const out = path.join(root, 'release');
const ipkName = `${appinfo.id}_${appinfo.version}_all.ipk`;

const env = { ...process.env };
delete env.KAI_DEVLOG;
delete env.KAI_TMDB;
delete env.KAI_MDBLIST;
delete env.KAI_TRAKT_ID;
delete env.KAI_TRAKT_SECRET;
delete env.KAI_SIMKL_ID;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
execFileSync(process.execPath, [path.join(root, 'tools', 'build.mjs')], { stdio: 'inherit', env });

const bundle = fs.readFileSync(path.join(root, 'dist', 'app.js'), 'utf8');
// O webOS abre o app via file://, e o Chromium 38 não considera isso 'self' na CSP (tela preta na 1.0.0).
const html = fs.readFileSync(path.join(root, 'dist', 'index.html'), 'utf8');
const csp = (html.match(/Content-Security-Policy" content="([^"]*)/) || [])[1] || '';
if (csp && !/script-src[^;]*file:/.test(csp)) throw new Error('A CSP precisa liberar file: em script-src (senão a TV abre com tela preta).');
// Procura IPs de rede local reais (o texto de exemplo dos Ajustes é ignorado).
const leftover = bundle.replace(/192\.168\.0\.20:8096|192\.168\.1\.20:4567|ex\.: 192\.168\.0\.10/g, '').match(/\b192\.168\.\d+\.\d+|\b10\.\d+\.\d+\.\d+:\d+/);
if (leftover) {
  console.error('Encontrado no bundle:', leftover[0]);
  throw new Error('O bundle de release contém resto de configuração de desenvolvimento.');
}

// Stage the Node service separately from the browser files in the same IPK.
const appDir = path.join(out, 'app');
const serviceDir = path.join(out, 'service');
fs.cpSync(path.join(root, 'dist'), appDir, { recursive: true });
fs.mkdirSync(serviceDir);
for (const name of ['services.json', 'package.json']) {
  fs.copyFileSync(path.join(root, 'service', name), path.join(serviceDir, name));
}
fs.renameSync(path.join(appDir, 'remote-service.js'), path.join(serviceDir, 'remote-service.js'));
const cli = fileURLToPath(import.meta.resolve('@webos-tools/cli/bin/ares-package.js'));
execFileSync(process.execPath, [cli, appDir, serviceDir, '-o', out, '--no-minify'], {
  stdio: 'inherit', env: { ...env, APPDATA: path.join(out, 'cli') },
});
const ipk = fs.readFileSync(path.join(out, ipkName));
const sha256 = crypto.createHash('sha256').update(ipk).digest('hex');

const manifest = {
  id: appinfo.id,
  version: appinfo.version,
  type: 'web',
  title: appinfo.title,
  appDescription: pkg.description,
  iconUri: `https://raw.githubusercontent.com/${repo}/webos/src/static/largeIcon.png`,
  sourceUrl: `https://github.com/${repo}`,
  rootRequired: false,
  ipkUrl: `https://github.com/${repo}/releases/download/${tag}/${ipkName}`,
  ipkHash: { sha256: sha256 },
};
fs.writeFileSync(path.join(out, 'stremio-7m-webos.manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

console.log(`\nRelease ${tag} pronta em release/:`);
console.log(`  ${ipkName}  (${(ipk.length / 1024).toFixed(0)} KB, sha256 ${sha256})`);
console.log('  stremio-7m-webos.manifest.json');
console.log(`\nNo GitHub: crie a release com a tag ${tag} e anexe os dois arquivos.`);
