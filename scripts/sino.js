/* Sino de avisos: o que merece atenção hoje (só dentro do app, nunca por notificação com nome). */
(function () {
  Hub.avisosLista = function () {
    var hoje = Hub.hoje(), l = [], ps = Hub.banco.ler('pacientes'), ss = Hub.banco.ler('sessoes'), pg = Hub.banco.ler('pagamentos'), c = Hub.banco.conta() || {};
    /* inclui as de hoje que já terminaram */
    var pend = ss.filter(function (s) { if (s.status !== 'agendada') return false; var fim = new Date(s.data + 'T' + s.hora); fim.setMinutes(fim.getMinutes() + (+s.min || 50)); return fim < new Date(); }).length;
    if (pend) l.push(['warn', pend + (pend === 1 ? ' sessão esperando confirmação' : ' sessões esperando confirmação'), 'Marque como realizada ou falta', 'hoje']);
    var at = pg.filter(function (x) { return !x.pago && x.data < hoje; });
    if (at.length) l.push(['bad', at.length + (at.length === 1 ? ' pagamento atrasado' : ' pagamentos atrasados'), Hub.moeda(at.reduce(function (a, x) { return a + (+x.valor || 0); }, 0)), 'atrasados']);
    ps.filter(function (p) { return p.status === 'ativo' && +p.contratadas; }).forEach(function (p) { var r = Hub.resumo(p); if (r.restantes <= 1) l.push(['warn', 'Pacote acabando: ' + p.nome, r.restantes === 1 ? '1 sessão restante' : 'Nenhuma sessão restante', 'pacientes']); });
    ps.filter(function (p) { return p.nasc && p.nasc.slice(5) === hoje.slice(5); }).forEach(function (p) { l.push(['ok', 'Aniversário hoje: ' + p.nome, '', 'pacientes']); });
    if (c.tipo === 'pf') { var sr = pg.filter(function (x) { return x.pago && !x.recibo; }).length; if (sr) l.push(['warn', sr + (sr === 1 ? ' recibo para emitir' : ' recibos para emitir') + ' no Receita Saúde', '', 'financeiro']); }
    return l;
  };
  Hub.atualizarSino = function () { var n = Hub.avisosLista().length, b = document.getElementById('sino-n'); if (!b) return; b.hidden = !n; b.textContent = n > 9 ? '9+' : n; };
  Hub.acoes.sino = function () {
    var pop = document.getElementById('sino-pop'), l = Hub.avisosLista();
    if (!pop.hidden) { pop.hidden = true; return; }
    pop.innerHTML = '<div class="pop-t">Avisos</div>' + (l.length ? l.map(function (a) { return '<button class="aviso-i ' + a[0] + '" data-acao="sino-ir" data-ir="' + a[3] + '"><b>' + Hub.esc(a[1]) + '</b>' + (a[2] ? '<small>' + Hub.esc(a[2]) + '</small>' : '') + '</button>'; }).join('') : '<p class="sub" style="padding:12px 14px">Tudo em dia por aqui.</p>');
    pop.hidden = false;
  };
  Hub.acoes['sino-ir'] = function (a) { document.getElementById('sino-pop').hidden = true; var d = a.dataset.ir; if (d === 'atrasados') { Hub.estado.filtroF = 'atrasado'; d = 'financeiro'; } Hub.estado.aba = d; Hub.mostrar(); window.scrollTo(0, 0); };
  document.addEventListener('click', function (e) { var p = document.getElementById('sino-pop'); if (p && !p.hidden && !e.target.closest('.sino-box')) p.hidden = true; });
})();
