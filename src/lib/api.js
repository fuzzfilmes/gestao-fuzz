import { supabase } from "./supabaseClient.js";

function n(v) {
  return v === "" || v === null || v === undefined ? null : v;
}
function num(v, fallback = 0) {
  const p = parseFloat(v);
  return Number.isFinite(p) ? p : fallback;
}
function numOrNull(v) {
  if (v === "" || v === null || v === undefined) return null;
  const p = parseFloat(v);
  return Number.isFinite(p) ? p : null;
}
function intOrNull(v) {
  if (v === "" || v === null || v === undefined) return null;
  const p = parseInt(v, 10);
  return Number.isFinite(p) ? p : null;
}

function throwIfError({ error }) {
  if (error) throw error;
}

// Diffs a flat list of {id, ...} objects (in JS/camelCase shape) against a
// previous copy of the same list, and issues only the DB writes needed to
// bring the table in line: delete removed ids, upsert new/changed rows.
async function syncRows(table, prevList, nextList, toRow) {
  const prevMap = new Map(prevList.map((r) => [r.id, r]));
  const nextIds = new Set(nextList.map((r) => r.id));
  const toDelete = prevList.filter((r) => !nextIds.has(r.id)).map((r) => r.id);
  const toUpsert = nextList.filter((item) => {
    const prev = prevMap.get(item.id);
    return !prev || JSON.stringify(prev) !== JSON.stringify(item);
  });
  if (toDelete.length) {
    throwIfError(await supabase.from(table).delete().in("id", toDelete));
  }
  if (toUpsert.length) {
    throwIfError(await supabase.from(table).upsert(toUpsert.map(toRow)));
  }
}

// ---------------- Clientes ----------------

function clienteToRow(c) {
  return {
    id: c.id,
    nome: c.nome || "",
    tipo: c.tipo || "Recorrente",
    contato_nome: c.contatoNome || "",
    email: c.email || "",
    telefone: c.telefone || "",
    contatos: c.contatos || [],
    razao_social: c.razaoSocial || "",
    cnpj: c.cnpj || "",
    endereco: c.endereco || "",
    bairro: c.bairro || "",
    municipio: c.municipio || "",
    estado: c.estado || "",
    cep: c.cep || "",
    drive_link: c.driveLink || "",
    capa_url: c.capaUrl || "",
    observacoes: c.observacoes || "",
    criado_em: n(c.criadoEm),
    rascunho: !!c.rascunho,
  };
}
function clienteFromRow(r) {
  return {
    id: r.id,
    nome: r.nome,
    tipo: r.tipo,
    contatoNome: r.contato_nome,
    email: r.email,
    telefone: r.telefone,
    contatos: r.contatos || [],
    razaoSocial: r.razao_social,
    cnpj: r.cnpj,
    endereco: r.endereco,
    bairro: r.bairro,
    municipio: r.municipio,
    estado: r.estado,
    cep: r.cep,
    driveLink: r.drive_link,
    capaUrl: r.capa_url,
    observacoes: r.observacoes,
    criadoEm: r.criado_em,
    rascunho: !!r.rascunho,
  };
}
export async function listClientes() {
  const res = await supabase.from("clientes").select("*").order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map(clienteFromRow);
}
export async function syncClientes(prevList, nextList) {
  return syncRows("clientes", prevList, nextList, clienteToRow);
}

// ---------------- Notas de reunião ----------------

function notaReuniaoToRow(n2) {
  return {
    id: n2.id,
    cliente_id: n2.clienteId || null,
    cliente_nome_livre: n2.clienteNomeLivre || "",
    titulo: n2.titulo || "",
    data: n(n2.data),
    conteudo: n2.conteudo || "",
  };
}
function notaReuniaoFromRow(r) {
  return {
    id: r.id,
    clienteId: r.cliente_id || "",
    clienteNomeLivre: r.cliente_nome_livre || "",
    titulo: r.titulo || "",
    data: r.data || "",
    conteudo: r.conteudo || "",
    autorNome: r.autor_nome || "",
  };
}
export async function listNotasReuniao() {
  const res = await supabase.from("notas_reuniao").select("*").order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map(notaReuniaoFromRow);
}
export async function syncNotasReuniao(prevList, nextList) {
  return syncRows("notas_reuniao", prevList, nextList, notaReuniaoToRow);
}

// ---------------- Contratos salvos (Gerador de Contrato) ----------------

