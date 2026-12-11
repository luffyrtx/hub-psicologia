-- =====================================================================
-- HUB psicologia — criação do banco no Supabase
-- Pode rodar quantas vezes quiser: ele só cria o que ainda não existe e
-- atualiza as regras de segurança. Use também para atualizar versões novas.
-- Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
-- =====================================================================

-- 1) Consultórios (cada psicóloga é um consultório isolado) ------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Meu consultório' check (char_length(nome) between 1 and 120),
  tipo text not null default 'pf' check (tipo in ('pf','cnpj')),
  cor text not null default '#D6336C' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  crp text check (char_length(crp) <= 30),
  doc text check (char_length(doc) <= 20),
  valor_padrao numeric(10,2) check (valor_padrao >= 0),
  logo text check (char_length(logo) <= 300000),
  politica text check (char_length(politica) <= 20000),
  guarda_anos int not null default 20 check (guarda_anos between 5 and 99),
  criado_em timestamptz not null default now()
);

-- 2) Pessoas que usam o consultório (psicóloga ou secretária) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  wid uuid not null references public.workspaces(id) on delete cascade,
  papel text not null default 'psicologa' check (papel in ('psicologa','secretaria')),
  nome text not null default '' check (char_length(nome) <= 80),
  email text,
  foto text check (char_length(foto) <= 300000),
  tema text not null default 'auto' check (tema in ('auto','claro','escuro')),
  aceite_em timestamptz,
  criado_em timestamptz not null default now()
);
create index if not exists profiles_wid_idx on public.profiles (wid);
create unique index if not exists profiles_uma_psicologa on public.profiles (wid) where papel = 'psicologa';

-- PIN do prontuário (só o hash; só a própria pessoa enxerga)
create table if not exists public.pins (
  id uuid primary key references auth.users(id) on delete cascade,
  sal text not null,
  hash text not null
);

-- 3) Funções que dizem "quem sou eu" (usadas nas regras de segurança) --
create or replace function public.meu_wid() returns uuid
language sql stable security definer set search_path = '' as $$
  select wid from public.profiles where id = auth.uid()
$$;
create or replace function public.sou_psicologa() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select papel = 'psicologa' from public.profiles where id = auth.uid()), false)
$$;
revoke execute on function public.meu_wid(), public.sou_psicologa() from public, anon;
grant execute on function public.meu_wid(), public.sou_psicologa() to authenticated;

-- 4) Dados administrativos ----------------------------------------------
create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  contato text check (char_length(contato) <= 120),
  nasc date,
  resp text check (char_length(resp) <= 120),
  valor numeric(10,2) check (valor >= 0),
  forma text not null default 'Pix' check (forma in ('Pix','Dinheiro','Cartão','Transferência')),
  contratadas int check (contratadas between 0 and 200),
  status text not null default 'ativo' check (status in ('ativo','em pausa','alta')),
  obs text check (char_length(obs) <= 500),
  exemplo boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, wid)
);
create index if not exists pacientes_wid_idx on public.pacientes (wid);

create table if not exists public.sessoes (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  paciente_id uuid not null,
  data date not null,
  hora time not null,
  min int not null default 50 check (min between 5 and 300),
  modalidade text not null default 'presencial' check (modalidade in ('presencial','online')),
  status text not null default 'agendada' check (status in ('agendada','realizada','falta','justificada','remarcada','cancelada')),
  link text check (link is null or (char_length(link) <= 200 and link ~ '^https://')),
  serie uuid,
  exemplo boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (id, wid),
  foreign key (paciente_id, wid) references public.pacientes (id, wid) on delete cascade
);
create index if not exists sessoes_wid_data_idx on public.sessoes (wid, data);
create index if not exists sessoes_paciente_idx on public.sessoes (paciente_id);

create table if not exists public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  paciente_id uuid not null,
  valor numeric(10,2) not null check (valor > 0),
  data date not null,
  forma text not null default 'Pix' check (forma in ('Pix','Dinheiro','Cartão','Transferência')),
  pago boolean not null default false,
  descricao text check (char_length(descricao) <= 120),
  recibo boolean not null default false,
  exemplo boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (id, wid),
  foreign key (paciente_id, wid) references public.pacientes (id, wid) on delete cascade
);
create index if not exists pagamentos_wid_data_idx on public.pagamentos (wid, data);
create index if not exists pagamentos_paciente_idx on public.pagamentos (paciente_id);

