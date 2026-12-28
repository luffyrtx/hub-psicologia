/* Financeiro: lançar pagamentos, ver o que foi recebido, o que falta e o que está atrasado. */
(function () {
  var soma = function (l) { return l.reduce(function (a, x) { return a + (+x.valor || 0); }, 0); };
  function barraLote(E) {
    var ids = Object.keys(E.selPg).filter(function (k) { return E.selPg[k]; }), pg = Hub.banco.ler('pagamentos').filter(function (x) { return ids.indexOf(x.id) >= 0 && !x.pago; });
    if (!pg.length) return '';
    return '<div class="lote"><span><b>' + pg.length + ' selecionado(s)</b> · ' + Hub.moeda(soma(pg)) + '</span><span class="row"><button class="btn good" data-acao="pagar-lote">' + Hub.ic('check') + 'Marcar como pagos</button><button class="btn" data-acao="sel-limpar">Limpar</button></span></div>';
  }
  Hub.telaFinanceiro = function (el) {
    var E = Hub.estado, c = Hub.banco.conta(), hoje = Hub.hoje(), mesAtual = hoje.slice(0, 7), ps = Hub.banco.ler('pacientes'), pg = Hub.banco.ler('pagamentos');
    var pago = pg.filter(function (x) { return x.pago && x.data.slice(0, 7) === mesAtual; }), abertos = pg.filter(function (x) { return !x.pago; }), atras = abertos.filter(function (x) { return x.data < hoje; });
    var meses = [], max = 1, i;
    for (i = 5; i >= 0; i--) { var d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1), k = d.getFullYear() + '-' + Hub.pad(d.getMonth() + 1), t = soma(pg.filter(function (x) { return x.pago && x.data.slice(0, 7) === k; })); max = Math.max(max, t); meses.push([d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), t]); }
    var barras = meses.map(function (m) { return '<div class="day"><span class="val">' + (m[1] ? Math.round(m[1]).toLocaleString('pt-BR') : '') + '</span><div class="stack" style="height:' + Math.max(3, m[1] / max * 110) + 'px"><i class="i-ok" style="height:100%"></i></div><span class="lbl">' + Hub.esc(m[0]) + '</span></div>'; }).join('');
    var kpi = function (k, v, s, cl) { return '<div class="card kpi ' + (cl || '') + '"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; };
    var chips = [['todos', 'Todos'], ['pendente', 'Pendentes'], ['atrasado', 'Atrasados'], ['pago', 'Pagos']].map(function (x) { return '<button class="chip-btn" aria-pressed="' + (E.filtroF === x[0]) + '" data-acao="filtro-f" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    var pf = c.tipo === 'pf', lista = pg.filter(function (x) { return E.filtroF === 'todos' || Hub.statusPgto(x) === E.filtroF; }).sort(function (a, b) { return b.data.localeCompare(a.data); });
    var linhas = lista.map(function (x) {
      var p = ps.find(function (q) { return q.id === x.pacienteId; }), st = Hub.statusPgto(x);
      return '<tr data-acao="editar-pgto" data-id="' + Hub.esc(x.id) + '" class="clicavel"><td class="ck" data-acao="nada">' + (x.pago ? '' : '<input type="checkbox" data-acao="sel-pg" data-id="' + Hub.esc(x.id) + '"' + (E.selPg[x.id] ? ' checked' : '') + ' aria-label="Selecionar">') + '</td><td>' + Hub.dataCurta(x.data) + '</td><td class="wrap">' + Hub.esc(p ? p.nome : '(removido)') + '</td><td>' + Hub.moeda(x.valor) + (x.total && x.total > x.valor + 0.005 ? ' <small class="sub">de ' + Hub.moeda(x.total) + '</small>' : '') + '</td><td>' + Hub.esc(x.forma) + '</td><td><span class="pill ' + { pago: 'ok', pendente: 'warn', atrasado: 'bad' }[st] + '">' + st + '</span>' + (x.grupo ? ' <span class="pill cf">parcial</span>' : '') + '</td>' +
        (pf ? '<td>' + (x.recibo ? 'Emitido' : (x.pago ? 'Falta emitir' : '—')) + '</td>' : '') + '<td>' + (x.pago ? '' : '<button class="btn sm" data-acao="pagar-agora" data-id="' + Hub.esc(x.id) + '">Marcar pago</button> <button class="btn sm" data-acao="pagar-parcial" data-id="' + Hub.esc(x.id) + '">Receber parte</button>') + '</td></tr>';
    }).join('');
    el.innerHTML = '<div class="page-h"><div><h1>Financeiro</h1><p>Recebido, a receber e atrasado.</p></div><button class="btn primary" data-acao="novo-pgto">' + Hub.ic('plus') + 'Lançar pagamento</button></div>' +
      '<div class="kpis">' + kpi('Recebido no mês', Hub.moeda(soma(pago)), pago.length + ' pagamento(s)', 'ok') + kpi('A receber', Hub.moeda(soma(abertos)), abertos.length + ' em aberto') + kpi('Em atraso', Hub.moeda(soma(atras)), atras.length + ' pagamento(s)', atras.length ? 'bad' : '') + kpi('Ticket médio', Hub.moeda(pago.length ? soma(pago) / pago.length : 0), 'neste mês') + '</div>' +
      '<div class="card" style="margin-bottom:14px"><h3 class="sec-t">Recebido por mês (R$)</h3><div class="days">' + barras + '</div></div><div class="chips-row">' + chips + '</div>' +
      barraLote(E) + (lista.length ? '<div class="table-wrap"><table><thead><tr><th class="ck"><input type="checkbox" data-acao="sel-todos" aria-label="Selecionar todos em aberto"></th><th>Data</th><th>Paciente</th><th>Valor</th><th>Forma</th><th>Situação</th>' + (pf ? '<th>Receita Saúde</th>' : '') + '<th></th></tr></thead><tbody>' + linhas + '</tbody></table></div>' : '<div class="empty"><h3>Nenhum pagamento aqui</h3>Lance o primeiro para acompanhar o que entrou e o que falta.</div>') +
      (pf ? '<p class="sub" style="margin-top:12px">Como pessoa física, o recibo válido para o Imposto de Renda é emitido no app Receita Saúde. Marque aqui quando já tiver emitido.</p>' : '');
  };
  Hub.abrirPagamento = function (pacId, pg) {
    var ps = Hub.banco.ler('pacientes'), c = Hub.banco.conta();
    if (!ps.length) { Hub.aviso('Cadastre um paciente primeiro.'); return; }
    var novo = !pg, p0 = ps.find(function (x) { return x.id === pacId; }) || ps[0];
    pg = pg || { pacienteId: p0.id, valor: p0.valor || c.valorPadrao || '', data: Hub.hoje(), forma: p0.forma || 'Pix', pago: true, descricao: '', recibo: false };
    var corpo = '<label>Paciente<select id="g-paciente">' + ps.map(function (p) { return Hub.opt(p.id, Hub.esc(p.nome), pg.pacienteId); }).join('') + '</select></label>' +
      '<div class="grid2"><label>Valor (R$)<input id="g-valor" type="number" min="0.01" step="0.01" required value="' + Hub.esc(pg.valor) + '"></label><label>Data (pagamento ou vencimento)<input type="date" id="g-data" required value="' + Hub.esc(pg.data) + '"></label></div>' +
      '<div class="grid2"><label>Forma<select id="g-forma">' + ['Pix', 'Dinheiro', 'Cartão', 'Transferência'].map(function (f) { return Hub.opt(f, f, pg.forma); }).join('') + '</select></label><label>Situação<select id="g-pago">' + Hub.opt('1', 'Pago', pg.pago ? '1' : '0') + Hub.opt('0', 'Pendente', pg.pago ? '1' : '0') + (!novo && pg.pago ? '' : Hub.opt('p', 'Pago parcialmente', '0')) + '</select></label></div>' +
      '<div id="g-parcial" hidden><div class="grid2"><label>Valor recebido agora (R$)<input id="g-recebido" type="number" min="0.01" step="0.01"></label><label>Vencimento do restante<input type="date" id="g-venc" value="' + Hub.soma(Hub.hoje(), 7) + '"></label></div><p class="hint">O que faltar fica como pendente, ligado a esta cobrança.</p></div>' +
      '<div' + (c.tipo === 'pf' ? ' class="grid2"' : '') + '><label>Referente a (opcional)<input id="g-desc" maxlength="120" placeholder="Ex.: pacote de 4 sessões" value="' + Hub.esc(pg.descricao || '') + '"></label>' +
      (c.tipo === 'pf' ? '<label>Recibo no Receita Saúde<select id="g-recibo">' + Hub.opt('0', 'Ainda não emitido', pg.recibo ? '1' : '0') + Hub.opt('1', 'Já emitido', pg.recibo ? '1' : '0') + '</select></label>' : '') + '</div>';
    var extra = novo ? '' : '<button type="button" class="btn danger" data-acao="apagar-pgto" data-id="' + Hub.esc(pg.id) + '">' + Hub.ic('trash') + 'Excluir</button>' + (pg.pago ? '<button type="button" class="btn" data-acao="comprovante" data-id="' + Hub.esc(pg.id) + '">' + Hub.ic('file') + 'Comprovante</button>' : '');
    Hub.modal(novo ? 'Lançar pagamento' : 'Pagamento', corpo, function (f) {
      var v = +f.querySelector('#g-valor').value, d = f.querySelector('#g-data').value;
      if (!(v > 0) || !d || isNaN(Hub.dataDe(d))) { Hub.aviso('Confira o valor e a data.'); return false; }
      var r = f.querySelector('#g-recibo');
      if (f.querySelector('#g-pago').value === 'p') {
        var rec = Math.round(+f.querySelector('#g-recebido').value * 100) / 100, venc = f.querySelector('#g-venc').value;
        if (!(rec > 0 && rec < v)) { Hub.aviso('No pagamento parcial, o valor recebido precisa ser menor que o valor total.'); return false; }
        if (!venc || isNaN(Hub.dataDe(venc))) { Hub.aviso('Confira o vencimento do restante.'); return false; }
        dividir(Object.assign({}, pg, { pacienteId: f.querySelector('#g-paciente').value, forma: f.querySelector('#g-forma').value, descricao: f.querySelector('#g-desc').value.trim(), recibo: r ? r.value === '1' : !!pg.recibo }), v, rec, d, venc);
        Hub.mostrar(); Hub.aviso('Recebimento parcial registrado. O restante ficou pendente.'); return;
      }
      Hub.banco.salvar('pagamentos', Object.assign({}, pg, { pacienteId: f.querySelector('#g-paciente').value, valor: v, data: d, forma: f.querySelector('#g-forma').value, pago: f.querySelector('#g-pago').value === '1', descricao: f.querySelector('#g-desc').value.trim(), recibo: r ? r.value === '1' : !!pg.recibo }));
      Hub.mostrar();
    }, extra);
    document.getElementById('g-pago').addEventListener('change', function () { document.getElementById('g-parcial').hidden = this.value !== 'p'; });
  };
  /* Pagamento parcial: a parte recebida vira um pagamento pago e o que falta vira um pagamento pendente. */
  function dividir(base, total, rec, dataRec, venc) {
    var grupo = base.grupo || Hub.id(), totalOrig = base.total || total, resto = Math.round((total - rec) * 100) / 100;
    Hub.banco.salvar('pagamentos', Object.assign({}, base, { valor: rec, data: dataRec, pago: true, grupo: grupo, total: totalOrig }));
    Hub.banco.salvar('pagamentos', { pacienteId: base.pacienteId, valor: resto, data: venc, forma: base.forma, pago: false, descricao: base.descricao || '', recibo: false, grupo: grupo, total: totalOrig });
  }
  var achar = function (id) { return Hub.banco.ler('pagamentos').find(function (x) { return x.id === id; }); };
  Hub.acoes['novo-pgto'] = function () { Hub.abrirPagamento(); };
  Hub.acoes['editar-pgto'] = function (a) { Hub.abrirPagamento(null, achar(a.dataset.id)); };
  Hub.acoes['pagar-parcial'] = function (a) {
    var x = achar(a.dataset.id); if (!x) return;
    var corpo = '<p class="sub" style="margin-bottom:10px">Valor da cobrança: <b>' + Hub.moeda(x.valor) + '</b></p><label>Valor recebido agora (R$)<input id="pr-valor" type="number" min="0.01" step="0.01" required value="' + (Math.round(x.valor / 2 * 100) / 100) + '"></label>' +
      '<div class="grid2"><label>Forma<select id="pr-forma">' + ['Pix', 'Dinheiro', 'Cartão', 'Transferência'].map(function (f) { return Hub.opt(f, f, x.forma); }).join('') + '</select></label><label>Data do recebimento<input type="date" id="pr-data" required value="' + Hub.hoje() + '"></label></div>' +
      '<label>Vencimento do restante<input type="date" id="pr-venc" required value="' + (x.data > Hub.hoje() ? x.data : Hub.soma(Hub.hoje(), 7)) + '"></label><p class="hint" id="pr-resto"></p>';
    Hub.modal('Receber parte do valor', corpo, function (f) {
      var rec = Math.round(+f.querySelector('#pr-valor').value * 100) / 100, dr = f.querySelector('#pr-data').value, venc = f.querySelector('#pr-venc').value, forma = f.querySelector('#pr-forma').value;
      if (!(rec > 0) || !dr || isNaN(Hub.dataDe(dr))) { Hub.aviso('Confira o valor e a data.'); return false; }
      if (rec >= x.valor) { x.pago = true; x.data = dr; x.forma = forma; Hub.banco.salvar('pagamentos', x); Hub.aviso('O valor cobre tudo: pagamento registrado por inteiro.'); }
      else { if (!venc || isNaN(Hub.dataDe(venc))) { Hub.aviso('Confira o vencimento do restante.'); return false; } dividir(Object.assign({}, x, { forma: forma }), x.valor, rec, dr, venc); Hub.aviso('Recebimento parcial registrado. Faltam ' + Hub.moeda(x.valor - rec) + '.'); }
      Hub.mostrar();
    });
    var atual = function () { var v = Math.round(+document.getElementById('pr-valor').value * 100) / 100, e = document.getElementById('pr-resto'); e.textContent = v > 0 && v < x.valor ? 'Vai ficar pendente: ' + Hub.moeda(x.valor - v) + '.' : v >= x.valor ? 'Esse valor cobre a cobrança inteira.' : ''; };
    document.getElementById('pr-valor').addEventListener('input', atual); atual();
  };
  Hub.acoes['pagar-agora'] = function (a) { var x = achar(a.dataset.id); if (x) { x.pago = true; x.data = Hub.hoje(); Hub.banco.salvar('pagamentos', x); Hub.aviso('Pagamento registrado.'); Hub.mostrar(); Hub.processando('Atualizando…', 350); } };
  Hub.acoes['apagar-pgto'] = function (a) { Hub.confirmar('Excluir pagamento?', 'O lançamento será removido do financeiro.', 'Excluir', function () { Hub.banco.apagar('pagamentos', a.dataset.id); Hub.fechar(); Hub.mostrar(); }, { perigo: true }); };
  Hub.acoes.comprovante = function (a) {
    var x = achar(a.dataset.id), c = Hub.banco.conta(), p = Hub.banco.ler('pacientes').find(function (q) { return q.id === x.pacienteId; }) || {};
    var txt = 'Recebi de ' + (p.resp || p.nome || '') + ' a quantia de ' + Hub.moeda(x.valor) + ', paga via ' + x.forma + ' em ' + x.data.split('-').reverse().join('/') + ', referente a ' + (x.descricao || 'atendimento psicológico') + '.';
    if (x.total && x.total > x.valor + 0.005) {
      var falta = Hub.banco.ler('pagamentos').filter(function (y) { return y.grupo && y.grupo === x.grupo && !y.pago; }).reduce(function (s, y) { return s + (+y.valor || 0); }, 0);
      txt += ' Pagamento parcial de uma cobrança de ' + Hub.moeda(x.total) + (falta ? '; saldo restante de ' + Hub.moeda(falta) + '.' : '.');
    }
    Hub.pdf('comprovante-' + x.data + '.pdf', 'Comprovante de pagamento', c.consultorio || '', [{ p: txt }, { h: 'Profissional' }, { p: c.nome + (c.crp ? ' · CRP ' + c.crp : '') + (c.doc ? ' · ' + (c.tipo === 'cnpj' ? 'CNPJ ' : 'CPF ') + c.doc : '') }].concat(c.tipo === 'pf' ? [{ p: 'Este comprovante não substitui o recibo emitido no Receita Saúde.' }] : []));
  };
  Hub.acoes['sel-pg'] = function (a) { Hub.estado.selPg[a.dataset.id] = !Hub.estado.selPg[a.dataset.id]; Hub.mostrar(); };
  Hub.acoes['sel-limpar'] = function () { Hub.estado.selPg = {}; Hub.mostrar(); };
  Hub.acoes['sel-todos'] = function () {
    var E = Hub.estado, abertos = Hub.banco.ler('pagamentos').filter(function (x) { return !x.pago && (E.filtroF === 'todos' || Hub.statusPgto(x) === E.filtroF); });
    var todos = abertos.length && abertos.every(function (x) { return E.selPg[x.id]; }); abertos.forEach(function (x) { E.selPg[x.id] = !todos; }); Hub.mostrar();
  };
  Hub.acoes['pagar-lote'] = function () {
    var E = Hub.estado, n = 0; Hub.banco.ler('pagamentos').forEach(function (x) { if (E.selPg[x.id] && !x.pago) { x.pago = true; x.data = Hub.hoje(); Hub.banco.salvar('pagamentos', x); n++; } });
    E.selPg = {}; Hub.mostrar(); Hub.aviso(n + (n === 1 ? ' pagamento marcado como pago.' : ' pagamentos marcados como pagos.')); Hub.processando('Atualizando…', 400);
  };
  Hub.acoes['filtro-f'] = function (a) { Hub.estado.filtroF = a.dataset.f; Hub.mostrar(); };
})();