function contratoGeradoToRow(c) {
  return {
    id: c.id,
    cliente_id: c.clienteId || null,
    titulo: c.titulo || "",
    dados: c.dados || {},
    updated_at: new Date().toISOString(),
  };
}
function contratoGeradoFromRow(r) {
  return {
    id: r.id,
    clienteId: r.cliente_id || "",
    titulo: r.titulo || "",
    dados: r.dados || {},
    atualizadoEm: r.updated_at || "",
  };
}
export async function listContratosGerados() {
  const res = await supabase.from("contratos_gerados").select("*").order("updated_at", { ascending: false });
  throwIfError(res);
  return res.data.map(contratoGeradoFromRow);
}
export async function syncContratosGerados(prevList, nextList) {
  return syncRows("contratos_gerados", prevList, nextList, contratoGeradoToRow);
}

// ---------------- Demandas (+ demanda_itens) ----------------

function demandaToRow(d) {
  return {
    id: d.id,
    projeto: d.projeto || "",
    cliente_id: n(d.clienteId),
    tipo: d.tipo || "",
    editor: d.editor || "",
    // só envia a coluna quando ela existe no banco (migração 025)
    ...(d.editorMembroId !== undefined && { editor_membro_id: n(d.editorMembroId) }),
    status: d.status || "",
    data_entrega: n(d.dataEntrega),
    data_envio_aprovacao: n(d.dataEnvioAprovacao),
    data_aprovacao: n(d.dataAprovacao),
    link: d.link || "",
    observacoes: d.observacoes || "",
    ...(d.temCortes !== undefined && { tem_cortes: !!d.temCortes }),
    ordem: Number.isFinite(d.ordem) ? d.ordem : 0,
  };
}
function itemToRow(demandaId, it, ordem) {
  return {
    id: it.id,
    demanda_id: demandaId,
    nome: it.nome || "",
    status: it.status || "Não iniciado",
    data_entrega: n(it.dataEntrega),
    data_conclusao: n(it.dataConclusao),
    // só envia o link quando a coluna existe no banco (migração 028)
    ...(it.link !== undefined && { link: it.link }),
    // cortes do episódio (migração 030): um objeto { status, link, prazo, … } ou null
    ...(it.cortes !== undefined && { cortes: it.cortes }),
    ordem,
  };
}
function demandaFromRow(r, itensByDemanda) {
  return {
    id: r.id,
    projeto: r.projeto,
    clienteId: r.cliente_id || "",
    tipo: r.tipo,
    editor: r.editor,
    editorMembroId: r.editor_membro_id === undefined ? undefined : r.editor_membro_id || "",
    status: r.status || "",
    dataEntrega: r.data_entrega || "",
    dataEnvioAprovacao: r.data_envio_aprovacao || "",
    dataAprovacao: r.data_aprovacao || "",
    link: r.link,
    temCortes: r.tem_cortes === undefined ? undefined : !!r.tem_cortes,
    retorno: r.retorno || "",
    retornoPor: r.retorno_por || "",
    retornoEm: r.retorno_em || "",
    observacoes: r.observacoes,
    ordem: r.ordem || 0,
    itens: (itensByDemanda.get(r.id) || []).map((it) => ({
      id: it.id,
      nome: it.nome,
      status: it.status || "Não iniciado",
      dataEntrega: it.data_entrega || "",
      dataConclusao: it.data_conclusao || "",
      link: it.link === undefined ? undefined : it.link || "",
      cortes: it.cortes === undefined ? undefined : it.cortes || null,
      // retorno da aprovação: gravado só pelo banco, aqui é apenas leitura
      retorno: it.retorno || "",
      retornoPor: it.retorno_por || "",
      retornoEm: it.retorno_em || "",
    })),
  };
}
export async function listDemandas() {
  const [demandasRes, itensRes] = await Promise.all([
    supabase.from("demandas").select("*").order("created_at", { ascending: false }),
    supabase.from("demanda_itens").select("*").order("ordem", { ascending: true }),
  ]);
  throwIfError(demandasRes);
  throwIfError(itensRes);
  const itensByDemanda = new Map();
  for (const it of itensRes.data) {
    if (!itensByDemanda.has(it.demanda_id)) itensByDemanda.set(it.demanda_id, []);
    itensByDemanda.get(it.demanda_id).push(it);
  }
  return demandasRes.data
    .map((r) => demandaFromRow(r, itensByDemanda))
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
}
// Como syncRows, mas nas linhas que já existiam grava só as colunas que mudaram. Assim,
// salvar uma tela um pouco desatualizada não desfaz o que a equipe acabou de responder.
async function syncRowsParcial(table, prevList, nextList, toRow) {
  const prevMap = new Map(prevList.map((r) => [r.id, r]));
  const nextIds = new Set(nextList.map((r) => r.id));
  const toDelete = prevList.filter((r) => !nextIds.has(r.id)).map((r) => r.id);
  if (toDelete.length) {
    throwIfError(await supabase.from(table).delete().in("id", toDelete));
  }
  const novas = nextList.filter((item) => !prevMap.has(item.id));
  if (novas.length) {
    throwIfError(await supabase.from(table).upsert(novas.map(toRow)));
  }
  for (const item of nextList) {
    const antes = prevMap.get(item.id);
    if (!antes || antes === item) continue;
    const velha = toRow(antes);
    const nova = toRow(item);
    const mudou = Object.fromEntries(Object.entries(nova).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(velha[k])));
    if (Object.keys(mudou).length) {
      throwIfError(await supabase.from(table).update(mudou).eq("id", item.id));
    }
  }
}

