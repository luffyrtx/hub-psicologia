/* Armazenamento do modo demonstração (neste navegador). No modo online, nuvem.js troca isto pelo Supabase com a mesma interface. */
(function () {
  var K = 'hub_', TABELAS = ['pacientes', 'sessoes', 'pagamentos', 'documentos'], CLINICO = ['planos', 'historico', 'anexos'];
  Hub.bancoLocal = Hub.banco = {
    ler: function (t) { try { return JSON.parse(localStorage.getItem(K + t)) || []; } catch (e) { return []; } },
    gravar: function (t, l) { localStorage.setItem(K + t, JSON.stringify(l)); },
    salvar: function (t, o) {
      var l = this.ler(t);
      if (!o.id) { o.id = Hub.id(); l.push(o); } else { var i = l.findIndex(function (x) { return x.id === o.id; }); if (i < 0) l.push(o); else l[i] = o; }
      this.gravar(t, t === 'historico' ? l.slice(-500) : l); return o;
    },
    apagar: function (t, id) { this.gravar(t, this.ler(t).filter(function (x) { return x.id !== id; })); },
    /* Excluir paciente leva junto sessões, pagamentos, plano, anexos e documentos. */
    apagarPaciente: function (id) {
      var self = this, pl = self.ler('planos').filter(function (x) { return x.pacienteId === id; });
      self.ler('anexos').filter(function (a) { return pl.some(function (x) { return x.id === a.planoId; }); }).forEach(function (a) { Hub.arquivos.apagar('prontuario/' + a.id); });
      self.ler('documentos').filter(function (d) { return d.pacienteId === id; }).forEach(function (d) { Hub.arquivos.apagar('documentos/' + d.id); });
      self.gravar('anexos', self.ler('anexos').filter(function (a) { return !pl.some(function (x) { return x.id === a.planoId; }); }));
      ['documentos', 'sessoes', 'pagamentos', 'planos'].forEach(function (t) { self.gravar(t, self.ler(t).filter(function (x) { return x.pacienteId !== id; })); });
      self.apagar('pacientes', id);
    },
    conta: function () { try { return JSON.parse(localStorage.getItem(K + 'conta')); } catch (e) { return null; } },
    salvarConta: function (c) { localStorage.setItem(K + 'conta', JSON.stringify(c)); },
    /* A cópia comum NÃO leva o prontuário. Só com completo = true. O PIN nunca sai. */
    tudo: function (completo) {
      var o = { conta: Object.assign({}, this.conta()) }; delete o.conta.pin;
      TABELAS.concat(completo ? CLINICO : []).forEach(function (t) { o[t] = Hub.banco.ler(t); }); return o;
    },
    tabelas: TABELAS.concat(CLINICO),
    limpar: function () { TABELAS.concat(CLINICO, 'conta').forEach(function (t) { localStorage.removeItem(K + t); }); if (Hub.arquivos) Hub.arquivos.limpar(); }
  };
})();
