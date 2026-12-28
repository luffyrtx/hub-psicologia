/* Personalizações do visual. Valem só neste aparelho (cada pessoa ajusta o seu). */
(function () {
  var PADRAO = { letra: 'normal', fonte: 'moderna', compacto: false, barra: 'acompanha', marca: 'moderna', logo: 'caixa', fundo: 'liso', cantos: 'normal', icones: true, sinc: true, ajuda: true, nome: true };
  function ler() {
    var o = {}; try { o = JSON.parse(localStorage.getItem('hub_visual')) || {}; } catch (e) { }
    return Object.assign({}, PADRAO, o);
  }
  function aplicar() {
    var v = ler(), d = document.documentElement.dataset;
    Object.keys(PADRAO).forEach(function (k) { d[k === 'marca' ? 'fontemarca' : k] = String(v[k]); });
  }
  Hub.visual = ler;
  Hub.mudarVisual = function (k, valor) {
    var o = ler(); o[k] = valor;
    try { localStorage.setItem('hub_visual', JSON.stringify(o)); } catch (e) { }
    aplicar();
  };
  aplicar();
})();
