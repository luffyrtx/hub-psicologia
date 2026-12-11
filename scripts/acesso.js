/* Modo online: entrar, criar conta, recuperar senha, 2FA, sair, saída por inatividade e excluir conta. */
(function () {
  if (!Hub.nuvemAtiva) return;
  var sb = Hub.sb, eMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function erro(m) { var e = document.getElementById('ac-erro'); if (e) { e.textContent = m || ''; e.hidden = !m; } }
  function trava() { var t = JSON.parse(localStorage.getItem('hub_tent') || '{}'); return t.ate > Date.now() ? Math.ceil((t.ate - Date.now()) / 1000) : 0; }
  function falhou() { var t = JSON.parse(localStorage.getItem('hub_tent') || '{}'); t.n = (t.n || 0) + 1; if (t.n >= 5) { t.ate = Date.now() + 60000; t.n = 0; } localStorage.setItem('hub_tent', JSON.stringify(t)); }
  var senhaCampo = function (id, auto) { return '<div class="senha-box"><input id="' + id + '" type="password" required autocomplete="' + auto + '" maxlength="72"><button type="button" class="ver" data-acao="ver-senha" aria-label="Mostrar ou esconder a senha">' + Hub.ic('eye') + '</button></div>'; };
  var msg = function () { var m = sessionStorage.getItem('hub_msg'); sessionStorage.removeItem('hub_msg'); return m ? '<p class="aviso-ac">' + Hub.esc(m) + '</p>' : ''; };
  Hub.telaAcesso = function (modo) {
    var h = '', e;
    if (modo === 'entrar') h = '<form id="f-acesso" class="form-in"><h2>Entrar</h2><p class="sub">Use seu e-mail e senha para acessar.</p>' + msg() + '<p class="erro" id="ac-erro" role="alert" hidden></p><label>E-mail<input id="ac-email" type="email" required autocomplete="email" maxlength="160"></label><label>Senha' + senhaCampo('ac-senha', 'current-password') + '</label><button class="btn primary block grande" id="ac-ok">Entrar</button><div class="links"><button type="button" class="link" data-acao="ir-acesso" data-m="criar">Criar conta</button><button type="button" class="link" data-acao="ir-acesso" data-m="esqueci">Esqueci a senha</button></div></form>';
    else if (modo === 'criar') h = '<form id="f-acesso" class="form-in"><h2>Criar conta</h2><p class="sub">Para psicóloga autônoma. Se você é secretária, use o e-mail que a psicóloga convidou.</p><p class="erro" id="ac-erro" role="alert" hidden></p>' +
      '<label>Seu nome<input id="ac-nome" required maxlength="80" autocomplete="name"></label><label>Nome do consultório (ou o seu nome)<input id="ac-consultorio" maxlength="120"></label>' +
      '<div class="grid2"><label>Você atende como<select id="ac-tipo">' + Hub.opt('pf', 'Pessoa física') + Hub.opt('cnpj', 'Empresa (CNPJ)') + '</select></label><label>E-mail<input id="ac-email" type="email" required autocomplete="email" maxlength="160"></label></div>' +
      '<label>Senha (mínimo 8 caracteres)' + senhaCampo('ac-senha', 'new-password') + '</label><label>Cor do seu espaço</label><div class="cores">' + Hub.amostras('#D6336C') + '</div>' +
      '<label class="aceite"><input type="checkbox" id="ac-aceite"><span>Li e aceito os <button type="button" class="link" data-acao="termos">termos de uso e a política de privacidade</button></span></label><button class="btn primary block grande" id="ac-ok">Criar conta</button><div class="links"><button type="button" class="link" data-acao="ir-acesso" data-m="entrar">Já tenho conta</button></div></form>';
    else if (modo === 'esqueci') h = '<form id="f-acesso" class="form-in"><h2>Recuperar senha</h2><p class="sub">Digite seu e-mail e enviaremos um link para criar uma senha nova.</p><p class="erro" id="ac-erro" role="alert" hidden></p><label>E-mail<input id="ac-email" type="email" required autocomplete="email" maxlength="160"></label><button class="btn primary block grande" id="ac-ok">Enviar link</button><div class="links"><button type="button" class="link" data-acao="ir-acesso" data-m="entrar">Voltar</button></div></form>';
    else if (modo === 'nova-senha') h = '<form id="f-acesso" class="form-in"><h2>Nova senha</h2><p class="sub">Escolha uma senha com pelo menos 8 caracteres.</p><p class="erro" id="ac-erro" role="alert" hidden></p><label>Nova senha' + senhaCampo('ac-senha', 'new-password') + '</label><button class="btn primary block grande" id="ac-ok">Salvar senha</button></form>';
    else if (modo === 'confirmar') h = '<div class="form-in"><h2>Confirme seu e-mail</h2><p class="sub">Enviamos um link de confirmação para o seu e-mail. Abra o link e depois volte aqui para entrar.</p><div class="links"><button type="button" class="link" data-acao="ir-acesso" data-m="entrar">Ir para o login</button></div></div>';
    else if (modo === 'mfa') h = '<form id="f-acesso" class="form-in"><h2>Verificação em duas etapas</h2><p class="sub">Digite o código de 6 números do seu aplicativo autenticador.</p><p class="erro" id="ac-erro" role="alert" hidden></p><label>Código<input id="ac-codigo" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"></label><button class="btn primary block grande" id="ac-ok">Confirmar</button><div class="links"><button type="button" class="link" data-acao="sair">Cancelar</button></div></form>';
    e = Hub.layoutEntrada(h);
    var f = document.getElementById('f-acesso'); if (f) { f.addEventListener('submit', function (ev) { ev.preventDefault(); enviar(modo, ev.target); }); var p = f.querySelector('input'); if (p) p.focus(); }
  };
  function enviar(modo, f) {
    erro(''); var v = function (id) { var x = document.getElementById(id); return x ? x.value.trim() : ''; }, email = v('ac-email').toLowerCase(), senha = (document.getElementById('ac-senha') || {}).value || '';
    if (modo === 'entrar') {
      var s = trava(); if (s) { erro('Muitas tentativas. Aguarde ' + s + ' segundos.'); return; }
      if (!eMail.test(email) || !senha) { erro('Digite o e-mail e a senha.'); return; }
      Hub.carregando(true, 'Entrando…');
      sb.auth.signInWithPassword({ email: email, password: senha }).then(function (r) {
        if (r.error) { Hub.carregando(false); falhou(); erro(/not confirmed/i.test(r.error.message) ? 'Confirme seu e-mail antes de entrar.' : 'E-mail ou senha incorretos.'); return; }
        localStorage.removeItem('hub_tent'); depoisDoLogin();
      }, function () { Hub.carregando(false); erro('Sem conexão. Tente de novo.'); });
    } else if (modo === 'criar') {
      if (!v('ac-nome')) { erro('Escreva seu nome.'); return; } if (!eMail.test(email)) { erro('Digite um e-mail válido.'); return; }
      if (senha.length < 8) { erro('A senha precisa ter pelo menos 8 caracteres.'); return; } if (!document.getElementById('ac-aceite').checked) { erro('Para criar a conta, aceite os termos e a política de privacidade.'); return; }
      Hub.carregando(true, 'Criando sua conta…');
      sb.auth.signUp({ email: email, password: senha, options: { emailRedirectTo: location.origin + location.pathname, data: { nome: v('ac-nome'), consultorio: v('ac-consultorio') || v('ac-nome'), tipo: v('ac-tipo'), cor: f.cor.value, aceite: true } } }).then(function (r) {
        if (r.error) { Hub.carregando(false); erro(/registered|already/i.test(r.error.message) ? 'Este e-mail já tem conta. Entre ou recupere a senha.' : 'Não foi possível criar a conta. Confira os dados e tente de novo.'); return; }
        if (r.data && r.data.session) abrirSessao(); else { Hub.carregando(false); Hub.telaAcesso('confirmar'); }
      }, function () { Hub.carregando(false); erro('Sem conexão. Tente de novo.'); });
    } else if (modo === 'esqueci') {
      if (!eMail.test(email)) { erro('Digite um e-mail válido.'); return; }
      Hub.carregando(true, 'Enviando…');
      sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }).then(function () { Hub.carregando(false); sessionStorage.setItem('hub_msg', 'Se esse e-mail tiver conta, o link de recuperação foi enviado.'); Hub.telaAcesso('entrar'); }, function () { Hub.carregando(false); erro('Sem conexão. Tente de novo.'); });
    } else if (modo === 'nova-senha') {
      if (senha.length < 8) { erro('A senha precisa ter pelo menos 8 caracteres.'); return; }
      Hub.carregando(true, 'Salvando…');
      sb.auth.updateUser({ password: senha }).then(function (r) { if (r.error) { Hub.carregando(false); erro('Não foi possível salvar. O link pode ter vencido: peça outro.'); return; } history.replaceState(null, '', location.pathname); abrirSessao(); });
    } else if (modo === 'mfa') {
      Hub.carregando(true, 'Verificando…');
      sb.auth.mfa.listFactors().then(function (l) { var fa = l.data && l.data.totp && l.data.totp[0]; if (!fa) throw new Error('sem fator'); return sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code: v('ac-codigo') }); })
        .then(function (r) { if (r.error) { Hub.carregando(false); erro('Código incorreto.'); return; } abrirSessao(); }, function () { Hub.carregando(false); erro('Não foi possível verificar o código.'); });
    }
  }
  function depoisDoLogin() {
    sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function (r) {
      var a = r.data; if (a && a.nextLevel === 'aal2' && a.currentLevel !== 'aal2') { Hub.carregando(false); Hub.telaAcesso('mfa'); } else abrirSessao();
    }, abrirSessao);
  }
  function abrirSessao() {
    Hub.carregando(true, 'Carregando seus dados…');
    Hub.bancoNuvem.carregar().then(function (ok) {
      if (!ok) { sessionStorage.setItem('hub_msg', 'Sua conta ainda não está ligada a um consultório. Peça um novo convite.'); return sb.auth.signOut().then(function () { location.reload(); }); }
      Hub.banco = Hub.bancoNuvem; Hub.arquivos = Hub.arquivosNuvem; Hub.bancoNuvem.assinar();
      document.getElementById('entrada').hidden = true; Hub.entrar(); ocioso(); Hub.carregando(false); Hub.aviso('Bem-vinda!'); Hub.bancoNuvem.sincronizar();
    }, function () { Hub.carregando(false); Hub.telaAcesso('entrar'); erro('Não foi possível carregar seus dados. Tente de novo.'); });
  }
  function ocioso() {
    if (Hub.desktop) return; /* no programa do Windows quem protege é a conta do Windows */
    var ult = Date.now(); ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (e) { document.addEventListener(e, function () { ult = Date.now(); }, { passive: true }); });
    setInterval(function () { var min = +localStorage.getItem('hub_ocioso') || 30; if (navigator.onLine && Date.now() - ult > min * 60000) { sessionStorage.setItem('hub_msg', 'Você saiu automaticamente por inatividade.'); sb.auth.signOut().then(function () { location.reload(); }); } }, 20000);
  }
  function abrirComSnapshot(snap) {
    Hub.bancoNuvem.abrirLocal(snap); Hub.banco = Hub.bancoNuvem; Hub.arquivos = Hub.arquivosNuvem; Hub.bancoNuvem.assinar();
    document.getElementById('entrada').hidden = true; Hub.entrar(); ocioso(); Hub.carregando(false); Hub.bancoNuvem.sincronizar();
  }
  Hub.iniciarNuvem = function () {
    sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') Hub.telaAcesso('nova-senha'); if (ev === 'SIGNED_OUT' && Hub.banco === Hub.bancoNuvem) location.reload(); });
    var rec = /type=recovery/.test(location.hash), guard = Hub.sessaoGuardada();
    /* Com sessão guardada e dados no aparelho, o app abre na hora, mesmo sem internet, e sincroniza depois. */
    Promise.resolve(guard && !rec ? Hub.bancoNuvem.lerSnapshot(guard.id) : null).then(function (snap) {
      if (snap && snap.P && snap.W) { Hub.carregando(true, 'Abrindo…'); abrirComSnapshot(snap); return; }
      if (!navigator.onLine) { Hub.carregando(false); Hub.telaAcesso('entrar'); erro('Sem internet. Conecte-se para entrar pela primeira vez neste aparelho.'); return; }
      sb.auth.getSession().then(function (r) {
        Hub.carregando(false);
        if (rec && r.data.session) Hub.telaAcesso('nova-senha'); else if (r.data.session) { Hub.carregando(true, 'Carregando seus dados…'); depoisDoLogin(); } else Hub.telaAcesso('entrar');
      }, function () { Hub.carregando(false); Hub.telaAcesso('entrar'); });
    });
  };
  /* ---- ações ---- */
  Hub.acoes['ir-acesso'] = function (a) { Hub.telaAcesso(a.dataset.m); };
  Hub.acoes['ver-senha'] = function (a) { var i = a.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; };
  Hub.acoes.termos = function () { Hub.confirmar('Termos e privacidade', 'O HUB guarda os dados do seu consultório em um banco protegido, separado dos de outras psicólogas, com acesso só por login. Você é a responsável pelos dados dos seus pacientes (LGPD) e pelo sigilo profissional. O conteúdo do prontuário só é visível para a psicóloga. Você pode exportar ou excluir tudo a qualquer momento em Ajustes. Este texto é um modelo e deve ser validado pelo responsável do sistema.', 'Entendi', function () {}, { carregar: false }); };
  /* Sair: os dados ficam guardados no aparelho (para usar sem internet) ou são apagados daqui. */
  Hub.acoes.sair = function () {
    var est = Hub.banco === Hub.bancoNuvem ? Hub.bancoNuvem.estadoSinc() : { pendentes: 0 };
    document.getElementById('confirmacoes').innerHTML = '<div class="ov alto"><div class="dialogo" role="alertdialog"><h3>Sair do HUB?</h3><p>' + (est.pendentes ? 'Atenção: ' + est.pendentes + ' alteração(ões) ainda não foram enviadas. ' : '') + 'Os dados continuam guardados neste aparelho para você usar sem internet. Para entrar de novo é preciso estar online.</p><div class="rodape-d" style="flex-wrap:wrap"><button class="btn" data-acao="fechar-confirmar">Cancelar</button><button class="btn danger" data-acao="sair-apagar">Sair e apagar os dados daqui</button><button class="btn primary" data-acao="sair-manter">Sair</button></div></div></div>';
  };
  function sairDeVez(apagar) {
    Hub.carregando(true, 'Saindo…');
    (apagar && Hub.banco === Hub.bancoNuvem ? Hub.bancoNuvem.esquecerDados() : Promise.resolve()).catch(function () { })
      .then(function () { return Hub.pushRemover ? Hub.pushRemover() : null; }).then(function () { return sb.auth.signOut(); }).then(function () { location.reload(); });
  }
  Hub.acoes['sair-manter'] = function () { Hub.fecharConfirmar(); sairDeVez(false); };
  Hub.acoes['sair-apagar'] = function () {
    Hub.fecharConfirmar(); var n = Hub.bancoNuvem.estadoSinc().pendentes;
    Hub.confirmar('Apagar os dados deste aparelho?', (n ? 'Há ' + n + ' alteração(ões) que ainda não foram enviadas e serão perdidas. ' : '') + 'Para ver os dados de novo será preciso entrar online e baixar tudo outra vez.', 'Sair e apagar', function () { sairDeVez(true); }, { perigo: true, carregar: false });
  };
  Hub.acoes.reentrar = function () { sb.auth.signOut().then(function () { location.reload(); }); };
  Hub.acoes.ocioso = function (a) { localStorage.setItem('hub_ocioso', a.value); Hub.aviso('Combinado.'); };
  function dlgSenha(titulo, texto, campos, ok) {
    document.getElementById('confirmacoes').innerHTML = '<div class="ov alto"><form class="dialogo" id="f-senha"><h3>' + Hub.esc(titulo) + '</h3><p>' + Hub.esc(texto) + '</p>' + campos.map(function (c, i) { return '<input id="sn' + i + '" type="password" required minlength="' + (c[1] ? 8 : 1) + '" autocomplete="' + (c[1] ? 'new-password' : 'current-password') + '" maxlength="72" placeholder="' + Hub.esc(c[0]) + '"' + (i ? ' style="margin-top:10px"' : '') + '>'; }).join('') + '<div class="rodape-d"><button type="button" class="btn" data-acao="fechar-confirmar">Cancelar</button><button class="btn primary">Continuar</button></div></form></div>';
    document.getElementById('sn0').focus();
    document.getElementById('f-senha').addEventListener('submit', function (e) { e.preventDefault(); var v = campos.map(function (_, i) { return document.getElementById('sn' + i).value; }); Hub.fecharConfirmar(); ok(v); });
  }
  Hub.acoes['alterar-senha'] = function () {
    dlgSenha('Alterar senha', 'Escolha uma senha nova com pelo menos 8 caracteres.', [['Nova senha', 1], ['Repita a nova senha', 1]], function (v) {
      if (v[0] !== v[1]) { Hub.aviso('As duas senhas precisam ser iguais.'); return; }
      sb.auth.updateUser({ password: v[0] }).then(function (r) { Hub.aviso(r.error ? 'Não foi possível alterar a senha.' : 'Senha alterada.'); });
    });
  };
  Hub.acoes['excluir-conta'] = function () {
    var c = Hub.banco.conta(), psi = c.papel === 'psicologa';
    Hub.confirmar('Excluir sua conta?', psi ? 'Todos os pacientes, sessões, pagamentos, prontuário e anexos do consultório serão apagados para sempre, inclusive a conta da secretária. Baixe uma cópia antes, se quiser guardar.' : 'Sua conta de acesso será apagada. Os dados do consultório continuam com a psicóloga.', 'Continuar', function () {
      dlgSenha('Confirme com a sua senha', 'Digite a senha da sua conta para excluir.', [['Senha atual', 0]], function (v) {
        Hub.carregando(true, 'Excluindo…');
        sb.auth.signInWithPassword({ email: c.email, password: v[0] }).then(function (r) {
          if (r.error) { Hub.carregando(false); Hub.aviso('Senha incorreta.'); return; }
          var caminhos = psi ? Hub.bancoNuvem.caminhos() : [], lotes = [];
          for (var i = 0; i < caminhos.length; i += 100) lotes.push(sb.storage.from('hub-anexos').remove(caminhos.slice(i, i + 100)));
          return Promise.all(lotes).then(function () { return sb.rpc('excluir_minha_conta'); }).then(function (x) {
            if (x.error) { Hub.carregando(false); Hub.aviso('Não foi possível excluir a conta.'); return; }
            sessionStorage.setItem('hub_msg', 'Conta excluída.'); return sb.auth.signOut().then(function () { location.reload(); });
          });
        });
      });
    }, { perigo: true, digitar: 'EXCLUIR', carregar: false });
  };
  Hub.acoes['ativar-2fa'] = function () {
    sb.auth.mfa.enroll({ factorType: 'totp' }).then(function (r) {
      if (r.error) { Hub.aviso('Não foi possível ativar agora.'); return; }
      var d = r.data, qr = String(d.totp.qr_code || '');
      document.getElementById('confirmacoes').innerHTML = '<div class="ov alto"><form class="dialogo" id="f-2fa"><h3>Ativar verificação em duas etapas</h3><p>Leia o QR code com um aplicativo autenticador (Google Authenticator, Authy…) e digite o código de 6 números.</p>' + (/^data:image\/svg\+xml/.test(qr) ? '<img src="' + Hub.esc(qr) + '" alt="QR code" style="width:180px;height:180px;display:block;margin:0 auto 8px;background:#fff;padding:6px;border-radius:10px">' : '') + '<p class="sub" style="word-break:break-all">Ou digite esta chave: <b>' + Hub.esc(d.totp.secret) + '</b></p><input id="c2fa" inputmode="numeric" maxlength="6" required placeholder="Código de 6 números"><div class="rodape-d"><button type="button" class="btn" id="c2fa-x">Cancelar</button><button class="btn primary">Ativar</button></div></form></div>';
      document.getElementById('c2fa-x').addEventListener('click', function () { Hub.fecharConfirmar(); sb.auth.mfa.unenroll({ factorId: d.id }); });
      document.getElementById('f-2fa').addEventListener('submit', function (e) { e.preventDefault(); sb.auth.mfa.challengeAndVerify({ factorId: d.id, code: document.getElementById('c2fa').value.trim() }).then(function (x) { if (x.error) { Hub.aviso('Código incorreto.'); return; } Hub.fecharConfirmar(); Hub.aviso('Verificação em duas etapas ativada.'); Hub.mostrar(); }); });
    });
  };
  Hub.acoes['desativar-2fa'] = function (a) { Hub.confirmar('Desativar a verificação em duas etapas?', 'Sua conta ficará protegida só pela senha.', 'Desativar', function () { sb.auth.mfa.unenroll({ factorId: a.dataset.id }).then(function (r) { Hub.aviso(r.error ? 'Não foi possível desativar.' : 'Verificação em duas etapas desativada.'); Hub.mostrar(); }); }, { perigo: true }); };
  Hub.acoes.convidar = function () {
    var i = document.getElementById('eq-email'), em = i.value.trim().toLowerCase();
    if (!eMail.test(em)) { Hub.aviso('Digite um e-mail válido.'); return; }
    Hub.bancoNuvem.convidar(em).then(function (r) { if (r.error) { Hub.aviso(/duplicate|unique/i.test(r.error.message) ? 'Esse e-mail já foi convidado.' : 'Não foi possível convidar.'); return; } Hub.aviso('Convite criado. Peça para ela criar a conta com esse e-mail.'); Hub.mostrar(); });
  };
  Hub.acoes['rem-convite'] = function (a) { Hub.bancoNuvem.removerConvite(a.dataset.id).then(function () { Hub.mostrar(); }); };
  Hub.acoes['rem-membro'] = function (a) { Hub.confirmar('Remover do consultório?', 'Essa pessoa perde o acesso aos dados do consultório.', 'Remover', function () { Hub.bancoNuvem.removerMembro(a.dataset.id).then(function () { Hub.mostrar(); }); }, { perigo: true }); };
  /* Pede a senha da conta (para trocar o PIN do prontuário, por exemplo) */
  Hub.pedirSenhaConta = function (texto, ok) {
    dlgSenha('Confirme com a sua senha', texto, [['Senha da conta', 0]], function (v) {
      Hub.carregando(true, 'Verificando…');
      sb.auth.signInWithPassword({ email: Hub.banco.conta().email, password: v[0] }).then(function (r) { Hub.carregando(false); if (r.error) { Hub.aviso('Senha incorreta.'); return; } ok(); });
    });
  };
})();
