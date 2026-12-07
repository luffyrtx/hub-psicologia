/* Pequenas ferramentas usadas por todas as telas. */
Hub.acoes = {};
Hub.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
Hub.id = function () { return crypto.randomUUID(); };
Hub.pad = function (n) { return String(n).padStart(2, '0'); };
Hub.iso = function (d) { return d.getFullYear() + '-' + Hub.pad(d.getMonth() + 1) + '-' + Hub.pad(d.getDate()); };
Hub.hoje = function () { return Hub.iso(new Date()); };
Hub.dataDe = function (iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
Hub.soma = function (iso, n) { var d = Hub.dataDe(iso); d.setDate(d.getDate() + n); return Hub.iso(d); };
Hub.dataCurta = function (iso) { var p = iso.split('-'); return p[2] + '/' + p[1]; };
Hub.moeda = function (n) { return Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
Hub.iniciais = function (n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
Hub.opt = function (v, l, sel) { return '<option value="' + Hub.esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + l + '</option>'; };
Hub.link = function (u) { return /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : ''; };
Hub.aviso = function (t) { var e = document.getElementById('avisos'), d = document.createElement('div'); d.textContent = t; e.appendChild(d); setTimeout(function () { d.remove(); }, 3200); };
Hub.modal = function (titulo, corpo, aoSalvar, extra) {
  var abas = '', miolo = corpo;
  if (Array.isArray(corpo)) {
    abas = '<div class="abas-m">' + corpo.map(function (c, i) { return '<button type="button" data-acao="aba-m" data-i="' + i + '" aria-pressed="' + (i === 0) + '">' + Hub.esc(c[0]) + '</button>'; }).join('') + '</div>';
    miolo = corpo.map(function (c, i) { return '<div class="painel-m" data-p="' + i + '"' + (i ? ' hidden' : '') + '>' + c[1] + '</div>'; }).join('');
  }
  document.getElementById('modais').innerHTML = '<div class="ov"><form class="sheet" id="m-form"><div class="sheet-h"><h3>' + Hub.esc(titulo) + '</h3><button type="button" class="icon-btn" data-acao="fechar" aria-label="Fechar">' + Hub.ic('x') + '</button></div>' + abas +
    '<div class="sheet-b">' + miolo + '</div><div class="sheet-f">' + (extra || '') + '<span class="sp"></span><button type="button" class="btn" data-acao="fechar">' + (aoSalvar ? 'Cancelar' : 'Fechar') + '</button>' + (aoSalvar ? '<button class="btn primary" id="m-salvar">Salvar</button>' : '') + '</div></form></div>';
  document.getElementById('m-form').addEventListener('submit', function (e) {
    e.preventDefault(); if (e.target.dataset.feito) return;
    if (!aoSalvar) return;
    if (aoSalvar(e.target) !== false) { e.target.dataset.feito = '1'; Hub.fechar(); Hub.processando('Salvando…'); }
  });
};
Hub.acoes['aba-m'] = function (a) {
  var f = a.closest('form');
  f.querySelectorAll('.abas-m button').forEach(function (b) { b.setAttribute('aria-pressed', b === a); });
  f.querySelectorAll('.painel-m').forEach(function (p) { p.hidden = p.dataset.p !== a.dataset.i; });
};
Hub.fechar = function () { document.getElementById('modais').innerHTML = ''; };
Hub.acoes.fechar = Hub.fechar;
/* Pergunta de confirmação do próprio app (no lugar da caixa feia do navegador). */
Hub.confirmar = function (titulo, texto, ok, aoOk, opc) {
  opc = opc || {};
  document.getElementById('confirmacoes').innerHTML = '<div class="ov alto"><div class="dialogo" role="alertdialog" aria-modal="true"><h3>' + Hub.esc(titulo) + '</h3><p>' + Hub.esc(texto) + '</p>' +
    (opc.digitar ? '<input id="c-digitar" autocomplete="off" placeholder="Digite ' + Hub.esc(opc.digitar) + '">' : '') +
    '<div class="rodape-d"><button class="btn" id="c-cancelar" data-acao="fechar-confirmar">Cancelar</button><button class="btn ' + (opc.perigo ? 'danger solido' : 'primary') + '" id="c-ok"' + (opc.digitar ? ' disabled' : '') + '>' + Hub.esc(ok) + '</button></div></div></div>';
  var b = document.getElementById('c-ok');
  if (opc.digitar) document.getElementById('c-digitar').addEventListener('input', function () { b.disabled = this.value.trim() !== opc.digitar; });
  b.addEventListener('click', function () { Hub.fecharConfirmar(); aoOk(); if (opc.carregar !== false) Hub.processando(opc.texto || 'Concluindo…'); });
  document.getElementById(opc.digitar ? 'c-digitar' : 'c-cancelar').focus();
};
Hub.fecharConfirmar = function () { document.getElementById('confirmacoes').innerHTML = ''; };
Hub.acoes['fechar-confirmar'] = Hub.fecharConfirmar;
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (document.getElementById('confirmacoes').innerHTML) Hub.fecharConfirmar(); else Hub.fechar(); } });
Hub.acoes.nada = function () {};
