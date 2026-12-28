/* Ajuda: botão flutuante com perguntas frequentes, passeio guiado e atalhos de teclado. */
(function () {
  var FAQ = [
    ['Como cadastro um paciente?', 'Abra Pacientes e toque em Novo paciente. Preencha o nome e, se quiser, valor da sessão, forma de pagamento e pacote.'],
    ['Como agendo as sessões do mês de uma vez?', 'Em Agenda, toque em Criar, escolha o paciente, o dia e a hora e, na aba "Online e repetição", escolha "Toda semana" e quantas sessões.'],
    ['Como remarco uma sessão?', 'Toque na sessão (na Agenda ou em Hoje) e em Remarcar. Escolha a nova data e hora: a sessão antiga fica como remarcada e o plano vai junto.'],
    ['Como registro um pagamento?', 'Em Financeiro, toque em Lançar pagamento. Para dar baixa em vários de uma vez, marque as caixinhas da lista e toque em "Marcar como pagos".'],
    ['O paciente pagou só uma parte. Como registro?', 'Em Financeiro, toque em Receber parte no pagamento pendente (ou escolha "Pago parcialmente" ao lançar). Informe quanto chegou: esse valor vira um pagamento pago e o que falta fica pendente, com o vencimento que você escolher.'],
    ['Como vejo quantas sessões faltam?', 'Em Pacientes, cada ficha mostra realizadas, restantes, a próxima e a última sessão. Com pacote, o HUB avisa quando está acabando.'],
    ['O que é o prontuário e quem vê?', 'É onde ficam pauta, atividades, anotações e anexos de cada sessão. Só a psicóloga abre, com PIN. Não aparece em relatórios nem em avisos.'],
    ['Esqueci o PIN do prontuário.', 'Na tela do PIN, toque em "Esqueci o PIN". Você confirma com a senha da conta e cria um novo. Nada do prontuário se perde.'],
    ['Como convido a secretária?', 'Em Ajustes → Equipe, digite o e-mail dela. Depois peça para ela criar a conta com esse mesmo e-mail. Ela vê agenda, pacientes e financeiro, nunca o prontuário.'],
    ['Como ativo os lembretes no celular?', 'Instale o app (botão Instalar app ou "Adicionar à tela inicial") e, em Ajustes → Lembretes no celular, toque em Ativar neste aparelho.'],
    ['Como tiro relatórios?', 'Em Relatórios, escolha o período e o paciente e toque em Excel ou PDF. Dá para exportar os dados de um paciente na ficha dele.'],
    ['Meus dados estão seguros?', 'No modo online, cada consultório fica isolado por regras do banco, o acesso é por login e há registro de quem mexeu em quê. Mesmo assim, baixe uma cópia de vez em quando em Ajustes.']
  ];
  var ATALHOS = [['N', 'Nova sessão'], ['H', 'Hoje'], ['A', 'Agenda'], ['P', 'Pacientes'], ['F', 'Financeiro'], ['O', 'Prontuário'], ['R', 'Relatórios'], ['J', 'Ajustes'], ['/', 'Buscar paciente'], ['← →', 'Dia, semana ou mês anterior e próximo (na Agenda)'], ['?', 'Esta ajuda']];
  Hub.ajudaIniciar = function () {
    if (!document.getElementById('ajuda-btn')) { var b = document.createElement('button'); b.id = 'ajuda-btn'; b.setAttribute('data-acao', 'ajuda'); b.setAttribute('aria-label', 'Ajuda'); b.textContent = '?'; document.body.appendChild(b); }
    if (!localStorage.getItem('hub_tour')) { localStorage.setItem('hub_tour', '1'); setTimeout(function () { Hub.confirmar('Bem-vinda ao HUB!', 'Quer um passeio rápido de 1 minuto pelas telas?', 'Fazer o passeio', function () { Hub.tour(); }, { carregar: false }); }, 700); }
  };
  Hub.acoes.ajuda = function () {
    Hub.modal('Ajuda', '<div class="row" style="margin-bottom:12px"><button type="button" class="btn primary" data-acao="tour">Fazer o passeio guiado</button></div>' +
      FAQ.map(function (f) { return '<details class="faq"><summary>' + Hub.esc(f[0]) + '</summary><p>' + Hub.esc(f[1]) + '</p></details>'; }).join('') +
      '<h3 class="sec-t" style="margin-top:16px">Atalhos do teclado</h3><div class="atalhos">' + ATALHOS.map(function (a) { return '<span><kbd>' + Hub.esc(a[0]) + '</kbd> ' + Hub.esc(a[1]) + '</span>'; }).join('') + '</div>', null);
  };
  /* ---- passeio guiado ---- */
  var visivel = function (sel) { var l = document.querySelectorAll(sel); for (var i = 0; i < l.length; i++) { var r = l[i].getBoundingClientRect(); if (r.width > 0 && r.height > 0) return l[i]; } return null; };
  Hub.tour = function () {
    Hub.fechar();
    var passos = [['[data-ir=hoje]', 'Hoje', 'O resumo do dia: sessões de hoje, o que está a receber e o que precisa de confirmação. Marque "Realizada" ou "Faltou" com um toque.'],
      ['[data-ir=agenda]', 'Agenda', 'Dia, semana e mês. Toque num horário vazio para criar uma sessão, ou repita sessões semanais de uma vez.'],
      ['[data-ir=pacientes]', 'Pacientes', 'Cadastro, quantas sessões já foram e quantas faltam, documentos e o termo de consentimento.'],
      ['[data-ir=financeiro]', 'Financeiro', 'Lance pagamentos, veja o que está atrasado e dê baixa em vários de uma vez.'],
      ['[data-ir=prontuario]', 'Prontuário', 'Pauta, atividades, anotações e anexos de cada sessão. Protegido por PIN e visível só para a psicóloga.'],
      ['[data-ir=relatorios]', 'Relatórios', 'Painel com gráficos e exportação em PDF e Excel.'],
      ['#sino', 'Avisos', 'O sino mostra o que merece atenção: pagamentos atrasados, pacote acabando, sessões para confirmar.'],
      ['#avatar', 'Ajustes', 'Cor, foto, logo, equipe, lembretes no celular e cópia de segurança. A bolinha "?" no canto sempre abre a ajuda.']]
      .map(function (p) {
        /* o que não está na barra fica dentro do botão "Mais" */
        var el = visivel(p[0]), guardado = !el && /data-ir=(prontuario|relatorios)/.test(p[0]) && document.querySelector(p[0]);
        return { el: guardado ? visivel('.btn-mais') : el, t: p[1], d: (guardado ? 'No botão "Mais". ' : '') + p[2] };
      }).filter(function (p) { return p.el; });
    if (!passos.length) return;
    var i = 0, raiz = document.createElement('div'); raiz.id = 'tour'; document.body.appendChild(raiz);
    function fim() { raiz.remove(); document.removeEventListener('keydown', tecla); Hub.acoes['tour-prox'] = Hub.acoes['tour-ant'] = Hub.acoes['tour-fim'] = null; }
    function tecla(e) { if (e.key === 'Escape') fim(); }
    function mostra() {
      var p = passos[i], r = p.el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, w = Math.min(320, W - 24), esq = Math.max(12, Math.min(W - w - 12, r.left + r.width / 2 - w / 2)), abaixo = r.top < H / 2;
      raiz.innerHTML = '<div class="tour-furo" style="top:' + (r.top - 6) + 'px;left:' + (r.left - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px"></div><div class="tour-card" role="dialog" aria-label="Passeio guiado" style="width:' + w + 'px;left:' + esq + 'px;' + (abaixo ? 'top:' + (r.bottom + 14) : 'bottom:' + (H - r.top + 14)) + 'px"><b>' + Hub.esc(p.t) + '</b><p>' + Hub.esc(p.d) + '</p><div class="rodape-d"><span class="sub">' + (i + 1) + ' de ' + passos.length + '</span><span class="sp"></span>' +
        '<button class="btn sm" data-acao="tour-fim">Pular</button>' + (i ? '<button class="btn sm" data-acao="tour-ant">Voltar</button>' : '') + '<button class="btn sm primary" data-acao="' + (i === passos.length - 1 ? 'tour-fim' : 'tour-prox') + '">' + (i === passos.length - 1 ? 'Concluir' : 'Próximo') + '</button></div></div>';
    }
    Hub.acoes['tour-prox'] = function () { if (i < passos.length - 1) { i++; mostra(); } };
    Hub.acoes['tour-ant'] = function () { if (i) { i--; mostra(); } };
    Hub.acoes['tour-fim'] = fim; document.addEventListener('keydown', tecla); mostra();
  };
  Hub.acoes.tour = function () { Hub.tour(); };
  /* ---- atalhos ---- */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || document.getElementById('aplicativo').hidden) return;
    var t = e.target, tag = (t.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
    if (document.getElementById('modais').innerHTML || document.getElementById('confirmacoes').innerHTML || document.getElementById('tour')) return;
    var k = e.key, ir = { h: 'hoje', a: 'agenda', p: 'pacientes', f: 'financeiro', o: 'prontuario', r: 'relatorios', j: 'ajustes' };
    if (k === '?') { e.preventDefault(); Hub.acoes.ajuda(); }
    else if (k === 'n') { e.preventDefault(); Hub.abrirSessao(null, Hub.iso(Hub.estado.dia)); }
    else if (ir[k.toLowerCase()] && k.length === 1) { if (k.toLowerCase() === 'o' && (Hub.banco.conta() || {}).papel === 'secretaria') return; Hub.estado.aba = ir[k.toLowerCase()]; Hub.mostrar(); window.scrollTo(0, 0); }
    else if (k === '/') { e.preventDefault(); Hub.estado.aba = 'pacientes'; Hub.mostrar(); var b = document.getElementById('busca-p'); if (b) b.focus(); }
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && Hub.estado.aba === 'agenda') Hub.acoes[k === 'ArrowLeft' ? 'anterior' : 'proximo']();
  });
})();
