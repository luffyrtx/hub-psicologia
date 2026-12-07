/* Gera as chaves VAPID do push. Rode UMA vez:  node gerar-chaves-push.js  */
const { newVapid } = require('./api/_webpush.js');
const k = newVapid();
console.log('\nChave PÚBLICA  (vai em scripts/configuracao.js, em HUB_PUSH_PUBLICA, e na Vercel como VAPID_PUBLIC):\n' + k.pub);
console.log('\nChave PRIVADA  (só no Vercel, como VAPID_PRIVATE — nunca no código):\n' + k.priv + '\n');
