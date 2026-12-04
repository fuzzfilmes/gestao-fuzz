// Regras de status e prazo dos trabalhos, usadas pelo painel do dono e pela tela da equipe.

function hojeLocalISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// Status que vale pra um vídeo: é o do próprio vídeo. Só a demanda Finalizada ou em
// Standby vale pra todos os vídeos que ainda não foram finalizados. A aprovação é
// sempre por vídeo, então o status "Aguardando aprovação" da demanda não é repassado.
export function statusEfetivoDoItem(d, statusItem) {
  if (statusItem === "Finalizada" || d.status === "Finalizada") return "Finalizada";
  if (d.status === "Standby") return "Standby";
  return statusItem || "Não iniciada";
}

// ---------- Entregas: cada vídeo e, nos Podcasts com cortes, os cortes de cada episódio ----------
export const ehPodcast = (tipo) => (tipo || "").trim().toLowerCase() === "podcast";

// Cortes guardados de uma demanda que mudou de tipo ficam escondidos e não entram em conta nenhuma.
export const cortesVisiveis = (d) => ehPodcast(d.tipo) && !!d.temCortes;

export function entregasDe(d) {
  const lista = [];
  (d.itens || []).forEach((it, i) => {
    const nome = it.nome || "Vídeo " + (i + 1);
    lista.push({
      itemId: it.id, parte: "video", indice: i, nome, status: it.status || "",
      prazoProprio: it.dataEntrega || "", dataConclusao: it.dataConclusao || "",
      link: it.link || "", retorno: it.retorno || "", retornoPor: it.retornoPor || "", retornoEm: it.retornoEm || "",
    });
    if (cortesVisiveis(d) && it.cortes) {
      const c = it.cortes;
      lista.push({
        itemId: it.id, parte: "cortes", indice: i, nome: "Cortes — " + nome, status: c.status || "",
        prazoProprio: c.prazo || "", dataConclusao: c.dataConclusao || "",
        link: c.link || "", retorno: c.retorno || "", retornoPor: c.retornoPor || "", retornoEm: c.retornoEm || "",
      });
    }
  });
  return lista;
}

// Unidades de trabalho de uma demanda: cada entrega (ou a própria demanda, se não tiver vídeos).
// Todos os números do painel são contados por unidade, então mudam a cada entrega concluída.
export function unidadesDoTrabalho(d) {
  if ((d.itens || []).length === 0) {
    return [{
      status: d.status || "Não iniciada",
      prazo: d.dataEntrega || "",
      conclusao: d.status === "Finalizada" ? d.dataAprovacao || "" : "",
    }];
  }
  return entregasDe(d).map((e) => {
    const status = statusEfetivoDoItem(d, e.status);
    return {
      status,
      prazo: e.prazoProprio || d.dataEntrega || "",
      conclusao: status === "Finalizada"
        ? e.dataConclusao || (d.status === "Finalizada" ? d.dataAprovacao : "") || e.prazoProprio || d.dataEntrega || ""
        : "",
    };
  });
}

// Entregas das demandas como itens da agenda. Cada vídeo (ou corte) com prazo próprio fica no
// seu dia; os que seguem o prazo da demanda ficam juntos num item só. Vídeo aprovado ou
// finalizado vira item à parte, marcado como concluído. Quem não tem prazo nenhum não
// aparece. Demandas sem vídeos viram um item no prazo da demanda.
export function entregasParaAgenda(demandas) {
  const itens = [];
  demandas.forEach((d) => {
    const unidades = (d.itens || []).length === 0
      ? [{ nome: "", data: d.dataEntrega || "", status: d.status || "Não iniciada" }]
      : entregasDe(d).map((e) => ({ nome: e.nome, data: e.prazoProprio || d.dataEntrega || "", status: statusEfetivoDoItem(d, e.status) }));
    const feita = (u) => u.status === STATUS_FINALIZADA || u.status === STATUS_APROVADO;
    const grupos = {};
    unidades.filter((u) => u.data).forEach((u) => {
      const chave = u.data + "|" + (feita(u) ? "1" : "0");
      (grupos[chave] = grupos[chave] || []).push(u);
    });
    const chaves = Object.keys(grupos).sort();
    chaves.forEach((chave) => {
      const grupo = grupos[chave];
      const [data, feito] = chave.split("|");
      const nomes = grupo.map((u) => u.nome).filter(Boolean);
      const todos = chaves.length === 1 && grupo.length === unidades.length;
      const status = [...new Set(grupo.map((u) => u.status))];
      itens.push({
        id: "entrega:" + d.id + ":" + chave,
        entrega: true,
        demandaId: d.id,
        clienteId: d.clienteId || "",
        tipo: "entrega",
        titulo: todos || nomes.length === 0 ? d.projeto || "Demanda" : (d.projeto || "Demanda") + " — " + nomes.join(", "),
        data,
        hora: "",
        status: feito === "1" ? "concluido" : "planejado",
        situacao: status.join(" / "),
      });
    });
  });
  return itens;
}