export async function syncDemandas(prevList, nextList) {
  await syncRowsParcial("demandas", prevList, nextList, demandaToRow);
  const prevMap = new Map(prevList.map((d) => [d.id, d]));
  for (const d of nextList) {
    const prevItens = prevMap.get(d.id)?.itens || [];
    const nextItens = d.itens || [];
    // A posição na lista também é uma coluna: reordenar atualiza só "ordem".
    const comPosicao = (lista) => lista.map((it, i) => ({ ...it, _ordem: i }));
    await syncRowsParcial("demanda_itens", comPosicao(prevItens), comPosicao(nextItens), (it) => itemToRow(d.id, it, it._ordem));
  }
}

// ---------------- Propostas ----------------

function propostaToRow(p) {
  return {
    id: p.id,
    numero: p.numero != null ? String(p.numero) : "",
    titulo: p.titulo || "",
    tipo: p.tipo || "",
    cliente_id: n(p.clienteId),
    cliente_nome: p.clienteNome || "",
    valor_total: num(p.valorTotal),
    data_geracao: n(p.dataGeracao),
    data_confirmacao: n(p.dataConfirmacao),
    status: p.status || "Pendente",
    // colunas da migração 029: só são enviadas quando existem no banco
    ...(p.dados !== undefined && { dados: p.dados }),
    ...(p.demandaId !== undefined && { demanda_id: n(p.demandaId) }),
    // coluna da migração 032
    ...(p.retornoPrevisto !== undefined && { retorno_previsto: n(p.retornoPrevisto) }),
  };
}
function propostaFromRow(r) {
  return {
    id: r.id,
    numero: r.numero,
    titulo: r.titulo,
    tipo: r.tipo,
    clienteId: r.cliente_id || "",
    clienteNome: r.cliente_nome,
    valorTotal: Number(r.valor_total) || 0,
    dataGeracao: r.data_geracao,
    dataConfirmacao: r.data_confirmacao || "",
    status: r.status,
    dados: r.dados === undefined ? undefined : r.dados,
    demandaId: r.demanda_id === undefined ? undefined : r.demanda_id || "",
    retornoPrevisto: r.retorno_previsto === undefined ? undefined : r.retorno_previsto || "",
  };
}
export async function listPropostas() {
  const res = await supabase.from("propostas").select("*").order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map(propostaFromRow);
}
export async function syncPropostas(prevList, nextList) {
  return syncRows("propostas", prevList, nextList, propostaToRow);
}

// ---------------- Kanban tasks ----------------

function kanbanToRow(t) {
  return {
    id: t.id,
    titulo: t.titulo || "",
    data: n(t.data),
    concluida: !!t.concluida,
    cliente_id: n(t.clienteId),
    notas: t.notas || "",
  };
}
function kanbanFromRow(r) {
  return {
    id: r.id,
    titulo: r.titulo,
    data: r.data || "",
    concluida: r.concluida,
    clienteId: r.cliente_id || "",
    notas: r.notas,
  };
}
export async function listKanbanTasks() {
  const res = await supabase.from("kanban_tasks").select("*").order("created_at", { ascending: true });
  throwIfError(res);
  return res.data.map(kanbanFromRow);
}
export async function syncKanbanTasks(prevList, nextList) {
  return syncRows("kanban_tasks", prevList, nextList, kanbanToRow);
}

// ---------------- Tags ----------------

function tagToRow(tg) {
  return { id: tg.id, nome: tg.nome || "", cor: tg.cor || "" };
}
function tagFromRow(r) {
  return { id: r.id, nome: r.nome, cor: r.cor };
}
export async function listTags() {
  const res = await supabase.from("tags").select("*").order("created_at", { ascending: true });
  throwIfError(res);
  return res.data.map(tagFromRow);
}
export async function syncTags(prevList, nextList) {
  return syncRows("tags", prevList, nextList, tagToRow);
}

