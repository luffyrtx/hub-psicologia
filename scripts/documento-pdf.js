/* Gera PDF (texto e tabelas) sem nenhuma biblioteca. Uso: Hub.pdf('arquivo.pdf', 'Título', 'subtítulo', [{h:'Seção'},{p:'texto'},{tabela:{cols:[['Nome',3],['Valor',1,true]],linhas:[[...]]}}]) */
(function () {
  var W = 595, H = 842, M = 40, UT = W - 2 * M;
  function cod(s) { return String(s == null ? '' : s).replace(/[\r\n\t]/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x00-\xff]/g, '?').replace(/[\\()]/g, '\\$&').replace(/[\x80-\xff]/g, function (c) { return '\\' + ('00' + c.charCodeAt(0).toString(8)).slice(-3); }); }
  function quebra(s, max) {
    var out = [];
    String(s == null ? '' : s).split(/\n/).forEach(function (par) {
      var l = ''; par.split(/\s+/).forEach(function (w) {
        while (w.length > max) { if (l) { out.push(l); l = ''; } out.push(w.slice(0, max)); w = w.slice(max); }
        if ((l + ' ' + w).trim().length > max) { out.push(l); l = w; } else l = (l ? l + ' ' : '') + w;
      }); out.push(l);
    }); return out;
  }
  Hub.baixarBlob = function (blob, nome) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); };
  function gerarPdf(arquivo, titulo, sub, blocos) {
    var pags = [], cur = [], y = 0;
    function nova() { cur = []; pags.push(cur); y = H - M; }
    function T(x, yy, s, tam, neg) { cur.push('BT /' + (neg ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + cod(s) + ') Tj ET'); }
    function garante(h) { if (y - h < M + 16) nova(); }
    nova(); T(M, y - 16, titulo, 16, true); y -= 24;
    if (sub) quebra(sub, 100).forEach(function (l) { T(M, y - 10, l, 9); y -= 12; });
    y -= 8;
    blocos.forEach(function (b) {
      if (b.h) { garante(40); y -= 8; T(M, y - 12, b.h, 12, true); y -= 18; }
      else if (b.p != null) { quebra(b.p, 98).forEach(function (l) { garante(14); T(M, y - 10, l, 10); y -= 13; }); y -= 4; }
      else if (b.tabela) {
        var t = b.tabela, tot = t.cols.reduce(function (a, c) { return a + c[1]; }, 0), xs = [], x = M;
        t.cols.forEach(function (c) { xs.push(x); x += c[1] / tot * UT; });
        var linha = function (cel, neg) {
          garante(18); var yy = y - 12;
          cel.forEach(function (v, i) { var w = t.cols[i][1] / tot * UT, max = Math.max(3, Math.floor(w / 5) - 1), s = String(v == null ? '' : v); if (s.length > max) s = s.slice(0, max - 3) + '...'; T(t.cols[i][2] ? xs[i] + w - s.length * 5 - 4 : xs[i] + 3, yy, s, 9.5, neg); });
          y -= 17; cur.push('0.88 G ' + M + ' ' + (y + 3) + ' m ' + (W - M) + ' ' + (y + 3) + ' l S');
        };
        garante(40); cur.push('0.94 g ' + M + ' ' + (y - 16) + ' ' + UT + ' 17 re f 0 g'); linha(t.cols.map(function (c) { return c[0]; }), true);
        if (!t.linhas.length) linha(['Sem dados.'].concat(t.cols.slice(1).map(function () { return ''; })), false);
        t.linhas.forEach(function (r) { linha(r, false); }); y -= 6;
      }
    });
    var n = pags.length, data = new Date().toLocaleDateString('pt-BR'), out = '%PDF-1.4\n', off = [];
    function obj(i, corpo) { off[i] = out.length; out += i + ' 0 obj\n' + corpo + '\nendobj\n'; }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + pags.map(function (_, i) { return (6 + 2 * i) + ' 0 R'; }).join(' ') + '] /Count ' + n + ' >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    pags.forEach(function (p, i) {
      cur = p; T(M, 20, 'HUB psicologia · gerado em ' + data + ' · página ' + (i + 1) + ' de ' + n, 8);
      var s = p.join('\n');
      obj(5 + 2 * i, '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream');
      obj(6 + 2 * i, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (5 + 2 * i) + ' 0 R >>');
    });
    var N = 4 + 2 * n, xr = out.length; out += 'xref\n0 ' + (N + 1) + '\n0000000000 65535 f \n';
    for (var i = 1; i <= N; i++) out += ('0000000000' + off[i]).slice(-10) + ' 00000 n \n';
    out += 'trailer\n<< /Size ' + (N + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    Hub.baixarBlob(new Blob([out], { type: 'application/pdf' }), arquivo);
  }
  Hub.pdf = function () { var a = arguments; Hub.carregando(true, 'Gerando o PDF…'); return new Promise(function (ok) { setTimeout(ok, 450); }).then(function () { try { gerarPdf.apply(null, a); } finally { Hub.carregando(false); } }); };
  Hub.excel = function (nome, abas) { Hub.carregando(true, 'Gerando a planilha…'); return new Promise(function (ok) { setTimeout(ok, 450); }).then(function () { try { XLSXLite.download(nome, abas); } finally { Hub.carregando(false); } }); };
})();
