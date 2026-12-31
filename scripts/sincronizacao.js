/* Sincronização: o indicador no topo e o cartão em Ajustes (pendências, conflitos, pasta dos dados no Windows). */
(function () {
  var TXT = { ok: 'Sincronizado', sincronizando: 'Sincronizando…', offline: 'Offline', login: 'Entre de novo', erro: 'Erro ao sincronizar', parado: 'Conectando…' };
  Hub.atualizarSinc = function () {
    var b = document.getElementById('sinc'); if (!b) return;
    if (!Hub.nuvemAtiva || Hub.banco !== Hub.bancoNuvem) { b.hidden = true; return; }
    var e = Hub.bancoNuvem.estadoSinc(), est = !e.online ? 'offline' : e.estado, t = TXT[est] || 'Sincronizado';
    if (e.pendentes && est !== 'sincronizando') t = est === 'offline' ? 'Offline · ' + e.pendentes + ' pendente' + (e.pendentes > 1 ? 's' : '') : e.pendentes + ' pendente' + (e.pendentes > 1 ? 's' : '');
    if (e.conflitos) t += ' · conflito';
    b.hidden = false; b.dataset.estado = e.conflitos ? 'erro' : est; document.getElementById('sinc-t').textContent = t; b.setAttribute('aria-label', 'Sincronização: ' + t);
  };
  Hub.cardSinc = function () { return '<div class="card" id="card-sinc"><h3 class="sec-t">Sincronização e dados neste aparelho</h3><p class="sub">Carregando…</p></div>'; };
  var rot = function (c) {
    var r = c.local || {};
    if (c.tab === 'pacientes') return 'Paciente ' + (r.nome || ''); if (c.tab === 'sessoes') return 'Sessão de ' + (r.data ? Hub.dataCurta(r.data) : '') + ' às ' + (r.hora || '');
    if (c.tab === 'pagamentos') return 'Pagamento de ' + Hub.moeda(r.valor); if (c.tab === 'planos') return 'Plano de sessão'; return c.tab;
  };
  var quando = function (iso) { return iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'ainda não'; };
  Hub.sincPreencher = function () {
    var el = document.getElementById('card-sinc'); if (!el) return;
    var nuvem = Hub.nuvemAtiva && Hub.banco === Hub.bancoNuvem, e = nuvem ? Hub.bancoNuvem.estadoSinc() : null;
    (Hub.disco.info ? Hub.disco.info() : Promise.resolve({})).catch(function () { return {}; }).then(function (inf) {
      var box = document.getElementById('card-sinc'); if (!box) return;
      var h = '<h3 class="sec-t">Sincronização e dados neste aparelho</h3>';
      if (nuvem) {
        var est = !e.online ? 'offline' : e.estado;
        h += '<p style="margin:0 0 6px"><b>' + Hub.esc(est === 'offline' ? 'Sem internet: você pode continuar usando normalmente.' : est === 'login' ? 'Sua sessão venceu: entre de novo para sincronizar.' : est === 'erro' ? 'Não foi possível sincronizar agora. Vamos tentar de novo.' : est === 'sincronizando' ? 'Sincronizando…' : 'Tudo sincronizado.') + '</b></p>' +
          '<p class="sub" style="margin-bottom:12px">Última sincronização: ' + Hub.esc(quando(e.ultima)) + ' · Pendentes de envio: ' + e.pendentes + '</p>' +
          '<div class="row" style="margin-bottom:12px"><button class="btn primary" data-acao="sinc-agora">Sincronizar agora</button>' + (est === 'login' ? '<button class="btn" data-acao="reentrar">Entrar de novo</button>' : '') + '<button class="btn danger" data-acao="sair-apagar">Sair e apagar os dados deste aparelho</button></div>';
        if (e.conflitosLista.length) h += '<div class="hint" style="margin-bottom:10px">Dois aparelhos mudaram o mesmo registro. Escolha qual versão manter:</div>' + e.conflitosLista.map(function (c) { return '<div class="eq-linha"><span>' + Hub.esc(rot(c)) + '<small>' + (c.servidorApagou ? 'Foi apagado em outro aparelho.' : 'Foi alterado em outro aparelho.') + '</small></span><span class="row"><button class="btn sm" data-acao="conflito-minha" data-id="' + Hub.esc(c.id) + '">Manter a minha</button><button class="btn sm" data-acao="conflito-servidor" data-id="' + Hub.esc(c.id) + '">Usar a do outro</button></span></div>'; }).join('');
        if (e.rejeitadasLista.length) h += '<div class="hint" style="margin:10px 0">O servidor recusou ' + e.rejeitadasLista.length + ' alteração(ões). Toque em “Sincronizar agora” para tentar enviar de novo.</div>' + e.rejeitadasLista.map(function (r) { return '<div class="eq-linha"><span>' + Hub.esc(r.tab) + '<small>' + Hub.esc(quando(r.t)) + (r.codigo ? ' · código ' + Hub.esc(r.codigo) : '') + '</small></span><button class="btn sm" data-acao="rej-descartar" data-id="' + Hub.esc(r.id) + '">Descartar</button></div>'; }).join('');
      }
      if (Hub.desktop && inf.pasta) {
        h += '<p style="margin:' + (nuvem ? '14px' : '0') + ' 0 4px"><b>Pasta dos dados</b></p><p class="sub" style="word-break:break-all;margin-bottom:8px">' + Hub.esc(inf.pasta) + '</p><p class="sub" style="margin-bottom:10px">' + (inf.protegida ? 'Os arquivos ficam criptografados, com uma chave protegida pela sua conta do Windows.' : 'Atenção: este computador não oferece a proteção do Windows para a chave. Use o BitLocker.') + '</p>' +
          (Hub.discoChavePerdida ? '<div class="erro">Não foi possível abrir os dados guardados neste computador (a chave de proteção mudou). Entre online para baixar tudo de novo.</div>' : '') +
          '<div class="row"><button class="btn" data-acao="abrir-pasta">Abrir a pasta</button><button class="btn" data-acao="trocar-pasta">Alterar a pasta…</button></div>';
      } else if (!nuvem) h += '<p class="sub">Os dados ficam só neste navegador.</p>';
      box.innerHTML = h;
    });
  };
  Hub.acoes['sinc-info'] = function () { Hub.irAjustes('sinc'); };
  Hub.acoes['sinc-agora'] = function () { if (!navigator.onLine) { Hub.aviso('Sem internet agora. Seus dados estão guardados e serão enviados quando voltar.'); return; } Hub.bancoNuvem.reenviarRejeitadas(); Hub.bancoNuvem.sincronizar().then(function () { var s = Hub.bancoNuvem.estadoSinc(); Hub.aviso(s.estado === 'ok' ? 'Tudo sincronizado.' : 'Não foi possível sincronizar agora.'); }); };
  Hub.acoes['conflito-minha'] = function (a) { Hub.bancoNuvem.resolverConflito(a.dataset.id, 'minha'); Hub.aviso('Mantivemos a sua versão.'); Hub.mostrar(); };
  Hub.acoes['conflito-servidor'] = function (a) { Hub.bancoNuvem.resolverConflito(a.dataset.id, 'servidor'); Hub.aviso('Ficou a versão do outro aparelho.'); Hub.mostrar(); };
  Hub.acoes['rej-descartar'] = function (a) { Hub.bancoNuvem.descartarRejeitada(a.dataset.id); Hub.mostrar(); };
  Hub.acoes['abrir-pasta'] = function () { window.hubDesktop.abrirPasta(); };
  Hub.acoes['trocar-pasta'] = function () {
    window.hubDesktop.escolherPasta().then(function (r) { if (r && r.ok) { Hub.aviso('Pasta alterada. ' + r.copiados + ' arquivos copiados (a pasta antiga não foi apagada).'); Hub.sincPreencher(); } else if (r && r.erro) Hub.aviso('Não foi possível usar essa pasta.'); });
  };
})();
