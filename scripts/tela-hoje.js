/* Tela "Hoje": resumo do dia, sessões para marcar, aniversários e próximas sessões. */
(function () {
  var ord = function (a, b) { return (a.data + a.hora).localeCompare(b.data + b.hora); };
  var ROT = { agendada: 'Agendada', realizada: 'Realizada', falta: 'Falta', justificada: 'Falta justificada', remarcada: 'Remarcada', cancelada: 'Cancelada' }, CL = { agendada: 'run', realizada: 'ok', falta: 'bad', justificada: 'warn' };
  Hub.zap = function (p, s) {
    var d = String(p && p.contato || '').replace(/\D/g, ''); if (d.length < 10 || d.length > 13) return '';
    var t = 'Olá, ' + p.nome.split(' ')[0] + '! Passando para lembrar da nossa sessão ' + (s.data === Hub.hoje() ? 'hoje' : 'dia ' + Hub.dataCurta(s.data)) + ' às ' + s.hora + '.' + (s.modalidade === 'online' && s.link ? ' Link: ' + s.link : '');
    return 'https://wa.me/' + (d.length <= 11 ? '55' + d : d) + '?text=' + encodeURIComponent(t);
  };
  function linha(s, ps, completo) {
    var p = ps.find(function (x) { return x.id === s.pacienteId; }), id = Hub.esc(s.id), z = s.status === 'agendada' ? Hub.zap(p, s) : '';
    var meet = s.modalidade === 'online' && s.link ? '<a class="btn sm" href="' + Hub.esc(s.link) + '" target="_blank" rel="noopener noreferrer">' + Hub.ic('video') + 'Entrar</a>' : '';
    var acoes = s.status === 'agendada' && completo ? '<button class="btn sm good" data-acao="marcar-sessao" data-st="realizada" data-id="' + id + '">' + Hub.ic('check') + 'Realizada</button><button class="btn sm" data-acao="marcar-sessao" data-st="falta" data-id="' + id + '">Faltou</button><button class="btn sm" data-acao="remarcar" data-id="' + id + '">Remarcar</button>' : '';
    return '<div class="card task st-' + Hub.esc(s.status) + '"><div class="t-top"><div><h3>' + Hub.esc(p ? p.nome : '(removido)') + '</h3><div class="chips"><span class="pill ' + (CL[s.status] || '') + '">' + ROT[s.status] + '</span><span class="pill">' + (s.modalidade === 'online' ? 'Online' : 'Presencial') + '</span>' + (s.data !== Hub.hoje() ? '<span class="pill cf">' + Hub.dataCurta(s.data) + '</span>' : '') + '</div></div><div class="timer">' + Hub.esc(s.hora) + '<small>' + s.min + ' min</small></div></div>' +
      '<div class="t-act">' + acoes + '<button class="btn sm" data-acao="abrir-sessao" data-id="' + id + '">Editar</button>' + (completo && (Hub.banco.conta() || {}).papel !== 'secretaria' ? '<button class="btn sm" data-acao="abrir-plano" data-id="' + id + '">' + Hub.ic('file') + 'Plano</button>' : '') + (z ? '<a class="btn sm" href="' + Hub.esc(z) + '" target="_blank" rel="noopener noreferrer">' + Hub.ic('send') + 'Lembrar</a>' : '') + meet + '</div></div>';
  }
  Hub.telaHoje = function (el) {
    var c = Hub.banco.conta(), hoje = Hub.hoje(), h = new Date().getHours(), ps = Hub.banco.ler('pacientes'), todas = Hub.banco.ler('sessoes'), pg = Hub.banco.ler('pagamentos');
    var dia = todas.filter(function (s) { return s.data === hoje && s.status !== 'cancelada' && s.status !== 'remarcada'; }).sort(ord);
    var conf = todas.filter(function (s) { return s.data < hoje && s.status === 'agendada'; }).sort(function (a, b) { return ord(b, a); }).slice(0, 6);
    var prox = todas.filter(function (s) { return s.data > hoje && s.status === 'agendada'; }).sort(ord).slice(0, 5);
    var anivs = ps.filter(function (p) { return p.nasc && p.nasc.slice(5) === hoje.slice(5); });
    var abertos = pg.filter(function (x) { return !x.pago; }), atras = abertos.filter(function (x) { return x.data < hoje; });
    var soma = function (l) { return l.reduce(function (a, x) { return a + (+x.valor || 0); }, 0); };
    var kpi = function (k, v, s, cl) { return '<div class="card kpi ' + (cl || '') + '"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; };
    el.innerHTML = '<div class="page-h"><div><h1>' + (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + Hub.esc(c.nome.split(' ')[0]) + '</h1><p class="cap">' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + '</p></div><button class="btn primary" data-acao="nova-sessao">' + Hub.ic('plus') + 'Nova sessão</button></div>' +
      (anivs.length ? '<div class="hint" style="margin-bottom:14px">Aniversário hoje: <b>' + anivs.map(function (p) { return Hub.esc(p.nome); }).join(', ') + '</b></div>' : '') +
      '<div class="kpis">' + kpi('Sessões hoje', dia.length, dia.filter(function (s) { return s.status === 'agendada'; }).length + ' por fazer') + kpi('Realizadas hoje', dia.filter(function (s) { return s.status === 'realizada'; }).length, 'até agora', 'ok') + kpi('A receber', Hub.moeda(soma(abertos)), abertos.length + ' pagamento(s)') + kpi('Em atraso', Hub.moeda(soma(atras)), atras.length + ' pagamento(s)', atras.length ? 'bad' : '') + '</div>' +
      (conf.length ? '<h2 class="sec-t">Confirme como foram</h2><div class="tasks" style="margin-bottom:20px">' + conf.map(function (s) { return linha(s, ps, true); }).join('') + '</div>' : '') +
      '<h2 class="sec-t">Sessões de hoje</h2>' + (dia.length ? '<div class="tasks">' + dia.map(function (s) { return linha(s, ps, true); }).join('') + '</div>' : '<div class="empty"><h3>Nenhuma sessão hoje</h3>Aproveite o dia ou agende uma sessão.<div class="row"><button class="btn primary" data-acao="nova-sessao">' + Hub.ic('plus') + 'Agendar</button></div></div>') +
      (prox.length ? '<h2 class="sec-t" style="margin-top:20px">Próximas sessões</h2><div class="tasks">' + prox.map(function (s) { return linha(s, ps, false); }).join('') + '</div>' : '');
  };
  Hub.acoes['marcar-sessao'] = function (a) {
    var s = Hub.banco.ler('sessoes').find(function (x) { return x.id === a.dataset.id; }); if (!s) return;
    s.status = a.dataset.st; Hub.banco.salvar('sessoes', s); Hub.aviso(s.status === 'realizada' ? 'Sessão marcada como realizada.' : 'Falta registrada.'); Hub.mostrar(); Hub.processando('Atualizando…', 350);
  };
})();
