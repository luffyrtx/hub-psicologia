/* Função da Vercel: lembretes por push. O texto NUNCA leva nome de paciente.
   GET|POST /api/push?a=cron   (com CRON_SECRET)  → lembrete antes da sessão e resumo do dia
   POST     /api/push?a=teste  (pessoa logada)    → manda um aviso de teste para os aparelhos dela
   Variáveis na Vercel: SUPABASE_URL, SUPABASE_SERVICE_KEY, VAPID_PUBLIC, VAPID_PRIVATE, VAPID_SUBJECT, CRON_SECRET */
const crypto = require('crypto');
const { send } = require('./_webpush.js');
const env = k => process.env[k] || '';
const vapid = () => ({ pub: env('VAPID_PUBLIC'), priv: env('VAPID_PRIVATE'), subject: env('VAPID_SUBJECT') || 'mailto:contato@exemplo.com' });
const base = () => env('SUPABASE_URL').replace(/\/$/, '');

async function rest(path, opt) {
  opt = opt || {};
  const r = await fetch(base() + '/rest/v1/' + path, {
    method: opt.method || 'GET',
    headers: Object.assign({ apikey: env('SUPABASE_SERVICE_KEY'), Authorization: 'Bearer ' + env('SUPABASE_SERVICE_KEY'), 'Content-Type': 'application/json' }, opt.headers || {}),
    body: opt.body ? JSON.stringify(opt.body) : undefined
  });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
  if (!r.ok) throw new Error('db ' + r.status);
  return j;
}
async function entregar(subs, payload) {
  let enviados = 0;
  await Promise.all(subs.map(async s => {
    try {
      const r = await send(s, payload, vapid());
      if (r.ok) enviados++; else if (r.gone) await rest('push_subs?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' }).catch(() => { });
    } catch (e) { }
  }));
  return enviados;
}
/* true só na primeira vez que a chave aparece (evita avisar duas vezes) */
async function novo(key) {
  const r = await rest('push_log', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: { key } }).catch(() => null);
  return !!(r && r.length);
}
const dia = ms => new Date(ms).toISOString().slice(0, 10);

async function cron(req, res) {
  const quer = env('CRON_SECRET'), veio = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(quer), c = Buffer.from(veio);
  if (!quer || a.length !== c.length || !crypto.timingSafeEqual(a, c)) return res.status(401).json({ error: 'não autorizado' });
  const subs = await rest('push_subs?select=uid,wid,endpoint,p256dh,auth,tz,antecedencia,resumo_hora&limit=5000');
  if (!subs || !subs.length) return res.status(200).json({ enviados: 0 });
  const wids = [...new Set(subs.map(s => s.wid))], agora = Date.now();
  /* só data e hora: o servidor nem lê o nome do paciente */
  const ss = await rest('sessoes?wid=in.(' + wids.join(',') + ')&status=eq.agendada&data=gte.' + dia(agora - 86400000) + '&data=lte.' + dia(agora + 2 * 86400000) + '&select=id,wid,data,hora&limit=5000') || [];
  let enviados = 0;
  for (const s of subs) {
    const minhas = ss.filter(x => x.wid === s.wid);
    for (const x of minhas) {
      const [Y, M, D] = x.data.split('-').map(Number), [h, mi] = x.hora.split(':').map(Number);
      const inicio = Date.UTC(Y, M - 1, D, h, mi) + s.tz * 60000, falta = inicio - agora;
      if (falta < 0 || falta > s.antecedencia * 60000) continue;
      if (!(await novo(s.uid + ':' + x.id + ':' + inicio))) continue;
      enviados += await entregar([s], { title: 'Sessão em ' + Math.max(1, Math.round(falta / 60000)) + ' min', body: 'Você tem uma sessão às ' + x.hora.slice(0, 5) + '.', url: '/', tag: 'sessao-' + x.id });
    }
    if (s.resumo_hora != null) {
      const local = new Date(agora - s.tz * 60000);
      if (local.getUTCHours() === s.resumo_hora && local.getUTCMinutes() < 10) {
        const d = local.toISOString().slice(0, 10), qtd = minhas.filter(x => x.data === d).length;
        if (qtd && await novo(s.uid + ':resumo:' + d)) enviados += await entregar([s], { title: 'Bom dia!', body: 'Hoje você tem ' + qtd + (qtd === 1 ? ' sessão.' : ' sessões.'), url: '/', tag: 'resumo' });
      }
    }
  }
  await rest('push_log?at=lt.' + new Date(agora - 3 * 86400000).toISOString(), { method: 'DELETE' }).catch(() => { });
  res.status(200).json({ enviados });
}
async function teste(req, res) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok) return res.status(401).json({ error: 'login necessário' });
  const ur = await fetch(base() + '/auth/v1/user', { headers: { apikey: env('SUPABASE_SERVICE_KEY'), Authorization: 'Bearer ' + tok } });
  if (!ur.ok) return res.status(401).json({ error: 'sessão inválida' });
  const eu = await ur.json();
  if (!/^[0-9a-f-]{36}$/i.test(String(eu.id))) return res.status(401).json({ error: 'sessão inválida' });
  const subs = await rest('push_subs?uid=eq.' + eu.id + '&select=endpoint,p256dh,auth');
  res.status(200).json({ enviados: await entregar(subs || [], { title: 'Aviso de teste', body: 'Os lembretes estão funcionando neste aparelho.', url: '/', tag: 'teste' }) });
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!env('SUPABASE_URL') || !env('SUPABASE_SERVICE_KEY') || !env('VAPID_PRIVATE')) return res.status(503).json({ error: 'push não configurado' });
    const a = (req.query && req.query.a) || new URL(req.url, 'http://x').searchParams.get('a');
    if (a === 'cron') return await cron(req, res);
    if (a === 'teste' && req.method === 'POST') return await teste(req, res);
    return res.status(405).json({ error: 'pedido inválido' });
  } catch (e) { res.status(500).json({ error: 'falha' }); }
};
