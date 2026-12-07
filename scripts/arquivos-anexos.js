/* Guarda os arquivos anexados (PDF, Word, Excel, imagens…) no próprio aparelho, em IndexedDB. */
(function () {
  function abrir() { return new Promise(function (ok, er) { var r = indexedDB.open('hub_arquivos', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { er(r.error); }; }); }
  function tx(modo, fn) { return abrir().then(function (db) { return new Promise(function (ok, er) { var t = db.transaction('f', modo), q = fn(t.objectStore('f')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { er(t.error); }; }); }); }
  Hub.arquivos = Hub.arquivosLocal = {
    salvar: function (id, b) { return tx('readwrite', function (s) { return s.put(b, id); }); },
    obter: function (id) { return tx('readonly', function (s) { return s.get(id); }); },
    apagar: function (id) { return tx('readwrite', function (s) { return s['delete'](id); }); },
    limpar: function () { return tx('readwrite', function (s) { return s.clear(); }); }
  };
})();
