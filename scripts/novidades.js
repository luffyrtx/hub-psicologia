/* Tela de Atualizações: mostra as versões e só atualiza quando a pessoa confirmar. */
(function () {
  var web = !window.hubDesktop && 'serviceWorker' in navigator && location.protocol.indexOf('http') === 0;
  var instalada = null, depois = 0;
  var ler = function (q) { return fetch('version.json' + q, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
  var logado = function () { var e = document.getElementById('entrada'); return !e || e.hidden; };
  var nome = function (n) { if (n < 1e6) return 'v' + n; var d = new Date(n * 60000), z = function (x) { return ('0' + x).slice(-2); }; return 'v' + d.getFullYear() + '.' + z(d.getMonth() + 1) + '.' + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()); };
  function el(tag, classe, pai, texto) { var e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; if (pai) pai.appendChild(e); return e; }
  function fechar() { var t = document.getElementById('atu'); if (t) t.remove(); }
  function aplicar() {
    navigator.serviceWorker.ready.then(function (r) { return r.update().then(function () { return r; }); }).then(function (r) {
      var novo = r.installing || r.waiting;
      var enviar = function () { var m = new MessageChannel(); m.port1.onmessage = function () { location.reload(); }; r.active.postMessage('atualizar', [m.port2]); };
      if (!novo) return enviar();
      novo.addEventListener('statechange', function () { if (novo.state === 'activated') enviar(); });
    }).catch(function () { if (window.Hub) Hub.aviso('Não foi possível atualizar agora. Tente de novo com internet.'); });
  }
  function desenhar(dados) {
    fechar();
    var t = el('div', '', document.body); t.id = 'atu'; t.style.background = getComputedStyle(document.body).backgroundColor;
    var c = el('div', 'atu-in', t), topo = el('div', 'atu-topo', c), tit = el('div', '', topo);
    el('h2', '', tit, 'Atualizações'); el('small', '', tit, 'Novidades e melhorias de cada versão.');
    var x = el('button', 'atu-b', topo, 'Voltar'); x.onclick = function () { depois = dados.versoes.length ? dados.versoes[0].versao : 0; fechar(); };
    var nova = dados.versoes.length && dados.versoes[0].versao > instalada;
    var st = el('div', 'atu-card atu-st', c), info = el('div', '', st);
    el('b', '', info, nova ? 'Chegou uma atualização' : 'Seu sistema está atualizado');
    el('small', '', info, 'Você está na versão ' + nome(instalada) + '.' + (nova ? ' Seus dados continuam guardados. Termine o que estiver preenchendo antes.' : ''));
    var b = el('button', 'atu-b' + (nova ? ' cheio' : ''), st, nova ? 'Atualizar agora' : 'Verificar agora');
    b.onclick = function () {
      if (nova) { b.disabled = true; b.textContent = 'Atualizando...'; return aplicar(); }
      if (window.hubDesktop) return Hub.aviso('No computador, use o menu Ajuda → Procurar atualização.');
      ler('?' + Date.now()).then(function (n) { desenhar({ versoes: n.historico }); Hub.aviso(n.versao > instalada ? 'Há uma atualização disponível.' : 'Seu sistema está atualizado.'); }).catch(function () { Hub.aviso('Sem internet para verificar.'); });
    };
    var busca = el('input', 'atu-busca', c); busca.placeholder = 'Buscar por funcionalidades'; busca.type = 'search';
    var cartoes = dados.versoes.map(function (v, i) {
      var d = el('details', 'atu-card', c); d.open = i === 0;
      var s = el('summary', '', d); el('b', '', s, v.itens[0].texto);
      var selos = el('div', '', s); el('span', 'atu-selo', selos, nome(v.versao));
      if (i === 0) el('span', 'atu-selo', selos, 'Mais recente');
      if (v.versao === instalada) el('span', 'atu-selo', selos, 'Você está aqui');
      el('small', '', s, v.data + ' · ' + v.itens.length + (v.itens.length > 1 ? ' itens' : ' item'));
      [['Novo', 'Novidades'], ['Melhoria', 'Melhorias'], ['Correção', 'Correções'], ['Aviso', 'Avisos']].forEach(function (g) {
        var itens = v.itens.filter(function (k) { return k.tipo === g[0]; }); if (!itens.length) return;
        el('span', 'atu-selo', d, g[1]); var ul = el('ul', '', d); itens.forEach(function (k) { el('li', '', ul, k.texto); });
      });
      return d;
    });
    busca.oninput = function () { var q = busca.value.toLowerCase(); cartoes.forEach(function (d) { d.hidden = d.textContent.toLowerCase().indexOf(q) < 0; }); };
  }
  function abrir() { ler('').then(function (v) { instalada = v.versao; desenhar({ versoes: v.historico }); }).catch(function () { if (window.Hub) Hub.aviso('Novidades indisponíveis agora.'); }); }
  window.HubAtualizacoes = abrir;
  function procurar() {
    if (instalada === null || !logado() || document.getElementById('atu')) return;
    var vista = Number(localStorage.getItem('hub_vista'));
    if (vista && instalada > vista) { localStorage.setItem('hub_vista', instalada); return abrir(); }
    localStorage.setItem('hub_vista', instalada);
    if (!web || !navigator.onLine) return;
    ler('?' + Date.now()).then(function (n) { if (n.versao > instalada && n.versao !== depois && logado()) desenhar({ versoes: n.historico }); }).catch(function () { });
  }
  ler('').then(function (v) { instalada = v.versao; procurar(); }).catch(function () { });
  var entrada = document.getElementById('entrada');
  if (entrada) new MutationObserver(function () { if (logado()) setTimeout(procurar, 1500); }).observe(entrada, { attributes: true, attributeFilter: ['hidden'] });
  setInterval(procurar, 15 * 60 * 1000);
  window.addEventListener('online', procurar);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) procurar(); });
})();
