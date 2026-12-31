/* Liga tudo: monta o menu, abre o app, troca de tela e entende os toques. */
(function () {
  var ABAS = [['hoje', 'Hoje', 'home', 'telaHoje'], ['agenda', 'Agenda', 'calendar', 'telaAgenda'], ['pacientes', 'Pacientes', 'users', 'telaPacientes'], ['financeiro', 'Financeiro', 'wallet', 'telaFinanceiro'], ['prontuario', 'Prontuário', 'file', 'telaProntuario'], ['relatorios', 'Relatórios', 'chart', 'telaRelatorios'], ['ajustes', 'Ajustes', 'gear', 'telaAjustes'], ['atualizacoes', 'Atualizações', 'spark', 'telaAtualizacoes']];
  var FIXAS = 4;
  Hub.estado = { dia: new Date(), vista: 'dia', aba: 'hoje', filtroP: 'todos', buscaP: '', filtroF: 'todos', selPg: {}, prPac: '', rel: { periodo: '30', paciente: '', aba: 'painel' } };
  function abas() { var c = Hub.banco.conta(); return ABAS.filter(function (a) { return a[0] !== 'ajustes' && !(a[0] === 'prontuario' && c && c.papel === 'secretaria'); }); }
  Hub.mostrar = function () {
    var aba = ABAS.find(function (a) { return a[0] === Hub.estado.aba; });
    var guardada = !abas().slice(0, FIXAS).some(function (a) { return a[0] === aba[0]; });
    document.querySelectorAll('.btn-mais').forEach(function (b) { if (guardada) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.querySelectorAll('[data-ir]').forEach(function (b) { if (b.dataset.ir === aba[0]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    var c = document.getElementById('conteudo'); Hub[aba[3]](c); c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra'); if (Hub.atualizarSino) Hub.atualizarSino();
  };
  Hub.acoes.ir = function (a) { Hub.estado.aba = a.dataset.ir; Hub.mostrar(); window.scrollTo(0, 0); };
  Hub.entrar = function () {
    /* As primeiras abas ficam na barra; o resto vai para o botão "Mais". */
    var botao = function (a, classe) { return '<button class="' + classe + '" data-acao="ir" data-ir="' + a[0] + '">' + Hub.ic(a[2]) + '<span>' + a[1] + '</span></button>'; };
    var fixas = abas().slice(0, FIXAS), resto = abas().slice(FIXAS).concat(ABAS.filter(function (a) { return a[0] === 'ajustes'; }));
    var mais = function (classe) { return '<button class="' + classe + ' btn-mais" data-acao="mais" aria-haspopup="menu" aria-expanded="false"><svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Mais</span><svg class="ic seta" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>'; };
    document.getElementById('abas').innerHTML = fixas.map(function (a) { return botao(a, 'tab'); }).join('') + mais('tab');
    document.getElementById('abas-baixo').innerHTML = fixas.map(function (a) { return botao(a, ''); }).join('') + mais('');
    var extra = function (acao, icone, nome) { return '<button data-acao="' + acao + '">' + Hub.ic(icone) + '<span>' + nome + '</span></button>'; };
    document.getElementById('mais-abas').innerHTML = resto.map(function (a) { return botao(a, ''); }).join('') + extra('personalizar', 'eye', 'Personalizar') + extra('ajuda', 'search', 'Ajuda');
    document.getElementById('sair').hidden = !Hub.nuvemAtiva; if (Hub.nuvemAtiva && Hub.banco === Hub.bancoNuvem && !Hub.sincLigada) { Hub.sincLigada = true; Hub.bancoNuvem.aoMudarSinc(function () { Hub.atualizarSinc(); if (Hub.estado.aba === 'ajustes' && !document.getElementById('modais').innerHTML && Hub.sincPreencher) Hub.sincPreencher(); }); } if (Hub.atualizarSinc) Hub.atualizarSinc(); Hub.aplicarTema(Hub.banco.conta()); document.getElementById('aplicativo').hidden = false; Hub.mostrar(); if (Hub.ajudaIniciar) Hub.ajudaIniciar();
  };
  function fecharMais() {
    var m = document.getElementById('mais-pop'); if (m) m.hidden = true;
    document.querySelectorAll('.btn-mais').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  Hub.acoes.mais = function (b) {
    var m = document.getElementById('mais-pop'), abrir = m.hidden; fecharMais(); if (!abrir) return;
    var c = Hub.banco.conta() || {}, foto = Hub.imgSegura(c.foto);
    document.getElementById('mm-foto').innerHTML = foto ? '<img src="' + foto + '" alt="">' : Hub.esc(Hub.iniciais(c.nome));
    document.getElementById('mm-nome').textContent = c.nome || '';
    document.getElementById('mm-sub').textContent = (c.consultorio || '') + ' · ' + (c.papel === 'secretaria' ? 'secretária' : 'psicóloga');
    m.hidden = false; b.setAttribute('aria-expanded', 'true');
    var r = b.getBoundingClientRect(), embaixo = !!b.closest('.bottom');
    m.style.top = embaixo ? 'auto' : r.bottom + 14 + 'px';
    m.style.bottom = embaixo ? window.innerHeight - r.top + 14 + 'px' : 'auto';
    m.style.left = Math.max(8, Math.min(r.left + r.width / 2 - m.offsetWidth / 2, document.documentElement.clientWidth - m.offsetWidth - 8)) + 'px';
  };
  Hub.acoes['mais-fechar'] = fecharMais;
  /* Abre Ajustes já na parte pedida */
  Hub.irAjustes = function (sec) {
    Hub.estado.aba = 'ajustes'; Hub.estado.ajAbertos = Hub.estado.ajAbertos || (window.innerWidth > 760 ? { aparencia: true, marca: true } : {}); Hub.estado.ajAbertos[sec] = true; Hub.mostrar();
    var el = document.getElementById('sec-' + sec); if (el) el.scrollIntoView({ block: 'center' });
  };
  Hub.acoes.personalizar = function () { Hub.irAjustes('aparencia'); };
  document.addEventListener('click', function (e) { var t = e.target; if (!t.closest('.btn-mais') && (!t.closest('#mais-pop') || t.closest('button'))) fecharMais(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharMais(); });
  window.addEventListener('resize', fecharMais);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Hub.pedidoInstalar = e; document.querySelectorAll('.instalar-btn').forEach(function (b) { b.hidden = false; }); });
  Hub.acoes.instalar = function () { var e = Hub.pedidoInstalar; if (!e) return; e.prompt(); Hub.pedidoInstalar = null; document.querySelectorAll('.instalar-btn').forEach(function (b) { b.hidden = true; }); };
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
      if (window.HUB_SUPABASE) { Hub.carregando(false); var en = document.getElementById('entrada'); en.hidden = false; en.textContent = 'Não foi possível conectar. Fale com o suporte pelo WhatsApp (71) 98475-6524.'; return; }
      (Hub.desktop ? Hub.ligarEspelho() : Promise.resolve()).then(function () { Hub.carregando(false); if (Hub.banco.conta()) Hub.entrar(); else Hub.telaPrimeiroAcesso(); });
    }, 800);
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();
