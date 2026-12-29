/* Roda sozinho na Vercel a cada envio: numera a versão e monta as novidades a partir dos commits. */
'use strict';
const fs = require('fs'), { execSync } = require('child_process');
let log = '';
try { log = execSync('git log -10 --format=%ct%x1f%B%x1e').toString(); } catch (e) { }
if (!log) log = Math.floor(Date.now() / 1000) + '\x1f' + (process.env.VERCEL_GIT_COMMIT_MESSAGE || '');
const historico = log.split('\x1e').filter(s => s.includes('\x1f')).map((s, i) => {
  const [t, corpo] = s.trim().split('\x1f');
  const itens = (corpo || '').split('\n').map(l => /^\s*[-*]?\s*(novo|melhoria|corre[cç][aã]o|aviso)\s*:\s*(.+)/i.exec(l)).filter(Boolean)
    .map(m => ({ tipo: { n: 'Novo', m: 'Melhoria', c: 'Correção', a: 'Aviso' }[m[1][0].toLowerCase()], texto: m[2].trim() }));
  if (!itens.length && i === 0) itens.push({ tipo: 'Melhoria', texto: 'Melhorias e correções gerais.' });
  return { versao: Math.floor(t / 60), data: new Date(t * 1000).toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' }), itens };
}).filter(v => v.itens.length);
const versao = historico[0].versao;
fs.writeFileSync('version.json', JSON.stringify({ versao, historico }));
fs.writeFileSync('sw.js', fs.readFileSync('sw.js', 'utf8').replace(/hub-v\d+/, 'hub-v' + versao));
console.log('Versão ' + versao + ' preparada.');
