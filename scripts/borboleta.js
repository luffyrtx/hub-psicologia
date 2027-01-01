/* No computador, o mouse vira uma borboleta que voa até o local deixando um rastro de brilho. */
(function () {
  var toque = !window.matchMedia('(hover: hover) and (pointer: fine)').matches, some = 0, ini = null;
  var b = document.createElement('div'); b.id = 'mb'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<i class="asa e"></i><i class="asa d"></i>';
  var ponto = document.createElement('div'); ponto.id = 'mb-ponto';
  document.body.appendChild(b); document.body.appendChild(ponto);
  var x = 0, y = 0, px = 0, py = 0, voando = false, ultimo = 0;
  var ligado = function () { return localStorage.getItem('hub_borboleta') !== 'nao'; };
  function mostrar(sim) {
    document.documentElement.classList.toggle('mb-on', sim);
    b.style.display = ponto.style.display = sim ? 'block' : 'none';
  }
  function voar(t) {
    var dx = x - px, dy = y - py;
    px += dx * .22; py += dy * .22;
    b.style.transform = 'translate(' + (px - 17) + 'px,' + (py - 6) + 'px) rotate(' + Math.max(-35, Math.min(35, dx * .5)) + 'deg)';
    var longe = Math.abs(dx) + Math.abs(dy) > 2;
    if (longe && t - ultimo > 35) {
      ultimo = t; var p = document.createElement('i'); p.className = 'mb-po';
      p.style.left = (px + Math.random() * 12 - 6) + 'px'; p.style.top = (py + 8 + Math.random() * 10 - 5) + 'px';
      document.body.appendChild(p); setTimeout(function () { p.remove(); }, 650);
    }
    voando = longe; if (longe) requestAnimationFrame(voar);
    else if (toque) some = setTimeout(function () { b.style.display = 'none'; }, 700);
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !ligado()) return;
    x = e.clientX; y = e.clientY;
    if (b.style.display !== 'block') { px = x; py = y; mostrar(true); }
    ponto.style.left = x + 'px'; ponto.style.top = y + 'px';
    if (!voando) { voando = true; requestAnimationFrame(voar); }
  });
  /* no celular: só em toque rápido (rolar a tela não conta) e sem atrapalhar o botão tocado */
  document.addEventListener('pointerdown', function (e) { ini = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; }, true);
  document.addEventListener('pointerup', function (e) {
    if (!ini || !ligado() || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 10) return;
    clearTimeout(some);
    if (b.style.display !== 'block') {
      if (!px && !py) { px = window.innerWidth - 40; py = window.innerHeight - 120; }
      b.style.display = 'block';
    }
    x = e.clientX; y = e.clientY - 14;
    if (!voando) { voando = true; requestAnimationFrame(voar); }
  }, true);
  document.documentElement.addEventListener('mouseleave', function () { mostrar(false); });
  window.HubBorboleta = function (sim) { localStorage.setItem('hub_borboleta', sim ? 'sim' : 'nao'); if (!sim) mostrar(false); };
})();
