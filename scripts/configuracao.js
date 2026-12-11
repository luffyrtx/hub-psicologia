/*
  CONFIGURAÇÃO DO HUB psicologia
  -------------------------------
  Modo demonstração (padrão): HUB_SUPABASE = null. Os dados ficam só neste navegador.
  Modo online: cole abaixo a URL e a chave pública do seu projeto Supabase
  (Supabase → Project Settings → API). Quem protege os dados são as regras do banco (RLS),
  por isso essa chave pode ficar no site. Passo a passo completo no LEIA-ME.md.

  Exemplo:
  window.HUB_SUPABASE = { url: 'https://xxxxxxxx.supabase.co', chave: 'sb_publishable_...' };
*/
window.HUB_SUPABASE = window.HUB_SUPABASE || null;
/* Lembretes no celular (opcional): chave PÚBLICA gerada por "node gerar-chaves-push.js". Veja o LEIA-ME. */
window.HUB_PUSH_PUBLICA = window.HUB_PUSH_PUBLICA || '';
window.Hub = { nome: 'HUB psicologia' };
