/* Copia o site (index.html, estilos, scripts, ícones) para desktop/app e coloca a política de segurança do programa. */
'use strict';
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), dest = path.join(__dirname, 'app');
fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(dest, { recursive: true });
for (const item of ['estilos', 'scripts', 'icones']) fs.cpSync(path.join(raiz, item), path.join(dest, item), { recursive: true });
let host = '';
try { const m = /url:\s*'(https:\/\/[^']+)'/.exec(fs.readFileSync(path.join(raiz, 'scripts', 'configuracao.js'), 'utf8')); if (m) host = new URL(m[1]).origin; } catch (e) { }
const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://*.supabase.co wss://*.supabase.co" + (host ? ' ' + host + ' ' + host.replace('https', 'wss') : '') + "; object-src 'none'; base-uri 'none'; form-action 'none'";
let html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">').replace(/<link rel="manifest"[^>]*>\n?/, '');
fs.writeFileSync(path.join(dest, 'index.html'), html);
fs.copyFileSync(path.join(raiz, 'sw.js'), path.join(dest, 'sw.js'));
fs.copyFileSync(path.join(raiz, 'version.json'), path.join(dest, 'version.json'));
console.log('Pasta app preparada.');
