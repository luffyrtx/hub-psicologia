/* Regras de senha ao criar a conta ou trocar a senha, com confirmação. */
(function () {
  var REGRAS = [['Mínimo 8 caracteres', /.{8,}/], ['Letra maiúscula', /\p{Lu}/u], ['Letra minúscula', /\p{Ll}/u], ['Número', /\d/], ['Símbolo especial', /[^\p{L}\d\s]/u]];
  var tela = document.getElementById('entrada'); if (!tela) return;
  function nova() { var s = document.getElementById('ac-senha'); return s && s.autocomplete === 'new-password' ? s : null; }
  function conferir() {
    var s = nova(), lista = document.getElementById('senha-regras'), c = document.getElementById('ac-senha2'); if (!s || !lista || !c) return false;
    var tudo = true;
    REGRAS.forEach(function (r, i) { var ok = r[1].test(s.value); tudo = tudo && ok; var li = lista.children[i]; li.classList.toggle('ok', ok); li.firstChild.textContent = ok ? '✓' : '○'; });
    var igual = !!c.value && c.value === s.value, aviso = document.getElementById('senha-igual');
    aviso.textContent = !c.value ? '' : igual ? '✓ As senhas são iguais' : 'As senhas ainda não são iguais';
    aviso.className = igual ? 'ok' : '';
    return tudo && igual;
  }
  function montar() {
    var s = nova(); if (!s || document.getElementById('senha-regras')) return;
    var rotulo = s.closest('label'); if (!rotulo) return;
    rotulo.insertAdjacentHTML('afterend', '<ul id="senha-regras" aria-live="polite">' + REGRAS.map(function (r) { return '<li><span>○</span> ' + r[0] + '</li>'; }).join('') +
      '</ul><label>Confirmar senha<input id="ac-senha2" type="password" autocomplete="new-password" placeholder="Repita a senha" maxlength="72"></label><small id="senha-igual" aria-live="polite"></small>');
    /* o botão de mostrar a senha vale para os dois campos */
    new MutationObserver(function () { var c = document.getElementById('ac-senha2'); if (c) c.type = s.type; }).observe(s, { attributes: true, attributeFilter: ['type'] });
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'ac-senha' || e.target.id === 'ac-senha2') conferir(); });
  /* barra o envio antes do restante do app se a senha não cumprir as regras */
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'f-acesso' || !nova() || conferir()) return;
    e.preventDefault(); e.stopPropagation();
    var erro = document.getElementById('ac-erro');
    if (erro) { erro.textContent = 'Complete as regras da senha e repita a mesma senha.'; erro.hidden = false; erro.scrollIntoView({ block: 'center' }); }
  }, true);
  new MutationObserver(montar).observe(tela, { childList: true, subtree: true });
  montar();
})();
