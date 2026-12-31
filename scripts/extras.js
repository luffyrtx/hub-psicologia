/* Mensagem de lembrete, lembrete programado, PDF do atendimento e tela de Atualizações. */
(function () {
  var PADRAO = 'Olá, {nome}! Passando para lembrar da nossa sessão {data} às {hora}. {link}';
  var ls = function (k, v) { if (v === undefined) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } } localStorage.setItem(k, JSON.stringify(v)); };
  var ler = function (t, id) { return Hub.banco.ler(t).find(function (x) { return x.id === id; }); };
  Hub.zap = function (p, s) {
    var d = String(p && p.contato || '').replace(/\D/g, ''); if (d.length < 10 || d.length > 13) return '';
    var v = { nome: p.nome.split(' ')[0], data: s.data === Hub.hoje() ? 'hoje' : 'dia ' + Hub.dataCurta(s.data), hora: s.hora, link: s.modalidade === 'online' && s.link ? 'Link: ' + s.link : '' };
    var t = (ls('hub_msg').texto || PADRAO).replace(/\{(nome|data|hora|link)\}/g, function (m, k) { return v[k]; });
    if (v.link && t.indexOf(s.link) < 0) t += ' ' + v.link;
    return 'https://wa.me/' + (d.length <= 11 ? '55' + d : d) + '?text=' + encodeURIComponent(t.trim());
  };
  function el(tag, pai, texto) { var e = document.createElement(tag); if (texto) e.textContent = texto; if (pai) pai.appendChild(e); return e; }
  function painel(titulo) {
    var f = el('div', document.body); f.id = 'nov'; var c = el('div', f); el('h2', c, titulo);
    var x = el('button', c, 'Fechar'); x.type = 'button'; x.onclick = function () { f.remove(); };
    return el('div', c);
  }
  function linkZap(pai, s, texto) {
    var u = Hub.zap(ler('pacientes', s.pacienteId), s);
    if (!u) return el('p', pai, 'Cadastre o telefone do paciente para enviar o lembrete.');
    var a = el('a', pai, texto); a.className = 'ex-b'; a.href = u; a.target = '_blank'; a.rel = 'noopener';
  }
  function atendimento(id) {
    var s = ler('sessoes', id); if (!s) return;
    var p = ler('pacientes', s.pacienteId) || { nome: '' }, c = painel('Lembrete e documentos'); el('p', c, p.nome);
    var l = el('label', c, 'Lembrar em'), q = el('input', l); q.type = 'datetime-local'; q.value = (ls('hub_prog')[id] || {}).quando || '';
    q.onchange = function () { var a = ls('hub_prog'); if (q.value) a[id] = { quando: q.value }; else delete a[id]; ls('hub_prog', a); Hub.aviso(q.value ? 'Lembrete programado.' : 'Lembrete removido.'); };
    el('small', c, 'No horário, com o app aberto neste aparelho, aparece o botão para você enviar.');
    linkZap(c, s, 'Enviar lembrete agora');
    el('h3', c, 'Documentos');
    var lista = el('div', c), novo = el('input', el('label', c, 'Anexar PDF a este atendimento')); novo.type = 'file'; novo.accept = 'application/pdf';
    function desenhar() {
      lista.textContent = ''; var meus = ls('hub_docs_sessao');
      Hub.banco.ler('documentos').filter(function (d) { return d.pacienteId === s.pacienteId; }).forEach(function (d) {
        var b = el('button', lista, (meus[d.id] === id ? 'Enviar (deste atendimento): ' : 'Enviar: ') + d.nome); b.type = 'button'; b.disabled = true;
        Hub.arquivos.obter('documentos/' + d.id).then(function (blob) {
          if (!blob) { b.textContent = 'Indisponível sem internet: ' + d.nome; return; }
          var arq = new File([blob], d.nome, { type: d.tipo || blob.type }); b.disabled = false;
          b.onclick = function () {
            if (navigator.canShare && navigator.canShare({ files: [arq] })) navigator.share({ files: [arq] }).catch(function () { });
            else { Hub.baixarBlob(blob, d.nome); Hub.aviso('Arquivo baixado. Anexe na conversa do paciente.'); }
          };
        });
      });
    }
    novo.onchange = function () {
      var a = novo.files[0]; if (!a) return;
      if (a.type !== 'application/pdf' || a.size > 10485760) return Hub.aviso('Escolha um PDF de até 10 MB.');
      var doc = crypto.randomUUID();
      Hub.arquivos.salvar('documentos/' + doc, a).then(function () {
        Hub.banco.salvar('documentos', { id: doc, pacienteId: s.pacienteId, categoria: 'outro', nome: a.name.slice(0, 120), tipo: a.type, tamanho: a.size });
        var m = ls('hub_docs_sessao'); m[doc] = id; ls('hub_docs_sessao', m); novo.value = ''; desenhar();
      }).catch(function () { Hub.aviso('Não foi possível anexar.'); });
    };
    desenhar();
  }
  function conferir() {
    if (!window.Hub || !Hub.banco || document.getElementById('nov')) return;
    var a = ls('hub_prog');
    Object.keys(a).some(function (id) {
      if (a[id].feito === a[id].quando || new Date(a[id].quando) > new Date()) return false;
      var s; try { s = ler('sessoes', id); } catch (e) { } if (!s || s.status !== 'agendada') return false;
      a[id].feito = a[id].quando; ls('hub_prog', a);
      var c = painel('Hora de enviar o lembrete'); el('p', c, (ler('pacientes', s.pacienteId) || {}).nome + ' • ' + Hub.dataCurta(s.data) + ' ' + s.hora); linkZap(c, s, 'Enviar agora');
      return true;
    });
  }
  setInterval(conferir, 30000);
