/* Foto de perfil e logo: lê a imagem, reduz e guarda no aparelho. */
Hub.imgSegura = function (u) { return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(u || '') ? u : ''; };
Hub.lerImagem = function (arquivo, max, quadrado, aoPronto) {
  if (!arquivo || !/^image\/(png|jpeg|webp)$/.test(arquivo.type)) { Hub.aviso('Use uma imagem PNG, JPG ou WebP.'); return; }
  if (arquivo.size > 8 * 1024 * 1024) { Hub.aviso('A imagem é grande demais (máximo 8 MB).'); return; }
  var r = new FileReader();
  r.onload = function () {
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas'), g = c.getContext('2d');
      if (quadrado) { g.fillStyle = '#fff'; g.fillRect(0, 0, max, max); var s = Math.min(im.width, im.height); c.width = c.height = max; g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, max, max); }
      else { var e = Math.min(1, max / Math.max(im.width, im.height)); c.width = Math.round(im.width * e); c.height = Math.round(im.height * e); g.drawImage(im, 0, 0, c.width, c.height); }
      var tipo = arquivo.type === 'image/png' && !quadrado ? 'image/png' : 'image/jpeg', u = c.toDataURL(tipo, 0.86);
      while (u.length > 250000 && c.width > 60) { var t = document.createElement('canvas'); t.width = Math.round(c.width * 0.75); t.height = Math.round(c.height * 0.75); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); c = t; u = c.toDataURL(tipo, 0.8); }
      aoPronto(u);
    };
    im.onerror = function () { Hub.aviso('Não consegui abrir essa imagem.'); };
    im.src = r.result;
  };
  r.readAsDataURL(arquivo);
};
