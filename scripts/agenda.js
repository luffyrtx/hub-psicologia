/* Agenda no estilo Google Agenda: dia, semana e mês. Toque num horário vazio para criar uma sessão. */
(function () {
  var H0 = 7, H1 = 21, PX = 56, DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var ESTADOS = { agendada: 'Agendada', realizada: 'Realizada', falta: 'Falta', justificada: 'Falta justificada', remarcada: 'Remarcada', cancelada: 'Cancelada' };
  function min(h) { var p = (h || '0:0').split(':'); return (+p[0]) * 60 + (+p[1]); }
  function passou(data, hora) { return new Date(data + 'T' + hora) <= new Date(); }
  /* Mesmo dia da semana e mesma semana do mês (ex.: 2ª terça). Se o mês não tem a 5ª, usa a última. */
  function mensal(iso, meses) {
    var d = Hub.dataDe(iso), n = Math.ceil(d.getDate() / 7), ini = new Date(d.getFullYear(), d.getMonth() + meses, 1);
    var dia = 1 + (d.getDay() - ini.getDay() + 7) % 7 + (n - 1) * 7;
    if (dia > new Date(ini.getFullYear(), ini.getMonth() + 1, 0).getDate()) dia -= 7;
    return Hub.iso(new Date(ini.getFullYear(), ini.getMonth(), dia));
  }
  function ativa(s) { return s.status !== 'cancelada' && s.status !== 'remarcada'; }
  function segunda(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
  function nomeDe(ps, id) { var p = ps.find(function (x) { return x.id === id; }); return p ? p.nome : '(removido)'; }

  /* Sessões que se sobrepõem dividem a largura da coluna, para uma não esconder a outra. */
  function lados(lista) {
    var pos = {}, grupo = [], fins = [], limite = 0;
    function fechar() { grupo.forEach(function (s) { pos[s.id].n = fins.length; }); grupo = []; fins = []; }
    lista.slice().sort(function (a, b) { return min(a.hora) - min(b.hora); }).forEach(function (s) {
      var ini = min(s.hora), fim = ini + Math.max(s.min, 30);
      if (ini >= limite) fechar();
      var i = fins.findIndex(function (f) { return f <= ini; }); if (i < 0) i = fins.length;
      fins[i] = fim; limite = Math.max(limite, fim); grupo.push(s); pos[s.id] = { i: i };
    });
    fechar(); return pos;
  }
  function grade(dias) {
    var ss = Hub.banco.ler('sessoes'), ps = Hub.banco.ler('pacientes'), hoje = Hub.hoje(), n = new Date(), horas = '', multi = dias.length > 1;
    for (var i = H0; i < H1; i++) horas += '<span>' + Hub.pad(i) + ':00</span>';
    var cab = multi ? '<div class="gcab"><div class="gcanto"></div>' + dias.map(function (d) { var is = Hub.iso(d); return '<button class="gdia' + (is === hoje ? ' hoje' : '') + '" data-acao="abrir-dia" data-dia="' + is + '"><small>' + DIAS[d.getDay()] + '</small><b>' + d.getDate() + '</b></button>'; }).join('') + '</div>' : '';
    var cols = dias.map(function (d) {
      var is = Hub.iso(d), doDia = ss.filter(function (s) { return s.data === is; }), pos = lados(doDia), ev = doDia.map(function (s) {
        var p = pos[s.id], lado = p.n > 1 ? ';right:auto;left:calc(' + (p.i * 100 / p.n) + '% + 2px);width:calc(' + (100 / p.n) + '% - 4px)' : '';
        return '<div class="evento st-' + Hub.esc(s.status) + '" data-acao="abrir-sessao" data-id="' + Hub.esc(s.id) + '" style="top:' + ((min(s.hora) - H0 * 60) / 60 * PX) + 'px;height:' + Math.max(26, s.min / 60 * PX - 2) + 'px' + lado + '"><b>' + Hub.esc(s.hora) + '</b> ' + Hub.esc(nomeDe(ps, s.pacienteId)) + (s.modalidade === 'online' ? ' <small>online</small>' : '') + '</div>';
      }).join('');
      var ag = is === hoje && n.getHours() >= H0 && n.getHours() < H1 ? '<div class="agora" style="top:' + (((n.getHours() - H0) * 60 + n.getMinutes()) / 60 * PX) + 'px"></div>' : '';
      return '<div class="gcol" data-acao="horario-vazio" data-dia="' + is + '">' + ev + ag + '</div>';
    }).join('');
    return '<div class="agenda' + (multi ? ' sem' : '') + '"><div class="gin">' + cab + '<div class="gcorpo"><div class="horas">' + horas + '</div><div class="gcols">' + cols + '</div></div></div></div>';
  }
  function mes(d) {
    var ss = Hub.banco.ler('sessoes').filter(ativa), ps = Hub.banco.ler('pacientes'), hoje = Hub.hoje(), c = segunda(new Date(d.getFullYear(), d.getMonth(), 1)), cel = '';
    for (var i = 0; i < 42; i++) {
      var x = new Date(c.getFullYear(), c.getMonth(), c.getDate() + i), is = Hub.iso(x);
      var l = ss.filter(function (s) { return s.data === is; }).sort(function (a, b) { return a.hora.localeCompare(b.hora); });
      cel += '<button class="mcel' + (x.getMonth() !== d.getMonth() ? ' fora' : '') + (is === hoje ? ' hoje' : '') + '" data-acao="abrir-dia" data-dia="' + is + '"><b>' + x.getDate() + '</b>' +
        l.slice(0, 3).map(function (s) { return '<span class="mev st-' + Hub.esc(s.status) + '">' + Hub.esc(s.hora) + ' ' + Hub.esc(nomeDe(ps, s.pacienteId)) + '</span>'; }).join('') + (l.length > 3 ? '<small>+' + (l.length - 3) + '</small>' : '') + (l.length ? '<i class="mn">' + l.length + '</i>' : '') + '</button>';
    }
    return '<div class="mes"><div class="mnomes">' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(function (n) { return '<span>' + n + '</span>'; }).join('') + '</div><div class="mgrade">' + cel + '</div></div>';
  }
  Hub.telaAgenda = function (el) {
    var E = Hub.estado, d = E.dia, v = E.vista, titulo, corpo, f = { day: 'numeric', month: 'long' };
    if (v === 'mes') { titulo = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); corpo = mes(d); }
    else if (v === 'semana') {
      var a = segunda(d), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6), dias = [];
      for (var i = 0; i < 7; i++) dias.push(new Date(a.getFullYear(), a.getMonth(), a.getDate() + i));
      titulo = a.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) + ' – ' + b.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }); corpo = grade(dias);
    } else { titulo = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); corpo = grade([d]); }
    var seg = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(function (x) { return '<button data-acao="vista" data-v="' + x[0] + '" aria-pressed="' + (v === x[0]) + '">' + x[1] + '</button>'; }).join('');
    el.innerHTML = '<div class="page-h"><div class="row"><button class="btn" data-acao="hoje">Hoje</button><button class="icon-btn" data-acao="anterior" aria-label="Anterior">' + Hub.ic('left') + '</button><button class="icon-btn" data-acao="proximo" aria-label="Próximo">' + Hub.ic('right') + '</button><h1 class="cap">' + Hub.esc(titulo) + '</h1></div>' +
      '<div class="row"><div class="seg">' + seg + '</div><button class="btn primary" data-acao="nova-sessao">' + Hub.ic('plus') + 'Criar</button></div></div>' + corpo;
  };

  Hub.abrirSessao = function (s, data, hora, pacId, feito) {
    var ps = Hub.banco.ler('pacientes');
    if (!ps.length) { Hub.aviso('Cadastre um paciente primeiro.'); return; }
    var novo = !s, pa = ps.find(function (p) { return p.id === pacId; }) || ps[0];
    s = s || { data: data || Hub.hoje(), hora: hora || '09:00', min: 50, modalidade: 'presencial', status: 'agendada', pacienteId: pa.id };
    var geral = '<label>Paciente<select id="s-paciente">' + ps.map(function (p) { return Hub.opt(p.id, Hub.esc(p.nome), s.pacienteId); }).join('') + '</select></label>' +
      '<div class="grid2"><label>Data<input type="date" id="s-data" value="' + Hub.esc(s.data) + '" required></label><label>Hora<input type="time" id="s-hora" value="' + Hub.esc(s.hora) + '" required></label></div>' +
      '<div class="grid2"><label>Duração<select id="s-min">' + [30, 45, 50, 60, 90].map(function (n) { return Hub.opt(n, n + ' min', s.min); }).join('') + '</select></label>' +
      '<label>Situação<select id="s-status">' + (novo ? ['agendada', 'realizada', 'falta', 'justificada'] : Object.keys(ESTADOS)).map(function (k) { return Hub.opt(k, ESTADOS[k], s.status); }).join('') + '</select></label></div>' +
      (novo ? '<p class="hint">Já atendeu? Escolha a data em que aconteceu.</p>' : '');
    var outras = '<label>Modalidade<select id="s-modo">' + Hub.opt('presencial', 'Presencial', s.modalidade) + Hub.opt('online', 'Online (Meet)', s.modalidade) + '</select></label>' +
      '<div id="s-linkbox"' + (s.modalidade === 'online' ? '' : ' hidden') + '><label>Link do Meet (opcional)<input id="s-link" maxlength="200" placeholder="https://meet.google.com/…" value="' + Hub.esc(s.link || '') + '"></label></div>' +
      (novo ? '<div class="grid2"><label>Repetir<select id="s-repetir">' + Hub.opt(0, 'Não repetir') + Hub.opt(7, 'Toda semana') + Hub.opt(14, 'A cada 15 dias') + Hub.opt('mes', 'Uma vez por mês') + '</select></label><label>Quantas sessões<input type="number" id="s-vezes" min="2" max="52" value="4"></label></div><p class="hint">A cada 15 dias repete de 2 em 2 semanas. Uma vez por mês mantém o dia da semana (ex.: 2ª terça).</p>' : '');
    var extra = novo ? '' : (s.status === 'agendada' ? '<button type="button" class="btn" data-acao="remarcar" data-id="' + Hub.esc(s.id) + '">Remarcar</button>' : '') + '<button type="button" class="btn danger" data-acao="apagar-sessao" data-id="' + Hub.esc(s.id) + '">' + Hub.ic('trash') + 'Excluir</button>' + ((Hub.banco.conta() || {}).papel === 'secretaria' ? '' : '<button type="button" class="btn" data-acao="abrir-plano" data-id="' + Hub.esc(s.id) + '">' + Hub.ic('file') + 'Plano</button>');
    function gravar(lista, d) {
      lista.forEach(function (x) { Hub.banco.salvar('sessoes', x); });
      if (Hub.estado.aba === 'agenda') Hub.estado.dia = Hub.dataDe(d);
      Hub.mostrar(); Hub.aviso(lista.length > 1 ? lista.length + ' sessões criadas.' : 'Sessão salva.');
    }
    Hub.modal(novo ? 'Nova sessão' : 'Sessão', [['Geral', geral], [novo ? 'Online e repetição' : 'Modalidade', outras]], function (f) {
      var d = f.querySelector('#s-data').value, h = f.querySelector('#s-hora').value;
      if (!d || !h || isNaN(new Date(d + 'T' + h))) { Hub.aviso('Confira a data e a hora.'); return false; }
      var base = { pacienteId: f.querySelector('#s-paciente').value, hora: h, min: +f.querySelector('#s-min').value, modalidade: f.querySelector('#s-modo').value, link: Hub.link(f.querySelector('#s-link').value.trim()) }, lista = [];
      if (novo) {
        var rep = f.querySelector('#s-repetir').value, pas = +rep || (rep === 'mes' ? 30 : 0), qtd = pas ? Math.max(2, Math.min(52, +f.querySelector('#s-vezes').value || 4)) : 1, serie = pas ? Hub.id() : '';
        var sit = f.querySelector('#s-status').value;
        if (sit !== 'agendada' && !passou(d, h)) { Hub.aviso('Essa data ainda não chegou. Deixe a situação como “Agendada”.'); return false; }
        /* na repetição, as datas que ainda não chegaram entram como agendadas */
        for (var i = 0; i < qtd; i++) { var dia = rep === 'mes' ? mensal(d, i) : Hub.soma(d, i * pas); lista.push(Object.assign({}, base, { data: dia, status: passou(dia, h) ? sit : 'agendada', serie: serie })); }
      } else lista.push(Object.assign({}, s, base, { data: d, status: f.querySelector('#s-status').value }));
      var todas = Hub.banco.ler('sessoes');
      var choque = lista.filter(function (x) { return ativa(x) && todas.some(function (o) { return o.id !== x.id && ativa(o) && o.data === x.data && min(x.hora) < min(o.hora) + o.min && min(o.hora) < min(x.hora) + x.min; }); });
      if (choque.length) { Hub.confirmar('Horário em conflito', 'Já existe sessão neste horário em ' + choque.length + (choque.length === 1 ? ' dia' : ' dias') + '. Salvar mesmo assim?', 'Salvar mesmo assim', function () { gravar(lista, d); Hub.fechar(); }); return false; }
      gravar(lista, d);
    }, extra);
    if (novo) {
      var campo = function (id) { return document.getElementById(id); }, escolheu = false;
      var ajustar = function () { if (!escolheu) campo('s-status').value = feito || passou(campo('s-data').value, campo('s-hora').value) ? 'realizada' : 'agendada'; };
      campo('s-status').addEventListener('change', function () { escolheu = true; });
      campo('s-data').addEventListener('change', function () { feito = false; ajustar(); });
      campo('s-hora').addEventListener('change', ajustar);
      ajustar();
    }
    document.getElementById('s-modo').addEventListener('change', function () { document.getElementById('s-linkbox').hidden = this.value !== 'online'; });
  };
  function passo(n) {
    var E = Hub.estado, d = E.dia;
    E.dia = E.vista === 'mes' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + n * (E.vista === 'semana' ? 7 : 1));
    Hub.mostrar();
  }
  Hub.conflitos = function (lista, ignorar) {
    var todas = Hub.banco.ler('sessoes');
    return lista.filter(function (x) { return todas.some(function (o) { return o.id !== ignorar && ativa(o) && o.data === x.data && min(x.hora) < min(o.hora) + o.min && min(o.hora) < min(x.hora) + x.min; }); }).length;
  };
  /* Remarcar em um toque: a sessão antiga fica como "remarcada" e nasce uma nova (o plano acompanha). */
  Hub.remarcar = function (sid) {
    var s = Hub.banco.ler('sessoes').find(function (x) { return x.id === sid; }); if (!s) return;
    var pa = Hub.banco.ler('pacientes').find(function (p) { return p.id === s.pacienteId; }) || { nome: '' };
    var corpo = '<p class="sub" style="margin-bottom:10px">' + Hub.esc(pa.nome) + ' · de ' + Hub.dataCurta(s.data) + ' às ' + Hub.esc(s.hora) + '</p><div class="grid2"><label>Nova data<input type="date" id="r-data" value="' + Hub.soma(s.data, 7) + '" required></label><label>Nova hora<input type="time" id="r-hora" value="' + Hub.esc(s.hora) + '" required></label></div>' +
      '<div class="chips"><button type="button" class="chip-btn" data-acao="r-dias" data-base="hoje" data-n="1">Amanhã</button><button type="button" class="chip-btn" data-acao="r-dias" data-base="' + s.data + '" data-n="7">Daqui a 1 semana</button><button type="button" class="chip-btn" data-acao="r-dias" data-base="' + s.data + '" data-n="14">Daqui a 2 semanas</button></div>';
    Hub.modal('Remarcar sessão', corpo, function (f) {
      var d = f.querySelector('#r-data').value, h = f.querySelector('#r-hora').value;
      if (!d || !h || isNaN(new Date(d + 'T' + h))) { Hub.aviso('Confira a data e a hora.'); return false; }
      var nova = { pacienteId: s.pacienteId, data: d, hora: h, min: s.min, modalidade: s.modalidade, link: s.link || '', status: 'agendada', serie: s.serie || '' };
      var aplicar = function () {
        var velha = Object.assign({}, s, { status: 'remarcada' }); Hub.banco.salvar('sessoes', nova); Hub.banco.salvar('sessoes', velha);
        var pl = Hub.banco.ler('planos').find(function (x) { return x.sessaoId === s.id; }); if (pl) { pl.sessaoId = nova.id; Hub.banco.salvar('planos', pl); }
        Hub.estado.dia = Hub.dataDe(d); Hub.mostrar(); Hub.aviso('Sessão remarcada para ' + Hub.dataCurta(d) + ' às ' + h + '.');
      };
      if (Hub.conflitos([nova], s.id)) { Hub.confirmar('Horário em conflito', 'Já existe sessão nesse horário. Remarcar mesmo assim?', 'Remarcar mesmo assim', function () { aplicar(); Hub.fechar(); }); return false; }
      aplicar();
    });
  };
  Hub.acoes.remarcar = function (a) { Hub.fechar(); Hub.remarcar(a.dataset.id); };
  Hub.acoes['r-dias'] = function (a) { document.getElementById('r-data').value = Hub.soma(a.dataset.base === 'hoje' ? Hub.hoje() : a.dataset.base, +a.dataset.n); };
  Hub.acoes.hoje = function () { Hub.estado.dia = new Date(); Hub.mostrar(); };
  Hub.acoes.anterior = function () { passo(-1); }; Hub.acoes.proximo = function () { passo(1); };
  Hub.acoes.vista = function (a) { Hub.estado.vista = a.dataset.v; Hub.mostrar(); };
  Hub.acoes['abrir-dia'] = function (a) { Hub.estado.dia = Hub.dataDe(a.dataset.dia); Hub.estado.vista = 'dia'; Hub.mostrar(); };
  Hub.acoes['nova-sessao'] = function () { Hub.abrirSessao(null, Hub.iso(Hub.estado.dia)); };
  Hub.acoes['registrar-atendimento'] = function (a) { Hub.abrirSessao(null, Hub.hoje(), null, a.dataset.id, true); };
  Hub.acoes['horario-vazio'] = function (a, e) {
    var t = H0 * 60 + Math.max(0, Math.floor((e.clientY - a.getBoundingClientRect().top) / PX * 2)) * 30;
    Hub.abrirSessao(null, a.dataset.dia, Hub.pad(Math.floor(t / 60)) + ':' + Hub.pad(t % 60));
  };
  Hub.acoes['abrir-sessao'] = function (a) { Hub.abrirSessao(Hub.banco.ler('sessoes').find(function (x) { return x.id === a.dataset.id; })); };
  Hub.acoes['apagar-sessao'] = function (a) { Hub.confirmar('Excluir sessão?', 'Esta sessão será removida da agenda.', 'Excluir', function () { Hub.banco.apagar('sessoes', a.dataset.id); Hub.fechar(); Hub.mostrar(); }, { perigo: true }); };
})();
