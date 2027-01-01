/* Login animado: abertura com a borboleta, ondas e, no computador, o sistema em demonstração. */
(function () {
  var tela = document.getElementById('entrada'); if (!tela) return;
  var abriu = false, modo = '';
  var B = '<span class="la-b" aria-hidden="true"><i class="asa e"></i><i class="asa d"></i></span>';
  var onda = function (d, c) { return '<path class="' + c + '" d="' + d + '"/>'; };
  var ONDAS = '<svg class="la-ondas" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">' +
    onda('M0 40Q150 0 300 40T600 40T900 40T1200 40T1500 40V90H0Z', 'o1') + onda('M0 55Q150 20 300 55T600 55T900 55T1200 55T1500 55V90H0Z', 'o2') + onda('M0 70Q150 45 300 70T600 70T900 70T1200 70T1500 70V90H0Z', 'o3') + '</svg>';
  var linha = function (a, b, c) { return '<div class="la-l"><b>' + a + '</b><span>' + b + '</span><em>' + c + '</em></div>'; };
  var DEMO = '<div class="la-demo" aria-hidden="true">' +
    '<div class="la-c"><h4>Hoje</h4>' + linha('09:00', 'Sessão', 'Realizada') + linha('10:00', 'Sessão online', 'Agendada') + linha('14:00', 'Sessão', 'Agendada') + '</div>' +
    '<div class="la-c"><h4>Agenda</h4><div class="la-g">' + Array(22).join('<i></i>') + '</div></div>' +
    '<div class="la-c"><h4>Financeiro</h4><div class="la-bar"><i style="height:35%"></i><i style="height:55%"></i><i style="height:45%"></i><i style="height:75%"></i><i style="height:60%"></i><i style="height:95%"></i></div></div></div>';
  function abertura() {
    var carregando = document.getElementById('carregando');
    if (carregando && carregando.classList.contains('on')) return setTimeout(abertura, 150);
    if (tela.hidden) return;
    var s = document.createElement('div'); s.id = 'la-abre'; s.innerHTML = '<div>' + B + '<b>HUB psicologia</b></div>' + ONDAS;
    document.body.appendChild(s); setTimeout(function () { s.remove(); }, 2300);
  }
  function montar() {
    if (tela.hidden) return;
    var hero = tela.querySelector('.hero'), form = tela.querySelector('.form-in');
    if (!abriu && (hero || form)) { abriu = true; abertura(); }
    if (hero && !hero.querySelector('.la-ondas')) {
      var prev = hero.querySelector('.prev'); if (prev) prev.innerHTML = DEMO;
      hero.insertAdjacentHTML('beforeend', B + ONDAS);
    }
    if (form && !form.classList.contains('la-sobe')) {
      form.classList.add('la-sobe');
      var titulo = (form.querySelector('h2') || {}).textContent;
      if (modo && modo !== titulo) { var v = document.createElement('div'); v.id = 'la-troca'; document.body.appendChild(v); setTimeout(function () { v.remove(); }, 750); }
      modo = titulo;
    }
  }
  new MutationObserver(montar).observe(tela, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  montar();
})();
