/* Atualiza as telas do programa a partir do site publicado. Os dados (cofre) não são tocados. */
'use strict';
const { app, dialog, net } = require('electron');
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
let ocupado = false, recusada = '';
async function procurar(janela, manual) {
  const avisar = m => manual && dialog.showMessageBox(janela, { message: m });
  const base = site();
  if (!base) return avisar('Falta o endereço do site no arquivo site.txt, ao lado do programa.');
  if (ocupado) return; ocupado = true;
  try {
    const sw = await baixar(base + '/sw.js'), texto = sw.toString(), de = atual();
    if (numero(texto) < numero(ler(path.join(de, 'sw.js')))) return avisar('O site publicado é mais antigo que este programa. Publique a versão nova.');
    const nomes = [...new Set((texto.match(/["'](?:\.\/)?(?:index\.html|version\.json|(?:scripts|estilos|icones)\/[\w.-]+)["']/g) || []).map(s => s.slice(1, -1).replace(/^\.\//, '')))];
    if (!nomes.includes('index.html')) nomes.push('index.html');
    if (nomes.length < 10) throw new Error('lista de arquivos incompleta');
    const arqs = [['sw.js', sw]];
    for (const n of nomes) {
      let dados = await baixar(base + '/' + (n === 'index.html' ? '' : n));
      if (n === 'index.html') {
        const csp = /<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(ler(path.join(EMBUTIDO, 'index.html')));
        dados = Buffer.from(dados.toString().replace(/<meta charset="utf-8">/i, m => m + '\n' + (csp ? csp[0] : '')).replace(/<link rel="manifest"[^>]*>\n?/, ''));
      }
      arqs.push([n, dados]);
    }
    const igual = arqs.every(([n, d]) => { try { return fs.readFileSync(path.join(de, n)).equals(d); } catch (e) { return false; } });
    if (igual) return avisar('O programa já está atualizado.');
    if (!manual && recusada === texto) return;
    let notas = '';
    try {
      const antes = JSON.parse(ler(path.join(de, 'version.json')) || '{"versao":0}').versao;
      JSON.parse(arqs.find(a => a[0] === 'version.json')[1]).historico.filter(v => v.versao > antes).forEach(v => { notas += v.data + '\n' + v.itens.map(i => '• ' + i.tipo + ': ' + i.texto).join('\n') + '\n\n'; });
    } catch (e) { }
    const r = await dialog.showMessageBox(janela, { type: 'info', message: 'Há uma atualização do HUB.', detail: notas + 'Seus dados continuam guardados. Termine o que estiver preenchendo antes de atualizar.', buttons: ['Atualizar', 'Depois'], defaultId: 0, cancelId: 1 });
    if (r.response !== 0) { recusada = texto; return; }
    const novo = pasta() + '.novo', velho = pasta() + '.anterior';
    fs.rmSync(novo, { recursive: true, force: true });
    for (const [n, d] of arqs) { const f = path.join(novo, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, d); }
    fs.rmSync(velho, { recursive: true, force: true });
    if (fs.existsSync(pasta())) fs.renameSync(pasta(), velho);
    fs.renameSync(novo, pasta());
    janela.webContents.reload();
  } catch (e) { avisar('Não foi possível procurar atualização. Confira a internet e o endereço do site.'); }
  finally { ocupado = false; }
}
module.exports = { atual, procurar };
