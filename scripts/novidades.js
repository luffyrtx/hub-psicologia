/* Atualizações: tela no menu "Mais" e botão pequeno no topo. Nada abre sozinho e só atualiza quando a pessoa pedir. */
(function () {
  var web = !window.hubDesktop && 'serviceWorker' in navigator && location.protocol.indexOf('http') === 0;
  var programa = window.hubDesktop && window.hubDesktop.atualizacao;
  var atual = null, nova = null, falhou = false, busca = '';
  var ler = function (q) { return fetch('version.json' + q, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
  var logado = function () { var a = document.getElementById('aplicativo'); return !!a && !a.hidden; };
  var nome = function (n) { if (n < 1e6) return 'v' + n; var d = new Date(n * 60000), z = function (x) { return ('0' + x).slice(-2); }; return 'v' + d.getFullYear() + '.' + z(d.getMonth() + 1) + '.' + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()); };
  function el(tag, classe, pai, texto) { var e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; if (pai) pai.appendChild(e); return e; }

  function marcar() { var b = document.getElementById('atu-pend'); if (b) b.hidden = !nova; }
  function redesenhar() { marcar(); if (logado() && Hub.estado.aba === 'atualizacoes') Hub.mostrar(); }
  function carregar() {
    if (atual) return Promise.resolve();
    return ler('').then(function (v) { atual = v; falhou = false; });
  }
  /* Só consulta e acende o botão. */
  function procurar(avisar) {
    carregar().then(function () {
      if (!web && !programa) { if (avisar) Hub.aviso(window.hubDesktop ? 'Instale a versão nova do programa para atualizar por aqui.' : 'Não dá para verificar neste endereço.'); return; }
      var consulta = programa ? programa.procurar().then(function (r) { if (r.erro) throw r.erro; return r.nova; }) : ler('?' + Date.now());
      return consulta.then(function (n) {
        var antes = nova && nova.versao;
        nova = n && n.versao > atual.versao ? n : null;
        if (avisar) Hub.aviso(nova ? 'Há uma atualização disponível.' : 'Seu sistema está atualizado.');
        if ((nova && nova.versao) !== antes) redesenhar(); else marcar();
      });
    }).catch(function () { if (avisar) Hub.aviso('Sem internet para verificar.'); });
  }
  function aplicar(botao) {
    botao.disabled = true; botao.textContent = 'Atualizando...';
    var erro = function () { botao.disabled = false; botao.textContent = 'Atualizar agora'; Hub.aviso('Não foi possível atualizar agora. Tente de novo com internet.'); };
    if (programa) return programa.aplicar().then(function (r) { if (!r.ok) erro(); }, erro);
    navigator.serviceWorker.ready.then(function (r) { return r.update().then(function () { return r; }); }).then(function (r) {
      var sw = r.installing || r.waiting;
      var enviar = function () { var m = new MessageChannel(); m.port1.onmessage = function () { location.reload(); }; r.active.postMessage('atualizar', [m.port2]); };
      if (!sw) return enviar();
      sw.addEventListener('statechange', function () { if (sw.state === 'activated') enviar(); else if (sw.state === 'redundant') erro(); });
    }).catch(erro);
  }

  Hub.telaAtualizacoes = function (c) {
    c.innerHTML = '';
    var t = el('div', 'atu-in', c), h = el('div', 'page-h', t), tit = el('div', '', h);
    el('h1', '', tit, 'Atualizações'); el('p', '', tit, 'Novidades e melhorias de cada versão.');
    if (!atual) {
      el('p', 'sub', t, falhou ? 'Novidades indisponíveis agora. Abra a tela de novo com internet.' : 'Carregando...');
      if (!falhou) carregar().then(redesenhar, function () { falhou = true; redesenhar(); }); else falhou = false;
      return;
    }
    var campo = el('input', 'atu-busca', t); campo.type = 'search'; campo.placeholder = 'Buscar por funcionalidades'; campo.value = busca;
    var st = el('div', 'card atu-st', t);
    el('span', 'atu-ic', st).innerHTML = Hub.ic(nova ? 'download' : 'check');
    var info = el('div', '', st);
    el('b', '', info, nova ? 'Chegou uma atualização' : 'Seu sistema está atualizado');
    el('p', 'sub', info, 'Você está na versão ' + nome(atual.versao) + '.' + (nova ? ' Seus dados continuam guardados. Termine o que estiver preenchendo antes.' : ''));
    var b = el('button', 'btn block' + (nova ? ' primary' : ''), st, nova ? 'Atualizar agora' : 'Verificar agora');
    b.onclick = function () { if (nova) aplicar(b); else procurar(true); };

    var cartoes = (nova || atual).historico.map(function (v, i) {
      var d = el('details', 'card atu-v', t); d.open = i === 0;
      var s = el('summary', '', d); el('b', '', s, v.itens[0].texto);
      var selos = el('div', '', s); el('span', 'pill', selos, nome(v.versao));
      if (i === 0) el('span', 'pill ok', selos, 'Mais recente');
      if (v.versao === atual.versao) el('span', 'pill', selos, 'Você está aqui');
      el('small', '', s, v.data + ' · ' + v.itens.length + (v.itens.length > 1 ? ' itens' : ' item'));
      var corpo = el('div', 'atu-corpo', d);
      [['Novo', 'Novidades', 'run'], ['Melhoria', 'Melhorias', 'run'], ['Correção', 'Correções', 'warn'], ['Aviso', 'Avisos', 'bad']].forEach(function (g) {
        var itens = v.itens.filter(function (k) { return k.tipo === g[0]; }); if (!itens.length) return;
        el('span', 'pill ' + g[2], corpo, g[1]); var ul = el('ul', '', corpo); itens.forEach(function (k) { el('li', '', ul, k.texto); });
      });
      return d;
    });
    var filtrar = function () { busca = campo.value; var q = busca.toLowerCase(); cartoes.forEach(function (d) { d.hidden = d.textContent.toLowerCase().indexOf(q) < 0; }); };
    campo.oninput = filtrar; filtrar();
  };

  var app = document.getElementById('aplicativo');
  if (app) new MutationObserver(function () { if (logado()) procurar(); }).observe(app, { attributes: true, attributeFilter: ['hidden'] });
  setInterval(function () { if (logado()) procurar(); }, 15 * 60 * 1000);
  window.addEventListener('online', function () { if (logado()) procurar(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && logado()) procurar(); });
})();
