/* Atualiza as telas do programa a partir do site publicado. Os dados (cofre) não são tocados. */
'use strict';
const { app, net } = require('electron');
const fs = require('fs'), path = require('path');
const EMBUTIDO = path.join(__dirname, 'app');
const pasta = () => path.join(app.getPath('userData'), 'web-' + app.getVersion());
const ler = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
const numero = sw => Number((/hub-v(\d+)/.exec(sw) || [])[1] || 0);
/* usa a versão baixada, a não ser que o programa instalado já traga uma mais nova */
function atual() {
  for (const d of [pasta(), pasta() + '.anterior']) if (fs.existsSync(path.join(d, 'index.html')) && numero(ler(path.join(d, 'sw.js'))) >= numero(ler(path.join(EMBUTIDO, 'sw.js')))) return d;
  return EMBUTIDO;
}
function site() {
  for (const f of [path.join(path.dirname(process.execPath), 'site.txt'), path.join(__dirname, 'site.txt')]) {
    const u = ler(f).trim().replace(/\/+$/, ''); if (/^https:\/\/[A-Za-z0-9.-]+$/.test(u)) return u;
  }
  return '';
}
async function baixar(u) {
  const r = await net.fetch(u, { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status + ' em ' + u);
  return Buffer.from(await r.arrayBuffer());
}
/* Só consulta: diz se o site publicou uma versão mais nova. Quem mostra o aviso é a própria tela. */
const versao = t => { try { return Number(JSON.parse(t).versao) || 0; } catch (e) { return 0; } };
async function procurar() {
  const base = site();
  if (!base) return { erro: 'site' };
  try {
    const dados = JSON.parse(await baixar(base + '/version.json?' + Date.now()));
    return { nova: dados.versao > versao(ler(path.join(atual(), 'version.json'))) ? dados : null };
  } catch (e) { return { erro: 'rede' }; }
}
let ocupado = false;
async function aplicar(janela) {
  const base = site();
  if (!base || ocupado) return { erro: base ? 'ocupado' : 'site' };
  ocupado = true;
  try {
    const sw = await baixar(base + '/sw.js'), texto = sw.toString(), de = atual();
    if (numero(texto) < numero(ler(path.join(de, 'sw.js')))) return { erro: 'antigo' };
    const nomes = [...new Set((texto.match(/["'](?:\.\/)?(?:index\.html|version\.json|(?:scripts|estilos|icones)\/[\w.-]+)["']/g) || []).map(s => s.slice(1, -1).replace(/^\.\//, '')))];
    if (!nomes.includes('index.html')) nomes.push('index.html');
    if (nomes.length < 10) return { erro: 'incompleta' };
    const arqs = [['sw.js', sw]];
    for (const n of nomes) {
      let dados = await baixar(base + '/' + (n === 'index.html' ? '' : n));
      if (n === 'index.html') {
        const csp = /<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(ler(path.join(EMBUTIDO, 'index.html')));
        dados = Buffer.from(dados.toString().replace(/<meta charset="utf-8">/i, m => m + '\n' + (csp ? csp[0] : '')).replace(/<link rel="manifest"[^>]*>\n?/, ''));
      }
      arqs.push([n, dados]);
    }
    const novo = pasta() + '.novo', velho = pasta() + '.anterior';
    fs.rmSync(novo, { recursive: true, force: true });
    for (const [n, d] of arqs) { const f = path.join(novo, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, d); }
    fs.rmSync(velho, { recursive: true, force: true });
    if (fs.existsSync(pasta())) fs.renameSync(pasta(), velho);
    fs.renameSync(novo, pasta());
    setTimeout(() => janela.webContents.reload(), 100);
    return { ok: true };
  } catch (e) { return { erro: 'rede' }; }
  finally { ocupado = false; }
}
module.exports = { atual, procurar, aplicar };