export const STATUS_AGUARDANDO = "Aguardando aprovação";
export const STATUS_APROVADO = "Aprovado";
export const STATUS_ALTERACAO = "Alteração solicitada";

export function urgenciaDaUnidade(u) {
  if (u.status === "Finalizada") return { label: "Concluído", tone: "done" };
  if (u.status === "Standby") return { label: "StandBy", tone: "standby" };
  if (u.status === "Aguardando aprovação") return { label: "Aguardando cliente", tone: "wait" };
  // Aprovado não atrasa mais, mas a demanda continua aberta até o dono finalizar.
  if (u.status === STATUS_APROVADO) return { label: "Aprovado", tone: "approved" };
  if (!u.prazo) return { label: "Sem prazo", tone: "neutral" };
  const today = new Date(hojeLocalISO() + "T00:00:00");
  const entrega = new Date(u.prazo + "T00:00:00");
  const diff = Math.round((entrega - today) / 86400000);
  if (diff < 0) return { label: "Atrasado", tone: "late" };
  if (diff <= 3) return { label: "Urgente", tone: "urgent" };
  return { label: "No prazo", tone: "ok" };
}

const SEVERIDADE_URGENCIA = { late: 4, urgent: 3, ok: 2, neutral: 1 };

export function getUrgencia(d) {
  const urgencias = unidadesDoTrabalho(d).map(urgenciaDaUnidade);
  const ativas = urgencias.filter((u) => SEVERIDADE_URGENCIA[u.tone]);
  if (ativas.length > 0) return ativas.reduce((a, b) => (SEVERIDADE_URGENCIA[b.tone] > SEVERIDADE_URGENCIA[a.tone] ? b : a));
  const espera = urgencias.find((u) => u.tone === "wait");
  if (espera) return espera;
  const parada = urgencias.find((u) => u.tone === "standby");
  if (parada) return parada;
  const aprovada = urgencias.find((u) => u.tone === "approved");
  if (aprovada) return aprovada;
  return { label: "Concluído", tone: "done" };
}

export const TONE_CLASS = {
  late: "badge-late",
  wait: "badge-wait",
  urgent: "badge-urgent",
  ok: "badge-ok",
  done: "badge-done",
  approved: "badge-done",
  standby: "badge-standby",
  neutral: "badge-neutral",
};

export function videoProgress(d) {
  if ((d.itens || []).length === 0) return null;
  const entregas = entregasDe(d);
  const done = entregas.filter((e) => e.status === "Finalizada").length;
  return { done, total: entregas.length };
}

export function ehNaoIniciado(st) {
  return !st || st === "Não iniciada" || st === "Não iniciado";
}

// Números de produção do topo do painel, contados por vídeo.
export function statsDeProducao(demandas) {
  let emAndamento = 0;
  let atrasado = 0;
  let aguardando = 0;
  demandas.forEach((d) => {
    unidadesDoTrabalho(d).forEach((u) => {
      if (u.status === "Finalizada" || u.status === "Standby" || u.status === STATUS_APROVADO) return;
      if (u.status === "Aguardando aprovação") { aguardando++; return; }
      if (urgenciaDaUnidade(u).tone === "late") atrasado++;
      if (u.status === "Em andamento" || (ehNaoIniciado(u.status) && d.status === "Em andamento")) emAndamento++;
    });
  });
  return { emAndamento, atrasado, aguardando };
}

// Entregas (ou demandas sem vídeos) que estão num dos status pedidos, pelo status que
// aparece na lista. Demandas finalizadas ou em standby ficam de fora.
export function videosComStatus(demandas, statusAceitos) {
  const lista = [];
  demandas.forEach((d) => {
    if (d.status === "Finalizada" || d.status === "Standby") return;
    if ((d.itens || []).length === 0) {
      if (statusAceitos.includes(d.status)) {
        lista.push({ demanda: d, itemId: "", parte: "video", nome: d.projeto, status: d.status, prazo: d.dataEntrega || "", link: d.link || "", retorno: d.retorno || "", retornoPor: d.retornoPor || "" });
      }
      return;
    }
    entregasDe(d).forEach((e) => {
      if (statusAceitos.includes(e.status)) {
        lista.push({ demanda: d, itemId: e.itemId, parte: e.parte, nome: e.nome, status: e.status, prazo: e.prazoProprio || d.dataEntrega || "", link: e.link || d.link || "", retorno: e.retorno, retornoPor: e.retornoPor });
      }
    });
  });
  return lista;
}