// ---------------- Transacoes (+ transacao_tags) ----------------

function transacaoToRow(t) {
  return {
    id: t.id,
    tipo: t.tipo,
    descricao: t.descricao || "",
    categoria: t.categoria || "",
    tipo_receita: t.tipoReceita || "",
    natureza: t.natureza || "Variável",
    valor: num(t.valor),
    data: n(t.data),
    status_pagamento: t.statusPagamento || "Pendente",
    demanda_id: n(t.demandaId),
    cliente_id: n(t.clienteId),
    observacoes: t.observacoes || "",
    parcela_grupo_id: n(t.parcelaGrupoId),
    parcela_atual: t.parcelaAtual != null ? t.parcelaAtual : null,
    parcela_total: t.parcelaTotal != null ? t.parcelaTotal : null,
    nota_emitida: !!t.notaEmitida,
    data_nota_emitida: n(t.dataNotaEmitida),
    // colunas da migração 029: só são enviadas quando existem no banco
    ...(t.formaPagamento !== undefined && { forma_pagamento: t.formaPagamento || null }),
    ...(t.propostaId !== undefined && { proposta_id: n(t.propostaId) }),
  };
}
function transacaoFromRow(r) {
  return {
    id: r.id,
    tipo: r.tipo,
    descricao: r.descricao,
    categoria: r.categoria,
    tipoReceita: r.tipo_receita || "",
    natureza: r.natureza,
    valor: String(r.valor),
    data: r.data || "",
    statusPagamento: r.status_pagamento,
    demandaId: r.demanda_id || "",
    clienteId: r.cliente_id || "",
    observacoes: r.observacoes,
    parcelaGrupoId: r.parcela_grupo_id || "",
    parcelaAtual: r.parcela_atual,
    parcelaTotal: r.parcela_total,
    notaEmitida: !!r.nota_emitida,
    dataNotaEmitida: r.data_nota_emitida || "",
    formaPagamento: r.forma_pagamento === undefined ? undefined : r.forma_pagamento || "",
    propostaId: r.proposta_id === undefined ? undefined : r.proposta_id || "",
  };
}
export async function listTransacoes() {
  const res = await supabase.from("transacoes").select("*").order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map((r) => transacaoFromRow(r));
}
export async function syncTransacoes(prevList, nextList) {
  await syncRows("transacoes", prevList, nextList, transacaoToRow);
}

// ---------------- Equipamentos ----------------

function equipamentoToRow(e) {
  return {
    id: e.id,
    nome: e.nome || "",
    categoria: e.categoria || "",
    status: e.status || "Disponível",
    numero_serie: e.numeroSerie || "",
    responsavel: e.responsavel || "",
    local: e.local || "",
    valor_compra: numOrNull(e.valorCompra),
    quantidade: intOrNull(e.quantidade) ?? 1,
    data_compra: n(e.dataCompra),
    observacoes: e.observacoes || "",
    criado_em: n(e.criadoEm),
  };
}
function equipamentoFromRow(r) {
  return {
    id: r.id,
    nome: r.nome,
    categoria: r.categoria,
    status: r.status,
    numeroSerie: r.numero_serie,
    responsavel: r.responsavel,
    local: r.local,
    valorCompra: r.valor_compra != null ? String(r.valor_compra) : "",
    quantidade: r.quantidade != null ? r.quantidade : 1,
    dataCompra: r.data_compra || "",
    observacoes: r.observacoes,
    criadoEm: r.criado_em,
  };
}
export async function listEquipamentos() {
  const res = await supabase.from("equipamentos").select("*").order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map(equipamentoFromRow);
}
export async function syncEquipamentos(prevList, nextList) {
  return syncRows("equipamentos", prevList, nextList, equipamentoToRow);
}

// ---------------- Tipos de produção ----------------

export async function listTiposProducao() {
  const res = await supabase.from("tipos_producao").select("*").order("ordem", { ascending: true });
  throwIfError(res);
  return res.data.map((r) => r.nome);
}
export async function seedTiposProducaoSeVazio(defaults) {
  const atuais = await listTiposProducao();
  if (atuais.length) return atuais;
  throwIfError(
    await supabase.from("tipos_producao").insert(defaults.map((nome, i) => ({ nome, ordem: i })))
  );
  return defaults;
}
export async function syncTiposProducao(prevList, nextList) {
  const prevSet = new Set(prevList);
  const nextSet = new Set(nextList);
  const toDelete = prevList.filter((nomeItem) => !nextSet.has(nomeItem));
  const toInsert = nextList
    .filter((nomeItem) => !prevSet.has(nomeItem))
    .map((nomeItem) => ({ nome: nomeItem, ordem: nextList.indexOf(nomeItem) }));
  if (toDelete.length) {
    throwIfError(await supabase.from("tipos_producao").delete().in("nome", toDelete));
  }
  if (toInsert.length) {
    throwIfError(await supabase.from("tipos_producao").insert(toInsert));
  }
}

