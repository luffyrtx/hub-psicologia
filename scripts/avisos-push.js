/* Lembretes no celular (push). Só no modo online e depois de configurar a chave pública (fale com o suporte no WhatsApp (71) 98475-6524). */
(function () {
  var suporta = function () { return !Hub.desktop && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; };
  var chave = function () { return window.HUB_PUSH_PUBLICA || ''; };
  var cfg = function () { try { return JSON.parse(localStorage.getItem('hub_push') || '{}'); } catch (e) { return {}; } };
  function b64(s) { var b = (s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'), r = atob(b), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  /* Sem service worker registrado (programa do Windows, arquivo local) o "ready" nunca termina: por isso o limite de tempo. */
  var reg = function () { return Promise.race([navigator.serviceWorker.ready, new Promise(function (ok, no) { setTimeout(function () { no(new Error('sem service worker')); }, 3000); })]); };
  var atual = function () { return reg().then(function (r) { return r.pushManager.getSubscription(); }); };
  function enviar(sub) {
    var j = sub.toJSON(), c = cfg();
    return Hub.sb.rpc('salvar_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_tz: new Date().getTimezoneOffset(), p_antecedencia: +c.ant || 30, p_resumo: c.res == null || c.res === '' ? null : +c.res });
  }
  Hub.cardPush = function () { return '<div class="card" id="card-push"><h3 class="sec-t">Lembretes no celular</h3><p class="sub">Carregando…</p></div>'; };
  Hub.pushPreencher = function () {
    var el = document.getElementById('card-push'); if (!el) return;
    var topo = '<h3 class="sec-t">Lembretes no celular</h3>';
    if (!chave()) { el.innerHTML = topo + '<p class="sub">Os lembretes ainda não estão ativos. Fale com o suporte pelo <a href="https://wa.me/5571984756524" target="_blank" rel="noopener">WhatsApp (71) 98475-6524</a>.</p>'; return; }
    if (!suporta()) { el.innerHTML = topo + '<p class="sub">Este navegador não permite avisos. No iPhone, primeiro instale o app na Tela de Início.</p>'; return; }
    atual().then(function (sub) {
      var c = cfg(), box = document.getElementById('card-push'); if (!box) return;
      var ant = [15, 30, 60, 120].map(function (m) { return Hub.opt(m, m + ' minutos antes', +c.ant || 30); }).join(''), res = Hub.opt('', 'Desligado', c.res == null ? '' : c.res) + [7, 8, 9].map(function (h) { return Hub.opt(h, 'Todo dia às ' + h + 'h', c.res); }).join('');
      box.innerHTML = topo + '<p class="sub" style="margin-bottom:12px">Um aviso antes de cada sessão, mesmo com o app fechado. O texto do aviso nunca mostra o nome do paciente.</p>' +
        (sub ? '<label>Avisar<select id="pu-ant">' + ant + '</select></label><label>Resumo da manhã<select id="pu-res">' + res + '</select></label><div class="row"><button class="btn" data-acao="push-teste">Enviar teste</button><button class="btn danger" data-acao="push-desativar">Desativar neste aparelho</button></div>'
          : '<button class="btn primary" data-acao="push-ativar">' + Hub.ic('bell') + 'Ativar neste aparelho</button>');
      var mudou = function () { localStorage.setItem('hub_push', JSON.stringify({ ant: document.getElementById('pu-ant').value, res: document.getElementById('pu-res').value })); atual().then(function (s) { if (s) enviar(s).then(function () { Hub.aviso('Combinado.'); }); }); };
      if (sub) { document.getElementById('pu-ant').addEventListener('change', mudou); document.getElementById('pu-res').addEventListener('change', mudou); }
    }).catch(function () { var b = document.getElementById('card-push'); if (b) b.innerHTML = topo + '<p class="sub">Os lembretes precisam do app instalado, aberto por um endereço seguro (https).</p>'; });
  };
  Hub.acoes['push-ativar'] = function () {
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { Hub.aviso('Sem a permissão do navegador não dá para avisar.'); return; }
      return reg().then(function (r) { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(chave()) }); }).then(enviar).then(function (x) {
        if (x && x.error) { Hub.aviso('Não foi possível ativar agora.'); return; } Hub.aviso('Lembretes ativados.'); Hub.pushPreencher();
      });
    }).catch(function () { Hub.aviso('Não foi possível ativar neste aparelho.'); });
  };
  Hub.acoes['push-teste'] = function () {
    Hub.sb.auth.getSession().then(function (r) {
      return fetch('/api/push?a=teste', { method: 'POST', headers: { Authorization: 'Bearer ' + r.data.session.access_token } });
    }).then(function (r) { return r.json().then(function (j) { Hub.aviso(r.status === 503 ? 'O servidor de avisos ainda não está configurado (fale com o suporte no WhatsApp (71) 98475-6524).' : j.enviados ? 'Aviso de teste enviado.' : 'Nenhum aparelho recebeu. Tente ativar de novo.'); }); }).catch(function () { Hub.aviso('Não foi possível enviar o teste.'); });
  };
  Hub.acoes['push-desativar'] = function () {
    atual().then(function (s) { if (!s) return; var ep = s.endpoint; return s.unsubscribe().then(function () { return Hub.sb.from('push_subs').delete().eq('endpoint', ep); }); }).then(function () { Hub.aviso('Lembretes desativados neste aparelho.'); Hub.pushPreencher(); });
  };
  /* Ao sair, o aparelho deixa de receber avisos desta conta */
  Hub.pushRemover = function () {
    if (!Hub.nuvemAtiva || !suporta()) return Promise.resolve();
    return atual().then(function (s) { if (!s) return; var ep = s.endpoint; return Hub.sb.from('push_subs').delete().eq('endpoint', ep).then(function () { return s.unsubscribe(); }); }).catch(function () { });
  };
})();