create table if not exists public.documentos_paciente (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  paciente_id uuid not null,
  categoria text not null default 'termo' check (categoria in ('termo','contrato','outro')),
  nome text not null check (char_length(nome) <= 120),
  tipo text check (char_length(tipo) <= 120),
  tamanho bigint not null default 0 check (tamanho between 0 and 10485760),
  caminho text not null,
  criado_em timestamptz not null default now(),
  unique (id, wid),
  foreign key (paciente_id, wid) references public.pacientes (id, wid) on delete cascade
);
create index if not exists documentos_paciente_idx on public.documentos_paciente (paciente_id);

-- 5) Prontuário (SÓ a psicóloga enxerga) ---------------------------------
create table if not exists public.planos (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  sessao_id uuid not null,
  paciente_id uuid not null,
  pauta jsonb not null default '[]'::jsonb check (jsonb_typeof(pauta) = 'array'),
  atividades jsonb not null default '[]'::jsonb check (jsonb_typeof(atividades) = 'array'),
  anotacoes text not null default '' check (char_length(anotacoes) <= 5000),
  exemplo boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  unique (id, wid),
  unique (sessao_id),
  foreign key (sessao_id, wid) references public.sessoes (id, wid) on delete cascade,
  foreign key (paciente_id, wid) references public.pacientes (id, wid) on delete cascade
);
create index if not exists planos_paciente_idx on public.planos (paciente_id);

create table if not exists public.anexos (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  plano_id uuid not null,
  nome text not null check (char_length(nome) <= 120),
  tipo text check (char_length(tipo) <= 120),
  tamanho bigint not null default 0 check (tamanho between 0 and 10485760),
  caminho text not null,
  criado_em timestamptz not null default now(),
  unique (id, wid),
  foreign key (plano_id, wid) references public.planos (id, wid) on delete cascade
);
create index if not exists anexos_plano_idx on public.anexos (plano_id);

-- Quem abriu ou editou um plano (só acrescenta; ninguém altera nem apaga). Sem texto clínico.
create table if not exists public.historico_acessos (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid(),
  plano_id uuid not null,
  usuario uuid not null default auth.uid(),
  acao text not null check (acao in ('abriu','criou','editou','excluiu')),
  quando timestamptz not null default now()
);
create index if not exists historico_acessos_plano_idx on public.historico_acessos (plano_id);

-- 6) Equipe e auditoria ---------------------------------------------------
create table if not exists public.convites (
  id uuid primary key default gen_random_uuid(),
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 5 and 160),
  papel text not null default 'secretaria' check (papel = 'secretaria'),
  criado_em timestamptz not null default now(),
  unique (email)
);

-- Registro de quem mexeu em quê (só tabela, ação e código do registro: nunca o conteúdo)
create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  wid uuid,
  usuario uuid,
  tabela text not null,
  acao text not null,
  registro uuid,
  quando timestamptz not null default now()
);
create index if not exists auditoria_wid_idx on public.auditoria (wid, quando desc);

-- 7) Gatilhos --------------------------------------------------------------
create or replace function public.tg_atualizado() returns trigger language plpgsql as $$
begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists atualizado_pacientes on public.pacientes;
create trigger atualizado_pacientes before update on public.pacientes for each row execute function public.tg_atualizado();
drop trigger if exists atualizado_planos on public.planos;
create trigger atualizado_planos before update on public.planos for each row execute function public.tg_atualizado();

create or replace function public.tg_auditar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    insert into public.auditoria (wid, usuario, tabela, acao, registro) values (old.wid, auth.uid(), tg_table_name, tg_op, old.id);
  else
    insert into public.auditoria (wid, usuario, tabela, acao, registro) values (new.wid, auth.uid(), tg_table_name, tg_op, new.id);
  end if;
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['pacientes','sessoes','pagamentos','planos','anexos','documentos_paciente','convites'] loop
    execute format('drop trigger if exists auditar_%1$s on public.%1$I', t);
    execute format('create trigger auditar_%1$s after insert or update or delete on public.%1$I for each row execute function public.tg_auditar()', t);
  end loop;
