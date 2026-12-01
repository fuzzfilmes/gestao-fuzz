import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { CSS_RELATORIOS } from "./estilo.js";
import {
  aprovadosNoPrazo, clientesSemDemanda, contarPor, entregasDetalhadas, entregasNoPeriodo, intervaloDo, passoDoPeriodo,
  rankingDeClientes, receitasPorTipo, resumo, resumoDePropostas, somaMeses, tempoDeAprovacao, volumePorMes,
} from "../lib/relatorios.js";

const PERIODOS = [["mes", "Mês"], ["trimestre", "3 meses"], ["ano", "Ano"], ["tudo", "Tudo"]];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const mesCurto = (m) => MESES[Number(m.slice(5, 7)) - 1] + "/" + m.slice(2, 4);
const dataBR = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(2, 4) : "—");
const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);

function rotuloDoPeriodo(tipo, intervalo) {
  if (tipo === "tudo") return "Todo o histórico";
  if (tipo === "ano") return intervalo.de.slice(0, 4);
  if (tipo === "mes") return mesCurto(intervalo.de);
  return mesCurto(intervalo.de) + " a " + mesCurto(intervalo.ate);
}

// Barras horizontais de uma série só: o título já diz o que é, então não leva legenda.
function Barras({ linhas, formatar, vazio }) {
  if (!linhas.length) return <p className="rl-vazio">{vazio}</p>;
  const maior = Math.max(...linhas.map((l) => l.total), 1);
  return (
    <ul className="rl-barras">
      {linhas.map((l) => (
        <li key={l.nome}>
          <div className="rl-barras-topo">
            <span>{l.nome}</span>
            <span className="rl-num">{formatar ? formatar(l.total) : l.total} <em>{Math.round(l.pct)}%</em></span>
          </div>
          <div className="rl-trilho"><i style={{ width: (l.total / maior) * 100 + "%" }} /></div>
        </li>
      ))}
    </ul>
  );
}