export async function renomearTipoProducaoRow(nomeAntigo, nomeNovo, ordem) {
  throwIfError(await supabase.from("tipos_producao").delete().eq("nome", nomeAntigo));
  throwIfError(await supabase.from("tipos_producao").insert({ nome: nomeNovo, ordem }));
}

// ---------------- Tipos de receita ----------------

export async function listTiposReceita() {
  const res = await supabase.from("tipos_receita").select("*").order("ordem", { ascending: true });
  throwIfError(res);
  return res.data.map((r) => r.nome);
}
export async function seedTiposReceitaSeVazio(defaults) {
  const atuais = await listTiposReceita();
  if (atuais.length) return atuais;
  throwIfError(
    await supabase.from("tipos_receita").insert(defaults.map((nome, i) => ({ nome, ordem: i })))
  );
  return defaults;
}
export async function syncTiposReceita(prevList, nextList) {
  const prevSet = new Set(prevList);
  const nextSet = new Set(nextList);
  const toDelete = prevList.filter((nomeItem) => !nextSet.has(nomeItem));
  const toInsert = nextList
    .filter((nomeItem) => !prevSet.has(nomeItem))
    .map((nomeItem) => ({ nome: nomeItem, ordem: nextList.indexOf(nomeItem) }));
  if (toDelete.length) {
    throwIfError(await supabase.from("tipos_receita").delete().in("nome", toDelete));
  }
  if (toInsert.length) {
    throwIfError(await supabase.from("tipos_receita").insert(toInsert));
  }
}

// ---------------- Categorias de equipamento ----------------

export async function listCategoriasEquipamento() {
  const res = await supabase.from("categorias_equipamento").select("*").order("ordem", { ascending: true });
  throwIfError(res);
  return res.data.map((r) => r.nome);
}
export async function seedCategoriasEquipamentoSeVazio(defaults) {
  const atuais = await listCategoriasEquipamento();
  if (atuais.length) return atuais;
  throwIfError(
    await supabase.from("categorias_equipamento").insert(defaults.map((nome, i) => ({ nome, ordem: i })))
  );
  return defaults;
}
export async function syncCategoriasEquipamento(prevList, nextList) {
  const prevSet = new Set(prevList);
  const nextSet = new Set(nextList);
  const toDelete = prevList.filter((nomeItem) => !nextSet.has(nomeItem));
  const toInsert = nextList
    .filter((nomeItem) => !prevSet.has(nomeItem))
    .map((nomeItem) => ({ nome: nomeItem, ordem: nextList.indexOf(nomeItem) }));
  if (toDelete.length) {
    throwIfError(await supabase.from("categorias_equipamento").delete().in("nome", toDelete));
  }
  if (toInsert.length) {
    throwIfError(await supabase.from("categorias_equipamento").insert(toInsert));
  }
}

// ---------------- Cores de status ----------------

export async function listCoresStatus() {
  const res = await supabase.from("cores_status").select("*");
  throwIfError(res);
  const obj = {};
  for (const row of res.data) obj[row.chave] = row.cor;
  return obj;
}
export async function syncCoresStatus(prevObj, nextObj) {
  const changedKeys = Object.keys(nextObj).filter((k) => nextObj[k] !== prevObj[k]);
  if (!changedKeys.length) return;
  const rows = changedKeys.map((k) => ({ chave: k, cor: nextObj[k] }));
  throwIfError(await supabase.from("cores_status").upsert(rows, { onConflict: "user_id,chave" }));
}

// ---------------- Metas (period-keyed) ----------------

async function listMetas(table, keyCol) {
  const res = await supabase.from(table).select("*");
  throwIfError(res);
  const obj = {};
  for (const row of res.data) obj[row[keyCol]] = row.valor;
  return obj;
}
async function syncMetas(table, keyCol, prevObj, nextObj, parse) {
  const changedKeys = Object.keys(nextObj).filter((k) => String(nextObj[k]) !== String(prevObj[k]));
  if (!changedKeys.length) return;
  const rows = changedKeys.map((k) => ({ [keyCol]: k, valor: parse(nextObj[k]) }));
  throwIfError(await supabase.from(table).upsert(rows, { onConflict: `user_id,${keyCol}` }));
}

