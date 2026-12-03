-- ============================================================
-- Migração 032 — Agenda sem cliente e follow-up de propostas
-- (rodar no Supabase SQL Editor, o arquivo inteiro de uma vez)
--
-- A agenda do painel passa a ser a única agenda. Além de postagem,
-- gravação e reunião, ela aceita "compromisso". Qualquer item pode ficar
-- sem cliente. Itens sem cliente são só do dono: a equipe recebe apenas os
-- itens dos clientes liberados e não consegue criar nem alterar os demais.
--
-- Propostas ganham a data de retorno previsto: até ela, não avisam
-- follow-up.
--
-- Nenhum item existente é alterado. Pode ser rodada de novo sem problema,
-- mesmo que já tenha sido rodada antes.
-- ============================================================

begin;

alter table agenda_cliente alter column cliente_id drop not null;

alter table agenda_cliente drop constraint if exists agenda_cliente_tipo_check;
alter table agenda_cliente add constraint agenda_cliente_tipo_check
  check (tipo in ('postagem', 'gravacao', 'reuniao', 'compromisso'));

-- Sem cliente vale para qualquer tipo (a regra "só compromisso" saiu).
alter table agenda_cliente drop constraint if exists agenda_cliente_sem_cliente_check;

alter table propostas add column if not exists retorno_previsto date;

commit;

-- Conferência: o esperado é UMA linha começando com "OK".
select case when
  (select is_nullable from information_schema.columns
    where table_schema = 'public' and table_name = 'agenda_cliente' and column_name = 'cliente_id') = 'YES'
  and (select count(*) from pg_constraint
    where conrelid = 'public.agenda_cliente'::regclass
      and conname = 'agenda_cliente_tipo_check') = 1
  and not exists (select 1 from pg_constraint
    where conrelid = 'public.agenda_cliente'::regclass
      and conname = 'agenda_cliente_sem_cliente_check')
  and exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'propostas' and column_name = 'retorno_previsto')
  then 'OK — agenda e follow-up prontos'
  else 'ATENÇÃO — confira a migração 032' end as resultado;
