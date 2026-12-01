// Cálculos da tela Relatórios. Funções puras, sem React.
// Regra de contagem: a mesma do topo do painel. Cada vídeo (e cada corte) é uma entrega;
// ela entra no período se vence nele ou se foi concluída nele.
import { unidadesDoTrabalho, urgenciaDaUnidade } from "./trabalhos.js";

const num = (v) => parseFloat(v) || 0;
const mesDe = (iso) => (iso ? iso.slice(0, 7) : "");

export function somaMeses(mes, n) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

// tipo: "mes" | "trimestre" | "ano" | "tudo". Devolve { de, ate } em "AAAA-MM", ou null (tudo).
export function intervaloDo(tipo, ancora) {
  if (tipo === "mes") return { de: ancora, ate: ancora };
  if (tipo === "trimestre") return { de: somaMeses(ancora, -2), ate: ancora };
  if (tipo === "ano") return { de: ancora.slice(0, 4) + "-01", ate: ancora.slice(0, 4) + "-12" };
  return null;
}
export const passoDoPeriodo = (tipo) => (tipo === "ano" ? 12 : tipo === "trimestre" ? 3 : 1);
export const dentro = (iso, intervalo) => !intervalo || (!!iso && mesDe(iso) >= intervalo.de && mesDe(iso) <= intervalo.ate);

// Uma linha por entrega, junto com a demanda dela.
export function entregasDetalhadas(demandas) {
  return demandas.flatMap((d) => unidadesDoTrabalho(d).map((u) => ({ demanda: d, status: u.status, prazo: u.prazo, conclusao: u.conclusao })));
}

export function entregasNoPeriodo(lista, intervalo) {
  return lista
    .map((e) => ({ ...e, concluida: e.status === "Finalizada" && dentro(e.conclusao, intervalo) }))
    .filter((e) => !intervalo || e.concluida || dentro(e.prazo, intervalo));
}

export function resumo(lista) {
  return {
    entregas: lista.length,
    concluidas: lista.filter((e) => e.concluida).length,
    abertas: lista.filter((e) => e.status !== "Finalizada").length,
    atrasadasAbertas: lista.filter((e) => urgenciaDaUnidade(e).tone === "late").length,
    projetos: new Set(lista.map((e) => e.demanda.id)).size,
  };
}

// Pontualidade é medida por projeto: é o que os dados sustentam, porque a data de aprovação
// é registrada na demanda inteira, e não em cada vídeo.
export function aprovadosNoPrazo(demandas) {
  const comData = demandas.filter((d) => d.status === "Finalizada" && d.dataEntrega && d.dataAprovacao);
  return { noPrazo: comData.filter((d) => d.dataAprovacao <= d.dataEntrega).length, base: comData.length };
}

// Dias entre o envio para aprovação e a aprovação, por demanda. Datas invertidas são ignoradas.
export function tempoDeAprovacao(demandas) {
  const dias = demandas
    .filter((d) => d.dataEnvioAprovacao && d.dataAprovacao && d.dataAprovacao >= d.dataEnvioAprovacao)
    .map((d) => Math.round((new Date(d.dataAprovacao + "T12:00:00") - new Date(d.dataEnvioAprovacao + "T12:00:00")) / 86400000))
    .sort((a, b) => a - b);
  if (!dias.length) return { dias: null, base: 0 };
  const meio = Math.floor(dias.length / 2);
  const mediana = dias.length % 2 ? dias[meio] : (dias[meio - 1] + dias[meio]) / 2;
  return { dias: Math.round(mediana), base: dias.length };
}

