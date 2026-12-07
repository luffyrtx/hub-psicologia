/* Prontuário protegido por PIN: pauta (assuntos), atividades, anotações, anexos e registro de acessos de cada sessão. */
(function () {
  var SUG_P = ['Acolhimento e como a pessoa chegou', 'Revisar as atividades da semana', 'Retomar assunto da sessão anterior', 'Objetivos terapêuticos', 'Combinados e próximos passos'];
  var SUG_A = ['Registro de pensamentos', 'Diário de emoções', 'Exercício de respiração', 'Leitura ou vídeo indicado', 'Observar um comportamento na semana'];
  var falhas = 0, bloqueio = 0, P = null;
  Hub.liberadoAte = 0;
  function sha(pin, sal) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + pin)).then(function (b) { return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }); }
  function dlgPin(setup, ok, cancelar) {
    document.getElementById('confirmacoes').innerHTML = '<div class="ov alto"><form class="dialogo" id="f-pin"><h3>' + (setup ? 'Crie o PIN do prontuário' : 'Prontuário protegido') + '</h3><p>' + (setup ? 'Use de 4 a 8 números. Ele será pedido sempre que abrir o prontuário.' : 'Digite o seu PIN para abrir.') + '</p>' +
      '<input id="pin1" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN">' + (setup ? '<input id="pin2" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Repita o PIN" style="margin-top:10px">' : '<div style="margin-top:8px"><button type="button" class="link" id="pin-esqueci">Esqueci o PIN</button></div>') +
      '<div class="rodape-d"><button type="button" class="btn" id="pin-cancelar">Cancelar</button><button class="btn primary" id="pin-ok">' + (setup ? 'Criar PIN' : 'Abrir') + '</button></div></form></div>';
    var p1 = document.getElementById('pin1'); p1.focus();
    document.getElementById('pin-cancelar').addEventListener('click', function () { Hub.fecharConfirmar(); if (cancelar) cancelar(); });
    if (!setup) document.getElementById('pin-esqueci').addEventListener('click', function () {
      Hub.fecharConfirmar();
      var novoPin = function () { var c = Hub.banco.conta(); c.pin = null; Hub.banco.salvarConta(c); Hub.liberadoAte = 0; Hub.criarPin(function () { Hub.mostrar(); }); };
      if (Hub.pedirSenhaConta) Hub.pedirSenhaConta('Digite a senha da sua conta para criar um novo PIN. O prontuário continua guardado.', novoPin);
      else Hub.confirmar('Criar um novo PIN?', 'O prontuário continua guardado. Neste modo de demonstração não há senha de conta.', 'Criar novo PIN', novoPin, { carregar: false });
    });
    document.getElementById('f-pin').addEventListener('submit', function (e) {
      e.preventDefault(); var v = p1.value.trim(), c = Hub.banco.conta();
      if (setup) {
        if (!/^\d{4,8}$/.test(v)) { Hub.aviso('Use de 4 a 8 números.'); return; }
        if (v !== document.getElementById('pin2').value.trim()) { Hub.aviso('Os dois PINs precisam ser iguais.'); return; }
        var sal = Hub.id() + Hub.id(); sha(v, sal).then(function (h) { c.pin = { sal: sal, hash: h }; Hub.banco.salvarConta(c); Hub.liberadoAte = Date.now() + 300000; Hub.fecharConfirmar(); Hub.aviso('PIN criado.'); ok(); }); return;
      }
      if (Date.now() < bloqueio) { Hub.aviso('Muitas tentativas. Aguarde um minuto.'); return; }
      sha(v, c.pin.sal).then(function (h) {
        if (h === c.pin.hash) { falhas = 0; Hub.liberadoAte = Date.now() + 300000; Hub.fecharConfirmar(); ok(); }
        else { if (++falhas >= 5) { bloqueio = Date.now() + 60000; falhas = 0; } Hub.aviso('PIN incorreto.'); p1.value = ''; p1.focus(); }
      });
    });
  }
  Hub.pedirPin = function (ok, cancelar) { if (Hub.liberadoAte > Date.now()) { Hub.liberadoAte = Date.now() + 300000; ok(); return; } dlgPin(!Hub.banco.conta().pin, ok, cancelar); };
  Hub.criarPin = function (ok) { dlgPin(true, ok, function () {}); };
  function log(id, acao) {
    Hub.banco.salvar('historico', { recurso: 'plano', alvo: id, acao: acao, quando: new Date().toISOString() });
  }
  var achaS = function (id) { return Hub.banco.ler('sessoes').find(function (x) { return x.id === id; }); };
  var achaP = function (id) { return Hub.banco.ler('pacientes').find(function (x) { return x.id === id; }); };
  var ordS = function (a, b) { return (b.data + b.hora).localeCompare(a.data + a.hora); };
  function planoDe(sid) { return Hub.banco.ler('planos').find(function (x) { return x.sessaoId === sid; }); }
  function pendencias(pid, antes) {
    var ss = Hub.banco.ler('sessoes').filter(function (s) { return s.pacienteId === pid && (!antes || (s.data + s.hora) < antes); }).sort(ordS), out = { pauta: [], atividades: [] };
    for (var i = 0; i < ss.length; i++) {
      var pl = planoDe(ss[i].id); if (!pl) continue;
      out.pauta = pl.pauta.filter(function (x) { return !x.feito; }); out.atividades = pl.atividades.filter(function (x) { return !x.feito; }); return out;
    }
    return out;
  }
  /* ---------- telas ---------- */
  Hub.telaProntuario = function (el) {
    if (!(Hub.liberadoAte > Date.now())) {
      el.innerHTML = '<div class="empty bloqueado">' + Hub.ic('lock') + '<h3>Prontuário protegido</h3>Conteúdo sigiloso. Digite o PIN para abrir.<div class="row"><button class="btn primary" data-acao="pedir-pin">Abrir com PIN</button></div></div>';
      Hub.pedirPin(function () { Hub.mostrar(); }, function () {}); return;
    }
    var E = Hub.estado, ps = Hub.banco.ler('pacientes'), top = '<div class="page-h"><div><h1>Prontuário</h1><p>Pauta, atividades, anotações e anexos de cada atendimento.</p></div><div class="row"><button class="btn" data-acao="pr-excel">' + Hub.ic('download') + 'Excel</button><button class="btn" data-acao="pr-bloquear">' + Hub.ic('lock') + 'Bloquear</button></div></div>' +
      '<div class="hint sigilo">' + Hub.ic('lock') + '<span>Conteúdo sigiloso (sigilo profissional). Só você vê esta área. Ele não aparece em relatórios, avisos nem cópias de segurança comuns. Neste modo de demonstração o PIN protege a tela, mas os dados ficam sem criptografia neste aparelho.</span></div>';
    if (!E.prPac || !achaP(E.prPac)) {
      el.innerHTML = top + (ps.length ? '<div class="tasks">' + ps.map(function (p) {
        var n = Hub.banco.ler('planos').filter(function (x) { return x.pacienteId === p.id; }).length, pe = pendencias(p.id), q = pe.pauta.length + pe.atividades.length;
        return '<div class="card pac" data-acao="pr-paciente" data-id="' + Hub.esc(p.id) + '"><div class="pac-topo"><div class="av">' + Hub.esc(Hub.iniciais(p.nome)) + '</div><div class="pb"><h3>' + Hub.esc(p.nome) + '</h3><div class="chips"><span class="pill run">' + n + (n === 1 ? ' plano' : ' planos') + '</span>' + (q ? '<span class="pill warn">' + q + ' pendência(s)</span>' : '') + '</div></div>' + Hub.ic('right') + '</div></div>';
      }).join('') + '</div>' : '<div class="empty"><h3>Nenhum paciente ainda</h3>Cadastre um paciente e agende uma sessão para criar o plano.</div>');
      return;
    }
    var p = achaP(E.prPac), pe = pendencias(p.id), ss = Hub.banco.ler('sessoes').filter(function (s) { return s.pacienteId === p.id; }).sort(ordS).slice(0, 40);
    var rot = { agendada: 'run', realizada: 'ok', falta: 'bad', justificada: 'warn' };
    el.innerHTML = top + '<div class="row" style="margin-bottom:12px"><button class="btn" data-acao="pr-voltar">' + Hub.ic('left') + 'Pacientes</button><h2>' + Hub.esc(p.nome) + '</h2></div>' +
      (pe.pauta.length + pe.atividades.length ? '<div class="card" style="margin-bottom:14px"><h3 class="sec-t">Pendências da última sessão com plano</h3>' + pe.pauta.concat(pe.atividades).map(function (x) { return '<div class="meta">• ' + Hub.esc(x.texto) + '</div>'; }).join('') + '</div>' : '') +
      (ss.length ? '<div class="tasks">' + ss.map(function (s) {
        var pl = planoDe(s.id), na = pl ? Hub.banco.ler('anexos').filter(function (a) { return a.planoId === pl.id; }).length : 0;
        return '<div class="card task st-' + Hub.esc(s.status) + '"><div class="t-top"><div><h3>' + Hub.esc(Hub.dataCurta(s.data)) + ' às ' + Hub.esc(s.hora) + '</h3><div class="chips"><span class="pill ' + (rot[s.status] || '') + '">' + Hub.esc(s.status) + '</span>' +
          (pl ? '<span class="pill cf">' + pl.pauta.length + ' assunto(s)</span><span class="pill cf">' + pl.atividades.length + ' atividade(s)</span>' + (na ? '<span class="pill cf">' + na + ' anexo(s)</span>' : '') : '<span class="pill cf">Sem plano</span>') + '</div></div></div>' +
          '<div class="t-act"><button class="btn sm primary" data-acao="abrir-plano" data-id="' + Hub.esc(s.id) + '">' + Hub.ic('file') + (pl ? 'Abrir plano' : 'Criar plano') + '</button></div></div>';
      }).join('') + '</div>' : '<div class="empty"><h3>Sem sessões</h3>Agende uma sessão para este paciente.</div>');
  };
  /* ---------- editor do plano ---------- */
  function lista(k) {
    var L = P[k]; if (!L.length) return '<p class="sub">Nada por aqui ainda.</p>';
    return L.map(function (it, i) { return '<div class="item"><label class="chk"><input type="checkbox" data-acao="pl-chk" data-k="' + k + '" data-i="' + i + '"' + (it.feito ? ' checked' : '') + '><span class="' + (it.feito ? 'feito' : '') + '">' + Hub.esc(it.texto) + '</span></label><button type="button" class="icon-btn" data-acao="pl-del" data-k="' + k + '" data-i="' + i + '" aria-label="Remover">' + Hub.ic('x') + '</button></div>'; }).join('');
  }
  var tam = function (b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
  function anexos() {
    var l = P.id ? Hub.banco.ler('anexos').filter(function (a) { return a.planoId === P.id; }) : [];
    return l.length ? l.map(function (a) { return '<div class="item"><span class="an">' + Hub.ic('clip') + '<span>' + Hub.esc(a.nome) + ' <small class="sub">' + tam(a.tamanho) + '</small></span></span><span class="row"><button type="button" class="btn sm" data-acao="pl-baixar" data-id="' + Hub.esc(a.id) + '">Baixar</button><button type="button" class="icon-btn" data-acao="pl-anexo-del" data-id="' + Hub.esc(a.id) + '" aria-label="Remover anexo">' + Hub.ic('x') + '</button></span></div>'; }).join('') : '<p class="sub">Nenhum anexo ainda.</p>';
  }
  function historico() {
    var l = P.id ? Hub.banco.ler('historico').filter(function (h) { return h.alvo === P.id; }).reverse().slice(0, 30) : [];
    return l.length ? l.map(function (h) { return '<div class="item"><span>' + Hub.esc({ criou: 'Criou o plano', editou: 'Editou o plano', abriu: 'Abriu o plano' }[h.acao] || h.acao) + '</span><span class="sub">' + Hub.esc(new Date(h.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })) + '</span></div>'; }).join('') : '<p class="sub">Sem registros ainda.</p>';
  }
  function render() { ['pauta', 'atividades'].forEach(function (k) { var e = document.getElementById('lista-' + k); if (e) e.innerHTML = lista(k); }); var a = document.getElementById('lista-anexos'); if (a) a.innerHTML = anexos(); }
  function adicionaPane(k, rot, sug, ph) {
    return '<div class="chips">' + sug.map(function (t, i) { return '<button type="button" class="chip-btn" data-acao="pl-sug" data-k="' + k + '" data-i="' + i + '">+ ' + Hub.esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="addrow"><input data-add="' + k + '" id="pl-in-' + k + '" maxlength="200" placeholder="' + ph + '"><button type="button" class="btn" data-acao="pl-add" data-k="' + k + '">Adicionar</button></div><div id="lista-' + k + '">' + lista(k) + '</div>';
  }
  function persistir(acao) {
    var ta = document.getElementById('pl-notas'); if (ta) P.anotacoes = ta.value;
    var novo = !P.id; P.editado = new Date().toISOString(); Hub.banco.salvar('planos', P); log(P.id, acao || (novo ? 'criou' : 'editou'));
  }
  function editor(sid) {
    var s = achaS(sid), pa = s && achaP(s.pacienteId); if (!s || !pa) return;
    var ex = planoDe(sid); P = ex ? JSON.parse(JSON.stringify(ex)) : { sessaoId: sid, pacienteId: s.pacienteId, pauta: [], atividades: [], anotacoes: '' };
    if (ex) log(P.id, 'abriu');
    var pauta = '<p class="hint sigilo">' + Hub.ic('lock') + '<span>Conteúdo sigiloso: só você vê. ' + Hub.esc(pa.nome) + ' · ' + Hub.dataCurta(s.data) + ' às ' + Hub.esc(s.hora) + '</span></p>' +
      '<div class="row" style="margin-bottom:8px"><button type="button" class="btn sm" data-acao="pl-trazer">Trazer pendências da sessão anterior</button></div>' + adicionaPane('pauta', 'Assuntos', SUG_P, 'Assunto a abordar nesta sessão');
    var ativ = '<p class="sub" style="margin-bottom:8px">Atividades combinadas com o paciente para fazer entre as sessões.</p>' + adicionaPane('atividades', 'Atividades', SUG_A, 'Atividade a ser tratada ou proposta');
    var notas = '<label>Anotações para abordar no atendimento<textarea id="pl-notas" maxlength="5000" style="min-height:200px">' + Hub.esc(P.anotacoes || '') + '</textarea></label>';
    var an = '<div class="row" style="margin-bottom:10px"><label class="btn" for="in-anexo">' + Hub.ic('clip') + 'Adicionar arquivo</label><input type="file" id="in-anexo" multiple hidden><span class="sub">PDF, Word, Excel, imagens… até 10 MB cada.</span></div><div id="lista-anexos">' + anexos() + '</div>';
    var extra = '<button type="button" class="btn sm" data-acao="pl-pdf" data-t="atividades">' + Hub.ic('file') + 'PDF das atividades</button><button type="button" class="btn sm" data-acao="pl-pdf" data-t="completo">PDF completo</button>' + (ex ? '<button type="button" class="btn sm danger" data-acao="pl-excluir">' + Hub.ic('trash') + 'Excluir</button>' : '');
    Hub.modal('Plano da sessão', [['Pauta', pauta], ['Atividades', ativ], ['Anotações', notas], ['Anexos', an], ['Histórico', '<div id="lista-hist">' + historico() + '</div>']], function () { persistir(); Hub.mostrar(); Hub.aviso('Plano salvo.'); }, extra);
    var f = document.getElementById('m-form'); f.classList.add('larga');
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.add) { e.preventDefault(); Hub.acoes['pl-add']({ dataset: { k: e.target.dataset.add } }); } });
    document.getElementById('in-anexo').addEventListener('change', function () {
      var arqs = Array.prototype.slice.call(this.files); this.value = '';
      arqs.forEach(function (a) {
        if (a.size > 10485760) { Hub.aviso(a.name.slice(0, 30) + ': passa de 10 MB.'); return; }
        if (P.id && Hub.banco.ler('anexos').filter(function (x) { return x.planoId === P.id; }).length >= 20) { Hub.aviso('Limite de 20 anexos por plano.'); return; }
        if (!P.id) persistir();
        var id = Hub.id();
        Hub.arquivos.salvar('prontuario/' + id, a).then(function () { Hub.banco.salvar('anexos', { id: id, planoId: P.id, nome: a.name.slice(0, 120), tipo: a.type, tamanho: a.size, em: new Date().toISOString() }); render(); Hub.aviso('Anexo adicionado.'); }, function () { Hub.aviso('Não foi possível guardar o arquivo.'); });
      });
    });
  }
  Hub.abrirPlano = function (sid) { if ((Hub.banco.conta() || {}).papel === 'secretaria') { Hub.aviso('O prontuário é só da psicóloga.'); return; } Hub.pedirPin(function () { editor(sid); }); };
  Hub.acoes['abrir-plano'] = function (a) { Hub.fechar(); Hub.abrirPlano(a.dataset.id); };
  Hub.acoes['pedir-pin'] = function () { Hub.mostrar(); };
  Hub.acoes['pr-paciente'] = function (a) { Hub.estado.prPac = a.dataset.id; Hub.mostrar(); };
  Hub.acoes['pr-voltar'] = function () { Hub.estado.prPac = ''; Hub.mostrar(); };
  Hub.acoes['pr-bloquear'] = function () { Hub.liberadoAte = 0; Hub.estado.prPac = ''; Hub.mostrar(); };
  function add(k, t) { t = String(t || '').trim().slice(0, 200); if (!t) return; P[k].push({ id: Hub.id(), texto: t, feito: false }); render(); }
  Hub.acoes['pl-add'] = function (a) { var i = document.getElementById('pl-in-' + a.dataset.k); add(a.dataset.k, i.value); i.value = ''; i.focus(); };
  Hub.acoes['pl-sug'] = function (a) { add(a.dataset.k, (a.dataset.k === 'pauta' ? SUG_P : SUG_A)[+a.dataset.i]); };
  Hub.acoes['pl-chk'] = function (a) { var it = P[a.dataset.k][+a.dataset.i]; if (it) it.feito = !it.feito; render(); };
  Hub.acoes['pl-del'] = function (a) { P[a.dataset.k].splice(+a.dataset.i, 1); render(); };
  Hub.acoes['pl-trazer'] = function () {
    var s = achaS(P.sessaoId), pe = pendencias(P.pacienteId, s.data + s.hora), n = 0;
    ['pauta', 'atividades'].forEach(function (k) { pe[k].forEach(function (x) { if (!P[k].some(function (y) { return y.texto === x.texto; })) { P[k].push({ id: Hub.id(), texto: x.texto, feito: false }); n++; } }); });
    render(); Hub.aviso(n ? n + ' pendência(s) trazida(s).' : 'Não há pendências anteriores.');
  };
  Hub.acoes['pl-baixar'] = function (a) { var m = Hub.banco.ler('anexos').find(function (x) { return x.id === a.dataset.id; }); Hub.arquivos.obter('prontuario/' + a.dataset.id).then(function (b) { if (b && m) Hub.baixarBlob(b, m.nome); else Hub.aviso('Arquivo não encontrado.'); }); };
  Hub.acoes['pl-anexo-del'] = function (a) { Hub.arquivos.apagar('prontuario/' + a.dataset.id); Hub.banco.apagar('anexos', a.dataset.id); render(); };
  Hub.acoes['pl-excluir'] = function () {
    Hub.confirmar('Excluir este plano?', 'Pauta, atividades, anotações e anexos desta sessão serão apagados.', 'Excluir', function () {
      Hub.banco.ler('anexos').filter(function (x) { return x.planoId === P.id; }).forEach(function (x) { Hub.arquivos.apagar('prontuario/' + x.id); Hub.banco.apagar('anexos', x.id); });
      Hub.banco.apagar('planos', P.id); log(P.id, 'excluiu'); Hub.fechar(); Hub.mostrar(); Hub.aviso('Plano excluído.');
    }, { perigo: true });
  };
  Hub.acoes['pl-pdf'] = function (a) {
    var ta = document.getElementById('pl-notas'); if (ta) P.anotacoes = ta.value;
    var s = achaS(P.sessaoId), pa = achaP(P.pacienteId), q = pa.nome.split(' ')[0] + ' · ' + Hub.dataCurta(s.data) + ' às ' + s.hora;
    if (a.dataset.t === 'atividades') { Hub.pdf('atividades-' + s.data + '.pdf', 'Atividades combinadas', q, [{ h: 'Para fazer até a próxima sessão' }].concat(P.atividades.length ? P.atividades.map(function (x) { return { p: '(   ) ' + x.texto }; }) : [{ p: 'Nenhuma atividade registrada.' }])); return; }
    Hub.confirmar('Exportar conteúdo sigiloso?', 'O PDF completo inclui pauta, atividades e anotações. Guarde e compartilhe com cuidado.', 'Exportar PDF', function () {
      Hub.pdf('plano-sessao-' + s.data + '.pdf', 'Plano da sessão (sigiloso)', pa.nome + ' · ' + Hub.dataCurta(s.data) + ' às ' + s.hora, [
        { h: 'Pauta (assuntos a abordar)' }, { tabela: { cols: [['Assunto', 6], ['Abordado', 1.4]], linhas: P.pauta.map(function (x) { return [x.texto, x.feito ? 'Sim' : 'Não']; }) } },
        { h: 'Atividades' }, { tabela: { cols: [['Atividade', 6], ['Feita', 1.4]], linhas: P.atividades.map(function (x) { return [x.texto, x.feito ? 'Sim' : 'Não']; }) } },
        { h: 'Anotações' }, { p: P.anotacoes || '—' }]);
    });
  };
  Hub.acoes['pr-excel'] = function () {
    Hub.confirmar('Exportar o prontuário?', 'A planilha terá pauta, atividades e anotações de todos os planos. É conteúdo sigiloso: guarde com cuidado.', 'Exportar Excel', function () {
      var ps = Hub.banco.ler('pacientes'), ss = Hub.banco.ler('sessoes'), nm = function (id) { var p = ps.find(function (x) { return x.id === id; }); return p ? p.nome : ''; };
      var linhas = Hub.banco.ler('planos').map(function (pl) { var s = ss.find(function (x) { return x.id === pl.sessaoId; }) || {}; return [s.data || '', s.hora || '', nm(pl.pacienteId), pl.pauta.map(function (x) { return (x.feito ? '[x] ' : '[ ] ') + x.texto; }).join(' | '), pl.atividades.map(function (x) { return (x.feito ? '[x] ' : '[ ] ') + x.texto; }).join(' | '), pl.anotacoes || '']; }).sort();
      Hub.excel('hub-prontuario-' + Hub.hoje() + '.xlsx', [{ name: 'Planos', rows: [['Data', 'Hora', 'Paciente', 'Pauta', 'Atividades', 'Anotações']].concat(linhas), widths: [12, 8, 26, 50, 50, 60] }]);
    });
  };
})();
