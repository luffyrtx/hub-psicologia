-- Corrige o erro 42703 na sincronização (banco criado por uma versão antiga).
-- Supabase → SQL Editor → New query → cole tudo → Run. Não apaga nenhum dado.
create or replace function public.tg_atualizado() returns trigger language plpgsql as $$
begin new.atualizado_em := now(); return new; end $$;

do $$ declare t text; begin
  foreach t in array array['pacientes','sessoes','pagamentos','documentos_paciente','planos','anexos'] loop
    execute format('alter table public.%I add column if not exists atualizado_em timestamptz not null default now()', t);
    execute format('drop trigger if exists atualizado_%1$s on public.%1$I', t);
    execute format('create trigger atualizado_%1$s before update on public.%1$I for each row execute function public.tg_atualizado()', t);
  end loop;
end $$;

alter table public.pagamentos add column if not exists grupo uuid;
alter table public.pagamentos add column if not exists total numeric(10,2);

-- faz a API do Supabase enxergar as colunas novas na hora
notify pgrst, 'reload schema';

-- conferência: devem aparecer 6 linhas
select table_name from information_schema.columns
where table_schema = 'public' and column_name = 'atualizado_em'
  and table_name in ('pacientes','sessoes','pagamentos','documentos_paciente','planos','anexos')
order by 1;
