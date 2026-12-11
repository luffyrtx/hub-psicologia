/* Relatórios e painel: números, gráficos e exportação em Excel e PDF. Nada do prontuário entra aqui. */
(function () {
  var PER = [['7', '7 dias'], ['mes', 'Este mês'], ['30', '30 dias'], ['90', '3 meses'], ['ano', 'Este ano'], ['tudo', 'Tudo']];
  var DS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var soma = function (l) { return l.reduce(function (a, x) { return a + (+x.valor || 0); }, 0); };
  function inicio(p) { var h = Hub.hoje(); return p === '7' ? Hub.soma(h, -6) : p === '30' ? Hub.soma(h, -29) : p === '90' ? Hub.soma(h, -89) : p === 'mes' ? h.slice(0, 8) + '01' : p === 'ano' ? h.slice(0, 5) + '01-01' : ''; }
  function dados() {
    var R = Hub.estado.rel, ini = inicio(R.periodo), hoje = Hub.hoje(), sel = R.paciente, f = function (x) { return !sel || x.pacienteId === sel; };
    return { R: R, ini: ini, hoje: hoje, ps: Hub.banco.ler('pacientes'),
      ss: Hub.banco.ler('sessoes').filter(function (s) { return f(s) && s.data >= ini && s.data <= hoje; }),
      pg: Hub.banco.ler('pagamentos').filter(function (x) { return f(x) && x.data >= ini; }),
      todas: Hub.banco.ler('sessoes').filter(f), todosPg: Hub.banco.ler('pagamentos').filter(f) };
  }
  function nome(D, id) { var p = D.ps.find(function (x) { return x.id === id; }); return p ? p.nome : '(removido)'; }
  function calc(D) {
    var cnt = function (k) { return D.ss.filter(function (s) { return s.status === k; }).length; };
    var real = cnt('realizada'), falta = cnt('falta'), just = cnt('justificada'), base = real + falta + just;
    var pagos = D.pg.filter(function (x) { return x.pago; }), abertos = D.pg.filter(function (x) { return !x.pago; }), atras = abertos.filter(function (x) { return x.data < D.hoje; });
    var rec = soma(pagos), ab = soma(abertos), at = soma(atras), seen = {};
    D.ss.forEach(function (s) { if (s.status === 'realizada') seen[s.pacienteId] = 1; });
    var k = { real: real, falta: falta + just, taxa: base ? Math.round(real / base * 100) : 0, rec: rec, ab: ab, at: at, inad: (rec + ab) ? Math.round(at / (rec + ab) * 100) : 0, ticket: pagos.length ? rec / pagos.length : 0, atendidos: Object.keys(seen).length, cnt: cnt };
    var lista = D.ps.filter(function (p) { return !D.R.paciente || p.id === D.R.paciente; });
    var freq = [], fin = [];
    lista.forEach(function (p) {
      var m = D.ss.filter(function (s) { return s.pacienteId === p.id; }), c = function (x) { return m.filter(function (s) { return s.status === x; }).length; };
      var r = c('realizada'), f = c('falta'), j = c('justificada'), cr = c('cancelada') + c('remarcada'), b = r + f + j, pp = D.pg.filter(function (x) { return x.pacienteId === p.id; });
      if (m.length) freq.push([p.nome, r, f, j, cr, b ? Math.round(r / b * 100) + '%' : '—']);
      if (m.length || pp.length) { var ps = pp.filter(function (x) { return x.pago; }), ab2 = pp.filter(function (x) { return !x.pago; }), at2 = ab2.filter(function (x) { return x.data < D.hoje; }); fin.push([p.nome, r, soma(ps), soma(ab2) - soma(at2), soma(at2), soma(ab2)]); }
    });
    return { k: k, freq: freq, fin: fin };
  }
  function meses(D) {
    var out = [], d = new Date();
    for (var i = 5; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth() - i, 1), key = x.getFullYear() + '-' + Hub.pad(x.getMonth() + 1), m = D.todas.filter(function (s) { return s.data.slice(0, 7) === key && s.data <= D.hoje; });
      out.push({ l: x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), real: m.filter(function (s) { return s.status === 'realizada'; }).length, falta: m.filter(function (s) { return s.status === 'falta' || s.status === 'justificada'; }).length, rec: soma(D.todosPg.filter(function (p) { return p.pago && p.data.slice(0, 7) === key; })) });
    }
    return out;
  }
  function hbar(rows, fmt) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat(1));
    if (!rows.length || !rows.some(function (r) { return r[1] > 0; })) return '<p class="sub">Sem dados no período.</p>';
    return rows.map(function (r) { return '<div class="hb"><span class="hl">' + Hub.esc(r[0]) + '</span><div class="trilho"><i style="width:' + Math.max(2, r[1] / max * 100) + '%"></i></div><b>' + fmt(r[1]) + '</b></div>'; }).join('');
  }
  var n0 = function (v) { return v; };
  var tab = function (cab, linhas, fmts) {
    return '<div class="table-wrap"><table><thead><tr>' + cab.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + (linhas.length ? linhas.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (i === 0 ? ' class="wrap"' : '') + '>' + Hub.esc(fmts && fmts[i] ? fmts[i](v) : v) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + cab.length + '" class="sub">Sem dados no período.</td></tr>') + '</tbody></table></div>';
  };
  function painel(D, C) {
    var k = C.k, kpi = function (a, v, s, cl) { return '<div class="card kpi ' + (cl || '') + '"><div class="k">' + a + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; };
    var M = meses(D), mx = Math.max.apply(null, M.map(function (m) { return m.real + m.falta; }).concat(1)), mr = Math.max.apply(null, M.map(function (m) { return m.rec; }).concat(1));
    var emp = M.map(function (m) { var t = m.real + m.falta; return '<div class="day"><span class="val">' + (t || '') + '</span><div class="stack" style="height:' + Math.max(3, t / mx * 110) + 'px"><i class="s-ok" style="height:' + (t ? m.real / t * 100 : 0) + '%"></i><i class="s-bad" style="height:' + (t ? m.falta / t * 100 : 0) + '%"></i></div><span class="lbl">' + Hub.esc(m.l) + '</span></div>'; }).join('');
    var rec = M.map(function (m) { return '<div class="day"><span class="val">' + (m.rec ? Math.round(m.rec).toLocaleString('pt-BR') : '') + '</span><div class="stack" style="height:' + Math.max(3, m.rec / mr * 110) + 'px"><i style="height:100%"></i></div><span class="lbl">' + Hub.esc(m.l) + '</span></div>'; }).join('');
    var real = D.ss.filter(function (s) { return s.status === 'realizada'; }), cont = function (f) { var o = {}; real.forEach(function (s) { var x = f(s); o[x] = (o[x] || 0) + 1; }); return o; };
    var dia = cont(function (s) { return Hub.dataDe(s.data).getDay(); }), hor = cont(function (s) { return s.hora.slice(0, 2) + 'h'; }), pac = cont(function (s) { return nome(D, s.pacienteId); }), fp = {};
    D.pg.filter(function (x) { return x.pago; }).forEach(function (x) { fp[x.forma] = (fp[x.forma] || 0) + (+x.valor || 0); });
    var top = function (o, n) { return Object.keys(o).map(function (c) { return [c, o[c]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n); };
    var mod = [['Presencial', real.filter(function (s) { return s.modalidade !== 'online'; }).length], ['Online', real.filter(function (s) { return s.modalidade === 'online'; }).length]];
    var sts = [['Realizadas', 'realizada'], ['Faltas', 'falta'], ['Faltas justificadas', 'justificada'], ['Canceladas', 'cancelada'], ['Remarcadas', 'remarcada'], ['Aguardando confirmação', 'agendada']].map(function (s) { return [s[0], k.cnt(s[1])]; });
    var semana = [1, 2, 3, 4, 5, 6, 0].map(function (d) { return [DS[d], dia[d] || 0]; });
    return '<div class="kpis">' + kpi('Sessões realizadas', k.real, k.atendidos + ' paciente(s) atendido(s)', 'ok') + kpi('Comparecimento', k.taxa + '%', k.falta + ' falta(s) no período') + kpi('Recebido', Hub.moeda(k.rec), 'no período', 'ok') + kpi('Em aberto', Hub.moeda(k.ab), 'a receber e atrasado') +
      kpi('Inadimplência', k.inad + '%', Hub.moeda(k.at) + ' em atraso', k.at ? 'bad' : '') + kpi('Ticket médio', Hub.moeda(k.ticket), 'por pagamento') + '</div>' +
      '<div class="cols"><div class="card"><h3 class="sec-t">Sessões por mês</h3><div class="days">' + emp + '</div><div class="legenda"><span><i class="s-ok"></i>Realizadas</span><span><i class="s-bad"></i>Faltas</span></div></div>' +
      '<div class="card"><h3 class="sec-t">Recebido por mês (R$)</h3><div class="days">' + rec + '</div></div>' +
      '<div class="card"><h3 class="sec-t">Situação das sessões</h3>' + hbar(sts, n0) + '</div><div class="card"><h3 class="sec-t">Sessões por dia da semana</h3>' + hbar(semana, n0) + '</div>' +
      '<div class="card"><h3 class="sec-t">Formas de pagamento</h3>' + hbar(top(fp, 6), Hub.moeda) + '</div><div class="card"><h3 class="sec-t">Presencial e online</h3>' + hbar(mod, n0) + '</div>' +
      '<div class="card"><h3 class="sec-t">Pacientes com mais sessões</h3>' + hbar(top(pac, 6), n0) + '</div><div class="card"><h3 class="sec-t">Horários mais procurados</h3>' + hbar(top(hor, 6), n0) + '</div></div>';
  }
  Hub.telaRelatorios = function (el) {
    var D = dados(), R = D.R, C = calc(D), ps = D.ps;
    var per = PER.map(function (p) { return '<button class="chip-btn" aria-pressed="' + (R.periodo === p[0]) + '" data-acao="rel-periodo" data-p="' + p[0] + '">' + p[1] + '</button>'; }).join('');
    var abas = [['painel', 'Painel'], ['frequencia', 'Frequência'], ['financeiro', 'Financeiro']].map(function (a) { return '<button data-acao="rel-aba" data-a="' + a[0] + '" aria-pressed="' + (R.aba === a[0]) + '">' + a[1] + '</button>'; }).join('');
    var corpo = R.aba === 'painel' ? painel(D, C) : R.aba === 'frequencia' ? tab(['Paciente', 'Realizadas', 'Faltas', 'Justificadas', 'Canceladas/remarcadas', 'Comparecimento'], C.freq) : tab(['Paciente', 'Sessões', 'Recebido', 'Em aberto', 'Atrasado', 'Saldo devedor'], C.fin, [null, null, Hub.moeda, Hub.moeda, Hub.moeda, Hub.moeda]);
    el.innerHTML = '<div class="page-h"><div><h1>Relatórios</h1><p>Atendimentos e financeiro. O conteúdo do prontuário nunca entra aqui.</p></div><div class="row"><button class="btn" data-acao="rel-excel">' + Hub.ic('download') + 'Excel</button><button class="btn primary" data-acao="rel-pdf">' + Hub.ic('file') + 'PDF</button></div></div>' +
      '<div class="toolbar"><div class="seg">' + abas + '</div><select id="rel-pac" aria-label="Paciente"><option value="">Todos os pacientes</option>' + ps.map(function (p) { return Hub.opt(p.id, Hub.esc(p.nome), R.paciente); }).join('') + '</select></div><div class="chips-row">' + per + '</div>' + corpo;
    document.getElementById('rel-pac').addEventListener('change', function () { R.paciente = this.value; Hub.mostrar(); });
  };
  function rotulo(D) { return 'Período: ' + PER.find(function (p) { return p[0] === D.R.periodo; })[1] + ' · ' + (D.R.paciente ? nome(D, D.R.paciente) : 'todos os pacientes') + ' · ' + (Hub.banco.conta().consultorio || ''); }
  function resumoLinhas(C) { var k = C.k; return [['Sessões realizadas', k.real], ['Faltas (com justificadas)', k.falta], ['Comparecimento', k.taxa + '%'], ['Recebido', Hub.moeda(k.rec)], ['Em aberto', Hub.moeda(k.ab)], ['Em atraso', Hub.moeda(k.at)], ['Inadimplência', k.inad + '%'], ['Ticket médio', Hub.moeda(k.ticket)]]; }
  Hub.acoes['rel-periodo'] = function (a) { Hub.estado.rel.periodo = a.dataset.p; Hub.mostrar(); };
  Hub.acoes['rel-aba'] = function (a) { Hub.estado.rel.aba = a.dataset.a; Hub.mostrar(); };
  Hub.acoes['rel-pdf'] = function () {
    var D = dados(), C = calc(D), m = function (v) { return Hub.moeda(v); };
    Hub.pdf('hub-relatorio-' + Hub.hoje() + '.pdf', 'Relatório de atendimentos e financeiro', rotulo(D), [{ h: 'Resumo' }, { tabela: { cols: [['Indicador', 3], ['Valor', 2, true]], linhas: resumoLinhas(C) } },
      { h: 'Frequência por paciente' }, { tabela: { cols: [['Paciente', 4], ['Realiz.', 1.2, true], ['Faltas', 1.2, true], ['Justif.', 1.2, true], ['Cancel.', 1.2, true], ['Compar.', 1.4, true]], linhas: C.freq } },
      { h: 'Financeiro por paciente' }, { tabela: { cols: [['Paciente', 4], ['Sessões', 1.2, true], ['Recebido', 2, true], ['Em aberto', 2, true], ['Atrasado', 2, true]], linhas: C.fin.map(function (r) { return [r[0], r[1], m(r[2]), m(r[3]), m(r[4])]; }) } },
      { p: 'Este relatório não inclui conteúdo do prontuário.' }]);
  };
  Hub.acoes['rel-excel'] = function () {
    var D = dados(), C = calc(D);
    Hub.excel('hub-relatorio-' + Hub.hoje() + '.xlsx', [
      { name: 'Resumo', rows: [['Indicador', 'Valor']].concat(resumoLinhas(C).map(function (r) { return [r[0], String(r[1])]; })), widths: [28, 18] },
      { name: 'Frequência', rows: [['Paciente', 'Realizadas', 'Faltas', 'Justificadas', 'Canceladas/remarcadas', 'Comparecimento']].concat(C.freq), widths: [30, 12, 10, 12, 22, 16] },
      { name: 'Financeiro', rows: [['Paciente', 'Sessões', 'Recebido', 'Em aberto', 'Atrasado', 'Saldo devedor']].concat(C.fin), widths: [30, 10, 14, 14, 14, 16] },
      { name: 'Pagamentos', rows: [['Data', 'Paciente', 'Valor', 'Forma', 'Situação', 'Referente a', 'Parcial', 'Valor total da cobrança']].concat(D.pg.map(function (x) { return [x.data, nome(D, x.pacienteId), +x.valor || 0, x.forma, Hub.statusPgto(x), x.descricao || '', x.grupo ? 'Sim' : '', x.total || '']; })), widths: [12, 30, 12, 14, 12, 30, 10, 22] },
      { name: 'Sessões', rows: [['Data', 'Hora', 'Paciente', 'Situação', 'Modalidade']].concat(D.ss.map(function (s) { return [s.data, s.hora, nome(D, s.pacienteId), s.status, s.modalidade]; })), widths: [12, 8, 30, 16, 14] }]);
  };
})();
