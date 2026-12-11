/* Onde os dados ficam guardados no aparelho.
   Programa do Windows: arquivos criptografados na pasta que a psicóloga escolheu.
   Navegador ou celular: IndexedDB (dentro do próprio navegador). */
(function () {
  var D = window.hubDesktop; Hub.desktop = !!D;
  var okR = function (r) { if (!r || r.erro) { var e = new Error('disco'); e.codigo = r && r.erro; throw e; } return r; };
  if (D) {
    Hub.disco = {
      info: function () { return D.info().then(okR); },
      ler: function (k) { return D.ler(k).then(function (r) { if (r && r.erro === 'chave') { Hub.discoChavePerdida = true; return null; } okR(r); return r.valor == null ? null : JSON.parse(r.valor); }); },
      gravar: function (k, v) { return D.gravar(k, JSON.stringify(v)).then(okR); },
      gravarSinc: function (k, v) { var r = D.gravarSinc(k, JSON.stringify(v)); return !!(r && r.ok); },
      apagar: function (k) { return D.apagar(k).then(okR); },
      lerArq: function (k) { return D.lerArq(k).then(function (r) { return r && !r.erro && r.valor ? new Blob([r.valor]) : null; }); },
      gravarArq: function (k, blob) { return blob.arrayBuffer().then(function (ab) { return D.gravarArq(k, new Uint8Array(ab)); }).then(okR); },
      apagarArq: function (k) { return D.apagarArq(k).then(okR); },
      limpar: function () { return D.limpar().then(okR); }
    };
    Hub.arquivos = Hub.arquivosLocal = { salvar: Hub.disco.gravarArq, obter: Hub.disco.lerArq, apagar: Hub.disco.apagarArq, limpar: Hub.disco.limpar };
    return;
  }
  var db = null;
  function abrir() { return db || (db = new Promise(function (ok, er) { var r = indexedDB.open('hub_disco', 1); r.onupgradeneeded = function () { r.result.createObjectStore('k'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { er(r.error); }; })); }
  function tx(modo, fn) { return abrir().then(function (d) { return new Promise(function (ok, er) { var t = d.transaction('k', modo), q = fn(t.objectStore('k')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { er(t.error); }; }); }); }
  Hub.disco = {
    info: function () { return Promise.resolve({ ok: true, pasta: null }); },
    ler: function (k) { return tx('readonly', function (s) { return s.get('d:' + k); }).then(function (v) { return v === undefined ? null : v; }); },
    gravar: function (k, v) { return tx('readwrite', function (s) { return s.put(v, 'd:' + k); }); },
    gravarSinc: null,
    apagar: function (k) { return tx('readwrite', function (s) { return s['delete']('d:' + k); }); },
    lerArq: function (k) { return tx('readonly', function (s) { return s.get('a:' + k); }).then(function (v) { return v || null; }); },
    gravarArq: function (k, b) { return tx('readwrite', function (s) { return s.put(b, 'a:' + k); }); },
    apagarArq: function (k) { return tx('readwrite', function (s) { return s['delete']('a:' + k); }); },
    limpar: function () { return tx('readwrite', function (s) { return s.clear(); }); }
  };
})();
