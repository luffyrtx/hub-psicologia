/* Dados de exemplo (fictícios) para conhecer o sistema. Dá para remover depois. */
(function () {
  function gerar() {
    var hoje = Hub.hoje(), horas = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
    var defs = [['Ana Lima', 180, 4, 'Pix', ''], ['Bruno Costa', 200, 0, 'Cartão', ''], ['Carla Mendes', 220, 8, 'Pix', ''], ['Diego Souza', 160, 0, 'Dinheiro', ''], ['Elisa Rocha', 150, 4, 'Transferência', 'Marta Rocha'], ['Felipe Nunes', 190, 0, 'Pix', '']];
    defs.forEach(function (d, i) {
      var p = Hub.banco.salvar('pacientes', { nome: d[0], contato: '(71) 9' + (8000 + i * 137) + '-' + (1000 + i * 211), nasc: i === 4 ? '2012-' + hoje.slice(5) : '', resp: d[4], valor: d[1], forma: d[3], contratadas: d[2] ? String(d[2]) : '', status: i === 5 ? 'em pausa' : 'ativo', obs: '', exemplo: true });
      var k = 0, r = 0, feitas = [], proxima = null;
      for (var dd = -42; dd <= 14; dd++) {
        var x = Hub.soma(hoje, dd);
        if (Hub.dataDe(x).getDay() !== (i % 5) + 1 || (i === 5 && dd > -21)) continue;
        var st = dd < 0 ? (k % 7 === 5 ? 'falta' : k % 11 === 7 ? 'justificada' : 'realizada') : 'agendada'; k++;
        var s = Hub.banco.salvar('sessoes', { pacienteId: p.id, data: x, hora: horas[i], min: 50, modalidade: i % 2 ? 'online' : 'presencial', status: st, link: '', exemplo: true });
        if (st === 'realizada') { feitas.push(s); if (++r % 4 === 0) Hub.banco.salvar('pagamentos', { pacienteId: p.id, valor: 4 * d[1], data: x, forma: d[3], pago: true, descricao: 'Pacote de 4 sessões', recibo: r % 8 === 0, exemplo: true }); }
        if (st === 'agendada' && !proxima) proxima = s;
      }
      if (i === 2) Hub.banco.salvar('pagamentos', { pacienteId: p.id, valor: 4 * d[1], data: Hub.soma(hoje, -6), forma: d[3], pago: false, descricao: 'Pacote de 4 sessões', recibo: false, exemplo: true });
      if (i === 1) Hub.banco.salvar('pagamentos', { pacienteId: p.id, valor: d[1], data: Hub.soma(hoje, 5), forma: d[3], pago: false, descricao: 'Sessão avulsa', recibo: false, exemplo: true });
      if (i === 3) { var gp = Hub.id(); Hub.banco.salvar('pagamentos', { pacienteId: p.id, valor: 80, data: Hub.soma(hoje, -2), forma: d[3], pago: true, descricao: 'Sessão avulsa (parcial)', recibo: false, grupo: gp, total: 160, exemplo: true }); Hub.banco.salvar('pagamentos', { pacienteId: p.id, valor: 80, data: Hub.soma(hoje, 3), forma: d[3], pago: false, descricao: 'Sessão avulsa (parcial)', recibo: false, grupo: gp, total: 160, exemplo: true }); }
      if (i === 0 && feitas.length && proxima) {
        var it = function (t, f) { return { id: Hub.id(), texto: t, feito: f }; };
        Hub.banco.salvar('planos', { sessaoId: feitas[feitas.length - 1].id, pacienteId: p.id, pauta: [it('Acolhimento e como a pessoa chegou', true), it('Revisar registro de pensamentos', true)], atividades: [it('Diário de emoções', false)], anotacoes: 'Exemplo de anotação: combinar como será o diário de emoções.', exemplo: true });
        Hub.banco.salvar('planos', { sessaoId: proxima.id, pacienteId: p.id, pauta: [it('Retomar o diário de emoções', false)], atividades: [], anotacoes: '', exemplo: true });
      }
    });
    Hub.mostrar(); Hub.aviso('Exemplos carregados.');
  }
  Hub.acoes['carregar-exemplos'] = function () {
    if (Hub.banco.ler('pacientes').some(function (p) { return p.exemplo; })) { Hub.aviso('Os exemplos já estão carregados.'); return; }
    Hub.confirmar('Carregar dados de exemplo?', 'Vamos adicionar pacientes, sessões e pagamentos fictícios para você explorar. Dá para remover depois.', 'Carregar', gerar);
  };
  Hub.acoes['remover-exemplos'] = function () {
    Hub.confirmar('Remover os exemplos?', 'Só os dados fictícios serão apagados. O que você cadastrou fica.', 'Remover', function () {
      var ids = Hub.banco.ler('pacientes').filter(function (p) { return p.exemplo; }).map(function (p) { return p.id; }), no = function (x) { return ids.indexOf(x.pacienteId) < 0; };
      var pl = Hub.banco.ler('planos').filter(function (x) { return ids.indexOf(x.pacienteId) >= 0; }).map(function (x) { return x.id; });
      Hub.banco.gravar('pacientes', Hub.banco.ler('pacientes').filter(function (p) { return !p.exemplo; })); Hub.banco.gravar('sessoes', Hub.banco.ler('sessoes').filter(no));
      Hub.banco.gravar('pagamentos', Hub.banco.ler('pagamentos').filter(no)); Hub.banco.gravar('planos', Hub.banco.ler('planos').filter(no));
      Hub.banco.gravar('historico', Hub.banco.ler('historico').filter(function (h) { return pl.indexOf(h.alvo) < 0; })); Hub.estado.prPac = ''; Hub.mostrar(); Hub.aviso('Exemplos removidos.');
    }, { perigo: true });
  };
})();