export const listMetasMensais = () => listMetas("metas_mensais", "mes");
export const listMetasAnuais = () => listMetas("metas_anuais", "ano");
export const listMetasClientesMensais = () => listMetas("metas_clientes_mensais", "mes");

export const syncMetasMensais = (prev, next) => syncMetas("metas_mensais", "mes", prev, next, (v) => num(v));
export const syncMetasAnuais = (prev, next) => syncMetas("metas_anuais", "ano", prev, next, (v) => num(v));
export const syncMetasClientesMensais = (prev, next) =>
  syncMetas("metas_clientes_mensais", "mes", prev, next, (v) => intOrNull(v) ?? 0);

export const listProLaboreMensal = () => listMetas("pro_labore_mensal", "mes");
export const syncProLaboreMensal = (prev, next) => syncMetas("pro_labore_mensal", "mes", prev, next, (v) => num(v));

// ---------------- Status de demandas ----------------

function statusDemandaToRow(s) {
  return {
    id: s.id,
    nome: s.nome || "",
    cor: s.cor || "#8a8f98",
    ordem: Number.isFinite(s.ordem) ? s.ordem : 0,
  };
}
function statusDemandaFromRow(r) {
  return {
    id: r.id,
    nome: r.nome,
    cor: r.cor,
    ordem: r.ordem || 0,
  };
}
export async function listStatusDemandas() {
  const res = await supabase.from("status_demandas").select("*").order("ordem", { ascending: true });
  throwIfError(res);
  return res.data.map(statusDemandaFromRow);
}
export async function seedStatusDemandasSeVazio(defaults) {
  const atuais = await listStatusDemandas();
  if (atuais.length) return atuais;
  const rows = defaults.map((d, i) => statusDemandaToRow({ ...d, ordem: i }));
  throwIfError(await supabase.from("status_demandas").insert(rows));
  return defaults.map((d, i) => ({ ...d, ordem: i }));
}
export async function syncStatusDemandas(prevList, nextList) {
  return syncRows("status_demandas", prevList, nextList, statusDemandaToRow);
}

// ---------------- Parâmetros financeiros (saúde financeira) ----------------

export async function getParametrosFinanceiros() {
  const res = await supabase.from("parametros_financeiros").select("*").maybeSingle();
  throwIfError(res);
  const r = res.data;
  return {
    pctImposto: r ? Number(r.pct_imposto) || 0 : 0,
    pctReserva: r ? Number(r.pct_reserva) || 0 : 0,
    pctInss: r && r.pct_inss != null ? Number(r.pct_inss) || 0 : 11,
  };
}
export async function setParametrosFinanceiros(p) {
  const { data: { user } } = await supabase.auth.getUser();
  throwIfError(
    await supabase.from("parametros_financeiros").upsert({
      user_id: user.id,
      pct_imposto: num(p.pctImposto),
      pct_reserva: num(p.pctReserva),
      pct_inss: num(p.pctInss),
    })
  );
}

// ---------------- Processos internos ----------------

export async function listProcessosCategorias() {
  const res = await supabase.from("processos_categorias").select("*").order("ordem", { ascending: true });
  throwIfError(res);
  return res.data.map((r) => r.nome);
}
export async function seedProcessosCategoriasSeVazio(defaults) {
  const atuais = await listProcessosCategorias();
  if (atuais.length) return atuais;
  throwIfError(
    await supabase.from("processos_categorias").insert(defaults.map((nome, i) => ({ nome, ordem: i })))
  );
  return defaults;
}
export async function syncProcessosCategorias(prevList, nextList) {
  const prevSet = new Set(prevList);
  const nextSet = new Set(nextList);
  const toDelete = prevList.filter((nomeItem) => !nextSet.has(nomeItem));
  const toInsert = nextList
    .filter((nomeItem) => !prevSet.has(nomeItem))
    .map((nomeItem) => ({ nome: nomeItem, ordem: nextList.indexOf(nomeItem) }));
  if (toDelete.length) {
    throwIfError(await supabase.from("processos_categorias").delete().in("nome", toDelete));
  }
  if (toInsert.length) {
    throwIfError(await supabase.from("processos_categorias").insert(toInsert));
  }
}

