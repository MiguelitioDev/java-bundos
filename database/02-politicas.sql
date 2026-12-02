-- UniRota — Políticas de RLS (Supabase/PostgreSQL)
-- Responsável: Rafaele
--
-- Rode depois de 01-tabelas.sql e antes de 03-dados.sql.
--
-- Regra geral deste arquivo: quando uma tabela não tem política para um
-- comando (select/insert/update/delete), esse comando fica bloqueado para
-- anon/authenticated, porque o RLS nega por padrão quando não há política
-- permissiva. Isso é usado de propósito nas tabelas "só leitura" e em
-- perfis/avaliacoes, em vez de escrever políticas que sempre dão "false".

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
-- anon e authenticated leem. Ninguém escreve (nenhuma política de
-- insert/update/delete abaixo — ver regra geral no topo do arquivo).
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
-- Todos leem. Só motorista atualiza, e só lat, lng, em_movimento,
-- atualizado_em (qualquer motorista pode atualizar qualquer veículo: a
-- tabela não guarda "de quem" é o carrinho naquele turno).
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
-- Cada um lê o próprio. Ninguém altera pela API (o gatilho handle_new_user
-- grava como security definer, contornando o RLS; mudar o papel para
-- motorista é feito à mão no SQL Editor, que roda como o dono do banco).
-- =========================================================
create policy "perfis_select_proprio" on public.perfis
  for select to authenticated
  using (user_id = auth.uid());

-- =========================================================
-- favoritos
-- Cada um lê, cria e apaga os próprios.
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
--
-- Passageiro: lê e cria as próprias (sempre aguardando) e só pode mudar
-- para cancelada enquanto ativa.
-- Motorista: lê as ativas e as dele; aceita uma aguardando (motorista_id =
-- auth.uid()) e conclui as que aceitou.
-- Update liberado só em status, veiculo_id, motorista_id.
--
-- Importante: os dois casos de update (passageiro cancela / motorista
-- aceita-ou-conclui) estão numa ÚNICA política, não em duas. O Postgres
-- combina USING e WITH CHECK de várias políticas permissivas com OR de
-- forma independente — ou seja, um passageiro poderia passar no USING do
-- "caso motorista" e no WITH CHECK do "caso passageiro" (ou vice-versa),
-- misturando os dois. Com uma política só, cada ramo (passageiro/motorista)
-- tem seu próprio USING e WITH CHECK pareados, sem essa brecha.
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
    -- passageiro dono, corrida ainda ativa
    (user_id = auth.uid() and status in ('aguardando', 'aceita'))
    or (
      -- motorista: pode tocar numa aguardando (para aceitar) ou na que ele
      -- mesmo aceitou (para concluir)
      exists (
        select 1 from public.perfis p
        where p.user_id = auth.uid() and p.papel = 'motorista'
      )
      and (
        status = 'aguardando'
        or (status = 'aceita' and motorista_id = auth.uid())
      )
    )
  )
  with check (
    -- passageiro só pode resultar em cancelada
    (user_id = auth.uid() and status = 'cancelada')
    or (
      -- motorista só pode resultar em aceita (virando o motorista) ou em
      -- concluida (permanecendo o mesmo motorista)
      exists (
        select 1 from public.perfis p
        where p.user_id = auth.uid() and p.papel = 'motorista'
      )
      and (
        (status = 'aceita' and motorista_id = auth.uid())
        or (status = 'concluida' and motorista_id = auth.uid())
      )
    )
  );

-- Observação/limitação conhecida: se uma mesma pessoa tiver papel
-- 'motorista' E for a dona de uma corrida própria (passageiro e motorista
-- ao mesmo tempo), ela consegue aceitar/concluir a própria corrida, porque
-- a política não proíbe motorista_id = user_id nesse caso. O guia não
-- define o que fazer nessa sobreposição; fica para a equipe decidir se
-- isso é possível na prática (times normalmente só com motoristas
-- dedicados) ou se vale travar com "motorista_id <> user_id" no CHECK.

-- =========================================================
-- avaliacoes
-- anon e authenticated apenas inserem (user_id nulo ou o próprio).
-- Ninguém lê pela API: a equipe lê no painel do Supabase (que usa a role
-- do dono do banco, não sujeita a essas políticas).
-- =========================================================
create policy "avaliacoes_insert" on public.avaliacoes
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
