-- =====================================================================
-- Avaliação de TCC – IFS  |  Esquema do banco (Supabase / PostgreSQL)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em "Run".
-- No final do arquivo, troque o e-mail da administradora.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Administradores (quem cadastra defesas e bancas)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------------
-- Defesas (uma por aluno/TCC)
-- ---------------------------------------------------------------------
create table if not exists public.defesas (
  id            uuid primary key default gen_random_uuid(),
  aluno_nome    text not null,
  matricula     text,
  curso         text default 'Bacharelado em Engenharia Elétrica',
  campus        text default 'Campus Aracaju',
  titulo        text not null,
  data_defesa   date,
  horario       time,
  local         text,
  nota_minima   numeric(4,2) not null default 6.0,
  observacoes   text,
  encerrada_em  timestamptz,      -- quando a admin encerra e gera a ata
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Membros da banca
-- papel: orientador | coorientador | avaliador_interno | avaliador_externo
-- ficha: 'orientacao' (Apêndice 2) ou 'apresentacao' (Apêndice 3)
-- notas: {"mono": {"crit_key": 1.5, ...}, "oral": {...}}
-- ---------------------------------------------------------------------
create table if not exists public.membros (
  id            uuid primary key default gen_random_uuid(),
  defesa_id     uuid not null references public.defesas(id) on delete cascade,
  papel         text not null check (papel in ('orientador','coorientador','avaliador_interno','avaliador_externo')),
  ordem         int  not null default 0,
  nome          text not null,
  titulacao     text,               -- Dr., Dra., Me., Ma., Esp.
  instituicao   text,
  email         text not null,
  notas         jsonb not null default '{}'::jsonb,
  media         numeric(5,2),       -- calculada ao confirmar
  confirmado_em timestamptz,
  updated_at    timestamptz not null default now()
);

create index if not exists membros_email_idx on public.membros (lower(email));
create index if not exists membros_defesa_idx on public.membros (defesa_id);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.admins  enable row level security;
alter table public.defesas enable row level security;
alter table public.membros enable row level security;

drop policy if exists admins_select on public.admins;
create policy admins_select on public.admins for select using (public.is_admin());

-- Defesas e membros: admin faz tudo.
drop policy if exists defesas_admin on public.defesas;
create policy defesas_admin on public.defesas for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists membros_admin on public.membros;
create policy membros_admin on public.membros for all using (public.is_admin()) with check (public.is_admin());

-- Avaliador: lê as defesas e a composição das bancas de que participa,
-- mas NÃO altera nada direto — só pela função salvar_notas().
-- (função security definer evita recursão de RLS)
create or replace function public.minhas_defesas()
returns setof uuid language sql stable security definer set search_path = public as $$
  select defesa_id from public.membros
  where lower(email) = lower(coalesce(auth.jwt() ->> 'email',''));
$$;

-- Cada avaliador só enxerga a PRÓPRIA ficha (não vê notas dos colegas)
drop policy if exists membros_le_propria_banca on public.membros;
drop policy if exists membros_le_propria_ficha on public.membros;
create policy membros_le_propria_ficha on public.membros for select using (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email',''))
);

drop policy if exists defesas_membro_le on public.defesas;
create policy defesas_membro_le on public.defesas for select using (
  id in (select public.minhas_defesas())
);

-- ---------------------------------------------------------------------
-- Salvar / confirmar notas (única forma de o avaliador escrever)
-- p_media vem calculada pelo app; o banco só aceita se ainda não confirmado.
-- ---------------------------------------------------------------------
create or replace function public.salvar_notas(p_membro uuid, p_notas jsonb, p_media numeric, p_confirmar boolean)
returns public.membros language plpgsql security definer set search_path = public as $$
declare r public.membros;
begin
  select * into r from public.membros where id = p_membro;
  if not found then raise exception 'Membro não encontrado'; end if;
  if lower(r.email) <> lower(coalesce(auth.jwt() ->> 'email','')) and not public.is_admin() then
    raise exception 'Você não é este avaliador';
  end if;
  if r.confirmado_em is not null and not public.is_admin() then
    raise exception 'Notas já confirmadas. Peça à coordenação para reabrir.';
  end if;
  -- nenhum critério vale mais que 3 pontos nem menos que 0
  if exists (select 1 from jsonb_each(coalesce(p_notas->'mono','{}')||coalesce(p_notas->'oral','{}')) e
             where jsonb_typeof(e.value) = 'number' and ((e.value)::numeric < 0 or (e.value)::numeric > 3)) then
    raise exception 'Nota fora da faixa permitida.';
  end if;
  if exists (select 1 from public.defesas d where d.id = r.defesa_id and d.encerrada_em is not null) then
    raise exception 'Defesa já encerrada.';
  end if;

  update public.membros
     set notas = p_notas,
         media = case when p_confirmar then p_media else media end,
         confirmado_em = case when p_confirmar then now() else confirmado_em end,
         updated_at = now()
   where id = p_membro
  returning * into r;
  return r;
end $$;

-- Usado na tela de login para só enviar link a e-mails cadastrados
create or replace function public.email_autorizado(p_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros where lower(email) = lower(trim(p_email)))
      or exists (select 1 from public.admins  where lower(email) = lower(trim(p_email)));
$$;

-- Acesso da API às tabelas (a RLS acima continua decidindo o que cada um vê)
grant usage on schema public to anon, authenticated;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.defesas, public.membros to authenticated;

grant execute on function public.salvar_notas(uuid, jsonb, numeric, boolean) to authenticated;
grant execute on function public.email_autorizado(text) to anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.minhas_defesas() to authenticated;

-- ---------------------------------------------------------------------
-- >>> TROQUE PELO SEU E-MAIL DE ADMINISTRADORA <<<
-- ---------------------------------------------------------------------
insert into public.admins (email) values ('stephaniekamarryas@gmail.com')
on conflict do nothing;
