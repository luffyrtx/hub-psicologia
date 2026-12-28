/* Botão de ajuda arrastável e botões (i) de explicação nos campos. */
(function () {
  var arr = null, moveu = false;
  function limites(b) {
    var t = document.querySelector('.top'), n = document.querySelector('.bottom'), H = window.innerHeight;
    var min = 8, max = H - b.offsetHeight - 12;
    if (t && t.getBoundingClientRect().height) min = Math.max(min, t.getBoundingClientRect().bottom + 8);
    if (n && n.getBoundingClientRect().height) max = Math.min(max, n.getBoundingClientRect().top - b.offsetHeight - 8);
    return [min, Math.max(min, max)];
  }
  function posicionar(b) {
    var p; try { p = JSON.parse(localStorage.getItem('hub_ajuda_pos')); } catch (e) {}
    if (!p || !b.offsetHeight) return;
    var l = limites(b);
    b.style.top = Math.min(l[1], Math.max(l[0], p.y * window.innerHeight)) + 'px';
    b.style.bottom = 'auto';
    b.style.left = p.lado === 'e' ? '12px' : 'auto';
    b.style.right = p.lado === 'e' ? 'auto' : '12px';
  }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('#ajuda-btn'); if (!b) return;
    var r = b.getBoundingClientRect(); moveu = false;
    arr = { b: b, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top };
    b.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove', function (e) {
    if (!arr) return;
    if (!moveu && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 8) return;
    moveu = true; var b = arr.b, l = limites(b); b.classList.add('arrastando');
    b.style.right = b.style.bottom = 'auto';
    b.style.left = Math.min(window.innerWidth - b.offsetWidth - 4, Math.max(4, e.clientX - arr.dx)) + 'px';
    b.style.top = Math.min(l[1], Math.max(l[0], e.clientY - arr.dy)) + 'px';
  });
  function soltar() {
    if (!arr) return; var b = arr.b; arr = null; b.classList.remove('arrastando');
    if (!moveu) return;
    var r = b.getBoundingClientRect();
    localStorage.setItem('hub_ajuda_pos', JSON.stringify({ lado: r.left + r.width / 2 < window.innerWidth / 2 ? 'e' : 'd', y: r.top / window.innerHeight }));
    posicionar(b);
  }
  document.addEventListener('pointerup', soltar);
  document.addEventListener('pointercancel', soltar);
  /* depois de arrastar, não abrir a ajuda */
  window.addEventListener('click', function (e) { if (moveu && e.target.closest('#ajuda-btn')) { e.stopPropagation(); e.preventDefault(); } moveu = false; }, true);
  window.addEventListener('resize', function () { var b = document.getElementById('ajuda-btn'); if (b) posicionar(b); });

  var DICAS = {
    'p-nome': 'Nome completo do paciente.', 'p-contato': 'Telefone ou e-mail para falar com o paciente.', 'p-nasc': 'Data de nascimento. Usada no aviso de aniversário.',
    'p-resp': 'Preencha só se o paciente for menor de idade.', 'p-status': 'Ativo está em atendimento, Em pausa parou por um tempo e Alta encerrou.',
    'p-valor': 'Quanto custa cada sessão.', 'p-forma': 'Como o paciente costuma pagar.', 'p-contr': 'Quantas sessões o pacote inclui. Deixe vazio se não houver pacote.',
    'p-obs': 'Só dados de cadastro. O conteúdo das sessões vai no prontuário.', 's-paciente': 'Quem será atendido.', 's-data': 'Dia da sessão.', 's-hora': 'Horário de início.',
    's-min': 'Tempo de duração da sessão.', 's-status': 'Se a sessão está agendada, foi realizada ou teve falta.', 's-modo': 'Presencial ou por vídeo.',
    's-link': 'Endereço da sala de vídeo. É opcional.', 's-repetir': 'Cria as próximas sessões automaticamente.', 's-vezes': 'Total de sessões que serão criadas.',
    'g-paciente': 'De quem é o pagamento.', 'g-valor': 'Valor da cobrança.', 'g-data': 'Dia em que foi pago ou o vencimento.', 'g-forma': 'Pix, dinheiro, cartão ou transferência.',
    'g-pago': 'Se já foi pago, está pendente ou foi pago em parte.', 'g-recebido': 'Quanto entrou agora.', 'g-venc': 'Quando o restante deve ser pago.',
    'g-desc': 'Anotação para identificar a cobrança.', 'g-recibo': 'Marque se o recibo já foi emitido.', 'pr-valor': 'Quanto entrou agora.', 'pr-forma': 'Como foi recebido.',
    'pr-venc': 'Quando o restante deve ser pago.', 'pu-ant': 'Quanto tempo antes da sessão o aviso chega.', 'pu-res': 'Aviso diário com o resumo do dia.'
  };
  function marcar() {
    var b = document.getElementById('ajuda-btn');
    if (b && !b.dataset.pos && b.offsetHeight) { b.dataset.pos = '1'; posicionar(b); }
    document.querySelectorAll('label input[id],label select[id],label textarea[id]').forEach(function (c) {
      var l = c.closest('label'); if (!DICAS[c.id] || l.querySelector('.info-b')) return;
      var i = document.createElement('button'); i.type = 'button'; i.className = 'info-b'; i.textContent = 'i';
      i.setAttribute('aria-label', 'O que preencher aqui'); i.setAttribute('aria-expanded', 'false');
      var t = document.createElement('small'); t.className = 'info-t'; t.textContent = DICAS[c.id]; t.hidden = true;
      i.onclick = function (e) { e.preventDefault(); e.stopPropagation(); t.hidden = !t.hidden; i.setAttribute('aria-expanded', String(!t.hidden)); };
      l.classList.add('com-info'); l.appendChild(i); l.appendChild(t);
    });
  }
  new MutationObserver(marcar).observe(document.documentElement, { childList: true, subtree: true });
  marcar();
})();
