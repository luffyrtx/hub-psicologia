/* Paleta de cores, tema e a tela dividida de entrada. No modo demonstração, também cria o espaço sem login. */
Hub.paletas = [['Rosa', '#D6336C'], ['Coral', '#E8590C'], ['Terracota', '#B5573A'], ['Sálvia', '#4F8A6E'], ['Petróleo', '#0A7C86'], ['Azul', '#2F6DB5'], ['Lavanda', '#7A57C2']];
Hub.escuroAgora = function (c) { return c.tema === 'escuro' || (c.tema !== 'claro' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); };
Hub.aplicarTema = function (c) {
  var r = document.documentElement, foto = Hub.imgSegura(c.foto), logo = Hub.imgSegura(c.logo), av = document.getElementById('avatar'), box = document.getElementById('logo-marca'), ld = document.getElementById('ld-logo');
  r.style.setProperty('--accent', c.cor || '#D6336C');
  if (c.tema === 'claro') r.dataset.theme = 'light'; else if (c.tema === 'escuro') r.dataset.theme = 'dark'; else delete r.dataset.theme;
  var nome = c.consultorio || Hub.nome, marca = document.getElementById('marca');  /* no topo cabem até 18 letras */
  marca.textContent = nome.length > 18 ? nome.slice(0, 17).trim() + '…' : nome; marca.title = nome;
  av.innerHTML = ''; if (foto) { var im = new Image(); im.src = foto; im.alt = ''; av.appendChild(im); } else av.textContent = Hub.iniciais(c.nome);
  box.innerHTML = ''; box.classList.toggle('tem-logo', !!logo);
  if (logo) { var i2 = new Image(); i2.src = logo; i2.alt = ''; i2.className = 'logo-img'; box.appendChild(i2); } else box.innerHTML = '<i class="borb branca"></i>';
  if (logo) ld.src = logo; ld.hidden = !logo; document.getElementById('carregando').classList.toggle('com-logo', !!logo);
  document.querySelectorAll('.tema-ic').forEach(function (s) { s.innerHTML = Hub.ic(Hub.escuroAgora(c) ? 'sun' : 'moon'); });
  document.title = c.consultorio || Hub.nome;
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c.cor || '#D6336C';
};
Hub.amostras = function (atual) {
  return Hub.paletas.map(function (p) { return '<label class="amostra" title="' + p[0] + '"><input type="radio" name="cor" value="' + p[1] + '"' + (p[1] === atual ? ' checked' : '') + '><span style="background:' + p[1] + '"></span></label>'; }).join('');
};
Hub.layoutEntrada = function (form) {
  var e = document.getElementById('entrada'); e.hidden = false;
  e.innerHTML = '<div class="entrada-grid"><aside class="hero"><div class="hero-marca"><span class="logo"><i class="borb branca"></i></span><b>HUB psicologia</b></div>' +
    '<h1>Sua agenda, seus pacientes e seus pagamentos num só lugar.</h1><p>Veja quantas sessões cada paciente já fez, quantas faltam e o que está em aberto.</p>' +
    '<div class="prev"><div class="prev-barra"><i></i><i></i><i></i><b>Hoje</b></div><div class="prev-corpo"><div class="prev-sess"><b>09:00</b><span>Sessão</span><em class="pill ok">Realizada</em></div><div class="prev-sess"><b>10:00</b><span>Sessão online</span><em class="pill run">Agendada</em></div>' +
    '<div class="prev-graf"><i style="--h:35%"></i><i style="--h:55%"></i><i style="--h:45%"></i><i style="--h:80%"></i><i style="--h:65%"></i></div></div></div><div class="hero-leg">Organização sem complicação</div></aside>' +
    '<div class="entrada-form">' + form + '</div></div>';
  e.querySelectorAll('input[name=cor]').forEach(function (i) { i.addEventListener('change', function () { Hub.aplicarTema({ cor: i.value }); }); });
  return e;
};
Hub.telaPrimeiroAcesso = function () {
  Hub.aplicarTema({ cor: '#D6336C' });
  var e = Hub.layoutEntrada('<form id="f-conta" class="form-in"><h2>Criar meu espaço</h2><p class="sub">Modo demonstração: nada sai deste navegador. Leva menos de um minuto.</p>' +
    '<label>Seu nome<input id="f-nome" required maxlength="80" autocomplete="name"></label>' +
    '<label>Nome do consultório (ou o seu nome)<input id="f-consultorio" required maxlength="80"></label>' +
    '<label>Você atende como<select id="f-tipo">' + Hub.opt('pf', 'Pessoa física') + Hub.opt('cnpj', 'Empresa (CNPJ)') + '</select></label>' +
    '<label>Cor do seu espaço</label><div class="cores">' + Hub.amostras('#D6336C') + '</div><button class="btn primary block grande" id="f-criar">Criar meu espaço</button></form>');
  document.getElementById('f-conta').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var c = { nome: document.getElementById('f-nome').value.trim(), consultorio: document.getElementById('f-consultorio').value.trim(), tipo: document.getElementById('f-tipo').value, cor: ev.target.cor.value, tema: 'auto' };
    if (!c.nome || !c.consultorio) { Hub.aviso('Preencha os dois nomes.'); return; }
    Hub.comCarregamento('Criando seu espaço…', function () { Hub.banco.salvarConta(c); e.hidden = true; Hub.entrar(); Hub.aviso('Espaço criado. Bem-vinda!'); });
  });
};
