-- ============================================================
-- Migração 032 — Agenda sem cliente e follow-up de propostas
-- (rodar no Supabase SQL Editor, o arquivo inteiro de uma vez)
--
-- A agenda do painel passa a ser a única agenda. Além de postagem,
-- gravação e reunião, ela aceita "compromisso", que pode ficar sem
-- cliente. Itens sem cliente são só do dono: a equipe recebe apenas os
-- itens dos clientes liberados e não consegue criar nem alterar os demais.
--
-- Propostas ganham a data de retorno previsto: até ela, não avisam
-- follow-up.
--
-- Nenhum item existente é alterado.
-- ============================================================

begin;

alter table agenda_cliente alter column cliente_id drop not null;

alter table agenda_cliente drop constraint if exists agenda_cliente_tipo_check;
alter table agenda_cliente add constraint agenda_cliente_tipo_check
  check (tipo in ('postagem', 'gravacao', 'reuniao', 'compromisso'));

-- Sem cliente, só compromisso.
alter table agenda_cliente drop constraint if exists agenda_cliente_sem_cliente_check;
alter table agenda_cliente add constraint agenda_cliente_sem_cliente_check
  check (cliente_id is not null or tipo = 'compromisso');

alter table propostas add column if not exists retorno_previsto date;

commit;

-- Conferência: o esperado é UMA linha começando com "OK".
select case when
  (select is_nullable from information_schema.columns
    where table_schema = 'public' and table_name = 'agenda_cliente' and column_name = 'cliente_id') = 'YES'
  and (select count(*) from pg_constraint
    where conrelid = 'public.agenda_cliente'::regclass
      and conname in ('agenda_cliente_tipo_check', 'agenda_cliente_sem_cliente_check')) = 2
  and exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'propostas' and column_name = 'retorno_previsto')
  then 'OK — agenda e follow-up prontos'
  else 'ATENÇÃO — confira a migração 032' end as resultado;
