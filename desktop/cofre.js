/* Cofre de arquivos do HUB para Windows: guarda os dados na pasta que a psicóloga escolheu, criptografados (AES-256-GCM).
   Sem dependências. Escrita em duas etapas (arquivo temporário + renomear) e uma cópia anterior (.bak) dos dados. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const LIM = { dados: 80 * 1024 * 1024, arqs: 16 * 1024 * 1024 }, VALIDA = /^[A-Za-z0-9:_\/.\-]{1,200}$/;
const erro = (codigo, msg) => Object.assign(new Error(msg || codigo), { codigo });

class Cofre {
  constructor(pasta, chave) {
    this.pasta = pasta; this.chave = chave && chave.length === 32 ? chave : null;
    this.dir = { dados: path.join(pasta, 'dados'), arqs: path.join(pasta, 'arquivos') };
    fs.mkdirSync(this.dir.dados, { recursive: true }); fs.mkdirSync(this.dir.arqs, { recursive: true });
    fs.accessSync(pasta, fs.constants.W_OK);
  }
  nome(chave) {
    if (typeof chave !== 'string' || !VALIDA.test(chave) || chave.includes('..')) throw erro('chave-invalida', 'nome de arquivo inválido');
    return chave.slice(0, 40).replace(/[:\/.]/g, '_') + '~' + crypto.createHash('sha1').update(chave).digest('hex').slice(0, 8) + '.hub';
  }
  caminho(tipo, chave) { return path.join(this.dir[tipo], this.nome(chave)); }
  cifrar(buf) {
    if (!this.chave) return Buffer.concat([Buffer.from('HUB0'), buf]);
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', this.chave, iv), ct = Buffer.concat([c.update(buf), c.final()]);
    return Buffer.concat([Buffer.from('HUB1'), iv, c.getAuthTag(), ct]);
  }
  abrir(buf) {
    const m = buf.subarray(0, 4).toString('latin1');
    if (m === 'HUB0') return buf.subarray(4);
    if (m !== 'HUB1' || buf.length < 33) throw erro('formato', 'arquivo em formato desconhecido');
    if (!this.chave) throw erro('chave', 'sem a chave de proteção');
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', this.chave, buf.subarray(4, 16)); d.setAuthTag(buf.subarray(16, 32));
      return Buffer.concat([d.update(buf.subarray(32)), d.final()]);
    } catch (e) { throw erro('chave', 'não foi possível abrir (chave diferente ou arquivo alterado)'); }
  }
  gravar(tipo, chave, dados) {
    const buf = Buffer.isBuffer(dados) ? dados : Buffer.from(dados);
    if (buf.length > LIM[tipo]) throw erro('grande', 'arquivo grande demais');
    const alvo = this.caminho(tipo, chave), tmp = alvo + '.tmp', fd = fs.openSync(tmp, 'w');
    try { fs.writeSync(fd, this.cifrar(buf)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (tipo === 'dados' && fs.existsSync(alvo)) fs.copyFileSync(alvo, alvo + '.bak');
    fs.renameSync(tmp, alvo);
  }
  ler(tipo, chave) {
    const alvo = this.caminho(tipo, chave);
    if (!fs.existsSync(alvo)) return null;
    try { return this.abrir(fs.readFileSync(alvo)); }
    catch (e) {
      if (tipo === 'dados' && fs.existsSync(alvo + '.bak')) { try { return this.abrir(fs.readFileSync(alvo + '.bak')); } catch (x) { } }
      throw e;
    }
  }
  apagar(tipo, chave) { const a = this.caminho(tipo, chave); [a, a + '.bak', a + '.tmp'].forEach(f => { try { fs.unlinkSync(f); } catch (e) { } }); }
  limpar() { ['dados', 'arqs'].forEach(t => fs.readdirSync(this.dir[t]).forEach(f => { if (/\.hub(\.bak|\.tmp)?$/.test(f)) fs.unlinkSync(path.join(this.dir[t], f)); })); }
  /* Copia tudo para outra pasta (a antiga não é apagada). Devolve quantos arquivos foram copiados. */
  mover(nova) {
    const n = new Cofre(nova, this.chave); let c = 0;
    ['dados', 'arqs'].forEach(t => fs.readdirSync(this.dir[t]).forEach(f => {
      if (!/\.hub(\.bak)?$/.test(f)) return; const de = path.join(this.dir[t], f), para = path.join(n.dir[t], f);
      fs.copyFileSync(de, para); if (fs.statSync(de).size !== fs.statSync(para).size) throw erro('copia', 'a cópia não confere'); c++;
    }));
    return c;
  }
  quantos() { return ['dados', 'arqs'].reduce((s, t) => s + fs.readdirSync(this.dir[t]).filter(f => /\.hub$/.test(f)).length, 0); }
}
module.exports = { Cofre, erro, LIM };
