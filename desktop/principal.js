/* HUB psicologia para Windows: janela própria, dados criptografados numa pasta escolhida pela psicóloga. */
'use strict';
const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, net, shell, safeStorage, session } = require('electron');
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { pathToFileURL } = require('url');
const atualizar = require('./atualizar.js');
const { Cofre } = require('./cofre.js');
const APP_DIR = path.join(__dirname, 'app');
/* Identidade do programa no Windows: a barra de tarefas usa o mesmo ícone do atalho instalado. */
app.setAppUserModelId('br.com.hubpsicologia.app');
/* A configuração (URL e chave do Supabase) pode ficar num arquivo "configuracao.js" AO LADO do programa (ou na pasta de dados do app):
   assim dá para preencher sem refazer o programa. Se não houver, vale o que veio dentro. */
function configExterna() {
  const cand = [process.env.HUB_CONFIG, path.join(path.dirname(process.execPath), 'configuracao.js'), path.join(app.getPath('userData'), 'configuracao.js')].filter(Boolean);
  for (const c of cand) { try { if (fs.statSync(c).isFile() && fs.statSync(c).size < 200000) return c; } catch (e) { } }
  return null;
}
let cofre = null, protegida = false, janela = null;

protocol.registerSchemesAsPrivileged([{ scheme: 'hub', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) { app.quit(); }
else app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });

const cfgArq = () => path.join(app.getPath('userData'), 'config.json');
const lerCfg = () => { try { return JSON.parse(fs.readFileSync(cfgArq(), 'utf8')); } catch (e) { return {}; } };
const gravarCfg = c => { fs.mkdirSync(path.dirname(cfgArq()), { recursive: true }); fs.writeFileSync(cfgArq(), JSON.stringify(c)); };
const padrao = () => path.join(app.getPath('documents'), 'HUB psicologia');

/* A chave que criptografa os dados fica protegida pelo Windows (DPAPI): só abre neste computador, nesta conta do Windows. */
function obterChave() {
  const arq = path.join(app.getPath('userData'), 'chave.hub'); let bruta = null;
  try { bruta = fs.readFileSync(arq); } catch (e) { }
  if (bruta) {
    try {
      if (bruta.subarray(0, 2).toString() === 'S1') return { chave: Buffer.from(safeStorage.decryptString(bruta.subarray(2)), 'base64'), protegida: true };
      return { chave: Buffer.from(bruta.subarray(2).toString(), 'base64'), protegida: false };
    } catch (e) { /* chave perdida: cria outra; os dados antigos não abrem, mas a sincronização baixa tudo de novo */ }
  }
  const chave = crypto.randomBytes(32); let prot = false;
  try { if (safeStorage.isEncryptionAvailable()) { fs.writeFileSync(arq, Buffer.concat([Buffer.from('S1'), safeStorage.encryptString(chave.toString('base64'))])); prot = true; } } catch (e) { }
  if (!prot) fs.writeFileSync(arq, Buffer.concat([Buffer.from('P0'), Buffer.from(chave.toString('base64'))]));
  return { chave, protegida: prot };
}
function escolherPasta(forcar) {
  if (process.env.HUB_PASTA_DADOS) return process.env.HUB_PASTA_DADOS;
  const c = lerCfg(); if (c.pasta && !forcar) { try { fs.mkdirSync(c.pasta, { recursive: true }); fs.accessSync(c.pasta, fs.constants.W_OK); return c.pasta; } catch (e) { } }
  const r = dialog.showMessageBoxSync({ type: 'question', title: 'Onde guardar os dados?', message: 'Onde você quer guardar os dados do HUB?', detail: 'Os arquivos ficam criptografados nessa pasta. Você pode mudar depois em Ajustes → Sincronização.\n\nSugestão: ' + padrao(), buttons: ['Usar a pasta Documentos (recomendado)', 'Escolher outra pasta…'], defaultId: 0, cancelId: 0, noLink: true });
  let pasta = padrao();
  if (r === 1) {
    const e = dialog.showOpenDialogSync({ title: 'Escolha a pasta dos dados', properties: ['openDirectory', 'createDirectory'] });
    if (e && e[0]) pasta = path.basename(e[0]) === 'HUB psicologia' ? e[0] : path.join(e[0], 'HUB psicologia');
  }
  gravarCfg(Object.assign(c, { pasta })); return pasta;
}
function abrirCofre(pasta) { const k = obterChave(); protegida = k.protegida; cofre = new Cofre(pasta, k.chave); }
const externo = u => { try { const x = new URL(u); if (x.protocol === 'https:' || x.protocol === 'mailto:') shell.openExternal(u); } catch (e) { } };