function processoDocToRow(d) {
  return {
    id: d.id,
    categoria: d.categoria || "",
    titulo: d.titulo || "",
    conteudo_texto: d.conteudoTexto || null,
    arquivo_path: d.arquivoPath || null,
    arquivo_nome: d.arquivoNome || null,
    observacoes: d.observacoes || "",
  };
}
function processoDocFromRow(r) {
  return {
    id: r.id,
    categoria: r.categoria,
    titulo: r.titulo,
    conteudoTexto: r.conteudo_texto || "",
    arquivoPath: r.arquivo_path || "",
    arquivoNome: r.arquivo_nome || "",
    observacoes: r.observacoes,
  };
}
export async function listProcessosDocumentos() {
  const res = await supabase.from("processos_documentos").select("*").order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map(processoDocFromRow);
}
export async function syncProcessosDocumentos(prevList, nextList) {
  return syncRows("processos_documentos", prevList, nextList, processoDocToRow);
}

export async function uploadProcessoArquivo(userId, documentoId, file) {
  const path = `${userId}/${documentoId}-${file.name}`;
  const res = await supabase.storage.from("processos-internos").upload(path, file, { upsert: true });
  throwIfError(res);
  return { path, nome: file.name };
}
export async function downloadProcessoArquivo(path) {
  const res = await supabase.storage.from("processos-internos").download(path);
  throwIfError(res);
  return res.data;
}
export async function deleteProcessoArquivo(path) {
  throwIfError(await supabase.storage.from("processos-internos").remove([path]));
}

