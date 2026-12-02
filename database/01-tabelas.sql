-- UniRota — estrutura do banco (Supabase/PostgreSQL)
-- Execução: 01-tabelas.sql, 02-politicas.sql, 03-dados.sql, nesta ordem.

-- =========================================================
-- perfis
-- =========================================================
create table if not exists public.perfis (
  user_id uuid primary key references auth.users (id) on delete cascade,
  papel text not null default 'passageiro' check (papel in ('passageiro', 'motorista'))
);

-- Cria o perfil ao cadastrar (padrão Supabase "handle_new_user"): função
-- security definer para contornar o RLS de perfis a partir de um gatilho
-- em auth.users.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (user_id, papel)
  values (new.id, 'passageiro');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- linhas
-- =========================================================
create table if not exists public.linhas (
  id text primary key,
  modulo text not null check (modulo in ('externo', 'interno')),
  codigo text not null,
  nome text not null,
  sentido text not null,
  cor text not null,
  trajeto jsonb not null
);

-- =========================================================
-- paradas
-- =========================================================
create table if not exists public.paradas (
  id text primary key,
  modulo text not null check (modulo in ('externo', 'interno')),
  nome text not null,
  lat double precision not null,
  lng double precision not null
);

-- =========================================================
-- linha_paradas
-- =========================================================
create table if not exists public.linha_paradas (
  linha_id text not null references public.linhas (id) on delete cascade,
  parada_id text not null references public.paradas (id) on delete cascade,
  ordem int not null,
  primary key (linha_id, ordem),
  unique (linha_id, parada_id) -- evita a mesma parada duplicada na linha
);

-- =========================================================
-- veiculos
-- =========================================================
create table if not exists public.veiculos (
  id text primary key,
  linha_id text not null references public.linhas (id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('onibus', 'carrinho')),
  lat double precision,
  lng double precision,
  em_movimento boolean,
  atualizado_em timestamptz
  -- lat, lng, em_movimento e atualizado_em ficam nulos até o motorista
  -- enviar a primeira posição
);

-- =========================================================
-- horarios
-- =========================================================
create table if not exists public.horarios (
  id bigint generated always as identity primary key,
  linha_id text not null references public.linhas (id) on delete cascade,
  parada_id text not null references public.paradas (id) on delete cascade,
  hora time not null,
  dias smallint[] not null,
  constraint horarios_dias_validos check (
    array_length(dias, 1) > 0
    and dias <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
  )
);

create index if not exists idx_horarios_linha on public.horarios (linha_id);
create index if not exists idx_horarios_parada on public.horarios (parada_id);

-- =========================================================
-- favoritos
-- =========================================================
create table if not exists public.favoritos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  linha_id text references public.linhas (id) on delete cascade,
  parada_id text references public.paradas (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favoritos_exatamente_um check (
    (linha_id is not null and parada_id is null)
    or (linha_id is null and parada_id is not null)
  )
);

-- um favorito por (usuário, linha) e por (usuário, parada)
create unique index if not exists idx_favoritos_unico_linha
  on public.favoritos (user_id, linha_id) where linha_id is not null;

create unique index if not exists idx_favoritos_unico_parada
  on public.favoritos (user_id, parada_id) where parada_id is not null;

create index if not exists idx_favoritos_user on public.favoritos (user_id);

-- =========================================================
-- corridas
-- =========================================================
create table if not exists public.corridas (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  origem_id text not null references public.paradas (id),
  destino_id text not null references public.paradas (id),
  status text not null default 'aguardando'
    check (status in ('aguardando', 'aceita', 'concluida', 'cancelada')),
  veiculo_id text references public.veiculos (id) on delete set null,
  motorista_id uuid references auth.users (id) on delete set null,
  criada_em timestamptz not null default now(),
  constraint corridas_origem_destino_diferentes check (origem_id <> destino_id)
);

-- um chamado ativo (aguardando ou aceita) por usuário
create unique index if not exists idx_corridas_uma_ativa_por_usuario
  on public.corridas (user_id) where status in ('aguardando', 'aceita');

create index if not exists idx_corridas_motorista on public.corridas (motorista_id);
create index if not exists idx_corridas_status on public.corridas (status);

-- Origem/destino deveriam ser paradas do módulo interno; não dá para
-- expressar isso num check sem consultar outra tabela, então a validação
-- fica a cargo da API.

-- =========================================================
-- avaliacoes
-- =========================================================
create table if not exists public.avaliacoes (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  nota smallint not null check (nota between 1 and 5),
  comentario text check (comentario is null or char_length(comentario) <= 500),
  criada_em timestamptz not null default now()
);
