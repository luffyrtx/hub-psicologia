/* Ligação com o Supabase com USO SEM INTERNET.
   - Todos os dados ficam guardados no aparelho (no Windows: pasta escolhida; no celular/navegador: IndexedDB).
   - Cada alteração entra numa fila ("pendentes") e é enviada ao Supabase quando houver internet.
   - Dois aparelhos mexendo no mesmo registro: o HUB percebe (coluna atualizado_em) e deixa a psicóloga escolher qual versão manter. */
(function () {
  var cfg = window.HUB_SUPABASE; Hub.nuvemAtiva = !!(cfg && cfg.url && cfg.chave);
  if (!Hub.nuvemAtiva) return;
  if (!window.supabase || !window.supabase.createClient) { Hub.nuvemAtiva = false; Hub.nuvemErro = 'Não foi possível conectar. Fale com o suporte pelo WhatsApp (71) 98475-6524.'; return; }
  var sb = Hub.sb = window.supabase.createClient(cfg.url, cfg.chave, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  var T = { pacientes: 'pacientes', sessoes: 'sessoes', pagamentos: 'pagamentos', documentos: 'documentos_paciente', planos: 'planos', historico: 'historico_acessos', anexos: 'anexos' };
  var USER = null, D = {}, W = null, P = null, PIN = null, fila = [], conflitos = [], rejeitadas = [], ultima = null;
  var emEnvio = null, estado = 'parado', sincronizando = false, tmP = null, tmS = null, ouvintes = [], canal = null;
  Object.keys(T).forEach(function (t) { D[t] = []; });
  var num = function (v) { return v === '' || v == null ? null : +v; }, nul = function (v) { return v === '' || v == null ? null : v; };
  var M = {
    pacientes: { para: function (o) { return { id: o.id, nome: o.nome, contato: nul(o.contato), nasc: nul(o.nasc), resp: nul(o.resp), valor: num(o.valor), forma: o.forma || 'Pix', contratadas: num(o.contratadas), status: o.status || 'ativo', obs: nul(o.obs), exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, nome: r.nome, contato: r.contato || '', nasc: r.nasc || '', resp: r.resp || '', valor: r.valor == null ? '' : String(r.valor), forma: r.forma, contratadas: r.contratadas == null ? '' : String(r.contratadas), status: r.status, obs: r.obs || '', exemplo: r.exemplo }; } },
    sessoes: { para: function (o) { return { id: o.id, paciente_id: o.pacienteId, data: o.data, hora: o.hora, min: +o.min || 50, modalidade: o.modalidade, status: o.status, link: nul(o.link), serie: nul(o.serie), exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, pacienteId: r.paciente_id, data: r.data, hora: String(r.hora).slice(0, 5), min: r.min, modalidade: r.modalidade, status: r.status, link: r.link || '', serie: r.serie || '', exemplo: r.exemplo }; } },
    pagamentos: { para: function (o) { return { id: o.id, paciente_id: o.pacienteId, valor: +o.valor, data: o.data, forma: o.forma, pago: !!o.pago, descricao: nul(o.descricao), recibo: !!o.recibo, grupo: nul(o.grupo), total: num(o.total), exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, pacienteId: r.paciente_id, valor: Number(r.valor), data: r.data, forma: r.forma, pago: r.pago, descricao: r.descricao || '', recibo: r.recibo, grupo: r.grupo || '', total: r.total == null ? '' : Number(r.total), exemplo: r.exemplo }; } },
    documentos: { para: function (o) { return { id: o.id, paciente_id: o.pacienteId, categoria: o.categoria || 'termo', nome: o.nome, tipo: nul(o.tipo), tamanho: o.tamanho || 0, caminho: P.wid + '/documentos/' + o.id }; },
      de: function (r) { return { id: r.id, pacienteId: r.paciente_id, categoria: r.categoria, nome: r.nome, tipo: r.tipo || '', tamanho: Number(r.tamanho), em: r.criado_em }; } },
    planos: { para: function (o) { return { id: o.id, sessao_id: o.sessaoId, paciente_id: o.pacienteId, pauta: o.pauta || [], atividades: o.atividades || [], anotacoes: o.anotacoes || '', exemplo: !!o.exemplo }; },
      de: function (r) { return { id: r.id, sessaoId: r.sessao_id, pacienteId: r.paciente_id, pauta: r.pauta, atividades: r.atividades, anotacoes: r.anotacoes, editado: r.atualizado_em, exemplo: r.exemplo }; } },
    historico: { para: function (o) { return { id: o.id, plano_id: o.alvo, acao: o.acao, quando: o.quando }; },
      de: function (r) { return { id: r.id, recurso: 'plano', alvo: r.plano_id, acao: r.acao, quando: r.quando }; } },
    anexos: { para: function (o) { return { id: o.id, plano_id: o.planoId, nome: o.nome, tipo: nul(o.tipo), tamanho: o.tamanho || 0, caminho: P.wid + '/prontuario/' + o.id }; },
      de: function (r) { return { id: r.id, planoId: r.plano_id, nome: r.nome, tipo: r.tipo || '', tamanho: Number(r.tamanho), em: r.criado_em }; } }
  };
  var copia = function (o) { return Object.assign({}, o); };
  var ehRede = function (e) { return !!e && (e.name === 'TypeError' || /failed to fetch|network|load failed|fetch failed|timeout|offline/i.test(String(e.message || ''))); };
  var ehAuth = function (e) { return !!e && (e.status === 401 || e.code === 'PGRST301' || /jwt|not authenticated|invalid token/i.test(String(e.message || ''))); };
  var pendentesDe = function () { var p = {}; rejeitadas.forEach(function (x) { if (x.op && x.op.tab) p[x.op.tab + ':' + x.op.rid] = x.op; }); fila.forEach(function (op) { if (op.tab) p[op.tab + ':' + op.rid] = op; }); return p; };

  /* ---------- guardar no aparelho ---------- */
  var chave = function (k) { return 'u:' + USER.id + ':' + k; };
  var foto = function () { return { v: 1, user: USER, P: P, W: W, PIN: PIN, D: D, fila: fila, conflitos: conflitos, rejeitadas: rejeitadas, ultima: ultima }; };
  function persistirJa() { if (!USER) return Promise.resolve(); clearTimeout(tmP); return Hub.disco.gravar(chave('snap'), foto()).catch(function () { Hub.aviso('Não foi possível guardar os dados neste aparelho.'); }); }
  function persistir() { clearTimeout(tmP); tmP = setTimeout(persistirJa, 250); }
  window.addEventListener('pagehide', function () { if (USER && Hub.disco.gravarSinc) Hub.disco.gravarSinc(chave('snap'), foto()); else persistirJa(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) persistirJa(); });
  function mudar(e) { if (e) estado = e; ouvintes.forEach(function (f) { try { f(); } catch (x) { } }); }

  /* ---------- fila de pendências ---------- */
  function empurrar(op) {
    op.id = Hub.id(); op.t = new Date().toISOString();
    var fim = function () { persistir(); agendarSync(1500); mudar(); };
    if (op.tab && op.tab !== 'historico') {
      rejeitadas = rejeitadas.filter(function (x) { return !(x.tab === op.tab && x.rid === op.rid); });  /* a alteração nova substitui a recusada */
      var i = fila.findIndex(function (x) { return x !== emEnvio && x.tab === op.tab && x.rid === op.rid; });
      if (i >= 0) {
        var a = fila[i];
        if (op.tipo === 'delete' && a.tipo === 'upsert' && a.base == null) { fila.splice(i, 1); return fim(); }  /* nasceu e morreu offline: nunca chega ao servidor */
        op.base = a.base; fila[i] = op; return fim();
      }
    } else if (op.tipo === 'conta') {
      var j = fila.findIndex(function (x) { return x.tipo === 'conta'; });
      if (j >= 0) { var c = fila[j]; if (op.p) c.p = op.p; if (op.w) c.w = op.w; if (op.pn) { c.pn = op.pn; c.pa = false; } if (op.pa) { c.pa = true; c.pn = null; } c.t = op.t; return fim(); }
    } else if (op.tipo === 'arq-apagar') {
      var k = fila.findIndex(function (x) { return x.tipo === 'arq-enviar' && x.chave === op.chave; });
      if (k >= 0) { fila.splice(k, 1); return fim(); }
    }
    fila.push(op); fim();
  }
  function descartarOps(tab, rid) {
    var outra = function (x) { return !(x.tab === tab && x.rid === rid); };
    fila = fila.filter(outra); rejeitadas = rejeitadas.filter(outra);
  }

  /* ---------- enviar ---------- */
  function executar(op) {
    var tab = T[op.tab];
    if (op.tipo === 'upsert') {
      if (op.tab === 'historico') return sb.from(tab).insert(op.linha).then(function (r) { return r.error ? { erro: r.error } : { ok: true }; });
      var enviar = function (comVersao) {
        var q = comVersao && op.base ? sb.from(tab).update(op.linha).eq('id', op.rid).eq('atualizado_em', op.base) : sb.from(tab).upsert(op.linha);
        return q.select(comVersao ? 'id,atualizado_em' : 'id');
      };
      return enviar(true).then(function (r) {
        /* banco criado por uma versão antiga, sem "atualizado_em": envia assim mesmo (sem detectar conflito) */
        return r.error && r.error.code === '42703' && /atualizado_em/.test(String(r.error.message || '')) ? enviar(false) : r;
      }).then(function (r) {
        if (r.error) return { erro: r.error };
        if (!r.data || !r.data.length) return { conflito: true };
        var v = r.data[0].atualizado_em || null, rec = D[op.tab].find(function (x) { return x.id === op.rid; }); if (rec) rec._v = v;
        /* o que foi alterado enquanto este envio estava no ar passa a partir da versão nova */
        fila.forEach(function (x) { if (x !== op && x.tab === op.tab && x.rid === op.rid) x.base = v; });
        return { ok: true };
      });
    }
    if (op.tipo === 'delete') return sb.from(tab).delete().eq('id', op.rid).then(function (r) { return r.error ? { erro: r.error } : { ok: true }; });
    if (op.tipo === 'conta') {
      return sb.from('profiles').update(op.p).eq('id', USER.id).then(function (r1) {
        if (r1.error) return { erro: r1.error };
        return op.w ? sb.from('workspaces').update(op.w).eq('id', P.wid).then(function (r) { return r.error ? { erro: r.error } : null; }) : null;
      }).then(function (x) {
        if (x) return x;
        if (op.pn) return sb.from('pins').upsert(op.pn).then(function (r) { return r.error ? { erro: r.error } : { ok: true }; });
        if (op.pa) return sb.from('pins').delete().eq('id', USER.id).then(function (r) { return r.error ? { erro: r.error } : { ok: true }; });
        return { ok: true };
      });
    }
    if (op.tipo === 'arq-enviar') {
      return Hub.disco.lerArq(op.chave).then(function (b) {
        if (!b) return { ok: true };
        return sb.storage.from('hub-anexos').upload(P.wid + '/' + op.chave, b, { contentType: op.mime || 'application/octet-stream' }).then(function (r) {
          if (r.error && !/already exists|duplicate|409/i.test(String(r.error.message || '') + String(r.error.statusCode || ''))) return { erro: r.error };
          return { ok: true };
        });
      });
    }
    if (op.tipo === 'arq-apagar') return sb.storage.from('hub-anexos').remove([P.wid + '/' + op.chave]).then(function (r) { return r.error ? { erro: r.error } : { ok: true }; });
    return Promise.resolve({ ok: true });
  }
  function registrarConflito(op) {
    return sb.from(T[op.tab]).select('*').eq('id', op.rid).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      var local = D[op.tab].find(function (x) { return x.id === op.rid; }), srv = r.data ? Object.assign(M[op.tab].de(r.data), { _v: r.data.atualizado_em }) : null;
      conflitos.push({ id: Hub.id(), tab: op.tab, rid: op.rid, local: local ? copia(local) : null, servidorApagou: !r.data, t: op.t });
      var i = D[op.tab].findIndex(function (x) { return x.id === op.rid; });
      if (srv) { if (i >= 0) D[op.tab][i] = srv; else D[op.tab].push(srv); } else if (i >= 0) D[op.tab].splice(i, 1);
    });
  }
  function esvaziar() {
    function proximo() {
      if (!fila.length) return Promise.resolve();
      var op = fila[0]; emEnvio = op;
      /* tira da fila exatamente a operação enviada (a fila pode ter mudado durante o envio) */
      var tirar = function () { var i = fila.indexOf(op); if (i >= 0) fila.splice(i, 1); };
      return executar(op).then(function (r) { return r; }, function (e) { return { erro: e }; }).then(function (r) {
        emEnvio = null;
        if (r.ok) { tirar(); persistir(); mudar(); return proximo(); }
        if (r.conflito) return registrarConflito(op).then(function () { tirar(); persistir(); mudar(); return proximo(); });
        var e = r.erro; if (ehRede(e)) throw { rede: true }; if (ehAuth(e)) throw { auth: true };
        op.falhas = (op.falhas || 0) + 1;
        if (op.falhas >= 3) { tirar(); if (!op.tab || !fila.some(function (x) { return x.tab === op.tab && x.rid === op.rid; })) rejeitadas.push({ id: Hub.id(), tab: op.tab || op.tipo, tipo: op.tipo, rid: op.rid || null, t: op.t, codigo: (e && (e.code || e.statusCode)) || '', op: op }); persistir(); mudar(); return proximo(); }
        throw { tentar: true };
      });
    }
    return proximo();
  }

  /* ---------- baixar ---------- */
  function todas(tab) {
    var out = [], passo = 1000;
    function pega(i) { return sb.from(tab).select('*').order('id').range(i, i + passo - 1).then(function (r) { if (r.error) throw r.error; out = out.concat(r.data || []); return (r.data || []).length < passo ? out : pega(i + passo); }); }
    return pega(0);
  }
  function puxarConta() {
    return Promise.all([sb.from('profiles').select('*').eq('id', USER.id).maybeSingle(), sb.from('pins').select('*').eq('id', USER.id).maybeSingle()]).then(function (r) {
      if (r[0].error) throw r[0].error; if (!r[0].data) return false;
      return sb.from('workspaces').select('*').eq('id', r[0].data.wid).maybeSingle().then(function (w) {
        if (w.error || !w.data) throw (w.error || new Error('sem consultório'));
        if (!fila.some(function (x) { return x.tipo === 'conta'; })) { P = r[0].data; W = w.data; PIN = r[1].data || null; }
        return true;
      });
    });
  }
  function puxar() {
    return puxarConta().then(function () {
      return Promise.all(Object.keys(T).map(function (t) { return todas(T[t]).then(function (rows) { return [t, rows]; }); })).then(function (rs) {
        var pend = pendentesDe();  /* calculado só agora: inclui o que foi salvo enquanto baixava */
        rs.forEach(function (x) {
          var t = x[0], mapa = {};
          x[1].forEach(function (r) { var o = M[t].de(r); o._v = r.atualizado_em || null; mapa[o.id] = o; });
          Object.keys(pend).forEach(function (k) {
            if (k.indexOf(t + ':') !== 0) return; var op = pend[k];
            if (op.tipo === 'delete') delete mapa[op.rid]; else { var l = D[t].find(function (y) { return y.id === op.rid; }); if (l) mapa[op.rid] = l; }
          });
          D[t] = Object.keys(mapa).map(function (k) { return mapa[k]; });
        });
      });
    });
  }
  function sincronizar() {
    if (!USER || sincronizando) return Promise.resolve();
    if (!navigator.onLine) { mudar('offline'); return Promise.resolve(); }
    sincronizando = true; mudar('sincronizando');
    var antes = assinatura();
    return esvaziar().then(puxar).then(function () { ultima = new Date().toISOString(); mudar('ok'); }).catch(function (e) {
      if (e && e.auth) mudar('login'); else if (e && e.rede) { mudar('offline'); } else { mudar('erro'); agendarSync(30000); }
    }).then(function () { sincronizando = false; persistir(); mudar(); if (estado === 'ok' && fila.length) agendarSync(600); if (assinatura() !== antes && Hub.estado && Hub.banco === Hub.bancoNuvem && !document.getElementById('modais').innerHTML && !document.getElementById('confirmacoes').innerHTML) { try { Hub.mostrar(); } catch (x) { } } });
  }
  /* A tela só é redesenhada depois de uma sincronização se os dados realmente mudaram (não atrapalha quem está digitando). */
  function assinatura() { return JSON.stringify([D, P, W, conflitos.length]); }
  function agendarSync(ms) { clearTimeout(tmS); tmS = setTimeout(sincronizar, ms); }
  window.addEventListener('online', function () { agendarSync(500); });
  window.addEventListener('offline', function () { if (USER) mudar('offline'); });
  setInterval(function () { if (USER && !document.hidden && (fila.length || Date.now() - (ultima ? Date.parse(ultima) : 0) > 120000)) sincronizar(); }, 30000);

  /* ---------- a interface de dados que o resto do app usa ---------- */
  function removerFilhos(t, id) {
    if (t === 'sessoes') D.planos.filter(function (p) { return p.sessaoId === id; }).forEach(function (p) { removerFilhos('planos', p.id); descartarOps('planos', p.id); D.planos = D.planos.filter(function (x) { return x.id !== p.id; }); });
    if (t === 'planos') { D.anexos.filter(function (a) { return a.planoId === id; }).forEach(function (a) { descartarOps('anexos', a.id); Hub.arquivosNuvem.apagar('prontuario/' + a.id); }); D.anexos = D.anexos.filter(function (a) { return a.planoId !== id; }); }
  }
  Hub.bancoNuvem = {
    ler: function (t) { return (D[t] || []).map(copia); },
    salvar: function (t, o) {
      if (!o.id) o.id = Hub.id();
      var l = D[t], i = l.findIndex(function (x) { return x.id === o.id; }), base = i >= 0 ? (l[i]._v || null) : null, rec = copia(o); rec._v = base;
      if (i < 0) l.push(rec); else l[i] = rec;
      empurrar({ tipo: 'upsert', tab: t, rid: o.id, linha: M[t].para(o), base: base }); return o;
    },
    apagar: function (t, id) {
      var i = D[t].findIndex(function (x) { return x.id === id; }), base = i >= 0 ? (D[t][i]._v || null) : null;
      removerFilhos(t, id); D[t] = D[t].filter(function (x) { return x.id !== id; });
      empurrar({ tipo: 'delete', tab: t, rid: id, base: base });
    },
    gravar: function (t, l) {
      var self = this, antigos = D[t].slice(), ids = {}; l.forEach(function (o) { ids[o.id] = 1; });
      antigos.filter(function (o) { return !ids[o.id]; }).forEach(function (o) { self.apagar(t, o.id); });
      l.forEach(function (o) { var a = antigos.find(function (x) { return x.id === o.id; }); if (!a || JSON.stringify(a) !== JSON.stringify(o)) self.salvar(t, o); });
    },
    apagarPaciente: function (id) {
      D.planos.filter(function (p) { return p.pacienteId === id; }).forEach(function (p) { removerFilhos('planos', p.id); descartarOps('planos', p.id); });
      D.documentos.filter(function (d) { return d.pacienteId === id; }).forEach(function (d) { Hub.arquivosNuvem.apagar('documentos/' + d.id); });
      ['documentos', 'sessoes', 'pagamentos', 'planos'].forEach(function (t) { D[t].filter(function (x) { return x.pacienteId === id; }).forEach(function (x) { descartarOps(t, x.id); }); D[t] = D[t].filter(function (x) { return x.pacienteId !== id; }); });
      this.apagar('pacientes', id);
    },
    conta: function () {
      if (!P || !W) return null;
      return { nome: P.nome, email: P.email, papel: P.papel, wid: P.wid, consultorio: W.nome, tipo: W.tipo, cor: W.cor, tema: P.tema, crp: W.crp || '', doc: W.doc || '', valorPadrao: W.valor_padrao == null ? '' : String(W.valor_padrao), logo: W.logo || '', foto: P.foto || '', politica: W.politica || '', pin: PIN ? { sal: PIN.sal, hash: PIN.hash } : null };
    },
    salvarConta: function (c) {
      P = Object.assign({}, P, { nome: c.nome, foto: nul(c.foto), tema: c.tema || 'auto' });
      var op = { tipo: 'conta', p: { nome: P.nome, foto: P.foto, tema: P.tema } };
      if (P.papel === 'psicologa') { W = Object.assign({}, W, { nome: c.consultorio, tipo: c.tipo, cor: c.cor, crp: nul(c.crp), doc: nul(c.doc), valor_padrao: num(c.valorPadrao), logo: nul(c.logo), politica: nul(c.politica) }); op.w = { nome: W.nome, tipo: W.tipo, cor: W.cor, crp: W.crp, doc: W.doc, valor_padrao: W.valor_padrao, logo: W.logo, politica: W.politica }; }
      if (c.pin && (!PIN || PIN.hash !== c.pin.hash)) { PIN = { id: P.id, sal: c.pin.sal, hash: c.pin.hash }; op.pn = PIN; } else if (!c.pin && PIN) { PIN = null; op.pa = true; }
      empurrar(op);
    },
    tudo: function (completo) {
      var o = { conta: Object.assign({}, this.conta()) }; delete o.conta.pin; delete o.conta.wid;
      ['pacientes', 'sessoes', 'pagamentos', 'documentos'].concat(completo ? ['planos', 'historico', 'anexos'] : []).forEach(function (t) { o[t] = Hub.banco.ler(t).map(function (r) { delete r._v; return r; }); }); return o;
    },
    tabelas: Object.keys(T),
    limpar: function () { var self = this; D.pacientes.slice().forEach(function (p) { self.apagarPaciente(p.id); }); },
    aguardar: function () {
      if (!fila.length || !navigator.onLine) return Promise.resolve();
      clearTimeout(tmS); sincronizar();
      return new Promise(function (ok) { var t0 = Date.now(); (function ver() { if (!fila.length || Date.now() - t0 > 8000 || estado === 'offline' || estado === 'erro' || estado === 'login') return ok(); setTimeout(ver, 120); })(); });
    },
    /* ---------- abrir ---------- */
    lerSnapshot: function (id) { return Hub.disco.ler('u:' + id + ':snap').catch(function () { return null; }); },
    abrirLocal: function (s) {
      USER = s.user; P = s.P; W = s.W; PIN = s.PIN || null; fila = s.fila || []; conflitos = s.conflitos || []; rejeitadas = s.rejeitadas || []; ultima = s.ultima || null;
      Object.keys(T).forEach(function (t) { D[t] = (s.D && s.D[t]) || []; }); mudar(navigator.onLine ? 'parado' : 'offline'); return true;
    },
    carregar: function () {
      return sb.auth.getUser().then(function (r) {
        var u = r.data && r.data.user; if (!u) throw new Error('sem sessão');
        return Hub.bancoNuvem.lerSnapshot(u.id).then(function (snap) {
          if (snap && snap.P && snap.W) { Hub.bancoNuvem.abrirLocal(snap); return true; }
          USER = { id: u.id, email: u.email || '' };
          return puxar().then(function () { return P ? true : false; }).then(function (ok) { if (ok) { ultima = new Date().toISOString(); persistirJa(); Hub.disco.gravar('ultimo', USER); } else USER = null; return ok; });
        });
      });
    },
    sincronizar: sincronizar,
    estadoSinc: function () { return { estado: estado, pendentes: fila.length, conflitos: conflitos.length, rejeitadas: rejeitadas.length, ultima: ultima, online: navigator.onLine, conflitosLista: conflitos.slice(), rejeitadasLista: rejeitadas.slice() }; },
    aoMudarSinc: function (f) { ouvintes.push(f); },
    resolverConflito: function (id, manter) {
      var i = conflitos.findIndex(function (c) { return c.id === id; }); if (i < 0) return; var c = conflitos.splice(i, 1)[0];
      if (manter === 'minha' && c.local) {
        var j = D[c.tab].findIndex(function (x) { return x.id === c.rid; }), base = j >= 0 ? (D[c.tab][j]._v || null) : null, rec = copia(c.local); rec._v = base;
        if (j >= 0) D[c.tab][j] = rec; else D[c.tab].push(rec);
        empurrar({ tipo: 'upsert', tab: c.tab, rid: c.rid, linha: M[c.tab].para(rec), base: base });
      }
      persistir(); mudar();
    },
    descartarRejeitada: function (id) { rejeitadas = rejeitadas.filter(function (x) { return x.id !== id; }); persistir(); mudar(); agendarSync(300); },
    reenviarRejeitadas: function () {
      rejeitadas = rejeitadas.filter(function (x) { if (!x.op) return true; x.op.falhas = 0; fila.push(x.op); return false; });
      persistir(); mudar();
    },
    esquecerDados: function () { return Hub.disco.limpar(); },
    /* ---------- só online ---------- */
    equipe: function () { return Promise.all([sb.from('profiles').select('id,nome,email,papel').order('criado_em'), sb.from('convites').select('id,email').order('criado_em')]).then(function (r) { return { membros: r[0].data || [], convites: r[1].data || [] }; }); },
    convidar: function (email) { return sb.from('convites').insert({ email: email }); },
    removerConvite: function (id) { return sb.from('convites').delete().eq('id', id); },
    removerMembro: function (id) { return sb.from('profiles').delete().eq('id', id); },
    atividades: function () {
      return Promise.all([sb.from('auditoria').select('*').order('quando', { ascending: false }).range(0, 99), sb.from('historico_acessos').select('*').order('quando', { ascending: false }).range(0, 49), sb.from('profiles').select('id,nome,email')]).then(function (r) {
        var nomes = {}; (r[2].data || []).forEach(function (p) { nomes[p.id] = p.nome || p.email; }); var q = function (u) { return nomes[u] || '—'; };
        return { acoes: (r[0].data || []).map(function (a) { return { tabela: a.tabela, acao: a.acao, quando: a.quando, quem: q(a.usuario) }; }), acessos: (r[1].data || []).map(function (a) { return { acao: a.acao, quando: a.quando, quem: q(a.usuario) }; }) };
      });
    },
    assinar: function () {
      if (canal || !P) return; canal = sb.channel('hub-' + P.wid);
      ['pacientes', 'sessoes', 'pagamentos'].forEach(function (tab) { canal.on('postgres_changes', { event: '*', schema: 'public', table: tab, filter: 'wid=eq.' + P.wid }, function () { agendarSync(800); }); });
      canal.subscribe();
    },
    caminhos: function () { return D.anexos.map(function (a) { return P.wid + '/prontuario/' + a.id; }).concat(D.documentos.map(function (d) { return P.wid + '/documentos/' + d.id; })); }
  };
  Hub.arquivosNuvem = {
    salvar: function (chaveArq, blob) { return Hub.disco.gravarArq(chaveArq, blob).then(function () { empurrar({ tipo: 'arq-enviar', chave: chaveArq, mime: blob.type || 'application/octet-stream' }); }); },
    obter: function (chaveArq) {
      return Hub.disco.lerArq(chaveArq).then(function (b) {
        if (b) return b; if (!navigator.onLine) return null;
        return sb.storage.from('hub-anexos').download(P.wid + '/' + chaveArq).then(function (r) { if (r.error || !r.data) return null; Hub.disco.gravarArq(chaveArq, r.data); return r.data; });
      });
    },
    apagar: function (chaveArq) { Hub.disco.apagarArq(chaveArq); empurrar({ tipo: 'arq-apagar', chave: chaveArq }); return Promise.resolve(); },
    limpar: function () { return Promise.resolve(); }
  };
  Hub.sessaoGuardada = function () {
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.+-auth-token$/.test(k)) { var j = JSON.parse(localStorage.getItem(k)); if (j && j.user && j.user.id) return { id: j.user.id, email: j.user.email }; } } } catch (e) { }
    return null;
  };
})();
