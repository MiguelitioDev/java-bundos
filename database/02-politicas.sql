-- UniRota — políticas de RLS (Supabase/PostgreSQL)

-- Tabela sem política para um comando (select/insert/update/delete) fica
-- com esse comando bloqueado para anon/authenticated: o RLS nega por
-- padrão quando não há política permissiva. Usado de propósito nas
-- tabelas só-leitura e em perfis/avaliacoes, em vez de políticas "false".

alter table public.perfis enable row level security;
alter table public.linhas enable row level security;
alter table public.paradas enable row level security;
alter table public.linha_paradas enable row level security;
alter table public.veiculos enable row level security;
alter table public.horarios enable row level security;
alter table public.favoritos enable row level security;
alter table public.corridas enable row level security;
alter table public.avaliacoes enable row level security;

-- =========================================================
-- linhas, paradas, linha_paradas, horarios
-- leitura pública, sem escrita
-- =========================================================
create policy "linhas_select_todos" on public.linhas
  for select to anon, authenticated
  using (true);

create policy "paradas_select_todos" on public.paradas
  for select to anon, authenticated
  using (true);

create policy "linha_paradas_select_todos" on public.linha_paradas
  for select to anon, authenticated
  using (true);

create policy "horarios_select_todos" on public.horarios
  for select to anon, authenticated
  using (true);

-- =========================================================
-- veiculos
-- leitura pública; update restrito a motoristas, só nas colunas de
-- posição (a tabela não guarda de quem é o veículo naquele turno)
-- =========================================================
create policy "veiculos_select_todos" on public.veiculos
  for select to anon, authenticated
  using (true);

revoke update on public.veiculos from authenticated;
grant update (lat, lng, em_movimento, atualizado_em) on public.veiculos to authenticated;

create policy "veiculos_update_motorista" on public.veiculos
  for update to authenticated
  using (
    exists (
      select 1 from public.perfis p
      where p.user_id = auth.uid() and p.papel = 'motorista'
    )
  )
  with check (
    exists (
      select 1 from public.perfis p
      where p.user_id = auth.uid() and p.papel = 'motorista'
    )
  );

-- =========================================================
-- perfis
-- leitura do próprio perfil; escrita só pelo gatilho (security definer)
-- ou diretamente no banco
-- =========================================================
create policy "perfis_select_proprio" on public.perfis
  for select to authenticated
  using (user_id = auth.uid());

-- =========================================================
-- favoritos
-- cada um lê, cria e apaga os próprios
-- =========================================================
create policy "favoritos_select_proprio" on public.favoritos
  for select to authenticated
  using (user_id = auth.uid());

create policy "favoritos_insert_proprio" on public.favoritos
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "favoritos_delete_proprio" on public.favoritos
  for delete to authenticated
  using (user_id = auth.uid());

-- =========================================================
-- corridas
-- passageiro: lê, cria e cancela as próprias corridas
-- motorista: lê as aguardando e as que aceitou; aceita uma aguardando e
-- conclui a que aceitou, nunca a própria corrida como passageiro
-- update liberado só em status, veiculo_id, motorista_id
--
-- os dois casos de update (passageiro cancela / motorista aceita ou
-- conclui) ficam numa única política: o Postgres combina USING e WITH
-- CHECK de políticas diferentes com OR de forma independente, o que
-- misturaria os dois casos se estivessem separados
-- =========================================================
create policy "corridas_select" on public.corridas
  for select to authenticated
  using (
    user_id = auth.uid()
    or (
      exists (
        select 1 from public.perfis p
        where p.user_id = auth.uid() and p.papel = 'motorista'
      )
      and (status = 'aguardando' or motorista_id = auth.uid())
    )
  );

create policy "corridas_insert_proprio" on public.corridas
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'aguardando'
    and motorista_id is null
    and veiculo_id is null
  );

revoke update on public.corridas from authenticated;
grant update (status, veiculo_id, motorista_id) on public.corridas to authenticated;

create policy "corridas_update" on public.corridas
  for update to authenticated
  using (
    (user_id = auth.uid() and status in ('aguardando', 'aceita'))
    or (
      exists (
        select 1 from public.perfis p
        where p.user_id = auth.uid() and p.papel = 'motorista'
      )
      and user_id <> auth.uid() -- motorista não atende a própria corrida
      and (
        status = 'aguardando'
        or (status = 'aceita' and motorista_id = auth.uid())
      )
    )
  )
  with check (
    (user_id = auth.uid() and status = 'cancelada')
    or (
      exists (
        select 1 from public.perfis p
        where p.user_id = auth.uid() and p.papel = 'motorista'
      )
      and user_id <> auth.uid() -- motorista não atende a própria corrida
      and (
        (status = 'aceita' and motorista_id = auth.uid())
        or (status = 'concluida' and motorista_id = auth.uid())
      )
    )
  );

-- =========================================================
-- avaliacoes
-- apenas insert (anon e authenticated); leitura só pelo painel do
-- Supabase, fora do RLS
-- =========================================================
create policy "avaliacoes_insert" on public.avaliacoes
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
