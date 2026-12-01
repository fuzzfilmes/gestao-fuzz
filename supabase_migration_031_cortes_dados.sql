-- ============================================================
-- Migração 031 — Parte 2: ajuste dos dados (depois da 030)
-- Aprovado pelo dono em 30/11/2026, a partir da simulação.
-- Só vale para o banco da Fuzz (usa os ids dos vídeos). Num banco
-- novo, basta rodar a 030.
-- ============================================================

begin;

-- Vídeo "Cortes …" (corte_id) que vira os cortes do episódio (ep_id).
create temp table pares_030 (corte_id text primary key, ep_id text unique) on commit drop;
insert into pares_030 values
  ('v_1796055135111_srtr', 'v_1795431831682_5dfo'),
  ('v_1796055137399_7sc3', 'v_1795431832288_2w2z'),
  ('v_1796055134323_1jhp', 'v_1795431830956_yd06'),
  ('v_1796055138172_axsb', 'v_1795431833570_mb8g'),
  ('v_1793394157131_mucr', 'v_1793042367010_3p3j'),
  ('v_1793394150652_ifjy', 'v_1793042367580_hp7z'),
  ('v_1793394143974_nekc', 'v_1793042366536_p4uy'),
  ('v_1787659755134_ywom', 'v_1787316054701_ivhj'),
  ('v_1787659755698_d84n', 'v_1787316055331_pxdp'),
  ('v_1787659756223_po46', 'v_1787316056019_qjx7'),
  ('v_1787076214550_dyia', 'v_1786362201482_10ge'),
  ('v_1787076220316_f68k', 'v_1786362202865_rhjr'),
  ('v_1791289956679_jqmc', 'v_1790941318666_nsuh'),
  ('v_1791289966715_byg9', 'v_1790941319199_sykz'),
  ('v_1791289933314_q0x3', 'v_1790941316829_4lit'),
  ('v_1791289960888_rapc', 'v_1790941319708_abh6');

-- Conferência antes de mexer: os 16 pares precisam existir, na mesma demanda.
do $$
begin
  if (select count(*) from pares_030 p
      join demanda_itens c on c.id = p.corte_id
      join demanda_itens e on e.id = p.ep_id and e.demanda_id = c.demanda_id
      where e.cortes is null) <> 16 then
    raise exception 'Os dados mudaram desde a simulação (ou esta parte já foi rodada). Nada foi alterado.';
  end if;
end
$$;

-- 1) Demandas já finalizadas: os vídeos delas passam a "Finalizada", como já contavam.
update demanda_itens i set status = 'Finalizada'
from demandas d
where d.id = i.demanda_id and d.status = 'Finalizada' and i.status is distinct from 'Finalizada';

-- 2) Prazo igual ao do projeto passa a ser herdado (só o prazo diferente fica no vídeo).
update demanda_itens i set data_entrega = null
from demandas d
where d.id = i.demanda_id and i.data_entrega = d.data_entrega;

-- 3) "Episódios dezembro" é um Podcast.
update demandas set tipo = 'Podcast' where id = 'd_1795431825148_8aani';
-- O tipo "Produção Comercial" deixou de existir: o que restar vira "Produção de Conteúdo".
update demandas set tipo = 'Produção de Conteúdo' where tipo = 'Produção Comercial';
update propostas set tipo = 'Produção de Conteúdo' where tipo = 'Produção Comercial';

-- 4) União dos cortes ao episódio.
update demanda_itens e set cortes = jsonb_build_object(
    'status', c.status,
    'link', coalesce(c.link, ''),
    'prazo', coalesce(c.data_entrega::text, ''),
    'dataConclusao', coalesce(c.data_conclusao::text, ''),
    'retorno', coalesce(c.retorno, ''),
    'retornoPor', coalesce(c.retorno_por, ''),
    'retornoEm', c.retorno_em
  )
from pares_030 p, demanda_itens c
where e.id = p.ep_id and c.id = p.corte_id and c.demanda_id = e.demanda_id;

delete from demanda_itens where id in (select corte_id from pares_030);

update demandas set tem_cortes = true
where id in (select demanda_id from demanda_itens where cortes is not null);

-- 5) Status das demandas com vídeos passa a ser o calculado (Standby não muda).
update demandas d set status = equipe_status_calculado(d.id)
where d.status is distinct from 'Standby'
  and exists (select 1 from demanda_itens i where i.demanda_id = d.id);

-- Conferência depois: se algo sair do esperado, desfaz tudo.
do $$
begin
  if exists (
    select 1 from backup_030_demandas b join demandas d on d.id = b.id
    where b.status = 'Finalizada' and d.status is distinct from 'Finalizada'
  ) then
    raise exception 'Uma demanda finalizada mudaria de status. Nada foi alterado.';
  end if;
  if (select count(*) from demanda_itens) <> (select count(*) from backup_030_demanda_itens) - 16 then
    raise exception 'A quantidade de vídeos não confere. Nada foi alterado.';
  end if;
end
$$;

commit;
