/* Ligação com o Supabase. O resto do app continua usando Hub.banco: aqui os dados vêm da nuvem para uma cópia na memória
   (leitura rápida) e cada alteração é enviada ao banco em fila. As regras de segurança (RLS) valem no servidor. */
(function () {
  var cfg = window.HUB_SUPABASE; Hub.nuvemAtiva = !!(cfg && cfg.url && cfg.chave);
  if (!Hub.nuvemAtiva) return;
  if (!window.supabase || !window.supabase.createClient) { Hub.nuvemAtiva = false; Hub.nuvemErro = 'A biblioteca do Supabase não carregou.'; return; }
  var sb = Hub.sb = window.supabase.createClient(cfg.url, cfg.chave, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  var T = { pacientes: 'pacientes', sessoes: 'sessoes', pagamentos: 'pagamentos', documentos: 'documentos_paciente', planos: 'planos', historico: 'historico_acessos', anexos: 'anexos' };
  var D = {}, W = null, P = null, PIN = null, pendentes = 0, fila = Promise.resolve(), tmConta = null, pinNovo = null, pinApagar = false;
  Object.keys(T).forEach(function (t) { D[t] = []; });
  var num = function (v) { return v === '' || v == null ? null : +v; }, nul = function (v) { return v === '' || v == null ? null : v; };
  var M = {
    pacientes: { para: function (o) { return { id: o.id, nome: o.nome, contato: nul(o.contato), nasc: nul(o.nasc), resp: nul(o.resp), valor: num(o.valor), forma: o.forma || 'Pix', contratadas: num(o.contratadas), status: o.status || 'ativo', obs: nul(o.obs), exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, nome: r.nome, contato: r.contato || '', nasc: r.nasc || '', resp: r.resp || '', valor: r.valor == null ? '' : String(r.valor), forma: r.forma, contratadas: r.contratadas == null ? '' : String(r.contratadas), status: r.status, obs: r.obs || '', exemplo: r.exemplo }; } },
    sessoes: { para: function (o) { return { id: o.id, paciente_id: o.pacienteId, data: o.data, hora: o.hora, min: +o.min || 50, modalidade: o.modalidade, status: o.status, link: nul(o.link), serie: nul(o.serie), exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, pacienteId: r.paciente_id, data: r.data, hora: String(r.hora).slice(0, 5), min: r.min, modalidade: r.modalidade, status: r.status, link: r.link || '', serie: r.serie || '', exemplo: r.exemplo }; } },
    pagamentos: { para: function (o) { return { id: o.id, paciente_id: o.pacienteId, valor: +o.valor, data: o.data, forma: o.forma, pago: !!o.pago, descricao: nul(o.descricao), recibo: !!o.recibo, exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, pacienteId: r.paciente_id, valor: Number(r.valor), data: r.data, forma: r.forma, pago: r.pago, descricao: r.descricao || '', recibo: r.recibo, exemplo: r.exemplo }; } },
    documentos: { para: function (o) { return { id: o.id, paciente_id: o.pacienteId, categoria: o.categoria || 'termo', nome: o.nome, tipo: nul(o.tipo), tamanho: o.tamanho || 0, caminho: P.wid + '/documentos/' + o.id }; },
      de: function (r) { return { id: r.id, pacienteId: r.paciente_id, categoria: r.categoria, nome: r.nome, tipo: r.tipo || '', tamanho: Number(r.tamanho), em: r.criado_em }; } },
    planos: { para: function (o) { return { id: o.id, sessao_id: o.sessaoId, paciente_id: o.pacienteId, pauta: o.pauta || [], atividades: o.atividades || [], anotacoes: o.anotacoes || '', exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, sessaoId: r.sessao_id, pacienteId: r.paciente_id, pauta: r.pauta, atividades: r.atividades, anotacoes: r.anotacoes, editado: r.atualizado_em, exemplo: r.exemplo }; } },
    historico: { para: function (o) { return { id: o.id, plano_id: o.alvo, acao: o.acao, quando: o.quando }; },
      de: function (r) { return { id: r.id, recurso: 'plano', alvo: r.plano_id, acao: r.acao, quando: r.quando }; } },
    anexos: { para: function (o) { return { id: o.id, plano_id: o.planoId, nome: o.nome, tipo: nul(o.tipo), tamanho: o.tamanho || 0, caminho: P.wid + '/prontuario/' + o.id }; },
      de: function (r) { return { id: r.id, planoId: r.plano_id, nome: r.nome, tipo: r.tipo || '', tamanho: Number(r.tamanho), em: r.criado_em }; } }
  };
  /* Fila: as gravações vão uma de cada vez, na ordem (o paciente precisa existir antes da sessão). */
  function enfileirar(fn, tab) {
    pendentes++;
    fila = fila.then(fn).then(function (r) { if (r && r.error) throw r.error; }).catch(function (e) {
      console.error('Falha ao salvar (' + ((e && e.code) || 'sem código') + ')'); Hub.aviso('Não foi possível salvar agora. Verifique a conexão.');
      return tab ? recarregarTabela(tab) : null;
    }).then(function () { pendentes--; });
    return fila;
  }
  function todas(tab) {
    var out = [], passo = 1000;
    function pega(i) { return sb.from(tab).select('*').order('id').range(i, i + passo - 1).then(function (r) { if (r.error) throw r.error; out = out.concat(r.data); return r.data.length < passo ? out : pega(i + passo); }); }
    return pega(0);
  }
  function recarregarTabela(t) { return todas(T[t]).then(function (rows) { D[t] = rows.map(M[t].de); }, function () {}); }
  function recarregar() {
    if (pendentes || document.getElementById('modais').innerHTML || !Hub.banco || Hub.banco !== Hub.bancoNuvem) return;
    Promise.all(Object.keys(T).map(recarregarTabela)).then(function () { if (!document.getElementById('modais').innerHTML) Hub.mostrar(); });
  }
  var copia = function (o) { return Object.assign({}, o); };
  Hub.bancoNuvem = {
    ler: function (t) { return (D[t] || []).map(copia); },
    salvar: function (t, o) {
      if (!o.id) o.id = Hub.id();
      var l = D[t], i = l.findIndex(function (x) { return x.id === o.id; }); if (i < 0) l.push(copia(o)); else l[i] = copia(o);
      var linha = M[t].para(o);
      enfileirar(function () { return t === 'historico' ? sb.from(T[t]).insert(linha) : sb.from(T[t]).upsert(linha); }, t); return o;
    },
    apagar: function (t, id) { D[t] = D[t].filter(function (x) { return x.id !== id; }); enfileirar(function () { return sb.from(T[t]).delete().eq('id', id); }, t); },
    gravar: function (t, l) {
      var self = this, antigos = D[t].slice(), ids = {}; l.forEach(function (o) { ids[o.id] = 1; });
      antigos.filter(function (o) { return !ids[o.id]; }).forEach(function (o) { self.apagar(t, o.id); });
      l.forEach(function (o) { var a = antigos.find(function (x) { return x.id === o.id; }); if (!a || JSON.stringify(a) !== JSON.stringify(o)) self.salvar(t, o); });
    },
    apagarPaciente: function (id) {
      var pl = D.planos.filter(function (x) { return x.pacienteId === id; }), caminhos = [];
      D.anexos.filter(function (a) { return pl.some(function (x) { return x.id === a.planoId; }); }).forEach(function (a) { caminhos.push(P.wid + '/prontuario/' + a.id); });
      D.documentos.filter(function (d) { return d.pacienteId === id; }).forEach(function (d) { caminhos.push(P.wid + '/documentos/' + d.id); });
      if (caminhos.length) enfileirar(function () { return sb.storage.from('hub-anexos').remove(caminhos); });
      var antes = D.anexos.length; D.anexos = D.anexos.filter(function (a) { return !pl.some(function (x) { return x.id === a.planoId; }); }); antes = antes;
      ['documentos', 'sessoes', 'pagamentos', 'planos'].forEach(function (t) { D[t] = D[t].filter(function (x) { return x.pacienteId !== id; }); });
      this.apagar('pacientes', id);
    },
    conta: function () {
      if (!P || !W) return null;
      return { nome: P.nome, email: P.email, papel: P.papel, wid: P.wid, consultorio: W.nome, tipo: W.tipo, cor: W.cor, tema: P.tema, crp: W.crp || '', doc: W.doc || '', valorPadrao: W.valor_padrao == null ? '' : String(W.valor_padrao), logo: W.logo || '', foto: P.foto || '', politica: W.politica || '', pin: PIN ? { sal: PIN.sal, hash: PIN.hash } : null };
    },
    salvarConta: function (c) {
      P = Object.assign({}, P, { nome: c.nome, foto: nul(c.foto), tema: c.tema || 'auto' });
      if (P.papel === 'psicologa') W = Object.assign({}, W, { nome: c.consultorio, tipo: c.tipo, cor: c.cor, crp: nul(c.crp), doc: nul(c.doc), valor_padrao: num(c.valorPadrao), logo: nul(c.logo), politica: nul(c.politica) });
      if (c.pin && (!PIN || PIN.hash !== c.pin.hash)) { PIN = { id: P.id, sal: c.pin.sal, hash: c.pin.hash }; pinNovo = PIN; pinApagar = false; } else if (!c.pin && PIN) { PIN = null; pinApagar = true; pinNovo = null; }
      clearTimeout(tmConta);
      tmConta = setTimeout(function () {
        var p = P, w = W, pn = pinNovo, pa = pinApagar; pinNovo = null; pinApagar = false;
        enfileirar(function () { return sb.from('profiles').update({ nome: p.nome, foto: p.foto, tema: p.tema }).eq('id', p.id); });
        if (p.papel === 'psicologa') enfileirar(function () { return sb.from('workspaces').update({ nome: w.nome, tipo: w.tipo, cor: w.cor, crp: w.crp, doc: w.doc, valor_padrao: w.valor_padrao, logo: w.logo, politica: w.politica }).eq('id', w.id); });
        if (pn) enfileirar(function () { return sb.from('pins').upsert(pn); });
        if (pa && !pn) enfileirar(function () { return sb.from('pins').delete().eq('id', p.id); });
      }, 500);
    },
    tudo: function (completo) {
      var o = { conta: Object.assign({}, this.conta()) }; delete o.conta.pin; delete o.conta.wid;
      ['pacientes', 'sessoes', 'pagamentos', 'documentos'].concat(completo ? ['planos', 'historico', 'anexos'] : []).forEach(function (t) { o[t] = Hub.banco.ler(t); }); return o;
    },
    aguardar: function () { return Promise.race([fila, new Promise(function (ok) { setTimeout(ok, 10000); })]); },
    atividades: function () {
      return Promise.all([sb.from('auditoria').select('*').order('quando', { ascending: false }).range(0, 99), sb.from('historico_acessos').select('*').order('quando', { ascending: false }).range(0, 49), sb.from('profiles').select('id,nome,email')]).then(function (r) {
        var nomes = {}; (r[2].data || []).forEach(function (p) { nomes[p.id] = p.nome || p.email; });
        var q = function (u) { return nomes[u] || '—'; };
        return { acoes: (r[0].data || []).map(function (a) { return { tabela: a.tabela, acao: a.acao, quando: a.quando, quem: q(a.usuario) }; }), acessos: (r[1].data || []).map(function (a) { return { acao: a.acao, quando: a.quando, quem: q(a.usuario) }; }) };
      });
    },
    tabelas: Object.keys(T),
    limpar: function () { var self = this; D.pacientes.slice().forEach(function (p) { self.apagarPaciente(p.id); }); },
    carregar: function () {
      return sb.auth.getUser().then(function (r) {
        var u = r.data && r.data.user; if (!u) throw new Error('sem sessão');
        return sb.from('profiles').select('*').eq('id', u.id).maybeSingle().then(function (pr) {
          if (pr.error) throw pr.error; P = pr.data; if (!P) return false;
          return Promise.all([sb.from('workspaces').select('*').eq('id', P.wid).maybeSingle(), sb.from('pins').select('*').eq('id', u.id).maybeSingle()].concat(Object.keys(T).map(recarregarTabela))).then(function (rs) {
            if (rs[0].error || !rs[0].data) throw (rs[0].error || new Error('sem consultório')); W = rs[0].data; PIN = rs[1].data || null; return true;
          });
        });
      });
    },
    equipe: function () {
      return Promise.all([sb.from('profiles').select('id,nome,email,papel').order('criado_em'), sb.from('convites').select('id,email').order('criado_em')]).then(function (r) { return { membros: r[0].data || [], convites: r[1].data || [] }; });
    },
    convidar: function (email) { return sb.from('convites').insert({ email: email }); },
    removerConvite: function (id) { return sb.from('convites').delete().eq('id', id); },
    removerMembro: function (id) { return sb.from('profiles').delete().eq('id', id); },
    assinar: function () {
      var ch = sb.channel('hub-' + P.wid), t;
      ['pacientes', 'sessoes', 'pagamentos'].forEach(function (tab) { ch.on('postgres_changes', { event: '*', schema: 'public', table: tab, filter: 'wid=eq.' + P.wid }, function () { clearTimeout(t); t = setTimeout(recarregar, 800); }); });
      ch.subscribe(); setInterval(recarregar, 60000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) recarregar(); });
    },
    caminhos: function () { return D.anexos.map(function (a) { return P.wid + '/prontuario/' + a.id; }).concat(D.documentos.map(function (d) { return P.wid + '/documentos/' + d.id; })); }
  };
  Hub.arquivosNuvem = {
    salvar: function (chave, blob) { return sb.storage.from('hub-anexos').upload(P.wid + '/' + chave, blob, { contentType: blob.type || 'application/octet-stream' }).then(function (r) { if (r.error) throw r.error; }); },
    obter: function (chave) { return sb.storage.from('hub-anexos').download(P.wid + '/' + chave).then(function (r) { return r.error ? null : r.data; }); },
    apagar: function (chave) { return sb.storage.from('hub-anexos').remove([P.wid + '/' + chave]); },
    limpar: function () { return Promise.resolve(); }
  };
})();
