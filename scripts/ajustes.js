/* Ajustes: aparência, marca, dados, conta e segurança, equipe, PIN, política de privacidade e cópia de segurança. */
(function () {
  var salvar = function (c) { Hub.banco.salvarConta(c); Hub.aplicarTema(c); Hub.mostrar(); };
  Hub.politicaPadrao = function (c) {
    return 'Política de privacidade — ' + (c.consultorio || '') + '\n\n1. Quem trata os dados: ' + (c.nome || '') + (c.crp ? ' (CRP ' + c.crp + ')' : '') + ', psicóloga responsável pelo atendimento.\n2. Quais dados: cadastro (nome, contato, nascimento, responsável legal), agenda, pagamentos e registros do atendimento psicológico, que são dados sensíveis de saúde.\n3. Para quê: prestar o atendimento, organizar agenda e cobranças e cumprir obrigações legais e éticas.\n4. Base legal: tutela da saúde e execução do contrato de atendimento; consentimento quando necessário.\n5. Sigilo: os registros clínicos são sigilosos (Código de Ética Profissional do Psicólogo) e ficam acessíveis só à psicóloga.\n6. Guarda: pelo prazo previsto nas normas do Conselho Federal de Psicologia e na legislação aplicável.\n7. Seus direitos (LGPD): confirmar o tratamento, acessar, corrigir, exportar seus dados, pedir exclusão quando cabível e revogar o consentimento.\n8. Segurança: acesso por senha, dados protegidos em trânsito e em repouso pelo provedor de infraestrutura.\n9. Contato para exercer seus direitos: informe aqui o seu e-mail ou telefone.\n\nModelo: valide com o CRP ou com assessoria jurídica antes de usar.';
  };
  function card(titulo, corpo, id) { return '<div class="card"' + (id ? ' id="' + id + '"' : '') + '><h3 class="sec-t">' + titulo + '</h3>' + corpo + '</div>'; }
  Hub.telaAjustes = function (el) {
    var c = Hub.banco.conta(), tema = c.tema || 'auto', foto = Hub.imgSegura(c.foto), logo = Hub.imgSegura(c.logo), psi = c.papel !== 'secretaria', nuvem = Hub.nuvemAtiva;
    var seg = [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(function (x) { return '<button type="button" data-acao="tema" data-t="' + x[0] + '" aria-pressed="' + (tema === x[0]) + '">' + x[1] + '</button>'; }).join('');
    var h = card('Aparência', '<label>Cor do seu espaço</label><div class="cores" id="aj-cores">' + Hub.amostras(c.cor) + (psi ? '<input type="color" id="aj-cor" value="' + Hub.esc(c.cor) + '" aria-label="Outra cor">' : '') + '</div><label>Tema</label><div class="seg">' + seg + '</div>');
    h += card('Sua marca', '<div class="marca-linha"><div class="prev-foto">' + (foto ? '<img src="' + foto + '" alt="">' : Hub.esc(Hub.iniciais(c.nome))) + '</div><div><b>Foto de perfil</b><p class="sub">Aparece no topo do app.</p><div class="row"><label class="btn sm" for="in-foto">' + Hub.ic('image') + 'Escolher foto</label>' + (foto ? '<button class="btn sm danger" data-acao="tirar-foto">Remover</button>' : '') + '</div></div></div>' +
      (psi ? '<div class="marca-linha"><div class="prev-logo">' + (logo ? '<img src="' + logo + '" alt="">' : '<span class="borb"></span>') + '</div><div><b>Logo do consultório</b><p class="sub">No topo, na tela de carregamento e nos comprovantes.</p><div class="row"><label class="btn sm" for="in-logo">' + Hub.ic('image') + 'Escolher logo</label>' + (logo ? '<button class="btn sm danger" data-acao="tirar-logo">Remover</button>' : '') + '</div></div></div>' : '') +
      '<input type="file" id="in-foto" accept="image/png,image/jpeg,image/webp" hidden><input type="file" id="in-logo" accept="image/png,image/jpeg,image/webp" hidden>');
    if (psi) h += '<form class="card" id="f-ajustes"><h3 class="sec-t">Seus dados</h3><label>Seu nome<input id="a-nome" required maxlength="80" value="' + Hub.esc(c.nome) + '"></label><label>Nome do consultório<input id="a-consultorio" required maxlength="120" value="' + Hub.esc(c.consultorio) + '"></label>' +
      '<div class="grid2"><label>Atende como<select id="a-tipo">' + Hub.opt('pf', 'Pessoa física', c.tipo) + Hub.opt('cnpj', 'Empresa (CNPJ)', c.tipo) + '</select></label><label>CRP<input id="a-crp" maxlength="30" value="' + Hub.esc(c.crp || '') + '"></label></div>' +
      '<div class="grid2"><label>CPF ou CNPJ<input id="a-doc" maxlength="20" value="' + Hub.esc(c.doc || '') + '"></label><label>Valor padrão da sessão (R$)<input id="a-valor" type="number" min="0" step="0.01" value="' + Hub.esc(c.valorPadrao || '') + '"></label></div><button class="btn primary">Salvar dados</button></form>';
    if (nuvem) h += card('Conta e segurança', '<p class="sub" style="margin-bottom:10px">' + Hub.esc(c.email || '') + ' · ' + (psi ? 'Psicóloga' : 'Secretária') + '</p><div class="row" style="margin-bottom:12px"><button class="btn" data-acao="alterar-senha">Alterar senha</button><button class="btn" data-acao="sair">' + Hub.ic('logout') + 'Sair</button></div>' +
      '<label>Sair automaticamente depois de<select id="a-ocioso">' + [15, 30, 60].map(function (m) { return Hub.opt(m, m + ' minutos sem uso', +localStorage.getItem('hub_ocioso') || 30); }).join('') + '</select></label><p class="sub" id="st-2fa" style="margin-bottom:12px"></p><button class="btn danger" data-acao="excluir-conta">' + Hub.ic('trash') + 'Excluir minha conta</button>');
    if (nuvem && psi) h += card('Equipe', '<p class="sub">Carregando…</p>', 'card-equipe');
    if (psi) h += card('Prontuário', '<p class="sub" style="margin-bottom:12px">' + (c.pin ? 'O PIN protege a tela do prontuário e é pedido ao abrir.' : 'Defina um PIN para proteger a tela do prontuário.') + '</p><button class="btn" data-acao="alterar-pin">' + Hub.ic('lock') + (c.pin ? 'Alterar PIN' : 'Definir PIN') + '</button>');
    if ((nuvem || Hub.desktop) && Hub.cardSinc) h += Hub.cardSinc();
    if (nuvem && !Hub.desktop && Hub.cardPush) h += Hub.cardPush();
    if (psi) h += card('Registro de atividades', '<p class="sub" style="margin-bottom:12px">Quem abriu ou mexeu em quê (sem o conteúdo). Serve para a sua segurança e para a LGPD.</p><button class="btn" data-acao="ver-atividades">' + Hub.ic('clock') + 'Ver registro</button>');
    if (psi) h += card('Política de privacidade', '<p class="sub" style="margin-bottom:8px">Texto para entregar aos pacientes. Edite para o seu consultório.</p><textarea id="a-politica" maxlength="20000" style="min-height:180px">' + Hub.esc(c.politica || Hub.politicaPadrao(c)) + '</textarea><div class="row" style="margin-top:10px"><button class="btn" data-acao="salvar-politica">Salvar texto</button><button class="btn" data-acao="politica-pdf">' + Hub.ic('file') + 'PDF</button></div>');
    h += card('Dados e cópia de segurança', '<p class="sub" style="margin-bottom:12px">' + (nuvem ? 'Seus dados ficam no Supabase, com cópia protegida. A cópia comum não leva o prontuário.' : 'Modo demonstração: tudo fica só neste navegador. A cópia comum não leva o prontuário.') + '</p><div class="row"><button class="btn" data-acao="exportar">' + Hub.ic('download') + 'Baixar cópia</button>' +
      (psi ? '<button class="btn" data-acao="exportar-completo">' + Hub.ic('lock') + 'Cópia com prontuário</button>' + (nuvem ? '' : '<label class="btn" for="in-backup">' + Hub.ic('upload') + 'Restaurar cópia</label>') : '') + '</div>' +
      (psi ? '<input type="file" id="in-backup" accept="application/json,.json" hidden><div class="row" style="margin-top:10px"><button class="btn" data-acao="carregar-exemplos">Carregar exemplos</button><button class="btn" data-acao="remover-exemplos">Remover exemplos</button><button class="btn danger" data-acao="apagar-tudo">' + Hub.ic('trash') + (nuvem ? 'Apagar todos os pacientes' : 'Apagar tudo') + '</button></div>' : ''));
    el.innerHTML = '<div class="page-h"><div><h1>Ajustes</h1><p>Deixe o HUB do seu jeito.</p></div></div><div class="cols">' + h + '</div>';
    var q = function (i) { return document.getElementById(i); }; if (nuvem && Hub.pushPreencher) Hub.pushPreencher(); if ((nuvem || Hub.desktop) && Hub.sincPreencher) Hub.sincPreencher();
    if (q('aj-cor')) q('aj-cor').addEventListener('input', function () { c.cor = this.value; Hub.banco.salvarConta(c); Hub.aplicarTema(c); });
    q('aj-cores').addEventListener('change', function (e) { if (e.target.name === 'cor') { c.cor = e.target.value; Hub.banco.salvarConta(c); Hub.aplicarTema(c); if (q('aj-cor')) q('aj-cor').value = c.cor; } });
    q('in-foto').addEventListener('change', function () { var f = this.files[0]; this.value = ''; Hub.lerImagem(f, 192, true, function (u) { c.foto = u; salvar(c); Hub.aviso('Foto atualizada.'); }); });
    if (q('in-logo')) q('in-logo').addEventListener('change', function () { var f = this.files[0]; this.value = ''; Hub.lerImagem(f, 300, false, function (u) { c.logo = u; salvar(c); Hub.aviso('Logo atualizada.'); }); });
    if (q('a-ocioso')) q('a-ocioso').addEventListener('change', function () { localStorage.setItem('hub_ocioso', this.value); Hub.aviso('Combinado.'); });
    if (q('in-backup')) q('in-backup').addEventListener('change', function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      var r = new FileReader(); r.onload = function () {
        var o; try { o = JSON.parse(r.result); } catch (e) { o = null; }
        if (!o || typeof o !== 'object' || !Array.isArray(o.pacientes)) { Hub.aviso('Esse arquivo não parece uma cópia do HUB.'); return; }
        Hub.confirmar('Restaurar esta cópia?', 'Os dados atuais serão substituídos pelos da cópia.', 'Restaurar', function () {
          Hub.banco.tabelas.forEach(function (t) { if (Array.isArray(o[t])) Hub.banco.gravar(t, o[t].filter(function (x) { return x && typeof x === 'object'; })); });
          Hub.mostrar(); Hub.aviso('Cópia restaurada.');
        }, { perigo: true });
      }; r.readAsText(f);
    });
    if (q('f-ajustes')) q('f-ajustes').addEventListener('submit', function (e) {
      e.preventDefault(); var v = function (i) { return q(i).value.trim(); };
      if (!v('a-nome') || !v('a-consultorio')) { Hub.aviso('Preencha os dois nomes.'); return; }
      Object.assign(c, { nome: v('a-nome'), consultorio: v('a-consultorio'), tipo: v('a-tipo'), crp: v('a-crp'), doc: v('a-doc'), valorPadrao: v('a-valor') });
      Hub.banco.salvarConta(c); Hub.aplicarTema(c); Hub.aviso('Dados salvos.');
    });
    if (nuvem && q('st-2fa')) Hub.sb.auth.mfa.listFactors().then(function (r) {
      var f = r.data && r.data.totp && r.data.totp.filter(function (x) { return x.status === 'verified'; })[0], s = q('st-2fa'); if (!s) return;
      s.innerHTML = f ? 'Verificação em duas etapas: <b>ativada</b>. <button class="link" data-acao="desativar-2fa" data-id="' + Hub.esc(f.id) + '">Desativar</button>' : 'Verificação em duas etapas (opcional): desativada. <button class="link" data-acao="ativar-2fa">Ativar</button>';
    });
    if (nuvem && psi) Hub.bancoNuvem.equipe().then(function (r) {
      var e = q('card-equipe'); if (!e) return;
      e.innerHTML = '<h3 class="sec-t">Equipe</h3><p class="sub" style="margin-bottom:8px">Convide a secretária: ela vê agenda, pacientes e financeiro, nunca o prontuário. Depois peça para ela criar a conta com o mesmo e-mail.</p>' +
        r.membros.map(function (m) { return '<div class="eq-linha"><span>' + Hub.esc(m.nome || m.email) + '<small>' + Hub.esc(m.email || '') + ' · ' + (m.papel === 'psicologa' ? 'Psicóloga' : 'Secretária') + '</small></span>' + (m.papel === 'secretaria' ? '<button class="btn sm danger" data-acao="rem-membro" data-id="' + Hub.esc(m.id) + '">Remover</button>' : '') + '</div>'; }).join('') +
        r.convites.map(function (v) { return '<div class="eq-linha"><span>' + Hub.esc(v.email) + '<small>Convite pendente</small></span><button class="btn sm" data-acao="rem-convite" data-id="' + Hub.esc(v.id) + '">Cancelar</button></div>'; }).join('') +
        '<div class="addrow" style="margin-top:10px"><input id="eq-email" type="email" maxlength="160" placeholder="E-mail da secretária"><button class="btn" data-acao="convidar">Convidar</button></div>';
    });
  };
  var quando = function (iso) { return Hub.esc(new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })); };
  Hub.acoes['ver-atividades'] = function () {
    var ROT = { INSERT: 'criou', UPDATE: 'alterou', DELETE: 'excluiu' }, NOME = { pacientes: 'paciente', sessoes: 'sessão', pagamentos: 'pagamento', planos: 'plano do prontuário', anexos: 'anexo do prontuário', documentos_paciente: 'documento de paciente', convites: 'convite' }, AC = { abriu: 'abriu', criou: 'criou', editou: 'editou', excluiu: 'excluiu' };
    function mostrar(d) {
      Hub.modal('Registro de atividades', '<h3 class="sec-t">Acessos ao prontuário</h3>' + (d.acessos.length ? d.acessos.slice(0, 30).map(function (a) { return '<div class="item"><span>' + Hub.esc(a.quem) + ' ' + Hub.esc(AC[a.acao] || a.acao) + ' um plano</span><span class="sub">' + quando(a.quando) + '</span></div>'; }).join('') : '<p class="sub">Nada registrado ainda.</p>') +
        (d.acoes ? '<h3 class="sec-t" style="margin-top:14px">Alterações nos dados</h3>' + (d.acoes.length ? d.acoes.slice(0, 60).map(function (a) { return '<div class="item"><span>' + Hub.esc(a.quem) + ' ' + Hub.esc(ROT[a.acao] || a.acao) + ' ' + Hub.esc(NOME[a.tabela] || a.tabela) + '</span><span class="sub">' + quando(a.quando) + '</span></div>'; }).join('') : '<p class="sub">Nada registrado ainda.</p>') : '<p class="hint" style="margin-top:12px">O registro completo de alterações existe no modo online.</p>'), null);
    }
    if (Hub.nuvemAtiva) Hub.bancoNuvem.atividades().then(mostrar);
    else mostrar({ acessos: Hub.banco.ler('historico').slice().reverse().map(function (h) { return { quem: 'Você', acao: h.acao, quando: h.quando }; }), acoes: null });
  };
  Hub.acoes.tema = function (a) { var c = Hub.banco.conta(); c.tema = a.dataset.t; salvar(c); };
  Hub.acoes['tirar-foto'] = function () { var c = Hub.banco.conta(); c.foto = ''; salvar(c); };
  Hub.acoes['tirar-logo'] = function () { var c = Hub.banco.conta(); c.logo = ''; salvar(c); };
  Hub.acoes['alterar-pin'] = function () { var fim = function () { Hub.criarPin(function () { Hub.aviso('PIN salvo.'); Hub.mostrar(); }); }; if (Hub.banco.conta().pin) Hub.pedirPin(fim); else fim(); };
  Hub.acoes['salvar-politica'] = function () { var c = Hub.banco.conta(); c.politica = document.getElementById('a-politica').value.trim().slice(0, 20000); Hub.banco.salvarConta(c); Hub.aviso('Texto salvo.'); };
  Hub.acoes['politica-pdf'] = function () { var c = Hub.banco.conta(), t = document.getElementById('a-politica').value; Hub.pdf('politica-de-privacidade.pdf', 'Política de privacidade', c.consultorio || '', [{ p: t }]); };
  var baixar = function (completo) { Hub.baixarBlob(new Blob([JSON.stringify(Hub.banco.tudo(completo), null, 2)], { type: 'application/json' }), completo ? 'hub-psicologia-backup-completo.json' : 'hub-psicologia-backup.json'); };
  Hub.acoes.exportar = function () { baixar(false); };
  Hub.acoes['exportar-completo'] = function () { Hub.confirmar('Incluir o prontuário na cópia?', 'A cópia terá pauta, atividades e anotações (sem os anexos). É conteúdo sigiloso: guarde com cuidado.', 'Baixar cópia', function () { baixar(true); }); };
  Hub.acoes['apagar-tudo'] = function () {
    Hub.confirmar('Apagar tudo?', 'Isto remove pacientes, sessões, pagamentos, prontuário e anexos' + (Hub.nuvemAtiva ? ' do consultório (a conta continua)' : ' deste aparelho') + ' e não dá para desfazer.', 'Apagar tudo', function () { Hub.banco.limpar(); if (Hub.nuvemAtiva) { Hub.mostrar(); Hub.aviso('Dados apagados.'); } else setTimeout(function () { location.reload(); }, 300); }, { perigo: true, digitar: 'APAGAR' });
  };
  Hub.acoes['alternar-tema'] = function () { var c = Hub.banco.conta(); c.tema = Hub.escuroAgora(c) ? 'claro' : 'escuro'; Hub.banco.salvarConta(c); Hub.aplicarTema(c); if (Hub.estado.aba === 'ajustes') Hub.mostrar(); };
})();
