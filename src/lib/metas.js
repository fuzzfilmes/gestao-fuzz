// Cálculos da tela Metas. Funções puras, sem React.
// "Faturado" para a meta = notas emitidas no mês + recebimentos em dinheiro com data no mês.
// Quem chama entrega essa soma na função faturadoDoMes. O imposto continua só sobre as notas.

const num = (v) => parseFloat(v) || 0;

export function dinheiroDoMes(transacoes, mes) {
  return transacoes
    .filter((t) => t.tipo === "Receita" && t.tipoReceita !== "Retirada de Reserva" && t.formaPagamento === "Dinheiro" && (t.data || "").slice(0, 7) === mes)
    .reduce((s, t) => s + num(t.valor), 0);
}

export function mesesDoAno(ano) {
  return Array.from({ length: 12 }, (_, i) => ano + "-" + String(i + 1).padStart(2, "0"));
}

// Uma linha por mês do ano, a partir do primeiro que tem meta ou faturamento.
//  situacao: "batida" | "faltou" | "andamento" | "futuro" | "sem-meta"
export function mesAMes({ ano, mesAtual, metas, faturadoDoMes }) {
  const linhas = mesesDoAno(ano).map((mes) => {
    const meta = num(metas[mes]);
    const faturado = faturadoDoMes(mes);
    let situacao = "sem-meta";
    if (meta > 0) {
      if (faturado >= meta) situacao = "batida";
      else if (mes < mesAtual) situacao = "faltou";
      else situacao = mes === mesAtual ? "andamento" : "futuro";
    }
    return { mes, meta, faturado, pct: meta > 0 ? (faturado / meta) * 100 : null, situacao };
  });
  const primeiro = linhas.findIndex((l) => l.meta > 0 || l.faturado > 0);
  return primeiro < 0 ? [] : linhas.slice(primeiro);
}

export function resumoDoAno(linhas, mesAtual, metaAnual) {
  const faturado = linhas.reduce((s, l) => s + l.faturado, 0);
  const somaDasMetas = linhas.reduce((s, l) => s + l.meta, 0);
  const encerrados = linhas.filter((l) => l.mes < mesAtual);
  const comMeta = encerrados.filter((l) => l.meta > 0);
  const melhor = linhas.reduce((m, l) => (l.faturado > (m?.faturado || 0) ? l : m), null);
  // Sem meta anual definida, a referência é a soma das metas mensais.
  const referencia = num(metaAnual) || somaDasMetas;
  return {
    faturado,
    somaDasMetas,
    referencia,
    temMetaAnual: num(metaAnual) > 0,
    pct: referencia > 0 ? (faturado / referencia) * 100 : null,
    falta: Math.max(0, referencia - faturado),
    batidas: comMeta.filter((l) => l.faturado >= l.meta).length,
    mesesComMeta: comMeta.length,
    media: encerrados.length ? encerrados.reduce((s, l) => s + l.faturado, 0) / encerrados.length : null,
    melhor,
  };
}

// O que ainda pode contar para a meta do mês.
export function caminhoDaMeta({ mes, falta, transacoes, propostas }) {
  const semNota = transacoes.filter(
    (t) => t.tipo === "Receita" && t.tipoReceita !== "Retirada de Reserva" && !t.notaEmitida && t.formaPagamento !== "Dinheiro" && (t.data || "").slice(0, 7) === mes
  );
  const aguardando = propostas.filter((p) => p.status === "Pendente");
  const confirmadas = propostas.filter((p) => p.status === "Confirmada" && num(p.valorTotal) > 0);
  const ticket = confirmadas.length ? confirmadas.reduce((s, p) => s + num(p.valorTotal), 0) / confirmadas.length : null;
  return {
    aFaturar: semNota.reduce((s, t) => s + num(t.valor), 0),
    lancamentosSemNota: semNota,
    propostasAguardando: aguardando.length,
    valorAguardando: aguardando.reduce((s, p) => s + num(p.valorTotal), 0),
    ticket,
    projetosQueFaltam: ticket && falta > 0 ? Math.ceil(falta / ticket) : null,
  };
}