<<<<<<< HEAD
  function botao(pai, id, texto, acao) { var b = el('button', pai, texto); b.type = 'button'; b.id = id; b.className = 'ex-b'; b.onclick = acao; return b; }
  function montar() {
    var pe = document.querySelector('#mais-pop .mm-pe');
    if (pe && !document.getElementById('ex-atual')) botao(pe, 'ex-atual', 'Atualizações', function () { document.getElementById('mais-pop').hidden = true; window.HubAtualizacoes(); });
=======
  function atualizacoes() {
    var c = painel('Atualizações'), st = el('p', c, 'Carregando...'), b = el('button', c, 'Verificar agora'), h = el('div', c);
    var pegar = function (q) { return fetch('version.json' + q, { cache: 'no-store' }).then(function (r) { return r.json(); }); };
    pegar('').then(function (v) {
      st.textContent = 'Versão instalada: ' + v.versao;
      v.historico.forEach(function (x) { el('h3', h, x.data); var u = el('ul', h); x.itens.forEach(function (i) { el('li', u, i.tipo + ': ' + i.texto); }); });
      b.onclick = function () {
        if (window.hubDesktop) { st.textContent = 'No computador, use o menu Ajuda → Procurar atualização.'; return; }
        pegar('?' + Date.now()).then(function (n) {
          if (n.versao <= v.versao) { st.textContent = 'Seu sistema está atualizado.'; return; }
          b.closest('#nov').remove(); document.dispatchEvent(new Event('visibilitychange'));
        }).catch(function () { st.textContent = 'Sem internet para verificar.'; });
      };
    });
  }
  function botao(pai, id, texto, acao) { var b = el('button', pai, texto); b.type = 'button'; b.id = id; b.className = 'ex-b'; b.onclick = acao; return b; }
  function montar() {
    var pe = document.querySelector('#mais-pop .mm-pe');
    if (pe && !document.getElementById('ex-atual')) botao(pe, 'ex-atual', 'Atualizações', atualizacoes);
>>>>>>> cd876dcc3627c97b7df2ea1d083361c101bbc3f0
    document.querySelectorAll('[data-acao="abrir-plano"][data-id]').forEach(function (p) {
      if (p.parentNode.querySelector('.ex-doc[data-s="' + p.dataset.id + '"]')) return;
      var b = botao(p.parentNode, '', 'Lembrete e PDF', function () { atendimento(p.dataset.id); }); b.classList.add('ex-doc'); b.dataset.s = p.dataset.id;
    });
    var m = document.getElementById('conteudo');
    if (m && window.Hub && Hub.estado && Hub.estado.aba === 'ajustes' && !document.getElementById('ex-msg')) {
      var d = el('div', m); d.id = 'ex-msg';
<<<<<<< HEAD
      var campos = [['nome', '[Nome]', '+ Nome', 'Maria'], ['data', '[Data]', '+ Data', 'dia 05/01'], ['hora', '[Hora]', '+ Hora', '14:00'], ['link', '[Link]', '+ Link da sessão', 'Link: https://meet.google.com/abc-defg-hij']];
      var trocar = function (texto, de, para) { campos.forEach(function (c) { texto = texto.split(de(c)).join(para(c)); }); return texto; };
      var t = el('textarea', el('label', d, 'Mensagem de lembrete ao paciente')); t.rows = 5; t.maxLength = 500;
      t.value = trocar(ls('hub_msg').texto || PADRAO, function (c) { return '{' + c[0] + '}'; }, function (c) { return c[1]; });
      el('small', d, 'Toque para colocar na mensagem:');
      var fila = el('div', d), previa;
      var ver = function () { previa.textContent = trocar(t.value, function (c) { return c[1]; }, function (c) { return c[3]; }); };
      campos.forEach(function (c) {
        botao(fila, '', c[2], function () { t.setRangeText(c[1], t.selectionStart, t.selectionEnd, 'end'); t.focus(); ver(); });
      });
      el('small', d, 'O paciente vai receber assim (exemplo):');
      previa = el('p', d); previa.className = 'ex-previa'; t.oninput = ver; ver();
      botao(d, 'ex-salvar', 'Salvar mensagem', function () {
        ls('hub_msg', { texto: trocar(t.value.trim(), function (c) { return c[1]; }, function (c) { return '{' + c[0] + '}'; }) }); Hub.aviso('Mensagem salva.');
      });
=======
      var t = el('textarea', el('label', d, 'Mensagem de lembrete ao paciente')); t.rows = 4; t.maxLength = 500; t.value = ls('hub_msg').texto || PADRAO;
      el('small', d, 'Use {nome}, {data}, {hora} e {link}.');
      botao(d, 'ex-salvar', 'Salvar mensagem', function () { ls('hub_msg', { texto: t.value.trim() }); Hub.aviso('Mensagem salva.'); });
>>>>>>> cd876dcc3627c97b7df2ea1d083361c101bbc3f0
    }
  }
  new MutationObserver(montar).observe(document.body, { childList: true, subtree: true });
  montar();
})();
