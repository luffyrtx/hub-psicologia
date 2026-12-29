/* Avisa que chegou atualização, mostra o que mudou e só aplica quando a pessoa confirmar. */
(function () {
  var web = !window.hubDesktop && 'serviceWorker' in navigator && location.protocol.indexOf('http') === 0;
  var instalada = null, depois = 0;
  var ler = function (q) { return fetch('version.json' + q, { cache: 'no-store' }).then(function (r) { return r.json(); }); };
  function janela(titulo, versoes, botao, acao) {
    if (document.getElementById('nov')) return;
    var f = document.createElement('div'); f.id = 'nov';
    var c = document.createElement('div'); c.setAttribute('role', 'dialog'); f.appendChild(c);
    var el = function (tag, texto, pai) { var e = document.createElement(tag); e.textContent = texto; (pai || c).appendChild(e); return e; };
    el('h2', titulo);
    if (!versoes.length) el('p', 'Ainda não há novidades registradas.');
    versoes.forEach(function (v) { el('h3', v.data); var ul = el('ul', ''); v.itens.forEach(function (i) { el('li', i.tipo + ': ' + i.texto, ul); }); });
    if (acao) el('p', 'Seus dados continuam guardados. Termine o que estiver preenchendo antes de atualizar.');
    el('button', botao).onclick = function () { f.remove(); if (acao) acao(); };
    if (acao) el('button', 'Depois').onclick = function () { depois = versoes.length ? versoes[0].versao : 0; f.remove(); };
    document.body.appendChild(f);
  }
  function aplicar() {
    navigator.serviceWorker.ready.then(function (r) { return r.update().then(function () { return navigator.serviceWorker.ready; }); }).then(function (r) {
      var sw = r.installing || r.waiting || r.active;
      var enviar = function () { var m = new MessageChannel(); m.port1.onmessage = function () { location.reload(); }; r.active.postMessage('atualizar', [m.port2]); };
      if (sw === r.active) return enviar();
      sw.addEventListener('statechange', function () { if (sw.state === 'activated') enviar(); });
    }).catch(function () { janela('Não foi possível atualizar agora. Tente de novo com internet.', [], 'Entendi'); });
  }
  function procurar() {
    if (!web || !navigator.onLine || instalada === null) return;
    ler('?' + Date.now()).then(function (n) {
      if (n.versao <= instalada || n.versao === depois) return;
      janela('Chegou uma atualização', n.historico.filter(function (v) { return v.versao > instalada; }), 'Atualizar agora', aplicar);
    }).catch(function () { });
  }
  ler('').then(function (v) {
    instalada = v.versao;
    var vista = Number(localStorage.getItem('hub_vista'));
    if (vista && v.versao > vista) janela('Atualizado! Veja o que mudou', v.historico.filter(function (x) { return x.versao > vista; }), 'Entendi');
    localStorage.setItem('hub_vista', v.versao); procurar();
  }).catch(function () { });
  setInterval(procurar, 15 * 60 * 1000);
  window.addEventListener('online', procurar);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) procurar(); });
  new MutationObserver(function () {
    var m = document.querySelector('main');
    if (!m || !window.Hub || !Hub.estado || Hub.estado.aba !== 'ajustes' || document.getElementById('nov-reg')) return;
    var b = document.createElement('button'); b.id = 'nov-reg'; b.type = 'button'; b.textContent = 'Ver novidades das atualizações';
    b.onclick = function () { ler('').then(function (v) { janela('Novidades', v.historico, 'Fechar'); }); };
    m.appendChild(b);
  }).observe(document.body, { childList: true, subtree: true });
})();