end $$;

-- Quando alguém cria conta: entra no consultório que o convidou (secretária)
-- ou ganha um consultório novo (psicóloga).
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); c record; w uuid; aceite timestamptz;
begin
  aceite := case when m->>'aceite' = 'true' then now() else null end;
  select * into c from public.convites where email = lower(new.email);
  if found then
    insert into public.profiles (id, wid, papel, nome, email, aceite_em)
    values (new.id, c.wid, c.papel, left(coalesce(m->>'nome', ''), 80), lower(new.email), aceite);
    delete from public.convites where id = c.id;
  else
    insert into public.workspaces (nome, tipo, cor)
    values (
      coalesce(nullif(left(m->>'consultorio', 120), ''), 'Meu consultório'),
      case when m->>'tipo' in ('pf','cnpj') then m->>'tipo' else 'pf' end,
      case when coalesce(m->>'cor', '') ~ '^#[0-9a-fA-F]{6}$' then m->>'cor' else '#D6336C' end)
    returning id into w;
    insert into public.profiles (id, wid, papel, nome, email, aceite_em)
    values (new.id, w, 'psicologa', left(coalesce(m->>'nome', ''), 80), lower(new.email), aceite);
  end if;
  return new;
end $$;
drop trigger if exists hub_novo_usuario on auth.users;
create trigger hub_novo_usuario after insert on auth.users for each row execute function public.novo_usuario();

-- 8) Excluir a própria conta (apaga tudo do consultório se for a psicóloga) --
create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); w uuid; pap text; ids uuid[];
begin
  if u is null then raise exception 'não autenticado'; end if;
  select wid, papel into w, pap from public.profiles where id = u;
  if w is null then delete from auth.users where id = u; return; end if;
  if pap = 'psicologa' then
    select array_agg(id) into ids from public.profiles where wid = w;
    delete from public.workspaces where id = w;
    delete from public.historico_acessos where wid = w;
    delete from public.auditoria where wid = w;
    delete from auth.users where id = any(ids);
  else
    delete from auth.users where id = u;
  end if;
