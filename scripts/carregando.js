/* Tela de carregamento: a borboleta bate as asas na cor escolhida. */
Hub.carregando = function (ligar, texto, cheio) {
  var e = document.getElementById('carregando');
  e.classList.toggle('on', !!ligar); e.classList.toggle('cheio', !!(ligar && cheio));
  document.getElementById('carregando-texto').textContent = texto || 'Carregando…';
};
Hub.comCarregamento = function (texto, tarefa, ms) {
  Hub.carregando(true, texto);
  return new Promise(function (ok) { setTimeout(ok, ms || 700); }).then(tarefa).then(function () { Hub.carregando(false); }, function (e) { Hub.carregando(false); throw e; });
};
/* Mostra a borboleta enquanto algo é salvo (no modo online, até o banco confirmar; no máximo 10 segundos). */
Hub.processando = function (texto, min) {
  Hub.carregando(true, texto || 'Salvando…');
  var fila = Hub.banco && Hub.banco.aguardar ? Hub.banco.aguardar() : Promise.resolve();
  return Promise.all([new Promise(function (ok) { setTimeout(ok, min || 500); }), fila]).then(function () { Hub.carregando(false); });
};