const origemOk = e => { try { return e.senderFrame && e.senderFrame.url.startsWith('hub://app/'); } catch (x) { return false; } };
const resp = fn => (e, ...a) => { if (!origemOk(e)) return { erro: 'origem' }; try { return fn(...a); } catch (x) { return { erro: x.codigo || 'falha' }; } };
const b = v => Buffer.from(v);
ipcMain.handle('atu:procurar', e => origemOk(e) ? atualizar.procurar() : { erro: 'origem' });
ipcMain.handle('atu:aplicar', e => origemOk(e) ? atualizar.aplicar(janela) : { erro: 'origem' });
ipcMain.handle('disco:info', resp(() => ({ ok: true, pasta: cofre.pasta, protegida, versao: app.getVersion(), plataforma: process.platform })));
ipcMain.handle('disco:ler', resp(k => { const v = cofre.ler('dados', k); return { ok: true, valor: v ? v.toString('utf8') : null }; }));
ipcMain.handle('disco:gravar', resp((k, t) => { cofre.gravar('dados', k, b(String(t))); return { ok: true }; }));
ipcMain.on('disco:gravarSinc', (e, k, t) => { try { if (!origemOk(e)) throw 0; cofre.gravar('dados', k, b(String(t))); e.returnValue = { ok: true }; } catch (x) { e.returnValue = { erro: (x && x.codigo) || 'falha' }; } });
ipcMain.handle('disco:lerArq', resp(k => { const v = cofre.ler('arqs', k); return { ok: true, valor: v ? new Uint8Array(v) : null }; }));
ipcMain.handle('disco:gravarArq', resp((k, u8) => { cofre.gravar('arqs', k, b(u8)); return { ok: true }; }));
ipcMain.handle('disco:apagarArq', resp(k => { cofre.apagar('arqs', k); return { ok: true }; }));
ipcMain.handle('disco:apagar', resp(k => { cofre.apagar('dados', k); return { ok: true }; }));
ipcMain.handle('disco:limpar', resp(() => { cofre.limpar(); return { ok: true }; }));
ipcMain.handle('disco:abrirPasta', resp(() => { shell.openPath(cofre.pasta); return { ok: true }; }));
ipcMain.handle('disco:escolherPasta', resp(() => {
  const e = dialog.showOpenDialogSync(janela, { title: 'Escolha a nova pasta dos dados', properties: ['openDirectory', 'createDirectory'] });
  if (!e || !e[0]) return { cancelado: true };
  const nova = path.basename(e[0]) === 'HUB psicologia' ? e[0] : path.join(e[0], 'HUB psicologia');
  if (path.resolve(nova) === path.resolve(cofre.pasta)) return { cancelado: true };
  const n = cofre.mover(nova); gravarCfg(Object.assign(lerCfg(), { pasta: nova })); cofre = new Cofre(nova, cofre.chave);
  return { ok: true, pasta: nova, copiados: n };
}));

function criarJanela() {
  janela = new BrowserWindow({ width: 1280, height: 820, minWidth: 360, minHeight: 560, show: false, autoHideMenuBar: true, title: 'HUB psicologia', backgroundColor: '#FAF5F7', icon: path.join(__dirname, 'build', 'icone.ico'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true } });
  janela.once('ready-to-show', () => janela.show());
  janela.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('hub://app/')) { e.preventDefault(); externo(u); } });
  janela.webContents.setWindowOpenHandler(({ url }) => { externo(url); return { action: 'deny' }; });
  janela.loadURL('hub://app/index.html');
  janela.on('closed', () => { janela = null; });
}
function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Arquivo', submenu: [{ label: 'Abrir a pasta dos dados', click: () => shell.openPath(cofre.pasta) }, { type: 'separator' }, { role: 'quit', label: 'Sair' }] },
    { label: 'Editar', submenu: [{ role: 'undo', label: 'Desfazer' }, { role: 'redo', label: 'Refazer' }, { type: 'separator' }, { role: 'cut', label: 'Recortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' }, { role: 'selectAll', label: 'Selecionar tudo' }] },
    { label: 'Exibir', submenu: [{ role: 'resetZoom', label: 'Tamanho normal' }, { role: 'zoomIn', label: 'Aumentar' }, { role: 'zoomOut', label: 'Diminuir' }, { role: 'togglefullscreen', label: 'Tela cheia' }] },
    { label: 'Ajuda', submenu: [{ label: 'Sobre o HUB psicologia', click: () => dialog.showMessageBox(janela, { type: 'info', title: 'Sobre', message: 'HUB psicologia ' + app.getVersion(), detail: 'Dados guardados em:\n' + cofre.pasta + '\n\n' + (protegida ? 'Criptografados com uma chave protegida pelo Windows.' : 'Atenção: este computador não oferece proteção do Windows para a chave. Use BitLocker.') }) }] }]));
}
app.whenReady().then(() => {
  protocol.handle('hub', req => {
    let p = decodeURIComponent(new URL(req.url).pathname); if (p === '/' || p === '') p = '/index.html';
    let full = path.normalize(path.join(atualizar.atual(), p));
    if (p === '/scripts/configuracao.js') { const ext = configExterna(); if (ext) full = ext; }
    if (!full.startsWith(atualizar.atual() + path.sep) && !(p === '/scripts/configuracao.js' && full === configExterna())) return new Response('proibido', { status: 403 });
    try { if (!fs.statSync(full).isFile()) throw 0; } catch (e) { return new Response('não encontrado', { status: 404 }); }
    return net.fetch(pathToFileURL(full).toString());
  });
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'notifications'));
  try { abrirCofre(escolherPasta(false)); } catch (e) { dialog.showErrorBox('Não foi possível abrir a pasta dos dados', 'Escolha outra pasta.'); try { abrirCofre(escolherPasta(true)); } catch (x) { app.quit(); return; } }
  menu(); criarJanela();
});
app.on('window-all-closed', () => app.quit());