end $$;
revoke execute on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- 9) Segurança: ninguém sem login lê nada; cada um só vê o seu consultório ----
do $$ declare t text; begin
  foreach t in array array['workspaces','profiles','pins','pacientes','sessoes','pagamentos','documentos_paciente','planos','anexos','historico_acessos','convites','auditoria'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select on public.workspaces to authenticated;
grant update (nome, tipo, cor, crp, doc, valor_padrao, logo, politica, guarda_anos) on public.workspaces to authenticated;
grant select, delete on public.profiles to authenticated;
grant update (nome, foto, tema) on public.profiles to authenticated;
grant select, insert, update, delete on public.pins to authenticated;
grant select, insert, update, delete on public.pacientes, public.sessoes, public.pagamentos, public.documentos_paciente, public.planos, public.anexos, public.convites to authenticated;
grant select, insert on public.historico_acessos to authenticated;
grant select on public.auditoria to authenticated;

drop policy if exists hub_workspaces_ver on public.workspaces;
create policy hub_workspaces_ver on public.workspaces for select to authenticated using (id = public.meu_wid());
drop policy if exists hub_workspaces_mudar on public.workspaces;
create policy hub_workspaces_mudar on public.workspaces for update to authenticated
  using (id = public.meu_wid() and public.sou_psicologa()) with check (id = public.meu_wid() and public.sou_psicologa());

drop policy if exists hub_profiles_ver on public.profiles;
create policy hub_profiles_ver on public.profiles for select to authenticated using (wid = public.meu_wid());
drop policy if exists hub_profiles_mudar on public.profiles;
create policy hub_profiles_mudar on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists hub_profiles_remover on public.profiles;
create policy hub_profiles_remover on public.profiles for delete to authenticated
  using (wid = public.meu_wid() and public.sou_psicologa() and id <> auth.uid());

drop policy if exists hub_pins_meu on public.pins;
create policy hub_pins_meu on public.pins for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.sessao_tem_plano(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.planos where sessao_id = sid and wid = public.meu_wid())
$$;
revoke execute on function public.sessao_tem_plano(uuid) from public, anon;
grant execute on function public.sessao_tem_plano(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['pagamentos','documentos_paciente'] loop
    execute format('drop policy if exists hub_%1$s_tudo on public.%1$I', t);
    execute format('create policy hub_%1$s_tudo on public.%1$I for all to authenticated using (wid = public.meu_wid()) with check (wid = public.meu_wid())', t);
  end loop;
  -- pacientes e sessões: a secretária cadastra e edita, mas só a psicóloga exclui
  -- (excluir paciente ou sessão com plano apagaria o prontuário junto).
  foreach t in array array['pacientes','sessoes'] loop
    execute format('drop policy if exists hub_%1$s_tudo on public.%1$I', t);
    execute format('drop policy if exists hub_%1$s_ver on public.%1$I', t);
    execute format('drop policy if exists hub_%1$s_incluir on public.%1$I', t);
    execute format('drop policy if exists hub_%1$s_mudar on public.%1$I', t);
    execute format('drop policy if exists hub_%1$s_excluir on public.%1$I', t);
    execute format('create policy hub_%1$s_ver on public.%1$I for select to authenticated using (wid = public.meu_wid())', t);
    execute format('create policy hub_%1$s_incluir on public.%1$I for insert to authenticated with check (wid = public.meu_wid())', t);
    execute format('create policy hub_%1$s_mudar on public.%1$I for update to authenticated using (wid = public.meu_wid()) with check (wid = public.meu_wid())', t);
  end loop;
  create policy hub_pacientes_excluir on public.pacientes for delete to authenticated using (wid = public.meu_wid() and public.sou_psicologa());
  create policy hub_sessoes_excluir on public.sessoes for delete to authenticated
    using (wid = public.meu_wid() and (public.sou_psicologa() or not public.sessao_tem_plano(id)));
  foreach t in array array['planos','anexos','convites'] loop
    execute format('drop policy if exists hub_%1$s_tudo on public.%1$I', t);
    execute format('create policy hub_%1$s_tudo on public.%1$I for all to authenticated using (wid = public.meu_wid() and public.sou_psicologa()) with check (wid = public.meu_wid() and public.sou_psicologa())', t);
  end loop;
end $$;

drop policy if exists hub_historico_ver on public.historico_acessos;
create policy hub_historico_ver on public.historico_acessos for select to authenticated using (wid = public.meu_wid() and public.sou_psicologa());
drop policy if exists hub_historico_incluir on public.historico_acessos;
create policy hub_historico_incluir on public.historico_acessos for insert to authenticated
  with check (wid = public.meu_wid() and public.sou_psicologa() and usuario = auth.uid());
drop policy if exists hub_auditoria_ver on public.auditoria;
create policy hub_auditoria_ver on public.auditoria for select to authenticated using (wid = public.meu_wid() and public.sou_psicologa());

-- 10) Arquivos (anexos do prontuário e termos dos pacientes) -------------------
-- Caminho: <consultório>/prontuario/<id>  (só psicóloga)  ou  <consultório>/documentos/<id>  (psicóloga e secretária)
insert into storage.buckets (id, name, public, file_size_limit)
values ('hub-anexos', 'hub-anexos', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

drop policy if exists hub_anexos_ver on storage.objects;
create policy hub_anexos_ver on storage.objects for select to authenticated using (
  bucket_id = 'hub-anexos' and (storage.foldername(name))[1] = public.meu_wid()::text
  and ((storage.foldername(name))[2] = 'documentos' or public.sou_psicologa()));
drop policy if exists hub_anexos_enviar on storage.objects;
create policy hub_anexos_enviar on storage.objects for insert to authenticated with check (
  bucket_id = 'hub-anexos' and (storage.foldername(name))[1] = public.meu_wid()::text
  and ((storage.foldername(name))[2] = 'documentos' or public.sou_psicologa()));
drop policy if exists hub_anexos_apagar on storage.objects;
create policy hub_anexos_apagar on storage.objects for delete to authenticated using (
  bucket_id = 'hub-anexos' and (storage.foldername(name))[1] = public.meu_wid()::text
  and ((storage.foldername(name))[2] = 'documentos' or public.sou_psicologa()));

-- 11) Atualização em tempo real (agenda de duas pessoas ao mesmo tempo) ---------
do $$ declare t text; begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['pacientes','sessoes','pagamentos'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- 12) Lembretes no celular (push) -------------------------------------------------
-- Cada aparelho que ativa os avisos fica aqui. O texto do aviso NUNCA leva nome de paciente.
create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null default auth.uid() references auth.users(id) on delete cascade,
  wid uuid not null default public.meu_wid() references public.workspaces(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  tz int not null default 0 check (tz between -900 and 900),
  antecedencia int not null default 30 check (antecedencia between 5 and 1440),
  resumo_hora int check (resumo_hora between 0 and 23),
  criado_em timestamptz not null default now()
);
create index if not exists push_subs_wid_idx on public.push_subs (wid);
-- Controle interno para não repetir o mesmo aviso (só o servidor mexe aqui)
create table if not exists public.push_log (key text primary key, at timestamptz not null default now());

alter table public.push_subs enable row level security;
alter table public.push_log enable row level security;
revoke all on public.push_subs, public.push_log from anon, authenticated;
grant select, delete on public.push_subs to authenticated;
drop policy if exists hub_push_meu on public.push_subs;
create policy hub_push_meu on public.push_subs for all to authenticated using (uid = auth.uid()) with check (uid = auth.uid() and wid = public.meu_wid());

-- Registrar ou atualizar um aparelho (se o mesmo aparelho já era de outra pessoa, passa a ser desta)
create or replace function public.salvar_push(p_endpoint text, p_p256dh text, p_auth text, p_tz int, p_antecedencia int, p_resumo int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.meu_wid() is null then raise exception 'não autenticado'; end if;
  insert into public.push_subs (uid, wid, endpoint, p256dh, auth, tz, antecedencia, resumo_hora)
  values (auth.uid(), public.meu_wid(), p_endpoint, p_p256dh, p_auth, p_tz, p_antecedencia, p_resumo)
  on conflict (endpoint) do update set uid = auth.uid(), wid = public.meu_wid(), p256dh = excluded.p256dh, auth = excluded.auth,
    tz = excluded.tz, antecedencia = excluded.antecedencia, resumo_hora = excluded.resumo_hora;
end $$;
revoke execute on function public.salvar_push(text, text, text, int, int, int) from public, anon;
grant execute on function public.salvar_push(text, text, text, int, int, int) to authenticated;

-- 13) Sincronização com o programa do computador e o uso sem internet ---------------
-- Toda tabela de dados passa a ter "atualizado_em" (muda sozinho a cada alteração).
-- O app usa isso para perceber quando duas pessoas mexeram no mesmo registro.
do $$ declare t text; begin
  foreach t in array array['sessoes','pagamentos','documentos_paciente','anexos'] loop
    execute format('alter table public.%I add column if not exists atualizado_em timestamptz not null default now()', t);
    execute format('drop trigger if exists atualizado_%1$s on public.%1$I', t);
    execute format('create trigger atualizado_%1$s before update on public.%1$I for each row execute function public.tg_atualizado()', t);
  end loop;
end $$;

-- 14) Pagamento parcial -------------------------------------------------------------
-- Cada valor recebido é um pagamento de verdade (com data e forma). Quando o paciente paga só uma parte,
-- o que falta vira outro pagamento pendente. "grupo" liga as partes e "total" guarda o valor da cobrança inteira.
alter table public.pagamentos add column if not exists grupo uuid;
alter table public.pagamentos add column if not exists total numeric(10,2);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pagamentos_total_positivo') then
    alter table public.pagamentos add constraint pagamentos_total_positivo check (total is null or total > 0);
  end if;
end $$;
create index if not exists pagamentos_grupo_idx on public.pagamentos (grupo) where grupo is not null;

