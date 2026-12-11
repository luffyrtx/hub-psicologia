/* Liga tudo: monta o menu, abre o app, troca de tela e entende os toques. */
(function () {
  var ABAS = [['hoje', 'Hoje', 'home', 'telaHoje'], ['agenda', 'Agenda', 'calendar', 'telaAgenda'], ['pacientes', 'Pacientes', 'users', 'telaPacientes'], ['financeiro', 'Financeiro', 'wallet', 'telaFinanceiro'], ['prontuario', 'Prontuário', 'file', 'telaProntuario'], ['relatorios', 'Relatórios', 'chart', 'telaRelatorios'], ['ajustes', 'Ajustes', 'gear', 'telaAjustes']];
  Hub.estado = { dia: new Date(), vista: 'dia', aba: 'hoje', filtroP: 'todos', buscaP: '', filtroF: 'todos', selPg: {}, prPac: '', rel: { periodo: '30', paciente: '', aba: 'painel' } };
  function abas() { var c = Hub.banco.conta(); return ABAS.filter(function (a) { return a[0] !== 'ajustes' && !(a[0] === 'prontuario' && c && c.papel === 'secretaria'); }); }
  Hub.mostrar = function () {
    var aba = ABAS.find(function (a) { return a[0] === Hub.estado.aba; });
    document.querySelectorAll('[data-ir]').forEach(function (b) { if (b.dataset.ir === aba[0]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    var c = document.getElementById('conteudo'); Hub[aba[3]](c); c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra'); if (Hub.atualizarSino) Hub.atualizarSino();
  };
  Hub.acoes.ir = function (a) { Hub.estado.aba = a.dataset.ir; Hub.mostrar(); window.scrollTo(0, 0); };
  Hub.entrar = function () {
    document.getElementById('abas').innerHTML = abas().map(function (a) { return '<button class="tab" data-acao="ir" data-ir="' + a[0] + '">' + Hub.ic(a[2]) + a[1] + '</button>'; }).join('');
    document.getElementById('abas-baixo').innerHTML = abas().map(function (a) { return '<button data-acao="ir" data-ir="' + a[0] + '">' + Hub.ic(a[2]) + '<span>' + a[1] + '</span></button>'; }).join('');
    document.getElementById('sair').hidden = !Hub.nuvemAtiva; if (Hub.nuvemAtiva && Hub.banco === Hub.bancoNuvem && !Hub.sincLigada) { Hub.sincLigada = true; Hub.bancoNuvem.aoMudarSinc(function () { Hub.atualizarSinc(); if (Hub.estado.aba === 'ajustes' && !document.getElementById('modais').innerHTML && Hub.sincPreencher) Hub.sincPreencher(); }); } if (Hub.atualizarSinc) Hub.atualizarSinc(); Hub.aplicarTema(Hub.banco.conta()); document.getElementById('aplicativo').hidden = false; Hub.mostrar(); if (Hub.ajudaIniciar) Hub.ajudaIniciar();
  };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Hub.pedidoInstalar = e; document.getElementById('instalar').hidden = false; });
  Hub.acoes.instalar = function () { var e = Hub.pedidoInstalar; if (!e) return; e.prompt(); Hub.pedidoInstalar = null; document.getElementById('instalar').hidden = true; };
  document.addEventListener('click', function (e) {
    if (Hub.liberadoAte > Date.now()) Hub.liberadoAte = Date.now() + 300000;
    var a = e.target.closest('[data-acao]');
    if (a && Hub.acoes[a.dataset.acao]) Hub.acoes[a.dataset.acao](a, e);
  });
  /* O prontuário volta a pedir o PIN depois de 5 minutos parado. */
  setInterval(function () { if (Hub.estado.aba === 'prontuario' && !(Hub.liberadoAte > Date.now()) && !document.getElementById('confirmacoes').innerHTML && !document.getElementById('aplicativo').hidden) Hub.mostrar(); }, 30000);
  if (Hub.banco.conta()) Hub.aplicarTema(Hub.banco.conta());
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (Hub.nuvemAtiva) { Hub.iniciarNuvem(); return; }
      if (window.HUB_SUPABASE) { Hub.carregando(false); var en = document.getElementById('entrada'); en.hidden = false; en.textContent = 'Não foi possível carregar o Supabase. Confira a configuração.'; return; }
      (Hub.desktop ? Hub.ligarEspelho() : Promise.resolve()).then(function () { Hub.carregando(false); if (Hub.banco.conta()) Hub.entrar(); else Hub.telaPrimeiroAcesso(); });
    }, 800);
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();
