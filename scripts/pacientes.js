/* Pacientes: lista com busca e filtros, cadastro e o resumo das sessões e do saldo de cada um. */
(function () {
  var comTermo = {}, CAT = { termo: 'Termo de consentimento', contrato: 'Contrato terapêutico', outro: 'Outro' };
  var ord = function (a, b) { return (a.data + a.hora).localeCompare(b.data + b.hora); };
  Hub.statusPgto = function (x) { return x.pago ? 'pago' : (x.data < Hub.hoje() ? 'atrasado' : 'pendente'); };
  Hub.resumo = function (p) {
    var ss = Hub.banco.ler('sessoes').filter(function (s) { return s.pacienteId === p.id; }), hoje = Hub.hoje();
    var feitas = ss.filter(function (s) { return s.status === 'realizada'; }).sort(ord), vem = ss.filter(function (s) { return s.status === 'agendada'; }).sort(ord);
    var contr = +p.contratadas || 0;
    var deve = Hub.banco.ler('pagamentos').filter(function (x) { return x.pacienteId === p.id && !x.pago; }).reduce(function (a, x) { return a + (+x.valor || 0); }, 0);
    return { feitas: feitas.length, agendadas: vem.length, faltas: ss.filter(function (s) { return s.status === 'falta'; }).length, contratadas: contr,
      restantes: contr ? Math.max(0, contr - feitas.length) : vem.length, prox: vem.filter(function (s) { return s.data >= hoje; })[0], ult: feitas[feitas.length - 1], deve: deve };
  };
  function cartao(p) {
    var r = Hub.resumo(p), pl = function (n, s, pn) { return n + ' ' + (n === 1 ? s : pn); };
    var pills = '<span class="pill ok">' + pl(r.feitas, 'realizada', 'realizadas') + '</span>' +
      (r.contratadas ? '<span class="pill cf">' + r.contratadas + ' contratadas</span>' : '') + '<span class="pill run">' + pl(r.restantes, 'restante', 'restantes') + '</span>' +
      (r.contratadas && p.status === 'ativo' && r.restantes <= 1 ? '<span class="pill warn">Pacote acabando</span>' : '') +
      (r.deve > 0 ? '<span class="pill bad">Deve ' + Hub.moeda(r.deve) + '</span>' : '') + (r.faltas ? '<span class="pill warn">' + pl(r.faltas, 'falta', 'faltas') + '</span>' : '') +
      (p.status === 'ativo' && !comTermo[p.id] ? '<span class="pill cf">Sem termo anexado</span>' : '');
    return '<div class="card pac' + (p.status === 'alta' ? ' apagado' : '') + '" data-acao="editar-paciente" data-id="' + Hub.esc(p.id) + '"><div class="pac-topo"><div class="av">' + Hub.esc(Hub.iniciais(p.nome)) + '</div><div class="pb"><h3>' + Hub.esc(p.nome) + '</h3>' +
      '<div class="meta">Próxima <b>' + (r.prox ? Hub.dataCurta(r.prox.data) + ' às ' + Hub.esc(r.prox.hora) : '—') + '</b> · Última <b>' + (r.ult ? Hub.dataCurta(r.ult.data) : '—') + '</b></div></div><span class="pill">' + Hub.esc(p.status) + '</span></div>' +
      '<div class="chips">' + pills + '</div><div class="t-act"><button class="btn sm" data-acao="agendar-paciente" data-id="' + Hub.esc(p.id) + '">' + Hub.ic('calendar') + 'Agendar</button><button class="btn sm" data-acao="registrar-atendimento" data-id="' + Hub.esc(p.id) + '">' + Hub.ic('check') + 'Já atendido</button><button class="btn sm" data-acao="pagar-paciente" data-id="' + Hub.esc(p.id) + '">' + Hub.ic('wallet') + 'Pagamento</button></div></div>';
  }
  Hub.telaPacientes = function (el) {
    var E = Hub.estado, todos = Hub.banco.ler('pacientes'); comTermo = {}; Hub.banco.ler('documentos').forEach(function (d) { if (d.categoria === 'termo') comTermo[d.pacienteId] = 1; });
    var chips = [['todos', 'Todos'], ['ativo', 'Ativos'], ['em pausa', 'Em pausa'], ['alta', 'Alta']].map(function (c) {
      var n = c[0] === 'todos' ? todos.length : todos.filter(function (p) { return p.status === c[0]; }).length;
      return '<button class="chip-btn" aria-pressed="' + (E.filtroP === c[0]) + '" data-acao="filtro-p" data-f="' + c[0] + '">' + c[1] + ' <span class="ct">' + n + '</span></button>';
    }).join('');
    el.innerHTML = '<div class="page-h"><div><h1>Pacientes</h1><p>Sessões feitas, restantes e saldo de cada um.</p></div><button class="btn primary" data-acao="novo-paciente">' + Hub.ic('plus') + 'Novo paciente</button></div>' +
      '<div class="toolbar"><div class="search">' + Hub.ic('search') + '<input type="search" id="busca-p" placeholder="Buscar paciente" maxlength="80" value="' + Hub.esc(E.buscaP) + '"></div></div><div class="chips-row">' + chips + '</div><div id="lista-p" class="tasks"></div>';
    function lista() {
      var q = E.buscaP.toLowerCase(), l = todos.filter(function (p) { return (E.filtroP === 'todos' || p.status === E.filtroP) && p.nome.toLowerCase().indexOf(q) >= 0; });
      document.getElementById('lista-p').innerHTML = l.length ? l.map(cartao).join('') : '<div class="empty span-all"><h3>' + (todos.length ? 'Ninguém encontrado' : 'Nenhum paciente ainda') + '</h3>' + (todos.length ? 'Tente outra busca ou filtro.' : 'Cadastre o primeiro para começar a agendar.') + '</div>';
    }
    lista(); document.getElementById('busca-p').addEventListener('input', function () { E.buscaP = this.value; lista(); });
  };
  function listaDocs(pid) {
    var l = Hub.banco.ler('documentos').filter(function (d) { return d.pacienteId === pid; });
    return l.length ? l.map(function (d) { return '<div class="item"><span class="an">' + Hub.ic('clip') + '<span>' + Hub.esc(d.nome) + ' <small class="sub">' + Hub.esc(CAT[d.categoria] || '') + '</small></span></span><span class="row"><button type="button" class="btn sm" data-acao="baixar-doc" data-id="' + Hub.esc(d.id) + '">Baixar</button><button type="button" class="icon-btn" data-acao="doc-del" data-id="' + Hub.esc(d.id) + '" data-p="' + Hub.esc(pid) + '" aria-label="Remover documento">' + Hub.ic('x') + '</button></span></div>'; }).join('') : '<p class="sub">Nenhum documento anexado ainda.</p>';
  }
  function formulario(p) {
    var novo = !p, c = Hub.banco.conta(), psi = c.papel !== 'secretaria'; p = p || { status: 'ativo', valor: c.valorPadrao || '', forma: 'Pix' };
    var dados = '<label>Nome<input id="p-nome" required maxlength="120" value="' + Hub.esc(p.nome || '') + '"></label>' +
      '<div class="grid2"><label>Contato<input id="p-contato" maxlength="120" value="' + Hub.esc(p.contato || '') + '"></label><label>Nascimento<input type="date" id="p-nasc" value="' + Hub.esc(p.nasc || '') + '"></label></div>' +
      '<label>Responsável legal (se for menor)<input id="p-resp" maxlength="120" value="' + Hub.esc(p.resp || '') + '"></label>' +
      '<label>Situação<select id="p-status">' + Hub.opt('ativo', 'Ativo', p.status) + Hub.opt('em pausa', 'Em pausa', p.status) + Hub.opt('alta', 'Alta', p.status) + '</select></label>';
    var cobr = '<div class="grid2"><label>Valor da sessão (R$)<input id="p-valor" type="number" min="0" step="0.01" value="' + Hub.esc(p.valor || '') + '"></label>' +
      '<label>Forma de pagamento<select id="p-forma">' + ['Pix', 'Dinheiro', 'Cartão', 'Transferência'].map(function (f) { return Hub.opt(f, f, p.forma); }).join('') + '</select></label></div>' +
      '<label>Sessões do pacote (opcional)<input id="p-contr" type="number" min="0" max="200" value="' + Hub.esc(p.contratadas || '') + '"></label><p class="hint">Com pacote, o HUB mostra quantas sessões restam e avisa quando estiver acabando.</p>';
    var obs = '<label>Observações administrativas<textarea id="p-obs" maxlength="500">' + Hub.esc(p.obs || '') + '</textarea></label><p class="hint">Aqui vão só dados de cadastro. O conteúdo das sessões fica no prontuário protegido.</p>';
    var abas = [['Dados', dados], ['Cobrança', cobr], ['Observações', obs]];
    if (!novo) abas.push(['Documentos', '<p class="sub" style="margin-bottom:8px">Termo de consentimento e contrato terapêutico assinados.</p><div class="row" style="margin-bottom:10px"><select id="doc-cat" style="width:auto;margin:0">' + Object.keys(CAT).map(function (k) { return Hub.opt(k, CAT[k]); }).join('') + '</select><label class="btn" for="in-doc">' + Hub.ic('clip') + 'Anexar</label><input type="file" id="in-doc" multiple hidden><button type="button" class="btn" data-acao="modelo-termo" data-id="' + Hub.esc(p.id) + '">' + Hub.ic('file') + 'Modelo de termo</button></div><div id="lista-docs">' + listaDocs(p.id) + '</div>']);
    var extra = novo ? '' : '<button type="button" class="btn sm" data-acao="exportar-paciente" data-id="' + Hub.esc(p.id) + '">' + Hub.ic('download') + 'Exportar dados</button>' + (psi ? '<button type="button" class="btn sm danger" data-acao="excluir-paciente" data-id="' + Hub.esc(p.id) + '">' + Hub.ic('trash') + 'Excluir</button>' : '');
    Hub.modal(novo ? 'Novo paciente' : 'Paciente', abas, function (f) {
      var nome = f.querySelector('#p-nome').value.trim(); if (!nome) { Hub.aviso('Escreva o nome.'); return false; }
      var q = function (i) { return f.querySelector(i).value.trim(); };
      Hub.banco.salvar('pacientes', Object.assign({}, p, { nome: nome, contato: q('#p-contato'), nasc: q('#p-nasc'), resp: q('#p-resp'), valor: q('#p-valor'), forma: q('#p-forma'), contratadas: q('#p-contr'), status: q('#p-status'), obs: q('#p-obs') }));
      Hub.mostrar(); Hub.aviso('Paciente salvo.');
    }, extra);
    if (!novo) document.getElementById('in-doc').addEventListener('change', function () {
      var arqs = Array.prototype.slice.call(this.files), cat = document.getElementById('doc-cat').value; this.value = '';
      arqs.forEach(function (a) {
        if (a.size > 10485760) { Hub.aviso(a.name.slice(0, 30) + ': passa de 10 MB.'); return; }
        var id = Hub.id();
        Hub.arquivos.salvar('documentos/' + id, a).then(function () { Hub.banco.salvar('documentos', { id: id, pacienteId: p.id, categoria: cat, nome: a.name.slice(0, 120), tipo: a.type, tamanho: a.size }); document.getElementById('lista-docs').innerHTML = listaDocs(p.id); Hub.aviso('Documento anexado.'); }, function () { Hub.aviso('Não foi possível guardar o arquivo.'); });
      });
    });
  }
  var achar = function (id) { return Hub.banco.ler('pacientes').find(function (x) { return x.id === id; }); };
  Hub.acoes['novo-paciente'] = function () { formulario(null); };
  Hub.acoes['editar-paciente'] = function (a) { formulario(achar(a.dataset.id)); };
  Hub.acoes['agendar-paciente'] = function (a) { Hub.abrirSessao(null, Hub.hoje(), null, a.dataset.id); };
  Hub.acoes['pagar-paciente'] = function (a) { Hub.abrirPagamento(a.dataset.id); };
  var br = function (d) { return d ? d.split('-').reverse().join('/') : '—'; };
  Hub.acoes['baixar-doc'] = function (a) { var m = Hub.banco.ler('documentos').find(function (x) { return x.id === a.dataset.id; }); Hub.arquivos.obter('documentos/' + a.dataset.id).then(function (b) { if (b && m) Hub.baixarBlob(b, m.nome); else Hub.aviso('Arquivo não encontrado.'); }); };
  Hub.acoes['doc-del'] = function (a) { Hub.arquivos.apagar('documentos/' + a.dataset.id); Hub.banco.apagar('documentos', a.dataset.id); document.getElementById('lista-docs').innerHTML = listaDocs(a.dataset.p); };
  Hub.acoes['excluir-paciente'] = function (a) {
    var p = achar(a.dataset.id); if (!p) return;
    Hub.confirmar('Excluir ' + p.nome + '?', 'Isto apaga também as sessões, os pagamentos, o plano de sessão, as anotações e os anexos deste paciente, e não dá para desfazer. Atenção: o prontuário tem prazo mínimo de guarda pelas normas do CFP. Se só quer parar de atender, use "Alta".', 'Excluir paciente', function () { Hub.banco.apagarPaciente(p.id); Hub.fechar(); Hub.estado.prPac = ''; Hub.mostrar(); Hub.aviso('Paciente excluído.'); }, { perigo: true, digitar: 'EXCLUIR' });
  };
  Hub.acoes['exportar-paciente'] = function (a) {
    var p = achar(a.dataset.id); if (!p) return;
    var ss = Hub.banco.ler('sessoes').filter(function (s) { return s.pacienteId === p.id; }).sort(function (x, y) { return (x.data + x.hora).localeCompare(y.data + y.hora); }), pg = Hub.banco.ler('pagamentos').filter(function (x) { return x.pacienteId === p.id; }).sort(function (x, y) { return x.data.localeCompare(y.data); });
    Hub.pdf('dados-do-paciente.pdf', 'Dados do paciente', p.nome + ' · gerado em ' + new Date().toLocaleDateString('pt-BR'), [{ h: 'Cadastro' }, { tabela: { cols: [['Campo', 2], ['Informação', 5]], linhas: [['Nome', p.nome], ['Contato', p.contato || '—'], ['Nascimento', br(p.nasc)], ['Responsável legal', p.resp || '—'], ['Valor da sessão', p.valor ? Hub.moeda(p.valor) : '—'], ['Forma de pagamento', p.forma], ['Situação', p.status], ['Observações', p.obs || '—']] } },
      { h: 'Sessões' }, { tabela: { cols: [['Data', 2], ['Hora', 1], ['Situação', 2], ['Modalidade', 2]], linhas: ss.map(function (s) { return [br(s.data), s.hora, s.status, s.modalidade]; }) } },
      { h: 'Pagamentos' }, { tabela: { cols: [['Data', 2], ['Valor', 2, true], ['Forma', 2], ['Situação', 2]], linhas: pg.map(function (x) { return [br(x.data), Hub.moeda(x.valor), x.forma, Hub.statusPgto(x) + (x.grupo ? ' (parcial)' : '')]; }) } },
      { p: 'Este documento não inclui o conteúdo do prontuário.' }]);
  };
  Hub.acoes['modelo-termo'] = function (a) {
    var p = achar(a.dataset.id), c = Hub.banco.conta();
    Hub.pdf('modelo-termo-de-consentimento.pdf', 'Termo de consentimento para atendimento psicológico', c.consultorio || '', [
      { p: 'Paciente: ' + p.nome + (p.resp ? '\nResponsável legal: ' + p.resp : '') },
      { p: 'Declaro que fui informado(a) sobre: a natureza do atendimento psicológico; o sigilo profissional, que só pode ser quebrado nas hipóteses previstas em lei e no Código de Ética Profissional do Psicólogo; as regras de agendamento, remarcação e faltas; o valor da sessão (' + (p.valor ? Hub.moeda(p.valor) : 'a combinar') + ') e a forma de pagamento (' + p.forma + '); a guarda dos registros conforme as normas do Conselho Federal de Psicologia; o tratamento dos meus dados pessoais, inclusive dados sensíveis de saúde, nos termos da Lei Geral de Proteção de Dados, e os meus direitos de acesso, correção, exportação e exclusão quando cabível; e que atendimentos online usam plataforma de vídeo escolhida pela psicóloga.' },
      { p: 'Concordo em iniciar o atendimento nessas condições.' }, { p: '\nLocal e data: ______________________________' }, { p: '\nAssinatura do(a) paciente ou responsável: ______________________________' },
      { p: '\nPsicóloga: ' + c.nome + (c.crp ? ' · CRP ' + c.crp : '') }, { p: '\nModelo para validação com o CRP ou com assessoria jurídica antes do uso.' }]);
  };
  Hub.acoes['filtro-p'] = function (a) { Hub.estado.filtroP = a.dataset.f; Hub.mostrar(); };
})();
