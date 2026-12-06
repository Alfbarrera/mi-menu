-- Ejecutar una sola vez en el editor SQL de Supabase.
-- NO poner contraseñas ni claves secretas en GitHub.
create extension if not exists pgcrypto;
create table if not exists public.families (
 id uuid primary key default gen_random_uuid(),
 name text not null default 'Mi familia'
);
create table if not exists public.family_members (
 family_id uuid not null references public.families(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 primary key (family_id,user_id)
);
create index if not exists family_members_user_idx on public.family_members(user_id);
create table if not exists public.family_state (
 family_id uuid primary key references public.families(id) on delete cascade,
 payload jsonb not null default '{"weeks":{},"fav":[],"excluded":[],"custom":{},"checked":{}}'::jsonb,
 revision integer not null default 0
);
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.family_state enable row level security;
revoke all on public.families,public.family_members,public.family_state from anon;
grant select on public.families,public.family_members to authenticated;
grant select,update on public.family_state to authenticated;
drop policy if exists "members see own membership" on public.family_members;
create policy "members see own membership" on public.family_members for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists "members see own family" on public.families;
create policy "members see own family" on public.families for select to authenticated using (exists(select 1 from public.family_members m where m.family_id=id and m.user_id=(select auth.uid())));
drop policy if exists "members read family state" on public.family_state;
create policy "members read family state" on public.family_state for select to authenticated using (exists(select 1 from public.family_members m where m.family_id=public.family_state.family_id and m.user_id=(select auth.uid())));
drop policy if exists "members update family state" on public.family_state;
create policy "members update family state" on public.family_state for update to authenticated using (exists(select 1 from public.family_members m where m.family_id=public.family_state.family_id and m.user_id=(select auth.uid()))) with check (exists(select 1 from public.family_members m where m.family_id=public.family_state.family_id and m.user_id=(select auth.uid())));
-- DESPUES de crear dos usuarios en Authentication > Users, ejecutar en SQL Editor
-- sustituyendo los dos UUID por sus identificadores reales:
-- insert into public.families(name) values ('Casa') returning id;
-- insert into public.family_members(family_id,user_id) values
--   ('UUID_FAMILIA','UUID_USUARIO_1'),('UUID_FAMILIA','UUID_USUARIO_2');
-- insert into public.family_state(family_id) values ('UUID_FAMILIA');
