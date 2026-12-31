/* Ponte mínima entre a tela e o disco. Só isso fica disponível para a página. */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a);
contextBridge.exposeInMainWorld('hubDesktop', {
  atualizacao: { procurar: () => inv('atu:procurar'), aplicar: () => inv('atu:aplicar') },
  info: () => inv('disco:info'), ler: k => inv('disco:ler', k), gravar: (k, t) => inv('disco:gravar', k, t),
  gravarSinc: (k, t) => ipcRenderer.sendSync('disco:gravarSinc', k, t), apagar: k => inv('disco:apagar', k),
  lerArq: k => inv('disco:lerArq', k), gravarArq: (k, u8) => inv('disco:gravarArq', k, u8), apagarArq: k => inv('disco:apagarArq', k),
  limpar: () => inv('disco:limpar'), escolherPasta: () => inv('disco:escolherPasta'), abrirPasta: () => inv('disco:abrirPasta')
});
