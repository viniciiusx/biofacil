-- ============================================================
-- BioFácil — banco de dados (Supabase)
-- Cole TUDO isto no SQL Editor do projeto novo e clique em Run.
-- Pode rodar de novo sem apagar dados (usa "if not exists").
-- ============================================================

create extension if not exists pgcrypto;

-- Perfis (uma página de links por usuário)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  business_name text not null default '',
  bio text not null default '',
  avatar_url text not null default '',
  cover_url text not null default '',          -- capa/banner do negócio
  theme text not null default 'verde',
  custom_color text not null default '',
  plan text not null default 'free',          -- 'free' ou 'pro'
  pro_until timestamptz,                       -- Pro válido até esta data
  is_admin boolean not null default false,     -- true só na conta do Antonio
  created_at timestamptz not null default now()
);

-- Se o banco já existia sem a capa, esta linha adiciona a coluna:
alter table public.profiles add column if not exists cover_url text not null default '';

-- Botões da página
create table if not exists public.buttons (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  url text not null,
  type text not null default 'link',           -- link | whatsapp | agendamento
  icon text not null default '🔗',
  sort int not null default 0,
  clicks int not null default 0,
  created_at timestamptz not null default now()
);

-- Tabela de serviços/preços (recurso Pro)
create table if not exists public.price_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  price text not null default '',
  sort int not null default 0
);

-- Galeria de fotos (grátis até 3, Pro até 12 — limite aplicado no site)
create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  image_url text not null,
  sort int not null default 0
);

-- Visitas por dia (estatísticas)
create table if not exists public.visits (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (profile_id, day)
);

-- ---------- Segurança (RLS) ----------
alter table public.profiles enable row level security;
alter table public.buttons enable row level security;
alter table public.price_items enable row level security;
alter table public.gallery enable row level security;
alter table public.visits enable row level security;

-- Leitura pública (a página de links é pública)
drop policy if exists "leitura publica" on public.profiles;
create policy "leitura publica" on public.profiles for select using (true);
drop policy if exists "leitura publica" on public.buttons;
create policy "leitura publica" on public.buttons for select using (true);
drop policy if exists "leitura publica" on public.price_items;
create policy "leitura publica" on public.price_items for select using (true);
drop policy if exists "leitura publica" on public.gallery;
create policy "leitura publica" on public.gallery for select using (true);
drop policy if exists "leitura publica" on public.visits;
create policy "leitura publica" on public.visits for select using (true);

-- Cada usuário cria/edita só a própria página; admin edita qualquer uma
drop policy if exists "cria o proprio perfil" on public.profiles;
create policy "cria o proprio perfil" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "edita o proprio perfil ou admin" on public.profiles;
create policy "edita o proprio perfil ou admin" on public.profiles
  for update using (
    auth.uid() = id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

-- Botões/preços/galeria: dono escreve, público lê
drop policy if exists "dono escreve botoes" on public.buttons;
create policy "dono escreve botoes" on public.buttons
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);
drop policy if exists "dono escreve precos" on public.price_items;
create policy "dono escreve precos" on public.price_items
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);
drop policy if exists "dono escreve galeria" on public.gallery;
create policy "dono escreve galeria" on public.gallery
  for all using (auth.uid() = profile_id) with check (auth.uid() = profile_id);

-- ---------- Contadores (visitante sem login pode contar) ----------
create or replace function public.increment_visit(p_username text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from public.profiles where username = p_username;
  if v_id is null then return; end if;
  insert into public.visits (profile_id, day, count)
  values (v_id, current_date, 1)
  on conflict (profile_id, day) do update set count = visits.count + 1;
end $$;

create or replace function public.increment_click(p_button_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.buttons set clicks = clicks + 1 where id = p_button_id;
end $$;

grant execute on function public.increment_visit(text) to anon, authenticated;
grant execute on function public.increment_click(uuid) to anon, authenticated;

-- ============================================================
-- DEPOIS de criar sua conta na plataforma, rode esta linha
-- trocando pelo seu e-mail, para virar administrador:
--
-- update public.profiles set is_admin = true
-- where id = (select id from auth.users where email = 'SEU-EMAIL');
-- ============================================================