// Colunas empilhadas: concluídas embaixo, em aberto em cima.
function VolumeMensal({ linhas, selecionado }) {
  const [foco, setFoco] = useState(null);
  if (!linhas.length) return <p className="rl-vazio">Nenhuma entrega nos últimos 12 meses.</p>;
  const maior = Math.max(...linhas.map((l) => l.total), 1);
  const dica = linhas.find((l) => l.mes === foco);
  return (
    <>
      <div className="rl-legenda">
        <span><i className="feitas" />Concluídas</span>
        <span><i className="abertas" />Em aberto</span>
        <span className="rl-dica" aria-live="polite">
          {dica ? mesCurto(dica.mes) + ": " + plural(dica.total, "entrega", "entregas") + " · " + dica.concluidas + " concluídas · " + dica.abertas + " em aberto" : "Selecione um mês para ver os números"}
        </span>
      </div>
      <div className="rl-colunas">
        {linhas.map((l) => (
          <button
            type="button"
            key={l.mes}
            className={"rl-coluna" + (selecionado && l.mes >= selecionado.de && l.mes <= selecionado.ate ? "" : " fora")}
            onMouseEnter={() => setFoco(l.mes)}
            onMouseLeave={() => setFoco(null)}
            onFocus={() => setFoco(l.mes)}
            onBlur={() => setFoco(null)}
            aria-label={mesCurto(l.mes) + ": " + l.concluidas + " concluídas e " + l.abertas + " em aberto"}
          >
            <span className="rl-coluna-total">{l.total || ""}</span>
            <span className="rl-coluna-area">
              {l.abertas > 0 && <i className="abertas" style={{ height: (l.abertas / maior) * 100 + "%" }} />}
              {l.concluidas > 0 && <i className="feitas" style={{ height: (l.concluidas / maior) * 100 + "%" }} />}
            </span>
            <span className="rl-coluna-mes">{mesCurto(l.mes)}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Variacao({ agora, antes }) {
  if (antes === null) return null;
  const d = agora - antes;
  if (antes === 0) return <span className="rl-var novo">novo</span>;
  if (d === 0) return <span className="rl-var">=</span>;
  return <span className={"rl-var " + (d > 0 ? "sobe" : "desce")}>{d > 0 ? "▲ " : "▼ "}{Math.abs(d)}</span>;
}

export default function Relatorios({ demandas, clientes, transacoes, propostas, tipos, mesAtual, ocultarValores, onAbrirDemanda }) {
  const [periodo, setPeriodo] = useState("ano");
  const [ancora, setAncora] = useState(mesAtual);
  const [tipoProducao, setTipoProducao] = useState("");
  const [ordem, setOrdem] = useState("entregas");
  const [aberto, setAberto] = useState(null);

  const intervalo = intervaloDo(periodo, ancora);
  const nomeCliente = (id) => clientes.find((c) => c.id === id)?.nome || "Sem cliente";
  const brl = (v) => (ocultarValores ? "R$ ••••" : "R$ " + v.toLocaleString("pt-BR", { maximumFractionDigits: 0 }));

  const dados = useMemo(() => {
    const todas = entregasDetalhadas(demandas).filter((e) => !tipoProducao || e.demanda.tipo === tipoProducao);
    const atual = entregasNoPeriodo(todas, intervalo);
    let anterior = null;
    if (intervalo) {
      const antes = entregasNoPeriodo(todas, intervaloDo(periodo, somaMeses(ancora, -passoDoPeriodo(periodo))));
      if (antes.length) anterior = antes;
    }
    const ranking = rankingDeClientes({ atual, anterior, transacoes: tipoProducao ? null : transacoes, intervalo });
    const projetos = [...new Map(atual.map((e) => [e.demanda.id, e.demanda])).values()];
    return {
      atual,
      anterior,
      ranking,
      geral: resumo(atual),
      aprovacao: tempoDeAprovacao(projetos),
      pontualidade: aprovadosNoPrazo(projetos),
      primeiraReceita: transacoes.filter((t) => t.tipo === "Receita" && t.data).map((t) => t.data.slice(0, 7)).sort()[0] || "",
      primeiraEntrega: todas.map((e) => (e.conclusao || e.prazo || "").slice(0, 7)).filter(Boolean).sort()[0] || "",
      parados: clientesSemDemanda(todas, atual, intervalo),
      meses: volumePorMes(todas, intervalo && intervalo.ate < mesAtual ? intervalo.ate : mesAtual),
      porTipo: contarPor(atual, (e) => e.demanda.tipo).map((l) => ({ ...l, nome: l.nome || "Sem tipo" })),
      porEditor: contarPor(atual, (e) => (e.demanda.editor || "").trim()).map((l) => ({ ...l, nome: l.nome || "Sem editor informado" })),
      receitas: receitasPorTipo(transacoes, intervalo).map((l) => ({ ...l, nome: l.nome || "Sem tipo definido" })),
      propostas: resumoDePropostas(propostas, intervalo),
    };
  }, [demandas, transacoes, propostas, periodo, ancora, tipoProducao, mesAtual]);

  const { geral, ranking, aprovacao, pontualidade, propostas: prop } = dados;
  // Entregas mais antigas que o primeiro lançamento puxam o "por entrega" para baixo.
  const receitaIncompleta = dados.primeiraReceita && dados.primeiraEntrega && dados.primeiraEntrega < dados.primeiraReceita && (!intervalo || intervalo.de < dados.primeiraReceita);
  const comReceita = !tipoProducao;
  const ordenado = [...ranking].sort((a, b) => (b[ordem] ?? -1) - (a[ordem] ?? -1) || b.entregas - a.entregas);
  const comClientes = ranking.filter((r) => r.clienteId);
  const lider = comClientes[0];
  const tres = comClientes.slice(0, 3).reduce((s, r) => s + r.pct, 0);
  const maiorEntregas = Math.max(...ranking.map((r) => r.entregas), 1);
  const diferencaGeral = dados.anterior ? geral.entregas - dados.anterior.length : null;

  const cabecalho = (chave, texto) => (
    <th className="r" aria-sort={ordem === chave ? "descending" : "none"}>
      <button type="button" className={ordem === chave ? "ativo" : ""} onClick={() => setOrdem(chave)}>{texto}{ordem === chave ? " ↓" : ""}</button>
    </th>
  );

  return (
    <div className="rl">
      <style>{CSS_RELATORIOS}</style>

      <div className="rl-filtros">
        <div className="rl-segmentos" role="group" aria-label="Período">
          {PERIODOS.map(([id, nome]) => (
            <button type="button" key={id} className={periodo === id ? "ativo" : ""} aria-pressed={periodo === id} onClick={() => { setPeriodo(id); setAberto(null); }}>{nome}</button>
          ))}
        </div>
        <div className="rl-navega">
          {periodo !== "tudo" && <button type="button" aria-label="Período anterior" onClick={() => setAncora(somaMeses(ancora, -passoDoPeriodo(periodo)))}><ChevronLeft size={14} /></button>}
          <b>{rotuloDoPeriodo(periodo, intervalo)}</b>
          {periodo !== "tudo" && <button type="button" aria-label="Próximo período" onClick={() => setAncora(somaMeses(ancora, passoDoPeriodo(periodo)))}><ChevronRight size={14} /></button>}
          {periodo !== "tudo" && ancora !== mesAtual && <button type="button" className="rl-hoje" onClick={() => setAncora(mesAtual)}>Atual</button>}
        </div>
        <select value={tipoProducao} onChange={(e) => setTipoProducao(e.target.value)} aria-label="Tipo de produção">
          <option value="">Todos os tipos de produção</option>
          {tipos.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="rl-numeros">
        <div className="rl-numero">
          <b>{geral.entregas}</b>
          <span>entregas</span>
          <small>{plural(geral.projetos, "projeto", "projetos")}{diferencaGeral !== null && diferencaGeral !== 0 ? " · " + (diferencaGeral > 0 ? "▲ " : "▼ ") + Math.abs(diferencaGeral) + " vs anterior" : ""}</small>
        </div>
        <div className="rl-numero">
          <b>{geral.concluidas}</b>
          <span>concluídas</span>
          <small>{plural(geral.abertas, "em aberto", "em aberto")}{geral.atrasadasAbertas ? <> · <em className="rl-atraso">{geral.atrasadasAbertas} atrasadas</em></> : ""}</small>
        </div>
        <div className="rl-numero">
          <b>{pontualidade.base ? pontualidade.noPrazo + " de " + pontualidade.base : "—"}</b>
          <span>aprovados até o prazo</span>
          <small>{pontualidade.base ? "projetos finalizados, pela data de aprovação" : "sem datas para calcular"}</small>
        </div>
        <div className="rl-numero">
          <b>{aprovacao.dias === null ? "—" : aprovacao.dias === 0 ? "no dia" : aprovacao.dias + (aprovacao.dias === 1 ? " dia" : " dias")}</b>
          <span>para o cliente aprovar</span>
          <small>{aprovacao.base ? "mediana de " + plural(aprovacao.base, "projeto", "projetos") : "sem datas de envio e aprovação"}</small>
        </div>
        <div className="rl-numero">
          <b>{comClientes.length}</b>
          <span>clientes atendidos</span>
          <small>{comClientes.length ? "média de " + (comClientes.reduce((s, r) => s + r.entregas, 0) / comClientes.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " entregas cada" : "—"}</small>
        </div>
      </div>

      <section className="rl-cartao">
        <h3>Quem mais demandou</h3>
        {lider && (
          <p className="rl-destaque">
            <b>{nomeCliente(lider.clienteId)}</b> lidera com {plural(lider.entregas, "entrega", "entregas")} ({Math.round(lider.pct)}% do total).
            {comClientes.length > 3 && <> Os 3 maiores somam <b>{Math.round(tres)}%</b>.</>}
          </p>
        )}
        {ordenado.length === 0 ? (
          <p className="rl-vazio">Nenhuma entrega neste período.</p>
        ) : (
          <div className="rl-rolagem">
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  {cabecalho("entregas", "Entregas")}
                  {dados.anterior && <th className="r">vs anterior</th>}
                  {cabecalho("projetos", "Projetos")}
                  {cabecalho("abertas", "Em aberto")}
                  {comReceita && cabecalho("receita", "Receita")}
                  {comReceita && cabecalho("porEntrega", "Por entrega")}
                </tr>
              </thead>
              <tbody>
                {ordenado.map((r) => {
                  const expandido = aberto === r.clienteId;
                  const colunas = 4 + (dados.anterior ? 1 : 0) + (comReceita ? 2 : 0);
                  return (
                    <React.Fragment key={r.clienteId || "sem"}>
                      <tr className={expandido ? "aberta" : ""}>
                        <td>
                          <button type="button" className="rl-cliente" aria-expanded={expandido} onClick={() => setAberto(expandido ? null : r.clienteId)}>
                            <ChevronDown size={14} />{nomeCliente(r.clienteId)}
                          </button>
                        </td>
                        <td className="rl-celula-barra">
                          <div className="rl-trilho"><i style={{ width: (r.entregas / maiorEntregas) * 100 + "%" }} /></div>
                          <span className="rl-num">{r.entregas} <em>{Math.round(r.pct)}%</em></span>
                        </td>
                        {dados.anterior && <td className="r"><Variacao agora={r.entregas} antes={r.antes} /></td>}
                        <td className="r rl-num">{r.projetos}</td>
                        <td className="r rl-num">{r.abertas || "—"}{r.atrasadasAbertas ? <em className="rl-atraso"> ({r.atrasadasAbertas} atras.)</em> : null}</td>
                        {comReceita && <td className="r rl-num">{r.receita ? brl(r.receita) : "—"}</td>}
                        {comReceita && <td className="r rl-num">{r.porEntrega ? brl(r.porEntrega) : "—"}</td>}
                      </tr>
                      {expandido && (
                        <tr className="rl-detalhe">
                          <td colSpan={colunas}>
                            <p>
                              {r.tipos.map((t) => (t.nome || "Sem tipo") + " " + t.total).join(" · ")}
                              {r.aprovacao.base > 0 && " · aprova em " + (r.aprovacao.dias === 0 ? "menos de um dia" : plural(r.aprovacao.dias, "dia", "dias")) + " (" + plural(r.aprovacao.base, "projeto", "projetos") + ")"}
                              {r.pontualidade.base > 0 && " · " + r.pontualidade.noPrazo + " de " + plural(r.pontualidade.base, "projeto aprovado", "projetos aprovados") + " até o prazo"}
                            </p>
                            <ul>
                              {r.listaProjetos.map((p) => (
                                <li key={p.demanda.id}>
                                  <button type="button" onClick={() => onAbrirDemanda(p.demanda)}>{p.demanda.projeto || "(sem nome)"} <ExternalLink size={11} /></button>
                                  <span>{p.demanda.tipo}</span>
                                  <span className="rl-num">{p.concluidas}/{p.entregas} concluídas</span>
                                  <span className="rl-num">prazo {dataBR(p.demanda.dataEntrega)}</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="rl-nota">
          Clique no cliente para ver os projetos.
          {comReceita ? " Receita é a que vence no período, recebida ou não. “Por entrega” divide essa receita pelas entregas: é uma estimativa, melhor em períodos longos." : " A receita some quando há filtro de tipo, porque os lançamentos não guardam o tipo de produção com segurança."}
          {comReceita && receitaIncompleta ? " Há entregas desde " + mesCurto(dados.primeiraEntrega) + " e receitas só a partir de " + mesCurto(dados.primeiraReceita) + ", então o valor por entrega pode estar abaixo do real." : ""}
        </p>
        {dados.parados.length > 0 && (
          <div className="rl-parados">
            <h4>Sem demanda neste período</h4>
            <p>Já foram atendidos antes. Vale retomar o contato.</p>
            <ul>
              {dados.parados.map((c) => <li key={c.clienteId}><b>{nomeCliente(c.clienteId)}</b><span>última em {dataBR(c.ultima)}</span></li>)}
            </ul>
          </div>
        )}
      </section>

      <div className="rl-duas">
        <section className="rl-cartao rl-largo">
          <h3>Volume por mês</h3>
          <VolumeMensal linhas={dados.meses} selecionado={intervalo || { de: "0000-00", ate: "9999-99" }} />
        </section>
        <section className="rl-cartao">
          <h3>Por tipo de produção</h3>
          <Barras linhas={dados.porTipo} vazio="Nenhuma entrega neste período." />
        </section>
        <section className="rl-cartao">
          <h3>Quem editou</h3>
          <Barras linhas={dados.porEditor} vazio="Nenhuma entrega neste período." />
        </section>
      </div>

      <div className="rl-duas">
        <section className="rl-cartao">
          <h3>Propostas</h3>
          <dl className="rl-lista">
            <div><dt>Geradas</dt><dd>{prop.geradas}</dd></div>
            <div><dt>Confirmadas</dt><dd>{prop.confirmadas}</dd></div>
            <div><dt>Recusadas</dt><dd>{prop.recusadas}</dd></div>
            <div><dt>Aguardando resposta</dt><dd>{prop.pendentes}{prop.valorAguardando ? " · " + brl(prop.valorAguardando) : ""}</dd></div>
            <div><dt>Conversão</dt><dd>{prop.conversao === null ? "—" : prop.conversao + "%"}</dd></div>
            <div><dt>Valor confirmado</dt><dd>{brl(prop.valorConfirmado)}</dd></div>
            <div><dt>Valor médio por proposta confirmada</dt><dd>{prop.ticketMedio === null ? "—" : brl(prop.ticketMedio)}</dd></div>
          </dl>
        </section>
        <section className="rl-cartao">
          <h3>Receitas por tipo</h3>
          <Barras linhas={dados.receitas} formatar={brl} vazio="Nenhuma receita neste período." />
          {tipoProducao && <p className="rl-nota">Este quadro não muda com o filtro de tipo de produção.</p>}
        </section>
      </div>
    </div>
  );
}
