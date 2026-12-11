-- Rode DEPOIS do criar-banco.sql e confira o resultado (nenhuma linha pode ficar com "ERRO").
select tablename as tabela,
       case when rowsecurity then 'ok: proteção ligada' else 'ERRO: proteção desligada' end as protecao
from pg_tables where schemaname = 'public'
  and tablename in ('workspaces','profiles','pins','pacientes','sessoes','pagamentos','documentos_paciente','planos','anexos','historico_acessos','convites','auditoria','push_subs','push_log')
order by 1;

select count(*) as regras_criadas,
       case when count(*) >= 17 then 'ok' else 'ERRO: faltam regras' end as situacao
from pg_policies where schemaname = 'public' or (schemaname = 'storage' and policyname like 'hub_%');

select id as pasta_de_arquivos, case when public then 'ERRO: pública' else 'ok: privada' end as situacao from storage.buckets where id = 'hub-anexos';

select count(*) as gatilho_de_cadastro, case when count(*) = 1 then 'ok' else 'ERRO' end as situacao
from pg_trigger where tgname = 'hub_novo_usuario';

select count(*) as colunas_novas, case when count(*) = 3 then 'ok' else 'ERRO: rode o criar-banco.sql de novo' end as situacao
from information_schema.columns where table_schema = 'public'
  and ((table_name = 'sessoes' and column_name = 'atualizado_em') or (table_name = 'pagamentos' and column_name in ('atualizado_em', 'grupo')));