export async function uploadCapaCliente(userId, clienteId, file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${userId}/${clienteId}-cover-${Date.now()}.${ext}`;
  const res = await supabase.storage.from("capas-cliente").upload(path, file, { upsert: true, contentType: file.type });
  throwIfError(res);
  const { data } = supabase.storage.from("capas-cliente").getPublicUrl(path);
  return data.publicUrl;
}

// ---------------- Arquivos do cliente (cópias de Proposta/Contrato) ----------------

function arquivoClienteFromRow(r) {
  return {
    id: r.id,
    clienteId: r.cliente_id,
    tipo: r.tipo,
    nome: r.nome,
    arquivoPath: r.arquivo_path,
    criadoEm: r.created_at,
  };
}

export async function listArquivosCliente(clienteId) {
  const res = await supabase
    .from("arquivos_cliente")
    .select("*")
    .eq("cliente_id", clienteId)
    .order("created_at", { ascending: false });
  throwIfError(res);
  return res.data.map(arquivoClienteFromRow);
}

export async function uploadArquivoCliente(userId, clienteId, tipo, blob, nome) {
  const id = "af_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  const path = `${userId}/${clienteId}-${id}-${nome}`;
  throwIfError(await supabase.storage.from("arquivos-cliente").upload(path, blob, { upsert: true, contentType: "application/pdf" }));
  const res = await supabase
    .from("arquivos_cliente")
    .insert({ id, cliente_id: clienteId, tipo, nome, arquivo_path: path })
    .select()
    .single();
  throwIfError(res);
  return arquivoClienteFromRow(res.data);
}

export async function downloadArquivoCliente(path) {
  const res = await supabase.storage.from("arquivos-cliente").download(path);
  throwIfError(res);
  return res.data;
}

export async function deleteArquivoCliente(id, path) {
  await supabase.storage.from("arquivos-cliente").remove([path]);
  throwIfError(await supabase.from("arquivos_cliente").delete().eq("id", id));
}

// ---------- Equipe e acessos ----------
function equipeMembroFromRow(r) {
  return {
    id: r.id, nome: r.nome, email: r.email, papel: r.papel, clientesIds: r.clientes_ids || [], ativo: r.ativo,
    // undefined enquanto a migração 026 não for rodada
    acessoCriadoEm: r.acesso_criado_em, conviteExpira: r.convite_expira,
  };
}
export async function listEquipeMembros() {
  const res = await supabase.from("equipe_membros").select("*").order("created_at");
  throwIfError(res);
  return res.data.map(equipeMembroFromRow);
}
export async function criarEquipeMembro({ nome, email, papel, clientesIds }) {
  throwIfError(await supabase.from("equipe_membros").insert({
    nome: nome.trim(),
    email: email.trim().toLowerCase(),
    papel,
    clientes_ids: papel === "social" ? clientesIds : [],
  }));
}
export async function atualizarEquipeMembro(id, campos) {
  const row = {};
  if ("nome" in campos) row.nome = campos.nome.trim();
  if ("papel" in campos) row.papel = campos.papel;
  if ("ativo" in campos) row.ativo = campos.ativo;
  if ("clientesIds" in campos) row.clientes_ids = campos.clientesIds;
  throwIfError(await supabase.from("equipe_membros").update(row).eq("id", id));
}
// Código de primeiro acesso. Com redefinir = true, apaga o login anterior pra pessoa criar outra senha.
export async function gerarCodigoAcesso(membroId, redefinir = false) {
  const { data, error } = await supabase.rpc("equipe_gerar_codigo", { p_membro: membroId, p_redefinir: redefinir });
  if (error) throw error;
  return data;
}
export async function excluirEquipeMembro(id) {
  throwIfError(await supabase.from("equipe_membros").delete().eq("id", id));
}

// Dados da tela da equipe. Devolve null quando o login é o dono do próprio painel
// (ou quando a migração 025 ainda não foi rodada).
export async function getPainelEquipe() {
  const { data, error } = await supabase.rpc("painel_equipe");
  if (error) {
    if (error.code === "PGRST202") return null;
    throw error;
  }
  return data;
}

// ---------- Colaboração: materiais, cronograma e recados (visão do dono) ----------
export async function listMateriais() {
  const res = await supabase.from("materiais_cliente").select("*").order("created_at");
  throwIfError(res);
  return res.data.map((r) => ({ id: r.id, clienteId: r.cliente_id, titulo: r.titulo, link: r.link, texto: r.texto }));
}
export async function salvarMaterial(m) {
  const row = { cliente_id: m.clienteId, titulo: m.titulo.trim(), link: (m.link || "").trim(), texto: m.texto || "" };
  const q = supabase.from("materiais_cliente");
  throwIfError(await (m.id ? q.update(row).eq("id", m.id) : q.insert(row)));
}
export async function excluirMaterial(id) {
  throwIfError(await supabase.from("materiais_cliente").delete().eq("id", id));
}

export async function listAgendaCliente() {
  const res = await supabase.from("agenda_cliente").select("*").order("data");
  throwIfError(res);
  return res.data.map((r) => ({
    id: r.id, clienteId: r.cliente_id || "", tipo: r.tipo, titulo: r.titulo, data: r.data, hora: r.hora,
    rede: r.rede, descricao: r.descricao, link: r.link, status: r.status, autorNome: r.autor_nome,
  }));
}
export async function salvarAgenda(i) {
  const row = {
    cliente_id: i.clienteId || null, tipo: i.tipo, titulo: i.titulo.trim(), data: i.data, hora: i.hora || "",
    rede: i.rede || "", descricao: i.descricao || "", link: (i.link || "").trim(), status: i.status || "planejado",
  };
  const q = supabase.from("agenda_cliente");
  const res = await (i.id ? q.update(row).eq("id", i.id) : q.insert(row));
  // Compromisso sem cliente depende da migração 032.
  if (res.error && (res.error.code === "23502" || res.error.code === "23514")) {
    throw new Error("Para salvar compromissos sem cliente, rode a migração 032 no Supabase.");
  }
  throwIfError(res);
}
export async function excluirAgenda(id) {
  throwIfError(await supabase.from("agenda_cliente").delete().eq("id", id));
}

export async function listRecados() {
  const res = await supabase.from("recados").select("*").order("created_at", { ascending: false }).limit(200);
  throwIfError(res);
  return res.data;
}
export async function enviarRecadoDono({ destino, clienteId, texto }) {
  throwIfError(await supabase.from("recados").insert({
    para_membro_id: destino === "todos" ? null : destino,
    para_todos: destino === "todos",
    cliente_id: clienteId || null,
    texto,
  }));
}
export async function excluirRecado(id) {
  throwIfError(await supabase.from("recados").delete().eq("id", id));
}
export async function marcarRecadoLido(id) {
  throwIfError(await supabase.rpc("marcar_recado_lido", { p_id: id }));
}

// ---------- Gravações feitas pela equipe (as permissões são conferidas no banco) ----------
export async function equipeSalvarAgenda(item) {
  throwIfError(await supabase.rpc("equipe_salvar_agenda", { p: item }));
}
export async function equipeExcluirAgenda(id) {
  throwIfError(await supabase.rpc("equipe_excluir_agenda", { p_id: id }));
}
export async function equipeSalvarNota(nota) {
  throwIfError(await supabase.rpc("equipe_salvar_nota", { p: nota }));
}
export async function equipeExcluirNota(id) {
  throwIfError(await supabase.rpc("equipe_excluir_nota", { p_id: id }));
}
export async function equipeEnviarRecado(recado) {
  throwIfError(await supabase.rpc("equipe_enviar_recado", { p: recado }));
}
export async function equipeResponderVideo(resposta) {
  throwIfError(await supabase.rpc("equipe_responder_video", { p: resposta }));
}