// Agrupa e conta, do maior para o menor.
export function contarPor(lista, chave) {
  const grupos = new Map();
  lista.forEach((e) => {
    const k = chave(e) || "";
    grupos.set(k, (grupos.get(k) || 0) + 1);
  });
  return [...grupos].map(([nome, total]) => ({ nome, total, pct: lista.length ? (total / lista.length) * 100 : 0 }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
}

const receitaDeVenda = (t) => t.tipo === "Receita" && t.tipoReceita !== "Retirada de Reserva";

// Quem mais demandou no período.
//  atual / anterior  entregas já filtradas pelo período (anterior = null quando não há comparação)
//  transacoes        para a receita por cliente (null quando há filtro de tipo de produção)
export function rankingDeClientes({ atual, anterior, transacoes, intervalo }) {
  const grupos = new Map();
  atual.forEach((e) => {
    const k = e.demanda.clienteId || "";
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(e);
  });
  const total = atual.length;
  return [...grupos].map(([clienteId, lista]) => {
    const r = resumo(lista);
    const receita = transacoes && clienteId
      ? transacoes.filter((t) => receitaDeVenda(t) && t.clienteId === clienteId && t.data && dentro(t.data, intervalo)).reduce((s, t) => s + num(t.valor), 0)
      : null;
    const demandas = [...new Map(lista.map((e) => [e.demanda.id, e.demanda])).values()];
    return {
      clienteId,
      ...r,
      pct: total ? (r.entregas / total) * 100 : 0,
      antes: anterior ? anterior.filter((e) => (e.demanda.clienteId || "") === clienteId).length : null,
      receita,
      porEntrega: receita > 0 ? receita / r.entregas : null,
      aprovacao: tempoDeAprovacao(demandas),
      pontualidade: aprovadosNoPrazo(demandas),
      tipos: contarPor(lista, (e) => e.demanda.tipo),
      listaProjetos: demandas.map((d) => {
        const dele = lista.filter((e) => e.demanda.id === d.id);
        return { demanda: d, entregas: dele.length, concluidas: dele.filter((e) => e.concluida).length };
      }).sort((a, b) => (b.demanda.dataEntrega || "").localeCompare(a.demanda.dataEntrega || "")),
    };
  }).sort((a, b) => b.entregas - a.entregas || b.projetos - a.projetos);
}

// Clientes que já demandaram antes do período e não têm nenhuma entrega nele.
export function clientesSemDemanda(todas, doPeriodo, intervalo) {
  if (!intervalo) return [];
  const presentes = new Set(doPeriodo.map((e) => e.demanda.clienteId));
  const ultimas = new Map();
  todas.forEach((e) => {
    const k = e.demanda.clienteId;
    const data = e.conclusao || e.prazo;
    if (!k || presentes.has(k) || !data || mesDe(data) >= intervalo.de) return;
    if (!ultimas.has(k) || data > ultimas.get(k)) ultimas.set(k, data);
  });
  return [...ultimas].map(([clienteId, ultima]) => ({ clienteId, ultima })).sort((a, b) => b.ultima.localeCompare(a.ultima));
}

// Volume dos últimos 12 meses até o mês informado, sem os meses vazios do começo.
export function volumePorMes(todas, ate, quantos = 12) {
  const meses = Array.from({ length: quantos }, (_, i) => somaMeses(ate, i - quantos + 1));
  const linhas = meses.map((mes) => {
    const lista = entregasNoPeriodo(todas, { de: mes, ate: mes });
    const concluidas = lista.filter((e) => e.concluida).length;
    return { mes, total: lista.length, concluidas, abertas: lista.length - concluidas };
  });
  const primeiro = linhas.findIndex((l) => l.total > 0);
  return primeiro < 0 ? [] : linhas.slice(primeiro);
}

export function receitasPorTipo(transacoes, intervalo) {
  const lista = transacoes.filter((t) => receitaDeVenda(t) && t.data && dentro(t.data, intervalo));
  const total = lista.reduce((s, t) => s + num(t.valor), 0);
  const grupos = new Map();
  lista.forEach((t) => grupos.set(t.tipoReceita || "", (grupos.get(t.tipoReceita || "") || 0) + num(t.valor)));
  return [...grupos].map(([nome, valor]) => ({ nome, total: valor, pct: total ? (valor / total) * 100 : 0 }))
    .sort((a, b) => b.total - a.total);
}

// Confirmadas contam pelo mês da confirmação; as demais, pelo mês em que foram geradas.
export function resumoDePropostas(propostas, intervalo) {
  const geradas = propostas.filter((p) => dentro(p.dataGeracao, intervalo));
  const confirmadas = propostas.filter((p) => p.status === "Confirmada" && dentro(p.dataConfirmacao || p.dataGeracao, intervalo));
  const pendentes = geradas.filter((p) => p.status === "Pendente").length;
  const recusadas = geradas.filter((p) => p.status === "Recusada").length;
  const decididas = confirmadas.length + recusadas;
  const valorConfirmado = confirmadas.reduce((s, p) => s + num(p.valorTotal), 0);
  return {
    geradas: geradas.length,
    pendentes,
    recusadas,
    confirmadas: confirmadas.length,
    conversao: decididas ? Math.round((confirmadas.length / decididas) * 100) : null,
    valorConfirmado,
    ticketMedio: confirmadas.length ? valorConfirmado / confirmadas.length : null,
    valorAguardando: geradas.filter((p) => p.status === "Pendente").reduce((s, p) => s + num(p.valorTotal), 0),
  };
}
