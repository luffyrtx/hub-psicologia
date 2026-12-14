/*
  ==========================================================================
   CONFIGURAÇÃO DO HUB psicologia  —  é o ÚNICO arquivo que você precisa editar
  ==========================================================================
   1) Abra o seu projeto no Supabase  →  Project Settings  →  API.
   2) Copie o "Project URL" e cole entre as aspas de  url  (abaixo).
   3) Copie a chave "anon" (ou "publishable") e cole entre as aspas de  chave.
      ATENÇÃO: NUNCA use a chave "service_role" ou "secret" aqui. Ela é secreta.
   4) Salve o arquivo.
        • Site (Vercel/GitHub): suba este arquivo na pasta  scripts/  e faça o deploy.
        • Windows: coloque este mesmo arquivo AO LADO do "HUB psicologia.exe".
   Pronto: o sistema passa a pedir e-mail e senha para entrar.
*/
window.HUB_SUPABASE = window.HUB_SUPABASE || {
  url: 'https://pyszkvmuwbrydpkjptjt.supabase.co',      // exemplo:  'https://abcdefghijklm.supabase.co'
  chave: 'sb_publishable_sbMsaMpgFfjplckj55B2nw_hMRsSaLh'     // exemplo:  'sb_publishable_xxxxxxxx'   ou   'eyJhbGciOi...'
};

/* Lembretes no celular (opcional). Deixe vazio se não for usar. */
window.HUB_PUSH_PUBLICA = window.HUB_PUSH_PUBLICA || '';

/* Só para testar o sistema sem conta (dados ficam só no aparelho). Deixe false em uso real. */
window.HUB_MODO_DEMONSTRACAO = window.HUB_MODO_DEMONSTRACAO || false;

window.Hub = { nome: 'HUB psicologia' };