// ---------- Status da demanda calculado pelas entregas ----------
export const STATUS_FINALIZADA = "Finalizada";
export const STATUS_STANDBY = "Standby";

// null = não há o que calcular (demanda sem vídeos): o status continua escolhido à mão.
// A mesma regra existe no banco (equipe_status_calculado), usada quando a equipe aprova.
export function statusCalculado(d) {
  if ((d.itens || []).length === 0) return null;
  const lista = entregasDe(d).map((e) => e.status);
  if (lista.every((s) => s === STATUS_FINALIZADA)) return STATUS_FINALIZADA;
  if (lista.every(ehNaoIniciado)) return "Não iniciada";
  const prontas = [STATUS_APROVADO, STATUS_FINALIZADA];
  if (lista.every((s) => prontas.includes(s))) return STATUS_APROVADO;
  if (lista.every((s) => s === STATUS_AGUARDANDO || prontas.includes(s))) return STATUS_AGUARDANDO;
  return "Em andamento";
}

// Todas as entregas que ainda faltam (fora as finalizadas e as aprovadas) estão em Standby.
// Nesse caso a demanda inteira fica em Standby, como se tivesse sido pausada à mão.
export function todasParadas(d) {
  const faltam = entregasDe(d).map((e) => e.status).filter((s) => s !== STATUS_FINALIZADA && s !== STATUS_APROVADO);
  return faltam.length > 0 && faltam.every((s) => s === STATUS_STANDBY);
}

// Aplica o status calculado. Standby é uma pausa e suspende o cálculo.
export function comStatusCalculado(d, hoje = hojeLocalISO()) {
  if (d.status === STATUS_STANDBY) return d;
  if (todasParadas(d)) return { ...d, status: STATUS_STANDBY };
  const status = statusCalculado(d);
  if (status === null || status === d.status) return d;
  const novo = { ...d, status };
  if (status === STATUS_AGUARDANDO || status === STATUS_FINALIZADA) novo.dataEnvioAprovacao = d.dataEnvioAprovacao || hoje;
  if (status === STATUS_FINALIZADA) novo.dataAprovacao = d.dataAprovacao || hoje;
  return novo;
}

// Altera um campo de um vídeo ou dos cortes dele, cuidando das datas automáticas.
export function mudarEntrega(d, itemId, parte, campos, hoje = hojeLocalISO()) {
  const aplicar = (alvo) => {
    const novo = { ...alvo, ...campos };
    if ("status" in campos) novo.dataConclusao = campos.status === STATUS_FINALIZADA ? alvo.dataConclusao || hoje : "";
    return novo;
  };
  const itens = (d.itens || []).map((it) => {
    if (it.id !== itemId) return it;
    return parte === "cortes" ? { ...it, cortes: aplicar(it.cortes || { status: "Não iniciada" }) } : aplicar(it);
  });
  let novo = { ...d, itens };
  if (campos.status === STATUS_AGUARDANDO || campos.status === STATUS_FINALIZADA) novo.dataEnvioAprovacao = d.dataEnvioAprovacao || hoje;
  // Standby acompanha os vídeos: entra quando o último que faltava para, e sai quando algum volta a andar.
  if ("status" in campos) {
    if (d.status === STATUS_STANDBY && todasParadas(d) && !todasParadas(novo)) novo.status = statusCalculado(novo) || "Em andamento";
    else if (d.status !== STATUS_STANDBY && todasParadas(novo)) novo.status = STATUS_STANDBY;
  }
  return novo;
}

// "Retomar": se a pausa veio dos vídeos, os vídeos em Standby voltam a andar; senão só a demanda.
export function retomarDemanda(d) {
  let novo = d;
  if (todasParadas(d)) {
    novo = {
      ...d,
      itens: (d.itens || []).map((it) => ({
        ...it,
        status: it.status === STATUS_STANDBY ? "Em andamento" : it.status,
        ...(cortesVisiveis(d) && it.cortes?.status === STATUS_STANDBY ? { cortes: { ...it.cortes, status: "Em andamento" } } : {}),
      })),
    };
  }
  return { ...novo, status: statusCalculado(novo) || "Em andamento" };
}

// "Finalizar demanda": todas as entregas visíveis de uma vez.
export function finalizarDemanda(d, hoje = hojeLocalISO()) {
  let novo = { ...d, status: d.status === STATUS_STANDBY ? "Em andamento" : d.status };
  entregasDe(d).forEach((e) => {
    if (e.status !== STATUS_FINALIZADA) novo = mudarEntrega(novo, e.itemId, e.parte, { status: STATUS_FINALIZADA }, hoje);
  });
  return {
    ...novo,
    status: STATUS_FINALIZADA,
    dataEnvioAprovacao: novo.dataEnvioAprovacao || hoje,
    dataAprovacao: novo.dataAprovacao || hoje,
  };
}
